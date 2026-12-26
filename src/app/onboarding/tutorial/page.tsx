import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { getOnboardingState } from "@/server/onboarding/queries";
import { Tutorial } from "@/components/onboarding/tutorial";

export const metadata: Metadata = { title: "Tutorial rápido" };

// O tutorial é opcional e pode ser revisto a qualquer hora, mas só depois da
// configuração obrigatória.
export default async function TutorialPage() {
  const state = await getOnboardingState();
  if (!state.completed) redirect("/onboarding");
  return <Tutorial />;
}
