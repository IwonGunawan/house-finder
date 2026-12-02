import type { ListingStatus, ShortlistStatus } from '@phf/shared-types';

export type StatusTone = 'neutral' | 'success' | 'danger' | 'warning';

export const listingStatusOptions: {
  value: ListingStatus;
  label: string;
}[] = [
  { value: 'ACTIVE', label: 'Aktif' },
  { value: 'NOT_DETECTED', label: 'Tidak terdeteksi' },
  { value: 'REMOVED', label: 'Dihapus sumber' },
  { value: 'EXPIRED', label: 'Kedaluwarsa' },
];

export function listingStatusLabel(status: ListingStatus | null): string {
  return (
    listingStatusOptions.find((option) => option.value === status)?.label ??
    'Belum diverifikasi'
  );
}

export function listingStatusTone(status: ListingStatus | null): StatusTone {
  if (status === 'ACTIVE') return 'success';
  if (status === 'NOT_DETECTED') return 'warning';
  if (status === 'REMOVED' || status === 'EXPIRED') return 'danger';
  return 'neutral';
}

export const shortlistStatusOptions: {
  value: ShortlistStatus;
  label: string;
}[] = [
  { value: 'NEW', label: 'Baru' },
  { value: 'INTERESTED', label: 'Tertarik' },
  { value: 'CONTACTED', label: 'Sudah dihubungi' },
  { value: 'SURVEY_SCHEDULED', label: 'Jadwal survei' },
  { value: 'VISITED', label: 'Sudah dilihat' },
  { value: 'NEGOTIATING', label: 'Negosiasi' },
  { value: 'REJECTED', label: 'Ditolak' },
  { value: 'RENTED_BY_ME', label: 'Disewa' },
];

export function shortlistStatusLabel(status: ShortlistStatus): string {
  return (
    shortlistStatusOptions.find((option) => option.value === status)?.label ??
    status
  );
}
