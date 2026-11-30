import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";

import { requireUser } from "@/src/lib/require-auth";
import { hasPermission } from "@/src/lib/permissions";
import SalesWorkspace from "@/src/components/dashboard/sales-workspace";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata = { title: "POS & Sales" };

export default function SalesPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <SalesContent />
    </Suspense>
  );
}

async function SalesContent() {
  await connection();

  const user = await requireUser();

  if (!hasPermission(user.role ?? "", "createSale")) {
    redirect("/unauthorized");
  }

  return <SalesWorkspace cashierName={user.name ?? "Cashier"} />;
}
