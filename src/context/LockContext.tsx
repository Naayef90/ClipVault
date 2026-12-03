import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, AppState, Linking } from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import i18n from 'i18next';
import { LockStorage, WIDGET_UNLOCK_HOST, type LockTimeout } from '../storage/LockStorage';
import { SnippetStorage } from '../storage/SnippetStorage';
import { syncWidgetData } from '../services/WidgetBridge';
import { LaunchActivity } from '../utils/nativeModules';
import { LockScreen } from '../screens/LockScreen';

interface LockContextValue {
  locked: boolean;
  lockEnabled: boolean;
  timeoutMs: LockTimeout;
  /** Turns the lock on (after a successful unlock) or off. Returns false if it could not turn on. */
  setLockEnabled: (enabled: boolean) => Promise<boolean>;
  setTimeoutMs: (ms: LockTimeout) => void;
  /** Whether the phone has a fingerprint, face or screen lock to unlock with. */
  canUseDeviceAuth: () => Promise<boolean>;
  /** Call right before opening another app's screen (camera, gallery, share, purchase) so returning doesn't lock. */
  pauseLock: () => void;
  /** Snippet the widget asked to copy; handled once the app is unlocked. */
  pendingWidgetSnippetId: string | null;
  clearPendingWidgetSnippet: () => void;
}

const LockContext = createContext<LockContextValue | null>(null);

async function deviceAuthAvailable(): Promise<boolean> {
  try {
    const level = await LocalAuthentication.getEnrolledLevelAsync();
    return level !== LocalAuthentication.SecurityLevel.NONE;
  } catch {
    return false;
  }
}

function refreshWidgets() {
  try {
    void syncWidgetData(SnippetStorage.getAll());
  } catch {
    // Widgets are non-critical.
  }
}

export function LockProvider({ children }: { children: React.ReactNode }) {
  const [lockEnabled, setLockEnabledState] = useState(LockStorage.isEnabled);
  const [timeoutMs, setTimeoutState] = useState<LockTimeout>(LockStorage.getTimeoutMs);
  // A fresh start always begins locked.
  const [locked, setLocked] = useState(() => {
    if (!LockStorage.isEnabled()) return false;
    LockStorage.markLocked();
    return true;
  });
  const [pendingWidgetSnippetId, setPendingWidgetSnippetId] = useState<string | null>(null);

  // The system unlock prompt and other apps' screens briefly send Snippy to the
  // background; these flags stop those trips from locking the app.
  const authenticatingRef = useRef(false);
  /** When pauseLock() was called; only a trip that starts within 5 s counts. */
  const pausedAtRef = useRef(0);
  /** Start time of the current paused trip (0 = none). Trips over 10 min still lock. */
  const pausedTripRef = useRef(0);
  const lockedRef = useRef(locked);
  lockedRef.current = locked;

  useEffect(() => {
    LaunchActivity.setSecure(lockEnabled);
  }, [lockEnabled]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (!LockStorage.isEnabled() || authenticatingRef.current) return;
      if (state === 'background') {
        const paused = Date.now() - pausedAtRef.current < 5_000;
        pausedAtRef.current = 0;
        pausedTripRef.current = paused ? Date.now() : 0;
        if (!paused && !lockedRef.current) LockStorage.markBackgrounded();
      } else if (state === 'active') {
        const tripStart = pausedTripRef.current;
        pausedTripRef.current = 0;
        if (tripStart && Date.now() - tripStart < 10 * 60_000) return;
        if (tripStart || LockStorage.hasExpired()) {
          LockStorage.markLocked();
          setLocked(true);
        }
      }
    });
    return () => sub.remove();
  }, []);

  const unlock = useCallback(async (): Promise<boolean> => {
    if (!(await deviceAuthAvailable())) {
      // The screen lock was removed (which itself needs the old PIN), so
      // there is nothing left to unlock with. Turn the lock off.
      LockStorage.setEnabled(false);
      LockStorage.markUnlocked();
      setLockEnabledState(false);
      setLocked(false);
      Alert.alert(i18n.t('lock.noScreenLock'));
      refreshWidgets();
      return true;
    }
    authenticatingRef.current = true;
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: i18n.t('lock.prompt'),
        disableDeviceFallback: false,
      });
      if (result.success) {
        LockStorage.markUnlocked();
        setLocked(false);
      }
      return result.success;
    } catch {
      return false;
    } finally {
      authenticatingRef.current = false;
    }
  }, []);

  // Widget taps while locked arrive as a deep link carrying a one-time token.
  useEffect(() => {
    const handleUrl = (url: string | null) => {
      if (!url) return;
      const match = url.match(/^[\w.]+:\/\/([\w-]+)\?(.*)$/);
      if (!match || match[1] !== WIDGET_UNLOCK_HOST) return;
      // RN's URLSearchParams is incomplete, so parse by hand.
      const params = Object.fromEntries(
        match[2].split('&').map(p => p.split('=').map(decodeURIComponent) as [string, string]),
      );
      if (!LockStorage.consumeWidgetNonce(params.n ?? null)) return;
      const id = params.id;
      if (id) setPendingWidgetSnippetId(id);
    };
    void Linking.getInitialURL().then(handleUrl);
    const sub = Linking.addEventListener('url', e => handleUrl(e.url));
    return () => sub.remove();
  }, []);

  const setLockEnabled = useCallback(async (enabled: boolean): Promise<boolean> => {
    if (enabled) {
      if (!(await deviceAuthAvailable())) return false;
      authenticatingRef.current = true;
      let ok = false;
      try {
        const result = await LocalAuthentication.authenticateAsync({
          promptMessage: i18n.t('lock.prompt'),
          disableDeviceFallback: false,
        });
        ok = result.success;
      } catch {
        ok = false;
      } finally {
        authenticatingRef.current = false;
      }
      if (!ok) return false;
      LockStorage.markUnlocked();
    }
    LockStorage.setEnabled(enabled);
    setLockEnabledState(enabled);
    refreshWidgets();
    return true;
  }, []);

  const setTimeoutMs = useCallback((ms: LockTimeout) => {
    LockStorage.setTimeoutMs(ms);
    setTimeoutState(ms);
  }, []);

  const value = useMemo<LockContextValue>(() => ({
    locked,
    lockEnabled,
    timeoutMs,
    setLockEnabled,
    setTimeoutMs,
    canUseDeviceAuth: deviceAuthAvailable,
    pauseLock: () => { pausedAtRef.current = Date.now(); },
    pendingWidgetSnippetId,
    clearPendingWidgetSnippet: () => setPendingWidgetSnippetId(null),
  }), [locked, lockEnabled, timeoutMs, setLockEnabled, setTimeoutMs, pendingWidgetSnippetId]);

  return (
    <LockContext.Provider value={value}>
      {children}
      <LockScreen visible={locked} onUnlock={unlock} />
    </LockContext.Provider>
  );
}

export function useLock(): LockContextValue {
  const ctx = useContext(LockContext);
  if (!ctx) throw new Error('useLock must be used inside LockProvider');
  return ctx;
}
