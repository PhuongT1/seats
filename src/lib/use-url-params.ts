"use client";
import { useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import { PARAMS_CHANGED } from "./url-state";

function subscribe(notify: () => void) {
  window.addEventListener(PARAMS_CHANGED, notify);
  window.addEventListener("popstate", notify);
  return () => {
    window.removeEventListener(PARAMS_CHANGED, notify);
    window.removeEventListener("popstate", notify);
  };
}

// Radix needs the selected tab before the next focus event. Next may still
// be transitioning to a history entry that the browser already committed.
export function useUrlParams() {
  const serverParams = useSearchParams();
  const search = useSyncExternalStore(
    subscribe,
    () => window.location.search,
    () => serverParams.toString(),
  );
  return new URLSearchParams(search);
}
