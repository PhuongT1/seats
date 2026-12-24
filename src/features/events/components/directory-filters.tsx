import { SearchField } from "@/components/search-field";
import { EVENT_LIMITS } from "@/constants/events";
import { ArrowDownWideNarrow, FilterX } from "lucide-react";
import { PERIOD, SORT, DEFAULT_FILTER, DATE_RANGE } from "@/constants/events";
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
      <SearchField
        label="Search events"
        placeholder="Search by event title"
        maxLength={EVENT_LIMITS.title}
        value={q ?? ""}
        onSearch={(term) => update({ q: term })}
      />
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
          type="button"
          className="inline-flex items-center gap-1.5 px-2 py-2 text-sm font-semibold hover:underline"
          onClick={() => update({ q: undefined, days: undefined })}
        >
          <FilterX size={16} aria-hidden /> Clear filters
        </button>
      )}
    </div>
  );
}
