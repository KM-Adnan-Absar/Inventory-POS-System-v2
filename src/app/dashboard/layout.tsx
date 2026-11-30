import { Suspense, ReactNode } from "react";
import { connection } from "next/server";
import { requireUser } from "@/src/lib/require-auth";
import DashboardShell from "@/src/components/dashboard/dashboard-shell";
import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <DashboardContent>{children}</DashboardContent>
    </Suspense>
  );
}

async function DashboardContent({ children }: { children: ReactNode }) {
  await connection();

  const user = await requireUser();

  return (
    <DashboardShell
      name={user.name ?? "User"}
      email={user.email ?? ""}
      role={user.role ?? "CASHIER"}
    >
      {children}
    </DashboardShell>
  );
}

function DashboardLoading() {
  return (
    <div className="min-h-screen bg-background lg:pl-64">
      <div className="h-16 border-b border-border" />
      <div className="space-y-6 p-8">
        <Skeleton className="h-8 w-56" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-28" />
          ))}
        </div>
        <Skeleton className="h-80" />
      </div>
    </div>
  );
}
