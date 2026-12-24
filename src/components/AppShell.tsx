"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Contact,
  FileText,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  MoreHorizontal,
  ScrollText,
  Settings,
  Users,
  Layers,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Icon } from "./icons";
import { InstallApp } from "./InstallApp";
import { ZcashMark } from "./ZcashLogo";
import type { PublicUser } from "@/lib/types";

const NAV = [
  { href: "/dashboard", label: "Accueil", icon: LayoutDashboard },
  { href: "/campaigns", label: "Campagnes", icon: FileText },
  { href: "/contacts", label: "Contacts", icon: Contact },
  { href: "/segments", label: "Segments", icon: Layers },
  { href: "/media", label: "Médias", icon: ImageIcon },
  { href: "/settings", label: "Réglages", icon: Settings },
  { href: "/users", label: "Équipe", icon: Users },
  { href: "/logs", label: "Journal", icon: ScrollText },
];

const TABS = [
  { href: "/dashboard", label: "Accueil", icon: LayoutDashboard },
  { href: "/campaigns", label: "Campagnes", icon: FileText },
  { href: "/contacts", label: "Contacts", icon: Contact },
  { href: "/media", label: "Médias", icon: ImageIcon },
];

const MORE = [
  { href: "/segments", label: "Segments", icon: Layers },
  { href: "/settings", label: "Réglages", icon: Settings },
  { href: "/users", label: "Équipe", icon: Users },
  { href: "/logs", label: "Journal", icon: ScrollText },
];

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<PublicUser | null>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const [org, setOrg] = useState("Zcash Afrique");

  useEffect(() => {
    fetch("/api/auth/me")
      .then((response) => response.json())
      .then((data) => {
        if (!data.user) router.replace("/login");
        else setUser(data.user);
      })
      .catch(() => router.replace("/login"));
    fetch("/api/settings/branding")
      .then((response) => response.json())
      .then((data) => {
        if (data.branding?.organizationName) setOrg(data.branding.organizationName);
      })
      .catch(() => undefined);
  }, [router]);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
  }

  const moreActive = MORE.some((item) => isActive(pathname, item.href));

  return (
    <div className="min-h-screen bg-[#F7F7F5]">
      <header className="sticky top-0 z-40 border-b border-[#E5E7EB] bg-white">
        <div className="h-1 bg-[#F4B728]" aria-hidden />
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-2.5 md:py-3">
          <Link href="/dashboard" className="flex min-w-0 items-center gap-2.5" aria-label={org}>
            <ZcashMark size={34} />
            <span className="flex flex-col leading-tight">
              <span className="whitespace-nowrap text-[15px] font-semibold tracking-tight text-[#111214]">{org}</span>
              <span className="whitespace-nowrap text-[11px] text-[#5F6368]">Newsletters</span>
            </span>
          </Link>

          <nav className="hidden min-w-0 items-center gap-1 lg:flex" aria-label="Navigation principale">
            {NAV.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-sm transition-colors ${
                    active ? "bg-[#111214] font-medium text-white" : "text-[#4B4F54] hover:bg-[#F7F7F5] hover:text-[#111214]"
                  }`}
                >
                  <Icon icon={item.icon} className={`h-4 w-4 ${active ? "text-[#F4B728]" : ""}`} />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center gap-2 text-sm text-[#5F6368]">
            <div className="hidden md:block">
              <InstallApp variant="button" />
            </div>
            {user?.name ? (
              <span className="hidden max-w-[140px] truncate xl:inline" title={user.name}>
                {user.name}
              </span>
            ) : null}
            <button
              type="button"
              onClick={logout}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E5E7EB] text-[#111214] transition-colors hover:bg-[#F7F7F5]"
              aria-label="Se déconnecter"
              title="Se déconnecter"
            >
              <Icon icon={LogOut} />
            </button>
          </div>
        </div>
        <nav className="mx-auto hidden max-w-7xl gap-1 overflow-x-auto px-4 pb-2.5 md:flex lg:hidden" aria-label="Navigation principale (tablette)">
          {NAV.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-sm ${
                  active ? "bg-[#111214] font-medium text-white" : "border border-[#E5E7EB] bg-white text-[#111214]"
                }`}
              >
                <Icon icon={item.icon} className={`h-4 w-4 ${active ? "text-[#F4B728]" : ""}`} />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto max-w-7xl px-4 pb-28 pt-4 md:pb-8 md:pt-6">
        <InstallApp variant="banner" />
        {children}
      </main>

      {moreOpen ? (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label="Plus de pages">
          <button type="button" className="absolute inset-0 bg-[#111214]/40" aria-label="Fermer" onClick={() => setMoreOpen(false)} />
          <div className="absolute inset-x-3 bottom-[calc(84px+env(safe-area-inset-bottom))] rounded-2xl border border-[#E5E7EB] bg-white p-3 shadow-[0_8px_30px_rgba(17,18,20,0.12)]">
            <div className="mb-2 flex items-center justify-between px-2">
              <p className="text-sm font-semibold text-[#111214]">Plus</p>
              <button type="button" onClick={() => setMoreOpen(false)} aria-label="Fermer" className="p-1 text-[#5F6368]">
                <Icon icon={X} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {MORE.map((item) => {
                const active = isActive(pathname, item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMoreOpen(false)}
                    className={`flex items-center gap-2 whitespace-nowrap rounded-xl border px-3 py-3 text-sm ${
                      active ? "border-[#111214] bg-[#111214] text-white" : "border-[#E5E7EB] bg-white text-[#111214]"
                    }`}
                  >
                    <Icon icon={item.icon} className={active ? "text-[#F4B728]" : "text-[#9A6700]"} />
                    {item.label}
                  </Link>
                );
              })}
            </div>
            <div className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-[#F7F7F5] px-3 py-2">
              <InstallApp variant="button" />
              <button type="button" onClick={logout} className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm text-[#111214]">
                <Icon icon={LogOut} />
                Déconnexion
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <nav
        className="fixed inset-x-3 bottom-[calc(12px+env(safe-area-inset-bottom))] z-40 rounded-2xl border border-[#E5E7EB] bg-white px-1.5 py-1.5 shadow-[0_6px_24px_rgba(17,18,20,0.10)] md:hidden"
        aria-label="Navigation mobile"
        data-bottom-tabs
      >
        <ul className="grid grid-cols-5">
          {TABS.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex flex-col items-center gap-0.5 rounded-xl px-1 py-1.5 text-[11px] ${active ? "font-semibold text-[#111214]" : "text-[#5F6368]"}`}
                >
                  <span className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${active ? "bg-[#F4B728]" : ""}`}>
                    <Icon icon={item.icon} className={`h-[18px] w-[18px] ${active ? "text-[#111214]" : ""}`} />
                  </span>
                  <span className="whitespace-nowrap">{item.label}</span>
                </Link>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              onClick={() => setMoreOpen((value) => !value)}
              aria-expanded={moreOpen}
              className={`flex w-full flex-col items-center gap-0.5 rounded-xl px-1 py-1.5 text-[11px] ${moreActive || moreOpen ? "font-semibold text-[#111214]" : "text-[#5F6368]"}`}
            >
              <span className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${moreActive || moreOpen ? "bg-[#F4B728]" : ""}`}>
                <Icon icon={MoreHorizontal} className="h-[18px] w-[18px]" />
              </span>
              <span className="whitespace-nowrap">Plus</span>
            </button>
          </li>
        </ul>
      </nav>
    </div>
  );
}

