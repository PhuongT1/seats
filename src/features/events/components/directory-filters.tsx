import { ArrowDownWideNarrow } from "lucide-react";
import { PERIOD, SORT, DEFAULT_FILTER } from "@/constants/events";
import type { DirectoryFilter } from "../paging";

type Props = DirectoryFilter & {
  setFilter: (period: DirectoryFilter["period"]) => void;
  setSort: (sort: DirectoryFilter["sort"]) => void;
};
export function DirectoryFilters({
  period: filter,
  sort,
  setFilter,
  setSort,
}: Props) {
  return (
    <div className="flex flex-wrap items-center gap-2 sm:gap-3 max-sm:justify-between">
      <div className="flex rounded-full bg-[#eeefea] p-1">
        {Object.values(PERIOD).map((tab) => (
          <button
            key={tab}
            className="tab"
            aria-pressed={filter === tab}
            onClick={() => setFilter(tab)}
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
              setSort(
                Object.values(SORT).find((s) => s === e.target.value) ??
                  DEFAULT_FILTER.sort,
              )
            }
          >
            {Object.values(SORT).map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
}
