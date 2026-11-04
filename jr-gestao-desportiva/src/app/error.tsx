"use client";

import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const digest = typeof error === "object" && error !== null && "digest" in error && typeof error.digest === "string"
    ? error.digest
    : null;
  return (
    <div role="alert" className="mx-auto my-10 max-w-xl rounded-lg border border-zinc-200 bg-white p-6 shadow-sm">
      <h1 className="text-xl font-black text-zinc-950">Não foi possível carregar esta página</h1>
      <p className="mt-3 text-sm leading-6 text-zinc-600">
        Ocorreu uma falha temporária. Aguarde alguns instantes e tente novamente.
        Se você estava preenchendo um formulário, confira os dados antes de reenviar.
      </p>
      <div className="mt-5 flex flex-wrap gap-3">
        <Button onClick={() => retry()}>Tentar novamente</Button>
        <Button asChild variant="secondary">
          <Link href="/admin/dashboard">Ir para o início</Link>
        </Button>
      </div>
      {digest ? <p className="mt-4 text-xs text-zinc-500">Código do erro: {digest}</p> : null}
    </div>
  );
}
