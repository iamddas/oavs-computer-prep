// Lists every data/questions/*.json in data/manifest.json, so a new file is picked up automatically.
import { readdirSync, writeFileSync } from 'node:fs';

const files = readdirSync(new URL('../data/questions/', import.meta.url)).filter(f => f.endsWith('.json')).sort();
writeFileSync(new URL('../data/manifest.json', import.meta.url), JSON.stringify({ files }, null, 2) + '\n');
console.log('manifest:', files.join(', '));
