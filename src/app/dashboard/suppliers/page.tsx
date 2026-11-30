import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";

import { requireUser } from "@/src/lib/require-auth";
import { hasPermission } from "@/src/lib/permissions";
import SupplierManagement from "@/src/components/dashboard/supplier-management";

export default function SuppliersPage() {
  return (
    <Suspense fallback={<div className="p-8">Loading suppliers...</div>}>
      <SuppliersContent />
    </Suspense>
  );
}

async function SuppliersContent() {
  await connection();

  const user = await requireUser();

  if (!hasPermission(user.role ?? "", "manageProducts")) {
    redirect("/unauthorized");
  }

  return (
    <div className="space-y-6">
      <SupplierManagement />
    </div>
  );
}