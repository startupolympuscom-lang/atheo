"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Menu, X, ChevronDown, User, Building2 } from "lucide-react";
import { AtheoLogo } from "@/components/brand/AtheoLogo";
import { NAV_LINKS } from "@/lib/data";
import { ROUTES } from "@/lib/routes";

export function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [demoMenuOpen, setDemoMenuOpen] = useState(false);
  const demoMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!demoMenuOpen) return;
    const onClick = (e: MouseEvent) => {
      if (demoMenuRef.current && !demoMenuRef.current.contains(e.target as Node)) setDemoMenuOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [demoMenuOpen]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        scrolled
          ? "border-b border-atheo-line bg-atheo-white/80 backdrop-blur-md"
          : "border-b border-transparent bg-transparent"
      }`}
    >
      <div className="mx-auto flex w-full max-w-[1440px] items-center justify-between px-6 py-4 md:px-10 lg:px-16">
        <AtheoLogo />

        <nav className="hidden items-center gap-8 lg:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className="font-display text-sm font-medium text-atheo-aubergine-soft transition-colors hover:text-atheo-coral"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <Link
            href={ROUTES.pricing}
            className="font-display text-sm font-medium text-atheo-aubergine-soft transition-colors hover:text-atheo-coral"
          >
            Pricing
          </Link>
          <div ref={demoMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setDemoMenuOpen((v) => !v)}
              aria-expanded={demoMenuOpen}
              className="inline-flex items-center gap-1.5 rounded-full border border-atheo-line px-3.5 py-1.5 font-display text-xs font-semibold text-atheo-aubergine-soft transition-colors hover:border-atheo-coral hover:text-atheo-coral"
            >
              Platform Demo
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${demoMenuOpen ? "rotate-180" : ""}`} />
            </button>
            {demoMenuOpen && (
              <div className="absolute right-0 top-[calc(100%+8px)] z-50 w-56 overflow-hidden rounded-2xl border border-atheo-line bg-atheo-white shadow-[0_20px_45px_-20px_rgba(40,24,47,0.35)]">
                <Link
                  href={ROUTES.platformDemo}
                  onClick={() => setDemoMenuOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-3 text-sm font-medium text-atheo-aubergine transition-colors hover:bg-atheo-blush/50"
                >
                  <User className="h-4 w-4 text-atheo-coral" />
                  Creator demo
                </Link>
                <Link
                  href={ROUTES.platformDemoBrand}
                  onClick={() => setDemoMenuOpen(false)}
                  className="flex items-center gap-2.5 border-t border-atheo-hairline px-4 py-3 text-sm font-medium text-atheo-aubergine transition-colors hover:bg-atheo-blush/50"
                >
                  <Building2 className="h-4 w-4 text-atheo-coral" />
                  Brand demo
                </Link>
              </div>
            )}
          </div>
          <Link
            href={ROUTES.signIn}
            className="font-display text-sm font-medium text-atheo-aubergine-soft transition-colors hover:text-atheo-coral"
          >
            Sign in
          </Link>
          <Link href={ROUTES.creatorsApply} className="btn-primary !px-6 !py-2.5 text-sm">
            Join Atheo
          </Link>
        </div>

        <button
          type="button"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((v) => !v)}
          className="flex h-11 w-11 items-center justify-center rounded-full text-atheo-aubergine lg:hidden"
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {menuOpen && (
        <div className="border-t border-atheo-line bg-atheo-white px-6 py-6 lg:hidden">
          <nav className="flex flex-col gap-5">
            {NAV_LINKS.map((link) => (
              <a
                key={link.label}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="font-display text-base font-medium text-atheo-aubergine"
              >
                {link.label}
              </a>
            ))}
            <Link
              href={ROUTES.pricing}
              onClick={() => setMenuOpen(false)}
              className="font-display text-base font-medium text-atheo-aubergine"
            >
              Pricing
            </Link>
            <Link
              href={ROUTES.signIn}
              onClick={() => setMenuOpen(false)}
              className="font-display text-base font-medium text-atheo-aubergine"
            >
              Sign in
            </Link>
            <Link
              href={ROUTES.platformDemo}
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-2 font-display text-base font-medium text-atheo-aubergine"
            >
              <User className="h-4 w-4 text-atheo-coral" />
              Creator demo
            </Link>
            <Link
              href={ROUTES.platformDemoBrand}
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-2 font-display text-base font-medium text-atheo-aubergine"
            >
              <Building2 className="h-4 w-4 text-atheo-coral" />
              Brand demo
            </Link>
            <Link
              href={ROUTES.creatorsApply}
              onClick={() => setMenuOpen(false)}
              className="btn-primary mt-2 w-full"
            >
              Join Atheo
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
