import { copyFileSync, mkdirSync } from "node:fs";

for (const file of ["index.html", "styles.css", "owner.css", "sheets.css", "brand.svg", "icon.svg"]) {
  copyFileSync(`src/${file}`, `dist/${file}`);
}

mkdirSync("dist/fonts", { recursive: true });
for (const [family, weights] of [["dm-sans", [400, 500, 600, 700]], ["dm-mono", [400, 500]]]) {
  const directory = `node_modules/@fontsource/${family}`;
  copyFileSync(`${directory}/LICENSE`, `dist/fonts/${family}-LICENSE.txt`);
  for (const weight of weights) {
    const file = `${family}-latin-${weight}-normal.woff2`;
    copyFileSync(`${directory}/files/${file}`, `dist/fonts/${file}`);
  }
}
