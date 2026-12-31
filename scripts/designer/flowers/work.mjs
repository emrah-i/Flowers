// Where the big files live while flowers are made. Scans are downloaded once and kept outside the project.
import fs from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

export const root = resolve(import.meta.dirname, '../../..');
export const scans = JSON.parse(fs.readFileSync(join(root, 'src/designer/scene/scans.json'), 'utf8'));
const work = process.env.FLOWER_FILES ?? join(tmpdir(), 'se-floral');
fs.mkdirSync(work, { recursive: true });

export async function scan(name) {
  const { id, folder } = scans[name];
  const file = join(work, `${id}.glb`);
  if (!fs.existsSync(file)) {
    const answer = await fetch(`https://huggingface.co/datasets/allenai/objaverse/resolve/main/glbs/${folder}/${id}.glb`);
    if (!answer.ok) throw new Error(`${name}: ${answer.status}`);
    fs.writeFileSync(file, Buffer.from(await answer.arrayBuffer()));
  }
  return fs.readFileSync(file);
}

const round = (list, digits) => [...list].map(value => +value.toFixed(digits));
export function save(name, picture, { P, N, U, I }) {
  fs.writeFileSync(join(work, `${name}.rgba`), picture);
  fs.writeFileSync(join(work, `${name}.json`), JSON.stringify({ P: round(P, 4), N: round(N, 3), U: round(U, 5), I: [...I] }));
}
export const made = name => ({ picture: fs.readFileSync(join(work, `${name}.rgba`)), mesh: JSON.parse(fs.readFileSync(join(work, `${name}.json`), 'utf8')) });
