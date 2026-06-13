import { Waves } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-border py-10">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-6 md:flex-row">
        <div className="flex items-center gap-2.5">
          <div className="flex size-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
            <Waves className="size-4" />
          </div>
          <div>
            <div className="text-sm font-medium">Chronosity</div>
            <div className="text-xs text-muted-foreground">
              LAN file sync · v0.1.0
            </div>
          </div>
        </div>

        <nav className="flex flex-wrap justify-center gap-6 text-sm text-muted-foreground">
          <a href="#features" className="hover:text-foreground">
            Features
          </a>
          <a href="#download" className="hover:text-foreground">
            Download
          </a>
          <a href="#how-it-works" className="hover:text-foreground">
            How it works
          </a>
        </nav>

        <p className="text-center text-xs text-muted-foreground md:text-right">
          No cloud in the sync path.
          <br />
          © {new Date().getFullYear()} Chronosity
        </p>
      </div>
    </footer>
  );
}
