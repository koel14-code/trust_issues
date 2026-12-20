import { useId } from 'react';
import { cn } from '../../lib/cn';

interface CrimeBoardBackdropProps {
  className?: string;
}

function PushPin({
  className,
  highlight = false,
  delay = '0s',
}: {
  className?: string;
  highlight?: boolean;
  delay?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute flex h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 items-center justify-center',
        className,
      )}
    >
      {highlight && (
        <span
          className="crime-pin-glint absolute inset-0 rounded-full bg-red-alert/60 blur-[2px]"
          style={{ animationDelay: delay }}
        />
      )}
      <span className="relative h-2.5 w-2.5 rounded-full border border-[#ff8b9c]/70 bg-[#b31227] shadow-[0_3px_6px_rgba(0,0,0,0.9)]" />
    </span>
  );
}

/**
 * Genuine dark-noir detective evidence wall shared by Create Room & Join Room.
 * Uses 4 curated physical-style visual artifacts (surveillance photo, redacted
 * access log, floorplan CCTV schematic, pinned evidence note) connected by
 * sagging crimson catenary strings around the outer perimeter, leaving a calm
 * dark vignette well behind the transparent floating form.
 *
 * Pure CSS/SVG (zero images, zero canvas loops, `pointer-events-none`).
 * Respects `prefers-reduced-motion: reduce`.
 */
export function CrimeBoardBackdrop({ className }: CrimeBoardBackdropProps) {
  const shadowFilterId = useId();
  return (
    <div
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute inset-0 overflow-hidden bg-[#060608] select-none',
        className,
      )}
    >
      {/* Subtle dark cork/acoustic pinboard dot matrix */}
      <div
        className="absolute inset-0 opacity-[0.22]"
        style={{
          backgroundImage:
            'radial-gradient(rgba(244,243,239,0.16) 0.75px, transparent 0.75px)',
          backgroundSize: '26px 26px',
        }}
      />

      {/* Slow drifting directional overhead desk-lamp light pool */}
      <div
        className="crime-lamp-drift absolute -inset-[12%]"
        style={{
          background:
            'radial-gradient(ellipse 48% 42% at 24% 28%, rgba(232,35,60,0.11), transparent 68%), radial-gradient(ellipse 44% 38% at 78% 72%, rgba(120,16,32,0.16), transparent 70%), radial-gradient(ellipse 52% 46% at 72% 24%, rgba(244,243,239,0.045), transparent 64%)',
        }}
      />

      {/* Subtle procedural film grain */}
      <div className="noir-grain absolute inset-0 opacity-[0.04] mix-blend-screen" />

      {/* ===== DESKTOP / TABLET CURVED CRIMSON STRINGS (connecting outer physical clues) ===== */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 hidden h-full w-full md:block"
      >
        <defs>
          <filter id={shadowFilterId} x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="0" dy="4" stdDeviation="3" floodColor="#000000" floodOpacity="0.85" />
          </filter>
        </defs>

        <g filter={`url(#${shadowFilterId})`} fill="none" strokeLinecap="round">
          {/* Surveillance Polaroid (182, 168) -> Redacted Log (172, 608) */}
          <path
            d="M182 168 Q 140 400, 172 608"
            stroke="#c81e37"
            strokeWidth="1.5"
            className="crime-string-pulse"
          />
          {/* Surveillance Polaroid (182, 168) -> Upper cross-board link -> Floorplan (1222, 198) */}
          <path
            d="M182 168 Q 705 268, 1222 198"
            stroke="#a81a30"
            strokeWidth="1.25"
            strokeOpacity="0.65"
            className="crime-string-pulse"
            style={{ animationDelay: '2.2s' }}
          />
          {/* Redacted Log (172, 608) -> Bottom subtle sweep -> Evidence Tag (1188, 636) */}
          <path
            d="M172 608 Q 680 792, 1188 636"
            stroke="#a81a30"
            strokeWidth="1.25"
            strokeOpacity="0.6"
            className="crime-string-pulse"
            style={{ animationDelay: '4s' }}
          />
          {/* Floorplan (1222, 198) -> Evidence Tag (1188, 636) */}
          <path
            d="M1222 198 Q 1265 426, 1188 636"
            stroke="#c81e37"
            strokeWidth="1.5"
            className="crime-string-pulse"
            style={{ animationDelay: '1.1s' }}
          />
          {/* Secondary faint pin tie-back from Floorplan -> Upper-right edge */}
          <path
            d="M1222 198 Q 1340 132, 1460 112"
            stroke="#8f182a"
            strokeWidth="1"
            strokeOpacity="0.45"
          />
          {/* Secondary faint tie-back from Polaroid -> Left edge */}
          <path
            d="M182 168 Q 76 118, -10 144"
            stroke="#8f182a"
            strokeWidth="1"
            strokeOpacity="0.45"
          />
        </g>
      </svg>

      {/* ===== MOBILE SIMPLIFIED CRIMSON STRING CONSTELLATION (360px clean) ===== */}
      <svg
        viewBox="0 0 360 800"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full md:hidden"
      >
        <g fill="none" strokeLinecap="round">
          <path
            d="M42 96 Q 186 154, 318 118"
            stroke="#c81e37"
            strokeWidth="1.2"
            strokeOpacity="0.55"
            className="crime-string-pulse"
          />
          <path
            d="M42 96 Q 18 410, 62 708"
            stroke="#9f1a2f"
            strokeWidth="1.1"
            strokeOpacity="0.45"
          />
          <path
            d="M318 118 Q 344 430, 294 692"
            stroke="#9f1a2f"
            strokeWidth="1.1"
            strokeOpacity="0.45"
          />
          <path
            d="M62 708 Q 184 748, 294 692"
            stroke="#c81e37"
            strokeWidth="1.1"
            strokeOpacity="0.48"
          />
        </g>
      </svg>

      {/* Mobile corner pins only */}
      <PushPin className="left-[11.5%] top-[12%] md:hidden" highlight delay="1.2s" />
      <PushPin className="left-[88.5%] top-[14.7%] md:hidden" />
      <PushPin className="left-[17%] top-[88.5%] md:hidden" />
      <PushPin className="left-[81.5%] top-[86.5%] md:hidden" highlight delay="4.5s" />

      {/* ===== DESKTOP ARTIFACT 1: Surveillance Print (Top Left) ===== */}
      <div
        className="absolute left-[4.5%] top-[11%] hidden w-[212px] -rotate-[3.5deg] border border-white/14 bg-[#141418] p-2.5 pb-6 shadow-[0_22px_50px_rgba(0,0,0,0.85)] md:block lg:left-[6.2%] lg:w-[228px]"
      >
        <PushPin className="left-1/2 top-1" highlight delay="0.6s" />
        {/* Dark monochrome CCTV suspect frame */}
        <div className="relative h-[138px] overflow-hidden border border-white/10 bg-[#08080a]">
          {/* Subtle CCTV scanlines */}
          <div
            className="absolute inset-0 opacity-30"
            style={{
              backgroundImage:
                'repeating-linear-gradient(to bottom, transparent 0px, transparent 3px, rgba(0,0,0,0.65) 4px)',
            }}
          />
          <svg viewBox="0 0 200 130" className="h-full w-full" fill="none">
            {/* Corridor perspective lines */}
            <path d="M0 10 L76 48 V92 L0 128 M200 10 L124 48 V92 L200 128" stroke="rgba(244,243,239,0.1)" strokeWidth="1" />
            <rect x="76" y="48" width="48" height="44" stroke="rgba(244,243,239,0.1)" strokeWidth="1" />
            {/* Dark hooded suspect silhouette */}
            <path d="M74 128 C78 92, 92 78, 106 78 C120 78, 134 92, 138 128" fill="#18181d" stroke="rgba(244,243,239,0.22)" strokeWidth="1" />
            <ellipse cx="106" cy="60" rx="14" ry="18" fill="#121216" stroke="rgba(244,243,239,0.25)" strokeWidth="1" />
            {/* Hand-drawn red marker circle around subject */}
            <ellipse
              cx="106"
              cy="64"
              rx="28"
              ry="31"
              stroke="#e8233c"
              strokeWidth="1.8"
              strokeOpacity="0.82"
              transform="rotate(-8 106 64)"
            />
          </svg>
          <span className="absolute bottom-1.5 left-2 font-mono text-[9px] tracking-[0.1em] text-white/55">
            CAM_04 · 22:11:09
          </span>
        </div>
        <div className="mt-2.5 flex items-center justify-between text-[10px] tracking-[0.12em] text-white/55 uppercase font-display">
          <span>Exhibit A</span>
          <span className="text-red-soft/85">Unidentified</span>
        </div>
      </div>

      {/* ===== DESKTOP ARTIFACT 2: Redacted Access Log Slip (Bottom Left) ===== */}
      <div
        className="absolute bottom-[10%] left-[4%] hidden w-[216px] rotate-[2.8deg] border border-white/12 bg-[#161519] p-4 shadow-[0_20px_48px_rgba(0,0,0,0.85)] lg:left-[5.8%] lg:block lg:w-[232px]"
      >
        <PushPin className="left-1/2 top-0" />
        {/* Translucent masking tape strip */}
        <div className="absolute -top-2.5 right-5 h-4 w-12 rotate-[12deg] border border-white/10 bg-[#f4f3ef]/[0.07]" />

        <div className="flex items-center justify-between border-b border-white/10 pb-2 text-[9px] font-display font-bold tracking-[0.14em] text-white/55 uppercase">
          <span>Access Log</span>
          <span className="tabular-nums text-red-soft/80">22:14</span>
        </div>

        <div className="mt-3 space-y-2.5">
          <div className="flex items-center gap-2">
            <span className="h-2 w-10 bg-white/18" />
            <span className="h-2 flex-1 bg-white/10" />
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-12 bg-white/14" />
            {/* Black redaction bar */}
            <span className="h-2.5 flex-1 bg-[#050506]" />
          </div>
          <div className="border-l-2 border-red-alert/80 bg-red-alert/10 px-2 py-1">
            <p className="font-mono text-[9px] tracking-[0.06em] text-red-bright/90">
              22:11 · ROW_DELETE (INCOG)
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2 flex-1 bg-[#050506]" />
            <span className="h-2 w-8 bg-white/12" />
          </div>
        </div>
      </div>

      {/* ===== DESKTOP ARTIFACT 3: Corridor Floorplan Schematic (Top Right) ===== */}
      <div
        className="absolute right-[4.5%] top-[12.5%] hidden w-[216px] rotate-[2.4deg] border border-white/14 bg-[#101116] p-3 shadow-[0_22px_50px_rgba(0,0,0,0.85)] md:block lg:right-[6%] lg:w-[238px]"
      >
        <PushPin className="left-1/2 top-1" highlight delay="3.4s" />
        <div className="flex items-center justify-between pb-2 text-[9px] font-display font-bold tracking-[0.14em] text-white/50 uppercase">
          <span>Floor B · Wing 2</span>
          <span className="tabular-nums">Case #042</span>
        </div>

        <svg viewBox="0 0 210 120" className="h-[118px] w-full border border-white/10 bg-[#08090d]" fill="none">
          {/* Architectural drafting walls */}
          <rect x="14" y="14" width="182" height="92" stroke="rgba(244,243,239,0.2)" strokeWidth="1.2" />
          <path d="M84 14 V62 M84 84 V106 M14 66 H58 M136 14 V52 H196 M136 74 V106" stroke="rgba(244,243,239,0.18)" strokeWidth="1.2" />
          {/* Faint FOV camera cone */}
          <path d="M188 22 L106 58 L142 98 Z" fill="rgba(232,35,60,0.12)" stroke="rgba(232,35,60,0.35)" strokeWidth="0.9" strokeDasharray="3 3" />
          {/* Incident X mark */}
          <path d="M104 54 L114 64 M114 54 L104 64" stroke="#e8233c" strokeWidth="2" />
          {/* Dotted suspect path */}
          <path d="M24 88 C44 84, 52 50, 108 58" stroke="rgba(244,243,239,0.45)" strokeWidth="1.2" strokeDasharray="3 4" />
          <circle cx="24" cy="88" r="3" fill="#c8ff00" fillOpacity="0.85" />
        </svg>
      </div>

      {/* ===== DESKTOP ARTIFACT 4: Evidence Tag / Keycard Note (Bottom Right) ===== */}
      <div
        className="absolute bottom-[11.5%] right-[5%] hidden w-[198px] -rotate-[3.2deg] border border-white/12 bg-[#161519] p-3.5 shadow-[0_20px_48px_rgba(0,0,0,0.85)] lg:right-[6.8%] lg:block lg:w-[214px]"
      >
        <PushPin className="left-1/2 top-0" highlight delay="5.8s" />
        <div className="flex items-center gap-2 border-b border-white/10 pb-2">
          <span className="h-2 w-2 rounded-full bg-red-alert/80" />
          <span className="font-display text-[9px] font-bold tracking-[0.14em] text-white/55 uppercase">
            Cross-Check Note
          </span>
        </div>
        <p className="mt-2.5 font-serif text-sm italic leading-snug text-white/62">
          &ldquo;Verify who held edit access before 22:11.&rdquo;
        </p>
        <div className="mt-3 flex items-center justify-between text-[9px] tracking-[0.12em] text-white/38 uppercase font-display">
          <span>Ref 07-B</span>
          <span>Gap: 03 min</span>
        </div>
      </div>

      {/* Tiny atmospheric drifting dust motes */}
      <span className="crime-mote absolute left-[22%] top-[34%] h-1 w-1 rounded-full bg-white/40" />
      <span
        className="crime-mote absolute left-[76%] top-[44%] h-1 w-1 rounded-full bg-red-soft/50"
        style={{ animationDelay: '3s' }}
      />
      <span
        className="crime-mote hidden md:block absolute left-[31%] top-[78%] h-1 w-1 rounded-full bg-white/35"
        style={{ animationDelay: '6.5s' }}
      />
      <span
        className="crime-mote hidden md:block absolute left-[68%] top-[18%] h-0.5 w-0.5 rounded-full bg-white/45"
        style={{ animationDelay: '9s' }}
      />

      {/* Restrained central vignette well — keeps outer clues sharp while guaranteeing crisp form readability */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 46% 52% at 50% 50%, rgba(5,5,6,0.82) 0%, rgba(5,5,6,0.44) 62%, rgba(5,5,6,0.22) 100%)',
        }}
      />

      {/* Outer edge theatrical vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 98% 92% at 50% 50%, transparent 56%, rgba(3,3,4,0.72) 100%)',
        }}
      />
    </div>
  );
}
