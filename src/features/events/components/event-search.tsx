import { Search, X } from "lucide-react";
import { useForm } from "react-hook-form";
import { EVENT_LIMITS } from "@/constants/events";

export function EventSearch({
  value,
  onSearch,
}: {
  value: string;
  onSearch: (value?: string) => void;
}) {
  const { register, handleSubmit, setValue, setFocus, watch } = useForm({
    values: { q: value },
  });
  const text = watch("q");
  function clear() {
    setValue("q", "");
    onSearch(undefined);
    setFocus("q");
  }
  return (
    <form
      role="search"
      className="flex w-full min-w-0 items-center rounded-full border bg-white pl-4 pr-1 focus-within:ring-2 focus-within:ring-orange-400 md:mr-auto md:w-auto md:flex-1 md:max-w-sm"
      onSubmit={handleSubmit(({ q }) => {
        const term = q.trim();
        setValue("q", term);
        onSearch(term || undefined);
      })}
    >
      <input
        type="search"
        {...register("q", {
          onChange: (event) => {
            if (!event.target.value && value) onSearch(undefined);
          },
        })}
        aria-label="Search events"
        enterKeyHint="search"
        placeholder="Search by event title"
        maxLength={EVENT_LIMITS.title}
        className="h-11 min-w-0 flex-1 outline-none text-base [&::-webkit-search-cancel-button]:hidden"
      />
      {text && (
        <button
          type="button"
          onClick={clear}
          aria-label="Clear search"
          className="rounded-full p-2.5 text-stone-500 hover:bg-stone-100"
        >
          <X size={16} aria-hidden />
        </button>
      )}
      <button
        type="submit"
        aria-label="Search"
        disabled={!text.trim() && !value}
        className="rounded-full p-2.5 enabled:hover:bg-stone-100"
      >
        <Search size={18} aria-hidden />
      </button>
    </form>
  );
}
