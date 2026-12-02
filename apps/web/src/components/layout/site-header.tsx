import Link from 'next/link';
import { HouseIcon } from '../ui/icons';
import { SiteNav } from './site-nav';

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-canvas/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="group flex min-w-0 items-center gap-3 rounded-lg"
        >
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand text-brand-contrast shadow-sm transition group-hover:bg-brand-strong">
            <HouseIcon className="h-5 w-5" />
          </span>
          <span className="hidden min-w-0 leading-tight sm:block">
            <span className="block truncate text-sm font-semibold tracking-tight text-ink">
              Personal House Finder
            </span>
            <span className="hidden text-[10px] font-semibold uppercase tracking-[0.16em] text-muted sm:block">
              Rental monitor
            </span>
          </span>
        </Link>
        <SiteNav />
      </div>
    </header>
  );
}
