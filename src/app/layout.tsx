import type { Metadata, Viewport } from "next";
import { Source_Sans_3 } from "next/font/google";
import "./globals.css";
import { getSiteUrl } from "@/lib/site-url";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";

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
  applicationName: "Zcash Mail",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    title: "Zcash Mail",
    statusBarStyle: "default",
  },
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

export const viewport: Viewport = {
  themeColor: "#111214",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

// Capture l'événement d'installation avant l'hydratation React.
const INSTALL_CAPTURE = `
window.__zcashInstallPrompt = null;
window.addEventListener('beforeinstallprompt', function (event) {
  event.preventDefault();
  window.__zcashInstallPrompt = event;
  window.dispatchEvent(new Event('zcash-install-available'));
});
window.addEventListener('appinstalled', function () {
  window.__zcashInstallPrompt = null;
});
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${sans.variable} h-full antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: INSTALL_CAPTURE }} />
      </head>
      <body className="min-h-full bg-[#F7F7F5] text-[#111214]">
        {children}
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
