'use client';

import Link from 'next/link';

const links = [
  { href: '/', label: 'Beranda', shortLabel: 'Beranda' },
  { href: '/listings', label: 'Listing', shortLabel: 'Listing' },
  {
    href: '/profiles',
    label: 'Profil pencarian',
    shortLabel: 'Profil',
  },
  { href: '/sources', label: 'Sumber', shortLabel: 'Sumber' },
];

export function SiteNav() {
  return (
    <nav
      aria-label="Navigasi utama"
      className="flex shrink-0 items-center gap-1 rounded-xl border border-line bg-surface/70 p-1 shadow-sm backdrop-blur sm:gap-1"
    >
      {links.map((link) => {
        return (
          <Link
            key={link.href}
            href={link.href}
            className="rounded-lg px-3 py-1.5 text-xs font-medium transition sm:px-3"
          >
            <span className="sm:hidden">{link.shortLabel}</span>
            <span className="hidden sm:inline">{link.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
