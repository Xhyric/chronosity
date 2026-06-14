import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div
      style={{
        minHeight: "60vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "64px 24px",
      }}
    >
      <div
        style={{
          maxWidth: 480,
          textAlign: "center",
          background: "var(--color-bg-card)",
          border: "1px solid var(--color-border)",
          borderRadius: 16,
          padding: "48px 40px",
        }}
      >
        <p
          style={{
            fontSize: 64,
            fontWeight: 800,
            color: "var(--color-primary)",
            margin: "0 0 8px",
            lineHeight: 1,
          }}
        >
          404
        </p>
        <h1
          style={{
            fontSize: 24,
            fontWeight: 700,
            color: "var(--color-text)",
            marginBottom: 12,
          }}
        >
          Page not found
        </h1>
        <p style={{ color: "var(--color-text-muted)", fontSize: 15, lineHeight: 1.7, marginBottom: 32 }}>
          The page you&apos;re looking for doesn&apos;t exist or has been moved.
        </p>
        <div style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" }}>
          <Button as="a" href="/">
            Go home
          </Button>
          <Button as="a" href="/pricing" variant="outline">
            View pricing
          </Button>
          <Button as="a" href="/account" variant="outline">
            My account
          </Button>
        </div>
      </div>
    </div>
  );
}
