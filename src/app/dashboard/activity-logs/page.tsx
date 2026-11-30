
import { requireRole } from "@/src/lib/require-auth";
import ActivityLogsManagement from "@/src/components/dashboard/activity-logs-management";

export default async function ActivityLogsPage() {
  await requireRole(["SUPER_ADMIN", "ADMIN"]);

  return (
    <div className="space-y-6">
      <ActivityLogsManagement />
    </div>
  );
}
