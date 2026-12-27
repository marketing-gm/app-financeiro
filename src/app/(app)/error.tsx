"use client";

import { reportClientError } from "@/lib/report-client-error";
import { useEffect } from "react";
import Link from "next/link";
import { TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";

// Falha ao desenhar uma tela: o menu e o restante do sistema continuam de pé
// e a pessoa pode tentar de novo sem perder o lugar onde estava.
export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Se o erro veio do servidor (tem código), ele já foi registrado lá.
    if (!error.digest) reportClientError(error);
  }, [error]);

  return (
    <div
      role="alert"
      className="mx-auto flex max-w-md flex-col items-center gap-3 py-16 text-center"
    >
      <span className="flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <TriangleAlert className="size-6" aria-hidden />
      </span>
      <h1 className="text-lg font-semibold">
        Não foi possível abrir esta tela
      </h1>
      <p className="text-sm text-muted-foreground">
        Seus dados estão seguros. O erro foi registrado para ser corrigido.
        Tente novamente; se continuar, volte ao início.
      </p>
      <div className="mt-2 flex gap-2">
        <Button onClick={reset}>Tentar de novo</Button>
        <Button variant="outline" asChild>
          <Link href="/">Voltar ao início</Link>
        </Button>
      </div>
      {error.digest ? (
        <p className="text-xs text-muted-foreground">
          Código do erro: {error.digest}
        </p>
      ) : null}
    </div>
  );
}
