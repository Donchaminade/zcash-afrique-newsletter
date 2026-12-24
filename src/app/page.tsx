import Link from "next/link";
import { ArrowRight, Shield, Users, BookOpen } from "lucide-react";
import {
  COMMUNITY_ACTIVITIES,
  COMMUNITY_AUDIENCE,
  COMMUNITY_LINKS,
  COMMUNITY_MISSION,
  COMMUNITY_NAME,
  COMMUNITY_SLOGAN,
} from "@/lib/community";

const LINKS = [
  ["WhatsApp", COMMUNITY_LINKS.whatsapp],
  ["Telegram", COMMUNITY_LINKS.telegram],
  ["X", COMMUNITY_LINKS.x],
  ["Medium", COMMUNITY_LINKS.medium],
  ["Substack", COMMUNITY_LINKS.substack],
  ["Gleyo", COMMUNITY_LINKS.gleyo],
] as const;

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <header className="border-b border-[#E5E7EB] bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4">
          <p className="text-base font-semibold">{COMMUNITY_NAME}</p>
          <Link href="/login" className="rounded-lg bg-[#0F172A] px-3.5 py-2 text-sm font-medium text-white">
            Connexion
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-12">
        <p className="text-sm font-medium text-[#C88A1E]">Communauté francophone</p>
        <h1 className="mt-3 max-w-3xl text-4xl font-semibold tracking-tight">{COMMUNITY_SLOGAN}</h1>
        <p className="mt-5 max-w-3xl text-lg leading-7 text-[#475569]">{COMMUNITY_MISSION}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/login" className="inline-flex items-center gap-2 rounded-lg bg-[#0F172A] px-4 py-2.5 text-sm font-medium text-white">
            Ouvrir l&apos;espace newsletters
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
          </Link>
          <a href={COMMUNITY_LINKS.telegram} className="rounded-lg border border-[#E5E7EB] bg-white px-4 py-2.5 text-sm font-medium">
            Rejoindre Telegram
          </a>
        </div>

        <section className="mt-12 grid gap-4 md:grid-cols-3">
          {[
            { icon: Users, title: "Ouvert à tous", text: COMMUNITY_AUDIENCE },
            { icon: BookOpen, title: "Éducation et ateliers", text: "Rencontres, ateliers pratiques, sessions en ligne et discussions sur les paiements protégés." },
            { icon: Shield, title: "Vie privée", text: "Une communauté pour rendre les technologies de confidentialité plus accessibles dans l'espace francophone." },
          ].map((item) => (
            <article key={item.title} className="rounded-2xl border border-[#E5E7EB] bg-white p-5">
              <item.icon className="h-5 w-5 text-[#C88A1E]" strokeWidth={1.75} />
              <h2 className="mt-3 text-lg font-semibold">{item.title}</h2>
              <p className="mt-2 text-sm leading-6 text-[#475569]">{item.text}</p>
            </article>
          ))}
        </section>

        <section className="mt-12 rounded-2xl border border-[#E5E7EB] bg-white p-6">
          <h2 className="text-xl font-semibold">Activités</h2>
          <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-6 text-[#475569]">
            {COMMUNITY_ACTIVITIES.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        <section className="mt-12 rounded-2xl border border-[#E5E7EB] bg-white p-6">
          <h2 className="text-xl font-semibold">Liens utiles</h2>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {LINKS.map(([label, href]) => (
              <li key={label}>
                <a href={href} className="text-sm text-[#0F172A] underline decoration-[#C88A1E] underline-offset-4">
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}
