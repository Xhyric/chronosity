export function AppPreview() {
  return (
    <div className="relative mx-auto w-full max-w-lg">
      <div className="absolute -inset-4 rounded-2xl bg-primary/10 blur-2xl" />
      <div className="relative overflow-hidden rounded-xl border border-border bg-card shadow-2xl shadow-black/40">
        <div className="flex items-center gap-2 border-b border-border px-4 py-3">
          <div className="flex gap-1.5">
            <span className="size-2.5 rounded-full bg-red-500/70" />
            <span className="size-2.5 rounded-full bg-yellow-500/70" />
            <span className="size-2.5 rounded-full bg-green-500/70" />
          </div>
          <span className="ml-2 text-[11px] text-muted-foreground">
            Chronosity
          </span>
        </div>

        <div className="flex h-[320px] text-[11px]">
          <aside className="w-36 shrink-0 border-r border-border bg-card/80 p-3">
            <div className="mb-3 flex items-center gap-1.5 font-medium text-primary">
              <span className="size-4 rounded bg-primary/20" />
              Chronosity
            </div>
            {["Browse", "Devices", "Activity", "Settings", "Guide"].map(
              (item, i) => (
                <div
                  key={item}
                  className={`mb-1 rounded px-2 py-1.5 ${
                    i === 0
                      ? "bg-primary/15 text-primary"
                      : "text-muted-foreground"
                  }`}
                >
                  {item}
                </div>
              )
            )}
            <div className="mt-4 text-[10px] uppercase tracking-wider text-muted-foreground">
              Sync Folders
            </div>
            <div className="mt-1 rounded px-2 py-1.5 bg-muted/50">
              Documents
            </div>
          </aside>

          <div className="min-w-0 flex-1 p-3">
            <div className="mb-3 text-xs font-medium">Documents / Projects</div>
            <div className="space-y-1">
              {[
                { name: "proposal.docx", status: "Synced", tone: "success" },
                { name: "notes.md", status: "Pending", tone: "primary" },
                { name: "assets/", status: "Synced", tone: "success" },
              ].map((row) => (
                <div
                  key={row.name}
                  className="flex items-center justify-between rounded border border-border/60 px-2 py-2"
                >
                  <span>{row.name}</span>
                  <span
                    className={
                      row.tone === "success"
                        ? "text-[hsl(var(--success))]"
                        : "text-primary"
                    }
                  >
                    {row.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
