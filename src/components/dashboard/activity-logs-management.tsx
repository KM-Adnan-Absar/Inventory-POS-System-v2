
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  RefreshCw,
  Clock,
  UserRound,
  AlertCircle,
} from "lucide-react";

type ActivityLog = {
  id: number;
  userId: string;
  action: string;
  entity: string;
  entityId: string | null;
  description: string | null;
  metadata: unknown;
  createdAt: string;
  user: {
    id: string;
    name: string;
    email: string;
    role: string | null;
  };
};

export default function ActivityLogsManagement() {
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchActivities = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/api/activity-logs", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to fetch activity logs.");
      }

      setActivities(
        Array.isArray(data.activities) ? data.activities : []
      );
    } catch (err) {
      console.error("FETCH ACTIVITY LOGS ERROR:", err);

      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchActivities();
  }, [fetchActivities]);

  const formatDate = (date: string) => {
    return new Date(date).toLocaleString("en-BD", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  const getActionColor = (action: string) => {
    const value = action.toUpperCase();

    if (value.includes("CREATE") || value.includes("STOCK_IN")) {
      return "bg-success-soft text-success";
    }

    if (value.includes("DELETE") || value.includes("STOCK_OUT")) {
      return "bg-danger-soft text-danger";
    }

    if (value.includes("UPDATE") || value.includes("ADJUSTMENT")) {
      return "bg-primary/10 text-primary";
    }

    return "bg-muted text-foreground/80";
  };

  return (
    <div className="min-w-0 space-y-5 sm:space-y-6">
      {/* Page Header */}
      <div className="flex min-w-0 flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <Activity
              className="shrink-0 text-primary"
              size={23}
            />

            <h1 className="text-xl font-bold text-foreground sm:text-2xl">
              Activity Logs
            </h1>
          </div>

          <p className="mt-2 text-xs text-muted-foreground sm:text-sm">
            Monitor user activities and system operations.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchActivities}
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          <RefreshCw
            size={17}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {/* Summary Card */}
      <div className="rounded-xl border border-border bg-card p-4 shadow-sm sm:p-5">
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="shrink-0 rounded-lg bg-primary/10 p-2.5 text-primary sm:p-3">
            <Activity size={23} />
          </div>

          <div className="min-w-0">
            <p className="text-xs text-muted-foreground sm:text-sm">
              Total Activities
            </p>

            <h2 className="mt-1 text-2xl font-bold text-foreground sm:text-3xl">
              {activities.length}
            </h2>

            <p className="mt-1 text-xs text-muted-foreground">
              Latest 100 activity records
            </p>
          </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="flex min-w-0 items-start gap-3 rounded-lg border border-danger/30 bg-danger-soft p-3 text-sm text-danger sm:p-4">
          <AlertCircle size={20} className="mt-0.5 shrink-0" />
          <p className="break-words">{error}</p>
        </div>
      )}

      {/* Activity History */}
      <div className="min-w-0 overflow-hidden rounded-xl border border-border bg-card shadow-sm">
        <div className="border-b border-border p-4 sm:p-5">
          <h2 className="text-base font-semibold text-foreground sm:text-lg">
            Recent Activities
          </h2>

          <p className="mt-1 text-xs text-muted-foreground">
            Latest actions performed by users.
          </p>
        </div>

        {loading ? (
          <div className="flex flex-col items-center justify-center py-12 sm:py-16">
            <RefreshCw
              size={28}
              className="animate-spin text-primary"
            />

            <p className="mt-3 text-sm text-muted-foreground">
              Loading activities...
            </p>
          </div>
        ) : activities.length === 0 ? (
          <div className="px-4 py-12 text-center sm:py-16">
            <Activity
              size={32}
              className="mx-auto text-muted-foreground"
            />

            <h3 className="mt-3 font-medium text-foreground/80">
              No activities found
            </h3>

            <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
              User activities will appear here.
            </p>
          </div>
        ) : (
          <>
            <p className="px-4 pt-3 text-xs text-muted-foreground sm:hidden">
              Swipe horizontally to view all columns →
            </p>

            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="bg-muted">
                  <tr className="border-b border-border text-xs text-muted-foreground">
                    <th className="whitespace-nowrap px-4 py-4 font-semibold sm:px-5">
                      User
                    </th>
                    <th className="whitespace-nowrap px-4 py-4 font-semibold sm:px-5">
                      Action
                    </th>
                    <th className="whitespace-nowrap px-4 py-4 font-semibold sm:px-5">
                      Entity
                    </th>
                    <th className="whitespace-nowrap px-4 py-4 font-semibold sm:px-5">
                      Description
                    </th>
                    <th className="whitespace-nowrap px-4 py-4 font-semibold sm:px-5">
                      Date & Time
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {activities.map((activity) => (
                    <tr
                      key={activity.id}
                      className="border-b border-border transition hover:bg-muted last:border-0"
                    >
                      {/* User */}
                      <td className="px-4 py-4 sm:px-5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <UserRound size={17} />
                          </div>

                          <div className="min-w-0">
                            <p className="font-medium text-foreground">
                              {activity.user?.name || "Unknown User"}
                            </p>

                            <p className="mt-1 text-xs text-muted-foreground">
                              {activity.user?.email || "No email"}
                            </p>

                            <p className="mt-1 text-xs font-medium text-muted-foreground">
                              {activity.user?.role || "No role"}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Action */}
                      <td className="px-4 py-4 sm:px-5">
                        <span
                          className={`inline-flex whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ${getActionColor(
                            activity.action
                          )}`}
                        >
                          {activity.action.replaceAll("_", " ")}
                        </span>
                      </td>

                      {/* Entity */}
                      <td className="px-4 py-4 sm:px-5">
                        <p className="font-medium text-foreground/80">
                          {activity.entity}
                        </p>

                        {activity.entityId && (
                          <p className="mt-1 text-xs text-muted-foreground">
                            ID: {activity.entityId}
                          </p>
                        )}
                      </td>

                      {/* Description */}
                      <td className="max-w-xs px-4 py-4 text-foreground/80 sm:px-5">
                        <p className="break-words">
                          {activity.description || "No description"}
                        </p>
                      </td>

                      {/* Date */}
                      <td className="whitespace-nowrap px-4 py-4 sm:px-5">
                        <div className="flex items-center gap-2 text-foreground/80">
                          <Clock
                            size={15}
                            className="shrink-0 text-muted-foreground"
                          />

                          <span className="text-xs">
                            {formatDate(activity.createdAt)}
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
