import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";

import { requireUser } from "@/src/lib/require-auth";
import { hasPermission } from "@/src/lib/permissions";
import ExpenseManagement from "@/src/components/dashboard/expense-management";

export default function ExpensesPage() {
  return (
    <Suspense fallback={<div className="p-8">Loading expenses...</div>}>
      <ExpensesContent />
    </Suspense>
  );
}

async function ExpensesContent() {
  await connection();

  const user = await requireUser();

  if (!hasPermission(user.role ?? "", "manageInventory")) {
    redirect("/unauthorized");
  }

  return (
    <div className="space-y-6">
      <ExpenseManagement />
    </div>
  );
}