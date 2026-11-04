import { redirect } from "next/navigation";
import { Suspense } from "react";

import { SectionBackButton } from "@/components/app/section-back-button";
import { MobileNav, Sidebar } from "@/components/app/sidebar";
import { Topbar } from "@/components/app/topbar";
import { getCurrentUser } from "@/lib/auth";
import { canManageAttendance, canViewAttendance } from "@/lib/permissions";

export default async function ProfessorLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  if (!canManageAttendance(user.role) && !canViewAttendance(user.role)) {
    redirect("/acesso-negado");
  }

  return (
    <div className="h-dvh w-full overflow-hidden bg-zinc-100">
      <div className="h-full min-h-0 w-full lg:grid lg:grid-cols-[18rem_minmax(0,1fr)]">
        <Sidebar user={user} />
        <div className="flex h-full min-h-0 min-w-0 flex-col">
          <Topbar user={user} />
          <MobileNav user={user} />
          <main className="app-content min-h-0 min-w-0 w-full flex-1 overflow-auto px-3 py-5 sm:px-6 lg:px-8" tabIndex={0} aria-label="Conteúdo da seção">
            <Suspense><SectionBackButton /></Suspense>
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
