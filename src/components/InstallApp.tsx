"use client";

import { useState, useSyncExternalStore } from "react";
import { Download, Share, SquarePlus, X } from "lucide-react";
import { ZcashMark } from "./ZcashLogo";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

declare global {
  interface Window {
    __zcashInstallPrompt?: InstallPromptEvent | null;
  }
}

function isStandalone() {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIos() {
  const ua = window.navigator.userAgent;
  return /iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

export function InstallApp({ variant = "banner" }: { variant?: "banner" | "button" }) {
  const [dismissed, setDismissed] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [guide, setGuide] = useState(false);
  const [hint, setHint] = useState("");

  const clientState = useSyncExternalStore(
    (callback) => {
      window.addEventListener("appinstalled", callback);
      return () => window.removeEventListener("appinstalled", callback);
    },
    () => {
      const standalone = isStandalone();
      const hidden = variant === "banner" && sessionStorage.getItem("zcash-install-dismissed") === "1";
      return `${standalone || hidden ? "hidden" : "visible"}|${isIos() ? "ios" : "other"}`;
    },
    () => "hidden|other",
  );
  const [visibility, platform] = clientState.split("|");
  const ios = platform === "ios";
  const visible = visibility === "visible" && !dismissed && !installed;


  async function install() {
    setHint("");
    const promptEvent = window.__zcashInstallPrompt;
    if (promptEvent) {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice.catch(() => null);
      window.__zcashInstallPrompt = null;
      if (choice?.outcome === "accepted") setInstalled(true);
      return;
    }
    if (isIos()) {
      setGuide(true);
      return;
    }
    setHint("Ouvrez le menu ⋮ de votre navigateur puis « Installer l'application » ou « Ajouter à l'écran d'accueil ».");
  }

  if (!visible) return null;

  const guideModal = guide ? (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-[#111214]/40 p-4 sm:items-center" role="dialog" aria-modal="true" aria-label="Installer sur iPhone">
      <div className="w-full max-w-sm rounded-2xl border border-[#E5E7EB] bg-white p-5">
        <div className="flex items-center gap-3">
          <ZcashMark size={40} />
          <h2 className="text-lg font-semibold text-[#111214]">Installer sur iPhone</h2>
        </div>
        <ol className="mt-4 space-y-3 text-sm text-[#111214]">
          <li className="flex items-center gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F4B728] text-xs font-semibold">1</span>
            <span className="flex items-center gap-1.5">Touchez <Share className="h-4 w-4" strokeWidth={1.75} /> <strong>Partager</strong> dans Safari</span>
          </li>
          <li className="flex items-center gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F4B728] text-xs font-semibold">2</span>
            <span className="flex items-center gap-1.5">Choisissez <SquarePlus className="h-4 w-4" strokeWidth={1.75} /> <strong>Sur l&apos;écran d&apos;accueil</strong></span>
          </li>
          <li className="flex items-center gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F4B728] text-xs font-semibold">3</span>
            <span>Touchez <strong>Ajouter</strong></span>
          </li>
        </ol>
        <button type="button" onClick={() => setGuide(false)} className="mt-5 w-full rounded-lg bg-[#111214] px-4 py-2.5 text-sm font-medium text-white">
          Compris
        </button>
      </div>
    </div>
  ) : null;

  if (variant === "button") {
    return (
      <>
        <button
          type="button"
          onClick={install}
          className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-sm font-medium text-[#111214] transition-colors hover:border-[#F4B728]"
        >
          <Download className="h-4 w-4 text-[#9A6700]" strokeWidth={1.75} />
          Installer l&apos;application
        </button>
        {hint ? <p className="mt-2 text-xs text-[#4B4F54]">{hint}</p> : null}
        {guideModal}
      </>
    );
  }

  return (
    <>
      <div className="mb-4 flex items-center gap-3 rounded-2xl border border-[#E5E7EB] bg-white p-3 md:hidden" data-install-banner>
        <ZcashMark size={36} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-[#111214]">Installer Zcash Mail</p>
          <p className="truncate text-xs text-[#5F6368]">{ios ? "Ajoutez l'app à l'écran d'accueil" : "Depuis l’écran d'accueil"}</p>
        </div>
        <button
          type="button"
          onClick={install}
          className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#F4B728] px-3 py-2 text-sm font-semibold text-[#111214] transition-transform active:scale-95"
        >
          <Download className="h-4 w-4" strokeWidth={2} />
          Installer
        </button>
        <button
          type="button"
          aria-label="Masquer la bannière d'installation"
          onClick={() => {
            sessionStorage.setItem("zcash-install-dismissed", "1");
            setDismissed(true);
          }}
          className="shrink-0 rounded-md p-1 text-[#5F6368]"
        >
          <X className="h-4 w-4" strokeWidth={1.75} />
        </button>
      </div>
      {hint ? <p className="-mt-2 mb-4 text-xs text-[#4B4F54] md:hidden">{hint}</p> : null}
      {guideModal}
    </>
  );
}
