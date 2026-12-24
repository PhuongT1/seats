import { Input } from "./ui/input";
import { useId, type ComponentPropsWithRef } from "react";
type Props = ComponentPropsWithRef<"input"> & { label: string; error?: string };
export function FormField({ label, error, ...props }: Props) {
  const id = useId();
  return (
    <div className="grid min-w-0 gap-2">
      <label htmlFor={id}>{label}</label>
      <Input
        {...props}
        id={id}
        aria-invalid={!!error}
        aria-describedby={error ? id + "-error" : undefined}
        className="aria-invalid:border-red-600 aria-invalid:bg-red-50/40 aria-invalid:focus-visible:ring-red-500"
      />
      {error && (
        <span id={id + "-error"} role="alert" className="text-sm text-red-700">
          {error}
        </span>
      )}
    </div>
  );
}
