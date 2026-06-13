import {
  CheckCircle2,
  CircleDashed,
  ArrowUpCircle,
  ArrowDownCircle,
  HardDrive,
  AlertTriangle,
} from "lucide-react";
import type { SyncStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const MAP: Record<
  SyncStatus,
  { label: string; icon: typeof CheckCircle2; className: string }
> = {
  synced: {
    label: "Synced",
    icon: CheckCircle2,
    className: "text-[hsl(var(--success))]",
  },
  pending: {
    label: "Pending",
    icon: CircleDashed,
    className: "text-[hsl(var(--warning))]",
  },
  pushing: {
    label: "Pushing",
    icon: ArrowUpCircle,
    className: "text-primary",
  },
  pulling: {
    label: "Pulling",
    icon: ArrowDownCircle,
    className: "text-primary",
  },
  local: {
    label: "Local only",
    icon: HardDrive,
    className: "text-muted-foreground",
  },
  conflict: {
    label: "Conflict resolved",
    icon: AlertTriangle,
    className: "text-destructive",
  },
};

export function StatusIcon({
  status,
  className,
}: {
  status: SyncStatus;
  className?: string;
}) {
  const cfg = MAP[status];
  const Icon = cfg.icon;
  return (
    <Icon
      className={cn("size-4", cfg.className, className)}
      aria-label={cfg.label}
    />
  );
}

export function StatusLabel({ status }: { status: SyncStatus }) {
  const cfg = MAP[status];
  const Icon = cfg.icon;
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs", cfg.className)}>
      <Icon className="size-3.5" />
      {cfg.label}
    </span>
  );
}
