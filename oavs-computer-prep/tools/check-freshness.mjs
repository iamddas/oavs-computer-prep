// Fails when the newest current-affairs item is older than MAX_DAYS, as a reminder to add new ones.
import { readFileSync } from 'node:fs';

const MAX_DAYS = 35;
const read = p => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const dates = read('../data/manifest.json').files
  .flatMap(f => read(`../data/questions/${f}`))
  .filter(q => q.subject === 'Current Affairs' && q.publishedDate)
  .map(q => q.publishedDate).sort();
const newest = dates.at(-1);
const age = newest ? Math.floor((Date.now() - Date.parse(newest)) / 86400000) : Infinity;
console.log(`Newest current-affairs item: ${newest || 'none'} (${age} days old, ${dates.length} dated items)`);
if (age > MAX_DAYS) {
  console.log('::error::Current affairs are stale. Add new sourced items to data/questions/.');
  process.exitCode = 1;
}
