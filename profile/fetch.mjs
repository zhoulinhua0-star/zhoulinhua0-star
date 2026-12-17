// Reads the public contribution calendar (the same one shown on the profile page).
import { writeFileSync, readFileSync, mkdirSync } from 'node:fs';
const user = 'zhoulinhua0-star';
const html = process.argv[2] ? readFileSync(process.argv[2], 'utf8')
  : await fetch(`https://github.com/users/${user}/contributions`).then(r => { if (!r.ok) throw new Error(`GitHub answered ${r.status}`); return r.text(); });
const days = [...html.matchAll(/data-date="([\d-]+)"[^>]*data-level="(\d)"/g)]
  .map(([, date, level]) => ({ date, level: +level })).sort((a, b) => a.date < b.date ? -1 : 1);
const total = +(html.match(/([\d,]+)\s+contributions?\s+in the last year/)?.[1] ?? '').replaceAll(',', '');
if (days.length < 360 || !total) throw new Error('Could not read the contribution calendar');
mkdirSync(new URL('./data/', import.meta.url), { recursive: true });
writeFileSync(new URL('./data/contributions.json', import.meta.url), JSON.stringify({ total, days }));
console.log(`${total} contributions, ${days.length} days`);
