import "./style.css";
import {
  createIcons,
  Heart,
  Search,
  Settings,
  Plus,
  Sparkles,
  LayoutGrid,
  List,
  SlidersHorizontal,
  X,
  Shirt,
  ChartNoAxesColumn,
  Briefcase,
  ArrowRight,
  Download,
  Upload,
  Trash2,
  Pencil,
  RefreshCw,
  Check,
  Bookmark,
  CalendarDays,
  ChevronDown,
  ChevronUp,
} from "lucide";
import {
  cats,
  types,
  names,
  colors,
  palette,
  seasons,
  fabrics,
  fits,
  styles,
  states,
  status,
  patterns,
  roles,
  shots,
  blank,
  tone,
} from "./model.js";
import { open, save, src, compress, backup, restore } from "./storage";
import {
  generate,
  context,
  clean,
  advice,
  suggestions,
  available,
} from "./engine";
const $ = (q) => document.querySelector(q),
  main = $("main"),
  dialog = $("dialog");
const icons = () =>
  createIcons({
    icons: {
      Heart,
      Search,
      Settings,
      Plus,
      Sparkles,
      LayoutGrid,
      List,
      SlidersHorizontal,
      X,
      Shirt,
      ChartNoAxesColumn,
      Briefcase,
      ArrowRight,
      Download,
      Upload,
      Trash2,
      Pencil,
      RefreshCw,
      Check,
      Bookmark,
      CalendarDays,
      ChevronDown,
      ChevronUp,
    },
  });
const esc = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const icon = (n) => (n ? `<i data-lucide="${n}"></i>` : "");
const btn = (a, t = "", ic = "", cls = "", label = "") =>
  `<button type="button" class="${cls}" data-a="${a}" ${label ? `aria-label="${esc(label)}" title="${esc(label)}"` : ""}>${icon(ic)}${t}</button>`;
const submit = (t, ic = "") =>
  `<button class="primary">${icon(ic)}${t}</button>`;
const opts = (o, v, empty) =>
  (empty ? `<option value="">${empty}</option>` : "") +
  Object.entries(o)
    .map(
      ([k, t]) =>
        `<option value="${k}" ${k === v ? "selected" : ""}>${esc(t)}</option>`,
    )
    .join("");
const select = (n, t, o, v, empty) =>
  `<label>${t}<select name="${n}">${opts(o, v, empty)}</select></label>`;
const input = (n, t, v = "", attr = "") =>
  `<label>${t}<input name="${n}" value="${esc(v)}" ${attr}></label>`;
const map = (l, f) => l.map(f).join("");
const find = (id) => d.items.find((i) => i.id === id);
const today = () => new Date().toLocaleDateString("sv-SE");
const nav = ["Dressing", "Tenues", "Valise", "Analyse"];
let d,
  page = 0,
  cat = "",
  query = "",
  filters = {},
  favorites = false,
  list = false,
  folded = new Set(),
  look = null,
  fixed = "",
  phrase = "",
  offset = 0,
  trip = 0,
  timer;
function toast(t) {
  $("#toast").textContent = t;
  clearTimeout(timer);
  timer = setTimeout(() => ($("#toast").textContent = ""), 3200);
}
function modal(html, cls = "") {
  dialog.className = cls;
  dialog.innerHTML = btn("close", "", "x", "close", "Fermer") + html;
  icons();
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
function go(p) {
  page = +p;
  dialog.close();
  render();
  scrollTo(0, 0);
}
function render() {
  $("header").innerHTML = `<div class="wrap bar">
<button data-a="home" class="brand"><svg viewBox="0 0 42 36" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M16.5 9a4.5 4.5 0 1 1 6 4.2Q21 14 21 16L2 28q-1 2 1.5 2h35q2.5 0 1.5-2L21 16"/></svg>Vestiaire</button>
<nav>${map(nav, (n, j) => btn("go:" + j, n, ["shirt", "sparkles", "briefcase", "chart-no-axes-column"][j], j === page ? "active" : ""))}</nav>
<div class="tools">${btn("search", "", "search", "", "Rechercher")}${btn("hearts", "", "heart", favorites && !page ? "on" : "", "Favoris")}<span></span>${btn("settings", "", "settings", "", "Réglages et sauvegarde")}</div></div>`;
  main.innerHTML = [catalog, outfits, trips, analysis][page]();
  icons();
}
const heading = (title, actions = "") =>
  `<div class="heading"><h1>${title}</h1><div class="actions">${actions}</div></div>`;
const add = () => btn("add", "Ajouter une pièce", "plus", "primary");
const matching = () =>
  d.items.filter(
    (i) =>
      (!favorites || d.favorites.includes(i.id)) &&
      (!query ||
        clean(
          [
            i.name,
            i.brand,
            i.description,
            colors[i.colors.primary],
            names[i.sub_category],
          ].join(" "),
        ).includes(clean(query))) &&
      (!filters.color ||
        [i.colors.primary, ...i.colors.secondary].includes(filters.color)) &&
      (!filters.status || filters.status === i.status) &&
      (!filters.season || i.seasons.includes(filters.season)) &&
      (!filters.style || i.styles.includes(filters.style)),
  );
function catalog() {
  const items = matching(),
    l = Object.values(filters).filter(Boolean).length;
  const all = { "": "Tout", ...cats };
  return (
    heading(
      favorites ? "Mes favoris" : "Mon dressing",
      btn("make", "Créer une tenue", "sparkles", "outline") + add(),
    ) +
    `<div class="toolbar"><div class="tabs">${map(Object.keys(all), (k) => btn("cat:" + k, `${all[k]} <small>${items.filter((i) => !k || i.category === k).length}</small>`, "", cat === k ? "active" : ""))}</div>
<div class="tools">${btn("filters", '<span class="ft">Filtres' + (l ? " (" + l + ")" : "") + "</span>", "sliders-horizontal", "filter", "Filtres")}<span></span>${btn("grid", "", "layout-grid", list ? "dim" : "", "Grille")}${btn("list", "", "list", list ? "" : "dim", "Liste")}</div></div>` +
    (query || l || favorites
      ? `<div class="actions applied">${btn("reset", query ? "« " + esc(query) + " » · Tout effacer" : "Tout effacer", "x", "outline")}</div>`
      : "") +
    (map(Object.keys(names), (k) => {
      let group = items.filter(
        (i) => i.sub_category === k && (!cat || i.category === cat),
      );
      if (!group.length) return "";
      return `<section><button class="group" data-a="fold:${k}"><h2>${names[k]}</h2><small>${group.length}</small>${icon(folded.has(k) ? "chevron-down" : "chevron-up")}</button>${folded.has(k) ? "" : `<div class="${list ? "rows" : "grid"}">${map(group, card)}</div>`}</section>`;
    }) ||
      `<div class="empty"><h2>${favorites ? "Aucun favori ici" : "Aucune pièce ici"}</h2><p>${favorites ? "Utilise le cœur sur une fiche pour la retrouver ici." : "Ajoute une pièce ou consulte le reste du dressing."}</p>${btn("reset", "Voir tout le dressing", "arrow-right", "outline")}</div>`)
  );
}
const photo = (i) =>
  `<img src="${src(i.images.studio_flatlay || i.images.raw_front)}" alt="${esc(i.name)}">`;
const colorName = (i) =>
  [i.colors.primary, ...i.colors.secondary]
    .map((c, j) => (j ? colors[c].toLowerCase() : colors[c]))
    .join(" & ");
const swatch = (i) =>
  `<b style="background:${palette[Object.keys(colors).indexOf(i.colors.primary)]}"></b>${colorName(i)}`;
function heart(i) {
  const on = d.favorites.includes(i.id);
  return btn(
    "fav:" + i.id,
    "",
    "heart",
    "heart " + (on ? "on" : ""),
    on ? "Retirer des favoris" : "Ajouter aux favoris",
  );
}
function card(i) {
  return `<article><button class="product" data-a="detail:${i.id}"><div class="picture">${photo(i)}${i.status !== "clean" ? `<small>${status[i.status]}</small>` : ""}</div><div class="caption"><h3>${esc(i.name)}</h3><div class="color">${swatch(i)}${i.brand ? " <em>·</em> " + esc(i.brand) : ""}</div></div></button>${heart(i)}</article>`;
}
function detail(i) {
  let fields = {
    Marque: i.brand,
    Taille: i.size,
    Couleur: colorName(i),
    Matière: i.materials
      .map((m) => fabrics[m.name] + (m.pct ? " " + m.pct + " %" : ""))
      .join(", "),
    Type: names[i.sub_category],
    Motif: patterns[i.pattern],
    Style: i.styles.map((k) => styles[k]).join(", "),
    Saison:
      i.seasons.length === 4
        ? "Toutes"
        : i.seasons.map((k) => seasons[k]).join(", "),
    État: states[i.condition],
    Coupe: fits[i.fit],
    Statut: status[i.status],
    Ports: String(i.wear_count),
  };
  if (i.last_worn) fields["Dernier port"] = i.last_worn;
  if (i.price_eur !== null) fields["Prix"] = i.price_eur + " €";
  if (i.purchase_date) fields["Achat"] = i.purchase_date;
  modal(
    `<div class="detail"><div><div class="picture">${photo(i)}${heart(i)}</div>${Object.values(i.images).filter(Boolean).length > 1 ? `<div class="actions">${map(Object.keys(shots), (k) => (i.images[k] ? btn("shot:" + i.id + ":" + k, shots[k]) : ""))}</div>` : ""}</div>
<div><small>${cats[i.category]}</small><h2>${esc(i.name)}</h2><p>${esc(i.description)}</p><dl>${map(Object.entries(fields), ([k, v]) => `<dt>${k}</dt><dd>${esc(v || "À préciser")}</dd>`)}</dl><p>${esc(i.notes)}</p>
${i.status === "clean" ? btn("make:" + i.id, "Créer une tenue avec cette pièce", "sparkles", "primary") : ""}<div class="actions">${btn("edit:" + i.id, "Modifier", "pencil")}${btn("wear:" + i.id, "Porté aujourd’hui", "check")}${btn("delete:" + i.id, "", "trash-2", "", "Supprimer")}</div></div></div>`,
    "wide",
  );
}
function edit(i) {
  modal(`<h2>${find(i.id) ? "Modifier la pièce" : "Ajouter une pièce"}</h2>
<form id="edit" data-id="${i.id}">
${input("name", "Nom de la pièce", i.name, 'required maxlength="100"')}
<div class="pair">${map(Object.keys(shots), (k) => `<label>${shots[k]} ${k === "raw_front" && !find(i.id) ? "*" : i.images[k] ? "· Remplacer" : "· Facultatif"}<input type="file" accept="image/*" name="${k}" ${k === "raw_front" && !find(i.id) ? "required" : ""}></label>`)}</div>
<p>La photo de face est affichée par défaut. Ajoute un visuel studio déjà préparé pour le présenter à sa place.</p>
<label>Description<textarea name="description">${esc(i.description)}</textarea></label>
<div class="pair">${select("category", "Catégorie", cats, i.category)}${select("sub_category", "Type", types[i.category], i.sub_category)}
${input("brand", "Marque", i.brand)}${input("size", "Taille", i.size)}
${select("primary", "Couleur", colors, i.colors.primary)}${select("secondary", "Seconde couleur", colors, i.colors.secondary[0], "Aucune")}
${select("pattern", "Motif", patterns, i.pattern)}${select("fit", "Coupe", fits, i.fit)}
${select("material", "Matière principale", fabrics, i.materials[0]?.name, "À préciser")}${input("pct", "Proportion (%)", i.materials[0]?.pct, 'type="number" min="1" max="100"')}
${select("style", "Style", styles, i.styles[0])}${select("weight", "Épaisseur", { light: "Légère", medium: "Moyenne", heavy: "Épaisse" }, i.weight)}
${select("condition", "État", states, i.condition)}${select("status", "Disponibilité", status, i.status)}
${input("price_eur", "Prix (€)", i.price_eur, 'type="number" min="0" step=".01"')}${input("purchase_date", "Date d’achat", i.purchase_date, 'type="date"')}</div>
<small>Saisons</small><div class="actions">${map(Object.keys(seasons), (k) => `<label class="tick"><input type="checkbox" name="seasons" value="${k}" ${i.seasons.includes(k) ? "checked" : ""}>${seasons[k]}</label>`)}</div>
${input("notes", "Notes", i.notes)}${submit("Enregistrer", "check")}</form>`);
  $("select[name=category]").onchange = (e) =>
    ($("select[name=sub_category]").innerHTML = opts(types[e.target.value]));
}
async function saveItem(form, f, v) {
  const old = find(form.dataset.id),
    item = structuredClone(old || blank()),
    added = {};
  for (const k of Object.keys(shots))
    if (v[k].size) {
      const p = "images/" + crypto.randomUUID() + ".webp";
      added[p] = await compress(v[k]);
      item.images[k] = p;
      if (k === "raw_front" && !v.studio_flatlay.size)
        item.images.studio_flatlay = null;
    }
  for (const k of [
    "name",
    "brand",
    "size",
    "description",
    "category",
    "sub_category",
    "fit",
    "condition",
    "status",
    "weight",
    "pattern",
    "notes",
  ])
    item[k] = v[k].trim();
  if (!item.name) {
    form.querySelector("button.primary").disabled = false;
    return alert("Indique le nom de la pièce.");
  }
  item.layer_role = roles[item.category];
  item.colors = tone(v.primary, v.secondary);
  item.materials = v.material
    ? [{ name: v.material, pct: Number(v.pct) || null }]
    : [];
  item.seasons = f.getAll("seasons");
  if (!item.seasons.length) item.seasons = Object.keys(seasons);
  if (!old || old.styles[0] !== v.style) {
    item.styles = [v.style];
    item.formality = { smart: 3, casual: 2, formal: 5, sport: 1, workwear: 2 }[
      v.style
    ];
    item.occasions =
      item.formality >= 3 ? ["office", "dinner"] : ["casual_outing", "travel"];
  }
  item.warmth_level = { light: 1, medium: 3, heavy: 5 }[item.weight];
  item.price_eur = v.price_eur ? Number(v.price_eur) : null;
  item.purchase_date = v.purchase_date || null;
  if (old) Object.assign(old, item);
  else d.items.unshift(item);
  await save(d, added);
  reset();
  detail(item);
}

function mini(l) {
  return `<div class="mini">${map(l.ids, (id) => btn("detail:" + id, photo(find(id))))}</div>`;
}
function outfits() {
  return (
    heading("Mes tenues") +
    `<div class="panel"><form id="look"><label>Pour quelle occasion ?<textarea name="context" placeholder="Un dîner à Paris, chic mais décontracté, 22 °C…">${esc(phrase)}</textarea></label>
<div class="actions">${map(["Bureau", "Dîner", "Week-end", "Voyage", "Soirée chic"], (t) => btn("quick:" + t, t, "", "outline"))}</div>
${select("fixed", "Pièce de départ", Object.fromEntries(available(d.items).map((i) => [i.id, i.name])), fixed, "Au choix")}
${submit("Créer une tenue", "sparkles")}</form>
<div>${look ? result(look) : `<div class="empty">${icon("sparkles")}<h2>Une idée de tenue</h2><p>Décris ton programme ou choisis une occasion. Les suggestions utilisent les pièces disponibles de ton dressing.</p></div>`}</div></div>
<section><h2>Tenues enregistrées <small>${d.looks.length}</small></h2>
<div class="grid">${map(d.looks, (l, k) => `<div>${mini(l)}<h3>${esc(l.title)}</h3><p>${esc(l.context)}</p><div class="actions">${btn("load:" + k, "Revoir", "arrow-right")}${btn("remove:" + k, "", "trash-2", "", "Retirer la tenue")}</div></div>`)}</div></section>`
  );
}
function result(l) {
  const { why, tip } = advice(l.ids.map(find), l.context);
  const saved = d.looks.some(
    (x) => x.ids.join() === l.ids.join() && x.context === l.context,
  );
  return `<h2>${esc(l.title)}</h2>${mini(l)}<p>${why}</p><p><small>Conseil</small> ${tip}</p><div class="actions">${btn("again", "Autre idée", "refresh-cw", "outline")}${saved ? btn("go:2", "Planifier", "calendar-days", "primary") : btn("keep", "Enregistrer", "bookmark", "primary")}</div>`;
}
function propose(text = phrase, id = fixed, n = 0) {
  phrase = text;
  fixed = id;
  offset = n;
  let next = generate(d.items, text, id, n);
  if (!next) {
    toast("Ajoute une pièce disponible au dressing.");
    return;
  }
  if (n && look?.ids.join() === next.ids.join())
    toast("Une seule combinaison disponible.");
  look = next;
  render();
  if (innerWidth <= 740)
    $(".panel>div").scrollIntoView({ block: "nearest", behavior: "smooth" });
}
function dateAt(t, j) {
  const date = new Date(t.start + "T12:00:00");
  date.setDate(date.getDate() + j);
  return date.toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
}
const contents = (t) => [...new Set(t.days.flatMap((l) => l.ids))];
function trips() {
  let t = d.trips[trip];
  return (
    heading("Ma valise", btn("newtrip", "Nouveau voyage", "plus", "primary")) +
    (!t
      ? `<div class="empty">${icon("briefcase")}<h2>Préparer un séjour</h2><p>Planifie une tenue par jour et coche les pièces à emporter.</p></div>`
      : `<div class="actions">${map(d.trips, (v, k) => btn("trip:" + k, esc(v.place) + " · " + v.start, "", trip === k ? "primary" : "outline"))}${btn("drop", "", "trash-2", "", "Supprimer le voyage")}</div>
<div class="panel travel"><div><h2>${esc(t.place)}</h2>${map(t.days, (l, j) => `<section><small>${dateAt(t, j)}</small><h3>${esc(l.title)}</h3>${mini(l)}${btn("change:" + j, "Modifier la tenue", "pencil", "outline")}</section>`)}</div>
<div><h2>À emporter <small>${t.packed.length} / ${contents(t).length}</small></h2>${map(contents(t), (id) => `<label class="tick packing"><input type="checkbox" data-a="pack:${id}" ${t.packed.includes(id) ? "checked" : ""}>${photo(find(id))}${esc(find(id).name)}</label>`)}</div></div>`)
  );
}
function analysis() {
  let ideas = suggestions(d.items);
  return (
    heading("Analyse du dressing") +
    `<div class="summary">${map(Object.keys(cats), (c) => `<div><h2>${d.items.filter((i) => i.category === c).length}</h2>${cats[c]}</div>`)}</div><section><h2>Les pièces à envisager</h2><p>Pour chaque ajout, voici le nombre de duos haut et bas compatibles avec cette pièce, selon les motifs et les couleurs de ton dressing disponible.</p>${map(ideas, (s, j) => `<div class="idea"><small>0${j + 1}</small><div><h3>${s.name}</h3><p>${s.why}</p></div><strong>${s.count} <small>tenue${s.count === 1 ? "" : "s"}</small></strong></div>`) || "<p>Tous les essentiels proposés sont présents.</p>"}</section>`
  );
}
function reset() {
  cat = query = "";
  filters = {};
  favorites = false;
  folded.clear();
  go(0);
}
const toggle = (l, x) => (l.includes(x) ? l.filter((y) => y !== x) : [...l, x]);
function clearLook() {
  look = null;
  fixed = phrase = "";
  offset = 0;
}
function fail(e) {
  console.error(e);
  alert(
    "Opération impossible. Vérifie les champs, le fichier et l’espace disponible.",
  );
  location.reload();
}
dialog.onclick = (e) => {
  const r = dialog.getBoundingClientRect();
  if (
    e.target === dialog &&
    (e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom)
  )
    dialog.close();
};
document.addEventListener("click", async (e) => {
  const el = e.target.closest("[data-a]");
  if (!el) return;
  const [a, x, k] = el.dataset.a.split(":"),
    i = find(x),
    t = d.trips[trip];
  try {
    switch (a) {
      case "go":
        return go(x);
      case "reset":
      case "home":
        return reset();
      case "close":
        return dialog.close();
      case "cat":
        cat = x;
        folded.clear();
        render();
        $(".tabs .active").scrollIntoView({
          block: "nearest",
          inline: "nearest",
        });
        return;
      case "fold":
        folded.has(x) ? folded.delete(x) : folded.add(x);
        return render();
      case "grid":
      case "list":
        list = a === "list";
        return render();
      case "hearts":
        favorites = page !== 0 || !favorites;
        cat = query = "";
        filters = {};
        folded.clear();
        return go(0);
      case "fav":
        d.favorites = toggle(d.favorites, x);
        if (dialog.open) detail(i);
        break;
      case "detail":
        return detail(i);
      case "shot":
        $(".detail img").src = src(i.images[k]);
        return;
      case "add":
        return edit({
          ...blank(),
          category: cat || "tops",
          sub_category: Object.keys(types[cat || "tops"])[0],
        });
      case "edit":
        return edit(i);
      case "wear":
        i.wear_count++;
        i.last_worn = today();
        detail(i);
        break;
      case "delete": {
        const linked = d.trips.filter((v) => contents(v).includes(x));
        if (linked.length) {
          alert(
            "Cette pièce est prévue pour un voyage. Modifie la tenue du jour ou retire le voyage avant de la supprimer.",
          );
          return;
        }
        if (
          !confirm(
            "Supprimer cette pièce et les tenues enregistrées qui la contiennent ?",
          )
        )
          return;
        d.items = d.items.filter((v) => v !== i);
        d.favorites = d.favorites.filter((id) => id !== x);
        d.looks = d.looks.filter((l) => !l.ids.includes(x));
        clearLook();
        dialog.close();
        break;
      }
      case "search":
        return modal(
          `<h2>Rechercher</h2><form id="search">${input("q", "Pièce, couleur ou marque", query, 'autofocus type="search"')}${submit("Rechercher", "search")}</form>`,
        );
      case "filters":
        return modal(
          `<h2>Filtres</h2><form id="filters">${select("color", "Couleur", colors, filters.color, "Toutes")}${select("season", "Saison", seasons, filters.season, "Toutes")}${select("style", "Style", styles, filters.style, "Tous")}${select("status", "Disponibilité", status, filters.status, "Toutes")}${submit("Appliquer")}${btn("reset", "Réinitialiser")}</form>`,
        );
      case "settings":
        return modal(
          `<h2>Mon vestiaire</h2><p>Les données restent dans ce navigateur. Exporte régulièrement une copie pour changer d’appareil ou éviter de les perdre en effaçant les données du site.</p><div class="stack">${btn("export", "Exporter en ZIP", "download", "primary")}<label>Restaurer une sauvegarde ZIP<input id="import" type="file" accept=".zip"></label></div><p>Les suggestions utilisent des règles locales. Les cinq visuels de départ ont été recréés à partir des photos. Les coupes, couleurs et saisons sont indicatives.</p>`,
        );
      case "export":
        return await backup(d);
      case "make":
        clearLook();
        fixed = x || "";
        go(1);
        if (x || available(d.items).length) propose();
        return;
      case "quick":
        return propose(x, $("#look select").value);
      case "again":
        return propose(
          $("#look textarea").value,
          $("#look select").value,
          offset + 1,
        );
      case "keep":
        d.looks.unshift(look);
        break;
      case "load":
        look = d.looks[+x];
        phrase = look.context;
        fixed = "";
        offset = 0;
        return go(1);
      case "remove":
        d.looks.splice(+x, 1);
        break;
      case "trip":
        trip = +x;
        return render();
      case "newtrip":
        return modal(
          `<h2>Nouveau voyage</h2><form id="newtrip">${input("place", "Destination", "", 'required placeholder="Lisbonne"')}${input("start", "Départ", today(), 'type="date" required')}${input("count", "Nombre de jours", 3, 'type="number" min="1" max="60" required')}${input("context", "Programme et météo", "Voyage")}${submit("Planifier les tenues", "calendar-days")}</form>`,
        );
      case "change": {
        const options = Object.fromEntries(
          d.looks.map((l, j) => [
            j,
            l.title + " · " + l.ids.map((id) => find(id).name).join(", "),
          ]),
        );
        options.manual = "Choisir les pièces";
        modal(`<h2>${dateAt(t, +x)}</h2><form id="change" data-id="${x}">${input("context", "Programme", t.days[x].context)}${select("choice", "Tenue", options, "manual", "Nouvelle proposition")}
<div class="stack" id="manual">${map(Object.keys(cats), (c) => {
          const choices = available(d.items).filter((i) => i.category === c);
          return choices.length
            ? select(
                c,
                cats[c],
                Object.fromEntries(choices.map((i) => [i.id, i.name])),
                t.days[x].ids.find((id) => find(id).category === c),
                "Sans",
              )
            : "";
        })}</div>
${submit("Appliquer")}</form>`);
        const choice = $("#change select");
        choice.onchange = () =>
          ($("#manual").hidden = choice.value !== "manual");
        return;
      }
      case "pack":
        t.packed = toggle(t.packed, x);
        break;
      case "drop":
        if (!confirm("Retirer ce voyage ?")) return;
        d.trips.splice(trip, 1);
        trip = 0;
        break;
      default:
        return;
    }
    await save(d);
    render();
  } catch (e) {
    fail(e);
  }
});
document.addEventListener("change", async (e) => {
  if (e.target.id !== "import" || !e.target.files.length) return;
  try {
    const next = await restore(e.target.files[0]);
    if (next) {
      d = next;
      clearLook();
      trip = 0;
      reset();
      toast("Dressing restauré");
    }
  } catch {
    alert("Sauvegarde invalide ou espace insuffisant. Rien n’a été remplacé.");
  }
  e.target.value = "";
});
document.addEventListener("submit", async (e) => {
  e.preventDefault();
  const form = e.target,
    f = new FormData(form),
    v = Object.fromEntries(f);
  try {
    switch (form.id) {
      case "edit": {
        e.submitter.disabled = true;
        clearLook();
        try {
          await saveItem(form, f, v);
        } catch (error) {
          console.error(error);
          d = await open();
          e.submitter.disabled = false;
          alert(
            "Enregistrement impossible. Vérifie le format de la photo et l’espace disponible.",
          );
        }
        return;
      }
      case "filters":
        filters = v;
        folded.clear();
        return go(0);
      case "search":
        reset();
        query = v.q.trim();
        return render();
      case "look":
        return propose(v.context, v.fixed);
      case "newtrip": {
        if (!v.place.trim()) return alert("Indique une destination.");
        if (!available(d.items).length)
          return alert("Ajoute une pièce disponible pour commencer.");
        d.trips.unshift({
          place: v.place,
          start: v.start,
          days: Array.from({ length: +v.count }, (_, j) =>
            generate(d.items, v.context, "", j),
          ),
          packed: [],
        });
        trip = 0;
        break;
      }
      case "change": {
        const t = d.trips[trip],
          j = +form.dataset.id;
        let l =
          v.choice === "manual"
            ? {
                context: v.context,
                title: context(v.context).title,
                ids: Object.keys(cats)
                  .map((c) => v[c])
                  .filter(Boolean),
              }
            : v.choice
              ? d.looks[+v.choice]
              : generate(d.items, v.context);
        if (!l?.ids.length || l.ids.some((id) => find(id).status !== "clean"))
          return alert("Vérifie la disponibilité des pièces.");
        if (
          !v.choice &&
          v.context === t.days[j].context &&
          l.ids.join() === t.days[j].ids.join()
        )
          l = generate(d.items, v.context, "", 1);
        t.days[j] = l;
        t.packed = t.packed.filter((id) => contents(t).includes(id));
        break;
      }
    }
    await save(d);
    dialog.close();
    render();
  } catch (e) {
    fail(e);
  }
});
open()
  .then((data) => {
    d = data;
    render();
  })
  .catch((e) => {
    console.error(e);
    main.innerHTML =
      "<h2>Impossible d’ouvrir le dressing</h2><p>Autorise le stockage local puis recharge cette page.</p>";
  });
if (import.meta.env.PROD && "serviceWorker" in navigator)
  navigator.serviceWorker.register("./sw.js");
