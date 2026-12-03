import { appSettings } from './appSettings';

const ENABLED_KEY = 'lock_enabled';
const TIMEOUT_KEY = 'lock_timeout_ms';
/** Time until which the app counts as unlocked. ACTIVE while the app is open and unlocked. */
const VALID_UNTIL_KEY = 'lock_valid_until';
const WIDGET_NONCE_KEY = 'lock_widget_nonce';

/** Deep link the widget opens when a snippet is tapped while Snippy is locked. */
export const WIDGET_UNLOCK_HOST = 'widget-copy';

/** "Lock after" choices, in milliseconds. 0 = immediately. */
export const LOCK_TIMEOUTS = [0, 60_000, 300_000, 900_000] as const;
export type LockTimeout = typeof LOCK_TIMEOUTS[number];

const ACTIVE = Number.MAX_SAFE_INTEGER;

function validUntil(): number {
  return appSettings.getNumber(VALID_UNTIL_KEY) ?? 0;
}

export const LockStorage = {
  isEnabled(): boolean {
    return appSettings.getBoolean(ENABLED_KEY) ?? false;
  },

  setEnabled(enabled: boolean): void {
    appSettings.set(ENABLED_KEY, enabled);
  },

  getTimeoutMs(): LockTimeout {
    const v = appSettings.getNumber(TIMEOUT_KEY) ?? 0;
    return (LOCK_TIMEOUTS as readonly number[]).includes(v) ? (v as LockTimeout) : 0;
  },

  setTimeoutMs(ms: LockTimeout): void {
    appSettings.set(TIMEOUT_KEY, ms);
  },

  /** The user just unlocked, and the app is open. */
  markUnlocked(): void {
    appSettings.set(VALID_UNTIL_KEY, ACTIVE);
  },

  markLocked(): void {
    appSettings.set(VALID_UNTIL_KEY, 0);
  },

  /** The app went to the background: start the "Lock after" countdown. */
  markBackgrounded(): void {
    if (validUntil() === ACTIVE) {
      appSettings.set(VALID_UNTIL_KEY, Date.now() + LockStorage.getTimeoutMs());
    }
  },

  /** For the app returning to the foreground. */
  hasExpired(): boolean {
    const v = validUntil();
    return v !== ACTIVE && Date.now() >= v;
  },

  /**
   * For the widget. ACTIVE counts as locked here: it means the app is open
   * or was killed without going to the background, and the widget can't tell
   * which, so it hands the tap to the app.
   */
  isLockedForWidget(): boolean {
    if (!LockStorage.isEnabled()) return false;
    const v = validUntil();
    return v === ACTIVE || Date.now() >= v;
  },

  /** One-time token so only our own widget can trigger an unlock-and-copy. */
  createWidgetNonce(): string {
    const nonce = `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}${Math.random().toString(36).slice(2)}`;
    appSettings.set(WIDGET_NONCE_KEY, nonce);
    return nonce;
  },

  consumeWidgetNonce(nonce: string | null): boolean {
    const stored = appSettings.getString(WIDGET_NONCE_KEY);
    appSettings.delete(WIDGET_NONCE_KEY);
    return !!nonce && !!stored && nonce === stored;
  },
};
