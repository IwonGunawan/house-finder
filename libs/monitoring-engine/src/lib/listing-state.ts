import type { RentPeriod } from '@phf/shared-types';
import type {
  DescriptiveListingFields,
  ProfileMatchListing,
} from '@phf/property-domain';

/** The fields the engine compares and matches, as stored on a listing. */
export interface ListingState extends DescriptiveListingFields {
  id: string;
  sourceCode: string;
  price: number | null;
  rentPeriod: RentPeriod | null;
}

export interface ListingStateRow extends DescriptiveListingFields {
  id: string;
  price: number | null;
  rentPeriod: RentPeriod | null;
  source: { code: string };
}

export function toListingState(row: ListingStateRow): ListingState {
  return {
    id: row.id,
    sourceCode: row.source.code,
    title: row.title,
    description: row.description,
    locationName: row.locationName,
    latitude: row.latitude,
    longitude: row.longitude,
    price: row.price,
    rentPeriod: row.rentPeriod,
    bedrooms: row.bedrooms,
    bathrooms: row.bathrooms,
    landArea: row.landArea,
    buildingArea: row.buildingArea,
  };
}

export function toProfileMatchListing(
  state: ListingState,
): ProfileMatchListing {
  return {
    sourceCode: state.sourceCode,
    title: state.title,
    description: state.description,
    locationName: state.locationName,
    latitude: state.latitude,
    longitude: state.longitude,
    price: state.price,
    rentPeriod: state.rentPeriod,
    bedrooms: state.bedrooms,
    bathrooms: state.bathrooms,
    landArea: state.landArea,
    buildingArea: state.buildingArea,
  };
}
