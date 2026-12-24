"use client";

// Petit hibou doré Zcash : suit la saisie de l'email du regard, se couvre les yeux au mot de passe.
export function OwlMascot({ covering, look = 0 }: { covering: boolean; look?: number }) {
  const pupil = Math.max(-1, Math.min(1, look)) * 3;
  return (
    <svg viewBox="0 0 160 120" width="132" height="99" role="img" aria-label="Mascotte hibou Zcash Afrique" className="owl-mascot">
      {/* corps */}
      <ellipse cx="80" cy="78" rx="44" ry="38" fill="#F4B728" stroke="#111214" strokeWidth="2.5" />
      {/* ailes */}
      <path d="M40 66c-6 12-4 28 6 36 4-10 4-24-6-36z" fill="#E0A51C" stroke="#111214" strokeWidth="2" strokeLinejoin="round" />
      <path d="M120 66c6 12 4 28-6 36-4-10-4-24 6-36z" fill="#E0A51C" stroke="#111214" strokeWidth="2" strokeLinejoin="round" />
      {/* oreilles */}
      <path d="M44 50 40 26l22 14z" fill="#F4B728" stroke="#111214" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M116 50 120 26 98 40z" fill="#F4B728" stroke="#111214" strokeWidth="2.5" strokeLinejoin="round" />
      {/* ventre */}
      <ellipse cx="80" cy="92" rx="24" ry="18" fill="#FBE3A1" />
      <path d="M70 88h20M68 95h24M72 102h16" stroke="#E0A51C" strokeWidth="1.6" strokeLinecap="round" />
      {/* yeux */}
      <circle cx="62" cy="62" r="15" fill="#FFFFFF" stroke="#111214" strokeWidth="2.5" />
      <circle cx="98" cy="62" r="15" fill="#FFFFFF" stroke="#111214" strokeWidth="2.5" />
      <g style={{ transition: "transform 220ms ease", transform: `translateX(${pupil}px)` }}>
        <circle cx="63" cy="63" r="6.5" fill="#111214" />
        <circle cx="99" cy="63" r="6.5" fill="#111214" />
        <circle cx="65" cy="60.5" r="2" fill="#FFFFFF" />
        <circle cx="101" cy="60.5" r="2" fill="#FFFFFF" />
      </g>
      {/* bec */}
      <path d="M74 74h12l-6 9z" fill="#111214" strokeLinejoin="round" />
      {/* pattes qui couvrent les yeux */}
      <g
        className="owl-wing owl-wing-left"
        style={{
          transformOrigin: "46px 104px",
          transform: covering ? "translate(11px, -36px) rotate(-30deg)" : "translate(0, 0) rotate(0deg)",
          transition: "transform 320ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        <ellipse cx="52" cy="98" rx="17" ry="13" fill="#F4B728" stroke="#111214" strokeWidth="2.5" transform="rotate(-30 52 98)" />
        <path d="M46 94l3 4M52 91l2 4" stroke="#111214" strokeWidth="1.6" strokeLinecap="round" />
      </g>
      <g
        className="owl-wing owl-wing-right"
        style={{
          transformOrigin: "114px 104px",
          transform: covering ? "translate(-11px, -36px) rotate(30deg)" : "translate(0, 0) rotate(0deg)",
          transition: "transform 320ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        <ellipse cx="108" cy="98" rx="17" ry="13" fill="#F4B728" stroke="#111214" strokeWidth="2.5" transform="rotate(30 108 98)" />
        <path d="M114 94l-3 4M108 91l-2 4" stroke="#111214" strokeWidth="1.6" strokeLinecap="round" />
      </g>
      {/* pieds */}
      <path d="M66 114v4M72 114v4M88 114v4M94 114v4" stroke="#9A6700" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}
