/** Иконкаҳои PWA-ро аз public/logo-mark.svg месозад: npx tsx scripts/make-icons.ts */
import sharp from "sharp";
import { readFileSync } from "node:fs";

const svg = readFileSync("public/logo-mark.svg");
// иконкаи «maskable» бояд ҳошияи бехатар дошта бошад: тамға дар 80% марказ
const maskable = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="#16A34A"/>` +
  `<svg x="8" y="8" width="64" height="64">${svg.toString().replace(/<\?xml[^>]*>/, "")}</svg></svg>`,
);

async function main() {
  for (const size of [192, 512]) {
    await sharp(svg, { density: 600 }).resize(size, size).png().toFile(`public/icons/icon-${size}.png`);
    await sharp(maskable, { density: 600 }).resize(size, size).png().toFile(`public/icons/maskable-${size}.png`);
  }
  await sharp(svg, { density: 600 }).resize(180, 180).flatten({ background: "#16A34A" }).png()
    .toFile("src/app/apple-icon.png");
  await sharp(svg, { density: 300 }).resize(48, 48).png().toFile("src/app/icon.png");
  console.log("Иконкаҳо тайёранд");
}
main();
