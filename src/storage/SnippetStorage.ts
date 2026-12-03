import type { Snippet, SnippetFormData } from '../types';
import { MAX_SHARE_APPS, isShareAppId } from '../constants/shareApps';

/** Known app ids only, no repeats, at most 3. */
function cleanShareApps(ids: string[] | undefined): string[] | undefined {
  const clean = [...new Set(ids ?? [])].filter(isShareAppId).slice(0, MAX_SHARE_APPS);
  return clean.length ? clean : undefined;
}
import { parseSnippetArray } from '../utils/validation';
import { generateSecureId } from '../utils/security';
import { getMMKV } from './mmkvInstance';
import { writeWidgetCache } from './widgetCache';

const SNIPPETS_KEY = 'user_snippets_v1';

function readAll(): Snippet[] {
  const raw = getMMKV().getString(SNIPPETS_KEY);
  return parseSnippetArray(raw);
}

function sortForWidget(snippets: Snippet[]): Snippet[] {
  return [...snippets].sort((a, b) => {
    if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
    return a.orderIndex - b.orderIndex;
  });
}

function writeAll(snippets: Snippet[]): void {
  getMMKV().set(SNIPPETS_KEY, JSON.stringify(snippets));
  writeWidgetCache(JSON.stringify(sortForWidget(snippets)));
}

export const SnippetStorage = {
  getAll(): Snippet[] {
    return readAll();
  },

  async create(form: SnippetFormData): Promise<Snippet> {
    const all = readAll();
    const maxOrder = all.reduce((m, s) => Math.max(m, s.orderIndex), -1);
    const snippet: Snippet = {
      id: await generateSecureId(),
      type: form.type ?? 'text',
      title: form.title.trim(),
      content: form.content.trim(),
      imageUri: form.imageUri,
      color: form.color,
      category: form.category.trim() || 'General',
      shareApps: cleanShareApps(form.shareApps),
      orderIndex: maxOrder + 1,
      dateCreated: Date.now(),
    };
    writeAll([...all, snippet]);
    return snippet;
  },

  update(id: string, form: SnippetFormData): Snippet | null {
    const all = readAll();
    const idx = all.findIndex((s) => s.id === id);
    if (idx === -1) return null;
    const updated: Snippet = {
      ...all[idx],
      type: form.type ?? 'text',
      title: form.title.trim(),
      content: form.content.trim(),
      imageUri: form.imageUri,
      color: form.color,
      category: form.category.trim() || 'General',
      shareApps: cleanShareApps(form.shareApps),
    };
    all[idx] = updated;
    writeAll(all);
    return updated;
  },

  delete(id: string): Snippet | null {
    const all = readAll();
    const target = all.find((s) => s.id === id) ?? null;
    const filtered = all.filter((s) => s.id !== id);
    if (filtered.length === all.length) return null;
    const reindexed = filtered.map((s, i) => ({ ...s, orderIndex: i }));
    writeAll(reindexed);
    return target;
  },

  reorder(orderedIds: string[]): void {
    const all = readAll();
    const map = new Map(all.map((s) => [s.id, s]));
    const reordered: Snippet[] = [];
    orderedIds.forEach((id, i) => {
      const snippet = map.get(id);
      if (snippet) reordered.push({ ...snippet, orderIndex: i });
    });
    writeAll(reordered);
  },

  togglePin(id: string): Snippet | null {
    const all = readAll();
    const idx = all.findIndex((s) => s.id === id);
    if (idx === -1) return null;
    all[idx] = { ...all[idx], pinned: !all[idx].pinned };
    writeAll(all);
    return all[idx];
  },

  clear(): void {
    getMMKV().delete(SNIPPETS_KEY);
  },
};
