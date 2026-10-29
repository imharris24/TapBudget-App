import { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { AppState } from 'react-native';
import {
  getSecurityState,
  getPinLength,
  getLastAuthenticatedAt,
  setLastAuthenticatedAt,
} from '../utils/security';

const GRACE_PERIOD_MS = 60 * 1000; // 60 seconds

const SecurityContext = createContext(null);

export const SecurityProvider = ({ children }) => {
  const [ready, setReady] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [pinEnabled, setPinEnabled] = useState(false);
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [pinLength, setPinLength] = useState(4);

  const pinEnabledRef = useRef(false);
  pinEnabledRef.current = pinEnabled;

  const backgroundTimestampRef = useRef(null);

  const refresh = useCallback(async () => {
    const first = await getSecurityState();
    // Read the pin length only while the PIN appears to be enabled, then take
    // a second (authoritative) state read so a disable racing in between can't
    // leave us committing stale flags.
    const length = first.pinEnabled ? await getPinLength() : null;
    const latest = await getSecurityState();
    setPinEnabled(latest.pinEnabled);
    setBiometricEnabled(latest.biometricEnabled);
    if (latest.pinEnabled && length !== null) setPinLength(length);
    return latest;
  }, []);

  useEffect(() => {
    let mounted = true;
    let requestId = 0;
    (async () => {
      const id = ++requestId;
      try {
        const state = await getSecurityState();
        if (!mounted || id !== requestId) return;
        setPinEnabled(state.pinEnabled);
        setBiometricEnabled(state.biometricEnabled);
        if (state.pinEnabled) {
          const [length, lastAuth, latest] = await Promise.all([
            getPinLength(),
            getLastAuthenticatedAt(),
            getSecurityState(),
          ]);
          if (!mounted || id !== requestId) return;
          if (!latest.pinEnabled) {
            // PIN was disabled while we were loading — never lock with stale data.
            setPinEnabled(false);
            setIsLocked(false);
          } else {
            setPinLength(length);
            const elapsed = lastAuth ? Date.now() - lastAuth : Infinity;
            setIsLocked(elapsed >= GRACE_PERIOD_MS);
          }
        }
      } finally {
        if (mounted && id === requestId) setReady(true);
      }
    })();
    return () => {
      mounted = false;
      requestId += 1;
    };
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (!pinEnabledRef.current) return;
      if (nextState === 'background') {
        backgroundTimestampRef.current = Date.now();
      } else if (nextState === 'active') {
        const bgTime = backgroundTimestampRef.current;
        if (bgTime !== null) {
          const elapsed = Date.now() - bgTime;
          backgroundTimestampRef.current = null;
          if (elapsed >= GRACE_PERIOD_MS) {
            setIsLocked(true);
          }
        }
      }
    });
    return () => subscription.remove();
  }, []);

  const lock = useCallback(() => {
    if (pinEnabledRef.current) setIsLocked(true);
  }, []);

  const unlock = useCallback(async () => {
    await setLastAuthenticatedAt(Date.now());
    setIsLocked(false);
  }, []);

  const onPinCreated = useCallback(async () => {
    const state = await refresh();
    setPinLength(await getPinLength());
    await setLastAuthenticatedAt(Date.now());
    setIsLocked(false);
    return state;
  }, [refresh]);

  const onSecurityDisabled = useCallback(async () => {
    await refresh();
    setIsLocked(false);
  }, [refresh]);

  const onSecuritySettingsChanged = useCallback(async () => {
    await refresh();
  }, [refresh]);

  const value = {
    ready,
    isLocked,
    pinEnabled,
    biometricEnabled,
    pinLength,
    lock,
    unlock,
    refresh,
    onPinCreated,
    onSecurityDisabled,
    onSecuritySettingsChanged,
  };

  return <SecurityContext.Provider value={value}>{children}</SecurityContext.Provider>;
};

export const useSecurity = () => {
  const context = useContext(SecurityContext);
  if (!context) {
    throw new Error('useSecurity must be used within a SecurityProvider');
  }
  return context;
};
