import type { Metadata, Viewport } from 'next';
import './global.css';
import { SiteHeader } from '../components/layout/site-header';

export const metadata: Metadata = {
  title: {
    default: 'Personal House Finder',
    template: '%s · Personal House Finder',
  },
  description: 'Pemantau listing sewa rumah pribadi untuk Indonesia.',
  applicationName: 'Personal House Finder',
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f6f7f4' },
    { media: '(prefers-color-scheme: dark)', color: '#090f0d' },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <body className="flex min-h-dvh flex-col">
        <div
          aria-hidden="true"
          className="app-backdrop pointer-events-none fixed inset-0 -z-10"
        />
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:shadow-lg"
        >
          Lewati ke konten
        </a>
        <SiteHeader />
        <div className="flex-1">{children}</div>
        <footer className="border-t border-line/70">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-1 px-4 py-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
            <p>Personal House Finder · Penggunaan pribadi</p>
            <p>SQLite lokal · Tanpa langganan</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
