import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { Snippet, SnippetFormData } from '../types';
import { SnippetStorage } from '../storage/SnippetStorage';
import { syncWidgetData } from '../services/WidgetBridge';
import { deleteSnippetImage } from '../utils/imageStorage';

interface SnippetContextValue {
  snippets: Snippet[];
  isLoading: boolean;
  addSnippet: (form: SnippetFormData) => Promise<Snippet>;
  updateSnippet: (id: string, form: SnippetFormData) => Snippet | null;
  deleteSnippet: (id: string) => void;
  reorderSnippets: (orderedIds: string[]) => void;
  togglePin: (id: string) => void;
}

const SnippetContext = createContext<SnippetContextValue | null>(null);

export function SnippetProvider({ children }: { children: React.ReactNode }) {
  const [snippets, setSnippets] = useState<Snippet[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const mounted = useRef(true);

  const sortSnippets = (list: Snippet[]) =>
    [...list].sort((a, b) => {
      if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
      return a.orderIndex - b.orderIndex;
    });

  useEffect(() => {
    const all = sortSnippets(SnippetStorage.getAll());
    if (mounted.current) {
      setSnippets(all);
      setIsLoading(false);
      // Sync initial data to widget on app launch
      void syncWidgetData(all);
    }
    return () => {
      mounted.current = false;
    };
  }, []);

  const addSnippet = useCallback(async (form: SnippetFormData): Promise<Snippet> => {
    const created = await SnippetStorage.create(form);
    setSnippets((prev) => {
      const next = sortSnippets([...prev, created]);
      void syncWidgetData(next);
      return next;
    });
    return created;
  }, []);

  const updateSnippet = useCallback(
    (id: string, form: SnippetFormData): Snippet | null => {
      const old = SnippetStorage.getAll().find((s) => s.id === id);
      const updated = SnippetStorage.update(id, form);
      if (!updated) return null;
      if (old?.imageUri && old.imageUri !== updated.imageUri) {
        void deleteSnippetImage(old.imageUri);
      }
      setSnippets((prev) => {
        const next = prev.map((s) => (s.id === id ? updated : s));
        void syncWidgetData(next);
        return next;
      });
      return updated;
    },
    [],
  );

  const deleteSnippet = useCallback((id: string): void => {
    const deleted = SnippetStorage.delete(id);
    if (deleted?.imageUri) {
      void deleteSnippetImage(deleted.imageUri);
    }
    setSnippets((prev) => {
      const next = prev.filter((s) => s.id !== id);
      void syncWidgetData(next);
      return next;
    });
  }, []);

  const reorderSnippets = useCallback((orderedIds: string[]): void => {
    SnippetStorage.reorder(orderedIds);
    setSnippets((prev) => {
      const map = new Map(prev.map((s) => [s.id, s]));
      return orderedIds
        .map((id, i) => {
          const s = map.get(id);
          return s ? { ...s, orderIndex: i } : null;
        })
        .filter((s): s is Snippet => s !== null);
    });
  }, []);

  const togglePin = useCallback((id: string): void => {
    const updated = SnippetStorage.togglePin(id);
    if (!updated) return;
    setSnippets((prev) => {
      const next = sortSnippets(prev.map((s) => (s.id === id ? updated : s)));
      void syncWidgetData(next);
      return next;
    });
  }, []);

  const value = useMemo<SnippetContextValue>(
    () => ({
      snippets,
      isLoading,
      addSnippet,
      updateSnippet,
      deleteSnippet,
      reorderSnippets,
      togglePin,
    }),
    [snippets, isLoading, addSnippet, updateSnippet, deleteSnippet, reorderSnippets, togglePin],
  );

  return (
    <SnippetContext.Provider value={value}>{children}</SnippetContext.Provider>
  );
}

export function useSnippets(): SnippetContextValue {
  const ctx = useContext(SnippetContext);
  if (!ctx) throw new Error('useSnippets must be used within SnippetProvider');
  return ctx;
}
