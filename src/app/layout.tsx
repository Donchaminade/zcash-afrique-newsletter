import type { Metadata } from "next";
import { Source_Sans_3 } from "next/font/google";
import "./globals.css";
import { getSiteUrl } from "@/lib/site-url";

const sans = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: "Zcash Afrique — Newsletters",
    template: "%s · Zcash Afrique",
  },
  description:
    "Plateforme d'envoi de newsletters de Zcash Afrique. La confidentialité n'a pas de frontières. Construisons ensemble.",
  applicationName: "Zcash Afrique",
  openGraph: {
    title: "Zcash Afrique — Newsletters",
    description:
      "Communauté francophone autour de Zcash et de la confidentialité financière. Éducation, échanges et collaboration.",
    locale: "fr_FR",
    type: "website",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${sans.variable} h-full antialiased`}>
      <body className="min-h-full bg-[#F8FAFC] text-[#0F172A]">{children}</body>
    </html>
  );
}
