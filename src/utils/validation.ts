import i18n from 'i18next';
import type { Snippet, SnippetFormData } from '../types';
import {
  MAX_CONTENT_LENGTH,
  MAX_TITLE_LENGTH,
  MAX_CATEGORY_LENGTH,
  SNIPPET_ACCENT_COLORS,
} from '../types';

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export function validateSnippetForm(data: SnippetFormData): ValidationResult {
  const errors: Record<string, string> = {};

  const title = data.title.trim();
  if (!title) {
    errors.title = i18n.t('validation.titleRequired');
  } else if (title.length > MAX_TITLE_LENGTH) {
    errors.title = i18n.t('validation.titleTooLong', { max: MAX_TITLE_LENGTH });
  }

  const type = data.type ?? 'text';

  if (type === 'text' || type === 'both') {
    const content = data.content.trim();
    if (!content) {
      errors.content = i18n.t('validation.contentRequired');
    } else if (content.length > MAX_CONTENT_LENGTH) {
      errors.content = i18n.t('validation.contentTooLong', { max: MAX_CONTENT_LENGTH });
    }
  }

  if (type === 'image' || type === 'both') {
    if (!data.imageUri?.trim()) {
      errors.imageUri = i18n.t('validation.imageRequired');
    }
  }

  if (!SNIPPET_ACCENT_COLORS.includes(data.color as typeof SNIPPET_ACCENT_COLORS[number])) {
    errors.color = i18n.t('validation.colorInvalid');
  }

  const category = data.category.trim();
  if (category.length > MAX_CATEGORY_LENGTH) {
    errors.category = i18n.t('validation.categoryTooLong', { max: MAX_CATEGORY_LENGTH });
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

/**
 * Runtime guard that verifies a raw JSON value conforms to the Snippet schema.
 * Used when deserializing untrusted data from MMKV to prevent type confusion.
 */
export function isValidSnippet(value: unknown): value is Snippet {
  if (typeof value !== 'object' || value === null) return false;
  const obj = value as Record<string, unknown>;
  if (
    typeof obj.id !== 'string' ||
    typeof obj.title !== 'string' ||
    typeof obj.content !== 'string' ||
    typeof obj.color !== 'string' ||
    typeof obj.category !== 'string' ||
    typeof obj.orderIndex !== 'number' ||
    typeof obj.dateCreated !== 'number'
  ) return false;
  if (obj.type !== undefined && !['text', 'image', 'both'].includes(obj.type as string)) return false;
  if (obj.imageUri !== undefined && typeof obj.imageUri !== 'string') return false;
  if (
    obj.shareApps !== undefined &&
    (!Array.isArray(obj.shareApps) || !obj.shareApps.every(a => typeof a === 'string'))
  ) return false;
  return true;
}

export function parseSnippetArray(raw: string | undefined): Snippet[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(isValidSnippet)
      .map((s) => ({ ...s, type: s.type ?? 'text' }));
  } catch {
    return [];
  }
}
