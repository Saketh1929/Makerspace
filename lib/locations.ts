export const OFFICIAL_LOCATIONS = [
  "Alpha Space",
  "Beta",
  "Delta",
  "Gamma",
  "Gamma Square",
  "Kensan",
  "Kojo",
  "VDC"
] as const;

export type LocationType = typeof OFFICIAL_LOCATIONS[number];
