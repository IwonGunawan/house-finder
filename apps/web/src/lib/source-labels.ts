import type { IntegrationStatus } from '@phf/shared-types';

export const integrationStatusOptions: {
  value: IntegrationStatus;
  label: string;
}[] = [
  { value: 'AVAILABLE', label: 'Tersedia' },
  { value: 'PENDING_REVIEW', label: 'Menunggu peninjauan' },
  { value: 'MANUAL_ONLY', label: 'Manual saja' },
  { value: 'DISABLED', label: 'Dinonaktifkan' },
];

export const integrationStatusDescription: Record<IntegrationStatus, string> = {
  AVAILABLE: 'Ada jalur otomatis yang diizinkan dan sudah diimplementasikan.',
  PENDING_REVIEW:
    'Jalur otomatis masih dievaluasi; belum dipakai untuk monitoring.',
  MANUAL_ONLY:
    'Hanya URL/metadata manual dan CSV; tidak ada integrasi otomatis.',
  DISABLED: 'Sumber dimatikan dan tidak diproses.',
};

export function integrationStatusLabel(status: IntegrationStatus): string {
  return (
    integrationStatusOptions.find((option) => option.value === status)?.label ??
    status
  );
}

export function integrationStatusTone(
  status: IntegrationStatus,
): 'neutral' | 'success' | 'danger' | 'warning' {
  if (status === 'AVAILABLE') return 'success';
  if (status === 'DISABLED') return 'danger';
  if (status === 'PENDING_REVIEW') return 'warning';
  return 'neutral';
}
