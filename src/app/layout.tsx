import "@fontsource-variable/dm-sans";
import "./globals.css";
import { QueryProvider } from "./query-provider";
import Link from "next/link";
import { Database, Ticket } from "lucide-react";
import { CreateEvent } from "@/features/events/components/create-event";

export const metadata = {
  title: { default: "Seats — Explore events", template: "%s · Seats" },
  description: "Find an event, save a seat or join the waitlist.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <QueryProvider>
          <header className="border-b border-black/[.08] bg-white">
            <nav className="wrap flex h-[76px] items-center justify-between">
              <Link
                href="/"
                className="flex items-center gap-1 text-2xl min-[360px]:gap-2 min-[360px]:text-[30px] font-black tracking-[-.065em]"
              >
                <Ticket
                  className="-rotate-[24deg] text-[#fc542d]"
                  size={36}
                  strokeWidth={2.8}
                />
                Seats
              </Link>
              <div className="flex items-center gap-2 sm:gap-5">
                {process.env.NODE_ENV === "development" &&
                  process.env.DATABASE_MODE === "embedded" && (
                    <Link
                      href="/database"
                      aria-label="Database"
                      title="Database"
                      className="flex items-center gap-2 rounded-full p-2 text-sm font-semibold hover:bg-stone-100"
                    >
                      <Database size={18} />
                      <span className="hidden sm:inline">Database</span>
                    </Link>
                  )}
                <CreateEvent />
              </div>
            </nav>
          </header>
          <main className="wrap pb-20 pt-9 md:pt-12">{children}</main>
        </QueryProvider>
      </body>
    </html>
  );
}
