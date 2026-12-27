import type { Instrumentation } from "next";

// Erros inesperados de telas, rotas de API e server actions caem aqui. O
// registro vai para o painel de erros (sininho) e nunca atrapalha a resposta.
export const onRequestError: Instrumentation.onRequestError = async (
  error,
  request,
  context
) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { logError } = await import("@/server/errors/log");
  await logError({
    source: "server",
    location: `${context.routeType}:${context.routePath}`,
    error,
    path: request.path,
    digest:
      typeof error === "object" && error !== null && "digest" in error
        ? String((error as { digest: unknown }).digest)
        : null,
  });
};
