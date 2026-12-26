import type { Metadata } from "next";
import Link from "next/link";

import { createClient, getSessionUser } from "@/lib/supabase/server";
import { getActiveWorkspace } from "@/server/workspaces/queries";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ProfileForm } from "./profile-form";
import { WorkspaceForm } from "./workspace-form";

export const metadata: Metadata = { title: "Configurações" };

export default async function ConfiguracoesPage() {
  // Sessão e workspace já resolvidos pelo layout (memorizados por requisição).
  const [user, { active }, supabase] = await Promise.all([
    getSessionUser(),
    getActiveWorkspace(),
    createClient(),
  ]);

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user!.id)
    .maybeSingle();

  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>Perfil</CardTitle>
          <CardDescription>Seus dados pessoais de acesso.</CardDescription>
        </CardHeader>
        <CardContent>
          <ProfileForm
            fullName={profile?.full_name ?? ""}
            email={user?.email ?? ""}
          />
        </CardContent>
      </Card>

      {active && active.role === "owner" && (
        <Card>
          <CardHeader>
            <CardTitle>Espaço financeiro</CardTitle>
            <CardDescription>
              Configurações do espaço “{active.name}”. Demais preferências
              (início do mês, tolerâncias, categorias essenciais) chegam nas
              próximas fases junto com os módulos que as utilizam.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <WorkspaceForm name={active.name} />
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Tutorial rápido</CardTitle>
          <CardDescription>
            Os tipos de despesa, como lançar uma despesa e como registrar
            investimentos, em cerca de 2 minutos.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Link
            href="/onboarding/tutorial"
            className="text-primary text-sm underline-offset-4 hover:underline"
          >
            Rever o tutorial
          </Link>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Tema</CardTitle>
          <CardDescription>
            Alterne entre claro, escuro e automático pelo botão de tema no topo
            da página. A preferência fica salva neste dispositivo.
          </CardDescription>
        </CardHeader>
        <CardContent />
      </Card>
    </div>
  );
}
