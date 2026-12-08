"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { initials } from "@/lib/format";
import { SITE_NAME } from "@/lib/site";
import { buttonClasses } from "../ui/Button";
import { ChevronDownIcon, HomeIcon, MenuIcon, XIcon } from "../ui/Icons";

const NAV_LINKS = [
  { href: "/properties?listing_type=sale", label: "Buy" },
  { href: "/properties?listing_type=rent", label: "Rent" },
  { href: "/properties", label: "All Properties" },
];

export function Navbar() {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // close menus whenever the route changes
  useEffect(() => {
    setMenuOpen(false);
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  async function handleLogout() {
    await logout();
    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2 text-xl font-bold tracking-tight text-slate-900">
            <span className="flex h-9 w-9 items-center justify-center rounded-md bg-brand-700 text-white">
              <HomeIcon className="h-5 w-5" />
            </span>
            {SITE_NAME}
          </Link>
          <nav className="hidden items-center gap-1 md:flex">
            {NAV_LINKS.map((l) => (
              <Link key={l.label} href={l.href} className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900">
                {l.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="hidden items-center gap-3 md:flex">
          <Link href="/dashboard/new" className="relative rounded-lg px-3 py-2 text-sm font-semibold text-brand-700 hover:bg-brand-50">
            Post property
          </Link>

          {loading ? (
            <div className="shimmer h-9 w-24 rounded-lg" />
          ) : user ? (
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setMenuOpen((o) => !o)}
                className="flex items-center gap-2 rounded-full border border-slate-200 py-1 pl-1 pr-3 hover:border-brand-400"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">{initials(user.name)}</span>
                <span className="max-w-28 truncate text-sm font-medium text-slate-700">{user.name.split(" ")[0]}</span>
                <ChevronDownIcon className="h-4 w-4 text-slate-400" />
              </button>
              {menuOpen && (
                <div role="menu" className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
                  <div className="border-b border-slate-100 px-4 py-3">
                    <p className="truncate text-sm font-semibold text-slate-900">{user.name}</p>
                    <p className="truncate text-xs text-slate-500">{user.email}</p>
                  </div>
                  <Link role="menuitem" href="/dashboard" className="block px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50">Dashboard</Link>
                  <Link role="menuitem" href="/dashboard/new" className="block px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50">Post a property</Link>
                  <button role="menuitem" onClick={handleLogout} className="block w-full px-4 py-2.5 text-left text-sm text-red-600 hover:bg-red-50">
                    Log out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <Link href="/login" className={buttonClasses({ variant: "outline", size: "sm" })}>Log in</Link>
              <Link href="/register" className={buttonClasses({ variant: "primary", size: "sm" })}>Sign up</Link>
            </>
          )}
        </div>

        <button className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 md:hidden" onClick={() => setMobileOpen((o) => !o)} aria-label="Toggle menu">
          {mobileOpen ? <XIcon /> : <MenuIcon />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-100 bg-white px-4 pb-4 pt-2 md:hidden">
          {NAV_LINKS.map((l) => (
            <Link key={l.label} href={l.href} className="block rounded-lg px-3 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50">{l.label}</Link>
          ))}
          <Link href="/dashboard/new" className="block rounded-lg px-3 py-3 text-sm font-semibold text-brand-700 hover:bg-brand-50">Post property</Link>
          <div className="mt-2 border-t border-slate-100 pt-3">
            {loading ? null : user ? (
              <>
                <p className="px-3 pb-2 text-xs text-slate-500">Signed in as {user.email}</p>
                <Link href="/dashboard" className="block rounded-lg px-3 py-3 text-sm text-slate-700 hover:bg-slate-50">Dashboard</Link>
                <button onClick={handleLogout} className="block w-full rounded-lg px-3 py-3 text-left text-sm text-red-600 hover:bg-red-50">Log out</button>
              </>
            ) : (
              <div className="flex gap-3">
                <Link href="/login" className={buttonClasses({ variant: "outline", full: true })}>Log in</Link>
                <Link href="/register" className={buttonClasses({ variant: "primary", full: true })}>Sign up</Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
