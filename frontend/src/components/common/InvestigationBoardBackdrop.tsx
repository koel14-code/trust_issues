import { useEffect, useId, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';
import { cn } from '../../lib/cn';

export type InvestigationBoardMode = 'create' | 'join';

interface InvestigationBoardBackdropProps {
  mode: InvestigationBoardMode;
  className?: string;
  /** Subtle focus/typing feedback that softly tightens the active reticle & glow. */
  activeInput?: boolean;
  /** Heightens the crimson sweep briefly during dossier creation or room join lock-in. */
  transitioning?: boolean;
}

interface BoardMarkerProps {
  label: string;
  className?: string;
  delay: string;
  mode: InvestigationBoardMode;
}

function BoardMarker({ label, className, delay, mode }: BoardMarkerProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute flex -translate-x-1/2 -translate-y-1/2 items-center gap-1.5',
        className,
      )}
    >
      <span className="relative flex h-4 w-4 items-center justify-center">
        {/* Expanding subtle radar/marker ring */}
        <span
          className={cn(
            'absolute inset-0 rounded-full border border-[#FF4057]/55',
            mode === 'create' ? 'ib-marker-ignite' : 'ib-marker-lock',
          )}
          style={{ animationDelay: delay }}
        />
        {/* Pin core */}
        <span className="relative h-2 w-2 rounded-full border border-[#ff9aa6]/80 bg-[#FF4057] shadow-[0_0_10px_rgba(255,64,87,0.65)]" />
      </span>
      <span className="hidden font-mono text-[9px] tracking-[0.16em] text-[#f4f3ef]/42 uppercase md:inline">
        {label}
      </span>
    </span>
  );
}

/**
 * Shared animated forensic investigation-board environment for Create Room and Join Room.
 *
 * - Pure CSS/SVG layered composition (zero stock imagery, zero canvas loops, GPU-only transforms).
 * - Cursor-reactive spotlight and multi-layer parallax updated via CSS custom properties inside rAF
 *   (zero React re-renders on pointer movement; fine-pointer desktop only).
 * - Distinct mount choreography for `create` (draw-out from center + sequential marker ignition)
 *   vs `join` (perimeter convergence + active forensic sweep).
 * - Honors `prefers-reduced-motion` and stays clean down to 360px mobile viewports.
 */
export function InvestigationBoardBackdrop({
  mode,
  className,
  activeInput = false,
  transitioning = false,
}: InvestigationBoardBackdropProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();
  const shadowFilterId = useId();
  const glowFilterId = useId();

  // Cursor-reactive spotlight & subtle parallax without triggering React re-renders.
  useEffect(() => {
    const el = rootRef.current;
    if (!el || shouldReduceMotion) return;

    const finePointer = window.matchMedia?.('(pointer: fine)');
    if (finePointer && !finePointer.matches) return;

    let rafId = 0;
    let targetX = 0.5;
    let targetY = 0.46;
    let currentX = 0.5;
    let currentY = 0.46;

    const applyVars = () => {
      rafId = 0;
      currentX += (targetX - currentX) * 0.14;
      currentY += (targetY - currentY) * 0.14;

      const offsetX = (currentX - 0.5) * 2; // -1 .. 1
      const offsetY = (currentY - 0.5) * 2; // -1 .. 1

      el.style.setProperty('--ib-spot-x', `${(currentX * 100).toFixed(2)}%`);
      el.style.setProperty('--ib-spot-y', `${(currentY * 100).toFixed(2)}%`);
      el.style.setProperty('--ib-px', `${offsetX.toFixed(4)}`);
      el.style.setProperty('--ib-py', `${offsetY.toFixed(4)}`);

      if (Math.abs(targetX - currentX) > 0.002 || Math.abs(targetY - currentY) > 0.002) {
        rafId = window.requestAnimationFrame(applyVars);
      }
    };

    const handlePointerMove = (event: PointerEvent) => {
      targetX = Math.max(0, Math.min(1, event.clientX / Math.max(1, window.innerWidth)));
      targetY = Math.max(0, Math.min(1, event.clientY / Math.max(1, window.innerHeight)));
      if (!rafId) {
        rafId = window.requestAnimationFrame(applyVars);
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [shouldReduceMotion]);

  const isCreate = mode === 'create';

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      data-board-mode={mode}
      data-board-active={activeInput ? 'true' : 'false'}
      data-board-transitioning={transitioning ? 'true' : 'false'}
      style={
        {
          '--ib-spot-x': '50%',
          '--ib-spot-y': '46%',
          '--ib-px': '0',
          '--ib-py': '0',
        } as React.CSSProperties
      }
      className={cn(
        'pointer-events-none absolute inset-0 overflow-hidden bg-[#080808] select-none',
        className,
      )}
    >
      {/* 1. Deep forensic board matrix (charcoal dot grid + subtle coordinate crosshairs) */}
      <div
        className="absolute inset-0 opacity-[0.22]"
        style={{
          backgroundImage:
            'radial-gradient(rgba(244,243,239,0.16) 0.75px, transparent 0.75px)',
          backgroundSize: '28px 28px',
        }}
      />

      {/* Ambient architectural framing lines (barely visible forensic grid) */}
      <div
        className="absolute inset-0 opacity-[0.42]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(244,243,239,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(244,243,239,0.03) 1px, transparent 1px)',
          backgroundSize: '112px 112px',
          transform: 'translate3d(calc(var(--ib-px) * -4px), calc(var(--ib-py) * -4px), 0)',
        }}
      />

      {/* 2. Slow drifting overhead charcoal/crimson atmospheric pools */}
      <div
        className={cn(
          'crime-lamp-drift absolute -inset-[12%] transition-opacity duration-500',
          transitioning ? 'opacity-100' : activeInput ? 'opacity-90' : 'opacity-75',
        )}
        style={{
          background: isCreate
            ? 'radial-gradient(ellipse 46% 40% at 22% 24%, rgba(255,64,87,0.12), transparent 68%), radial-gradient(ellipse 42% 38% at 78% 74%, rgba(120,16,32,0.18), transparent 70%), radial-gradient(ellipse 50% 42% at 72% 24%, rgba(244,243,239,0.045), transparent 64%)'
            : 'radial-gradient(ellipse 44% 38% at 76% 24%, rgba(255,64,87,0.12), transparent 68%), radial-gradient(ellipse 48% 40% at 24% 72%, rgba(120,16,32,0.18), transparent 70%), radial-gradient(ellipse 52% 40% at 50% 50%, rgba(255,64,87,0.055), transparent 60%)',
        }}
      />

      {/* 3. Cursor-reactive inspection spotlight (smooth radial light, fine-pointer only) */}
      <div
        className={cn(
          'absolute inset-0 transition-opacity duration-300',
          activeInput ? 'opacity-95' : 'opacity-75',
        )}
        style={{
          background:
            'radial-gradient(460px circle at var(--ib-spot-x) var(--ib-spot-y), rgba(255,64,87,0.095), rgba(244,243,239,0.025) 36%, transparent 72%)',
        }}
      />

      {/* 4. Faint back-plane document silhouettes (depth parallax layer) */}
      <div
        className="absolute inset-0 hidden md:block"
        style={{
          transform: 'translate3d(calc(var(--ib-px) * -8px), calc(var(--ib-py) * -6px), 0)',
          willChange: 'transform',
        }}
      >
        {/* Ghost folder silhouette top-center-left */}
        <div className="ib-fragment-float absolute left-[24%] top-[7%] h-[112px] w-[156px] -rotate-[6deg] border border-white/[0.06] bg-[#141418]/40 p-3 opacity-70">
          <div className="h-1.5 w-10 bg-[#FF4057]/25" />
          <div className="mt-3 space-y-2">
            <div className="h-1.5 w-full bg-white/[0.06]" />
            <div className="h-1.5 w-4/5 bg-white/[0.05]" />
            <div className="h-1.5 w-2/3 bg-white/[0.04]" />
          </div>
          <span className="mt-4 block font-mono text-[8px] tracking-[0.16em] text-white/22 uppercase">
            ARCH_011
          </span>
        </div>

        {/* Ghost evidence sheet bottom-center-right */}
        <div
          className="ib-fragment-float absolute bottom-[6%] right-[24%] h-[96px] w-[168px] rotate-[5deg] border border-white/[0.05] bg-[#121216]/40 p-3 opacity-60"
          style={{ animationDelay: '3.8s' }}
        >
          <div className="flex items-center justify-between">
            <span className="h-1.5 w-14 bg-white/[0.08]" />
            <span className="h-1.5 w-6 bg-[#FF4057]/25" />
          </div>
          <div className="mt-3 space-y-2">
            <div className="h-2 w-full bg-black/50" />
            <div className="h-1.5 w-3/4 bg-white/[0.05]" />
          </div>
        </div>
      </div>

      {/* 5. Crimson connection strings layer (slight parallax, draw-on choreography per mode) */}
      <div
        className="absolute inset-0"
        style={{
          transform: 'translate3d(calc(var(--ib-px) * -10px), calc(var(--ib-py) * -8px), 0)',
          willChange: 'transform',
        }}
      >
        {/* Desktop / tablet network */}
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 hidden h-full w-full md:block"
        >
          <defs>
            <filter id={shadowFilterId} x="-12%" y="-12%" width="124%" height="124%">
              <feDropShadow dx="0" dy="4" stdDeviation="3.5" floodColor="#000000" floodOpacity="0.88" />
            </filter>
            <filter id={glowFilterId} x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="2.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <g filter={`url(#${shadowFilterId})`} fill="none" strokeLinecap="round">
            {/* Primary perimeter links */}
            <path
              d={
                isCreate
                  ? 'M720 430 Q 430 270, 198 182'
                  : 'M198 182 Q 430 270, 720 430'
              }
              pathLength={1}
              stroke="#FF4057"
              strokeWidth="1.2"
              strokeOpacity="0.52"
              className="ib-string-draw"
              style={{ animationDelay: isCreate ? '80ms' : '40ms' }}
            />
            <path
              d={
                isCreate
                  ? 'M720 430 Q 1000 285, 1236 206'
                  : 'M1236 206 Q 1000 285, 720 430'
              }
              pathLength={1}
              stroke="#FF4057"
              strokeWidth="1.1"
              strokeOpacity="0.44"
              className="ib-string-draw"
              style={{ animationDelay: isCreate ? '190ms' : '90ms' }}
            />
            <path
              d={
                isCreate
                  ? 'M720 430 Q 430 575, 190 658'
                  : 'M190 658 Q 430 575, 720 430'
              }
              pathLength={1}
              stroke="#b81f35"
              strokeWidth="1.1"
              strokeOpacity="0.42"
              className="ib-string-draw"
              style={{ animationDelay: isCreate ? '300ms' : '140ms' }}
            />
            <path
              d={
                isCreate
                  ? 'M720 430 Q 985 568, 1218 666'
                  : 'M1218 666 Q 985 568, 720 430'
              }
              pathLength={1}
              stroke="#b81f35"
              strokeWidth="1.1"
              strokeOpacity="0.42"
              className="ib-string-draw"
              style={{ animationDelay: isCreate ? '410ms' : '190ms' }}
            />

            {/* Outer board structural crimson catenaries */}
            <path
              d="M198 182 Q 146 420, 190 658"
              pathLength={1}
              stroke="#FF4057"
              strokeWidth="1.45"
              strokeOpacity="0.62"
              className="ib-string-draw"
              style={{ animationDelay: isCreate ? '240ms' : '120ms' }}
            />
            <path
              d="M1236 206 Q 1278 440, 1218 666"
              pathLength={1}
              stroke="#FF4057"
              strokeWidth="1.45"
              strokeOpacity="0.62"
              className="ib-string-draw"
              style={{ animationDelay: isCreate ? '360ms' : '170ms' }}
            />
            <path
              d="M198 182 Q 718 244, 1236 206"
              pathLength={1}
              stroke="#c8233c"
              strokeWidth="1.2"
              strokeOpacity="0.45"
              className="ib-string-draw"
              style={{ animationDelay: isCreate ? '480ms' : '220ms' }}
            />
            <path
              d="M190 658 Q 704 804, 1218 666"
              pathLength={1}
              stroke="#c8233c"
              strokeWidth="1.2"
              strokeOpacity="0.45"
              className="ib-string-draw"
              style={{ animationDelay: isCreate ? '580ms' : '260ms' }}
            />

            {/* Edge anchor tie-backs */}
            <path
              d="M198 182 Q 86 122, -14 148"
              pathLength={1}
              stroke="#8f182a"
              strokeWidth="1"
              strokeOpacity="0.38"
              className="ib-string-draw"
              style={{ animationDelay: '520ms' }}
            />
            <path
              d="M1236 206 Q 1348 136, 1458 118"
              pathLength={1}
              stroke="#8f182a"
              strokeWidth="1"
              strokeOpacity="0.38"
              className="ib-string-draw"
              style={{ animationDelay: '560ms' }}
            />
          </g>

          {/* Subtle glowing target reticle centered behind the active form */}
          <g
            filter={`url(#${glowFilterId})`}
            className="transition-opacity duration-300"
            style={{ opacity: transitioning ? 0.65 : activeInput ? 0.34 : 0.16 }}
          >
            <circle
              cx="720"
              cy="430"
              r={isCreate ? '196' : '212'}
              stroke="#FF4057"
              strokeWidth="0.9"
              strokeDasharray={isCreate ? '6 10' : '2 8'}
              fill="none"
            />
            <path
              d="M720 202 V222 M720 638 V658 M482 430 H502 M938 430 H958"
              stroke="#FF4057"
              strokeWidth="1"
              strokeOpacity="0.65"
            />
          </g>
        </svg>

        {/* Mobile simplified crimson constellation (360px crisp & balanced) */}
        <svg
          viewBox="0 0 360 800"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 h-full w-full md:hidden"
        >
          <g fill="none" strokeLinecap="round">
            <path
              d={isCreate ? 'M180 390 Q 98 240, 44 104' : 'M44 104 Q 180 156, 316 118'}
              pathLength={1}
              stroke="#FF4057"
              strokeWidth="1.2"
              strokeOpacity="0.5"
              className="ib-string-draw"
              style={{ animationDelay: '60ms' }}
            />
            <path
              d={isCreate ? 'M180 390 Q 258 248, 316 118' : 'M44 104 Q 18 410, 56 704'}
              pathLength={1}
              stroke="#FF4057"
              strokeWidth="1.15"
              strokeOpacity="0.44"
              className="ib-string-draw"
              style={{ animationDelay: '180ms' }}
            />
            <path
              d={isCreate ? 'M44 104 Q 20 410, 56 704' : 'M316 118 Q 344 424, 300 694'}
              pathLength={1}
              stroke="#b81f35"
              strokeWidth="1.1"
              strokeOpacity="0.42"
              className="ib-string-draw"
              style={{ animationDelay: '280ms' }}
            />
            <path
              d={isCreate ? 'M56 704 Q 182 746, 300 694' : 'M56 704 Q 182 746, 300 694'}
              pathLength={1}
              stroke="#FF4057"
              strokeWidth="1.1"
              strokeOpacity="0.46"
              className="ib-string-draw"
              style={{ animationDelay: '360ms' }}
            />
          </g>
        </svg>
      </div>

      {/* 6. Mid-depth physical forensic evidence fragments (desktop/tablet perimeter) */}
      <div
        className="absolute inset-0"
        style={{
          transform: 'translate3d(calc(var(--ib-px) * 10px), calc(var(--ib-py) * 7px), 0)',
          willChange: 'transform',
        }}
      >
        {/* Artifact 1: Surveillance suspect polaroid (Top Left) */}
        <div
          className={cn(
            'ib-fragment-enter absolute left-[4.2%] top-[10.5%] hidden w-[206px] -rotate-[3.5deg] border border-white/14 bg-[#121216]/92 p-2.5 pb-5 shadow-[0_24px_56px_rgba(0,0,0,0.88)] md:block lg:left-[6%] lg:w-[224px]',
          )}
          style={{ animationDelay: isCreate ? '260ms' : '90ms' }}
        >
          <div className="relative h-[130px] overflow-hidden border border-white/10 bg-[#08080a]">
            <div
              className="absolute inset-0 opacity-30"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(to bottom, transparent 0px, transparent 3px, rgba(0,0,0,0.68) 4px)',
              }}
            />
            <svg viewBox="0 0 200 130" className="h-full w-full" fill="none">
              <path
                d="M0 10 L76 48 V92 L0 128 M200 10 L124 48 V92 L200 128"
                stroke="rgba(244,243,239,0.1)"
                strokeWidth="1"
              />
              <rect x="76" y="48" width="48" height="44" stroke="rgba(244,243,239,0.1)" strokeWidth="1" />
              <path
                d="M74 128 C78 92, 92 78, 106 78 C120 78, 134 92, 138 128"
                fill="#18181d"
                stroke="rgba(244,243,239,0.22)"
                strokeWidth="1"
              />
              <ellipse
                cx="106"
                cy="60"
                rx="14"
                ry="18"
                fill="#121216"
                stroke="rgba(244,243,239,0.24)"
                strokeWidth="1"
              />
              <ellipse
                cx="106"
                cy="64"
                rx="28"
                ry="31"
                stroke="#FF4057"
                strokeWidth="1.7"
                strokeOpacity="0.86"
                transform="rotate(-8 106 64)"
              />
            </svg>
            <span className="absolute bottom-1.5 left-2 font-mono text-[9px] tracking-[0.1em] text-white/58">
              CAM_04 · 22:11:09
            </span>
          </div>
          <div className="mt-2.5 flex items-center justify-between font-display text-[10px] tracking-[0.14em] text-white/58 uppercase">
            <span>Exhibit A</span>
            <span className="text-[#FF4057]">Unidentified</span>
          </div>
        </div>

        {/* Artifact 2: Redacted access log (Bottom Left) */}
        <div
          className="ib-fragment-enter absolute bottom-[9.5%] left-[3.8%] hidden w-[212px] rotate-[2.6deg] border border-white/12 bg-[#141418]/92 p-4 shadow-[0_22px_52px_rgba(0,0,0,0.88)] lg:left-[5.5%] lg:block lg:w-[228px]"
          style={{ animationDelay: isCreate ? '420ms' : '180ms' }}
        >
          <div className="absolute -top-2.5 right-5 h-4 w-12 rotate-[12deg] border border-white/10 bg-[#f4f3ef]/[0.06]" />
          <div className="flex items-center justify-between border-b border-white/10 pb-2 font-display text-[9px] font-bold tracking-[0.14em] text-white/55 uppercase">
            <span>Access Log</span>
            <span className="tabular-nums text-[#FF4057]">22:14</span>
          </div>
          <div className="mt-3 space-y-2.5">
            <div className="flex items-center gap-2">
              <span className="h-2 w-10 bg-white/18" />
              <span className="h-2 flex-1 bg-white/10" />
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2 w-12 bg-white/14" />
              <span className="h-2.5 flex-1 bg-[#050506]" />
            </div>
            <div className="border-l-2 border-[#FF4057] bg-[#FF4057]/10 px-2 py-1">
              <p className="font-mono text-[9px] tracking-[0.06em] text-[#ff8a98]">
                22:11 · ROW_DELETE (INCOG)
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2 flex-1 bg-[#050506]" />
              <span className="h-2 w-8 bg-white/12" />
            </div>
          </div>
        </div>

        {/* Artifact 3: Floorplan CCTV schematic (Top Right) */}
        <div
          className="ib-fragment-enter absolute right-[4.2%] top-[12%] hidden w-[212px] rotate-[2.2deg] border border-white/14 bg-[#101116]/92 p-3 shadow-[0_24px_56px_rgba(0,0,0,0.88)] md:block lg:right-[5.8%] lg:w-[234px]"
          style={{ animationDelay: isCreate ? '340ms' : '130ms' }}
        >
          <div className="flex items-center justify-between pb-2 font-display text-[9px] font-bold tracking-[0.14em] text-white/52 uppercase">
            <span>Floor B · Wing 2</span>
            <span className="tabular-nums">Case #042</span>
          </div>
          <svg
            viewBox="0 0 210 120"
            className="h-[112px] w-full border border-white/10 bg-[#08080a]"
            fill="none"
          >
            <rect x="14" y="14" width="182" height="92" stroke="rgba(244,243,239,0.2)" strokeWidth="1.2" />
            <path
              d="M84 14 V62 M84 84 V106 M14 66 H58 M136 14 V52 H196 M136 74 V106"
              stroke="rgba(244,243,239,0.18)"
              strokeWidth="1.2"
            />
            <path
              d="M188 22 L106 58 L142 98 Z"
              fill="rgba(255,64,87,0.12)"
              stroke="rgba(255,64,87,0.38)"
              strokeWidth="0.9"
              strokeDasharray="3 3"
            />
            <path d="M104 54 L114 64 M114 54 L104 64" stroke="#FF4057" strokeWidth="2" />
            <path
              d="M24 88 C44 84, 52 50, 108 58"
              stroke="rgba(244,243,239,0.45)"
              strokeWidth="1.2"
              strokeDasharray="3 4"
            />
            <circle cx="24" cy="88" r="3" fill="#f4f3ef" fillOpacity="0.85" />
          </svg>
        </div>

        {/* Artifact 4: Evidence tag note (Bottom Right) */}
        <div
          className="ib-fragment-enter absolute bottom-[10.5%] right-[4.6%] hidden w-[198px] -rotate-[3deg] border border-white/12 bg-[#141418]/92 p-3.5 shadow-[0_22px_52px_rgba(0,0,0,0.88)] lg:right-[6.4%] lg:block lg:w-[214px]"
          style={{ animationDelay: isCreate ? '500ms' : '220ms' }}
        >
          <div className="flex items-center gap-2 border-b border-white/10 pb-2">
            <span className="h-2 w-2 rounded-full bg-[#FF4057]" />
            <span className="font-display text-[9px] font-bold tracking-[0.14em] text-white/55 uppercase">
              Cross-Check Note
            </span>
          </div>
          <p className="mt-2.5 font-sans text-[12px] italic leading-snug text-[#f4f3ef]/62">
            &ldquo;Verify who held edit access before 22:11.&rdquo;
          </p>
          <div className="mt-3 flex items-center justify-between font-display text-[9px] tracking-[0.12em] text-white/40 uppercase">
            <span>Ref 07-B</span>
            <span>Gap: 03 min</span>
          </div>
        </div>
      </div>

      {/* 7. Front-plane pulsing crimson investigation markers */}
      <div
        className="absolute inset-0"
        style={{
          transform: 'translate3d(calc(var(--ib-px) * 14px), calc(var(--ib-py) * 10px), 0)',
          willChange: 'transform',
        }}
      >
        {/* Desktop markers */}
        <BoardMarker
          label="M-01"
          mode={mode}
          delay={isCreate ? '0.18s' : '0.08s'}
          className="left-[13.7%] top-[20.2%] hidden md:flex"
        />
        <BoardMarker
          label="M-02"
          mode={mode}
          delay={isCreate ? '0.52s' : '0.18s'}
          className="left-[85.8%] top-[22.9%] hidden md:flex"
        />
        <BoardMarker
          label="M-03"
          mode={mode}
          delay={isCreate ? '0.86s' : '0.28s'}
          className="left-[13.2%] top-[73.1%] hidden lg:flex"
        />
        <BoardMarker
          label="M-04"
          mode={mode}
          delay={isCreate ? '1.18s' : '0.38s'}
          className="left-[84.5%] top-[74.0%] hidden lg:flex"
        />

        {/* Mobile corner markers (minimal, never crowds form) */}
        <BoardMarker
          label="01"
          mode={mode}
          delay="0.12s"
          className="left-[12%] top-[13%] md:hidden"
        />
        <BoardMarker
          label="02"
          mode={mode}
          delay="0.32s"
          className="left-[88%] top-[14.8%] md:hidden"
        />
        <BoardMarker
          label="03"
          mode={mode}
          delay="0.52s"
          className="left-[15.5%] top-[88%] md:hidden"
        />
        <BoardMarker
          label="04"
          mode={mode}
          delay="0.72s"
          className="left-[83%] top-[86.8%] md:hidden"
        />
      </div>

      {/* 8. Animated forensic scanning beam */}
      {isCreate ? (
        <div
          className="ib-beam-sweep-v absolute inset-x-0 top-0 h-[120px]"
          style={{
            background:
              'linear-gradient(to bottom, transparent 0%, rgba(255,64,87,0.06) 72%, rgba(255,64,87,0.22) 96%, transparent 100%)',
          }}
        />
      ) : (
        <div
          className="ib-beam-sweep-h absolute inset-y-0 left-0 w-[180px]"
          style={{
            background:
              'linear-gradient(to right, transparent 0%, rgba(255,64,87,0.05) 68%, rgba(255,64,87,0.2) 94%, transparent 100%)',
          }}
        />
      )}

      {/* 9. Ultra-rare restrained horizontal signal interference band */}
      <div
        className="ib-interference absolute inset-x-0 top-[34%] h-[2px] bg-[#FF4057]/55"
        style={{
          boxShadow: '0 0 18px rgba(255,64,87,0.35)',
        }}
      />

      {/* 10. Very subtle procedural film grain */}
      <div className="noir-grain absolute inset-0 opacity-[0.042] mix-blend-screen" />

      {/* 11. Restrained center reading well — crisp contrast behind floating transparent form */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 46% 52% at 50% 50%, rgba(8,8,8,0.86) 0%, rgba(8,8,8,0.48) 62%, rgba(8,8,8,0.2) 100%)',
        }}
      />

      {/* Outer theatrical vignette */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 98% 92% at 50% 50%, transparent 56%, rgba(4,4,5,0.78) 100%)',
        }}
      />
    </div>
  );
}
