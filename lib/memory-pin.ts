import { generatedMaps } from "./generated-maps.ts";
export type MemoryPin = { mapId: "columbia" | "manhattan"; x: number; y: number; location: string };
// Coordinates use each map's SVG viewBox, independent of zoom or screen size.
export function validMemoryPin(value: unknown): value is MemoryPin {
  if (!value || typeof value !== "object") return false;
  const pin = value as MemoryPin;
  if (!Number.isFinite(pin.x) || !Number.isFinite(pin.y) || typeof pin.location !== "string" || pin.location.length > 100) return false;
  if (pin.mapId === "columbia") return pin.x >= 0 && pin.x <= 1102 && pin.y >= 0 && pin.y <= 1427;
  const island = generatedMaps.find(map => map.id === "manhattan")!;
  return pin.mapId === "manhattan" && pin.x >= 0 && pin.x <= island.width && pin.y >= 0 && pin.y <= island.height
    && island.regions.some(region => !region.goto && region.name === pin.location);
}
