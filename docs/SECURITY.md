# SECURITY.md — TapBudget 2.0 (PeachX)

> Security model for a **local-first, privacy-first** finance app.
> Core promise: financial data is private, encrypted at rest, and never leaves the device unless
> the user enables encrypted cloud sync.

---

## Contents

- [1. Security Objectives](#1-security-objectives)
- [2. Threat Model](#2-threat-model)
- [3. Key Hierarchy](#3-key-hierarchy)
- [4. Encryption at Rest](#4-encryption-at-rest)
- [5. App Lock & Authentication](#5-app-lock--authentication)
- [6. Network Security](#6-network-security)
- [7. Secrets Management](#7-secrets-management)
- [8. Data Safety Declaration](#8-data-safety--collection-declaration-play-store)
- [9. Secure Coding Practices](#9-secure-coding-practices)
- [10. Platform Hardening](#10-platform-hardening-android)
- [11. Security Testing](#11-security-testing)
- [12. Incident Response](#12-incident-response)
- [13. Reporting a Vulnerability](#13-reporting-a-vulnerability)

---

## 1. Security Objectives

1. **Confidentiality** — transaction amounts, notes, and wallet balances are unreadable by anyone
   without the device unlock + app PIN.
2. **Integrity** — data cannot be tampered with undetected (AES-GCM auth tag).
3. **Authenticity** — only the device owner (PIN/biometric) can unlock and read data.
4. **Privacy** — no analytics on transaction contents; no data sold; minimal data collection.
5. **Availability** — a lost or stolen device does not leak data; local-first still works offline.

---

## 2. Threat Model

| Threat | Vector | Mitigation |
|--------|--------|-----------|
| Device lost/stolen | Physical access to device, locked | App lock (PIN + biometric), encrypted DB at rest, SecureStore keys |
| Shoulder-surfing PIN | Visual observation | Hidden PIN input, configurable, no persistence of PIN in logs |
| Malware on device | Malicious app reading files | Android app-private storage, Keystore-backed keys, no world-readable files |
| Rooted/jailbroken device | OS-level bypass | Detect + warn (non-blocking); keys still require user PIN/biometric |
| Backup exfiltration | Cloud backup of DB file | Backups encrypted with passphrase when exported |
| Network interception (sync) | MITM on TLS | HTTPS only, TLS 1.2+, certificate pinning (prod), E2E encrypted payloads |
| Cloud provider compromise | Server-side data access | Client-side encryption — server stores only ciphertext |
| Reverse engineering (APK) | Extract hard-coded secrets | No secrets in bundle; config via env/SecureStore |
| Social engineering / phishing | User tricked into granting access | No passwords or 2FA prompts inside app; support links only |
| Replay of sync ops | Re-submit old mutation | Idempotent upserts keyed by id + LWW by updatedAt |

---

## 3. Key Hierarchy

```
┌─────────────────────────────────────────────────────────────────────┐
│  Device / Platform                                                    │
│  • Android Keystore (hardware-backed) — non-exportable               │
│  • iOS Keychain (Secure Enclave)                                      │
└──────────────────────────┬──────────────────────────────────────────┘
                           │ unwraps
                           ▼
   ┌──────────────────────────────────────────────────────────────┐
   │  Device Key (DK)  — random 256-bit, stored in SecureStore,    │
   │  NEVER leaves the device                                      │
   └──────────────────────────┬───────────────────────────────────┘
                              │ derived via HKDF-SHA256
                              ▼
   ┌──────────────────────────────────────────────────────────────┐
   │  App Encryption Key (AEK)                                     │
   │  • encrypts the SQLite DB file (or sensitive columns)         │
   │  • protected by app lock: AEK only in memory while unlocked   │
   └──────────────────────────┬───────────────────────────────────┘
                              │ derived
                              ▼
   ┌──────────────────────────────────────────────────────────────┐
   │  Sync Data Key (SDK) — encrypts cloud-sync payloads           │
   │  • derived from DK, so cloud backups are device-bound         │
   │  • server stores only ciphertext (AES-256-GCM)                │
   └──────────────────────────────────────────────────────────────┘
```

- **Device Key (DK):** generated once on first run via `expo-crypto` (Crypto.getRandomValues),
  stored in `expo-secure-store` (Android Keystore / iOS Keychain backed). Non-exportable.
- **App Encryption Key (AEK):** derived with **HKDF-SHA256** (salt = per-install random, info =
  "tapbudget-aek"). Held in memory only while the app is unlocked; zeroed on lock.
- **Sync Data Key (SDK):** derived from DK; used to encrypt every cloud payload. The server never
  sees DK or plaintext.
- **PIN:** **never stored in plaintext or reversible.** Stored as
  `scrypt(pin, salt, N=2^15, r=8, p=1)` (or `PBKDF2-SHA256` with high iterations on RN) with a
  random 16-byte salt; verified by constant-time comparison.
- **Biometric:** gate via `expo-local-authentication` (biometric prompt). The PIN remains the
  fallback and the source of truth.

---

## 4. Encryption at Rest

### 4.1 Database
- `expo-sqlite` with **SQLCipher** (or, if not available, column-level encryption).
- Preferred: **full-file encryption** via SQLCipher keyed by AEK.
- Fallback: **column-level AES-256-GCM** for sensitive fields (`transactions.note`,
  `transactions.amount`, `wallets.opening_balance`, `goals.target_amount`, `budgets.amount`),
  with each value stored as `iv|ciphertext|tag` (base64).
- The database file is in **app-private storage** (`FileSystem.documentDirectory`), never in shared
  or public directories.

### 4.2 Keys
- Never written to disk in plaintext. Only `expo-secure-store`.
- Keys are wiped if the app is uninstalled (OS-backed) — acceptable because data is local.

### 4.3 Receipts / images
- Images stored in app-private directory with random file names (no PII in filename).
- Optional encryption at rest for receipts (Pro).

---

## 5. App Lock & Authentication

- **Triggers:** on foreground after a configurable idle timeout (default 30 s) or manual lock.
- **Unlock:** biometric (if enabled) then PIN; or PIN directly.
- **PIN policy:**
  - Minimum 4 digits, max 6; no leading/trailing spaces.
  - Stored as `scrypt` hash + salt in `settings` table (not plaintext).
- **Brute-force throttle:** exponential backoff — 5 attempts → 30 s, then ×2 (max 5 min), persisted
  across restarts. On 10 consecutive failures, lock for 24 h (no data wipe by default).
- **Sensitive screens** (transaction detail, wallet, settings) additionally re-check on resume if
  lock was disabled but data is sensitive.

---

## 6. Network Security

### 6.1 Cloud sync (Cloudflare BaaS)
- **TLS 1.2+** only; `https://` enforced; no plaintext HTTP fallback.
- **Certificate pinning** in production builds (public key pin via config).
- Payloads are **encrypted client-side** (AES-256-GCM with SDK) before upload.
- The server stores opaque ciphertext + metadata (ids, timestamps, table, op) only.

### 6.2 Payments (RevenueCat)
- All billing via RevenueCat SDK → Google Play Billing; no card data touches our code.
- Receipt validation performed by RevenueCat (server-side); we trust the entitlement signal.
- A Cloudflare Durable Object verifies entitlement via RevenueCat webhook to gate server features
  (e.g. sync) server-side.

### 6.3 No third-party analytics on financial data
- Crash reporting (if enabled) is **sanitized** — amounts, notes, and category names are stripped.
- Optional privacy-friendly analytics (e.g. screen views) sends no transaction content.

---

## 7. Secrets Management

| Secret | Storage | Env var |
|--------|---------|---------|
| RevenueCat API key (client) | Expo public env (`EXPO_PUBLIC_RC_API_KEY`) | `.env` |
| Cloudflare Worker URL | Expo public env (`EXPO_PUBLIC_SYNC_URL`) | `.env` |
| Sentry DSN (prod) | Expo public env (`EXPO_PUBLIC_SENTRY_DSN`) | `.env` |
| Cloudflare API token (server) | Worker secret (never in app) | — |
| RevenueCat webhook secret | Worker secret (never in app) | — |
| Signing keystore + passwords | `keystore/` (git-ignored) + EAS credentials | — |

- **NEVER** commit real `.env`, `.jks`, or API tokens.
- `.env.example` documents names only; `.gitignore` excludes `.env` and `keystore/`.
- `app.config.ts` reads only `EXPO_PUBLIC_*` (public by design, safe to ship).

---

## 8. Data Safety / Collection Declaration (Play Store)

| Data type | Collected | Shared | Encrypted | Delete request |
|-----------|:---------:|:------:|:---------:|:--------------:|
| Financial data (transactions, balances) | No (local-only) | No | N/A | N/A |
| Cloud-synced financial data | Yes (if enabled) | No | Yes (client-side) | Yes |
| Device/other IDs (sync auth) | Yes (if enabled) | No | Yes | Yes |
| Crash/performance (optional) | Yes (if enabled) | No | — | Yes |
| None otherwise | — | — | — | — |

- **No ads SDK** in v1 (deferred), and no ad identifiers used for targeting.
- Provide an **in-app "Delete my data"** flow that wipes local DB + server-side data.

---

## 9. Secure Coding Practices

- **Input validation:** every input validated with Zod before touching DB or UI.
- **SQL:** parameterized queries only; no string interpolation (repositories enforce).
- **No secrets in code/logs:** logger sanitizes; `logger.ts` redacts keys.
- **Dependencies:** `npx expo-doctor` + `npm audit` in CI; lockfile committed.
- **Error messages:** never leak internal errors to the user; generic messages + logged IDs.
- **State:** sensitive data removed from in-memory state on lock.
- **Code review:** security-sensitive changes (auth, crypto, payments, sync) require review.

---

## 10. Platform Hardening (Android)

- `android:allowBackup="false"` for the app (or encrypted backup only) — prevents ADB backup exfiltration.
- `android:usesCleartextTraffic="false"`.
- `FLAG_SECURE` optional setting to block screenshots of sensitive screens.
- `expo-build-properties` to set minify/shrink resources in prod.
- App lock enabled by default if PIN set.

---

## 11. Security Testing

| Test | Tool | Cadence |
|------|------|---------|
| Static analysis | ESLint + `eslint-plugin-security` | CI |
| Secret scanning | `gitleaks` / `trufflehog` | CI |
| Dependency audit | `npm audit` | CI |
| Unit tests (crypto, key mgmt, PIN) | Jest | CI |
| Pen-test checklist (manual) | — | Pre-release |
| Reverse-engineering check (strings in APK) | `strings`/`apktool` | Pre-release |

---

## 12. Incident Response

1. **Detect:** crash + sanitized telemetry; manual reports.
2. **Triage:** determine exposure (device-only vs cloud). If cloud: rotate SDK derivation, revoke
   the affected sync session server-side.
3. **Contain:** prompt user to re-set lock; offer remote data wipe for sync.
4. **Notify:** per Play policy, notify users if personal data was exposed.
5. **Post-mortem:** document in `docs/SECURITY.md` history.

---

## 13. Reporting a Vulnerability

Please report security issues privately to the maintainer (see [`legacy/PRIVACY_POLICY.md`](../legacy/PRIVACY_POLICY.md)),
do **not** open a public issue with exploit details. We acknowledge within 48h and aim to fix
criticals within 7 days.

> The legacy privacy policy is the reference until a v2 `docs/PRIVACY_POLICY.md` is written before
> the v1.0 release (see `PRODUCT_REQUIREMENT_DOCUMENT.md` § 9).
