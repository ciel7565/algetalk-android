// ../web 에서 앱에 필요한 파일만 www/ 로 복사한다 (prototype/admin/spec 은 앱에 넣지 않음)
import { cpSync, rmSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const web = join(root, '..', 'web'), www = join(root, 'www');
rmSync(www, { recursive: true, force: true }); mkdirSync(www, { recursive: true });
for (const f of ['index.html', 'app.css', 'assets.js', 'screens.js', 'engine.js', 'native-bridge.js', 'app.js', 'config.js', 'sync.js', 'sw.js', 'manifest.webmanifest', 'fonts', 'sounds', 'icons']) cpSync(join(web, f), join(www, f), { recursive: true });   // sounds: 배경음(빗소리·파도·우주) 반복 재생 파일
console.log('web → www 복사 완료');
