import { LoaderCircle } from "lucide-react";
import { Button, type ButtonProps } from "./ui/button";

type Props = ButtonProps & { pending: boolean; pendingText: string };
export function PendingButton({
  pending,
  pendingText,
  children,
  disabled,
  ...props
}: Props) {
  return (
    <Button
      {...props}
      aria-label={pending ? pendingText : props["aria-label"]}
      disabled={disabled || pending}
      aria-busy={pending}
    >
      {pending ? (
        <>
          <LoaderCircle aria-hidden className="animate-spin" />
          <span>{pendingText}</span>
        </>
      ) : (
        children
      )}
    </Button>
  );
}
