/**
 * Works out from the address text whether a trip leaves the greater Christchurch area, where the online prices apply.
 * Address suggestions always end in a town, so this covers every picked address. A typed address with no town we know
 * counts as "unknown": the customer still sees the price and the office is told to check the distance.
 */
const LOCAL = [
  "christchurch", "rolleston", "lincoln", "prebbleton", "west melton", "templeton", "tai tapu", "springston", "burnham", "halswell",
  "hornby", "wigram", "lyttelton", "diamond harbour", "governors bay", "kaiapoi", "rangiora", "woodend", "pegasus", "ravenswood",
  "waikuku", "waikuku beach", "pines beach", "kairaki", "ohoka", "mandeville", "mandeville north", "tuahiwi", "swannanoa", "fernside", "kirwee", "aylesbury",
];
const SOUTH = [
  "ashburton", "timaru", "geraldine", "temuka", "pleasant point", "waimate", "methven", "rakaia", "akaroa", "little river", "leeston", "southbridge", "dunsandel",
  "darfield", "oxford", "amberley", "waipara", "hanmer springs", "culverden", "cheviot", "kaikoura", "twizel", "tekapo", "lake tekapo", "fairlie", "mount cook", "arthurs pass",
  "oamaru", "dunedin", "mosgiel", "port chalmers", "milton", "balclutha", "palmerston", "invercargill", "bluff", "gore", "winton", "riverton", "te anau", "lumsden",
  "queenstown", "frankton", "arrowtown", "wanaka", "cromwell", "alexandra", "clyde", "roxburgh", "ranfurly",
  "greymouth", "hokitika", "westport", "reefton", "franz josef", "fox glacier", "murchison",
  "nelson", "stoke", "motueka", "mapua", "wakefield", "brightwater", "takaka", "collingwood", "blenheim", "picton", "renwick", "seddon", "havelock",
];
const NORTH = [
  "auckland", "manukau", "north shore", "waitakere", "papakura", "pukekohe", "drury", "waiuku", "orewa", "whangaparaoa", "warkworth", "wellsford", "waiheke island", "waiheke",
  "whangarei", "kerikeri", "paihia", "kaitaia", "kaikohe", "dargaville", "mangawhai", "russell", "opua",
  "hamilton", "cambridge", "te awamutu", "huntly", "ngaruawahia", "raglan", "morrinsville", "matamata", "te aroha", "thames", "coromandel", "whitianga", "whangamata", "paeroa", "waihi",
  "tokoroa", "putaruru", "te kuiti", "otorohanga", "pokeno", "tuakau",
  "tauranga", "mount maunganui", "papamoa", "papamoa beach", "te puke", "katikati", "whakatane", "opotiki", "kawerau", "rotorua", "taupo", "turangi",
  "gisborne", "wairoa", "napier", "hastings", "havelock north", "waipukurau", "waipawa", "dannevirke",
  "new plymouth", "hawera", "stratford", "inglewood", "waitara", "whanganui", "wanganui", "taumarunui", "ohakune", "taihape", "marton", "bulls",
  "palmerston north", "feilding", "levin", "foxton", "shannon", "otaki", "pahiatua", "woodville",
  "wellington", "lower hutt", "upper hutt", "porirua", "paraparaumu", "waikanae", "raumati", "paekakariki", "petone", "wainuiomata", "masterton", "carterton", "greytown", "featherston", "martinborough",
];
type Area = "local" | "south" | "north";
const PLACES: [string, Area][] = [
  ...LOCAL.map((p): [string, Area] => [p, "local"]), ...SOUTH.map((p): [string, Area] => [p, "south"]), ...NORTH.map((p): [string, Area] => [p, "north"]),
].sort((a, b) => b[0].length - a[0].length) as [string, Area][]; // longest first, so "palmerston north" beats "palmerston"

export function areaOf(address: string): Area | null {
  const parts = address.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().split(/[,\n]/)
    .map((p) => p.replace(/[^a-z\s]/g, " ").replace(/\b(new zealand|nz)\b/g, " ").replace(/\s+/g, " ").trim()).filter(Boolean);
  // Read from the end: the town comes last, and a street or suburb can share another town's name.
  for (const part of parts.reverse()) {
    const hit = PLACES.find(([p]) => part === p || part.endsWith(` ${p}`));
    if (hit) return hit[1];
  }
  return null;
}

export type Trip = { far: boolean; interIsland: boolean; unknown: boolean };
export function tripType(addresses: string[]): Trip {
  const areas = addresses.filter((a) => a.trim()).map(areaOf);
  const interIsland = areas.includes("north"); // the trucks are based in Christchurch
  const far = interIsland || areas.includes("south");
  return { far, interIsland, unknown: !far && areas.includes(null) };
}
