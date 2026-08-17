import { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { AppState } from 'react-native';
import { getSecurityState, getPinLength } from '../utils/security';

const SecurityContext = createContext(null);

export const SecurityProvider = ({ children }) => {
  const [ready, setReady] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [pinEnabled, setPinEnabled] = useState(false);
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [pinLength, setPinLength] = useState(4);

  const pinEnabledRef = useRef(false);
  pinEnabledRef.current = pinEnabled;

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
      }
      setIsLocked(state.pinEnabled);
      setReady(true);
    })();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'background' && pinEnabledRef.current) {
        setIsLocked(true);
      }
    });
    return () => subscription.remove();
  }, []);

  const lock = useCallback(() => {
    if (pinEnabledRef.current) setIsLocked(true);
  }, []);

  const unlock = useCallback(() => {
    setIsLocked(false);
  }, []);

  const onPinCreated = useCallback(async () => {
    const state = await refresh();
    setPinLength(await getPinLength());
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
