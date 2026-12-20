import { useId } from 'react';
import { cn } from '../../lib/cn';

interface SuspectEmblemProps {
  className?: string;
}

/**
 * Dominant dark-noir masked-suspect / dossier emblem for TRUST ISSUES.
 * Mask remains stationary while the yellow glass visor lenses pulse seamlessly via CSS.
 */
export function SuspectEmblem({ className }: SuspectEmblemProps) {
  const uid = useId();
  const visorClipId = `${uid}-visor-clip`;
  const lensGradId = `${uid}-lens-grad`;
  const shimmerGradId = `${uid}-shimmer-grad`;
  const bloomFilterId = `${uid}-bloom-filter`;

  return (
    <svg
      viewBox="0 0 360 360"
      fill="none"
      className={cn('select-none', className)}
      aria-hidden="true"
    >
      <defs>
        <clipPath id={visorClipId}>
          <rect x="142" y="148" width="76" height="15" rx="2" />
        </clipPath>
        <linearGradient id={lensGradId} x1="142" y1="148" x2="218" y2="163" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFE600" />
          <stop offset="48%" stopColor="#FFFF7A" />
          <stop offset="100%" stopColor="#FFE000" />
        </linearGradient>
        <linearGradient id={shimmerGradId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="50%" stopColor="#FFFFEE" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <filter id={bloomFilterId} x="-120%" y="-350%" width="340%" height="800%">
          <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blurTight" />
          <feGaussianBlur in="SourceGraphic" stdDeviation="16" result="blurWide" />
          <feMerge>
            <feMergeNode in="blurWide" />
            <feMergeNode in="blurTight" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      {/* Subtle mask silhouette, reticle, and slash dimmed separately from the luminous visor */}
      <g opacity="0.46">
        {/* Outer surveillance reticle */}
        <circle
        cx="180"
        cy="180"
        r="158"
        stroke="rgba(244,243,239,0.08)"
        strokeWidth="1"
        strokeDasharray="6 8"
      />
      <circle cx="180" cy="180" r="126" stroke="rgba(232,35,60,0.28)" strokeWidth="1.2" />

      {/* Dramatic crimson brush slash behind silhouette */}
      <path
        d="M24 244 C94 206, 206 158, 338 106 L344 134 C222 186, 108 232, 34 270 Z"
        fill="#E8233C"
        fillOpacity="0.32"
      />
      <path
        d="M48 274 C136 234, 232 192, 320 144"
        stroke="#FF4D64"
        strokeWidth="2.5"
        strokeOpacity="0.7"
        strokeLinecap="round"
      />

      {/* Hooded suspect shoulders */}
      <path
        d="M66 326 C80 246, 120 214, 180 214 C240 214, 280 246, 294 326"
        fill="#121216"
        stroke="rgba(244,243,239,0.24)"
        strokeWidth="2"
      />
      {/* Jacket collar lapels */}
      <path
        d="M142 218 L180 264 L218 218"
        stroke="#E8233C"
        strokeWidth="2"
        strokeOpacity="0.8"
      />

      {/* Hood outer silhouette */}
      <path
        d="M114 198 C108 122, 134 74, 180 68 C226 74, 252 122, 246 198 C236 218, 212 228, 180 228 C148 228, 124 218, 114 198 Z"
        fill="#050506"
        stroke="rgba(244,243,239,0.3)"
        strokeWidth="2"
      />

        {/* Masked face recess */}
        <path
          d="M132 178 C132 134, 152 110, 180 110 C208 110, 228 134, 228 178 C220 202, 202 212, 180 212 C158 212, 140 202, 132 178 Z"
          fill="#121216"
          stroke="rgba(232,35,60,0.45)"
          strokeWidth="1.5"
        />
      </g>

      {/* Wide golden-yellow bloom halo behind the visor lenses (stationary mask) */}
      <g className="visor-bloom-layer" filter={`url(#${bloomFilterId})`}>
        <rect x="139" y="146" width="82" height="19" rx="4" fill="#FFE600" />
      </g>

      {/* Pulsing vivid neon-yellow glass visor lenses (stationary mask, CSS-only loop) */}
      <g className="visor-lens-glow">
        <rect
          x="142"
          y="148"
          width="76"
          height="15"
          rx="2"
          fill={`url(#${lensGradId})`}
        />
        {/* Clipped diagonal glass reflection shimmer */}
        <g clipPath={`url(#${visorClipId})`}>
          <polygon
            points="146,146 164,146 154,165 136,165"
            fill={`url(#${shimmerGradId})`}
            className="visor-glass-shimmer"
          />
        </g>
        <rect x="166" y="148" width="12" height="15" fill="#050506" fillOpacity="0.28" />
      </g>

      {/* Crosshair ticks */}
      <g opacity="0.46">
        <path
          d="M180 10 V36 M180 324 V350 M10 180 H36 M324 180 H350"
          stroke="rgba(232,35,60,0.55)"
          strokeWidth="2"
        />
        <circle cx="242" cy="112" r="5" fill="#E8233C" />
        <circle cx="116" cy="256" r="3.5" fill="#F4F3EF" fillOpacity="0.45" />
      </g>
    </svg>
  );
}
