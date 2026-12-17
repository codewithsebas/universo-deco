"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import type { ActionResult } from "@/lib/errors";
import { Spinner } from "./ui";

/** Botón con confirmación que ejecuta una Server Action y muestra el resultado. */
export function ConfirmAction<T>({
  trigger, title, description, confirmLabel = "Confirmar", destructive = true, action, success, redirectTo,
}: {
  trigger: React.ReactNode;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
  action: () => Promise<ActionResult<T>>;
  success: string | ((data: T) => string);
  redirectTo?: string;
}) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <AlertDialog open={open} onOpenChange={(o) => !pending && setOpen(o)}>
      <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="rounded-full" disabled={pending}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            disabled={pending}
            className={destructive ? "rounded-full bg-danger text-white hover:bg-danger/90" : "rounded-full bg-ink text-white hover:bg-gold"}
            onClick={(e) => {
              e.preventDefault();
              start(async () => {
                const res = await action();
                if (!res.ok) {
                  toast.error(res.error);
                  return;
                }
                toast.success(typeof success === "function" ? success(res.data) : success);
                setOpen(false);
                if (redirectTo) router.push(redirectTo);
                else router.refresh();
              });
            }}
          >
            {pending && <Spinner />} {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
