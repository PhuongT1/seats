import { useEffect, useRef } from "react";

// The visible button remains usable by keyboard and browsers without an observer.
export function useInfiniteScroll(enabled: boolean, load: () => void) {
  const target = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = target.current;
    if (!enabled || !element || typeof IntersectionObserver === "undefined")
      return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          observer.disconnect();
          load();
        }
      },
      { rootMargin: "0px 0px 80px" },
    );
    // Tall viewports can include the sentinel before the first interaction.
    const observe = () => observer.observe(element);
    if (window.scrollY > 0) observe();
    else
      window.addEventListener("scroll", observe, { once: true, passive: true });
    return () => {
      window.removeEventListener("scroll", observe);
      observer.disconnect();
    };
  }, [enabled, load]);
  return target;
}
