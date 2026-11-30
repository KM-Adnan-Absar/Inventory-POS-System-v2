"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Banknote,
  CheckCircle2,
  CreditCard,
  Loader2,
  Minus,
  PackageSearch,
  Plus,
  Printer,
  ScanBarcode,
  Search,
  ShoppingCart,
  Smartphone,
  Trash2,
  type LucideIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";
import { cn, formatCurrency, formatDateTime } from "@/src/lib/utils";
import { buttonOutlineClass, buttonPrimaryClass, inputClass } from "@/src/lib/ui";

type Product = {
  id: number;
  name: string;
  sku: string;
  barcode: string | null;
  sellingPrice: string;
  stock: number;
  reorderLevel: number;
  categoryId: number | null;
};

type Category = { id: number; name: string };

type CartItem = { product: Product; quantity: number };

type PaymentMethod = "CASH" | "CARD" | "BKASH" | "NAGAD" | "ROCKET";

type ReceiptSale = {
  invoiceNumber: string;
  createdAt: string;
  subtotal: string;
  discount: string;
  total: string;
  paidAmount: string;
  changeAmount: string;
  paymentMethod: string;
  items: {
    id: number;
    productName: string;
    quantity: number;
    unitPrice: string;
    lineTotal: string;
  }[];
};

const paymentMethods: { value: PaymentMethod; label: string; icon: LucideIcon }[] = [
  { value: "CASH", label: "Cash", icon: Banknote },
  { value: "CARD", label: "Card", icon: CreditCard },
  { value: "BKASH", label: "bKash", icon: Smartphone },
  { value: "NAGAD", label: "Nagad", icon: Smartphone },
  { value: "ROCKET", label: "Rocket", icon: Smartphone },
];

/** Work in whole paisa to avoid floating point errors in totals. */
const toCents = (value: number | string) =>
  Math.round((Number(value) || 0) * 100);
const fromCents = (cents: number) => cents / 100;

/* --------------------------------------------------------------------- */
/* Cart panel (shared by the desktop sidebar and the mobile sheet)        */
/* --------------------------------------------------------------------- */

type CartPanelProps = {
  cart: CartItem[];
  discount: string;
  paidAmount: string;
  paymentMethod: PaymentMethod;
  loading: boolean;
  error: string;
  subtotalCents: number;
  discountCents: number;
  totalCents: number;
  paidCents: number;
  onQuantity: (productId: number, quantity: number) => void;
  onRemove: (productId: number) => void;
  onClear: () => void;
  onDiscount: (value: string) => void;
  onPaid: (value: string) => void;
  onMethod: (method: PaymentMethod) => void;
  onCheckout: () => void;
};

function CartPanel(props: CartPanelProps) {
  const {
    cart,
    discount,
    paidAmount,
    paymentMethod,
    loading,
    error,
    subtotalCents,
    discountCents,
    totalCents,
    paidCents,
  } = props;

  const changeCents = Math.max(0, paidCents - totalCents);
  const shortCents = Math.max(0, totalCents - paidCents);
  const canCheckout = cart.length > 0 && paidCents >= totalCents && !loading;

  const quickAmounts = [50, 100, 500, 1000];

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <div className="flex items-center gap-2">
          <ShoppingCart size={18} className="text-primary" />
          <h2 className="font-semibold">Current sale</h2>
          <Badge variant="primary">{cart.length}</Badge>
        </div>

        {cart.length > 0 && (
          <button
            onClick={props.onClear}
            className="text-xs font-medium text-muted-foreground transition hover:text-danger"
          >
            Clear
          </button>
        )}
      </div>

      {/* Lines */}
      <div className="scroll-thin min-h-0 flex-1 overflow-y-auto">
        {cart.length === 0 ? (
          <EmptyState
            icon={ShoppingCart}
            title="Cart is empty"
            description="Tap a product or scan a barcode to start a sale."
          />
        ) : (
          <ul className="divide-y divide-border">
            {cart.map(({ product, quantity }) => (
              <li key={product.id} className="px-4 py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="line-clamp-2 text-sm font-medium">{product.name}</p>
                    <p className="tabular mt-0.5 text-xs text-muted-foreground">
                      {formatCurrency(product.sellingPrice)} each
                    </p>
                  </div>

                  <button
                    onClick={() => props.onRemove(product.id)}
                    aria-label={`Remove ${product.name}`}
                    className="rounded-md p-1.5 text-muted-foreground transition hover:bg-danger-soft hover:text-danger"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>

                <div className="mt-2 flex items-center justify-between">
                  <div className="inline-flex items-center rounded-lg border border-border">
                    <button
                      onClick={() => props.onQuantity(product.id, quantity - 1)}
                      aria-label="Decrease quantity"
                      className="flex size-8 items-center justify-center text-muted-foreground transition hover:bg-muted"
                    >
                      <Minus size={14} />
                    </button>
                    <span className="tabular w-9 text-center text-sm font-semibold">
                      {quantity}
                    </span>
                    <button
                      onClick={() => props.onQuantity(product.id, quantity + 1)}
                      disabled={quantity >= product.stock}
                      aria-label="Increase quantity"
                      className="flex size-8 items-center justify-center text-muted-foreground transition hover:bg-muted disabled:opacity-30"
                    >
                      <Plus size={14} />
                    </button>
                  </div>

                  <p className="tabular text-sm font-semibold">
                    {formatCurrency(fromCents(toCents(product.sellingPrice) * quantity))}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Totals + payment */}
      <div className="space-y-4 border-t border-border bg-muted/30 p-4">
        <dl className="tabular space-y-1.5 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Subtotal</dt>
            <dd>{formatCurrency(fromCents(subtotalCents))}</dd>
          </div>

          <div className="flex items-center justify-between gap-3">
            <dt className="text-muted-foreground">Discount</dt>
            <dd>
              <input
                type="number"
                min="0"
                inputMode="decimal"
                value={discount}
                onChange={(e) => props.onDiscount(e.target.value)}
                aria-label="Discount amount"
                className="h-8 w-24 rounded-md border border-input bg-card px-2 text-right text-sm outline-none focus:border-ring focus:ring-2 focus:ring-ring/25"
              />
            </dd>
          </div>

          <div className="flex items-baseline justify-between border-t border-border pt-2">
            <dt className="font-medium">Total</dt>
            <dd className="text-xl font-semibold tracking-tight">
              {formatCurrency(fromCents(totalCents))}
            </dd>
          </div>
        </dl>

        <div>
          <p className="mb-2 text-xs font-medium text-muted-foreground">Payment method</p>
          <div className="grid grid-cols-5 gap-1.5">
            {paymentMethods.map((method) => (
              <button
                key={method.value}
                onClick={() => props.onMethod(method.value)}
                aria-pressed={paymentMethod === method.value}
                className={cn(
                  "flex flex-col items-center gap-1 rounded-lg border px-1 py-2 text-[11px] font-medium transition",
                  paymentMethod === method.value
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-card text-muted-foreground hover:bg-muted"
                )}
              >
                <method.icon size={16} />
                {method.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
            Amount received
          </label>
          <input
            type="number"
            min="0"
            inputMode="decimal"
            value={paidAmount}
            onChange={(e) => props.onPaid(e.target.value)}
            placeholder="0.00"
            className={cn(inputClass, "tabular text-right text-base font-semibold")}
          />

          <div className="mt-2 flex flex-wrap gap-1.5">
            <button
              onClick={() => props.onPaid(String(fromCents(totalCents)))}
              disabled={totalCents === 0}
              className="rounded-md bg-secondary px-2.5 py-1 text-xs font-medium transition hover:bg-accent disabled:opacity-40"
            >
              Exact
            </button>
            {quickAmounts.map((amount) => (
              <button
                key={amount}
                onClick={() => props.onPaid(String(amount))}
                className="rounded-md bg-secondary px-2.5 py-1 text-xs font-medium transition hover:bg-accent"
              >
                ৳{amount}
              </button>
            ))}
          </div>
        </div>

        <div
          className={cn(
            "flex items-center justify-between rounded-lg px-3 py-2 text-sm",
            shortCents > 0 && cart.length > 0
              ? "bg-warning-soft text-warning"
              : "bg-success-soft text-success"
          )}
        >
          <span>{shortCents > 0 && cart.length > 0 ? "Still to pay" : "Change"}</span>
          <span className="tabular font-semibold">
            {formatCurrency(
              fromCents(shortCents > 0 && cart.length > 0 ? shortCents : changeCents)
            )}
          </span>
        </div>

        {discountCents > subtotalCents && (
          <p className="text-xs text-danger">Discount cannot exceed the subtotal.</p>
        )}

        {error && (
          <div className="rounded-lg border border-danger/30 bg-danger-soft p-2.5 text-sm text-danger">
            {error}
          </div>
        )}

        <button
          onClick={props.onCheckout}
          disabled={!canCheckout || discountCents > subtotalCents}
          className={cn(buttonPrimaryClass, "h-12 w-full text-base")}
        >
          {loading ? (
            <Loader2 size={18} className="animate-spin" />
          ) : (
            <CheckCircle2 size={18} />
          )}
          {loading ? "Processing..." : `Charge ${formatCurrency(fromCents(totalCents))}`}
        </button>
      </div>
    </div>
  );
}

/* --------------------------------------------------------------------- */
/* POS screen                                                             */
/* --------------------------------------------------------------------- */

export default function SalesManagement({
  cashierName = "Cashier",
  onSaleComplete,
}: {
  cashierName?: string;
  onSaleComplete?: () => void;
}) {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [cart, setCart] = useState<CartItem[]>([]);
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState<number | "all">("all");
  const [discount, setDiscount] = useState("");
  const [paidAmount, setPaidAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("CASH");

  const [checkingOut, setCheckingOut] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState<ReceiptSale | null>(null);
  const [cartSheetOpen, setCartSheetOpen] = useState(false);

  const searchRef = useRef<HTMLInputElement>(null);

  const loadProducts = useCallback(async () => {
    try {
      setLoadError("");
      const response = await fetch("/api/pos/products", { cache: "no-store" });
      const data = await response.json();

      if (!response.ok) throw new Error(data.message || "Failed to load products.");

      setProducts(Array.isArray(data.products) ? data.products : []);
      setCategories(Array.isArray(data.categories) ? data.categories : []);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Failed to load products.");
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadProducts();
  }, [loadProducts]);

  // "/" focuses the search / barcode field
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      const typing = ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);

      if (event.key === "/" && !typing) {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const filteredProducts = useMemo(() => {
    const term = search.trim().toLowerCase();

    return products.filter((product) => {
      if (categoryId !== "all" && product.categoryId !== categoryId) return false;
      if (!term) return true;

      return (
        product.name.toLowerCase().includes(term) ||
        product.sku.toLowerCase().includes(term) ||
        (product.barcode ?? "").toLowerCase().includes(term)
      );
    });
  }, [products, search, categoryId]);

  const inCart = useMemo(() => {
    const map = new Map<number, number>();
    cart.forEach((item) => map.set(item.product.id, item.quantity));
    return map;
  }, [cart]);

  const subtotalCents = useMemo(
    () =>
      cart.reduce(
        (sum, item) => sum + toCents(item.product.sellingPrice) * item.quantity,
        0
      ),
    [cart]
  );
  const discountCents = Math.max(0, toCents(discount));
  const totalCents = Math.max(0, subtotalCents - discountCents);
  const paidCents = toCents(paidAmount);
  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  function addToCart(product: Product) {
    setError("");

    if (product.stock <= 0) {
      setError(`${product.name} is out of stock.`);
      return;
    }

    setCart((previous) => {
      const existing = previous.find((item) => item.product.id === product.id);

      if (existing) {
        if (existing.quantity >= product.stock) {
          setError(`Only ${product.stock} of ${product.name} in stock.`);
          return previous;
        }

        return previous.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...previous, { product, quantity: 1 }];
    });
  }

  function updateQuantity(productId: number, quantity: number) {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }

    setCart((previous) =>
      previous.map((item) =>
        item.product.id === productId
          ? { ...item, quantity: Math.min(quantity, item.product.stock) }
          : item
      )
    );
  }

  function removeFromCart(productId: number) {
    setCart((previous) => previous.filter((item) => item.product.id !== productId));
  }

  function resetSale() {
    setCart([]);
    setDiscount("");
    setPaidAmount("");
    setError("");
  }

  // Enter in the search box: scanned barcode / exact SKU / single result
  function handleSearchEnter(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter") return;

    const term = search.trim().toLowerCase();
    if (!term) return;

    const exact = products.find(
      (product) =>
        product.barcode?.toLowerCase() === term || product.sku.toLowerCase() === term
    );
    const match = exact ?? (filteredProducts.length === 1 ? filteredProducts[0] : null);

    if (match) {
      addToCart(match);
      setSearch("");
    } else {
      setError("No matching product for that code.");
    }
  }

  async function handleCheckout() {
    setError("");

    if (cart.length === 0) return;

    try {
      setCheckingOut(true);

      const response = await fetch("/api/sales", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.map((item) => ({
            productId: item.product.id,
            quantity: item.quantity,
          })),
          discount: fromCents(discountCents),
          paidAmount: fromCents(paidCents),
          paymentMethod,
        }),
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.message || "Checkout failed.");

      setReceipt(data.sale);
      setCartSheetOpen(false);
      resetSale();
      loadProducts(); // refresh stock from the server
      onSaleComplete?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Checkout failed.");
    } finally {
      setCheckingOut(false);
    }
  }

  const cartPanelProps: CartPanelProps = {
    cart,
    discount,
    paidAmount,
    paymentMethod,
    loading: checkingOut,
    error,
    subtotalCents,
    discountCents,
    totalCents,
    paidCents,
    onQuantity: updateQuantity,
    onRemove: removeFromCart,
    onClear: resetSale,
    onDiscount: setDiscount,
    onPaid: setPaidAmount,
    onMethod: setPaymentMethod,
    onCheckout: handleCheckout,
  };

  return (
    <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1fr)_380px]">
      {/* Products */}
      <section className="min-w-0 space-y-4">
        <div className="relative">
          <Search
            size={18}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <input
            ref={searchRef}
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={handleSearchEnter}
            placeholder="Search by name, SKU or scan barcode..."
            className={cn(inputClass, "h-12 pl-10 pr-24 text-base")}
          />
          <span className="pointer-events-none absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-1.5 text-xs text-muted-foreground">
            <ScanBarcode size={15} />
            <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-sans">
              /
            </kbd>
          </span>
        </div>

        {/* Categories */}
        <div className="scroll-thin -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {[{ id: "all" as const, name: "All" }, ...categories].map((category) => (
            <button
              key={category.id}
              onClick={() => setCategoryId(category.id)}
              className={cn(
                "shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium transition",
                categoryId === category.id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground hover:bg-muted"
              )}
            >
              {category.name}
            </button>
          ))}
        </div>

        {loadError && (
          <div className="flex items-center justify-between gap-3 rounded-lg border border-danger/30 bg-danger-soft p-3 text-sm text-danger">
            {loadError}
            <button onClick={loadProducts} className="font-medium underline">
              Retry
            </button>
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-danger/30 bg-danger-soft p-3 text-sm text-danger lg:hidden">
            {error}
          </div>
        )}

        {loadingProducts ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <Skeleton key={index} className="h-32" />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-card">
            <EmptyState
              icon={PackageSearch}
              title="No products found"
              description="Try a different search or category."
            />
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            {filteredProducts.map((product) => {
              const quantity = inCart.get(product.id) ?? 0;
              const out = product.stock <= 0;
              const low = !out && product.stock <= product.reorderLevel;

              return (
                <button
                  key={product.id}
                  onClick={() => addToCart(product)}
                  disabled={out}
                  className={cn(
                    "group relative flex min-h-32 flex-col justify-between rounded-xl border bg-card p-3.5 text-left shadow-sm transition",
                    out
                      ? "cursor-not-allowed border-border opacity-55"
                      : "border-border hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-md active:translate-y-0",
                    quantity > 0 && "border-primary ring-2 ring-primary/20"
                  )}
                >
                  {quantity > 0 && (
                    <span className="absolute -right-2 -top-2 flex size-6 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground shadow">
                      {quantity}
                    </span>
                  )}

                  <div className="min-w-0">
                    <p className="line-clamp-2 text-sm font-medium leading-snug">
                      {product.name}
                    </p>
                    <p className="mt-1 truncate font-mono text-[11px] text-muted-foreground">
                      {product.sku}
                    </p>
                  </div>

                  <div className="mt-3 flex items-end justify-between gap-2">
                    <p className="tabular text-base font-semibold text-primary">
                      {formatCurrency(product.sellingPrice)}
                    </p>
                    <Badge variant={out ? "danger" : low ? "warning" : "neutral"}>
                      {out ? "Out" : `${product.stock} left`}
                    </Badge>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Desktop cart */}
      <aside className="hidden lg:block">
        <div className="sticky top-24 flex h-[calc(100vh-8rem)] min-h-[520px] flex-col overflow-hidden rounded-xl border border-border bg-card shadow-sm">
          <CartPanel {...cartPanelProps} />
        </div>
      </aside>

      {/* Mobile cart bar + sheet */}
      <div className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-card/95 p-3 backdrop-blur lg:hidden">
        <button
          onClick={() => setCartSheetOpen(true)}
          disabled={cart.length === 0}
          className={cn(buttonPrimaryClass, "h-12 w-full justify-between px-4")}
        >
          <span className="flex items-center gap-2">
            <ShoppingCart size={18} />
            {itemCount} item{itemCount === 1 ? "" : "s"}
          </span>
          <span className="tabular">{formatCurrency(fromCents(totalCents))}</span>
        </button>
      </div>

      <Modal
        open={cartSheetOpen}
        onClose={() => setCartSheetOpen(false)}
        title="Current sale"
        className="h-[88vh] sm:h-auto"
      >
        <div className="-m-5 h-[70vh]">
          <CartPanel {...cartPanelProps} />
        </div>
      </Modal>

      {/* Receipt */}
      <Modal
        open={receipt !== null}
        onClose={() => setReceipt(null)}
        title="Sale completed"
        description={receipt?.invoiceNumber}
      >
        {receipt && (
          <div className="space-y-5">
            <div className="flex items-center gap-3 rounded-lg bg-success-soft p-3 text-success">
              <CheckCircle2 size={22} />
              <div>
                <p className="font-semibold">Payment received</p>
                <p className="text-sm">
                  Change due:{" "}
                  <span className="tabular font-semibold">
                    {formatCurrency(receipt.changeAmount)}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex gap-2">
              <button onClick={() => window.print()} className={cn(buttonOutlineClass, "flex-1")}>
                <Printer size={16} /> Print receipt
              </button>
              <button
                onClick={() => {
                  setReceipt(null);
                  searchRef.current?.focus();
                }}
                className={cn(buttonPrimaryClass, "flex-1")}
              >
                New sale
              </button>
            </div>
          </div>
        )}
      </Modal>

      {receipt && (
        <div className="invoice-print hidden print:block">
          <div style={{ maxWidth: 420, margin: "0 auto", fontFamily: "sans-serif" }}>
            <h2 style={{ textAlign: "center", fontSize: 22, margin: 0 }}>StockPilot</h2>
            <p style={{ textAlign: "center", fontSize: 12, margin: "4px 0 16px" }}>
              Sales receipt
            </p>

            <p style={{ fontSize: 12, margin: "2px 0" }}>Invoice: {receipt.invoiceNumber}</p>
            <p style={{ fontSize: 12, margin: "2px 0" }}>
              Date: {formatDateTime(receipt.createdAt)}
            </p>
            <p style={{ fontSize: 12, margin: "2px 0 12px" }}>Cashier: {cashierName}</p>

            <table style={{ fontSize: 12 }}>
              <thead>
                <tr>
                  <th style={{ textAlign: "left" }}>Item</th>
                  <th style={{ textAlign: "right" }}>Qty</th>
                  <th style={{ textAlign: "right" }}>Price</th>
                  <th style={{ textAlign: "right" }}>Total</th>
                </tr>
              </thead>
              <tbody>
                {receipt.items.map((item) => (
                  <tr key={item.id}>
                    <td>{item.productName}</td>
                    <td style={{ textAlign: "right" }}>{item.quantity}</td>
                    <td style={{ textAlign: "right" }}>{formatCurrency(item.unitPrice)}</td>
                    <td style={{ textAlign: "right" }}>{formatCurrency(item.lineTotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div style={{ fontSize: 12, marginTop: 12, textAlign: "right" }}>
              <p>Subtotal: {formatCurrency(receipt.subtotal)}</p>
              <p>Discount: {formatCurrency(receipt.discount)}</p>
              <p style={{ fontSize: 15, fontWeight: 700 }}>
                Total: {formatCurrency(receipt.total)}
              </p>
              <p>
                Paid ({receipt.paymentMethod}): {formatCurrency(receipt.paidAmount)}
              </p>
              <p>Change: {formatCurrency(receipt.changeAmount)}</p>
            </div>

            <p style={{ textAlign: "center", fontSize: 12, marginTop: 20 }}>
              Thank you for shopping with us!
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
