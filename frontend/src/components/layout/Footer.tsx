import { ExternalLink } from 'lucide-react';
import { BrandMark } from '../common/BrandMark';
import { BRAND } from '../../constants/brand';

export function Footer() {
  return (
    <footer className="border-t border-white/8 bg-void">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-5 py-12 sm:px-6 md:flex-row md:items-end md:justify-between lg:px-8">
        <div className="max-w-md">
          <BrandMark />
          <p className="mt-3 font-display text-sm font-semibold text-lime-neon">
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
            className="pressable inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-surface px-3.5 py-2 text-sm font-medium text-white hover:border-white/30"
          >
            GitHub Repository
            <ExternalLink className="h-3.5 w-3.5 text-ink-muted" />
          </a>
          <p className="text-xs text-ink-dim">{BRAND.hackathonLabel}</p>
        </div>
      </div>
    </footer>
  );
}
