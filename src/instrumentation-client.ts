import { reportClientError } from "@/lib/report-client-error";

// Falhas que acontecem fora do React (um clique, um timer, uma promessa
// sem tratamento) também vão para o painel de erros.
window.addEventListener("error", (event) => {
  reportClientError(event.error ?? event.message);
});
window.addEventListener("unhandledrejection", (event) => {
  reportClientError(event.reason);
});
