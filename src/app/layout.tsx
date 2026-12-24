import "@fontsource-variable/dm-sans";
import "./globals.css";
import { QueryProvider } from "./query-provider";
import Link from "next/link";
import { inspectorEnabled } from "@/features/database/access";
import { Navigation } from "@/components/navigation";
import { PATHS } from "@/constants/events";
import { Ticket } from "lucide-react";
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
            <nav
              aria-label="Main"
              className="wrap grid grid-cols-[1fr_auto] items-center py-2 sm:flex sm:min-h-[76px] sm:gap-5"
            >
              <Link
                href={PATHS.home}
                className="mr-auto flex items-center gap-1 text-2xl min-[360px]:gap-2 min-[360px]:text-[30px] font-black tracking-[-.065em]"
              >
                <Ticket
                  className="-rotate-[24deg] text-[#fc542d]"
                  size={36}
                  strokeWidth={2.8}
                />
                Seats
              </Link>
              <div className="col-span-2 row-start-2 mt-1 sm:mt-0">
                <Navigation showDatabase={inspectorEnabled()} />
              </div>
              <CreateEvent />
            </nav>
          </header>
          <main className="wrap pb-20 pt-9 md:pt-12">{children}</main>
        </QueryProvider>
      </body>
    </html>
  );
}
