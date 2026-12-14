// Editable example volumes (packed m³ per item). Pending owner calibration.
export type CatalogItem = { id: string; name: string; room: string; m3: number; heavy?: boolean };

export const catalog: CatalogItem[] = [
  // Seed values from the brief
  { id: "queen-mattress", name: "Queen mattress", room: "Bedroom", m3: 0.8 },
  { id: "queen-base", name: "Queen bed base", room: "Bedroom", m3: 1.2 },
  { id: "sofa-3", name: "Three-seat sofa", room: "Living", m3: 2.5 },
  { id: "fridge", name: "Fridge", room: "Kitchen", m3: 1.0, heavy: true },
  { id: "washer", name: "Washing machine", room: "Laundry", m3: 0.6, heavy: true },
  { id: "dining-table", name: "Dining table", room: "Dining", m3: 1.2 },
  { id: "chair", name: "Chair", room: "Dining", m3: 0.2 },
  { id: "box", name: "Moving box", room: "Boxes", m3: 0.1 },
  // Further examples (estimates, editable)
  { id: "single-mattress", name: "Single mattress", room: "Bedroom", m3: 0.5 },
  { id: "single-base", name: "Single bed base", room: "Bedroom", m3: 0.7 },
  { id: "king-mattress", name: "King mattress", room: "Bedroom", m3: 1.0 },
  { id: "king-base", name: "King bed base", room: "Bedroom", m3: 1.5 },
  { id: "drawers", name: "Chest of drawers", room: "Bedroom", m3: 0.6 },
  { id: "bedside", name: "Bedside table", room: "Bedroom", m3: 0.2 },
  { id: "wardrobe", name: "Wardrobe", room: "Bedroom", m3: 1.5 },
  { id: "sofa-2", name: "Two-seat sofa", room: "Living", m3: 1.8 },
  { id: "armchair", name: "Armchair", room: "Living", m3: 0.8 },
  { id: "tv", name: "TV", room: "Living", m3: 0.3 },
  { id: "tv-unit", name: "TV unit", room: "Living", m3: 0.5 },
  { id: "coffee-table", name: "Coffee table", room: "Living", m3: 0.3 },
  { id: "bookcase", name: "Bookcase", room: "Living", m3: 0.6 },
  { id: "freezer", name: "Chest freezer", room: "Kitchen", m3: 0.8, heavy: true },
  { id: "dryer", name: "Clothes dryer", room: "Laundry", m3: 0.5 },
  { id: "desk", name: "Desk", room: "Office", m3: 0.8 },
  { id: "office-chair", name: "Office chair", room: "Office", m3: 0.3 },
  { id: "bike", name: "Bike", room: "Garage", m3: 0.5 },
  { id: "mower", name: "Lawn mower", room: "Garage", m3: 0.4 },
  { id: "bbq", name: "BBQ", room: "Garage", m3: 0.6 },
  { id: "outdoor-table", name: "Outdoor table", room: "Garage", m3: 0.8 },
  { id: "box-large", name: "Large box or tub", room: "Boxes", m3: 0.15 },
  { id: "piano", name: "Piano", room: "Special", m3: 1.5, heavy: true },
  { id: "safe", name: "Safe", room: "Special", m3: 0.3, heavy: true },
];

export const rooms = Array.from(new Set(catalog.map((c) => c.room)));

export type CustomItem = { id: string; name: string; lengthCm: string; widthCm: string; heightCm: string; qty: number };

/** Volume from dimensions in cm, or null if any dimension is missing. */
export function customM3(c: CustomItem): number | null {
  const [l, w, h] = [c.lengthCm, c.widthCm, c.heightCm].map(Number);
  if (!(l > 0 && w > 0 && h > 0)) return null;
  return (l * w * h) / 1_000_000;
}

/** Total volume in m³, rounded to 0.1. Quantity × packed m³. */
export function totalVolume(qty: Record<string, number>, custom: CustomItem[], overrides: Record<string, number> = {}): number {
  let t = 0;
  for (const item of catalog) t += (qty[item.id] ?? 0) * (overrides[item.id] ?? item.m3);
  for (const c of custom) t += (customM3(c) ?? 0) * c.qty;
  return Math.round(t * 10) / 10;
}

export function itemCount(qty: Record<string, number>, custom: CustomItem[]): number {
  return Object.values(qty).reduce((a, b) => a + b, 0) + custom.reduce((a, c) => a + c.qty, 0);
}
