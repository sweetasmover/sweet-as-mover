// Packed volume (m³) per item: typical sizes, editable. Ids are saved with quotes, so never reuse or rename an id.
// aka: other words customers search with.
export type CatalogItem = { id: string; name: string; room: string; m3: number; heavy?: boolean; aka?: string };

export const ROOMS = ["Bedroom", "Living", "Dining", "Kitchen", "Laundry", "Bathroom", "Kids", "Office", "Garage and outdoor", "Boxes and bags", "Commercial", "Special"] as const;

const H = true; // heavy: two-person lift or special handling; a fixed price with one goes to the office for review

export const catalog: CatalogItem[] = [
  // Bedroom
  { id: "single-mattress", name: "Single mattress", room: "Bedroom", m3: 0.5, aka: "bed" },
  { id: "single-base", name: "Single bed base or frame", room: "Bedroom", m3: 0.7, aka: "bed" },
  { id: "double-mattress", name: "Double mattress", room: "Bedroom", m3: 0.7, aka: "bed" },
  { id: "double-base", name: "Double bed base or frame", room: "Bedroom", m3: 1.0, aka: "bed" },
  { id: "queen-mattress", name: "Queen mattress", room: "Bedroom", m3: 0.8, aka: "bed" },
  { id: "queen-base", name: "Queen bed base or frame", room: "Bedroom", m3: 1.2, aka: "bed" },
  { id: "king-mattress", name: "King mattress", room: "Bedroom", m3: 1.0, aka: "bed" },
  { id: "king-base", name: "King bed base or frame", room: "Bedroom", m3: 1.5, aka: "bed" },
  { id: "super-king-mattress", name: "Super king mattress", room: "Bedroom", m3: 1.2, aka: "bed" },
  { id: "super-king-base", name: "Super king bed base or frame", room: "Bedroom", m3: 1.8, aka: "bed" },
  { id: "headboard", name: "Headboard", room: "Bedroom", m3: 0.3, aka: "bed" },
  { id: "bunk-beds", name: "Bunk beds", room: "Bedroom", m3: 1.5, aka: "bed kids" },
  { id: "bedside", name: "Bedside table", room: "Bedroom", m3: 0.2, aka: "nightstand cabinet" },
  { id: "drawers", name: "Chest of drawers", room: "Bedroom", m3: 0.6, aka: "dresser lowboy" },
  { id: "tallboy", name: "Tallboy", room: "Bedroom", m3: 0.7, aka: "drawers" },
  { id: "dressing-table", name: "Dressing table", room: "Bedroom", m3: 0.6, aka: "vanity" },
  { id: "wardrobe", name: "Wardrobe, single", room: "Bedroom", m3: 1.5, aka: "closet armoire" },
  { id: "wardrobe-double", name: "Wardrobe, double", room: "Bedroom", m3: 2.2, heavy: H, aka: "closet armoire" },
  { id: "bedroom-bench", name: "Bedroom bench or ottoman", room: "Bedroom", m3: 0.4 },
  { id: "mirror-full", name: "Full-length mirror", room: "Bedroom", m3: 0.1 },
  { id: "lamp", name: "Lamp", room: "Bedroom", m3: 0.1, aka: "light" },

  // Living
  { id: "sofa-2", name: "Two-seat sofa", room: "Living", m3: 1.8, aka: "couch settee" },
  { id: "sofa-3", name: "Three-seat sofa", room: "Living", m3: 2.5, aka: "couch settee" },
  { id: "sofa-4", name: "Four-seat sofa", room: "Living", m3: 3.0, aka: "couch settee" },
  { id: "sofa-corner", name: "Corner or L-shaped sofa", room: "Living", m3: 3.5, aka: "couch modular sectional" },
  { id: "armchair", name: "Armchair", room: "Living", m3: 0.8, aka: "chair" },
  { id: "recliner", name: "Recliner", room: "Living", m3: 1.0, aka: "chair lazboy la-z-boy" },
  { id: "footstool", name: "Footstool or pouffe", room: "Living", m3: 0.2, aka: "ottoman" },
  { id: "coffee-table", name: "Coffee table", room: "Living", m3: 0.3 },
  { id: "side-table", name: "Side table", room: "Living", m3: 0.15 },
  { id: "tv", name: "TV, up to 43 inch", room: "Living", m3: 0.2, aka: "television telly" },
  { id: "tv-55", name: "TV, 50 to 55 inch", room: "Living", m3: 0.35, aka: "television telly" },
  { id: "tv-65", name: "TV, 65 inch", room: "Living", m3: 0.5, aka: "television telly" },
  { id: "tv-75", name: "TV, 75 inch or bigger", room: "Living", m3: 0.7, aka: "television telly" },
  { id: "tv-unit", name: "TV unit", room: "Living", m3: 0.5, aka: "entertainment stand cabinet" },
  { id: "bookcase", name: "Bookcase", room: "Living", m3: 0.6, aka: "bookshelf shelves" },
  { id: "display-cabinet", name: "Display cabinet", room: "Living", m3: 1.0, aka: "china cabinet glass" },
  { id: "rug", name: "Rug (rolled)", room: "Living", m3: 0.2, aka: "carpet mat" },
  { id: "floor-lamp", name: "Floor lamp", room: "Living", m3: 0.1, aka: "light" },
  { id: "cat-tower", name: "Cat tower", room: "Living", m3: 0.5, aka: "cat tree scratching pet" },
  { id: "dog-bed", name: "Dog bed or pet crate", room: "Living", m3: 0.3, aka: "pet cage" },
  { id: "fish-tank", name: "Fish tank (empty)", room: "Living", m3: 0.4, aka: "aquarium" },

  // Dining
  { id: "dining-table", name: "Dining table, 4 to 6 seat", room: "Dining", m3: 1.2 },
  { id: "dining-table-large", name: "Dining table, 8 seat or bigger", room: "Dining", m3: 1.8, heavy: H },
  { id: "chair", name: "Dining chair", room: "Dining", m3: 0.2, aka: "chair" },
  { id: "bar-stool", name: "Bar stool", room: "Dining", m3: 0.15, aka: "stool chair" },
  { id: "sideboard", name: "Sideboard or buffet", room: "Dining", m3: 0.9, aka: "cabinet hutch" },

  // Kitchen
  { id: "fridge-bar", name: "Bar fridge or small fridge (under 150 L)", room: "Kitchen", m3: 0.3, aka: "fridge mini" },
  { id: "fridge", name: "Fridge freezer, standard (up to 400 L)", room: "Kitchen", m3: 1.0, heavy: H, aka: "fridge refrigerator" },
  { id: "fridge-large", name: "Large fridge freezer (400 to 600 L)", room: "Kitchen", m3: 1.4, heavy: H, aka: "fridge refrigerator" },
  { id: "fridge-double", name: "Double-door or French-door fridge (over 600 L)", room: "Kitchen", m3: 1.8, heavy: H, aka: "fridge refrigerator side by side" },
  { id: "freezer-upright", name: "Upright freezer", room: "Kitchen", m3: 0.9, heavy: H },
  { id: "freezer", name: "Chest freezer", room: "Kitchen", m3: 0.8, heavy: H },
  { id: "dishwasher", name: "Dishwasher", room: "Kitchen", m3: 0.5 },
  { id: "oven", name: "Freestanding oven or stove", room: "Kitchen", m3: 0.6, heavy: H, aka: "cooker range" },
  { id: "microwave", name: "Microwave", room: "Kitchen", m3: 0.1 },
  { id: "kitchen-table", name: "Kitchen table, small", room: "Kitchen", m3: 0.6, aka: "table" },
  { id: "kitchen-trolley", name: "Kitchen trolley or island on wheels", room: "Kitchen", m3: 0.5 },

  // Laundry
  { id: "washer", name: "Washing machine", room: "Laundry", m3: 0.6, heavy: H, aka: "washer" },
  { id: "dryer", name: "Clothes dryer", room: "Laundry", m3: 0.5, aka: "tumble dryer" },
  { id: "ironing-board", name: "Ironing board", room: "Laundry", m3: 0.1 },
  { id: "clothes-rack", name: "Clothes airer or rack", room: "Laundry", m3: 0.1, aka: "drying rack" },

  // Bathroom
  { id: "bathroom-cabinet", name: "Bathroom cabinet", room: "Bathroom", m3: 0.3 },
  { id: "mirror", name: "Mirror", room: "Bathroom", m3: 0.1 },
  { id: "bathroom-shelf", name: "Bathroom shelf or storage unit", room: "Bathroom", m3: 0.2 },

  // Kids
  { id: "cot", name: "Cot", room: "Kids", m3: 0.6, aka: "crib baby" },
  { id: "change-table", name: "Change table", room: "Kids", m3: 0.4, aka: "baby" },
  { id: "high-chair", name: "High chair", room: "Kids", m3: 0.2, aka: "baby" },
  { id: "pram", name: "Pram or stroller", room: "Kids", m3: 0.3, aka: "pushchair buggy baby" },
  { id: "toy-box", name: "Toy box", room: "Kids", m3: 0.3, aka: "toys" },
  { id: "kids-bike", name: "Kids' bike or scooter", room: "Kids", m3: 0.3, aka: "bicycle" },

  // Office
  { id: "desk", name: "Desk", room: "Office", m3: 0.8 },
  { id: "office-chair", name: "Office chair", room: "Office", m3: 0.3, aka: "chair" },
  { id: "filing-cabinet", name: "Filing cabinet", room: "Office", m3: 0.5, heavy: H },
  { id: "drawer-unit", name: "Drawer unit", room: "Office", m3: 0.2, aka: "pedestal" },
  { id: "computer", name: "Computer and monitor", room: "Office", m3: 0.2, aka: "pc screen" },
  { id: "printer", name: "Desk printer", room: "Office", m3: 0.1 },
  { id: "printer-large", name: "Large floor printer or copier", room: "Office", m3: 1.0, heavy: H, aka: "photocopier" },
  { id: "meeting-table", name: "Meeting table", room: "Office", m3: 1.5, aka: "boardroom table" },

  // Garage and outdoor
  { id: "bike", name: "Bike", room: "Garage and outdoor", m3: 0.5, aka: "bicycle ebike" },
  { id: "mower", name: "Lawn mower", room: "Garage and outdoor", m3: 0.4, aka: "lawnmower" },
  { id: "bbq", name: "BBQ", room: "Garage and outdoor", m3: 0.6, aka: "barbecue grill" },
  { id: "outdoor-table", name: "Outdoor table", room: "Garage and outdoor", m3: 0.8, aka: "garden patio" },
  { id: "outdoor-chair", name: "Outdoor chair", room: "Garage and outdoor", m3: 0.2, aka: "garden patio" },
  { id: "garden-bench", name: "Garden bench", room: "Garage and outdoor", m3: 0.5, aka: "outdoor seat" },
  { id: "outdoor-sofa", name: "Outdoor lounge or corner sofa", room: "Garage and outdoor", m3: 2.5, aka: "garden patio couch" },
  { id: "umbrella", name: "Outdoor umbrella or parasol", room: "Garage and outdoor", m3: 0.2, aka: "sun shade" },
  { id: "pot-plant", name: "Pot plant, large", room: "Garage and outdoor", m3: 0.2, aka: "planter" },
  { id: "dog-kennel", name: "Dog kennel", room: "Garage and outdoor", m3: 0.6, aka: "pet house" },
  { id: "trampoline-small", name: "Trampoline, up to 8 ft (taken apart)", room: "Garage and outdoor", m3: 0.8 },
  { id: "trampoline-large", name: "Trampoline, 10 ft or bigger (taken apart)", room: "Garage and outdoor", m3: 1.5 },
  { id: "wheelbarrow", name: "Wheelbarrow", room: "Garage and outdoor", m3: 0.3 },
  { id: "ladder", name: "Ladder", room: "Garage and outdoor", m3: 0.3 },
  { id: "toolbox", name: "Toolbox", room: "Garage and outdoor", m3: 0.2, aka: "tools" },
  { id: "tool-chest", name: "Tool chest or cabinet on wheels", room: "Garage and outdoor", m3: 0.8, heavy: H, aka: "tools" },
  { id: "workbench", name: "Workbench", room: "Garage and outdoor", m3: 1.0 },
  { id: "garage-shelving", name: "Garage shelving unit", room: "Garage and outdoor", m3: 0.5, aka: "racking shelves" },
  { id: "kayak", name: "Kayak or surfboard", room: "Garage and outdoor", m3: 0.6, aka: "canoe paddleboard sup" },
  { id: "golf-clubs", name: "Golf clubs", room: "Garage and outdoor", m3: 0.2, aka: "golf bag" },
  { id: "treadmill", name: "Treadmill", room: "Garage and outdoor", m3: 1.0, heavy: H, aka: "gym exercise running" },
  { id: "exercise-bike", name: "Exercise bike or rower", room: "Garage and outdoor", m3: 0.6, aka: "gym spin" },
  { id: "weights-bench", name: "Weights bench", room: "Garage and outdoor", m3: 0.6, aka: "gym" },
  { id: "gym-weights", name: "Weights and plates (per set)", room: "Garage and outdoor", m3: 0.2, heavy: H, aka: "gym dumbbells" },
  { id: "motorbike", name: "Motorbike or quad bike", room: "Garage and outdoor", m3: 2.0, heavy: H, aka: "motorcycle atv scooter" },

  // Boxes and bags
  { id: "box", name: "Moving box", room: "Boxes and bags", m3: 0.1, aka: "carton" },
  { id: "box-large", name: "Large box or tub", room: "Boxes and bags", m3: 0.15, aka: "container bin" },
  { id: "box-wardrobe", name: "Wardrobe box", room: "Boxes and bags", m3: 0.3, aka: "hanging" },
  { id: "suitcase", name: "Suitcase", room: "Boxes and bags", m3: 0.15, aka: "luggage" },
  { id: "bag", name: "Bag or holdall", room: "Boxes and bags", m3: 0.1, aka: "duffel" },

  // Commercial fridges
  { id: "comm-fridge-under", name: "Under-bench commercial fridge", room: "Commercial", m3: 0.8, heavy: H, aka: "fridge chiller" },
  { id: "comm-fridge-1", name: "Commercial fridge, single glass door", room: "Commercial", m3: 1.5, heavy: H, aka: "fridge chiller display" },
  { id: "comm-fridge-2", name: "Commercial fridge, double glass door", room: "Commercial", m3: 2.5, heavy: H, aka: "fridge chiller display" },
  { id: "comm-fridge-3", name: "Commercial fridge, triple glass door", room: "Commercial", m3: 3.5, heavy: H, aka: "fridge chiller display" },
  { id: "comm-freezer", name: "Commercial chest or display freezer", room: "Commercial", m3: 1.8, heavy: H, aka: "freezer" },

  // Special handling
  { id: "piano", name: "Upright piano", room: "Special", m3: 1.5, heavy: H },
  { id: "safe", name: "Safe", room: "Special", m3: 0.3, heavy: H, aka: "gun safe" },
  { id: "pool-table", name: "Pool table", room: "Special", m3: 2.5, heavy: H, aka: "billiards snooker" },
  { id: "artwork", name: "Large painting or framed mirror", room: "Special", m3: 0.2, aka: "art picture fragile" },
];

export const rooms: string[] = ROOMS.filter((r) => catalog.some((c) => c.room === r));

/** Items matching a search, across all rooms. Matches the name, the room and other common words (couch, telly, crib…). */
export function searchCatalog(query: string): CatalogItem[] {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return catalog;
  return catalog.filter((c) => {
    const hay = `${c.name} ${c.room} ${c.aka ?? ""}`.toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}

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
