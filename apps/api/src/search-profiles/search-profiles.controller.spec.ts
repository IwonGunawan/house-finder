import type { SearchProfile } from '@phf/shared-types';
import { SearchProfilesController } from './search-profiles.controller';
import type { SearchProfilesService } from './search-profiles.service';

const profile: SearchProfile = {
  id: 'clx0000000000000000000001',
  name: 'Rumah',
  locationName: 'Jakarta',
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
  sources: [],
  isActive: true,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
};

function controllerWith(service: Partial<SearchProfilesService>) {
  const mock = {
    list: jest.fn().mockResolvedValue([profile]),
    get: jest.fn().mockResolvedValue(profile),
    create: jest.fn().mockResolvedValue(profile),
    update: jest.fn().mockResolvedValue(profile),
    remove: jest.fn().mockResolvedValue(undefined),
    ...service,
  };
  return {
    mock,
    controller: new SearchProfilesController(
      mock as unknown as SearchProfilesService,
    ),
  };
}

describe('SearchProfilesController', () => {
  it('lists profiles', async () => {
    const { controller } = controllerWith({});

    await expect(controller.list()).resolves.toEqual([profile]);
  });

  it('creates a profile from validated input', async () => {
    const { controller, mock } = controllerWith({});
    const input = { name: 'Rumah', locationName: 'Jakarta' };

    await controller.create(input);

    expect(mock.create).toHaveBeenCalledWith(input);
  });

  it('updates a profile', async () => {
    const { controller, mock } = controllerWith({});
    const id = 'clx0000000000000000000001';

    await controller.update(id, { isActive: false });

    expect(mock.update).toHaveBeenCalledWith(id, { isActive: false });
  });

  it('deletes a profile without returning a body', async () => {
    const { controller, mock } = controllerWith({});

    await expect(
      controller.remove('clx0000000000000000000001'),
    ).resolves.toBeUndefined();
    expect(mock.remove).toHaveBeenCalledWith('clx0000000000000000000001');
  });
});
