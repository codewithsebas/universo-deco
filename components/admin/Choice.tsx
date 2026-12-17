"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

/** Radix Select no admite "" como valor: se traduce a este marcador. */
const EMPTY = "__vacio__";

export type ChoiceOption = { value: string; label: string };

/** Select de shadcn controlado que también acepta la opción vacía (""). */
export function Choice<T extends string>({
  id, value, onChange, options, placeholder, disabled, invalid, className, size = "default", label,
}: {
  id?: string;
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
  placeholder?: string;
  disabled?: boolean;
  invalid?: boolean;
  className?: string;
  size?: "sm" | "default";
  label?: string;
}) {
  return (
    // Sin opción vacía en la lista, "" deja ver el placeholder.
    <Select value={value === "" ? (options.some((o) => o.value === "") ? EMPTY : "") : value} onValueChange={(v) => onChange((v === EMPTY ? "" : v) as T)} disabled={disabled}>
      <SelectTrigger id={id} size={size} aria-label={label} aria-invalid={invalid || undefined} className={cn("w-full bg-paper data-[size=default]:h-10", className)}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent position="popper" className="max-h-72">
        {options.map((o) => (
          <SelectItem key={o.value || EMPTY} value={o.value === "" ? EMPTY : o.value}>
            {o.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
