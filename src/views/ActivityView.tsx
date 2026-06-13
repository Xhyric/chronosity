import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeftRight,
  AlertTriangle,
  Plug,
  Info,
  CircleAlert,
} from "lucide-react";
import { listActivity } from "@/lib/api";
import type { ActivityItem } from "@/lib/types";
import { formatTimestamp } from "@/lib/utils";

const ICONS = {
  transfer: ArrowLeftRight,
  conflict: AlertTriangle,
  connection: Plug,
  info: Info,
  error: CircleAlert,
} as const;

const TONES = {
  transfer: "text-primary",
  conflict: "text-destructive",
  connection: "text-[hsl(var(--success))]",
  info: "text-muted-foreground",
  error: "text-destructive",
} as const;

export function ActivityView() {
  const { data: items = [] } = useQuery({
    queryKey: ["activity"],
    queryFn: () => listActivity(200),
    refetchInterval: 3000,
  });

  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-6">
      <div className="mb-5">
        <h1 className="text-lg font-semibold">Activity</h1>
        <p className="text-sm text-muted-foreground">
          Sync transfers, conflicts, and connection events.
        </p>
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border py-16 text-center text-sm text-muted-foreground">
          No activity yet.
        </div>
      ) : (
        <ol className="space-y-1">
          {items.map((item: ActivityItem) => {
            const Icon = ICONS[item.kind];
            return (
              <li
                key={item.id}
                className="flex items-start gap-3 rounded-lg px-3 py-2.5 hover:bg-muted/30"
              >
                <Icon className={`mt-0.5 size-4 shrink-0 ${TONES[item.kind]}`} />
                <div className="min-w-0 flex-1">
                  <p className="text-sm">{item.message}</p>
                  <p className="text-xs text-muted-foreground">
                    {item.relPath ? `${item.relPath} · ` : ""}
                    {item.peer ? `${item.peer} · ` : ""}
                    {formatTimestamp(item.timestampMs)}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
