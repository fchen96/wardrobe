import { zipSync, unzipSync, strToU8, strFromU8 } from "fflate";
import { schema, initial } from "./model.js";
let db,
  images = {},
  urls = {};
export const src = (path) => (urls[path] ??= URL.createObjectURL(images[path]));
export async function open() {
  db = await new Promise((ok, no) => {
    let req = indexedDB.open("vestiaire", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("local");
    req.onsuccess = () => ok(req.result);
    req.onerror = () => no(req.error);
  });
  const saved = await new Promise((ok, no) => {
    const q = db.transaction("local").objectStore("local").get("data");
    q.onsuccess = () => ok(q.result);
    q.onerror = () => no(q.error);
  });
  if (saved) {
    images = saved.images;
    return schema.parse(saved.data);
  }
  const data = initial();
  await Promise.all(
    data.items.map(async (i) => {
      const res = await fetch("./" + i.id.replace("_", "") + ".webp");
      if (!res.ok) throw Error("Chargement incomplet");
      images[i.images.studio_flatlay] = await res.blob();
    }),
  );
  await save(data);
  return data;
}
export async function save(data, added = {}) {
  schema.parse(data);
  const next = {};
  for (const i of data.items)
    for (const p of Object.values(i.images))
      if (p) {
        next[p] = added[p] || images[p];
        if (!next[p]) throw Error("Image manquante");
      }
  await new Promise((ok, no) => {
    const tx = db.transaction("local", "readwrite");
    tx.objectStore("local").put({ data, images: next }, "data");
    tx.oncomplete = ok;
    tx.onabort = () => no(tx.error);
  });
  for (const p in urls)
    if (!next[p] || added[p]) {
      URL.revokeObjectURL(urls[p]);
      delete urls[p];
    }
  images = next;
}
export async function compress(file) {
  const bmp = await createImageBitmap(file);
  const ratio = Math.min(1, 1024 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bmp.width * ratio));
  canvas.height = Math.max(1, Math.round(bmp.height * ratio));
  canvas.getContext("2d").drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  const blob = await new Promise((ok) => canvas.toBlob(ok, "image/webp", 0.8));
  if (blob?.type !== "image/webp") {
    const { default: encode } = await import("@jsquash/webp/encode.js");
    const pixels = canvas
      .getContext("2d")
      .getImageData(0, 0, canvas.width, canvas.height);
    return new Blob([await encode(pixels, { quality: 80 })], {
      type: "image/webp",
    });
  }
  return blob;
}
export async function backup(data) {
  const files = { "vestiaire.json": strToU8(JSON.stringify(data, null, 2)) };
  for (const [path, b] of Object.entries(images))
    files[path] = new Uint8Array(await b.arrayBuffer());
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([zipSync(files, { level: 0 })], { type: "application/zip" }),
  );
  a.download = "vestiaire-" + new Date().toISOString().slice(0, 10) + ".zip";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
export async function restore(file) {
  let size = 0;
  const files = unzipSync(new Uint8Array(await file.arrayBuffer()), {
    filter: (f) => (size += f.originalSize) < 256e6,
  });
  const data = schema.parse(JSON.parse(strFromU8(files["vestiaire.json"])));
  const added = {};
  for (const i of data.items)
    for (const p of Object.values(i.images))
      if (p) {
        const b = files[p];
        if (!b || strFromU8(b.slice(8, 12)) !== "WEBP") throw Error();
        added[p] = new Blob([b], { type: "image/webp" });
        const bmp = await createImageBitmap(added[p]);
        bmp.close();
      }
  if (
    !confirm(
      "Remplacer le dressing actuel par les " +
        data.items.length +
        " pièces et les tenues de cette sauvegarde ?",
    )
  )
    return;
  await save(data, added);
  return data;
}
