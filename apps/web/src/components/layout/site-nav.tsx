'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const links = [
  { href: '/', label: 'Beranda', shortLabel: 'Beranda' },
  {
    href: '/profiles',
    label: 'Profil pencarian',
    shortLabel: 'Profil',
  },
];

export function SiteNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navigasi utama"
      className="flex shrink-0 items-center gap-1 rounded-xl border border-line bg-surface/70 p-1 shadow-sm backdrop-blur"
    >
      {links.map((link) => {
        const active =
          link.href === '/'
            ? pathname === '/'
            : pathname === link.href || pathname.startsWith(`${link.href}/`);

        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? 'page' : undefined}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
              active
                ? 'bg-brand-soft text-brand-ink'
                : 'text-muted hover:bg-surface-muted hover:text-ink'
            }`}
          >
            <span className="sm:hidden">{link.shortLabel}</span>
            <span className="hidden sm:inline">{link.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
