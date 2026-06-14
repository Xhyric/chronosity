"use client";

/**
 * Next.js intercepts same-origin <a> clicks for client-side routing. That breaks
 * links to /api/* routes (redirects/downloads) and long dynamic paths. Force a
 * full navigation instead.
 */
export function HardNavLink({
  href,
  children,
  style,
  className,
}: {
  href: string;
  children: React.ReactNode;
  style?: React.CSSProperties;
  className?: string;
}) {
  return (
    <a
      href={href}
      className={className}
      style={style}
      onClick={(e) => {
        e.preventDefault();
        window.location.assign(href);
      }}
    >
      {children}
    </a>
  );
}
