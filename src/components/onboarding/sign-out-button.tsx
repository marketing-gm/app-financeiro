"use client";

import { useTransition } from "react";
import { LogOut } from "lucide-react";

import { signOut } from "@/server/auth/actions";
import { Button } from "@/components/ui/button";

// Saída de emergência: o onboarding é obrigatório, mas ninguém fica preso.
export function SignOutButton() {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={pending}
      onClick={() => startTransition(() => signOut())}
    >
      <LogOut aria-hidden="true" />
      Sair
    </Button>
  );
}
