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
    const state = await getSecurityState();
    setPinEnabled(state.pinEnabled);
    setBiometricEnabled(state.biometricEnabled);
    if (state.pinEnabled) {
      setPinLength(await getPinLength());
    }
    return state;
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const state = await getSecurityState();
      if (!mounted) return;
      setPinEnabled(state.pinEnabled);
      setBiometricEnabled(state.biometricEnabled);
      if (state.pinEnabled) {
        setPinLength(await getPinLength());
        const lastAuth = await getLastAuthenticatedAt();
        const elapsed = lastAuth ? Date.now() - lastAuth : Infinity;
        setIsLocked(elapsed >= GRACE_PERIOD_MS);
      }
      setReady(true);
    })();
    return () => {
      mounted = false;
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
