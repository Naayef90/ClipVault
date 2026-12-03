/**
 * Apps a snippet can be sent to straight from the widget popup.
 *
 * Play policy: Snippy may only look up these exact packages, which are
 * declared in AndroidManifest.xml <queries>. Keep both lists in sync and
 * never add QUERY_ALL_PACKAGES. Icons and names come from the installed apps
 * at runtime; no third-party logos are bundled.
 */
export interface ShareApp {
  id: string;
  /** Fallback name; the installed app's own label is shown when available. */
  name: string;
  /** Package names, in order of preference (some apps have regional variants). */
  packages: string[];
  /** Ignores text sent with a share, so Snippy copies the text for pasting. */
  dropsText?: boolean;
}

export const SHARE_APPS: readonly ShareApp[] = [
  { id: 'whatsapp', name: 'WhatsApp', packages: ['com.whatsapp'] },
  { id: 'whatsapp_business', name: 'WhatsApp Business', packages: ['com.whatsapp.w4b'] },
  { id: 'telegram', name: 'Telegram', packages: ['org.telegram.messenger'] },
  { id: 'instagram', name: 'Instagram', packages: ['com.instagram.android'], dropsText: true },
  { id: 'facebook', name: 'Facebook', packages: ['com.facebook.katana'], dropsText: true },
  { id: 'messenger', name: 'Messenger', packages: ['com.facebook.orca'] },
  { id: 'x', name: 'X', packages: ['com.twitter.android'] },
  { id: 'snapchat', name: 'Snapchat', packages: ['com.snapchat.android'], dropsText: true },
  { id: 'tiktok', name: 'TikTok', packages: ['com.zhiliaoapp.musically', 'com.ss.android.ugc.trill'], dropsText: true },
  { id: 'linkedin', name: 'LinkedIn', packages: ['com.linkedin.android'] },
  { id: 'gmail', name: 'Gmail', packages: ['com.google.android.gm'] },
  { id: 'messages', name: 'Messages', packages: ['com.google.android.apps.messaging'] },
];

export const MAX_SHARE_APPS = 3;

const BY_ID = new Map(SHARE_APPS.map(a => [a.id, a]));

export function isShareAppId(id: string): boolean {
  return BY_ID.has(id);
}

/** Every package Snippy may query. Must match the manifest's <queries>. */
export const ALL_SHARE_PACKAGES: string[] = SHARE_APPS.flatMap(a => a.packages);

/**
 * What the native popup needs for a snippet's chosen apps: one entry per app,
 * candidate packages joined with "|" (the popup uses the first installed one),
 * plus the packages that drop text.
 */
export function shareTargetsFor(ids: readonly string[] | undefined): {
  shareApps: string[];
  dropsTextPackages: string[];
} {
  const apps = (ids ?? []).map(id => BY_ID.get(id)).filter((a): a is ShareApp => !!a).slice(0, MAX_SHARE_APPS);
  return {
    shareApps: apps.map(a => a.packages.join('|')),
    dropsTextPackages: apps.filter(a => a.dropsText).flatMap(a => a.packages),
  };
}
