import { redirect } from "next/navigation";

import { getSessionUser } from "@/lib/supabase/server";
import { Brand } from "@/components/brand";
import { SignOutButton } from "@/components/onboarding/sign-out-button";

// Tela cheia, sem o menu do sistema: durante a configuração a pessoa só tem
// um caminho. O acesso exige login (o proxy já barra; aqui é a segunda linha).
export default async function OnboardingLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  return (
    <div className="flex min-h-svh flex-col">
      <header className="flex h-14 items-center justify-between px-4 sm:px-6">
        <Brand />
        <SignOutButton />
      </header>
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-4 pt-4 pb-8 sm:px-6">
        {children}
      </main>
    </div>
  );
}
