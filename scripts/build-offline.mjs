import { readFileSync, writeFileSync } from "node:fs";

const source = new URL("../data/gifts.json", import.meta.url);
const target = new URL("../assets/offline-gifts.js", import.meta.url);
const gifts = JSON.parse(readFileSync(source, "utf8"));
if (!Array.isArray(gifts)) throw new Error("data/gifts.json должен содержать массив подарков.");

// Only gift info goes into the file:// preview, never guests' names or bookings.
const preview = gifts.map(({ id, title, price, currency, url, images, need, want }) => ({
  id, title, price, currency, url, images, need, want,
}));
writeFileSync(target, `// Сгенерировано: node scripts/build-offline.mjs\nwindow.offlineGifts = ${JSON.stringify(preview, null, 2)};\n`);
