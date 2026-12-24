import { chromium } from "playwright";
import { strict as assert } from "node:assert";
import { initial, schema } from "./model.js";
import { generate } from "./engine.js";
const data = schema.parse(initial());
assert.equal(
  new Set(
    Array.from({ length: 6 }, (_, i) =>
      generate(data.items, "Bureau", "", i).ids.join(),
    ),
  ).size,
  6,
);
assert.notDeepEqual(
  generate(data.items, "Bureau").ids,
  generate(data.items, "Voyage").ids,
);
const browser = await chromium.launch(
  process.env.CHROME ? { executablePath: process.env.CHROME } : {},
);
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  p.setDefaultTimeout(4000);
  p.on("pageerror", console.error);
  p.on("requestfailed", (r) => console.log("FAILED", r.url(), r.failure()));
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text());
  });
  p.on("dialog", (a) => {
    console.log(a.message());
    return a.accept();
  });
  const hit = (action) =>
    p
      .locator('[data-a="' + action + '"]')
      .first()
      .click();
  const send = (id) => p.locator("#" + id + " button.primary").click();
  await p.goto(process.env.APP_URL || "http://localhost:3000");
  await p.waitForSelector("article img");
  await p.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map((i) => i.decode()));
  });
  assert.equal(await p.locator("article").count(), 5);
  for (const width of [1440, 1024, 820, 390, 320]) {
    await p.setViewportSize({ width, height: 900 });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    if (process.env.CAPTURE)
      await p.screenshot({
        path: process.env.CAPTURE + "/" + width + ".png",
        fullPage: true,
      });
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await hit("cat:bottoms");
  assert.equal(await p.locator("article").count(), 2);
  await hit("cat:");
  await hit("fav:item_0");
  await p.reload();
  await hit("hearts");
  assert.equal(await p.locator("article").count(), 1);
  await hit("detail:item_0");
  assert.match(await p.locator("dialog").innerText(), /verticales/);
  await hit("make:item_0");
  await hit("quick:Bureau");
  await hit("keep");
  await hit("go:2");
  await hit("newtrip");
  await p.fill("[name=place]", "Nice");
  await send("newtrip");
  await p.waitForSelector(".packing");
  assert.equal(await p.locator(".travel section").count(), 3);
  await p.locator(".packing input").first().check();
  await hit("change:1");
  await p.selectOption("[name=choice]", "0");
  await send("change");
  await p.waitForSelector("dialog", { state: "hidden" });
  await hit("change:2");
  await p.selectOption("[name=tops]", "item_4");
  await p.selectOption("[name=bottoms]", "item_3");
  await send("change");
  await p.waitForSelector("dialog", { state: "hidden" });
  assert.equal(
    await p
      .locator(".travel section")
      .last()
      .locator('[data-a="detail:item_4"]')
      .count(),
    1,
  );
  await hit("go:3");
  await p.waitForSelector(".idea");
  await hit("home");
  await hit("filters");
  await p.selectOption("[name=color]", "blue");
  await send("filters");
  assert.equal(await p.locator("article").count(), 1);
  await hit("reset");
  await hit("add");
  await p.evaluate(() => {
    HTMLCanvasElement.prototype.toBlob = function (cb) {
      cb(null);
    };
  });
  await p.fill("[name=name]", "Test");
  await p.setInputFiles("[name=raw_front]", "public/item4.webp");
  await send("edit");
  await p.waitForSelector(".detail");
  await hit("close");
  await hit("settings");
  const download = p.waitForEvent("download");
  await hit("export");
  const path = await (await download).path();
  await hit("close");
  await p.locator("article .product").first().click();
  await p.locator('dialog [data-a^="delete:"]').click();
  await p.waitForSelector("dialog", { state: "hidden" });
  assert.equal(await p.locator("article").count(), 5);
  await hit("settings");
  await p.setInputFiles("#import", path);
  await p.waitForSelector("dialog", { state: "hidden" });
  await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await p.context().setOffline(true);
  console.log(
    await p.evaluate(async () => [
      navigator.serviceWorker.controller?.state,
      await caches.keys(),
    ]),
  );
  await p.reload();

  await p.waitForSelector("article img");
  assert.equal(await p.locator("article").count(), 6);
  await hit("list");
  await hit("detail:item_0");
  await hit("edit:item_0");
  await p.fill("[name=size]", "L");
  await send("edit");
  await p.waitForSelector(".detail");
  assert.equal(await p.locator("dd").nth(1).innerText(), "L");
  await hit("close");
  await hit("go:2");
  assert((await p.locator(".packing :checked").count()) >= 1);
  console.log(
    "OK · catalogue, tenues, voyage, analyse, photos, ZIP, hors ligne",
  );
} finally {
  await browser.close();
}
