import "@fontsource-variable/dm-sans";
import "./globals.css";
import Link from "next/link";
import { Ticket } from "lucide-react";
import { CreateEvent } from "@/components/create-event";

export const metadata = {
  title: { default: "Seats — Explore events", template: "%s · Seats" },
  description: "Find an event, save a seat or join the waitlist.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="border-b border-black/[.08] bg-white">
          <nav className="wrap flex h-[76px] items-center justify-between">
            <Link
              href="/"
              className="flex items-center gap-2 text-[30px] font-black tracking-[-.065em]"
            >
              <Ticket
                className="-rotate-[24deg] text-[#fc542d]"
                size={36}
                strokeWidth={2.8}
              />
              Seats
            </Link>
            <CreateEvent />
          </nav>
        </header>
        <main className="wrap pb-20 pt-9 md:pt-12">{children}</main>
      </body>
    </html>
  );
}
