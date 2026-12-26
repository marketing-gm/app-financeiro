import type { ReactNode } from "react";
import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

// Opção grande, tocável, de escolha única. É um botão com role="radio" dentro
// de um radiogroup; o estado nunca depende só de cor (ganha marca de check).
export function ChoiceCard({
  selected,
  icon,
  title,
  description,
  onSelect,
}: {
  selected: boolean;
  icon: ReactNode;
  title: string;
  description: string;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        "flex min-h-24 flex-1 items-start gap-3 rounded-xl border p-4 text-left transition-colors",
        "focus-visible:ring-ring focus-visible:ring-2 focus-visible:outline-hidden",
        selected
          ? "border-primary bg-primary/5 ring-primary ring-1"
          : "hover:bg-muted/60"
      )}
    >
      <span
        className="bg-muted text-foreground mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg"
        aria-hidden="true"
      >
        {icon}
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="font-medium">{title}</span>
        <span className="text-muted-foreground text-sm">{description}</span>
      </span>
      <span
        className={cn(
          "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border",
          selected && "border-primary bg-primary text-primary-foreground"
        )}
        aria-hidden="true"
      >
        {selected && <Check className="size-3" />}
      </span>
    </button>
  );
}
