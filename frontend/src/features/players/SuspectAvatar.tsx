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
  red: '#E8233C',
};

/**
 * Sharp noir geometric suspect portraits — custom inline vector art
 * matching the dark obsidian + crimson/signal-lime/intel aesthetic.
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
      {/* Sharp dossier portrait plate */}
      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="4"
        fill="#0D0D10"
        stroke={selected ? accentColor : 'rgba(244,243,239,0.16)'}
        strokeWidth={selected ? '2' : '1'}
      />

      {/* Subtle corner tick */}
      <path d="M2 12V2h10" stroke={selected ? accentColor : 'rgba(244,243,239,0.3)'} strokeWidth="1.5" />

      {/* Shoulders silhouette */}
      <path
        d="M14 56c1.5-11 8.5-17 18-17s16.5 6 18 17"
        fill="#050506"
        stroke={selected ? accentColor : 'rgba(244,243,239,0.24)'}
        strokeWidth="1.5"
      />

      {/* Head silhouette + unique accessory per suspect */}
      {variant === 0 && (
        <>
          <circle cx="32" cy="26" r="10.5" fill="#050506" stroke="rgba(244,243,239,0.32)" strokeWidth="1.5" />
          <rect x="23.5" y="23" width="17" height="4.5" rx="1" fill={accentColor} fillOpacity="0.95" />
        </>
      )}

      {variant === 1 && (
        <>
          <path
            d="M19 31c0-10.5 5-16 13-16s13 5.5 13 16c0 4-3 7-13 7s-13-3-13-7Z"
            fill="#050506"
            stroke="rgba(244,243,239,0.32)"
            strokeWidth="1.5"
          />
          <circle cx="28" cy="26.5" r="2.1" fill={accentColor} />
          <circle cx="36" cy="26.5" r="2.1" fill={accentColor} />
        </>
      )}

      {variant === 2 && (
        <>
          <circle cx="32" cy="26.5" r="10" fill="#050506" stroke="rgba(244,243,239,0.32)" strokeWidth="1.5" />
          <path d="M20 20h24l-2-5H22l-2 5Z" fill="#050506" stroke={accentColor} strokeWidth="1.5" />
          <path d="M26 26.5h4.5M33.5 26.5H38" stroke={accentColor} strokeWidth="2" strokeLinecap="square" />
        </>
      )}

      {variant === 3 && (
        <>
          <circle cx="32" cy="26.5" r="10" fill="#050506" stroke="rgba(244,243,239,0.32)" strokeWidth="1.5" />
          <circle cx="27.5" cy="26" r="3.6" stroke={accentColor} strokeWidth="1.6" />
          <circle cx="36.5" cy="26" r="3.6" stroke={accentColor} strokeWidth="1.6" />
          <path d="M31.1 26h1.8" stroke={accentColor} strokeWidth="1.6" />
        </>
      )}

      {variant === 4 && (
        <>
          <path
            d="M22 28c0-6.5 4.4-11.5 10-11.5S42 21.5 42 28c0 5-3.6 9-10 9s-10-4-10-9Z"
            fill="#050506"
            stroke="rgba(244,243,239,0.32)"
            strokeWidth="1.5"
          />
          <path
            d="M25 25.5L31 27M39 25.5L33 27"
            stroke={accentColor}
            strokeWidth="2.1"
            strokeLinecap="square"
          />
          <path d="M28 32h8" stroke="rgba(244,243,239,0.45)" strokeWidth="1.4" strokeLinecap="square" />
        </>
      )}
    </svg>
  );
}
