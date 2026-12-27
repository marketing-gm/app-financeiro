"use client";

import { useState, useTransition } from "react";
import { Bell, CheckCheck, Check } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { resolveAllErrors, resolveError } from "@/server/errors/actions";
import type { ErrorPanel } from "@/server/errors/queries";

const dateTime = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Recife",
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

// Sininho do administrador da plataforma: erros técnicos do sistema, já sem
// dados pessoais. Quem não é administrador nem recebe este componente.
export function ErrorBell({ panel }: { panel: ErrorPanel }) {
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const { openCount, items } = panel;

  function run(action: () => Promise<{ error: string } | { success: true }>) {
    startTransition(async () => {
      const result = await action();
      if ("error" in result) toast.error(result.error);
    });
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          aria-label={
            openCount > 0
              ? `Alertas do sistema: ${openCount} erro${openCount > 1 ? "s" : ""} em aberto`
              : "Alertas do sistema: nenhum erro em aberto"
          }
        >
          <Bell className="size-4" aria-hidden />
          {openCount > 0 && (
            <span
              aria-hidden
              className="bg-destructive text-destructive-foreground absolute -top-0.5 -right-0.5 flex min-w-4 items-center justify-center rounded-full px-1 text-[10px] leading-4 font-semibold"
            >
              {openCount > 99 ? "99+" : openCount}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[min(26rem,calc(100vw-2rem))] p-0">
        <div className="flex items-center justify-between gap-2 border-b px-3 py-2">
          <p className="text-sm font-semibold">Alertas do sistema</p>
          {openCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              disabled={pending}
              onClick={() => run(resolveAllErrors)}
            >
              <CheckCheck className="size-4" aria-hidden />
              Resolver todos
            </Button>
          )}
        </div>

        {items.length === 0 ? (
          <p className="text-muted-foreground px-3 py-8 text-center text-sm">
            Nenhum erro em aberto. Está tudo funcionando.
          </p>
        ) : (
          <ul className="max-h-[60vh] divide-y overflow-y-auto">
            {items.map((item) => (
              <li key={item.id} className="space-y-1 px-3 py-2.5">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-medium break-words">
                    {item.message}
                  </p>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-7 shrink-0"
                    disabled={pending}
                    onClick={() => run(() => resolveError(item.id))}
                    aria-label="Marcar como resolvido"
                  >
                    <Check className="size-4" aria-hidden />
                  </Button>
                </div>
                <p className="text-muted-foreground text-xs">
                  {item.source === "browser"
                    ? "Navegador"
                    : `Servidor · ${item.location}`}
                  {item.path ? ` · ${item.path}` : ""}
                </p>
                <p className="text-muted-foreground text-xs">
                  {item.occurrences} {item.occurrences === 1 ? "vez" : "vezes"}{" "}
                  · última em {dateTime.format(new Date(item.lastSeenAt))}
                  {item.digest ? ` · código ${item.digest}` : ""}
                </p>
                {item.stack && (
                  <details className="text-xs">
                    <summary className="text-muted-foreground cursor-pointer">
                      Detalhes técnicos
                    </summary>
                    <pre className="bg-muted mt-1 max-h-40 overflow-auto rounded p-2 text-[11px] whitespace-pre-wrap">
                      {item.stack}
                    </pre>
                  </details>
                )}
              </li>
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  );
}
