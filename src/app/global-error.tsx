"use client";

import { reportClientError } from "@/lib/report-client-error";
import { useEffect } from "react";

// Último recurso: só aparece se o próprio layout raiz quebrar. Como ele
// substitui a página inteira, não dá para usar os componentes do sistema
// (os estilos não são carregados), então a tela é simples e autônoma.
export default function GlobalError({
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
    <html lang="pt-BR">
      <body
        style={{
          fontFamily: "system-ui, sans-serif",
          display: "flex",
          minHeight: "100vh",
          alignItems: "center",
          justifyContent: "center",
          margin: 0,
          padding: "1.5rem",
          textAlign: "center",
        }}
      >
        <main style={{ maxWidth: "26rem" }}>
          <h1 style={{ fontSize: "1.25rem", marginBottom: "0.5rem" }}>
            Algo deu errado
          </h1>
          <p style={{ color: "#555", lineHeight: 1.5 }}>
            Não foi possível carregar o Domínio Financeiro. Seus dados estão
            seguros. Tente novamente em instantes.
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              marginTop: "1rem",
              padding: "0.6rem 1.2rem",
              borderRadius: "0.5rem",
              border: "1px solid #ccc",
              background: "#fff",
              cursor: "pointer",
              fontSize: "1rem",
            }}
          >
            Tentar de novo
          </button>
          {error.digest ? (
            <p style={{ color: "#888", fontSize: "0.8rem", marginTop: "1rem" }}>
              Código do erro: {error.digest}
            </p>
          ) : null}
        </main>
      </body>
    </html>
  );
}
