import { colors, blank, tone } from "./model.js";
export const clean = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
export const available = (items) => items.filter((i) => i.status === "clean");
export const compatible = (a, b) =>
  !a.incompatible_with.includes(b.id) &&
  !b.incompatible_with.includes(a.id) &&
  !(a.pattern !== "solid" && b.pattern !== "solid" && a.pattern !== b.pattern);
export function context(text) {
  let t = clean(text);
  let [event, title, level] =
    /bureau|reunion|travail|entretien|profession|client/.test(t)
      ? ["office", "Au bureau", 4]
      : /diner|soiree|mariage|restaurant|chic|rendez-vous|date|habille/.test(t)
        ? ["dinner", "Un soir en ville", 4]
        : /voyage|avion|train|vacances|sejour/.test(t)
          ? ["travel", "En voyage", 2]
          : ["casual_outing", "En ville", 2];
  if (/decontract|casual|detendu/.test(t)) level = 2;
  if (/formel|mariage/.test(t)) level = 5;
  const temp = Number(t.match(/(-?\d+)\s*°/)?.[1] ?? 19);
  const season =
    /hiver|froid|neige/.test(t) || temp < 12
      ? "winter"
      : /ete\b|soleil|chaud|plage/.test(t) || temp >= 24
        ? "summer"
        : /automne/.test(t)
          ? "autumn"
          : /printemps/.test(t)
            ? "spring"
            : "";
  return { event, title, level, season };
}
export function generate(items, text, fixed = "", offset = 0) {
  const { event, title, level, season } = context(text),
    q = clean(text);
  const pool = available(items),
    anchor = pool.find((i) => i.id === fixed);
  if (fixed && !anchor) return;
  const score = (i) =>
    (i.occasions.includes(event) ? 5 : 0) -
    Math.abs(level - i.formality) * 2 +
    (season && i.seasons.includes(season) ? 4 : 0) +
    (season === "winter"
      ? i.warmth_level
      : season === "summer"
        ? -i.warmth_level
        : 0) +
    (q.includes(clean(colors[i.colors.primary])) ? 10 : 0) +
    (q.includes("rayure") && i.pattern === "striped" ? 8 : 0) +
    (q.includes("pluie") && i.weather_tags.includes("rain") ? 6 : 0) -
    Math.min(i.wear_count, 10) * 0.1;
  let sets = [{ list: [], rank: 0 }];
  for (const cat of new Set(
    [
      anchor?.category,
      "tops",
      "bottoms",
      "shoes",
      "outerwear",
      "accessories",
    ].filter(Boolean),
  )) {
    if (
      anchor?.category !== cat &&
      cat === "outerwear" &&
      (season === "summer" || q.includes("sans veste"))
    )
      continue;
    const choices =
      anchor?.category === cat
        ? [anchor]
        : pool.filter((i) => i.category === cat);
    if (!choices.length) continue;
    let next = [];
    for (const set of sets)
      for (const i of choices) {
        if (!set.list.every((x) => compatible(x, i))) continue;
        const bonus = set.list.reduce(
          (s, x) =>
            s +
            (x.colors.secondary.includes(i.colors.primary) ? 3 : 0) +
            (x.pair_well_with.includes(i.id) || i.pair_well_with.includes(x.id)
              ? 5
              : 0),
          0,
        );
        next.push({
          list: [...set.list, i],
          rank: set.rank + score(i) + bonus,
        });
      }
    if (next.length) sets = next.sort((a, b) => b.rank - a.rank).slice(0, 100);
  }
  if (!sets[0].list.length) return;
  const list = sets[offset % sets.length].list;
  return { title, context: text, ids: list.map((i) => i.id) };
}
export function advice(list, text) {
  const top = list.find((i) => i.category === "tops"),
    bottom = list.find((i) => i.category === "bottoms");
  const { level, season } = context(text);
  let why =
    top && bottom
      ? top.colors.secondary.includes(bottom.colors.primary)
        ? "Le pantalon reprend la couleur des rayures et donne une continuité à la silhouette."
        : top.pattern === "striped" && bottom.pattern === "solid"
          ? "Les rayures verticales allongent la silhouette. Le pantalon uni laisse le motif ressortir."
          : top.colors.primary === bottom.colors.primary
            ? "Les deux pièces de même couleur créent une ligne continue."
            : "Le duo " +
              colors[top.colors.primary].toLowerCase() +
              " et " +
              colors[bottom.colors.primary].toLowerCase() +
              " sépare visuellement le haut du bas et marque la taille."
      : "Ajoute un haut et un bas disponibles pour compléter cette sélection.";
  if (season === "winter" && !list.some((i) => i.category === "outerwear"))
    why += " Par temps froid, prévois aussi un manteau.";
  let tip =
    top?.sub_category === "shirt"
      ? level >= 4
        ? "Rentre la chemise dans le pantalon et laisse uniquement le premier bouton ouvert."
        : "Laisse le col ouvert et rentre seulement le devant de la chemise pour souligner la taille."
      : "Garde un seul point fort et limite les accessoires pour laisser respirer la silhouette.";
  return { why, tip };
}
export function suggestions(items) {
  let pool = available(items),
    get = (c) => pool.filter((i) => i.category === c);
  const ideas = [
    [
      "shoes",
      "sneakers",
      "white",
      "Baskets blanches",
      "Le blanc fait écho aux hauts clairs et allège les pantalons foncés.",
    ],
    [
      "outerwear",
      "jacket",
      "navy",
      "Blazer marine",
      "Sa teinte sobre encadre les imprimés et structure les chemises.",
    ],
    [
      "accessories",
      "belt",
      "brown",
      "Ceinture marron",
      "Elle marque la taille et rappelle les tons chauds.",
    ],
    [
      "tops",
      "tee",
      "white",
      "T-shirt blanc",
      "Une base unie à porter seule ou sous une veste.",
    ],
    [
      "bottoms",
      "jeans",
      "blue",
      "Jean bleu",
      "Une alternative décontractée aux pantalons habillés.",
    ],
    [
      "shoes",
      "dress",
      "brown",
      "Mocassins marron",
      "Une finition habillée pour les sorties et le bureau.",
    ],
  ];
  return ideas
    .filter(([c, t]) => !items.some((i) => i.sub_category === t))
    .map(([c, t, color, name, why]) => {
      let item = { ...blank(), category: c, colors: tone(color) };
      let tops = c === "tops" ? [item] : get("tops"),
        bottoms = c === "bottoms" ? [item] : get("bottoms");
      let count = tops.reduce(
        (s, x) =>
          s +
          bottoms.filter(
            (y) =>
              compatible(x, y) &&
              [x, y].every(
                (i) =>
                  compatible(i, item) &&
                  (i.colors.is_neutral || item.colors.is_neutral),
              ),
          ).length,
        0,
      );
      return { name, why, count, missing: !get(c).length };
    })
    .sort((a, b) => b.count - a.count || b.missing - a.missing);
}
