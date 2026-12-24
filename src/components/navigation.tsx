"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, Database } from "lucide-react";
import { PATHS } from "@/constants/events";

export function Navigation({ showDatabase }: { showDatabase: boolean }) {
  const current = usePathname();
  const links = [
    { href: PATHS.home, label: "Events", icon: CalendarDays },
    ...(showDatabase
      ? [{ href: PATHS.database, label: "Database", icon: Database }]
      : []),
  ];
  return (
    <div className="flex items-center gap-1 sm:gap-2">
      {links.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          aria-label={label}
          title={label}
          aria-current={
            current === href ||
            (href === PATHS.home && current.startsWith(PATHS.events + "/"))
              ? "page"
              : undefined
          }
          className="flex items-center gap-1.5 rounded-full px-2 sm:px-3 py-2.5 text-sm font-semibold hover:bg-stone-100 aria-[current=page]:bg-orange-50 aria-[current=page]:text-orange-800"
        >
          <Icon size={18} aria-hidden />
          <span>{label}</span>
        </Link>
      ))}
    </div>
  );
}
