"use client";

import { Download, FileSpreadsheet, Printer } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// Um botão só para tudo o que sai do Relatórios: planilhas (CSV) e impressão.
// Os CSV exigem a permissão de exportar; imprimir é livre.
export function ExportMenu({
  canExport,
  categoriesHref,
  monthlyHref,
}: {
  canExport: boolean;
  categoriesHref: string;
  monthlyHref: string;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="sm" variant="outline">
          <Download />
          Exportar
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {canExport && (
          <>
            <DropdownMenuItem asChild>
              <a href={categoriesHref}>
                <FileSpreadsheet />
                Planilha de categorias (CSV)
              </a>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <a href={monthlyHref}>
                <FileSpreadsheet />
                Planilha mês a mês (CSV)
              </a>
            </DropdownMenuItem>
          </>
        )}
        <DropdownMenuItem onSelect={() => window.print()}>
          <Printer />
          Imprimir
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
