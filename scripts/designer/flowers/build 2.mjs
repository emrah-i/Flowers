// Makes the flowers the designer shows, from ten free scans and a set grown petal by petal.
// Usage: node scripts/designer/flowers/build.mjs [names]   Then: node scripts/designer/thumbnails.mjs
// The first run downloads about 140 MB of scans to a temporary folder. Set FLOWER_FILES to keep them somewhere else.
import { availableParallelism } from 'node:os';
import { join } from 'node:path';
import { isMainThread, parentPort, Worker } from 'node:worker_threads';
import { make as grow } from './grown.mjs';
import { pack } from './pack.mjs';
import { config, make } from './scanned.mjs';
import { root, save } from './work.mjs';

if (isMainThread) {
  const waiting = process.argv.length > 2 ? process.argv.slice(2) : [...Object.keys(config), ...Object.keys(grow)];
  // Scans need a few hundred megabytes each while they are open, so only a few run side by side.
  await Promise.all(Array.from({ length: Math.min(4, availableParallelism(), waiting.length) }, () => new Promise((done, fail) => {
    const worker = new Worker(new URL(import.meta.url));
    const next = () => { const name = waiting.shift(); if (name) worker.postMessage(name); else void worker.terminate().then(done); };
    worker.on('message', next).on('error', fail);
    next();
  })));
  await pack(join(root, 'public/designer/flowers'), join(root, 'src/designer/scene/flowers.json'));
} else {
  parentPort.on('message', async name => {
    if (config[name]) await make(name);
    else {
      const [mesh, paint] = grow[name]();
      save(name, paint.d, mesh);
    }
    parentPort.postMessage(name);
  });
}
