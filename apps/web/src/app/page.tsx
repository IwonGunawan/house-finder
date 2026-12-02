import Link from 'next/link';
import { PageContainer } from '../components/ui/page-container';
import { buttonClass } from '../components/ui/button-styles';
import {
  ArrowRightIcon,
  LayersIcon,
  SlidersIcon,
  StarIcon,
} from '../components/ui/icons';
import { HealthStatus } from './health-status';

const features = [
  {
    icon: LayersIcon,
    title: 'Listing terkonsolidasi',
    description:
      'Simpan listing dari URL, metadata manual, atau CSV. Semua sumber tersusun dalam satu daftar.',
  },
  {
    icon: SlidersIcon,
    title: 'Filter yang terukur',
    description:
      'Lokasi, radius, rentang harga, kamar, luas, furnished, dan keyword dalam satu profil.',
  },
  {
    icon: StarIcon,
    title: 'Favorit dan shortlist',
    description:
      'Beri catatan dan lacak status dari tertarik, survei, negosiasi, sampai disewa.',
  },
];

export default function Index() {
  return (
    <PageContainer>
      <section className="grid gap-8 pt-4 lg:grid-cols-[1.25fr_0.75fr] lg:items-end lg:pt-8">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/80 px-3 py-1 text-xs font-medium text-muted shadow-sm backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-brand" />
            Pemantau sewa rumah pribadi
          </span>
          <h1 className="mt-5 max-w-2xl text-4xl font-semibold tracking-[-0.03em] text-ink sm:text-5xl">
            Personal House Finder
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
            Kumpulkan listing sewa rumah dari beberapa platform, saring dengan
            radius dan harga, lalu pantau perubahannya dari satu dashboard.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/listings" className={buttonClass('primary')}>
              Buka listing
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
            <Link href="/profiles" className={buttonClass('secondary')}>
              Profil pencarian
            </Link>
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-surface p-5 shadow-card">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-semibold tracking-tight">
              Status sistem
            </p>
            <span className="rounded-full border border-line bg-surface-muted px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
              Lokal
            </span>
          </div>
          <div className="mt-4">
            <HealthStatus />
          </div>
          <p className="mt-3 text-xs leading-relaxed text-muted">
            API NestJS dan database SQLite berjalan di mesin sendiri. Tidak ada
            data yang dikirim ke layanan pihak ketiga.
          </p>
        </div>
      </section>

      <section id="kemampuan" className="mt-16 scroll-mt-24">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-brand-ink">
              Kemampuan
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight">
              Dirancang untuk pencarian yang fokus
            </h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-muted">
            Tanpa fitur berlebihan. Hanya alat yang membantu mempersempit
            pilihan rumah sewa.
          </p>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {features.map(({ icon: Icon, title, description }) => (
            <article
              key={title}
              className="rounded-2xl border border-line bg-surface p-5 shadow-card transition hover:-translate-y-0.5 hover:border-brand/30"
            >
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-soft text-brand-ink">
                <Icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-sm font-semibold tracking-tight">
                {title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">
                {description}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-12 overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
        <div className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="max-w-xl">
            <h2 className="text-xl font-semibold tracking-tight">
              Mulai dari satu listing
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              Tempel URL atau isi metadata yang Anda ketahui. Data yang tidak
              tersedia dibiarkan kosong.
            </p>
          </div>
          <Link
            href="/listings/new"
            className={buttonClass('primary', 'md', 'shrink-0')}
          >
            Tambah listing
            <ArrowRightIcon className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </PageContainer>
  );
}
