import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

export type StepperItem = { key: string; label: string };

// Etapas do passo a passo. A primeira ("Conta criada") já nasce concluída: a
// pessoa começa com a barra andando, e isso é verdade, ela acabou de se
// cadastrar. Estado = número, check ou destaque + texto, nunca só cor.
export function Stepper({
  items,
  current,
}: {
  items: StepperItem[];
  current: number;
}) {
  const total = items.length - 1;
  return (
    <>
      <ol
        aria-label="Etapas da configuração"
        className="hidden items-start sm:flex"
      >
        {items.map((item, index) => {
          const done = index < current;
          const active = index === current;
          return (
            <li
              key={item.key}
              aria-current={active ? "step" : undefined}
              className="flex flex-1 flex-col items-center gap-1.5 text-center first:items-start last:items-end"
            >
              <div className="flex w-full items-center">
                <span
                  className={cn(
                    "h-0.5 flex-1",
                    index === 0
                      ? "invisible"
                      : done || active
                        ? "bg-primary"
                        : "bg-border"
                  )}
                  aria-hidden="true"
                />
                <span
                  className={cn(
                    "flex size-8 shrink-0 items-center justify-center rounded-full border-2 text-sm font-semibold transition-colors",
                    done && "border-primary bg-primary text-primary-foreground",
                    active &&
                      "border-primary text-primary ring-primary/20 ring-4",
                    !done && !active && "text-muted-foreground"
                  )}
                >
                  {done ? (
                    <>
                      <Check className="size-4" aria-hidden="true" />
                      <span className="sr-only">concluída:</span>
                    </>
                  ) : (
                    index
                  )}
                </span>
                <span
                  className={cn(
                    "h-0.5 flex-1",
                    index === items.length - 1
                      ? "invisible"
                      : done
                        ? "bg-primary"
                        : "bg-border"
                  )}
                  aria-hidden="true"
                />
              </div>
              <span
                className={cn(
                  "text-xs",
                  active
                    ? "text-foreground font-medium"
                    : "text-muted-foreground"
                )}
              >
                {item.label}
              </span>
            </li>
          );
        })}
      </ol>

      <div className="flex flex-col gap-2 sm:hidden" aria-hidden="true">
        <div className="flex gap-1">
          {items.map((item, index) => (
            <span
              key={item.key}
              className={cn(
                "h-1.5 flex-1 rounded-full",
                index <= current ? "bg-primary" : "bg-border"
              )}
            />
          ))}
        </div>
        <p className="text-muted-foreground text-xs">
          Etapa {Math.min(current, total)} de {total} ·{" "}
          <span className="text-foreground font-medium">
            {items[current]?.label}
          </span>
        </p>
      </div>
    </>
  );
}
