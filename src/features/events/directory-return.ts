import { PATHS } from "@/constants/events";
const key = "seats:directory-return";
export function rememberDirectory(id: number) {
  try {
    sessionStorage.setItem(
      key,
      JSON.stringify({
        id,
        url: location.pathname + location.search + location.hash,
        y: scrollY,
        length: history.length,
      }),
    );
  } catch {
    /* Storage may be blocked. Native Back still works. */
  }
}
export function fromDirectory(id: number) {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) ?? "null");
    if (saved?.id !== id) return false;
    // History length can stay constant after Back followed by a new navigation.
    const navigation = (
      window as Window & {
        navigation?: {
          currentEntry?: { index: number };
          entries(): Array<{ url: string | null }>;
        };
      }
    ).navigation;
    if (navigation?.currentEntry) {
      const previous = navigation.entries()[navigation.currentEntry.index - 1];
      return previous?.url === location.origin + saved.url;
    }
    return history.length === saved.length + 1;
  } catch {
    return false;
  }
}
export function restoreDirectory() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key) ?? "null");
    if (
      !saved ||
      location.pathname !== PATHS.home ||
      saved.url !== location.pathname + location.search + location.hash
    )
      return;
    sessionStorage.removeItem(key);
    window.scrollTo(0, saved.y);
    return true;
  } catch {
    /* Leave restoration to the browser. */
  }
}
