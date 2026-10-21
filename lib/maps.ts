// Unified registry of every pixel map in the app.
//
// The Manhattan overworld and the new neighborhoods are produced by
// scripts/build-maps.mjs (lib/generated-maps.ts). The existing Columbia campus
// map uses the original pixel style with north-up, plan-based building regions.
import { campusBuildings } from "./campus-buildings.ts";
import { generatedMaps, type MapRegion as GeneratedRegion } from "./generated-maps.ts";

export type MapRegion = {
  name: string;
  points: string;
  key?: string;
  path?: string;
  goto?: string;
  kind?: "district" | "place";
};

export type PixelMap = {
  id: string;
  label: string;
  width: number;
  height: number;
  image: string;
  regions: MapRegion[];
  labels?: { text: string; x: number; y: number; rotate?: number }[];
};

export const OVERWORLD_ID = "manhattan";

/** The map shown when the app or a picker opens without a known location. */
export const DEFAULT_MAP_ID = "columbia";

/** North-up campus artwork and building outlines based on the supplied plan. */
const columbia: PixelMap = {
  id: "columbia",
  label: "Morningside Heights",
  width: 1102,
  height: 1427,
  image: "/maps/morningside-north-up-alternating.png",
  labels: [
    { text: "Riverside Park", x: 76, y: 660, rotate: -90 },
    { text: "Morningside Park", x: 1040, y: 600, rotate: -90 },
    { text: "Broadway", x: 381, y: 590, rotate: -90 },
    { text: "Amsterdam Avenue", x: 724, y: 590, rotate: -90 },
    { text: "W 120th St", x: 558, y: 294 },
    { text: "W 116th St", x: 470, y: 727 },
    { text: "W 114th St", x: 558, y: 954 },
  ],
  regions: campusBuildings.filter(building => ![
    "Barnard College", "Broadway", "Amsterdam Avenue",
    "120th Street", "116th Street", "114th Street",
  ].includes(building.name)).map(building => ({
    name: building.name,
    points: building.points,
    path: building.path,
    key: building.key,
    kind: "place",
  })),
};

function fromGenerated(map: (typeof generatedMaps)[number]): PixelMap {
  return {
    id: map.id,
    label: map.label,
    width: map.width,
    height: map.height,
    image: map.image,
    regions: map.regions as GeneratedRegion[],
  };
}

export const MAPS: PixelMap[] = [
  fromGenerated(generatedMaps.find(map => map.id === OVERWORLD_ID)!),
  ...generatedMaps.filter(map => map.id !== OVERWORLD_ID).map(fromGenerated),
  columbia,
];

const BY_ID = new Map(MAPS.map(map => [map.id, map]));

export function mapById(id: string): PixelMap {
  return BY_ID.get(id) ?? BY_ID.get(OVERWORLD_ID)!;
}

/** Districts without a detailed map hold posts directly. */
const isLocationRegion = (region: MapRegion) => !region.goto;

export function isValidLocation(value: string): boolean {
  if (value === "") return true;
  return MAPS.some(map => map.regions.some(region => isLocationRegion(region) && region.name === value));
}

/** Every leaf location name across all maps (campus buildings included). */
export function locationNames(): string[] {
  return [...new Set(MAPS.flatMap(map => map.regions.filter(isLocationRegion).map(region => region.name)))]
    .sort((a, b) => a.localeCompare(b));
}

const LOCATION_MAP = new Map<string, string>();
for (const map of MAPS) {
  for (const region of map.regions) {
    if (isLocationRegion(region) && !LOCATION_MAP.has(region.name)) LOCATION_MAP.set(region.name, map.id);
  }
}

/** Which map a stored location name belongs to, so the picker can open in the
 *  right place even for posts created before the overworld existed. */
export function mapIdForLocation(name: string): string {
  return LOCATION_MAP.get(name) ?? DEFAULT_MAP_ID;
}
