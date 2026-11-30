
"use client";

import { useEffect, useState } from "react";

type Movement = {
  id: number;
  type: "STOCK_IN" | "STOCK_OUT" | "ADJUSTMENT";
  quantity: number;
  previousStock: number;
  newStock: number;
  note: string | null;
  createdAt: string;
  product: {
    id: number;
    name: string;
    sku: string;
  };
  createdBy: {
    id: string;
    name: string;
    email: string;
  };
};

export default function InventoryHistory() {
  const [movements, setMovements] = useState<Movement[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadHistory = async () => {
      try {
        const response = await fetch("/api/inventory/history");
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to load history.");
        }

        setMovements(data.movements ?? []);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Something went wrong."
        );
      } finally {
        setLoading(false);
      }
    };

    loadHistory();
  }, []);

  const getMovementLabel = (type: Movement["type"]) => {
    switch (type) {
      case "STOCK_IN":
        return "Stock In";
      case "STOCK_OUT":
        return "Stock Out";
      case "ADJUSTMENT":
        return "Adjustment";
      default:
        return type;
    }
  };

  const getMovementStyle = (type: Movement["type"]) => {
    switch (type) {
      case "STOCK_IN":
        return "bg-success-soft text-success";
      case "STOCK_OUT":
        return "bg-danger-soft text-danger";
      case "ADJUSTMENT":
        return "bg-primary/15 text-primary";
    }
  };

  if (loading) {
    return <p className="p-5 text-muted-foreground">Loading inventory history...</p>;
  }

  if (error) {
    return (
      <div className="rounded-lg border border-danger/30 bg-danger-soft p-4 text-danger">
        {error}
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
      <div className="border-b p-5">
        <h2 className="text-lg font-semibold text-foreground">
          Inventory Movement History
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Track all stock changes and activities.
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-muted text-foreground/80">
            <tr>
              <th className="px-5 py-3">Date</th>
              <th className="px-5 py-3">Product</th>
              <th className="px-5 py-3">Type</th>
              <th className="px-5 py-3">Quantity</th>
              <th className="px-5 py-3">Previous Stock</th>
              <th className="px-5 py-3">New Stock</th>
              <th className="px-5 py-3">User</th>
              <th className="px-5 py-3">Note</th>
            </tr>
          </thead>

          <tbody className="divide-y">
            {movements.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-5 py-8 text-center text-muted-foreground">
                  No inventory history found.
                </td>
              </tr>
            ) : (
              movements.map((movement) => (
                <tr key={movement.id} className="hover:bg-muted">
                  <td className="whitespace-nowrap px-5 py-4">
                    {new Date(movement.createdAt).toLocaleString()}
                  </td>

                  <td className="px-5 py-4">
                    <p className="font-medium text-foreground">
                      {movement.product.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {movement.product.sku}
                    </p>
                  </td>

                  <td className="px-5 py-4">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-medium ${getMovementStyle(
                        movement.type
                      )}`}
                    >
                      {getMovementLabel(movement.type)}
                    </span>
                  </td>

                  <td className="px-5 py-4 font-semibold">
                    {movement.type === "STOCK_IN" ? "+" : ""}
                    {movement.type === "STOCK_OUT" ? "-" : ""}
                    {movement.quantity}
                  </td>

                  <td className="px-5 py-4">{movement.previousStock}</td>

                  <td className="px-5 py-4 font-semibold">
                    {movement.newStock}
                  </td>

                  <td className="px-5 py-4">
                    {movement.createdBy.name}
                  </td>

                  <td className="max-w-48 px-5 py-4 text-muted-foreground">
                    {movement.note || "-"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="border-t px-5 py-3 text-sm text-muted-foreground">
        Total Records: {movements.length}
      </div>
    </div>
  );
}
