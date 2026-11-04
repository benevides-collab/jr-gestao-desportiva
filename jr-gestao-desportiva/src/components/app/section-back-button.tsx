"use client";

import { ArrowLeft } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef } from "react";

import { Button } from "@/components/ui/button";

export function SectionBackButton() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const currentUrl = `${pathname}?${searchParams.toString()}`;
  const lastUrl = useRef<string | null>(null);
  const hasInternalHistory = useRef(false);

  useEffect(() => {
    if (lastUrl.current !== null && lastUrl.current !== currentUrl) {
      hasInternalHistory.current = true;
    }
    lastUrl.current = currentUrl;
  }, [currentUrl]);

  const segments = pathname.split("/").filter(Boolean);
  if (segments.length <= 2) return null;

  function goBack() {
    const referrer = document.referrer ? new URL(document.referrer) : null;
    const cameFromApp = referrer?.origin === window.location.origin &&
      /^\/(admin|professor)\//.test(referrer.pathname);

    if (window.history.length > 1 && (hasInternalHistory.current || cameFromApp)) {
      router.back();
    } else {
      router.push(`/${segments.slice(0, -1).join("/")}`);
    }
  }

  return (
    <div className="mb-4 flex justify-end">
      <Button type="button" variant="secondary" onClick={goBack}>
        <ArrowLeft className="size-4" aria-hidden="true" />
        Voltar
      </Button>
    </div>
  );
}
