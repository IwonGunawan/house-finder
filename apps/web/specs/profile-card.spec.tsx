import React from 'react';
import { render, screen } from '@testing-library/react';
import type { SearchProfile } from '@phf/shared-types';
import { ProfileCard } from '../src/components/profiles/profile-card';

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn(), refresh: jest.fn() }),
}));

const profile: SearchProfile = {
  id: 'clx0000000000000000000001',
  name: 'Rumah Jaksel',
  locationName: 'Kebayoran Baru',
  latitude: -6.24,
  longitude: 106.8,
  radiusKm: 5,
  priceMin: 5_000_000,
  priceMax: 15_000_000,
  rentPeriod: 'MONTHLY',
  bedroomsMin: 3,
  bathroomsMin: 2,
  landAreaMin: 120,
  buildingAreaMin: null,
  furnished: true,
  includeKeywords: ['kolam'],
  excludeKeywords: ['apartemen'],
  sources: [
    {
      id: 'src_olx',
      code: 'olx',
      name: 'OLX',
      integrationStatus: 'PENDING_REVIEW',
    },
  ],
  isActive: true,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
};

describe('ProfileCard', () => {
  it('shows the location, radius and formatted price', () => {
    render(<ProfileCard profile={profile} />);

    expect(screen.getByText('Rumah Jaksel')).toBeTruthy();
    expect(screen.getByText('Kebayoran Baru · radius 5 km')).toBeTruthy();
    expect(
      screen.getByText('Rp 5.000.000 - Rp 15.000.000 per bulan'),
    ).toBeTruthy();
  });

  it('summarises specs, keywords and sources', () => {
    render(<ProfileCard profile={profile} />);

    expect(screen.getByText('3+ kamar tidur')).toBeTruthy();
    expect(screen.getByText('2+ kamar mandi')).toBeTruthy();
    expect(screen.getByText('tanah >= 120 m²')).toBeTruthy();
    expect(screen.getByText('furnished')).toBeTruthy();
    expect(screen.getByText(/kolam/)).toBeTruthy();
    expect(screen.getByText(/apartemen/)).toBeTruthy();
    expect(screen.getByText(/OLX/)).toBeTruthy();
  });

  it('shows the active state', () => {
    render(<ProfileCard profile={{ ...profile, isActive: false }} />);

    expect(screen.getByText('Nonaktif')).toBeTruthy();
  });
});
