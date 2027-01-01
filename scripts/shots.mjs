// Kleiner Smoke-Test gegen die laufende App (mobil, 390x844).
// Aufruf: node scripts/shots.mjs http://127.0.0.1:3000
import { mkdirSync } from "node:fs";
import { chromium } from "playwright";

const base = process.argv[2] ?? "http://127.0.0.1:3000";
const outDir = process.env.SHOT_DIR ?? "/tmp/fc-shots";
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ args: ["--no-sandbox"] });
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  locale: "de-DE",
});
const page = await context.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(`console: ${m.text()}`);
});

await page.goto(base, { waitUntil: "networkidle" });
await page.screenshot({ path: `${outDir}/01-setup-leer.png` });

// Daniela anlegen, dann Johannes
for (const name of ["Daniela", "Johannes"]) {
  await page.getByPlaceholder("Neuer Name").fill(name);
  await page.getByRole("button", { name: "Hinzufügen" }).click();
}
await page.screenshot({ path: `${outDir}/02-setup-vorauswahl.png` });

// Wer beginnt: Johannes antippen, dann zurück auf Daniela
await page.getByRole("button", { name: /^Johannes/ }).last().click();
await page.screenshot({ path: `${outDir}/03-setup-johannes-startet.png` });
await page.getByRole("button", { name: /^Daniela/ }).last().click();

await page.getByRole("button", { name: "Spiel starten" }).click();
await page.waitForTimeout(200);
await page.screenshot({ path: `${outDir}/04-spiel-runde1.png` });

const firstTurn = await page.locator("section").first().innerText();
console.log("Runde 1 dran:", firstTurn.replace(/\n+/g, " | ").slice(0, 120));

// Werte wie auf dem Zettel eintragen: 3-Spieler-Folge für 2 Spieler
async function enter(value) {
  const input = page.locator("#score-input");
  await input.fill(String(value));
  await page.getByRole("button", { name: "Eintragen" }).click();
  await page.waitForTimeout(80);
}

const values = [3, 7, 9, 4, 12, 6, 8, 5, 11, 10, 2, 14];
for (const v of values.slice(0, 5)) await enter(v);
await page.screenshot({ path: `${outDir}/05-spiel-nach-eintraegen.png` });

for (const v of values.slice(5)) await enter(v);
await page.waitForTimeout(150);
await page.screenshot({ path: `${outDir}/06-spiel-weiter.png`, fullPage: true });

// Letzten Wert korrigieren
await page.locator("tbody button").last().click();
await page.locator("#score-input").fill("99");
await page.getByRole("button", { name: "Übernehmen" }).click();
await page.waitForTimeout(150);

// Stand-Sheet
await page.getByRole("button", { name: "Stand", exact: true }).click();
await page.waitForTimeout(200);
await page.screenshot({ path: `${outDir}/07-gesamtstand-sheet.png` });
await page.getByText("Schließen", { exact: true }).click();

// Auswertung
await page.getByRole("button", { name: /Auswertung/ }).first().click();
await page.waitForTimeout(200);
await page.screenshot({ path: `${outDir}/08-auswertung.png`, fullPage: true });

// Neues Spiel -> Namen sind noch da
await page.getByRole("button", { name: "Neues Spiel" }).first().click();
await page.waitForTimeout(200);
await page.screenshot({ path: `${outDir}/09-neues-spiel.png` });

// Reload-Test: Namen bleiben erhalten
await page.reload({ waitUntil: "networkidle" });
const chips = await page.getByRole("button", { name: "Daniela" }).count();
console.log("Chips nach Reload (Daniela):", chips);

console.log(errors.length ? `FEHLER:\n${errors.join("\n")}` : "Keine Konsolenfehler.");
await browser.close();
