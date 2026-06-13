import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  MonitorSmartphone,
  Circle,
  Link2,
  Unlink,
  ShieldCheck,
  Fingerprint,
  Wifi,
} from "lucide-react";
import {
  getIdentity,
  listDevices,
  pairDevice,
  unpairDevice,
} from "@/lib/api";
import type { DeviceInfo } from "@/lib/types";
import { formatTimestamp } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export function DevicesView() {
  const qc = useQueryClient();
  const { data: devices = [] } = useQuery({
    queryKey: ["devices"],
    queryFn: listDevices,
    refetchInterval: 4000,
  });
  const { data: identity } = useQuery({
    queryKey: ["identity"],
    queryFn: getIdentity,
  });

  async function pair(id: string) {
    await pairDevice(id);
    await qc.invalidateQueries({ queryKey: ["devices"] });
  }
  async function unpair(id: string) {
    await unpairDevice(id);
    await qc.invalidateQueries({ queryKey: ["devices"] });
  }

  const paired = devices.filter((d) => d.paired);
  const discovered = devices.filter((d) => !d.paired && d.online);

  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-6">
      <div className="mb-5">
        <h1 className="text-lg font-semibold">Devices</h1>
        <p className="text-sm text-muted-foreground">
          Peers discovered on your local network. Pairing pins a device's
          identity so it can sync securely.
        </p>
      </div>

      {identity && (
        <div className="mb-5 rounded-xl border border-border bg-card/40 p-4">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-lg bg-primary/15 text-primary">
              <ShieldCheck className="size-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-sm font-medium">
                {identity.name}
                <Badge variant="muted">This device</Badge>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Fingerprint className="size-3.5" />
                <span className="font-mono">{identity.shortFingerprint}</span>
              </div>
            </div>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            Verify this fingerprint matches on the other device before pairing.
          </p>
        </div>
      )}

      <Section title="Paired" count={paired.length}>
        {paired.length === 0 ? (
          <Empty text="No paired devices yet. Pair a discovered device below." />
        ) : (
          paired.map((d) => (
            <DeviceRow key={d.id} d={d} onUnpair={() => unpair(d.id)} />
          ))
        )}
      </Section>

      <Section title="Discovered on network" count={discovered.length}>
        {discovered.length === 0 ? (
          <Empty
            text="Searching for peers… Open Chronosity on another device on the same Wi-Fi network."
            icon={<Wifi className="size-8 text-muted-foreground/50" />}
          />
        ) : (
          discovered.map((d) => (
            <DeviceRow key={d.id} d={d} onPair={() => pair(d.id)} />
          ))
        )}
      </Section>
    </div>
  );
}

function Section({
  title,
  count,
  children,
}: {
  title: string;
  count: number;
  children: React.ReactNode;
}) {
  return (
    <section className="mb-5">
      <div className="mb-2 flex items-center gap-2">
        <h2 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
          {title}
        </h2>
        <span className="text-xs text-muted-foreground">{count}</span>
      </div>
      <div className="space-y-2">{children}</div>
    </section>
  );
}

function DeviceRow({
  d,
  onPair,
  onUnpair,
}: {
  d: DeviceInfo;
  onPair?: () => void;
  onUnpair?: () => void;
}) {
  const status = d.connected
    ? { label: "Connected", variant: "success" as const }
    : d.online
      ? { label: "Online", variant: "default" as const }
      : { label: "Offline", variant: "muted" as const };

  return (
    <div className="flex items-center gap-3 rounded-lg border border-border bg-card/40 px-4 py-3">
      <div className="flex size-9 items-center justify-center rounded-lg bg-muted/60">
        <MonitorSmartphone className="size-5" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate text-sm font-medium">{d.name}</span>
          <Badge variant={status.variant}>
            <Circle className="size-2 fill-current" />
            {status.label}
          </Badge>
        </div>
        <div className="flex items-center gap-2 truncate text-xs text-muted-foreground">
          {d.shortFingerprint && (
            <span className="font-mono">{d.shortFingerprint}</span>
          )}
          <span>·</span>
          <span>{d.address ?? "—"}</span>
          <span>·</span>
          <span>seen {formatTimestamp(d.lastSeenMs)}</span>
        </div>
      </div>
      {onPair && (
        <Button size="sm" onClick={onPair}>
          <Link2 className="size-3.5" /> Pair
        </Button>
      )}
      {onUnpair && (
        <Button size="sm" variant="secondary" onClick={onUnpair}>
          <Unlink className="size-3.5" /> Unpair
        </Button>
      )}
    </div>
  );
}

function Empty({
  text,
  icon,
}: {
  text: string;
  icon?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-border py-10 text-center">
      {icon}
      <p className="max-w-sm px-4 text-xs text-muted-foreground">{text}</p>
    </div>
  );
}
