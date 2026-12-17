import { CheckIcon } from "./Icons";

const labels = ["Carrito", "Datos y envío", "Pago"];

export default function Steps({ current }: { current: 1 | 2 | 3 }) {
  return (
    <ol className="flex items-center gap-2 sm:gap-3">
      {labels.map((l, i) => {
        const n = i + 1;
        const done = n < current;
        const active = n === current;
        return (
          <li key={l} className="flex items-center gap-2 sm:gap-3">
            <span
              className={`grid size-7 place-items-center rounded-full border text-xs font-semibold ${
                active ? "border-ink bg-ink text-white" : done ? "border-gold text-gold" : "border-line text-muted"
              }`}
            >
              {done ? <CheckIcon className="size-3.5" /> : n}
            </span>
            <span className={`hidden text-sm sm:inline ${active ? "font-medium" : "text-muted"}`}>{l}</span>
            {n < 3 && <span className="h-px w-6 bg-line sm:w-12" />}
          </li>
        );
      })}
    </ol>
  );
}
