# Snippy 2.2.0 — App lock, Arabic & Spanish, share-to-app shortcuts

Date: 2026-12-03 · Status: implemented (see "Implementation notes" at the end)
Ships together with the v14 fixes (commit 088140d) as version **2.2.0**, submitted only after the v13 review finishes.

Build order: **1. Languages → 2. App lock → 3. Share-to-app shortcuts**, so every new screen is written in all three languages from the start.

---

## 1. Languages (English, Arabic, Spanish)

**Libraries:** `i18next` + `react-i18next` + `expo-localization`. Chosen for correct Arabic plural rules (6 forms).

**Choosing the language**
- Default: follow the phone (`ar*` → Arabic, `es*` → Spanish, anything else → English).
- Settings → **Language**: System default / English / العربية / Español. Stored in MMKV.

**Right-to-left**
- When the active language is Arabic, `I18nManager.forceRTL(true)`; otherwise `false`.
- Switching between an RTL and an LTR language needs a restart: show "Snippy will restart to apply the language", then restart the app (via the existing native module, adding a restart method if needed).
- Audit for direction-sensitive layout: `left/right` → `start/end`, directional icons (chevrons, arrows), swipe gestures, text alignment.

**What gets translated**
- All JS UI text: screens, buttons, dialogs, snackbars, validation errors, boot/no-internet screens.
- Privacy policy screen (full text).
- Native Android text: `CopyChoiceActivity`, the toasts ("Copied!"…), via `res/values-ar/strings.xml` and `res/values-es/strings.xml`.
- Widget-rendered text (e.g. "No snippets yet", "Image").

**Not translated:** user snippet content; widget-picker labels from `app.json` (the plugin config only takes a single string).

**Translations:** written by Claude; the owner reviews the Arabic before release, the privacy policy most of all.

**Files:** `src/i18n/index.ts` (setup, language detection, RTL), `src/i18n/locales/{en,ar,es}.json`.

---

## 2. App lock

**Unlocking:** the phone's own fingerprint, face or PIN prompt (`expo-local-authentication`, device credential allowed as fallback). The app stores no PIN or password of its own.

**Settings → new "Security" section**
- **App lock** switch. Turning it on requires one successful unlock. Greyed out with a note if the phone has no screen lock enrolled.
- **Lock after:** Immediately (default) / 1 min / 5 min / 15 min.

**State (MMKV):** `lockEnabled`, `lockTimeoutMs`, `lastUnlockAt`, `lastBackgroundAt`.

**Locking:** on cold start, and when returning to the foreground (`AppState`), if lock is on and `now − lastBackgroundAt ≥ timeout` (or cold start) → a full-screen lock overlay with an **Unlock** button. Snippet content is not rendered behind it. Back button on the lock screen exits the app.

**Recent apps:** while lock is on, set `FLAG_SECURE` on the main activity → the recents preview is blank. Side effect, accepted: screenshots of Snippy are blocked while lock is on.

**Widgets while lock is on**
- Rows show **title only**; no content subtitle and no "Image" label.
- The widget's tap action no longer carries the snippet content: tap data is `{ snippetId }` only; content is looked up from storage at tap time.
- Tap within the timeout window → behaves as normal (copy, or the share popup in part 3).
- Tap after the timeout → opens Snippy with the unlock prompt; on success it performs the snippet's action (copy + "Copied!", or the share popup), then the app moves to the background.
- Turning lock on/off re-renders all widgets.

**Files:** `src/context/LockContext.tsx`, `src/storage/LockStorage.ts`, `src/screens/LockScreen.tsx`, Settings additions, widget handler and render changes, a small native method to set and clear `FLAG_SECURE`.

---

## 3. Share-to-app shortcuts

**Snippet form:** a new optional "Quick share apps" field for **every snippet type**. The user picks up to **3** apps from a fixed list. Only apps installed on the phone are offered.

**Curated list** (Android package names):

| App | Package |
|---|---|
| WhatsApp | `com.whatsapp` |
| WhatsApp Business | `com.whatsapp.w4b` |
| Telegram | `org.telegram.messenger` |
| Instagram | `com.instagram.android` |
| Facebook | `com.facebook.katana` |
| Messenger | `com.facebook.orca` |
| X | `com.twitter.android` |
| Snapchat | `com.snapchat.android` |
| TikTok | `com.zhiliaoapp.musically`, `com.ss.android.ugc.trill` |
| LinkedIn | `com.linkedin.android` |
| Gmail | `com.google.android.gm` |
| Messages | `com.google.android.apps.messaging` |

**Play-safe rules (to avoid rejection)**
- Package visibility uses a `<queries>` block listing **only these packages** in `AndroidManifest.xml`. **Never** `QUERY_ALL_PACKAGES`.
- App icons and names are read at runtime from the installed app (`PackageManager`). **No third-party logos are bundled** in Snippy.
- Sharing uses a standard `ACTION_SEND` intent with `setPackage(...)`, with no private or undocumented APIs.

**Data:** `Snippet.shareApps?: string[]` (app ids from the list, max 3). Older snippets without it behave as today. Import/export validation accepts the field.

**Widget tap behaviour**
- Snippet with **no** apps picked → unchanged (one-tap copy, or today's "Copy as…" popup for text + image snippets).
- Snippet **with** apps picked → opens the popup (`CopyChoiceActivity`), which shows:
  - copy options as today (Copy text / Copy image, as relevant to the type);
  - a row of small squares: the chosen apps that are still installed (real icon + name), then a **More…** square that opens the system share sheet. This replaces the old generic "Share" button.
- Uninstalled apps are silently skipped.
- **Instagram, Facebook, Snapchat, TikTok** ignore shared text: Snippy also copies the text to the clipboard and shows a toast like "Text copied, paste it as your caption".
- With app lock on: unlock first (part 2), then the popup.

**Files:** `src/constants/shareApps.ts`, `SnippetFormModal` app picker, a native `getInstalledShareApps()` method that returns icons and names, `CopyChoiceActivity` share row, manifest `<queries>`.

---

## Build & release notes

- `android/` is committed and used directly by EAS, so native changes (manifest `<queries>`, `USE_BIOMETRIC`, `FLAG_SECURE`, `CopyChoiceActivity`, `strings.xml`) are made in `android/` **and** mirrored in `app.json` where a config equivalent exists. Do not run `prebuild --clean`; it would wipe the custom native code.
- New permission: `USE_BIOMETRIC` (normal permission, no runtime prompt).
- **Data safety form: no change.** No new data is collected or shared, and biometrics never leave the device.
- In-app privacy policy: add one line saying app lock uses the device's own authentication and Snippy stores no biometric data.
- After release: add Arabic and Spanish store listings in Play Console.

## Testing

- `npm run type-check` and `npm run lint`.
- On a device or emulator: each language, plus an RTL layout pass in Arabic; switching language and the restart.
- Lock: enable/disable, each timeout, a phone with no screen lock, background and return, recents preview.
- Widgets: locked and unlocked rendering; tap within and after the timeout; snippets with and without share apps.
- Share: each installed curated app; uninstalled apps hidden; caption-copy toast for image-only apps; More… opens the share sheet.

---

## Implementation notes (decided while building)

- **Native popup text** is passed from JS (`nativeCopyChoice.*` keys), not Android `strings.xml`, so it follows the in-app language choice rather than the phone's.
- **Fresh starts always lock** when App lock is on. "Lock after" applies to returning from the background.
- **Lock pause:** opening the camera, gallery, share sheet or Play purchase pauses the lock for that trip only (the trip must start within 5 s, and trips over 10 min still lock).
- **Widget tap while locked** opens Snippy through a deep link carrying a one-time token (`lock_widget_nonce`), so other apps can't trigger an unlock-and-copy.
- **After unlock from the widget:** text/image snippets are copied and Snippy moves to the background; snippets that use the popup ("both" type or with quick-share apps) get the native popup over the home screen.
- **`CopyChoiceActivity`** now has its own task (`taskAffinity=""`, `excludeFromRecents`), so closing it returns to the home screen, not to Snippy.
- **If the phone's screen lock is removed**, App lock turns itself off at the next unlock attempt (removing a screen lock already requires the old PIN).
- **In-app copy button** is unchanged: the in-app "Copy as…" sheet still offers the generic Share. Quick-share apps appear in the widget popup only.
- **Apps that can't take the share** (for example, a text-only snippet sent to Instagram): Snippy copies the text and opens the app, with a "paste it in {app}" toast.
- **Privacy policy** gains "App Lock" and "Sharing to Other Apps" sections.
