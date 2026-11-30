"use client";

import { useState } from "react";
import { History, ScanBarcode } from "lucide-react";

import { PageHeader } from "@/components/ui/page-header";
import { cn } from "@/src/lib/utils";
import SalesManagement from "./sales-management";
import SalesHistory from "./sales-history";

const tabs = [
  { id: "pos", label: "New sale", icon: ScanBarcode },
  { id: "history", label: "History", icon: History },
] as const;

export default function SalesWorkspace({ cashierName }: { cashierName: string }) {
  const [tab, setTab] = useState<(typeof tabs)[number]["id"]>("pos");
  const [refreshKey, setRefreshKey] = useState(0);

  return (
    <div className="space-y-6 pb-20 lg:pb-0">
      <PageHeader
        title="POS & Sales"
        description="Ring up sales, accept payments and review your invoices."
        actions={
          <div className="inline-flex rounded-lg border border-border bg-card p-1">
            {tabs.map((item) => (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                aria-pressed={tab === item.id}
                className={cn(
                  "inline-flex items-center gap-2 rounded-md px-3.5 py-1.5 text-sm font-medium transition",
                  tab === item.id
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <item.icon size={15} />
                {item.label}
              </button>
            ))}
          </div>
        }
      />

      {tab === "pos" ? (
        <SalesManagement
          cashierName={cashierName}
          onSaleComplete={() => setRefreshKey((value) => value + 1)}
        />
      ) : (
        <SalesHistory refreshKey={refreshKey} />
      )}
    </div>
  );
}
