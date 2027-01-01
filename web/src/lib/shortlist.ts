import { useSyncExternalStore } from "react";
import { MAX_COMPARE } from "@/lib/compare";

// The trips a visitor has saved or picked to compare: lists of program slugs in their own browser
// (localStorage), so no account is needed. Every heart and Compare box on the page reads the same list,
// and other open tabs follow along. Where storage is blocked (some private windows) the lists still
// work until the page is closed.

const SLUG = /^[a-z0-9-]+$/;

function createList(key: string, max = Infinity) {
  let slugs: string[] | null = null;
  const listeners = new Set<() => void>();
  const notify = () => listeners.forEach((listener) => listener());

  function load(): string[] {
    try {
      const stored: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
      return Array.isArray(stored) ? stored.filter((s): s is string => typeof s === "string" && SLUG.test(s)).slice(0, max) : [];
    } catch {
      return [];
    }
  }
  // the same array until something changes, as useSyncExternalStore needs
  const get = () => (slugs ??= load());

  function set(next: string[]) {
    slugs = next;
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {}
    notify();
  }

  // another tab changed the list (a null key means all storage was cleared)
  const onStorage = (e: StorageEvent) => {
    if (e.key !== key && e.key !== null) return;
    slugs = null;
    notify();
  };

  function subscribe(listener: () => void) {
    if (listeners.size === 0) window.addEventListener("storage", onStorage);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
      if (listeners.size === 0) window.removeEventListener("storage", onStorage);
    };
  }

  return {
    get,
    set,
    subscribe,
    remove: (slug: string) => set(get().filter((s) => s !== slug)),
    // false when the list is full and nothing was added
    toggle(slug: string) {
      const now = get();
      if (now.includes(slug)) set(now.filter((s) => s !== slug));
      else if (now.length >= max) return false;
      else set([...now, slug]);
      return true;
    },
  };
}

export const savedTrips = createList("ct_saved");
export const comparedTrips = createList("ct_compare", MAX_COMPARE);

// The slugs in a list, oldest first; null on the server and until the browser's list has been read.
export function useShortlist(list: ReturnType<typeof createList>): string[] | null {
  return useSyncExternalStore<string[] | null>(list.subscribe, list.get, () => null);
}
