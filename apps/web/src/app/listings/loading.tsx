import { PageContainer } from '../../components/ui/page-container';

export default function Loading() {
  return (
    <PageContainer>
      <div className="space-y-3">
        <div className="h-3 w-20 animate-pulse rounded-full bg-surface-muted" />
        <div className="h-9 w-64 animate-pulse rounded-lg bg-surface-muted" />
        <div className="h-4 w-full max-w-xl animate-pulse rounded bg-surface-muted" />
      </div>
      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <div
            key={item}
            className="h-[74px] animate-pulse rounded-2xl border border-line bg-surface"
          />
        ))}
      </div>
      <div className="mt-6 h-32 animate-pulse rounded-2xl border border-line bg-surface" />
      <div className="mt-6 grid gap-4 xl:grid-cols-2">
        {[0, 1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-72 animate-pulse rounded-2xl border border-line bg-surface"
          />
        ))}
      </div>
    </PageContainer>
  );
}
