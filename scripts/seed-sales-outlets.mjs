import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

// Explicit, local-only seed. Never runs during startup, build or deployment.
const env = { ...parseEnv(readFileSync(new URL('../backend/.env', import.meta.url), 'utf8')), ...process.env };
const api = 'http://127.0.0.1:3010/api';
const login = await fetch(`${api}/auth/login`, {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ identifier: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD }),
});
if (!login.ok) throw new Error(`Local admin login failed (${login.status}).`);
const { accessToken } = await login.json();
const headers = { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' };
const response = await fetch(`${api}/sales-outlets`, { headers });
if (!response.ok) throw new Error(`Could not read sales outlets (${response.status}).`);
const existing = await response.json();
const samples = [
  { name: 'فروشگاه نمونهٔ ونک', kind: 'store', address: 'محدودهٔ میدان ونک؛ موقعیت تقریبی و آزمایشی', latitude: 35.7577, longitude: 51.4099, productSlugs: ['brine', 'sunflower', 'smoked'] },
  { name: 'فروشگاه نمونهٔ تجریش', kind: 'store', address: 'محدودهٔ میدان تجریش؛ موقعیت تقریبی و آزمایشی', latitude: 35.8045, longitude: 51.4303, productSlugs: ['olive-oil', 'dill', 'brine'] },
  { name: 'مرکز پخش نمونهٔ انقلاب', kind: 'distributor', address: 'محدودهٔ میدان انقلاب؛ موقعیت تقریبی و آزمایشی', latitude: 35.7012, longitude: 51.3912, productSlugs: ['brine', 'olive-oil', 'sunflower', 'pepper', 'smoked', 'dill'] },
];
let created = 0;
for (const sample of samples) {
  if (existing.some(outlet => outlet.isSample && outlet.name === sample.name)) continue;
  const result = await fetch(`${api}/sales-outlets`, {
    method: 'POST', headers,
    body: JSON.stringify({ ...sample, city: 'تهران', phone: '', description: 'دادهٔ آزمایشی برای بررسی نقشه و مدیریت مراکز فروش؛ این نقطه فروشگاه واقعی یا محل عرضهٔ تأییدشده نیست.', isActive: true, isSample: true }),
  });
  if (!result.ok) throw new Error(`Sample creation failed (${result.status}): ${await result.text()}`);
  created++;
}
console.log(JSON.stringify({ created, skipped: samples.length - created, samples: samples.length }));
