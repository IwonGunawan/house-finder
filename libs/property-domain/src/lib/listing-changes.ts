export interface DescriptiveListingFields {
  title: string | null;
  description: string | null;
  locationName: string | null;
  latitude: number | null;
  longitude: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  landArea: number | null;
  buildingArea: number | null;
}

const FIELD_LABELS: Array<[keyof DescriptiveListingFields, string]> = [
  ['title', 'judul'],
  ['description', 'deskripsi'],
  ['locationName', 'lokasi'],
  ['latitude', 'koordinat'],
  ['longitude', 'koordinat'],
  ['bedrooms', 'kamar tidur'],
  ['bathrooms', 'kamar mandi'],
  ['landArea', 'luas tanah'],
  ['buildingArea', 'luas bangunan'],
];

/** Labels (Indonesian, unique) of descriptive fields whose value changed. */
export function changedListingFields(
  before: DescriptiveListingFields,
  after: DescriptiveListingFields,
): string[] {
  const labels = new Set<string>();
  for (const [field, label] of FIELD_LABELS) {
    if (before[field] !== after[field]) {
      labels.add(label);
    }
  }
  return [...labels];
}
