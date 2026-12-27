// Envia ao painel de erros um problema que aconteceu no navegador. Falha em
// silêncio: relatar um erro nunca pode causar outro. Poucas vezes por página
// para um laço de erros não virar uma enxurrada de chamadas.

const MAX_PER_PAGE = 5;
let sent = 0;

// Ruído que não indica defeito do sistema (extensões do navegador, scripts de
// terceiros, medidas de layout).
const IGNORED = [
  /ResizeObserver loop/i,
  /^Script error\.?$/i,
  /chrome-extension:|moz-extension:|safari-extension:/i,
  /Non-Error promise rejection/i,
  /Failed to fetch|NetworkError|Load failed/i,
];

export function reportClientError(error: unknown) {
  if (typeof window === "undefined" || sent >= MAX_PER_PAGE) return;

  const err = error instanceof Error ? error : null;
  const message = (err?.message ?? String(error ?? "")).slice(0, 500);
  const stack = err?.stack?.slice(0, 4000);
  if (
    !message ||
    IGNORED.some((rule) => rule.test(`${message} ${stack ?? ""}`))
  ) {
    return;
  }

  sent += 1;
  try {
    void fetch("/api/errors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message: `${err?.name ?? "Error"}: ${message}`.slice(0, 500),
        stack,
        path: window.location.pathname,
      }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Sem rede ou bloqueado: nada a fazer.
  }
}
