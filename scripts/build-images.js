// Makes smaller AVIF and WebP copies of the images in public/images, and the
// list in src/lib/staticImages.json that tells the site which sizes exist.
//   npm run assets:images
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join, posix } from 'node:path';
import sharp from 'sharp';

const ROOT = 'public/images';
const OUTPUT = '_opt';
const WIDTHS = [96, 240, 480, 768, 1080, 1440, 1920];

const files = (await readdir(ROOT, { recursive: true }))
  .map((name) => name.replaceAll('\\', '/'))
  .filter((name) => /\.(webp|png|jpe?g)$/.test(name) && !name.startsWith(OUTPUT))
  .sort();
await rm(join(ROOT, OUTPUT), { recursive: true, force: true });

const manifest = Object.fromEntries(files.map((name) => [posix.join('/images', name), []]));
const queue = [...files];
async function work() {
  const name = queue.shift();
  if (!name) return;
  const source = sharp(join(ROOT, name));
  const { width: natural } = await source.metadata();
  const widths = [...WIDTHS.filter((width) => width < natural), WIDTHS.find((width) => width >= natural)].filter(Boolean);
  manifest[posix.join('/images', name)] = widths;
  const base = join(ROOT, OUTPUT, name.replace(/\.\w+$/, ''));
  await mkdir(dirname(base), { recursive: true });
  for (const width of widths) {
    const image = source.clone().resize({ width, withoutEnlargement: true });
    await Promise.all([
      image.clone().avif({ quality: 50, effort: 5 }).toFile(`${base}-${width}.avif`),
      image.clone().webp({ quality: 74, effort: 5 }).toFile(`${base}-${width}.webp`),
    ]);
  }
  await work();
}
// Three at a time: faster than one by one, without tying up the computer.
await Promise.all([work(), work(), work()]);
await writeFile('src/lib/staticImages.json', `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`✔ ${files.length} images resized`);
