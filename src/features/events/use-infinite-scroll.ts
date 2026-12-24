import { useEffect, useRef } from "react";

// The visible button remains usable by keyboard and browsers without an observer.
export function useInfiniteScroll(
  enabled: boolean,
  load: () => void,
  restored: { current: boolean },
) {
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
    // Restoring the previous scroll offset must not append another page.
    const gestures = ["wheel", "touchmove", "keydown", "pointerdown"];
    function resume() {
      restored.current = false;
      for (const gesture of gestures)
        window.removeEventListener(gesture, resume);
    }
    if (restored.current) {
      for (const gesture of gestures)
        window.addEventListener(gesture, resume, { passive: true });
    }
    let previous = window.scrollY;
    const observe = () => {
      const movedDown = window.scrollY > previous;
      previous = window.scrollY;
      if (!movedDown || restored.current) return;
      window.removeEventListener("scroll", observe);
      observer.observe(element);
    };

    window.addEventListener("scroll", observe, { passive: true });
    return () => {
      window.removeEventListener("scroll", observe);
      observer.disconnect();
      for (const gesture of gestures)
        window.removeEventListener(gesture, resume);
    };
  }, [enabled, load, restored]);
  return target;
}
