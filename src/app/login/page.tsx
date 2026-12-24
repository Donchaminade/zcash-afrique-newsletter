"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { Button, Card, Input, Label } from "@/components/ui";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("admin@zcashafrique.demo");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [demo, setDemo] = useState(true);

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
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error || "Connexion impossible.");
      return;
    }
    router.replace("/dashboard");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4">
      <Card className="w-full max-w-md">
        <div className="mb-6 flex items-center gap-3">
          <div className="rounded-xl border border-[#E5E7EB] p-2">
            <Lock className="h-5 w-5" strokeWidth={1.75} />
          </div>
          <div>
            <h1 className="text-xl font-semibold">Connexion</h1>
            <p className="text-sm text-[#64748B]">Espace newsletters Zcash Afrique</p>
          </div>
        </div>
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <Label>Email</Label>
            <Input value={email} onChange={(event) => setEmail(event.target.value)} type="email" required />
          </div>
          <div>
            <Label>Mot de passe</Label>
            <Input value={password} onChange={(event) => setPassword(event.target.value)} type="password" required />
          </div>
          {error ? <p className="text-sm text-[#B45309]">{error}</p> : null}
          <Button type="submit" className="w-full">
            Se connecter
          </Button>
        </form>
        {demo ? (
          <p className="mt-4 rounded-lg bg-[#F8FAFC] p-3 text-sm text-[#475569]">
            Mode démonstration : <strong>admin@zcashafrique.demo</strong> / <strong className="whitespace-nowrap">ZcashAfrique2026!</strong>
          </p>
        ) : null}
      </Card>
    </main>
  );
}
