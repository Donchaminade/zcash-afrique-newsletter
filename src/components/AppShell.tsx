"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Contact,
  FileText,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  ScrollText,
  Settings,
  Users,
  Layers,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Icon } from "./icons";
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

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<PublicUser | null>(null);
  const [open, setOpen] = useState(false);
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

  return (
    <div className="min-h-screen bg-[#F8FAFC]">
      <header className="border-b border-[#E5E7EB] bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="rounded-lg border border-[#E5E7EB] p-2 md:hidden"
              onClick={() => setOpen((value) => !value)}
              aria-label="Ouvrir la navigation"
            >
              <Icon icon={open ? X : Menu} />
            </button>
            <Link href="/dashboard" className="text-base font-semibold tracking-tight">
              {org}
            </Link>
          </div>
          <div className="flex items-center gap-3 text-sm text-[#64748B]">
            <span className="hidden sm:inline">{user?.name}</span>
            <button type="button" onClick={logout} className="inline-flex items-center gap-1" aria-label="Se déconnecter">
              <Icon icon={LogOut} />
            </button>
          </div>
        </div>
        <nav className="mx-auto hidden max-w-7xl gap-2 overflow-x-auto px-4 pb-3 md:flex" aria-label="Navigation principale">
          {NAV.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full px-3 py-1.5 text-sm ${
                  active ? "bg-[#0F172A] text-white" : "bg-[#F8FAFC] text-[#0F172A] border border-[#E5E7EB]"
                }`}
              >
                <Icon icon={item.icon} />
                {item.label}
              </Link>
            );
          })}
        </nav>
        {open ? (
          <nav className="grid gap-2 border-t border-[#E5E7EB] px-4 py-3 md:hidden" aria-label="Navigation mobile">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm"
              >
                <Icon icon={item.icon} />
                {item.label}
              </Link>
            ))}
          </nav>
        ) : null}
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6">{children}</main>
    </div>
  );
}
