import Link from "next/link";

const NAV_ITEMS = [
  { href: "/request-service", label: "Request Service", mobileLabel: "Request Service" },
  { href: "/dashboard", label: "Provider Dashboard", mobileLabel: "Provider Dashboard" },
  { href: "/test-tools", label: "Test Tools", mobileLabel: "Test Tools" },
];

export default function Navigation({
  activePath = "",
  variant = "desktop",
  items = NAV_ITEMS,
  onNavigate,
}) {
  if (variant === "mobile") {
    return (
      <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
        {items.map((item) => {
          const isActive = activePath === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={isActive ? "page" : undefined}
              className={
                isActive
                  ? "flex items-center min-h-[44px] px-3 py-2 rounded bg-light-surface-container-low text-light-primary font-label text-label-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                  : "flex items-center min-h-[44px] px-3 py-2 rounded text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low font-label text-label-lg transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
              }
            >
              {item.mobileLabel || item.label}
            </Link>
          );
        })}
      </nav>
    );
  }

  return (
    <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-1">
      {items.map((item) => {
        const isActive = activePath === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={
              isActive
                ? "px-3 py-1.5 rounded bg-light-surface-container-low text-light-primary font-label text-label-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary whitespace-nowrap"
                : "px-3 py-1.5 rounded text-light-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container-low font-label text-label-lg transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary whitespace-nowrap"
            }
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
