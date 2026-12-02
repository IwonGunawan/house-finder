import { PageContainer } from '../../../components/ui/page-container';

export default function Loading() {
  return (
    <PageContainer>
      <div className="h-4 w-32 animate-pulse rounded bg-surface-muted" />
      <div className="mt-6 space-y-3">
        <div className="h-6 w-40 animate-pulse rounded-full bg-surface-muted" />
        <div className="h-10 w-full max-w-xl animate-pulse rounded-lg bg-surface-muted" />
        <div className="h-4 w-64 animate-pulse rounded bg-surface-muted" />
        <div className="h-7 w-48 animate-pulse rounded bg-surface-muted" />
      </div>
      <div className="mt-8 grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="h-96 animate-pulse rounded-2xl border border-line bg-surface" />
        <div className="h-72 animate-pulse rounded-2xl border border-line bg-surface" />
      </div>
    </PageContainer>
  );
}
