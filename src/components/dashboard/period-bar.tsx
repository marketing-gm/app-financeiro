"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, ChevronLeft, ChevronRight, Filter } from "lucide-react";

import {
  periodPresets,
  periodTitle,
  stepPeriod,
  type Period,
} from "@/lib/finance/period";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

// Filtro de período do Dashboard: só o período atual (com setas para andar) e
// um funil que abre os atalhos e a escolha livre de meses.
export function PeriodBar({
  de,
  ate,
  view,
  currentMonth,
}: Period & { view: string; currentMonth: string }) {
  const router = useRouter();
  const presets = periodPresets(currentMonth);
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState(de);
  const [to, setTo] = useState(ate);

  // Um ponto no funil avisa que o período não é o mês atual.
  const filtered = de !== currentMonth || ate !== currentMonth;

  const href = (period: Period) =>
    `/?visao=${view}&de=${period.de}&ate=${period.ate}`;

  return (
    <div className="flex items-center gap-1 print:hidden">
      <Button variant="ghost" size="icon" className="size-8" asChild>
        <Link
          href={href(stepPeriod({ de, ate }, -1))}
          aria-label="Período anterior"
        >
          <ChevronLeft />
        </Link>
      </Button>
      <span className="min-w-36 px-1 text-center text-sm font-medium first-letter:uppercase">
        {periodTitle({ de, ate })}
      </span>
      <Button variant="ghost" size="icon" className="size-8" asChild>
        <Link
          href={href(stepPeriod({ de, ate }, 1))}
          aria-label="Próximo período"
        >
          <ChevronRight />
        </Link>
      </Button>

      <Popover
        open={open}
        onOpenChange={(next) => {
          if (next) {
            setFrom(de);
            setTo(ate);
          }
          setOpen(next);
        }}
      >
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            size="icon"
            className="relative ml-1 size-8"
            aria-label="Filtrar período"
          >
            <Filter />
            {filtered && (
              <span
                className="bg-primary absolute -top-0.5 -right-0.5 size-2 rounded-full"
                aria-hidden="true"
              />
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent>
          <div role="group" aria-label="Atalhos de período">
            <p className="text-muted-foreground px-2 pb-1 text-xs font-medium">
              Atalhos
            </p>
            <ul className="flex flex-col">
              {presets.map((preset) => {
                const active = preset.de === de && preset.ate === ate;
                return (
                  <li key={preset.label}>
                    <Link
                      href={href(preset)}
                      aria-current={active ? "true" : undefined}
                      onClick={() => setOpen(false)}
                      className={cn(
                        "hover:bg-muted flex items-center justify-between rounded-md px-2 py-1.5 text-sm",
                        active && "bg-muted font-medium"
                      )}
                    >
                      {preset.label}
                      {active && (
                        <Check className="size-4" aria-hidden="true" />
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          <form
            className="mt-3 flex flex-col gap-3 border-t pt-3"
            onSubmit={(event) => {
              event.preventDefault();
              if (!from || !to) return;
              setOpen(false);
              router.push(
                href(from <= to ? { de: from, ate: to } : { de: to, ate: from })
              );
            }}
          >
            <p className="text-muted-foreground px-2 text-xs font-medium">
              Escolher meses
            </p>
            <div className="grid grid-cols-2 gap-2 px-2">
              <div className="flex flex-col gap-1">
                <Label htmlFor="period-from" className="text-xs">
                  De
                </Label>
                <Input
                  id="period-from"
                  type="month"
                  className="h-8"
                  value={from}
                  onChange={(event) => setFrom(event.target.value)}
                />
              </div>
              <div className="flex flex-col gap-1">
                <Label htmlFor="period-to" className="text-xs">
                  Até
                </Label>
                <Input
                  id="period-to"
                  type="month"
                  className="h-8"
                  value={to}
                  onChange={(event) => setTo(event.target.value)}
                />
              </div>
            </div>
            <Button type="submit" size="sm" className="mx-2">
              Aplicar
            </Button>
          </form>
        </PopoverContent>
      </Popover>
    </div>
  );
}
