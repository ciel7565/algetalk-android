// ../web 을 앱 묶음(www/)으로 복사한다. 설계서·옛 시안(prototype/admin/spec)과 웹 전용 파일(sw.js)만 뺀다.
// 0.12: 파일을 하나씩 적지 않고 폴더째 복사한다 — 새 기능 파일(기도부적·작명·알지팡·광장, img/)이 빠지지 않게.
import { cpSync, rmSync, mkdirSync, readdirSync, statSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const web = join(root, '..', 'web'), www = join(root, 'www');
const SKIP = new Set(['admin.html', 'prototype.html', 'spec.html', 'sw.js', '.DS_Store', 'Thumbs.db']);
rmSync(www, { recursive: true, force: true }); mkdirSync(www, { recursive: true });
let n = 0, bytes = 0;
for (const f of readdirSync(web)) {
  if (SKIP.has(f) || f.startsWith('.')) continue;
  cpSync(join(web, f), join(www, f), { recursive: true });
}
const walk = d => { for (const f of readdirSync(d)) { const p = join(d, f), s = statSync(p); if (s.isDirectory()) walk(p); else { n++; bytes += s.size; } } };
walk(www);
const need = ['index.html', 'config.js', 'policy.js', 'sync.js', 'talisman.js', 'naming.js', 'pang.js', 'sns.js', 'img/tal/001.webp'];
const missing = need.filter((f) => !existsSync(join(www, f)));
if (missing.length) {
  console.error('web/ 에 빠진 파일: ' + missing.join(', '));
  process.exit(1);
}
console.log('web → www 복사 완료 · 파일 ' + n + '개 · ' + (bytes / 1048576).toFixed(1) + ' MB');
