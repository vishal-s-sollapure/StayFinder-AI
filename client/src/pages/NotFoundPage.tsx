import { Compass, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <section className="mx-auto flex max-w-3xl flex-col items-center px-4 py-24 text-center sm:px-6">
      <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-sand bg-ivory-soft text-terracotta-dark">
        <Compass className="h-6 w-6" aria-hidden="true" />
      </span>

      <p className="mt-6 text-xs font-semibold uppercase tracking-widest text-terracotta-dark">
        404 · Off the Map
      </p>
      <h1 className="mt-2 font-display text-4xl font-semibold text-charcoal sm:text-5xl">
        We couldn&apos;t find that page
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-charcoal-soft sm:text-base">
        The route you followed doesn&apos;t exist in StayFinder AI&apos;s
        current Phase 2 foundation. Head back home or explore our Indian
        demonstration stays.
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link to="/" className="btn-primary">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Home
        </Link>
        <Link to="/search" className="btn-secondary">
          Explore Demo Stays
        </Link>
      </div>
    </section>
  );
}
