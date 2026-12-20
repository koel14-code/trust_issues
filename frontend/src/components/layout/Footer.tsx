import { ExternalLink } from 'lucide-react';
import { BrandMark } from '../common/BrandMark';
import { BRAND } from '../../constants/brand';

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-void">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6 md:flex-row md:items-end md:justify-between lg:px-8">
        <div className="max-w-md">
          <BrandMark />
          <p className="mt-3 font-noir text-lg font-bold tracking-[0.08em] text-red-soft uppercase">
            {BRAND.tagline}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-ink-muted">
            {BRAND.description}
          </p>
        </div>

        <div className="flex flex-col items-start gap-3 md:items-end">
          <a
            href={BRAND.githubUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="pressable inline-flex items-center gap-2 rounded-[4px] border border-white/16 bg-surface px-4 py-2 font-display text-xs font-semibold tracking-[0.08em] text-ink uppercase hover:border-red-alert/60"
          >
            GitHub Repository
            <ExternalLink className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
          </a>
          <p className="text-xs text-ink-dim">{BRAND.hackathonLabel}</p>
        </div>
      </div>
    </footer>
  );
}
