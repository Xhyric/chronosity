export interface FaqItem {
  q: string;
  a: string;
  tags?: string[];
}

export const FAQS: FaqItem[] = [
  {
    q: "What is Chronosity?",
    a: "Chronosity is a desktop application that syncs folders between your computers directly over your local Wi-Fi network. No cloud service is involved in the sync path — files travel directly from machine to machine.",
  },
  {
    q: "Is this like Dropbox or Google Drive?",
    a: "No. Dropbox and Google Drive route your files through their servers. Chronosity is LAN-only: files travel directly between your devices. There is no Chronosity server in the middle.",
  },
  {
    q: "What platforms are supported?",
    a: "Windows is available now. macOS and Linux are next on the roadmap.",
    tags: ["pricing"],
  },
  {
    q: "Does it work over the internet?",
    a: "V1 is LAN-only — devices must be on the same local network. Internet relay (for VPN-less remote sync) is planned for a future release.",
  },
  {
    q: "How does the conflict resolution work?",
    a: "If you edit the same file on two offline devices, Chronosity uses the modification time to decide which version wins when they reconnect. The losing version is kept as a .conflict sidecar file. No manual prompt ever blocks your work.",
  },
  {
    q: "Is my data encrypted?",
    a: "Yes. Every device-to-device connection uses mutual TLS with Ed25519 certificate pinning. You pair devices explicitly, and unknown devices are rejected. Your files are never readable in transit.",
  },
  {
    q: "What is the pricing model?",
    a: "Chronosity costs $10 as a one-time lifetime purchase. No subscription, no renewal, no per-device fee. The first 10,000 copies are sold at this early-bird price.",
    tags: ["pricing"],
  },
  {
    q: "Can I get a refund?",
    a: "If Chronosity doesn't work for you, contact us within 30 days for a full refund.",
    tags: ["pricing"],
  },
  {
    q: "How does the affiliate program work?",
    a: "After your purchase, you receive a personal referral link. When someone buys through your link, you earn 50% of the sale — transferred directly to your Stripe account. One flat level, no MLM.",
    tags: ["affiliate", "pricing"],
  },
  {
    q: "What if I reinstall my computer?",
    a: "Log into your account at chronosity.com/account using your license key to download the installer again and re-enter your key.",
    tags: ["pricing"],
  },
  {
    q: "Is it really one-time? No subscription?",
    a: "Yes. You pay once and own it forever. No renewal, no annual fee, no feature paywalls.",
    tags: ["pricing"],
  },
  {
    q: "How many devices can I use it on?",
    a: "All your personal devices. There's no artificial device cap.",
    tags: ["pricing"],
  },
  {
    q: "When do I get paid as an affiliate?",
    a: "Commissions are tracked instantly when someone buys through your link. If you've connected Stripe on your account page, payouts transfer automatically. Otherwise they stay pending until you connect.",
    tags: ["affiliate"],
  },
  {
    q: "Can I refer myself?",
    a: "No. Self-referrals are not credited. The program is designed for sharing with others.",
    tags: ["affiliate"],
  },
  {
    q: "Is there a limit on how much I can earn?",
    a: "No cap. Every referred sale earns you 50% for as long as the program runs.",
    tags: ["affiliate"],
  },
];

export function getFaqsByTag(tag: string): FaqItem[] {
  return FAQS.filter((f) => f.tags?.includes(tag));
}

export const PRICING_FAQ_SLUGS = [
  "Is it really one-time? No subscription?",
  "What platforms are supported?",
  "How does the affiliate program work?",
];

export function getPricingFaqs(): FaqItem[] {
  return PRICING_FAQ_SLUGS.map((q) => FAQS.find((f) => f.q === q)).filter(
    (f): f is FaqItem => f !== undefined
  );
}

export function getAffiliateFaqs(): FaqItem[] {
  return getFaqsByTag("affiliate");
}

export function getGeneralFaqs(): FaqItem[] {
  return FAQS.filter((f) => !f.tags?.includes("affiliate") || f.q === "How does the affiliate program work?");
}
