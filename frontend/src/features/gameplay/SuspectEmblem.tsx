import { cn } from '../../lib/cn';

interface SuspectEmblemProps {
  className?: string;
}

/**
 * Dominant geometric dark-noir masked-suspect / dossier emblem for TRUST ISSUES.
 * Uses only the approved brand palette (#080808, #151515, #C8FF00, #9B5CFF, #FF4057, #FFFFFF).
 */
export function SuspectEmblem({ className }: SuspectEmblemProps) {
  return (
    <svg
      viewBox="0 0 360 360"
      fill="none"
      className={cn('select-none', className)}
      aria-hidden="true"
    >
      {/* Subtle outer reticle ring */}
      <circle
        cx="180"
        cy="180"
        r="158"
        stroke="rgba(255,255,255,0.08)"
        strokeWidth="1"
        strokeDasharray="6 8"
      />
      <circle cx="180" cy="180" r="126" stroke="rgba(155,92,255,0.18)" strokeWidth="1.2" />

      {/* Crimson ink slash behind silhouette */}
      <path
        d="M28 242 C96 206, 206 160, 336 108 L342 132 C220 184, 108 228, 36 266 Z"
        fill="#FF4057"
        fillOpacity="0.22"
      />
      <path
        d="M52 270 C138 232, 232 190, 316 146"
        stroke="#FF4057"
        strokeWidth="2.5"
        strokeOpacity="0.55"
        strokeLinecap="round"
      />

      {/* Hooded suspect shoulders */}
      <path
        d="M68 326 C82 246, 122 214, 180 214 C238 214, 278 246, 292 326"
        fill="#151515"
        stroke="rgba(255,255,255,0.22)"
        strokeWidth="2"
      />
      {/* Jacket collar lapels */}
      <path
        d="M142 218 L180 264 L218 218"
        stroke="#C8FF00"
        strokeWidth="2"
        strokeOpacity="0.7"
      />

      {/* Hood outer silhouette */}
      <path
        d="M114 198 C108 122, 134 74, 180 68 C226 74, 252 122, 246 198 C236 218, 212 228, 180 228 C148 228, 124 218, 114 198 Z"
        fill="#080808"
        stroke="rgba(255,255,255,0.28)"
        strokeWidth="2"
      />

      {/* Masked face recess */}
      <path
        d="M132 178 C132 134, 152 110, 180 110 C208 110, 228 134, 228 178 C220 202, 202 212, 180 212 C158 212, 140 202, 132 178 Z"
        fill="#151515"
        stroke="#9B5CFF"
        strokeOpacity="0.45"
        strokeWidth="1.5"
      />

      {/* Iconic neon-lime visor slit */}
      <rect x="142" y="148" width="76" height="16" rx="3" fill="#C8FF00" fillOpacity="0.92" />
      <rect x="166" y="148" width="12" height="16" fill="#080808" fillOpacity="0.32" />

      {/* Crosshair target ticks */}
      <path d="M180 10 V36 M180 324 V350 M10 180 H36 M324 180 H350" stroke="rgba(200,255,0,0.4)" strokeWidth="2" />
      <circle cx="242" cy="112" r="5" fill="#FF4057" />
      <circle cx="116" cy="256" r="3.5" fill="#9B5CFF" fillOpacity="0.7" />
    </svg>
  );
}
