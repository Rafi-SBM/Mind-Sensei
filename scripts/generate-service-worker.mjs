import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';

const root = process.cwd();
const hash = createHash('sha256');
async function include(path) {
    hash.update(relative(root, path).replaceAll('\\', '/'));
    hash.update(await readFile(path));
}
async function walk(directory) {
    const entries = await readdir(directory, { withFileTypes: true });
    for (const entry of entries.sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0)) {
        if (entry.name.startsWith('.') || (directory === join(root, 'public') && entry.name === 'sw.js')) continue;
        const path = join(directory, entry.name);
        if (entry.isDirectory()) await walk(path);
        else if (entry.isFile()) await include(path);
    }
}
for (const name of ['package.json', 'package-lock.json', 'next.config.ts', 'scripts/generate-service-worker.mjs']) await include(join(root, name));
await walk(join(root, 'src'));
await walk(join(root, 'public'));
const version = hash.digest('hex').slice(0, 16);
const template = await readFile(join(root, 'src/infrastructure/offline/sw.template.js'), 'utf8');
await writeFile(join(root, 'public/sw.js'), template.replaceAll('__BUILD_ID__', version));
process.stdout.write(`Prepared offline cache ${version}\n`);
