import { z } from "zod";
export const cats = {
  outerwear: "Manteaux & vestes",
  tops: "Hauts",
  bottoms: "Bas",
  shoes: "Chaussures",
  accessories: "Accessoires",
};
export const types = {
  outerwear: {
    jacket: "Vestes légères",
    coat: "Manteaux",
    overshirt: "Surchemises",
  },
  tops: { shirt: "Chemises", tee: "T-shirts", knit: "Pulls", polo: "Polos" },
  bottoms: {
    trousers: "Pantalons",
    jeans: "Jeans",
    shorts: "Shorts",
    skirt: "Jupes",
  },
  shoes: {
    sneakers: "Baskets",
    dress: "Souliers",
    boots: "Bottes",
    sandals: "Sandales",
  },
  accessories: { belt: "Ceintures", bag: "Sacs", other: "Autres accessoires" },
};
export const names = Object.assign({}, ...Object.values(types));
export const colors = {
  blue: "Bleu",
  white: "Blanc",
  cream: "Écru",
  black: "Noir",
  brown: "Marron",
  grey: "Gris",
  navy: "Marine",
  beige: "Beige",
  caramel: "Caramel",
  green: "Vert",
  pink: "Rose",
  red: "Rouge",
  yellow: "Jaune",
  orange: "Orange",
  purple: "Violet",
  other: "Multicolore",
};
export const palette = [
  "#465c91",
  "#fff",
  "#ede4d4",
  "#29292a",
  "#50382b",
  "#898988",
  "#1f2940",
  "#c7b598",
  "#a66334",
  "#506949",
  "#efaebd",
  "#a32f2f",
  "#f0c84d",
  "#db793a",
  "#845899",
  "#aaa",
];
export const seasons = {
  spring: "Printemps",
  summer: "Été",
  autumn: "Automne",
  winter: "Hiver",
};
export const fabrics = {
  cotton: "Coton",
  linen: "Lin",
  wool: "Laine",
  leather: "Cuir",
  polyester: "Polyester",
  silk: "Soie",
  viscose: "Viscose",
  cashmere: "Cachemire",
  other: "Autre",
};
export const fits = {
  regular: "Droite",
  relaxed: "Ample",
  slim: "Ajustée",
  oversized: "Oversize",
  unknown: "À préciser",
};
export const styles = {
  casual: "Décontracté",
  smart: "Chic décontracté",
  formal: "Habillé",
  workwear: "Workwear",
  sport: "Sport",
};
export const states = {
  unknown: "À préciser",
  new: "Neuf",
  good: "Bon état",
  worn: "Usé",
};
export const status = {
  clean: "Disponible",
  laundry: "Au lavage",
  repair: "À réparer",
};
export const patterns = {
  solid: "Uni",
  striped: "Rayé",
  checked: "Carreaux",
  print: "Imprimé",
};
export const roles = {
  outerwear: "outer",
  tops: "base",
  bottoms: "bottom",
  shoes: "footwear",
  accessories: "accessory",
};
export const shots = {
  raw_front: "Face",
  studio_flatlay: "Studio",
  label: "Étiquette",
  detail: "Dos ou détail",
};
const S = z.string(),
  ID = S.regex(/^[\w-]+$/),
  E = (o) => z.enum(Object.keys(o)),
  L = (o) => z.array(E(o)),
  ids = z.array(ID),
  scale = z.int().min(1).max(5),
  date = z.iso.date();
const path = S.regex(/^images\/[\w-]+\.webp$/).nullable();
const item = z
  .strictObject({
    id: ID,
    name: S.trim().min(1),
    description: S,
    brand: S,
    size: S,
    category: E(cats),
    sub_category: E(names),
    layer_role: z.enum(Object.values(roles)),
    colors: z.strictObject({
      primary: E(colors),
      secondary: L(colors),
      tone_temp: z.enum(["warm", "cool", "neutral"]),
      is_neutral: z.boolean(),
    }),
    pattern: E(patterns),
    fit: E(fits),
    materials: z.array(
      z.strictObject({
        name: E(fabrics),
        pct: z.number().min(0).max(100).nullable(),
      }),
    ),
    fabric_texture: z.enum([
      "unknown",
      "smooth",
      "corduroy",
      "denim",
      "knit",
      "woven",
    ]),
    weight: z.enum(["light", "medium", "heavy"]),
    warmth_level: scale,
    weather_tags: z.array(z.enum(["rain", "cold", "hot"])),
    styles: L(styles),
    occasions: z.array(z.enum(["office", "casual_outing", "travel", "dinner"])),
    formality: scale,
    seasons: L(seasons),
    statement_level: z.enum(["basic", "statement"]),
    condition: E(states),
    status: E(status),
    wear_count: z.int().nonnegative(),
    last_worn: date.nullable(),
    price_eur: z.number().nonnegative().nullable(),
    purchase_date: date.nullable(),
    pair_well_with: ids,
    incompatible_with: ids,
    images: z.strictObject(
      Object.fromEntries(Object.keys(shots).map((k) => [k, path])),
    ),
    notes: S,
  })
  .refine(
    (i) =>
      types[i.category][i.sub_category] &&
      roles[i.category] === i.layer_role &&
      !!(i.images.raw_front || i.images.studio_flatlay),
  );
const look = z.strictObject({ title: S, ids: ids.min(1), context: S });
export const schema = z
  .strictObject({
    items: z.array(item),
    favorites: ids,
    looks: z.array(look),
    trips: z.array(
      z.strictObject({
        place: S,
        start: date,
        days: z.array(look).min(1).max(60),
        packed: ids,
      }),
    ),
  })
  .refine((d) => {
    const valid = new Set(d.items.map((i) => i.id));
    return (
      valid.size === d.items.length &&
      [
        ...d.favorites,
        ...d.looks.flatMap((l) => l.ids),
        ...d.trips.flatMap((t) => [
          ...t.packed,
          ...t.days.flatMap((l) => l.ids),
        ]),
      ].every((id) => valid.has(id))
    );
  });
export function tone(primary, second = "") {
  const warm = [
    "brown",
    "beige",
    "caramel",
    "orange",
    "yellow",
    "cream",
    "red",
  ].includes(primary);
  return {
    primary,
    secondary: second ? [second] : [],
    tone_temp: warm
      ? "warm"
      : ["blue", "green", "navy", "purple"].includes(primary)
        ? "cool"
        : "neutral",
    is_neutral: [
      "black",
      "white",
      "navy",
      "brown",
      "grey",
      "beige",
      "cream",
    ].includes(primary),
  };
}
export function blank() {
  return {
    id: crypto.randomUUID(),
    name: "",
    brand: "",
    description: "",
    size: "",
    category: "tops",
    sub_category: "shirt",
    layer_role: "base",
    colors: tone("white"),
    pattern: "solid",
    fit: "unknown",
    materials: [],
    fabric_texture: "unknown",
    weight: "medium",
    warmth_level: 3,
    weather_tags: [],
    styles: ["casual"],
    occasions: ["casual_outing", "travel"],
    formality: 2,
    seasons: Object.keys(seasons),
    statement_level: "basic",
    condition: "unknown",
    status: "clean",
    wear_count: 0,
    last_worn: null,
    price_eur: null,
    purchase_date: null,
    pair_well_with: [],
    incompatible_with: [],
    images: {
      studio_flatlay: null,
      raw_front: null,
      label: null,
      detail: null,
    },
    notes: "",
  };
}
export function initial() {
  const items = [
    [
      0,
      "Chemise à rayures bleues",
      "De larges rayures verticales bleues sur fond blanc, un col souple et des manches courtes. À porter ouverte au col avec le pantalon anthracite.",
      "blue",
      "white",
      "casual",
    ],
    [
      1,
      "Chemise à fines rayures",
      "De fines lignes brunes sur une base écrue. Le col ouvert et la coupe ample se marient bien avec le pantalon chocolat.",
      "cream",
      "brown",
      "smart",
    ],
    [
      4,
      "Chemise blanche",
      "Une chemise unie à manches courtes et à col pointu. Sa ligne épurée souligne la taille d’un pantalon à pinces.",
      "white",
      "",
      "smart",
    ],
    [
      2,
      "Pantalon anthracite",
      "Une ligne droite et un pli marqué sur la jambe. Sa teinte presque noire contraste avec les chemises claires.",
      "black",
      "",
      "formal",
    ],
    [
      3,
      "Pantalon à pinces chocolat",
      "Des pinces à la taille et une jambe légèrement fuselée. Sa nuance profonde rappelle les rayures brunes de la chemise écrue.",
      "brown",
      "",
      "smart",
    ],
  ].map(([n, name, description, c, s, style], ix) => {
    let top = ix < 3;
    let i = {
      ...blank(),
      id: "item_" + n,
      name,
      description,
      brand: s ? "H&M" : "",
      category: top ? "tops" : "bottoms",
      sub_category: top ? "shirt" : "trousers",
      layer_role: top ? "base" : "bottom",
      fit: s ? "relaxed" : "regular",
      colors: tone(c, s),
      pattern: s ? "striped" : "solid",
      styles: [style],
      seasons: top ? ["spring", "summer"] : Object.keys(seasons),
      weight: top ? "light" : "medium",
      warmth_level: top ? 1 : 3,
      formality: [2, 3, 4, 4, 3][ix],
      occasions: [
        ["travel", "casual_outing"],
        ["travel", "dinner", "casual_outing"],
        ["office", "dinner"],
        ["office", "dinner"],
        ["travel", "casual_outing", "dinner"],
      ][ix],
    };
    i.images.studio_flatlay = "images/item" + n + ".webp";
    return i;
  });
  return { items, looks: [], favorites: [], trips: [] };
}
