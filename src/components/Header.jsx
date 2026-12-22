"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Navigation from "./Navigation";

export default function Header({
  activePath = "",
  routeLabel = "",
  showAdminLink = true,
  adminHref = "/admin/login",
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
      }
    }
    if (mobileMenuOpen) {
      document.addEventListener("keydown", handleKeyDown);
    }
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen]);

  return (
    <header className="bg-light-surface-container-lowest border-b border-light-outline-variant sticky top-0 z-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4">
        <div className="flex items-center gap-4 lg:gap-6 min-w-0">
          <Link
            href="/dashboard"
            className="flex items-center gap-2.5 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary rounded"
          >
            <div className="w-7 h-7 rounded bg-light-primary-container flex items-center justify-center text-light-on-primary-container">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                hub
              </span>
            </div>
            <span className="font-title text-title-lg text-light-on-surface">LeadOrbit</span>
          </Link>

          <Navigation activePath={activePath} variant="desktop" />
        </div>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {routeLabel ? (
            <span className="hidden sm:inline-flex items-center px-2.5 py-1 rounded bg-light-surface-container text-light-on-surface-variant font-mono text-mono-sm">
              {routeLabel}
            </span>
          ) : null}

          {showAdminLink ? (
            <Link
              href={adminHref}
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-md hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                lock
              </span>
              <span>Admin</span>
            </Link>
          ) : null}

          <button
            type="button"
            aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-drawer"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              {mobileMenuOpen ? "close" : "menu"}
            </span>
          </button>
        </div>
      </div>

      {mobileMenuOpen ? (
        <div
          id="mobile-nav-drawer"
          className="md:hidden border-t border-light-outline-variant bg-light-surface-container-lowest px-4 py-3 flex flex-col gap-2"
        >
          <Navigation
            activePath={activePath}
            variant="mobile"
            onNavigate={() => setMobileMenuOpen(false)}
          />
          {showAdminLink ? (
            <Link
              href={adminHref}
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 min-h-[44px] px-3 py-2 rounded border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-lg hover:bg-light-surface-container-low focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                lock
              </span>
              <span>Admin Login</span>
            </Link>
          ) : null}
        </div>
      ) : null}
    </header>
  );
}
