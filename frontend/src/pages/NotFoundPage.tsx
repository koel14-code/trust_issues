import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { PageShell } from '../components/layout/PageShell';
import { NoirAtmosphere } from '../components/common/NoirAtmosphere';
import { buttonClassName } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { ROUTES } from '../constants/routes';

export function NotFoundPage() {
  return (
    <PageShell>
      {() => (
        <section className="relative flex flex-1 flex-col items-center justify-center overflow-hidden bg-void px-5 py-24 text-center sm:px-6">
          <NoirAtmosphere intensity="stage" />

          <span
            aria-hidden="true"
            className="pointer-events-none select-none font-noir text-[clamp(8rem,32vw,16rem)] font-extrabold leading-none text-red-alert/12"
          >
            404
          </span>

          <div className="relative z-10 -mt-12 sm:-mt-16">
            <Badge tone="red">File Missing</Badge>
            <h1 className="mt-4 font-noir text-4xl font-bold leading-none tracking-[0.02em] text-ink uppercase sm:text-6xl">
              Alibi Not Found.
            </h1>
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-ink-muted">
              That route doesn&apos;t exist — or someone shredded it right before the reveal.
            </p>
            <Link
              to={ROUTES.HOME}
              className={buttonClassName({
                variant: 'primary',
                size: 'lg',
                className: 'mt-7 font-display text-sm tracking-[0.08em] uppercase',
              })}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Return Home
            </Link>
          </div>
        </section>
      )}
    </PageShell>
  );
}
