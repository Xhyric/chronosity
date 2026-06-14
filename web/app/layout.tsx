import type { Metadata } from "next";
import "./globals.css";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { ReferralCapture } from "@/components/ReferralCapture";

export const metadata: Metadata = {
  title: "Chronosity — LAN file sync, no cloud required",
  description:
    "Sync files across all your devices over local Wi-Fi. Instant, encrypted, offline-first. One-time $10 lifetime license.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "https://chronosity.com"),
  openGraph: {
    title: "Chronosity — LAN file sync, no cloud required",
    description:
      "Sync files across all your devices over local Wi-Fi. Instant, encrypted, offline-first.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
        <ReferralCapture />
        <Header />
        <main style={{ flex: 1 }}>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
