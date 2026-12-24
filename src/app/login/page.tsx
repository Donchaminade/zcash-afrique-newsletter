"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Eye, EyeOff, Loader2 } from "lucide-react";
import { Input, Label } from "@/components/ui";
import { OwlMascot } from "@/components/OwlMascot";
import { ZcashMark } from "@/components/ZcashLogo";
import { InstallApp } from "@/components/InstallApp";

type Status = "idle" | "loading" | "success" | "error";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("admin@zcashafrique.demo");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [passwordFocus, setPasswordFocus] = useState(false);
  const [emailFocus, setEmailFocus] = useState(false);
  const [error, setError] = useState("");
  const [demo, setDemo] = useState(true);
  const [status, setStatus] = useState<Status>("idle");

  useEffect(() => {
    fetch("/api/auth/me")
      .then((response) => response.json())
      .then((data) => {
        setDemo(Boolean(data.demo ?? true));
        if (data.user) router.replace("/dashboard");
      })
      .catch(() => undefined);
  }, [router]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setStatus("loading");
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    }).catch(() => null);
    const data = response ? await response.json().catch(() => ({})) : {};
    if (!response || !response.ok) {
      setError(data.error || "Connexion impossible.");
      setStatus("error");
      setTimeout(() => setStatus("idle"), 1800);
      return;
    }
    setStatus("success");
    setTimeout(() => router.replace("/dashboard"), 550);
  }

  const covering = passwordFocus && !showPassword;
  const look = emailFocus ? (email.length % 12) / 6 - 1 : 0;

  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#F7F7F5] px-4 py-8">
      <div className="w-full max-w-[420px]">
        <div className="relative rounded-2xl border border-[#E5E7EB] bg-white px-6 pb-6 pt-16 sm:px-8">
          <div className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-[58%]">
            <OwlMascot covering={covering} look={look} />
          </div>
          <div className="mb-6 flex flex-col items-center text-center">
            <div className="flex items-center gap-2.5">
              <ZcashMark size={30} />
              <span className="text-[15px] font-semibold tracking-tight text-[#111214]">Zcash Afrique</span>
            </div>
            <h1 className="mt-4 text-2xl font-semibold tracking-tight text-[#111214]">Connexion</h1>
            <p className="mt-1 text-sm text-[#5F6368]">Espace newsletters de la communauté</p>
          </div>
          <form onSubmit={onSubmit} className="space-y-4">
            <div>
              <Label>Email</Label>
              <Input
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                onFocus={() => setEmailFocus(true)}
                onBlur={() => setEmailFocus(false)}
                type="email"
                autoComplete="email"
                required
              />
            </div>
            <div>
              <Label>Mot de passe</Label>
              <div className="relative">
                <Input
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  onFocus={() => setPasswordFocus(true)}
                  onBlur={() => setPasswordFocus(false)}
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  className="pr-11"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((value) => !value)}
                  className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-[#5F6368]"
                  aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" strokeWidth={1.75} /> : <Eye className="h-4 w-4" strokeWidth={1.75} />}
                </button>
              </div>
            </div>
            {error ? <p className="text-sm text-[#B91C1C]">{error}</p> : null}
            <button
              type="submit"
              disabled={status === "loading" || status === "success"}
              data-status={status}
              className={`login-button group relative flex w-full items-center justify-center gap-2 overflow-hidden rounded-lg px-4 py-3 text-sm font-semibold transition-all duration-300 active:scale-[0.98] ${
                status === "error"
                  ? "bg-[#111214] text-white"
                  : status === "success"
                    ? "bg-[#111214] text-[#F4B728]"
                    : "bg-[#F4B728] text-[#111214] hover:bg-[#E9AC1C]"
              }`}
            >
              {status === "loading" ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={2} />
                  Connexion…
                </>
              ) : status === "success" ? (
                <>
                  <Check className="h-4 w-4" strokeWidth={2.25} />
                  Connecté
                </>
              ) : (
                <>
                  Se connecter
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" strokeWidth={2} />
                </>
              )}
            </button>
          </form>
          {demo ? (
            <p className="mt-5 rounded-lg border border-[#E5E7EB] bg-[#F7F7F5] p-3 text-center text-sm text-[#4B4F54]">
              Mode démonstration : <strong className="text-[#111214]">admin@zcashafrique.demo</strong> /{" "}
              <strong className="whitespace-nowrap text-[#111214]">ZcashAfrique2026!</strong>
            </p>
          ) : null}
        </div>
        <div className="mt-4 flex flex-col items-center gap-3">
          <InstallApp variant="button" />
          <Link href="/" className="text-sm text-[#5F6368] underline decoration-[#F4B728] underline-offset-4">
            Retour à l&apos;accueil
          </Link>
        </div>
      </div>
    </main>
  );
}
