import { ArrowDownWideNarrow, Search } from "lucide-react";
import {
  PERIOD,
  SORT,
  DEFAULT_FILTER,
  EVENT_LIMITS,
  DATE_RANGE,
} from "@/constants/events";
import type { DirectoryFilter } from "../paging";

type Props = DirectoryFilter & {
  update: (patch: Partial<DirectoryFilter>) => void;
};
export function DirectoryFilters({
  period: filter,
  sort,
  update,
  q,
  days,
}: Props) {
  return (
    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
      <form
        key={q ?? ""}
        role="search"
        className="flex w-full min-w-0 items-center rounded-full border bg-white pl-4 pr-1 focus-within:ring-2 focus-within:ring-orange-400 md:mr-auto md:w-auto md:flex-1 md:max-w-sm"
        onSubmit={(event) => {
          event.preventDefault();
          const input = event.currentTarget.elements.namedItem(
            "q",
          ) as HTMLInputElement;
          input.value = input.value.trim();
          update({ q: input.value || undefined });
        }}
      >
        <input
          type="search"
          name="q"
          aria-label="Search events"
          placeholder="Search by event title"
          defaultValue={q}
          maxLength={EVENT_LIMITS.title}
          className="h-11 min-w-0 flex-1 outline-none text-base"
        />
        <button
          aria-label="Search"
          className="rounded-full p-2.5 hover:bg-stone-100"
        >
          <Search size={18} />
        </button>
      </form>
      <div className="flex rounded-full bg-[#eeefea] p-1">
        {Object.values(PERIOD).map((tab) => (
          <button
            key={tab}
            className="tab"
            aria-pressed={filter === tab}
            onClick={() => update({ period: tab })}
          >
            {tab}
          </button>
        ))}
      </div>
      {filter === PERIOD.UPCOMING && (
        <label className="flex items-center gap-1.5 rounded-full border bg-white px-2 min-[360px]:px-3 py-2 text-sm">
          <ArrowDownWideNarrow size={16} aria-hidden />
          <select
            aria-label="Sort events"
            className="bg-white font-semibold"
            value={sort}
            onChange={(e) =>
              update({
                sort:
                  Object.values(SORT).find((s) => s === e.target.value) ??
                  DEFAULT_FILTER.sort,
              })
            }
          >
            {Object.values(SORT).map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
      )}
      <select
        aria-label="Date range"
        value={days ?? ""}
        className="rounded-full border bg-white px-3 py-2.5 text-sm font-semibold"
        onChange={(event) =>
          update({
            days: Object.values(DATE_RANGE).find(
              (value) => value === event.target.value,
            ),
          })
        }
      >
        <option value="">All dates</option>
        {Object.values(DATE_RANGE).map((value) => (
          <option key={value} value={value}>
            {filter === PERIOD.PAST ? "Last" : "Next"} {value} days
          </option>
        ))}
      </select>
      {(q || days) && (
        <button
          className="px-2 py-2 text-sm font-semibold underline"
          onClick={() => update({ q: undefined, days: undefined })}
        >
          Clear filters
        </button>
      )}
    </div>
  );
}
