"use client";

import { Fragment, useCallback, useEffect, useState } from "react";
import {
  Banknote,
  Eye,
  Printer,
  Receipt,
  Search,
  ShoppingCart,
  TrendingUp,
  Wallet,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { Pagination } from "@/components/ui/pagination";
import { Skeleton } from "@/components/ui/skeleton";
import { StatCard } from "@/components/ui/stat-card";
import { Table, TBody, TD, TH, THead, TR } from "@/components/ui/table";
import { formatCurrency, formatDateTime } from "@/src/lib/utils";
import { buttonPrimaryClass, inputClass } from "@/src/lib/ui";

type SaleItem = {
  id: number;
  productName: string;
  sku: string;
  quantity: number;
  unitPrice: string;
  lineTotal: string;
};

type Sale = {
  id: number;
  invoiceNumber: string;
  subtotal: string;
  discount: string;
  total: string;
  paidAmount: string;
  changeAmount: string;
  paymentMethod: string;
  createdAt: string;
  cashier: { name: string; email: string } | null;
  items: SaleItem[];
};

type Summary = {
  totalSales: number;
  totalRevenue: string;
  todaySales: number;
  todayRevenue: string;
};

type Pagination = { page: number; totalPages: number; total: number };

const PAGE_SIZE = 15;

export default function SalesHistory({ refreshKey = 0 }: { refreshKey?: number }) {
  const [sales, setSales] = useState<Sale[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    totalPages: 1,
    total: 0,
  });
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Sale | null>(null);

  // Debounce the invoice search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const loadSales = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_SIZE),
      });
      if (debouncedQuery) params.set("q", debouncedQuery);

      const response = await fetch(`/api/sales?${params}`, { cache: "no-store" });
      const data = await response.json();

      if (!response.ok) throw new Error(data.message || "Failed to fetch sales.");

      setSales(data.sales ?? []);
      setSummary(data.summary ?? null);
      setPagination(data.pagination ?? { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch sales.");
    } finally {
      setLoading(false);
    }
  }, [page, debouncedQuery]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadSales();
  }, [loadSales, refreshKey]);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total sales"
          value={summary ? String(summary.totalSales) : "—"}
          icon={ShoppingCart}
        />
        <StatCard
          label="Total revenue"
          value={summary ? formatCurrency(summary.totalRevenue) : "—"}
          icon={Wallet}
          tone="success"
        />
        <StatCard
          label="Today's sales"
          value={summary ? String(summary.todaySales) : "—"}
          icon={TrendingUp}
        />
        <StatCard
          label="Today's revenue"
          value={summary ? formatCurrency(summary.todayRevenue) : "—"}
          icon={Banknote}
          tone="warning"
        />
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
          <div>
            <h2 className="font-semibold">Sales history</h2>
            <p className="text-sm text-muted-foreground">
              Completed transactions, newest first.
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search invoice number..."
              className={`${inputClass} pl-9`}
            />
          </div>
        </div>

        {error && (
          <div className="m-4 rounded-lg border border-danger/30 bg-danger-soft p-3 text-sm text-danger">
            {error}
          </div>
        )}

        {loading && sales.length === 0 ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-11" />
            ))}
          </div>
        ) : sales.length === 0 ? (
          <EmptyState
            icon={Receipt}
            title="No sales found"
            description={
              debouncedQuery
                ? "No invoice matches your search."
                : "Completed sales will appear here."
            }
          />
        ) : (
          <>
            <Table className="min-w-[780px]">
              <THead>
                <TR className="hover:bg-transparent">
                  <TH>Invoice</TH>
                  <TH>Date</TH>
                  <TH>Cashier</TH>
                  <TH className="text-right">Items</TH>
                  <TH>Payment</TH>
                  <TH className="text-right">Total</TH>
                  <TH />
                </TR>
              </THead>
              <TBody>
                {sales.map((sale) => (
                  <Fragment key={sale.id}>
                    <TR>
                      <TD className="font-medium text-primary">{sale.invoiceNumber}</TD>
                      <TD className="text-muted-foreground">
                        {formatDateTime(sale.createdAt)}
                      </TD>
                      <TD>{sale.cashier?.name ?? "Unknown"}</TD>
                      <TD className="tabular text-right">
                        {sale.items.reduce((sum, item) => sum + item.quantity, 0)}
                      </TD>
                      <TD>
                        <Badge>{sale.paymentMethod}</Badge>
                      </TD>
                      <TD className="tabular text-right font-semibold">
                        {formatCurrency(sale.total)}
                      </TD>
                      <TD className="text-right">
                        <button
                          onClick={() => setSelected(sale)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium transition hover:bg-muted"
                        >
                          <Eye size={14} /> View
                        </button>
                      </TD>
                    </TR>
                  </Fragment>
                ))}
              </TBody>
            </Table>

            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              total={pagination.total}
              onPageChange={setPage}
            />
          </>
        )}
      </div>

      {/* Details modal */}
      <Modal
        open={selected !== null}
        onClose={() => setSelected(null)}
        title="Invoice details"
        description={selected?.invoiceNumber}
        className="sm:max-w-2xl"
      >
        {selected && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
              <div>
                <p className="text-muted-foreground">Date</p>
                <p className="font-medium">{formatDateTime(selected.createdAt)}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Cashier</p>
                <p className="font-medium">{selected.cashier?.name ?? "Unknown"}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Payment</p>
                <p className="font-medium">{selected.paymentMethod}</p>
              </div>
            </div>

            <div className="overflow-hidden rounded-lg border border-border">
              <Table>
                <THead>
                  <TR className="hover:bg-transparent">
                    <TH>Product</TH>
                    <TH className="text-right">Qty</TH>
                    <TH className="text-right">Price</TH>
                    <TH className="text-right">Total</TH>
                  </TR>
                </THead>
                <TBody>
                  {selected.items.map((item) => (
                    <TR key={item.id}>
                      <TD>
                        <p className="font-medium">{item.productName}</p>
                        <p className="font-mono text-xs text-muted-foreground">
                          {item.sku}
                        </p>
                      </TD>
                      <TD className="tabular text-right">{item.quantity}</TD>
                      <TD className="tabular text-right">
                        {formatCurrency(item.unitPrice)}
                      </TD>
                      <TD className="tabular text-right font-medium">
                        {formatCurrency(item.lineTotal)}
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </div>

            <dl className="tabular ml-auto max-w-xs space-y-1.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Subtotal</dt>
                <dd>{formatCurrency(selected.subtotal)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Discount</dt>
                <dd>- {formatCurrency(selected.discount)}</dd>
              </div>
              <div className="flex justify-between border-t border-border pt-2 text-base font-semibold">
                <dt>Total</dt>
                <dd>{formatCurrency(selected.total)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Paid</dt>
                <dd>{formatCurrency(selected.paidAmount)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Change</dt>
                <dd>{formatCurrency(selected.changeAmount)}</dd>
              </div>
            </dl>

            <button
              onClick={() => window.print()}
              className={`${buttonPrimaryClass} w-full`}
            >
              <Printer size={16} /> Print invoice
            </button>
          </div>
        )}
      </Modal>

      {selected && (
        <div className="invoice-print hidden print:block">
          <div style={{ fontFamily: "sans-serif" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                borderBottom: "2px solid #111",
                paddingBottom: 12,
                marginBottom: 16,
              }}
            >
              <div>
                <h1 style={{ fontSize: 24, margin: 0 }}>StockPilot Store</h1>
                <p style={{ fontSize: 12, margin: "4px 0 0" }}>
                  Smart Inventory &amp; POS Management
                </p>
              </div>
              <div style={{ textAlign: "right", fontSize: 12 }}>
                <p style={{ margin: 0, fontWeight: 700, fontSize: 16 }}>SALES INVOICE</p>
                <p style={{ margin: "4px 0 0" }}>{selected.invoiceNumber}</p>
              </div>
            </div>

            <p style={{ fontSize: 12 }}>
              Date: {formatDateTime(selected.createdAt)} · Cashier:{" "}
              {selected.cashier?.name ?? "Unknown"} · Payment: {selected.paymentMethod}
            </p>

            <table style={{ fontSize: 12, marginTop: 12 }}>
              <thead>
                <tr>
                  <th style={{ textAlign: "left" }}>Product</th>
                  <th style={{ textAlign: "left" }}>SKU</th>
                  <th style={{ textAlign: "right" }}>Qty</th>
                  <th style={{ textAlign: "right" }}>Price</th>
                  <th style={{ textAlign: "right" }}>Total</th>
                </tr>
              </thead>
              <tbody>
                {selected.items.map((item) => (
                  <tr key={item.id}>
                    <td>{item.productName}</td>
                    <td>{item.sku}</td>
                    <td style={{ textAlign: "right" }}>{item.quantity}</td>
                    <td style={{ textAlign: "right" }}>{formatCurrency(item.unitPrice)}</td>
                    <td style={{ textAlign: "right" }}>{formatCurrency(item.lineTotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div style={{ textAlign: "right", fontSize: 12, marginTop: 16 }}>
              <p>Subtotal: {formatCurrency(selected.subtotal)}</p>
              <p>Discount: {formatCurrency(selected.discount)}</p>
              <p style={{ fontSize: 16, fontWeight: 700 }}>
                Grand total: {formatCurrency(selected.total)}
              </p>
              <p>Paid: {formatCurrency(selected.paidAmount)}</p>
              <p>Change: {formatCurrency(selected.changeAmount)}</p>
            </div>

            <p style={{ textAlign: "center", fontSize: 12, marginTop: 32 }}>
              Thank you for your purchase!
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
