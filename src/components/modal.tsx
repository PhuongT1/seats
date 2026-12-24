"use client";
import { Dialog, DialogTitle, DialogContent } from "./ui/dialog";
export function Modal({
  busy = false,
  title,
  close,
  children,
}: {
  busy?: boolean;
  title: string;
  close: () => void;
  children: React.ReactNode;
}) {
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) close();
      }}
    >
      <DialogContent busy={busy} aria-busy={busy} aria-describedby={undefined}>
        <DialogTitle className="pr-8 text-2xl font-bold tracking-tight">
          {title}
        </DialogTitle>
        {children}
      </DialogContent>
    </Dialog>
  );
}
