"use client";

import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from "react";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl border border-[#E5E7EB] bg-white p-4 sm:p-5 ${className}`}>{children}</section>;
}

export function Button({
  children,
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "danger" | "ghost" }) {
  const styles = {
    primary: "bg-[#F4B728] text-[#111214] font-semibold hover:bg-[#E9AC1C] active:scale-[0.98]",
    secondary: "border border-[#E5E7EB] bg-white text-[#111214] hover:border-[#C98A00] hover:bg-[#F7F7F5]",
    danger: "bg-[#B91C1C] text-white hover:bg-[#991B1B]",
    ghost: "text-[#111214] hover:bg-[#F7F7F5]",
  }[variant];
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-all disabled:opacity-50 ${styles} ${className}`}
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
      className={`w-full rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#111214] outline-none focus:border-[#C98A00] focus:ring-2 focus:ring-[#F4B728]/40 ${props.className || ""}`}
    />
  );
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={`w-full rounded-lg border border-[#E5E7EB] bg-white px-3 py-2 text-sm text-[#111214] outline-none focus:border-[#C98A00] focus:ring-2 focus:ring-[#F4B728]/40 ${props.className || ""}`}
    />
  );
}

export function Label({ children }: { children: ReactNode }) {
  return <label className="mb-1 block text-sm font-medium text-[#111214]">{children}</label>;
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#111214]/40 p-4">
      <div className="w-full max-w-lg rounded-2xl border border-[#E5E7EB] bg-white p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button type="button" onClick={onClose} className="text-sm text-[#5F6368]" aria-label="Fermer">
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
    draft: "bg-[#F7F7F5] text-[#4B4F54]",
    paused: "bg-[#FFF7ED] text-[#C2410C]",
    cancelled: "bg-[#FEF2F2] text-[#B91C1C]",
    unsubscribed: "bg-[#F7F7F5] text-[#5F6368]",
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
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${map[value] || "bg-[#F7F7F5] text-[#4B4F54]"}`}>
      {labels[value] || value}
    </span>
  );
}
