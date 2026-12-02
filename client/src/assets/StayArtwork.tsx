import type { DestinationSlug } from '../types/stay';

interface StayArtworkProps {
  variant: DestinationSlug;
  label: string;
  className?: string;
}

/**
 * Original architectural & landscape SVG compositions tailored for each Indian
 * demonstration region using StayFinder AI's Warm Ivory, Charcoal, Terracotta,
 * Sand, and Sage palette.
 */
export function StayArtwork({
  variant,
  label,
  className = '',
}: StayArtworkProps) {
  return (
    <div
      className={`relative overflow-hidden bg-ivory-muted ${className}`}
      role="img"
      aria-label={label}
    >
      <svg
        viewBox="0 0 480 320"
        className="h-full w-full object-cover"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id={`sky-${variant}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F8F5EF" />
            <stop offset="100%" stopColor="#EAE0D2" />
          </linearGradient>
        </defs>
        <rect width="480" height="320" fill={`url(#sky-${variant})`} />

        {variant === 'jaipur' && (
          <g>
            <circle cx="370" cy="82" r="34" fill="#D8C7B0" opacity="0.7" />
            <path d="M0 245 Q120 220 260 238 T480 230 L480 320 L0 320 Z" fill="#D8C7B0" />
            <rect x="92" y="136" width="296" height="140" rx="4" fill="#A65F45" />
            <rect x="116" y="114" width="248" height="26" rx="2" fill="#8A4932" />
            <path d="M168 276 V194 C168 166 202 152 240 152 C278 152 312 166 312 194 V276 Z" fill="#F8F5EF" />
            <path d="M188 276 V206 C188 186 212 174 240 174 C268 174 292 186 292 206 V276 Z" fill="#292722" opacity="0.88" />
            <path d="M126 226 V178 C126 164 148 164 148 178 V226 Z" fill="#F8F5EF" opacity="0.85" />
            <path d="M332 226 V178 C332 164 354 164 354 178 V226 Z" fill="#F8F5EF" opacity="0.85" />
            <circle cx="137" cy="96" r="14" fill="#A65F45" />
            <circle cx="343" cy="96" r="14" fill="#A65F45" />
            <rect x="52" y="256" width="376" height="24" fill="#292722" opacity="0.14" />
          </g>
        )}

        {variant === 'coorg' && (
          <g>
            <circle cx="115" cy="78" r="28" fill="#F8F5EF" />
            <path d="M0 198 Q120 128 240 176 T480 156 L480 320 L0 320 Z" fill="#657563" opacity="0.48" />
            <path d="M0 226 Q150 172 290 212 T480 194 L480 320 L0 320 Z" fill="#657563" opacity="0.78" />
            <path d="M124 198 L240 132 L356 198 Z" fill="#292722" />
            <rect x="148" y="198" width="184" height="78" fill="#F8F5EF" stroke="#D8C7B0" strokeWidth="2" />
            <rect x="172" y="216" width="44" height="60" fill="#A65F45" opacity="0.88" />
            <rect x="238" y="216" width="68" height="36" fill="#292722" opacity="0.16" />
            <path d="M0 272 Q140 256 260 274 T480 264 L480 320 L0 320 Z" fill="#4A5748" />
          </g>
        )}

        {variant === 'goa' && (
          <g>
            <circle cx="366" cy="86" r="32" fill="#A65F45" opacity="0.28" />
            <path d="M0 236 Q160 224 320 234 T480 226 L480 320 L0 320 Z" fill="#657563" opacity="0.32" />
            <path d="M110 182 L240 124 L370 182 Z" fill="#A65F45" />
            <rect x="128" y="182" width="224" height="92" fill="#FCFBF8" stroke="#D8C7B0" strokeWidth="2" />
            <rect x="152" y="206" width="42" height="68" rx="20" fill="#292722" opacity="0.82" />
            <rect x="218" y="206" width="44" height="44" rx="22" fill="#D8C7B0" />
            <rect x="284" y="206" width="44" height="44" rx="22" fill="#D8C7B0" />
            <path d="M64 252 Q86 198 106 168" stroke="#657563" strokeWidth="5" fill="none" />
            <path d="M106 168 Q82 152 62 164 M106 168 Q128 148 144 164 M106 168 Q106 138 118 128" stroke="#657563" strokeWidth="4" fill="none" />
            <rect x="0" y="274" width="480" height="46" fill="#D8C7B0" opacity="0.6" />
          </g>
        )}

        {variant === 'bengaluru' && (
          <g>
            <circle cx="96" cy="112" r="56" fill="#657563" opacity="0.28" />
            <circle cx="144" cy="128" r="42" fill="#657563" opacity="0.38" />
            <circle cx="388" cy="124" r="50" fill="#657563" opacity="0.26" />
            <rect x="148" y="102" width="184" height="174" rx="4" fill="#FCFBF8" stroke="#292722" strokeWidth="2" />
            <rect x="148" y="102" width="184" height="22" fill="#292722" />
            <rect x="172" y="146" width="60" height="54" fill="#D8C7B0" opacity="0.7" />
            <rect x="248" y="146" width="60" height="54" fill="#657563" opacity="0.42" />
            <rect x="172" y="218" width="136" height="58" fill="#A65F45" opacity="0.88" />
            <line x1="240" y1="218" x2="240" y2="276" stroke="#FCFBF8" strokeWidth="2" />
            <rect x="0" y="276" width="480" height="44" fill="#D8C7B0" opacity="0.52" />
          </g>
        )}

        {variant === 'mysuru' && (
          <g>
            <path d="M0 246 Q240 218 480 246 L480 320 L0 320 Z" fill="#D8C7B0" opacity="0.55" />
            <rect x="108" y="146" width="264" height="130" fill="#FCFBF8" stroke="#D8C7B0" strokeWidth="2" />
            <path d="M180 146 C180 112 300 112 300 146 Z" fill="#A65F45" />
            <circle cx="240" cy="108" r="10" fill="#292722" />
            <path d="M142 276 V202 C142 184 176 184 176 202 V276 Z" fill="#292722" opacity="0.84" />
            <path d="M220 276 V196 C220 176 260 176 260 196 V276 Z" fill="#A65F45" />
            <path d="M304 276 V202 C304 184 338 184 338 202 V276 Z" fill="#292722" opacity="0.84" />
            <rect x="0" y="276" width="480" height="44" fill="#657563" opacity="0.34" />
          </g>
        )}

        {variant === 'mumbai' && (
          <g>
            <circle cx="116" cy="84" r="30" fill="#D8C7B0" opacity="0.85" />
            <path d="M0 250 Q120 240 240 250 T480 244 L480 320 L0 320 Z" fill="#657563" opacity="0.32" />
            <path d="M0 272 Q120 264 240 272 T480 268 L480 320 L0 320 Z" fill="#292722" opacity="0.16" />
            <rect x="150" y="94" width="180" height="178" rx="18" fill="#FCFBF8" stroke="#292722" strokeWidth="2" />
            <path d="M150 132 H330 M150 180 H330 M150 228 H330" stroke="#D8C7B0" strokeWidth="2" />
            <rect x="176" y="146" width="52" height="24" rx="12" fill="#A65F45" opacity="0.85" />
            <rect x="252" y="146" width="52" height="24" rx="12" fill="#657563" opacity="0.65" />
            <rect x="176" y="194" width="128" height="24" rx="12" fill="#292722" opacity="0.82" />
          </g>
        )}
      </svg>
    </div>
  );
}
