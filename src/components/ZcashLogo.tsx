// Logo géométrique Zcash Afrique : cercle or Zcash, « Z » barré charbon. Aucun dégradé.
export const ZCASH_GOLD = "#F4B728";
export const ZCASH_INK = "#111214";

export function ZcashMark({ size = 36, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      role="img"
      aria-label="Logo Zcash Afrique"
    >
      <circle cx="32" cy="32" r="30" fill={ZCASH_GOLD} stroke={ZCASH_INK} strokeWidth="2.5" />
      <rect x="29.6" y="9" width="4.8" height="46" rx="1.6" fill={ZCASH_INK} />
      <path
        d="M19 19.5h26v5.2L29.6 39.3H45v5.2H19v-5.2l15.4-14.6H19z"
        fill={ZCASH_INK}
      />
    </svg>
  );
}

export function ZcashWordmark({ size = 34, subtitle }: { size?: number; subtitle?: string }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <ZcashMark size={size} />
      <span className="flex flex-col leading-tight">
        <span className="whitespace-nowrap text-[15px] font-semibold tracking-tight text-[#111214]">
          Zcash <span className="font-medium">Afrique</span>
        </span>
        {subtitle ? <span className="whitespace-nowrap text-[11px] text-[#5F6368]">{subtitle}</span> : null}
      </span>
    </span>
  );
}
