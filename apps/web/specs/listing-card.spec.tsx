import React from 'react';
import { render, screen } from '@testing-library/react';
import type { Listing } from '@phf/shared-types';
import { ListingCard } from '../src/components/listings/listing-card';

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), refresh: jest.fn() }),
}));

const listing: Listing = {
  id: 'clx0000000000000000000001',
  source: {
    id: 'src_olx',
    code: 'olx',
    name: 'OLX',
    integrationStatus: 'MANUAL_ONLY',
  },
  externalId: null,
  url: 'https://www.olx.co.id/item/rumah-1',
  title: 'Rumah Kebayoran',
  description: null,
  price: 5_000_000,
  rentPeriod: 'MONTHLY',
  locationName: 'Kebayoran Baru',
  latitude: null,
  longitude: null,
  bedrooms: 3,
  bathrooms: 2,
  landArea: 120,
  buildingArea: null,
  listedAt: null,
  firstSeenAt: '2026-12-01T00:00:00.000Z',
  lastVerifiedAt: null,
  status: null,
  favorite: null,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
};

describe('ListingCard', () => {
  it('shows the source, price, location and known specs', () => {
    render(<ListingCard listing={listing} />);

    expect(screen.getByText('OLX')).toBeTruthy();
    expect(screen.getByText('Rumah Kebayoran')).toBeTruthy();
    expect(screen.getByText('Kebayoran Baru')).toBeTruthy();
    expect(screen.getByText('Rp 5.000.000 per bulan')).toBeTruthy();
    expect(screen.getByText('3 kamar tidur')).toBeTruthy();
    expect(screen.getByText('2 kamar mandi')).toBeTruthy();
    expect(screen.getByText('tanah 120 m²')).toBeTruthy();
    expect(screen.getByText('Belum diverifikasi')).toBeTruthy();
  });

  it('labels unknown values instead of inventing data', () => {
    render(
      <ListingCard
        listing={{
          ...listing,
          title: null,
          price: null,
          rentPeriod: null,
          locationName: null,
          bedrooms: null,
          bathrooms: null,
          landArea: null,
        }}
      />,
    );

    expect(screen.getByText('Listing tanpa judul')).toBeTruthy();
    expect(screen.getByText('Lokasi belum diisi')).toBeTruthy();
    expect(screen.getByText('Harga belum diisi')).toBeTruthy();
  });

  it('shows the shortlist status of a favorite', () => {
    render(
      <ListingCard
        listing={{
          ...listing,
          favorite: {
            id: 'fav1',
            listingId: listing.id,
            note: null,
            shortlistStatus: 'CONTACTED',
            createdAt: '2026-12-01T00:00:00.000Z',
            updatedAt: '2026-12-01T00:00:00.000Z',
          },
        }}
      />,
    );

    expect(screen.getByText('Sudah dihubungi')).toBeTruthy();
    expect(
      screen.getByRole('button', { name: /Hapus .* dari favorit/ }),
    ).toBeTruthy();
  });
});
