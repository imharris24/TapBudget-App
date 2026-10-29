import { useEffect, useRef } from 'react';
import { AppState } from 'react-native';

// Runs `callback` whenever the app comes back to the foreground. Screens use
// this to re-fetch their data after the app was backgrounded, because React
// state (and the SQLite connection) can be dropped while suspended and nothing
// else triggers a reload on return.
const useReloadOnActive = (callback) => {
  const callbackRef = useRef(callback);
  callbackRef.current = callback;

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        callbackRef.current();
      }
    });
    return () => subscription.remove();
  }, []);
};

export default useReloadOnActive;