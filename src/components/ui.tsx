"use client";

import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-[#E5E7EB] bg-white p-5 ${className}`}>{children}</section>;
}

export function Button({
  children,
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "danger" | "ghost" }) {
  const styles = {
    primary: "bg-[#0F172A] text-white hover:bg-[#1E293B]",
    secondary: "border border-[#E5E7EB] bg-white text-[#0F172A] hover:bg-[#F8FAFC]",
    danger: "bg-[#B45309] text-white hover:bg-[#92400E]",
    ghost: "text-[#0F172A] hover:bg-[#F8FAFC]",
  }[variant];
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium disabled:opacity-50 ${styles} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`w-full rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#0F172A] outline-none focus:border-[#C88A1E] ${props.className || ""}`}
    />
  );
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={`w-full rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#0F172A] outline-none focus:border-[#C88A1E] ${props.className || ""}`}
    />
  );
}

export function Label({ children }: { children: ReactNode }) {
  return <label className="mb-1 block text-sm font-medium text-[#0F172A]">{children}</label>;
}

export function Modal({
  open,
  title,
  children,
  onClose,
}: {
  open: boolean;
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/40 p-4">
      <div className="w-full max-w-lg rounded-2xl border border-[#E5E7EB] bg-white p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button type="button" onClick={onClose} className="text-sm text-[#64748B]" aria-label="Fermer">
            Fermer
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function StatusPill({ value }: { value: string }) {
  const map: Record<string, string> = {
    active: "bg-[#ECFDF5] text-[#0F766E]",
    sent: "bg-[#ECFDF5] text-[#0F766E]",
    scheduled: "bg-[#FFFBEB] text-[#B45309]",
    draft: "bg-[#F8FAFC] text-[#475569]",
    paused: "bg-[#FFF7ED] text-[#C2410C]",
    cancelled: "bg-[#FEF2F2] text-[#B91C1C]",
    unsubscribed: "bg-[#F8FAFC] text-[#64748B]",
    bounced: "bg-[#FEF2F2] text-[#B91C1C]",
    queued: "bg-[#FFFBEB] text-[#B45309]",
    failed: "bg-[#FEF2F2] text-[#B91C1C]",
    sending: "bg-[#FFFBEB] text-[#B45309]",
  };
  const labels: Record<string, string> = {
    active: "Actif",
    sent: "Envoyée",
    scheduled: "Programmée",
    draft: "Brouillon",
    paused: "En pause",
    cancelled: "Annulée",
    unsubscribed: "Désinscrit",
    bounced: "Rebond",
    queued: "En file",
    failed: "Échec",
    sending: "Envoi",
  };
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${map[value] || "bg-[#F8FAFC] text-[#475569]"}`}>
      {labels[value] || value}
    </span>
  );
}
