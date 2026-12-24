import { PAGINATION } from "@/constants/pagination";
import { inspectorEnabled } from "@/features/database/access";
import { positive } from "@/features/database/inspector-params";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Database } from "lucide-react";
import { SchemaDiagram } from "@/features/database/schema-diagram";
import { RelatedRows } from "@/features/database/related-rows";
import { inspectDatabase } from "@/features/database/inspector";

export const dynamic = "force-dynamic";
export const metadata = { title: "Database", robots: { index: false } };
type Query = { event?: string; eventPage?: string };
export default async function DatabasePage({
  searchParams,
}: {
  searchParams: Promise<Query>;
}) {
  if (!inspectorEnabled()) notFound();
  const query = await searchParams;
  const { tables, ...related } = await inspectDatabase(
    positive(query.event),
    PAGINATION.first,
    positive(query.eventPage) ?? PAGINATION.first,
  );
  return (
    <div className="space-y-7">
      <div className="flex items-center justify-between">
        <Link
          className="flex items-center gap-2 text-sm font-semibold"
          href="/"
        >
          <ArrowLeft size={16} /> All events
        </Link>
        <span className="chip bg-emerald-100 text-emerald-900">
          Local · Read only
        </span>
      </div>
      <div>
        <p className="muted flex items-center gap-2">
          <Database size={17} /> PostgreSQL 17 / public
        </p>
        <h1 className="my-2 text-4xl font-bold tracking-tight">
          Database explorer
        </h1>
        <p className="muted">
          One event can have many registrations. Each registration belongs to
          exactly one event.
        </p>
      </div>
      <SchemaDiagram tables={tables} />
      <RelatedRows {...related} />
    </div>
  );
}
