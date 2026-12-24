"use client";
import { Dialog, DialogTitle, DialogContent } from "./ui/dialog";
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: React.ReactNode;
}) {
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent aria-describedby={undefined}>
        <DialogTitle className="pr-8 text-2xl font-bold tracking-tight">
          {title}
        </DialogTitle>
        {children}
      </DialogContent>
    </Dialog>
  );
}
