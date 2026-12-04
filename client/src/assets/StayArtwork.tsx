import type { DestinationSlug } from '../types/stay';

export type StayArtworkScene =
  | 'exterior'
  | 'courtyard'
  | 'interior'
  | 'veranda'
  | 'setting';

interface StayArtworkProps {
  variant: DestinationSlug;
  label: string;
  scene?: StayArtworkScene;
  className?: string;
}

/**
 * Original architectural & landscape SVG compositions tailored for each Indian
 * demonstration region using StayFinder AI's Muted Sage & Olive Mist palette.
 */
export function StayArtwork({
  variant,
  label,
  scene = 'exterior',
  className = '',
}: StayArtworkProps) {
  const uid = `${variant}-${scene}`;

  return (
    <div
      className={`relative overflow-hidden bg-ivory-muted ${className}`}
      role="img"
      aria-label={label}
    >
      <svg
        viewBox="0 0 480 320"
        className="h-full w-full object-cover"
        preserveAspectRatio="xMidYMid slice"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id={`sky-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F2F4EF" />
            <stop offset="100%" stopColor="#DCE2D8" />
          </linearGradient>
        </defs>
        <rect width="480" height="320" fill={`url(#sky-${uid})`} />

        {scene === 'interior' && (
          <g>
            <rect width="480" height="320" fill="#E6EAE3" />
            <rect x="0" y="232" width="480" height="88" fill="#CBD2C5" opacity="0.7" />
            <path d="M56 232 V78 C56 50 96 36 132 36 C168 36 208 50 208 78 V232 Z" fill="#F2F4EF" stroke="#CBD2C5" strokeWidth="3" />
            <circle cx="132" cy="96" r="24" fill="#9A5B3E" opacity="0.24" />
            <path d="M56 176 Q132 152 208 176" stroke="#3B6E52" strokeWidth="2.5" fill="none" opacity="0.6" />
            <rect x="248" y="138" width="176" height="94" rx="14" fill="#F2F4EF" stroke="#1A211C" strokeWidth="2" />
            <rect x="262" y="152" width="68" height="44" rx="8" fill="#9A5B3E" opacity="0.82" />
            <rect x="342" y="152" width="68" height="44" rx="8" fill="#3B6E52" opacity="0.68" />
            <rect x="258" y="208" width="156" height="24" rx="6" fill="#1A211C" opacity="0.88" />
            <rect x="292" y="64" width="88" height="54" rx="6" fill="#F2F4EF" stroke="#CBD2C5" strokeWidth="2" />
            <circle cx="336" cy="91" r="14" fill="#9A5B3E" opacity="0.75" />
          </g>
        )}

        {scene === 'courtyard' && (
          <g>
            <rect width="480" height="320" fill="#DCE2D8" />
            <rect x="44" y="42" width="392" height="218" rx="8" fill="#F2F4EF" stroke="#CBD2C5" strokeWidth="2" />
            <path d="M106 260 V132 C106 102 154 88 190 88 C226 88 274 102 274 132 V260 Z" fill="#9A5B3E" opacity="0.86" />
            <path d="M132 260 V146 C132 126 160 116 190 116 C220 116 248 126 248 146 V260 Z" fill="#E6EAE3" />
            <rect x="304" y="132" width="88" height="88" rx="44" fill="#3B6E52" opacity="0.28" />
            <rect x="320" y="148" width="56" height="56" rx="28" fill="#3B6E52" opacity="0.48" />
            <rect x="0" y="256" width="480" height="64" fill="#CBD2C5" opacity="0.75" />
            <circle cx="386" cy="84" r="18" fill="#9A5B3E" opacity="0.35" />
          </g>
        )}

        {scene === 'veranda' && (
          <g>
            <path d="M0 198 Q120 156 260 184 T480 166 L480 320 L0 320 Z" fill="#3B6E52" opacity="0.35" />
            <rect x="0" y="232" width="480" height="88" fill="#CBD2C5" opacity="0.72" />
            <rect x="64" y="44" width="14" height="212" fill="#1A211C" opacity="0.86" />
            <rect x="402" y="44" width="14" height="212" fill="#1A211C" opacity="0.86" />
            <rect x="44" y="28" width="392" height="22" rx="4" fill="#824A30" />
            <circle cx="240" cy="146" r="46" fill="#F2F4EF" stroke="#CBD2C5" strokeWidth="2" />
            <rect x="148" y="198" width="184" height="16" rx="8" fill="#9A5B3E" />
            <rect x="166" y="214" width="10" height="36" fill="#1A211C" />
            <rect x="304" y="214" width="10" height="36" fill="#1A211C" />
          </g>
        )}

        {scene === 'setting' && (
          <g>
            <circle cx="352" cy="88" r="38" fill="#9A5B3E" opacity="0.24" />
            <path d="M0 182 Q130 122 250 164 T480 144 L480 320 L0 320 Z" fill="#3B6E52" opacity="0.34" />
            <path d="M0 226 Q160 186 300 220 T480 202 L480 320 L0 320 Z" fill="#3B6E52" opacity="0.62" />
            <path d="M0 268 Q180 248 340 272 T480 262 L480 320 L0 320 Z" fill="#1A211C" opacity="0.72" />
            <path d="M196 276 Q226 218 274 202" stroke="#F2F4EF" strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.75" />
          </g>
        )}

        {scene === 'exterior' && variant === 'jaipur' && (
          <g>
            <circle cx="370" cy="82" r="34" fill="#CBD2C5" opacity="0.75" />
            <path d="M0 245 Q120 220 260 238 T480 230 L480 320 L0 320 Z" fill="#CBD2C5" />
            <rect x="92" y="136" width="296" height="140" rx="4" fill="#9A5B3E" />
            <rect x="116" y="114" width="248" height="26" rx="2" fill="#824A30" />
            <path d="M168 276 V194 C168 166 202 152 240 152 C278 152 312 166 312 194 V276 Z" fill="#F2F4EF" />
            <path d="M188 276 V206 C188 186 212 174 240 174 C268 174 292 186 292 206 V276 Z" fill="#1A211C" opacity="0.88" />
            <path d="M126 226 V178 C126 164 148 164 148 178 V226 Z" fill="#F2F4EF" opacity="0.88" />
            <path d="M332 226 V178 C332 164 354 164 354 178 V226 Z" fill="#F2F4EF" opacity="0.88" />
            <circle cx="137" cy="96" r="14" fill="#9A5B3E" />
            <circle cx="343" cy="96" r="14" fill="#9A5B3E" />
            <rect x="52" y="256" width="376" height="24" fill="#1A211C" opacity="0.14" />
          </g>
        )}

        {scene === 'exterior' && variant === 'coorg' && (
          <g>
            <circle cx="115" cy="78" r="28" fill="#F2F4EF" />
            <path d="M0 198 Q120 128 240 176 T480 156 L480 320 L0 320 Z" fill="#3B6E52" opacity="0.44" />
            <path d="M0 226 Q150 172 290 212 T480 194 L480 320 L0 320 Z" fill="#3B6E52" opacity="0.72" />
            <path d="M124 198 L240 132 L356 198 Z" fill="#1A211C" />
            <rect x="148" y="198" width="184" height="78" fill="#F2F4EF" stroke="#CBD2C5" strokeWidth="2" />
            <rect x="172" y="216" width="44" height="60" fill="#9A5B3E" opacity="0.88" />
            <rect x="238" y="216" width="68" height="36" fill="#1A211C" opacity="0.16" />
            <path d="M0 272 Q140 256 260 274 T480 264 L480 320 L0 320 Z" fill="#1A211C" opacity="0.72" />
          </g>
        )}

        {scene === 'exterior' && variant === 'goa' && (
          <g>
            <circle cx="366" cy="86" r="32" fill="#9A5B3E" opacity="0.28" />
            <path d="M0 236 Q160 224 320 234 T480 226 L480 320 L0 320 Z" fill="#3B6E52" opacity="0.32" />
            <path d="M110 182 L240 124 L370 182 Z" fill="#9A5B3E" />
            <rect x="128" y="182" width="224" height="92" fill="#F2F4EF" stroke="#CBD2C5" strokeWidth="2" />
            <rect x="152" y="206" width="42" height="68" rx="20" fill="#1A211C" opacity="0.82" />
            <rect x="218" y="206" width="44" height="44" rx="22" fill="#CBD2C5" />
            <rect x="284" y="206" width="44" height="44" rx="22" fill="#CBD2C5" />
            <path d="M64 252 Q86 198 106 168" stroke="#3B6E52" strokeWidth="5" fill="none" />
            <path d="M106 168 Q82 152 62 164 M106 168 Q128 148 144 164 M106 168 Q106 138 118 128" stroke="#3B6E52" strokeWidth="4" fill="none" />
            <rect x="0" y="274" width="480" height="46" fill="#CBD2C5" opacity="0.6" />
          </g>
        )}

        {scene === 'exterior' && variant === 'bengaluru' && (
          <g>
            <circle cx="96" cy="112" r="56" fill="#3B6E52" opacity="0.26" />
            <circle cx="144" cy="128" r="42" fill="#3B6E52" opacity="0.38" />
            <circle cx="388" cy="124" r="50" fill="#3B6E52" opacity="0.26" />
            <rect x="148" y="102" width="184" height="174" rx="4" fill="#F2F4EF" stroke="#1A211C" strokeWidth="2" />
            <rect x="148" y="102" width="184" height="22" fill="#1A211C" />
            <rect x="172" y="146" width="60" height="54" fill="#CBD2C5" opacity="0.7" />
            <rect x="248" y="146" width="60" height="54" fill="#3B6E52" opacity="0.42" />
            <rect x="172" y="218" width="136" height="58" fill="#9A5B3E" opacity="0.88" />
            <line x1="240" y1="218" x2="240" y2="276" stroke="#F2F4EF" strokeWidth="2" />
            <rect x="0" y="276" width="480" height="44" fill="#CBD2C5" opacity="0.52" />
          </g>
        )}

        {scene === 'exterior' && variant === 'mysuru' && (
          <g>
            <path d="M0 246 Q240 218 480 246 L480 320 L0 320 Z" fill="#CBD2C5" opacity="0.55" />
            <rect x="108" y="146" width="264" height="130" fill="#F2F4EF" stroke="#CBD2C5" strokeWidth="2" />
            <path d="M180 146 C180 112 300 112 300 146 Z" fill="#9A5B3E" />
            <circle cx="240" cy="108" r="10" fill="#1A211C" />
            <path d="M142 276 V202 C142 184 176 184 176 202 V276 Z" fill="#1A211C" opacity="0.84" />
            <path d="M220 276 V196 C220 176 260 176 260 196 V276 Z" fill="#9A5B3E" />
            <path d="M304 276 V202 C304 184 338 184 338 202 V276 Z" fill="#1A211C" opacity="0.84" />
            <rect x="0" y="276" width="480" height="44" fill="#3B6E52" opacity="0.32" />
          </g>
        )}

        {scene === 'exterior' && variant === 'mumbai' && (
          <g>
            <circle cx="116" cy="84" r="30" fill="#CBD2C5" opacity="0.85" />
            <path d="M0 250 Q120 240 240 250 T480 244 L480 320 L0 320 Z" fill="#3B6E52" opacity="0.3" />
            <path d="M0 272 Q120 264 240 272 T480 268 L480 320 L0 320 Z" fill="#1A211C" opacity="0.16" />
            <rect x="150" y="94" width="180" height="178" rx="18" fill="#F2F4EF" stroke="#1A211C" strokeWidth="2" />
            <path d="M150 132 H330 M150 180 H330 M150 228 H330" stroke="#CBD2C5" strokeWidth="2" />
            <rect x="176" y="146" width="52" height="24" rx="12" fill="#9A5B3E" opacity="0.85" />
            <rect x="252" y="146" width="52" height="24" rx="12" fill="#3B6E52" opacity="0.65" />
            <rect x="176" y="194" width="128" height="24" rx="12" fill="#1A211C" opacity="0.82" />
          </g>
        )}
      </svg>
    </div>
  );
}
