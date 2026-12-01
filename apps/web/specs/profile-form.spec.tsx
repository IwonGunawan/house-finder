import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { SearchProfile, Source } from '@phf/shared-types';
import { ProfileForm } from '../src/components/profiles/profile-form';

const mockRouter = { push: jest.fn(), refresh: jest.fn() };

jest.mock('next/navigation', () => ({
  useRouter: () => mockRouter,
}));

const sources: Source[] = [
  {
    id: 'src_olx',
    code: 'olx',
    name: 'OLX',
    integrationStatus: 'PENDING_REVIEW',
  },
];

const profile: SearchProfile = {
  id: 'clx0000000000000000000001',
  name: 'Rumah lama',
  locationName: 'Depok',
  latitude: null,
  longitude: null,
  radiusKm: null,
  priceMin: null,
  priceMax: null,
  rentPeriod: 'MONTHLY',
  bedroomsMin: null,
  bathroomsMin: null,
  landAreaMin: null,
  buildingAreaMin: null,
  furnished: null,
  includeKeywords: [],
  excludeKeywords: [],
  sources,
  isActive: true,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
};

function mockFetch(impl: () => Promise<unknown>) {
  global.fetch = jest.fn(impl) as jest.Mock;
}

function jsonResponse(body: unknown, status = 201) {
  return Promise.resolve({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  });
}

describe('ProfileForm', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('submits a create request and redirects to the list', async () => {
    mockFetch(() => jsonResponse({ ...profile, name: 'Rumah baru' }));
    render(<ProfileForm mode="create" sources={sources} />);

    fireEvent.change(screen.getByLabelText('Nama profil'), {
      target: { value: 'Rumah baru' },
    });
    fireEvent.change(screen.getByLabelText('Nama lokasi'), {
      target: { value: 'Bekasi' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Simpan profil' }));

    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));
    const [url, init] = (global.fetch as jest.Mock).mock.calls[0];
    expect(url).toBe('/api/search-profiles');
    expect(init.method).toBe('POST');
    expect(JSON.parse(init.body)).toMatchObject({
      name: 'Rumah baru',
      locationName: 'Bekasi',
      sourceCodes: ['olx'],
    });
    await waitFor(() =>
      expect(mockRouter.push).toHaveBeenCalledWith('/profiles'),
    );
  });

  it('shows domain issues and skips the request when input is invalid', async () => {
    mockFetch(() => jsonResponse({}));
    render(<ProfileForm mode="create" sources={sources} />);

    fireEvent.change(screen.getByLabelText('Nama profil'), {
      target: { value: 'Rumah' },
    });
    fireEvent.change(screen.getByLabelText('Nama lokasi'), {
      target: { value: 'Bekasi' },
    });
    fireEvent.change(screen.getByLabelText('Radius (km)'), {
      target: { value: '5' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Simpan profil' }));

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toContain(
      'Radius membutuhkan latitude dan longitude.',
    );
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it('prefills an existing profile in edit mode', () => {
    render(<ProfileForm mode="edit" sources={sources} profile={profile} />);

    const name = screen.getByLabelText('Nama profil') as HTMLInputElement;
    const location = screen.getByLabelText('Nama lokasi') as HTMLInputElement;
    const source = screen.getByRole('checkbox', {
      name: 'OLX',
    }) as HTMLInputElement;

    expect(name.value).toBe('Rumah lama');
    expect(location.value).toBe('Depok');
    expect(source.checked).toBe(true);
  });

  it('sends a PATCH to the profile endpoint in edit mode', async () => {
    mockFetch(() => jsonResponse({ ...profile, isActive: false }, 200));
    render(<ProfileForm mode="edit" sources={sources} profile={profile} />);

    fireEvent.change(screen.getByLabelText('Nama profil'), {
      target: { value: 'Rumah baru' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Simpan profil' }));

    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));
    const [url, init] = (global.fetch as jest.Mock).mock.calls[0];
    expect(url).toBe(`/api/search-profiles/${profile.id}`);
    expect(init.method).toBe('PATCH');
  });
});
