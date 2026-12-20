import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { PageShell } from '../components/layout/PageShell';
import { buttonClassName } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { ROUTES } from '../constants/routes';

export function NotFoundPage() {
  return (
    <PageShell>
      {() => (
        <section className="mx-auto flex max-w-lg flex-col items-center px-5 py-24 text-center sm:px-6">
          <Badge tone="red">404</Badge>
          <h1 className="mt-4 font-display text-4xl font-bold tracking-tight text-white">
            Alibi not found.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-muted">
            That route doesn&apos;t exist — or someone deleted it right before the demo.
          </p>
          <Link
            to={ROUTES.HOME}
            className={buttonClassName({ variant: 'primary', size: 'md', className: 'mt-7' })}
          >
            <ArrowLeft className="h-4 w-4" />
            Return Home
          </Link>
        </section>
      )}
    </PageShell>
  );
}
