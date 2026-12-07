export const BUILDINGS = {
  unknown: { label: 'Budynek', roles: [] },
  home: { label: 'Budynek mieszkalny', roles: ['housing'] },
  apartment: { label: 'Blok mieszkalny', roles: ['housing'] },
  shop: { label: 'Sklep', roles: ['retail', 'supplies'] },
  supermarket: { label: 'Supermarket', roles: ['retail', 'food', 'supplies'] },
  grocery: { label: 'Sklep spożywczy', roles: ['retail', 'food'] },
  bakery: { label: 'Piekarnia', roles: ['retail', 'food', 'production'] },
  pharmacy: { label: 'Apteka', roles: ['retail', 'medicine'] },
  restaurant: { label: 'Gastronomia', roles: ['food', 'production'] },
  factory: { label: 'Fabryka', roles: ['production'] },
  industrial: { label: 'Budynek przemysłowy', roles: ['production'] },
  workshop: { label: 'Warsztat', roles: ['repair'] },
  warehouse: { label: 'Magazyn', roles: ['storage'] },
  school: { label: 'Szkoła', roles: ['education'] },
  kindergarten: { label: 'Przedszkole', roles: ['education'] },
  university: { label: 'Uczelnia', roles: ['education', 'knowledge'] },
  library: { label: 'Biblioteka', roles: ['knowledge'] },
  hospital: { label: 'Szpital', roles: ['medicine', 'medical_care'] },
  clinic: { label: 'Przychodnia', roles: ['medical_care'] },
  police: { label: 'Policja', roles: ['public_safety'] },
  fire_station: { label: 'Straż pożarna', roles: ['rescue'] },
  town_hall: { label: 'Urząd', roles: ['administration'] },
  post_office: { label: 'Poczta', roles: ['communications'] },
  place_of_worship: { label: 'Obiekt sakralny', roles: ['community'] },
  community: { label: 'Obiekt społeczny', roles: ['community'] },
  sports: { label: 'Obiekt sportowy', roles: ['community'] },
  accommodation: { label: 'Obiekt noclegowy', roles: ['housing'] },
  fuel: { label: 'Stacja paliw', roles: ['fuel', 'retail'] },
  transport: { label: 'Dworzec lub stacja', roles: ['transport'] },
  office: { label: 'Biuro', roles: ['administration'] },
  farm: { label: 'Budynek gospodarczy', roles: ['agriculture', 'storage'] },
  garage: { label: 'Garaż', roles: ['storage'] },
} as const;
export type BuildingKind = keyof typeof BUILDINGS;
export interface BuildingUse {
  kind: BuildingKind;
  name?: string;
  source: 'footprint' | 'poi' | 'site';
  osm?: string;
}
export interface BuildingIdentity {
  id: string;
  kind: BuildingKind;
  uses: BuildingUse[];
}

export function isBuildingIdentity(value: unknown): value is BuildingIdentity {
  if (!value || typeof value !== 'object') return false;
  const building = value as BuildingIdentity;
  const validKind = (kind: unknown) => typeof kind === 'string' && Object.hasOwn(BUILDINGS, kind);
  return (
    typeof building.id === 'string' &&
    validKind(building.kind) &&
    Array.isArray(building.uses) &&
    building.uses.every(
      (use) =>
        use &&
        validKind(use.kind) &&
        (use.name === undefined || typeof use.name === 'string') &&
        (use.osm === undefined || typeof use.osm === 'string') &&
        ['footprint', 'poi', 'site'].includes(use.source),
    )
  );
}

export const BUSINESS_AMENITIES = {
  school: 'school',
  kindergarten: 'kindergarten',
  college: 'university',
  university: 'university',
  library: 'library',
  hospital: 'hospital',
  clinic: 'clinic',
  doctors: 'clinic',
  dentist: 'clinic',
  pharmacy: 'pharmacy',
  police: 'police',
  fire_station: 'fire_station',
  townhall: 'town_hall',
  courthouse: 'town_hall',
  post_office: 'post_office',
  place_of_worship: 'place_of_worship',
  community_centre: 'community',
  social_centre: 'community',
  arts_centre: 'community',
  restaurant: 'restaurant',
  cafe: 'restaurant',
  fast_food: 'restaurant',
  food_court: 'restaurant',
  fuel: 'fuel',
  bus_station: 'transport',
  baking_oven: 'bakery',
} as const satisfies Record<string, BuildingKind>;

const structural = {
  house: 'home',
  detached: 'home',
  residential: 'home',
  terrace: 'home',
  bungalow: 'home',
  semidetached_house: 'home',
  apartments: 'apartment',
  dormitory: 'apartment',
  bakehouse: 'bakery',
  warehouse: 'warehouse',
  industrial: 'industrial',
  manufacture: 'factory',
  retail: 'shop',
  supermarket: 'supermarket',
  school: 'school',
  kindergarten: 'kindergarten',
  college: 'university',
  university: 'university',
  library: 'library',
  hospital: 'hospital',
  fire_station: 'fire_station',
  police: 'police',
  church: 'place_of_worship',
  chapel: 'place_of_worship',
  cathedral: 'place_of_worship',
  mosque: 'place_of_worship',
  synagogue: 'place_of_worship',
  temple: 'place_of_worship',
  farm: 'farm',
  farm_auxiliary: 'farm',
  barn: 'farm',
  stable: 'farm',
  cowshed: 'farm',
  greenhouse: 'farm',
  garage: 'garage',
  garages: 'garage',
  hotel: 'accommodation',
  office: 'office',
  sports_hall: 'sports',
  stadium: 'sports',
  train_station: 'transport',
  transportation: 'transport',
} as const satisfies Record<string, BuildingKind>;

type Tags = Record<string, string | undefined>;
const lookup = (values: Readonly<Record<string, BuildingKind>>, key: string | undefined) =>
  key && Object.hasOwn(values, key) ? values[key] : undefined;

export function currentUse(tags: Tags): BuildingKind | undefined {
  const amenity = lookup(BUSINESS_AMENITIES, tags.amenity);
  if (amenity) return amenity;
  if (tags.healthcare === 'hospital') return 'hospital';
  if (tags.healthcare === 'pharmacy') return 'pharmacy';
  if (['clinic', 'doctor', 'dentist', 'doctors'].includes(tags.healthcare ?? '')) return 'clinic';
  if (tags.shop && !['no', 'vacant', 'closed', 'disused'].includes(tags.shop)) {
    if (tags.shop === 'bakery') return 'bakery';
    if (tags.shop === 'supermarket' || tags.shop === 'wholesale') return 'supermarket';
    if (['convenience', 'greengrocer', 'food', 'butcher', 'deli'].includes(tags.shop))
      return 'grocery';
    if (tags.shop === 'chemist') return 'pharmacy';
    if (tags.shop === 'car_repair') return 'workshop';
    return 'shop';
  }
  if (
    ['works', 'factory'].includes(tags.man_made ?? '') ||
    (tags.industrial && !['no', 'warehouse', 'logistics'].includes(tags.industrial))
  )
    return 'factory';
  if (tags.industrial === 'warehouse' || tags.industrial === 'logistics') return 'warehouse';
  if (['hotel', 'guest_house', 'hostel', 'motel'].includes(tags.tourism ?? ''))
    return 'accommodation';
  if (['sports_centre', 'sports_hall', 'stadium', 'fitness_centre'].includes(tags.leisure ?? ''))
    return 'sports';
  if (['station', 'halt'].includes(tags.railway ?? '') || tags.public_transport === 'station')
    return 'transport';
  if (tags.craft && tags.craft !== 'no') return 'workshop';
  if (tags.office && tags.office !== 'no') return 'office';
}
export function structuralUse(tags: Tags): BuildingKind {
  return lookup(structural, tags['building:use']) || lookup(structural, tags.building) || 'unknown';
}
