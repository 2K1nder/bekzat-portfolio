// Wraps the computed scene into assets/data/plant-data.js. A script file, unlike a .bin file, also loads when the page is opened from a folder.
//   node tools/scene/pack.mjs <work folder> [out file]
// The floor light maps are taken as WebP when light1.webp, light2.webp and light3.webp are in the work folder, otherwise as PNG (0.8 MB more).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const [dir, out = fileURLToPath(new URL('../../assets/data/plant-data.js', import.meta.url))] = process.argv.slice(2);
if (!dir) { console.log('Give the work folder that was used with bake.mjs'); process.exit(1); }
const b64 = f => readFileSync(f).toString('base64'), webp = [1, 2, 3].every(i => existsSync(`${dir}/light${i}.webp`)), ext = webp ? 'webp' : 'png';
const light = [1, 2, 3].map(i => `"data:image/${ext};base64,${b64(`${dir}/light${i}.${ext}`)}"`), card = [1, 2, 3].map(i => `"data:image/png;base64,${b64(`${dir}/card${i}.png`)}"`), sheet = `"data:image/png;base64,${b64(new URL('./gpa-sheet.png', import.meta.url))}"`;
writeFileSync(out, `/* Pre-computed 3D plant: geometry with daylight stored in the vertex colours. Made by tools/scene. */\nwindow.PLANT_DATA={bin:"${b64(`${dir}/plant.bin.gz`)}",light:[${light}],card:[${card}],sheet:${sheet}};\n`);
console.log(out, (readFileSync(out).length / 1048576).toFixed(2), 'MB', ext);
