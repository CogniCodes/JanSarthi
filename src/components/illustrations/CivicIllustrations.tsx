import React from 'react';

export function JanSarthiLogo({
  dark = false,
  compact = false,
}: {
  dark?: boolean;
  compact?: boolean;
}) {
  return (
    <div className="flex items-center gap-2.5 shrink-0">
      <svg
        width={compact ? 34 : 42}
        height={compact ? 34 : 42}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Tricolour lotus / citizen hands emblem matching JanSarthi brand */}
        <circle cx="24" cy="13.5" r="4.2" fill="#F28C28" />
        <circle cx="13.5" cy="19" r="3.4" fill="#16834B" />
        <circle cx="34.5" cy="19" r="3.4" fill={dark ? '#93C5FD' : '#22256F'} />
        <path
          d="M9 28.5C12.5 23.5 19 22 24 26C29 22 35.5 23.5 39 28.5C35.2 35 29.8 39 24 41C18.2 39 12.8 35 9 28.5Z"
          fill="#16834B"
          fillOpacity="0.92"
        />
        <path
          d="M14.5 25.5C17.5 20 21.5 18.5 24 22.5C26.5 18.5 30.5 20 33.5 25.5C30.8 30.8 27.6 34.4 24 36.2C20.4 34.4 17.2 30.8 14.5 25.5Z"
          fill="#F28C28"
        />
        <path
          d="M19.5 35.5C21.2 32.5 22.8 31 24 31C25.2 31 26.8 32.5 28.5 35.5C26.9 37.8 25.5 39.2 24 40C22.5 39.2 21.1 37.8 19.5 35.5Z"
          fill={dark ? '#FFFFFF' : '#22256F'}
        />
      </svg>
      <div className="leading-none">
        <div className="flex items-baseline tracking-tight font-extrabold text-[22px]">
          <span className={dark ? 'text-white' : 'text-[#22256F]'}>Jan</span>
          <span className="text-[#F28C28]">Sarthi</span>
        </div>
        {!compact && (
          <div
            className={`text-[11px] font-semibold mt-0.5 whitespace-nowrap ${
              dark ? 'text-slate-300' : 'text-[#22256F]/80'
            }`}
          >
            जन योजनाओं तक आपका साथी
          </div>
        )}
      </div>
    </div>
  );
}

export function ParliamentHeroIllustration() {
  return (
    <svg
      viewBox="0 0 640 380"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-auto select-none"
      aria-label="Illustration of Indian Parliament building with tricolour wave"
      role="img"
    >
      <defs>
        <radialGradient id="heroWarmGlow" cx="50%" cy="42%" r="55%">
          <stop offset="0%" stopColor="#FCE7C8" stopOpacity="0.85" />
          <stop offset="65%" stopColor="#FFF5E6" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#FFFCF7" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="sandstoneDome" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F5CFA0" />
          <stop offset="100%" stopColor="#D79E63" />
        </linearGradient>
        <linearGradient id="sandstoneBase" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#E6B985" />
          <stop offset="100%" stopColor="#B87A44" />
        </linearGradient>
        <linearGradient id="saffronWave" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#F28C28" stopOpacity="0.15" />
          <stop offset="45%" stopColor="#F28C28" />
          <stop offset="100%" stopColor="#E07615" />
        </linearGradient>
        <linearGradient id="greenWave" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#16834B" stopOpacity="0.2" />
          <stop offset="50%" stopColor="#16834B" />
          <stop offset="100%" stopColor="#0E6538" />
        </linearGradient>
      </defs>

      {/* Warm Sunlight Glow */}
      <ellipse cx="360" cy="175" rx="260" ry="155" fill="url(#heroWarmGlow)" />

      {/* Subtle Ashoka Chakra watermark behind Parliament */}
      <g opacity="0.14" stroke="#22256F" strokeWidth="2.5">
        <circle cx="265" cy="145" r="88" />
        <circle cx="265" cy="145" r="14" />
        {Array.from({ length: 24 }).map((_, i) => {
          const angle = (i * 15 * Math.PI) / 180;
          const x1 = 265 + Math.cos(angle) * 14;
          const y1 = 145 + Math.sin(angle) * 14;
          const x2 = 265 + Math.cos(angle) * 88;
          const y2 = 145 + Math.sin(angle) * 88;
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth="1.5" />;
        })}
      </g>

      {/* Soft Clouds */}
      <path
        d="M465 92C478 92 486 84 498 84C512 84 522 92 534 92C545 92 553 98 553 105H448C448 97 456 92 465 92Z"
        fill="#FFFFFF"
        fillOpacity="0.78"
      />
      <path
        d="M112 106C122 106 128 99 139 99C151 99 158 106 168 106H98C98 101 104 106 112 106Z"
        fill="#FFFFFF"
        fillOpacity="0.7"
      />

      {/* Indian National Flag atop Parliament */}
      <line x1="398" y1="62" x2="398" y2="128" stroke="#6E5239" strokeWidth="2.5" />
      <g transform="translate(398, 64)">
        <path d="M0 0C12 -4 24 4 36 0V8C24 12 12 4 0 8V0Z" fill="#F28C28" />
        <path d="M0 8C12 4 24 12 36 8V16C24 20 12 12 0 16V8Z" fill="#FFFFFF" />
        <path d="M0 16C12 12 24 20 36 16V24C24 28 12 20 0 24V16Z" fill="#16834B" />
        <circle cx="18" cy="12" r="2.8" stroke="#22256F" strokeWidth="1.1" />
      </g>

      {/* Parliament Central Dome */}
      <path d="M312 162C312 126 350 105 398 105C446 105 484 126 484 162H312Z" fill="url(#sandstoneDome)" />
      <ellipse cx="398" cy="162" rx="86" ry="8" fill="#C98D54" />
      <rect x="336" y="160" width="124" height="22" rx="3" fill="#E8BF8E" />
      {/* Dome Upper Windows */}
      {Array.from({ length: 9 }).map((_, idx) => (
        <rect key={idx} x={346 + idx * 12} y={165} width="6" height="12" rx="3" fill="#8C562B" opacity="0.7" />
      ))}

      {/* Main Circular Colonnade */}
      <path d="M210 190C210 176 294 170 398 170C502 170 586 176 586 190V282H210V190Z" fill="url(#sandstoneBase)" />
      <rect x="204" y="185" width="388" height="10" rx="3" fill="#F4D3A9" />
      <rect x="200" y="272" width="396" height="16" rx="3" fill="#A66A38" />

      {/* Colonnade Pillars */}
      {Array.from({ length: 19 }).map((_, i) => (
        <g key={i}>
          <rect x={218 + i * 19} y={196} width="7" height="75" rx="1.5" fill="#FCE2BE" />
          <rect x={225 + i * 19} y={204} width="10" height="65" rx="2" fill="#7D4C26" opacity="0.58" />
        </g>
      ))}

      {/* Decorative Greenery / Trees flanking Parliament */}
      <g>
        <circle cx="195" cy="276" r="24" fill="#3B8D4B" />
        <circle cx="172" cy="284" r="19" fill="#2A753A" />
        <circle cx="218" cy="286" r="17" fill="#4BA25B" />
        <circle cx="595" cy="276" r="26" fill="#2F7E41" />
        <circle cx="570" cy="285" r="18" fill="#4BA25B" />
        <circle cx="614" cy="286" r="18" fill="#1F6431" />
      </g>

      {/* Flowing Indian Tricolour Ribbon Wave */}
      <path
        d="M0 356C130 342 230 315 368 294C495 275 572 260 640 242V270C572 288 490 302 365 322C232 343 125 362 0 368V356Z"
        fill="url(#saffronWave)"
      />
      <path
        d="M0 368C130 356 235 332 372 312C500 293 576 280 640 264V292C576 308 498 322 372 340C235 358 130 374 0 378V368Z"
        fill="#FFFFFF"
      />
      <path
        d="M0 378C135 368 242 346 378 328C502 311 580 298 640 284V318C576 332 496 346 374 360C240 375 135 380 0 380V378Z"
        fill="url(#greenWave)"
      />
    </svg>
  );
}

export function IndiaGateBannerIllustration() {
  return (
    <svg
      viewBox="0 0 380 155"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-auto select-none"
      aria-label="Illustration of India Gate monument with tricolour wave"
      role="img"
    >
      {/* Distant birds */}
      <path d="M58 36C62 32 66 32 70 36C74 32 78 32 82 36" stroke="#22256F" strokeWidth="1.4" strokeOpacity="0.45" strokeLinecap="round" />
      <path d="M98 22C101 19 104 19 107 22C110 19 113 19 116 22" stroke="#22256F" strokeWidth="1.2" strokeOpacity="0.35" strokeLinecap="round" />

      {/* Soft Sunlight Aura */}
      <circle cx="242" cy="78" r="68" fill="#FDE8CB" fillOpacity="0.7" />

      {/* India Gate Monument */}
      <g transform="translate(178, 12)">
        {/* Top Cornice */}
        <rect x="20" y="6" width="84" height="10" rx="2" fill="#E3A869" />
        <rect x="14" y="16" width="96" height="14" rx="2" fill="#EDBA80" />
        <rect x="24" y="20" width="76" height="6" rx="1" fill="#C9884B" opacity="0.65" />
        {/* Main Body */}
        <rect x="20" y="30" width="84" height="86" fill="#F2C691" />
        {/* Side Decorative Niches */}
        <rect x="28" y="42" width="12" height="22" rx="6" fill="#D59557" />
        <rect x="84" y="42" width="12" height="22" rx="6" fill="#D59557" />
        {/* Central Arch */}
        <path d="M46 116V66C46 56.5 53 49 62 49C71 49 78 56.5 78 66V116H46Z" fill="#FFF7EB" />
        <path d="M46 116V66C46 56.5 53 49 62 49C71 49 78 56.5 78 66V116" stroke="#C58447" strokeWidth="2.5" />
        {/* Base Steps */}
        <rect x="12" y="114" width="100" height="8" rx="2" fill="#D59454" />
      </g>

      {/* Trees */}
      <circle cx="152" cy="116" r="18" fill="#5CA866" />
      <circle cx="172" cy="120" r="14" fill="#3D8A4B" />
      <circle cx="314" cy="114" r="19" fill="#4E9C58" />
      <circle cx="332" cy="120" r="14" fill="#2E7A3E" />

      {/* Tricolour Ribbon */}
      <path d="M0 142C95 138 188 122 288 102C325 94 355 86 380 78V96C346 106 306 116 254 126C174 140 94 148 0 148V142Z" fill="#F28C28" />
      <path d="M0 148C95 144 192 132 292 114C328 107 356 100 380 94V112C348 120 308 128 256 137C176 150 96 153 0 153V148Z" fill="#FFFFFF" />
      <path d="M0 153C95 150 196 140 298 124C332 118 358 112 380 107V128C344 136 302 144 252 150C172 155 96 155 0 155V153Z" fill="#16834B" />
    </svg>
  );
}

export function IndiaMapIcon({ className = 'w-16 h-16' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 130"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="indiaTriMap" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F28C28" />
          <stop offset="36%" stopColor="#F28C28" />
          <stop offset="38%" stopColor="#FFFFFF" />
          <stop offset="65%" stopColor="#FFFFFF" />
          <stop offset="67%" stopColor="#16834B" />
          <stop offset="100%" stopColor="#16834B" />
        </linearGradient>
      </defs>
      {/* Stylized India Silhouette in Tricolour */}
      <path
        d="M44 10L56 8L65 18L61 28L70 36L82 40L96 36L106 42L101 52L89 55L83 48L74 52L78 65L68 78L60 94L53 116L46 112L42 94L34 78L22 65L16 54L26 48L32 39L28 30L39 22L44 10Z"
        fill="url(#indiaTriMap)"
        stroke="#22256F"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="53" cy="60" r="6" stroke="#22256F" strokeWidth="1.6" />
      <circle cx="53" cy="60" r="1.8" fill="#22256F" />
    </svg>
  );
}

export function ClipboardChecklistIllustration({ className = 'w-20 h-20' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 96 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="48" cy="52" r="38" fill="#EEF7ED" />
      <g transform="rotate(-6 48 48)">
        <rect x="24" y="16" width="48" height="62" rx="8" fill="#22256F" />
        <rect x="28" y="20" width="40" height="54" rx="5" fill="#FFFFFF" />
        <rect x="37" y="12" width="22" height="9" rx="4" fill="#68718A" />
        <circle cx="48" cy="16" r="2" fill="#FFFFFF" />
        {/* Check rows */}
        <path d="M35 33L38 36L43 30" stroke="#16834B" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="47" y="32" width="15" height="3.5" rx="1.75" fill="#CBD5E1" />
        <path d="M35 46L38 49L43 43" stroke="#16834B" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="47" y="45" width="15" height="3.5" rx="1.75" fill="#CBD5E1" />
        <path d="M35 59L38 62L43 56" stroke="#16834B" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="47" y="58" width="12" height="3.5" rx="1.75" fill="#CBD5E1" />
      </g>
    </svg>
  );
}

export function SchemeCardArtwork({
  kind = 'farmer',
}: {
  kind?: 'farmer' | 'health' | 'lpg' | 'education' | 'housing' | 'women' | 'finance' | 'skill';
}) {
  const palettes: Record<
    string,
    { bg: string; accent: string; secondary: string; badge: string }
  > = {
    farmer: { bg: '#EEF7ED', accent: '#16834B', secondary: '#F28C28', badge: '#D9ECD7' },
    health: { bg: '#EDF3FE', accent: '#22256F', secondary: '#DC2626', badge: '#D9E5FC' },
    lpg: { bg: '#FEF6E8', accent: '#EA580C', secondary: '#F28C28', badge: '#FDE7C6' },
    education: { bg: '#EDF3FE', accent: '#2563EB', secondary: '#22256F', badge: '#DBEAFE' },
    housing: { bg: '#F5F0FE', accent: '#6D28D9', secondary: '#F28C28', badge: '#EDE9FE' },
    women: { bg: '#FCEEEF', accent: '#BE185D', secondary: '#F28C28', badge: '#FCE7F3' },
    finance: { bg: '#FEF5E7', accent: '#D97706', secondary: '#16834B', badge: '#FEF3C7' },
    skill: { bg: '#EBF6FC', accent: '#0284C7', secondary: '#22256F', badge: '#E0F2FE' },
  };
  const p = palettes[kind] ?? palettes.farmer;

  return (
    <svg
      viewBox="0 0 112 112"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-24 h-24 shrink-0 rounded-xl"
      aria-hidden="true"
    >
      <rect width="112" height="112" rx="14" fill={p.bg} />
      <circle cx="82" cy="28" r="24" fill={p.badge} opacity="0.85" />
      {kind === 'farmer' && (
        <g>
          <path d="M16 86C34 74 78 74 96 86V112H16V86Z" fill="#7BC17E" opacity="0.55" />
          <path d="M56 76V36" stroke={p.accent} strokeWidth="3.5" strokeLinecap="round" />
          <path d="M56 54C42 54 36 44 36 34C46 34 56 42 56 54Z" fill={p.accent} />
          <path d="M56 46C70 46 76 36 76 26C66 26 56 34 56 46Z" fill="#2E9D5E" />
          <circle cx="80" cy="28" r="9" fill={p.secondary} />
        </g>
      )}
      {kind === 'health' && (
        <g>
          <rect x="28" y="24" width="56" height="64" rx="14" fill="#FFFFFF" stroke={p.accent} strokeWidth="2.5" />
          <rect x="51" y="40" width="10" height="32" rx="3" fill={p.secondary} />
          <rect x="40" y="51" width="32" height="10" rx="3" fill={p.secondary} />
        </g>
      )}
      {kind === 'lpg' && (
        <g>
          <rect x="38" y="42" width="36" height="48" rx="12" fill="#DC2626" />
          <rect x="44" y="30" width="24" height="12" rx="4" stroke="#B91C1C" strokeWidth="4" />
          <path d="M56 54C61 60 63 64 63 68C63 72.5 59.8 76 56 76C52.2 76 49 72.5 49 68C49 64 51 60 56 54Z" fill="#FDE047" />
        </g>
      )}
      {kind === 'education' && (
        <g>
          <path d="M22 48L56 32L90 48L56 64L22 48Z" fill={p.accent} />
          <path d="M36 56V74C36 78 45 84 56 84C67 84 76 78 76 74V56" fill="#FFFFFF" stroke={p.accent} strokeWidth="2.5" />
          <line x1="86" y1="50" x2="86" y2="74" stroke={p.secondary} strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
      {kind === 'housing' && (
        <g>
          <path d="M24 56L56 30L88 56H24Z" fill={p.secondary} />
          <rect x="32" y="56" width="48" height="34" rx="3" fill="#FFFFFF" stroke={p.accent} strokeWidth="2.5" />
          <rect x="49" y="68" width="14" height="22" rx="2" fill={p.accent} />
        </g>
      )}
      {(kind === 'women' || kind === 'finance' || kind === 'skill') && (
        <g>
          <circle cx="56" cy="56" r="24" fill="#FFFFFF" stroke={p.accent} strokeWidth="2.5" />
          <circle cx="56" cy="48" r="8" fill={p.secondary} />
          <path d="M40 72C43 63 49 60 56 60C63 60 69 63 72 72" stroke={p.accent} strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}
