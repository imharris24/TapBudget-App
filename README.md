# TapBudget

**Money in a tap.**  
A fast, intuitive personal finance tracker built with React Native.

## Table of Contents
- [About](#about)
- [Why TapBudget?](#why-tapbudget)
- [Tech Stack](#tech-stack)
- [Features](#features)
- [Brand Identity](#brand-identity)
- [Roadmap](#roadmap)
- [Getting Started](#getting-started)
- [Project Structure](#project-structure)
- [Database Schema](#database-schema)
- [Contributing](#contributing)
- [License](#license)

---

## About

TapBudget makes budgeting effortless. Track expenses, set goals, and stay on top of your finances with a single tap. Designed for speed, privacy, and simplicity.

**Target Platform:** Android (Google Play)  
**Monetization:** Free with ads → Premium subscription  
**Philosophy:** Local-first privacy, instant usability, mindful spending

---

## Why TapBudget?

The personal finance app market is fragmented. Existing solutions are either:
- **Too complex** (YNAB, spreadsheets)
- **Too invasive** (apps selling your data)
- **Too expensive** (premium-only models)
- **Too slow** (clunky interfaces, cloud delays)

TapBudget solves this with:
- ⚡ **One-tap entry** - Log expenses in under 3 seconds
- 🔒 **Privacy-first** - Your data stays on your device (local SQLite)
- 🎨 **Beautiful design** - Custom brand identity, dark mode included
- 📱 **Mobile-native** - Built for phones, not desktop ports

---

## Tech Stack

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| **Framework** | React Native (Expo) | Fast development, OTA updates, no native build setup |
| **UI Library** | Gluestack UI | Shadcn-like experience, highly themeable |
| **Database** | SQLite (expo-sqlite) | Local-first, zero latency, privacy guarantee |
| **Navigation** | React Navigation | Industry standard, stack-based navigation |
| **State Management** | React Context + Hooks | Simple, no Redux overhead needed |
| **Authentication** | expo-local-authentication | Biometric (fingerprint/face) |
| **Charts** | react-native-chart-kit | Lightweight, customizable |
| **Ads (MVP)** | Google AdMob | Non-intrusive banners only |
| **Icons** | @expo/vector-icons | MaterialIcons, Feather, Ionicons |

---

## Features

### MVP (Phase 1)
- [ ] **One-tap expense entry** - Amount, category, done
- [ ] **Visual budget tracking** - Progress bars, color-coded status
- [ ] **Smart categorization** - Custom categories with icons
- [ ] **Recurring transactions** - Bills, subscriptions, salaries
- [ ] **Savings goals** - Visual progress, milestone celebrations
- [ ] **Transaction history** - Searchable, filterable list
- [ ] **Biometric lock** - Fingerprint/face ID security
- [ ] **Data export** - CSV export for user control
- [ ] **Dark mode** - Full theme support
- [x] **Offline-first** - Works without internet

### Phase 2 (Post-Launch)
- [ ] **Ad integration** - Google AdMob (banner ads only, non-intrusive)
- [ ] **Basic analytics** - Spending insights, monthly reports
- [ ] **Budget templates** - Quick-start budgets (50/30/20 rule, etc.)
- [ ] **Widget support** - Home screen quick-add widget
- [ ] **Backup/restore** - Local file backup

### Phase 3 (Premium Tier)
- [ ] **Cloud sync** - Encrypted cloud backup (Firebase/Supabase)
- [ ] **Multi-device sync** - Phone + tablet support
- [ ] **Advanced analytics** - AI-powered spending insights
- [ ] **Shared budgets** - Couples/family support
- [ ] **Bill reminders** - Push notifications for due dates
- [ ] **Export formats** - PDF reports, Excel, QIF
- [ ] **Ad-free experience** - Premium subscription benefit

### Phase 4 (Scale)
- [ ] **iOS release** - App Store launch
- [ ] **Web companion** - React Native Web or separate PWA
- [ ] **Bank integration** - Open banking APIs (region-dependent)
- [ ] **Investment tracking** - Stocks, crypto, net worth
- [ ] **Community features** - Anonymous spending comparisons

---

## Brand Identity

### Colors
| Name | Hex | Usage |
|------|-----|-------|
| Tap Teal | `#0D9488` | Primary buttons, brand color |
| Fresh Mint | `#6EE7B7` | Success states, positive balances |
| Warm Amber | `#F59E0B` | Warnings, spending alerts |
| Soft Coral | `#F87171` | Expenses, negative alerts |
| Deep Slate | `#1E293B` | Text, dark mode backgrounds |
| Cloud White | `#F8FAFC` | Light mode backgrounds |

### Typography
- **Primary:** Inter (Google Fonts)
- **Monospace:** SF Mono / Roboto Mono (numbers, amounts)

### Logo Concept
Stylized finger tapping a circular coin, or abstract concentric circles (tap target).

### Tagline
**"Money in a tap."**

---

## Roadmap

### Q2 2026 (MVP Development)
- [x] Project setup (Expo + Gluestack + navigation)
- [x] Database schema design (SQLite)
- [x] Core UI components (Button, Card, Input, AmountDisplay)
- [ ] Expense entry flow (one-tap philosophy)
- [ ] Budget creation and tracking
- [ ] Transaction history with FlatList
- [ ] Dark mode implementation
- [ ] Biometric authentication
- [ ] CSV export functionality
- [ ] Beta testing (friends & family)

### Q3 2026 (Polish & Launch)
- [ ] UI/UX refinement based on feedback
- [ ] Performance optimization
- [ ] Google AdMob integration (banner only)
- [ ] Play Store listing preparation
- [ ] Screenshots, description, ASO
- [ ] Privacy policy, terms of service
- [ ] Soft launch (limited countries)
- [ ] Bug fixes and stability

### Q4 2026 (Growth & Iteration)
- [ ] User feedback analysis
- [ ] Analytics implementation (privacy-focused)
- [ ] Basic spending insights feature
- [ ] Widget development
- [ ] Marketing push (Reddit, Product Hunt, indie hackers)
- [ ] First 1000 users milestone
- [ ] Revenue analysis (ad performance)

### Q1 2027 (Premium Tier)
- [ ] Cloud infrastructure setup (Firebase/Supabase)
- [ ] Account system (email/social login)
- [ ] Encrypted sync implementation
- [ ] Subscription tier (monthly/annual)
- [ ] Paywall implementation
- [ ] Premium feature gating
- [ ] Migration path for local users

### Q2 2027+ (Expansion)
- [ ] iOS development begins
- [ ] Web companion app
- [ ] Advanced features (investments, shared budgets)
- [ ] Internationalization (multiple currencies, languages)

---

## Getting Started

### Prerequisites
- Node.js 18+
- npm or yarn
- Android Studio (for emulator) OR physical Android device
- Expo Go app (for quick testing)

### Installation

```bash
# Clone repository
git clone https://github.com/yourusername/tapbudget.git
cd tapbudget

# Install dependencies
npm install

# Install Expo CLI globally (if not already)
npm install -g expo-cli

# Start development server
npx expo start
```

### Running on Device

1. **Expo Go (Fastest):**
   - Install "Expo Go" app from Play Store
   - Scan QR code from terminal with phone camera

2. **Android Emulator:**
   - Open Android Studio → Virtual Device Manager
   - Start emulator
   - Press 'a' in terminal

3. **Physical Device:**
   - Enable USB debugging on phone
   - Connect via USB
   - Press 'a' in terminal

### Building for Production

```bash
# Create production build
eas build --platform android

# Submit to Play Store
eas submit --platform android
```

---

## Project Structure

```
tapbudget/
├── App.js                      # Entry point, navigation container
├── app.json                    # Expo configuration
├── eas.json                    # EAS Build configuration
├── package.json
├── assets/
│   ├── fonts/                  # Inter, Roboto Mono
│   ├── images/                   # Logo, icons, illustrations
│   └── splash.png                # App launch screen
├── src/
│   ├── components/               # Reusable UI components
│   │   ├── Button.js
│   │   ├── Card.js
│   │   ├── Input.js
│   │   ├── AmountDisplay.js
│   │   ├── CategoryIcon.js
│   │   ├── ProgressBar.js
│   │   └── TransactionItem.js
│   ├── screens/                  # Full screen components
│   │   ├── HomeScreen.js
│   │   ├── AddExpenseScreen.js
│   │   ├── BudgetScreen.js
│   │   ├── GoalsScreen.js
│   │   ├── HistoryScreen.js
│   │   ├── SettingsScreen.js
│   │   └── ExportScreen.js
│   ├── navigation/
│   │   └── AppNavigator.js       # Stack navigator setup
│   ├── database/
│   │   ├── Database.js           # SQLite setup
│   │   ├── schema.sql            # Database schema
│   │   ├── migrations/           # Version migrations
│   │   └── repositories/
│   │       ├── TransactionRepo.js
│   │       ├── BudgetRepo.js
│   │       └── GoalRepo.js
│   ├── theme/
│   │   ├── colors.js             # TapBudget color palette
│   │   ├── typography.js         # Font sizes, weights
│   │   ├── spacing.js            # Margin/padding scale
│   │   └── ThemeProvider.js      # Dark/light mode context
│   ├── context/
│   │   ├── AuthContext.js        # Biometric auth state
│   │   └── BudgetContext.js      # Current budget state
│   ├── hooks/
│   │   ├── useTransactions.js
│   │   ├── useBudget.js
│   │   └── useCategories.js
│   ├── utils/
│   │   ├── formatCurrency.js
│   │   ├── formatDate.js
│   │   ├── calculateTotals.js
│   │   └── exportCSV.js
│   └── constants/
│       ├── categories.js         # Default expense categories
│       └── onboarding.js         # Onboarding slides data
└── __tests__/                    # Jest tests
```

---

## Database Schema

### Tables

```sql
-- Transactions (core)
CREATE TABLE transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  amount REAL NOT NULL,
  type TEXT CHECK(type IN ('expense', 'income')) NOT NULL,
  category_id INTEGER,
  description TEXT,
  date TEXT NOT NULL, -- ISO 8601 format
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP,
  is_recurring INTEGER DEFAULT 0,
  recurring_id INTEGER,
  FOREIGN KEY (category_id) REFERENCES categories(id)
);

-- Categories
CREATE TABLE categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  icon TEXT,
  color TEXT,
  type TEXT CHECK(type IN ('expense', 'income')) DEFAULT 'expense',
  is_default INTEGER DEFAULT 0
);

-- Budgets
CREATE TABLE budgets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  category_id INTEGER,
  amount REAL NOT NULL,
  period TEXT CHECK(period IN ('weekly', 'monthly', 'yearly')) DEFAULT 'monthly',
  start_date TEXT,
  alert_threshold INTEGER DEFAULT 80, -- Alert at 80% spent
  is_active INTEGER DEFAULT 1,
  FOREIGN KEY (category_id) REFERENCES categories(id)
);

-- Goals
CREATE TABLE goals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  target_amount REAL NOT NULL,
  current_amount REAL DEFAULT 0,
  deadline TEXT,
  color TEXT,
  icon TEXT,
  is_active INTEGER DEFAULT 1,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- Recurring Transactions
CREATE TABLE recurring (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  amount REAL NOT NULL,
  type TEXT CHECK(type IN ('expense', 'income')) NOT NULL,
  category_id INTEGER,
  description TEXT,
  frequency TEXT CHECK(frequency IN ('daily', 'weekly', 'monthly', 'yearly')) NOT NULL,
  start_date TEXT NOT NULL,
  end_date TEXT,
  next_due_date TEXT NOT NULL,
  is_active INTEGER DEFAULT 1,
  FOREIGN KEY (category_id) REFERENCES categories(id)
);
```

---

## Contributing

This is currently a solo project, but feedback and suggestions are welcome!

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

---

## License

MIT License - see [LICENSE](LICENSE) file for details.

---

## Acknowledgments

- Market research based on 2024-2025 personal finance app trends
- Brand identity designed with accessibility and mobile-first principles
- Inspired by the simplicity of Mint (RIP) and the power of YNAB

---

**Built with ❤️ and ☕ by [Your Name]**

---

Want me to adjust anything—add a "Known Issues" section, "Tech Decisions" deep dive, or change the tone?
