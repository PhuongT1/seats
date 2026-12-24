"use client";
import { Toaster } from "sonner";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
export function QueryProvider({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: false,
            staleTime: 5000,
            refetchOnWindowFocus: "always",
          },
          mutations: { retry: false, networkMode: "always" },
        },
      }),
  );
  return (
    <QueryClientProvider client={client}>
      {children}
      <Toaster position="top-center" richColors closeButton />
      {process.env.NODE_ENV === "development" && (
        <footer className="wrap flex items-center gap-3 pb-5 text-xs text-stone-500">
          <ReactQueryDevtools initialIsOpen={false} buttonPosition="relative" />
          React Query Devtools
        </footer>
      )}
    </QueryClientProvider>
  );
}
