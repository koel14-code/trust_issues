import { cn } from '../../lib/cn';

interface SuspectAvatarProps {
  variant: 0 | 1 | 2 | 3 | 4;
  accent: 'lime' | 'purple' | 'red';
  selected?: boolean;
  className?: string;
}

const strokeMap = {
  lime: '#C8FF00',
  purple: '#9B5CFF',
  red: '#FF4057',
};

/**
 * Distinct geometric suspect silhouettes — custom inline vector art
 * with subtle noir visor/glasses/hood cues so no stock images are needed.
 */
export function SuspectAvatar({
  variant,
  accent,
  selected = false,
  className,
}: SuspectAvatarProps) {
  const accentColor = strokeMap[accent];

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      className={cn('h-12 w-12 shrink-0', className)}
      aria-hidden="true"
    >
      {/* Background plate */}
      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="14"
        fill="#151515"
        stroke={selected ? accentColor : 'rgba(255,255,255,0.14)'}
        strokeWidth={selected ? '2' : '1'}
      />

      {/* Shoulders silhouette */}
      <path
        d="M14 54c1.5-10.5 8.5-16 18-16s16.5 5.5 18 16"
        fill="#0A0A0A"
        stroke={selected ? accentColor : 'rgba(255,255,255,0.22)'}
        strokeWidth="1.5"
      />

      {/* Head silhouette + unique accessory per suspect */}
      {variant === 0 && (
        <>
          <circle cx="32" cy="26" r="10.5" fill="#0A0A0A" stroke="rgba(255,255,255,0.3)" strokeWidth="1.5" />
          <rect x="23.5" y="23" width="17" height="4.5" rx="2" fill={accentColor} fillOpacity="0.9" />
        </>
      )}

      {variant === 1 && (
        <>
          <path
            d="M19 31c0-10.5 5-16 13-16s13 5.5 13 16c0 4-3 7-13 7s-13-3-13-7Z"
            fill="#0A0A0A"
            stroke="rgba(255,255,255,0.3)"
            strokeWidth="1.5"
          />
          <circle cx="28" cy="26.5" r="2.1" fill={accentColor} />
          <circle cx="36" cy="26.5" r="2.1" fill={accentColor} />
        </>
      )}

      {variant === 2 && (
        <>
          <circle cx="32" cy="26.5" r="10" fill="#0A0A0A" stroke="rgba(255,255,255,0.3)" strokeWidth="1.5" />
          <path d="M20 20h24l-2-5H22l-2 5Z" fill="#0A0A0A" stroke={accentColor} strokeWidth="1.5" />
          <path d="M26 26.5h4.5M33.5 26.5H38" stroke={accentColor} strokeWidth="2" strokeLinecap="round" />
        </>
      )}

      {variant === 3 && (
        <>
          <circle cx="32" cy="26.5" r="10" fill="#0A0A0A" stroke="rgba(255,255,255,0.3)" strokeWidth="1.5" />
          <circle cx="27.5" cy="26" r="3.6" stroke={accentColor} strokeWidth="1.6" />
          <circle cx="36.5" cy="26" r="3.6" stroke={accentColor} strokeWidth="1.6" />
          <path d="M31.1 26h1.8" stroke={accentColor} strokeWidth="1.6" />
        </>
      )}

      {variant === 4 && (
        <>
          <path
            d="M22 28c0-6.5 4.4-11.5 10-11.5S42 21.5 42 28c0 5-3.6 9-10 9s-10-4-10-9Z"
            fill="#0A0A0A"
            stroke="rgba(255,255,255,0.3)"
            strokeWidth="1.5"
          />
          <path
            d="M25 25.5L31 27M39 25.5L33 27"
            stroke={accentColor}
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          <path d="M28 32h8" stroke="rgba(255,255,255,0.45)" strokeWidth="1.4" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}
