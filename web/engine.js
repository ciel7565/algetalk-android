/* ============================================================
   알지톡 오디오 엔진 — engine.js
   실제로 동작하는 부분: 마이크 녹음 · 앞뒤 무음 제거 · 기기 저장 · 볼륨 적용 재생.
   브라우저와 WebView(Android, iOS WKWebView) 모두에서 같은 코드로 동작한다. 외부 의존 없음.

   녹음   getUserMedia → AudioContext → ScriptProcessor로 PCM을 직접 모은다.
          (MediaRecorder는 Android=webm/opus, iOS=mp4/aac로 갈려서 쓰지 않는다)
   다듬기 20ms 창 RMS로 소리 구간을 찾고 앞뒤 0.08초 여유만 남긴다. 피크 -1dBFS 정규화, 10ms 페이드.
   저장   16-bit mono WAV(ArrayBuffer) → IndexedDB 'algetalk-audio' / store 'clips'
          key: 'draft'(녹음 직후) · 'wish:<id>'(보낸 소원)
   재생   AudioBuffer 캐시 → GainNode → 스피커. app.js가 8초 루프 경계마다 1회 호출한다.

   볼륨   화면 표기 그대로 '볼륨 v = v dB'(DB_PER_STEP=1). 무가청 모드는 v를 SILENT_CAP(-12) 이하로 묶는다.
          -12 dB는 사람 귀에 들린다. '안 들리게'가 목표라면 DB_PER_STEP 또는 SILENT_CAP을 회사가 정해서 바꾼다.
          Hz 표기(7.83 Hz 등)는 제품 환산표의 라벨이며 오디오 신호 처리에는 쓰이지 않는다.

   한계   WebView 안의 재생은 앱이 화면에 떠 있을 때만 확실하다. 화면이 꺼진 뒤 계속 재생하려면
          네이티브 포그라운드 서비스(Android) / Background Audio(iOS)가 필요하다 → HANDOFF 문서 참고.
   ============================================================ */
(function () {
  'use strict';
  const CFG = { MAX_SEC: Infinity, MAX_SIMUL: 100, REC_MAX_SEC: Infinity, DB_PER_STEP: 1, SILENT_CAP: -12, TRIM_PAD: 0.08, WIN: 0.02, MIN_VOICE_SEC: 0.05, FLOOR: 0.0015, PEAK: 0.89, FADE: 0.01 };
  const AC = window.AudioContext || window.webkitAudioContext;
  let ctx = null;

  function audioCtx() {
    if (!ctx) { if (!AC) return null; ctx = new AC(); }
    if (ctx.state === 'suspended') ctx.resume().catch(function () { });
    return ctx;
  }
  function supported() {
    return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && AC && window.indexedDB && window.isSecureContext !== false);
  }

  /* ---------- IndexedDB ---------- */
  let dbp = null;
  function db() {
    if (!dbp) dbp = new Promise(function (res, rej) {
      const r = indexedDB.open('algetalk-audio', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('clips'); };
      r.onsuccess = function () { res(r.result); };
      r.onerror = function () { dbp = null; rej(r.error); };
    });
    return dbp;
  }
  function tx(mode, fn) {
    return db().then(function (d) {
      return new Promise(function (res, rej) {
        const t = d.transaction('clips', mode), req = fn(t.objectStore('clips'));
        t.oncomplete = function () { res(req ? req.result : undefined); };
        t.onerror = function () { rej(t.error); }; t.onabort = function () { rej(t.error); };
      });
    });
  }
  let acct = 'guest';
  let draftChain = Promise.resolve();   /* 0.41.9: 녹음 저장·보내기를 순서대로 처리해 2번째 녹음이 1번째를 덮지 않게 */
  const wk = function (id) { return 'wish:' + acct + ':' + id; };
  const dk = function () { return 'draft:' + acct; };
  let draftSeq = 0;
  const newDraftKey = function () { return 'draft:' + acct + ':' + Date.now() + '-' + (++draftSeq) + '-' + Math.floor(Math.random()*1e9); }; /* 0.41.11 녹음마다 고유 draft 키 — 다음 녹음이 이전 녹음을 덮지 않는다 */
  const put = function (k, v) { return tx('readwrite', function (s) { return s.put(v, k); }); };
  const get = function (k) { return tx('readonly', function (s) { return s.get(k); }); };
  const del = function (k) { return tx('readwrite', function (s) { return s.delete(k); }); };

  /* ---------- 녹음 ---------- */
  let rec = null;
  /* 녹음 시간은 무제한이다(REC_MAX_SEC = Infinity, 강제 중단 상한 없음. 기기 저장공간 한계는 별도).
     일시정지(pauseRecording) → 재개(resumeRecording)를 반복해도 이어서 담긴다.
     쉬는 동안에는 조각을 넣지 않고, 재개하면 그 지점부터 계속 쌓인다. */
  function startRecording() {
    if (!supported()) return Promise.reject(Object.assign(new Error('unsupported'), { name: 'NotSupportedError' }));
    if (rec) cancelRecording();
    /* 0.41.15 녹음 자체가 안 되던 근본 수정:
       1) 재생용 AudioContext가 suspended로 잠들면 ScriptProcessor가 한 샘플도 안 들어와
          00:00.0 완료로 저장됐다 → 녹음 전용 컨텍스트를 새로 만들어 분리한다.
       2) echoCancellation/noiseSuppression이 일부 기기 WebView에서 목소리를 0으로 지워
          끄고, 실패하면 제약 없는 마이크로 재시도한다.
       3) MediaRecorder를 같은 스트림에 병행해 PCM 수집이 실패해도 백업으로 복원한다.
       4) 첫 샘플이 실제로 들어올 때까지 시작 완료로 치지 않는다. 안 들어오면 재시도 후 오류로 알린다. */
    const gum = function (cons) { return navigator.mediaDevices.getUserMedia(cons); };
    function attempt(plain) {
      const cons = plain ? { audio: true } : { audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true, channelCount: 1 } };
      return gum(cons).catch(function (e) {
        if (!plain && e && (e.name === 'OverconstrainedError' || e.name === 'NotFoundError' || e.name === 'NotReadableError')) return gum({ audio: true });
        throw e;
      }).then(function (stream) {
        let rc = null;
        try { rc = new AC(); } catch (e) { rc = audioCtx(); }
        const build = function () {
          const src = rc.createMediaStreamSource(stream);
          const proc = rc.createScriptProcessor(4096, 1, 1);
          const mute = rc.createGain(); mute.gain.value = 0;
          const r = { stream: stream, src: src, proc: proc, mute: mute, rctx: rc, chunks: [], n: 0, t0: rc.currentTime, wall0: Date.now(),
                      level: 0, rate: rc.sampleRate, paused: false, pausedSec: 0, pauseAt: 0, pausedWallSec: 0, pauseWallAt: 0, lastChunkAt: 0,
                      mr: null, mrChunks: [], mrBytes: 0, firstDataAt: 0 };
          proc.onaudioprocess = function (e) {
            const d = e.inputBuffer.getChannelData(0);
            r.lastChunkAt = Date.now(); if (!r.firstDataAt) r.firstDataAt = Date.now();
            if (!r.paused) { r.chunks.push(new Float32Array(d)); r.n += d.length; }
            let sm = 0; for (let i = 0; i < d.length; i += 4) sm += d[i] * d[i];
            r.level = r.paused ? 0 : Math.min(1, Math.sqrt(sm / (d.length / 4)) * 5);
          };
          src.connect(proc); proc.connect(mute); mute.connect(rc.destination);
          try {
            if (window.MediaRecorder) {
              const mr = new MediaRecorder(stream);
              mr.ondataavailable = function (ev) { if (ev.data && ev.data.size) { r.mrChunks.push(ev.data); r.mrBytes += ev.data.size; if (!r.firstDataAt) r.firstDataAt = Date.now(); } };
              mr.start(250); r.mr = mr;
            }
          } catch (e) { r.mr = null; }
          return r;
        };
        const resumeP = (rc.state === 'suspended' || rc.state === 'interrupted')
          ? Promise.race([rc.resume().catch(function () {}), new Promise(function (res) { setTimeout(res, 1200); })])
          : Promise.resolve();
        return resumeP.then(build).then(function (r) {
          rec = r;
          return new Promise(function (resolve, reject) {
            const t0 = Date.now();
            (function check() {
              if (rec !== r) { resolve(true); return; }
              if (r.n > 0 || r.mrBytes > 0) { resolve(true); return; }
              if (rc.state === 'suspended' || rc.state === 'interrupted') rc.resume().catch(function () {});
              if (Date.now() - t0 > 2500) {
                teardown(r); if (rec === r) rec = null;
                reject(Object.assign(new Error('no-samples'), { name: 'NoSamplesError' })); return;
              }
              setTimeout(check, 100);
            })();
          });
        });
      });
    }
    return attempt(false).catch(function (e) {
      if (e && e.name === 'NoSamplesError') return attempt(true);
      throw e;
    });
  }
  function pauseRecording() { if (rec && !rec.paused) { rec.paused = true; rec.pauseAt = rec.rctx ? rec.rctx.currentTime : 0; rec.pauseWallAt = Date.now(); rec.level = 0; try { if (rec.mr && rec.mr.state === 'recording') rec.mr.pause(); } catch (e) {} } return !!(rec && rec.paused); }
  function resumeRecording() {
    if (rec && rec.paused) { rec.paused = false; if (rec.rctx && rec.pauseAt) rec.pausedSec += Math.max(0, rec.rctx.currentTime - rec.pauseAt); rec.pauseAt = 0; if (rec.pauseWallAt) rec.pausedWallSec += Math.max(0, (Date.now() - rec.pauseWallAt) / 1000); rec.pauseWallAt = 0; if (rec.rctx && rec.rctx.state !== 'running') rec.rctx.resume().catch(function () {}); try { if (rec.mr && rec.mr.state === 'paused') rec.mr.resume(); } catch (e) {} }
    return !!(rec && !rec.paused);
  }
  function isPaused() { return !!(rec && rec.paused); }
  function teardown(r) {
    try { r.src.disconnect(); r.proc.disconnect(); r.mute.disconnect(); } catch (e) { }
    r.proc.onaudioprocess = null;
    try { if (r.mr && r.mr.state !== 'inactive') r.mr.stop(); } catch (e) { }
    r.stream.getTracks().forEach(function (t) { t.stop(); });
    try { if (r.rctx && r.rctx !== ctx && r.rctx.state !== 'closed') r.rctx.close().catch(function () {}); } catch (e) { }
  }
  function cancelRecording() { if (rec) { teardown(rec); rec = null; } }
  function stopRecording() {
    if (!rec) return Promise.reject(new Error('not-recording'));
    const r = rec; rec = null;
    const wallSec = Math.max(0, (Date.now() - r.wall0) / 1000 - (r.pausedWallSec || 0));
    const mrDone = new Promise(function (resolve) {
      if (!r.mr || r.mr.state === 'inactive') { resolve(); return; }
      let done = false; const fin = function () { if (!done) { done = true; resolve(); } };
      r.mr.onstop = fin; setTimeout(fin, 1500);
      try { r.mr.requestData && r.mr.requestData(); } catch (e) {}
      try { r.mr.stop(); } catch (e) { fin(); }
    });
    try { r.src.disconnect(); r.proc.disconnect(); r.mute.disconnect(); } catch (e) { }
    r.proc.onaudioprocess = null;
    r.stream.getTracks().forEach(function (t) { t.stop(); });
    return mrDone.then(function () {
      const total = r.n;
      const all = new Float32Array(total); let o = 0;
      for (let i = 0; i < r.chunks.length && o < total; i++) { const a = r.chunks[i], k = Math.min(a.length, total - o); all.set(a.subarray(0, k), o); o += k; }
      const pcmSec = total / r.rate;
      const usePcm = pcmSec >= 0.2 && pcmSec >= wallSec * 0.4;
      const finish = function (samples, rate, rawSec) {
        try { if (r.rctx && r.rctx !== ctx && r.rctx.state !== 'closed') r.rctx.close().catch(function () {}); } catch (e) {}
        if (!samples || samples.length < rate * 0.05) return Promise.reject(Object.assign(new Error('no-voice'), { name: 'NoSamplesError' }));
        const cut = trim(samples, rate) || samples;
        const shaped = shape(cut, rate);
        const ds = downsample(shaped, rate);
        const dur = shaped.length / rate;
        const wav = encodeWav(ds.data, ds.rate);
        const key = newDraftKey();
        const job = draftChain.catch(function () {}).then(function () { return put(key, wav); }).then(function () { return get(key); }).then(function (back) {
          if (!back || back.byteLength !== wav.byteLength) throw new Error('save-verify-failed');
          return { raw: +rawSec.toFixed(2), dur: +dur.toFixed(2), trimmed: +Math.max(0, rawSec - dur).toFixed(2), rate: ds.rate, draftKey: key };
        });
        draftChain = job.then(function () {}, function () {});
        return job;
      };
      if (usePcm) return finish(all, r.rate, Math.max(pcmSec, Math.min(wallSec, pcmSec + 0.5)));
      if (r.mrChunks.length && r.mrBytes > 0) {
        const blob = new Blob(r.mrChunks, { type: (r.mr && r.mr.mimeType) || 'audio/webm' });
        return blob.arrayBuffer().then(function (ab) {
          const c = audioCtx();
          return new Promise(function (res, rej) { c.decodeAudioData(ab.slice(0), res, rej); });
        }).then(function (buf) {
          const ch = buf.getChannelData(0);
          if (buf.numberOfChannels > 1) { const ch2 = buf.getChannelData(1); for (let i = 0; i < ch.length; i++) ch[i] = (ch[i] + ch2[i]) / 2; }
          return finish(new Float32Array(ch), buf.sampleRate, buf.duration);
        }).catch(function () { return finish(all, r.rate, pcmSec); });
      }
      return finish(all, r.rate, pcmSec);
    });
  }

  /* 소리 구간만 남긴다. 아무 소리도 없으면 null */
  function trim(x, rate) {
    const w = Math.max(1, Math.round(CFG.WIN * rate)), n = Math.floor(x.length / w);
    if (n < 2) return null;
    const rms = new Float32Array(n); let peak = 0;
    for (let i = 0; i < n; i++) { let s = 0; for (let j = i * w, e = j + w; j < e; j++) s += x[j] * x[j]; rms[i] = Math.sqrt(s / w); if (rms[i] > peak) peak = rms[i]; }
    if (peak < CFG.FLOOR) return null;
    const th = Math.max(CFG.FLOOR, peak * 0.1);
    let a = 0; while (a < n && rms[a] < th) a++;
    let b = n - 1; while (b > a && rms[b] < th) b--;
    const pad = Math.round(CFG.TRIM_PAD * rate);
    const s = Math.max(0, a * w - pad), e = Math.min(x.length, (b + 1) * w + pad);
    if (e - s < CFG.MIN_VOICE_SEC * rate) return null;
    return x.slice(s, e);
  }
  /* 피크 정규화 + 앞뒤 페이드(루프 경계 '틱' 소리 방지) */
  function shape(x, rate) {
    let p = 0; for (let i = 0; i < x.length; i++) { const v = Math.abs(x[i]); if (v > p) p = v; }
    const g = p > 0 ? CFG.PEAK / p : 1, f = Math.min(Math.round(CFG.FADE * rate), x.length >> 1);
    for (let i = 0; i < x.length; i++) {
      let k = g; if (i < f) k *= i / f; else if (i >= x.length - f) k *= (x.length - 1 - i) / f;
      x[i] *= k;
    }
    return x;
  }
  /* 48k/44.1k → 절반으로 줄여 저장 용량을 반으로 (목소리 대역엔 충분) */
  function downsample(x, rate) {
    if (rate < 44100) return { data: x, rate: rate };
    const out = new Float32Array(x.length >> 1);
    for (let i = 0; i < out.length; i++) out[i] = (x[2 * i] + x[2 * i + 1]) * 0.5;
    return { data: out, rate: rate / 2 };
  }
  function encodeWav(x, rate) {
    const buf = new ArrayBuffer(44 + x.length * 2), v = new DataView(buf);
    const str = function (o, s) { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    str(0, 'RIFF'); v.setUint32(4, 36 + x.length * 2, true); str(8, 'WAVE'); str(12, 'fmt ');
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true);
    v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, x.length * 2, true);
    for (let i = 0, o = 44; i < x.length; i++, o += 2) { const s = Math.max(-1, Math.min(1, x[i])); v.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7FFF, true); }
    return buf;
  }

  /* ---------- 재생 ---------- */
  const cache = new Map();
  /* 디코딩 버퍼 캐시 상한 — 목소리 최대 100개(동시 재생 100개), 배경음은 현재 1개만 유지 */
  function cacheSet(key, b) {
    if (key.indexOf('bgm:') === 0) { cache.forEach(function (_, k) { if (k.indexOf('bgm:') === 0 && k !== key) cache.delete(k); }); }
    cache.delete(key); cache.set(key, b);
    let voice = 0; cache.forEach(function (_, k) { if (k.indexOf('bgm:') !== 0) voice++; });
    if (voice > CFG.MAX_SIMUL) { for (const k of cache.keys()) { if (k.indexOf('bgm:') !== 0 && k !== key && !live.has(k)) { cache.delete(k); if (--voice <= CFG.MAX_SIMUL) break; } } }
  }
  let current = null;
  function decode(ab) {
    const c = audioCtx();
    return new Promise(function (res, rej) { c.decodeAudioData(ab.slice(0), res, rej); });
  }
  function buffer(key) {
    if (cache.has(key)) return Promise.resolve(cache.get(key));
    return get(key).then(function (ab) {
      if (ab) return ab;
      const parts = key.split(':');
      if (parts[0] === 'wish' && parts.length === 3) return get('wish:' + parts[2]).then(function (old) {
        if (old) { put(key, old); return old; }
        /* 0.41.21 계정이 바뀌어(게스트↔관리자↔회원) 파일 키가 달라져도 같은 녹음을 찾아 전부 재생 */
        return tx('readonly', function (st2) { return st2.getAllKeys(); }).then(function (keys) {
          const hit = (keys || []).map(String).filter(function (k) { return k !== key && (k === 'wish:' + parts[2] || (k.indexOf('wish:') === 0 && k.slice(k.lastIndexOf(':') + 1) === parts[2])); })[0];
          if (!hit) return null;
          return get(hit).then(function (ab2) { if (ab2) put(key, ab2); return ab2; });
        }).catch(function () { return null; });
      });
      if (parts[0] === 'draft') return get(dk()).then(function (d) { return d || get('draft'); });   /* 0.41.13 들어보기: draft 키가 바뀌어도 파일 찾기 */
      return null;
    }).then(function (ab) { if (!ab) return null; return decode(ab).catch(function () { return decode(ab); }).then(function (b) { cacheSet(key, b); return b; }).catch(function () { return null; }); }); /* 0.41.21 디코딩 실패 시 한 번 더 시도, 실패해도 다른 녹음 재생은 계속 */
  }
  function gainFor(vol, silent) {
    if (silent) return 0;   /* 0.41.7 무가청: 볼륨을 낮추는 게 아니라 실제 출력 게인 0 */
    const v = Math.max(-20, Math.min(0, +vol || 0));
    return Math.pow(10, (v * CFG.DB_PER_STEP) / 20);
  }

  /* ---------- 녹음별 볼륨 · 중복재생 방지 · 기기 볼륨과 분리 ----------
     1) 녹음(소원)마다 자기 볼륨을 가진다. gainFor 는 소원별 vol 을 받아 개별 GainNode 에 적용한다.
     2) 같은 녹음이 동시에 두 번 재생되지 않는다. 재생 중인 key 를 Set 으로 들고, 새 재생이 들어오면
        같은 key 의 이전 소스만 끊는다(다른 소원은 계속). 8초 루프 틱이 겹쳐도 이중 재생이 생기지 않는다.
     3) 기기(스마트폰) 미디어 볼륨과 분리한다. audioCtx 의 destination 으로 바로 보내지 않고
        별도 master GainNode 를 거치되, 앱 안 볼륨은 이 gain 으로만 조절한다.
        (기기 하드웨어 볼륨은 OS 가 정하는 값이라 웹에서 바꿀 수 없다. 여기서 '분리'는 앱 볼륨이
         기기 볼륨 단계에 종속되지 않게 앱 안에서 독립적으로 계산된다는 뜻이다.)
     주의: '기기 볼륨과 완전히 무관하게 소리를 안 나게' 하려면 아래 OUTPUT_MODE 를 'silent' 로 둔다.
           그러면 소리는 스피커로 나가지 않고 재생·전달 카운트만 쌓인다(무가청 재생). */
  let OUTPUT_MODE = 'audible';          // 'audible' = 앱 볼륨으로 재생 / 'silent' = 소리 없이 카운트만
  let master = null, listenMaster = null, bgmMaster = null;
  const featureSound = { loop:{on:true,vol:100}, listen:{on:true,vol:100}, bgm:{on:true,vol:100} }; /* 0.41.24 기능별 소리 분리·개별 설정(사용자 설정만, 자동 해제 없음) */
  function featureGain(n){ const f=featureSound[n]; return !f||!f.on?0:Math.pow(Math.max(0,Math.min(100,+f.vol||0))/100,1.5); }   /* 0.41.16 기능마다 출력 분리: 녹음 루프/듣기/배경음 */
  let externalMute = false; const externalMuteSrc = new Set(); /* 0.41.20 기능별 토큰 — 같은 기능이 여러 번 켜도 한 번만, 끄면 확실히 풀린다(카운터 누적 무음 버그 수정) */
  let otherAppMute = false; /* 0.41.16 다른 앱 소리 감지 시 자동 무가청(게인 0, 재생·전달 계속), 끝나면 복원 */
  function listenActive() { let n=0; live.forEach(function(c){ if(c.channel==='listen') n++; }); return n>0; }
  /* ---------- 기기(스마트폰) 볼륨과 분리 ----------
     폰의 미디어 볼륨을 안드로이드에서 읽어(ATNativeAudio.getDeviceVolume) 그만큼 역보정한다.
     예) 폰 볼륨 50% → 앱 gain 2배, 25% → 4배. 그래서 폰 볼륨을 올리고 내려도
     알지톡 녹음 소리의 크기는 그대로다. 폰이 완전 음소거면 어떤 앱도 소리를 낼 수 없으니
     그때만 안내한다. 브라우저(다리 없음)에서는 보정 없이 1배로 둔다. */
  let devVol = 1, compTimer = null;
  const COMP_MAX = 4;                     // 과증폭(찌그러짐) 방지 상한
  function readDeviceVolume() {
    const b = window.ATNativeAudio;
    if (!b || !b.getDeviceVolume) { devVol = 1; return 1; }
    try { const v = +b.getDeviceVolume(); devVol = (isFinite(v) ? Math.max(0, Math.min(1, v)) : 1); } catch (e) { devVol = 1; }
    return devVol;
  }
  function deviceComp() {
    if (devVol <= 0.02) return 1;          // 음소거: 보정 불가(안내는 앱이 한다)
    return Math.min(COMP_MAX, 1 / devVol);
  }
  function applyMasterGain() {
    if (!ctx) return;
    if (master) { try { master.gain.setTargetAtTime(deviceComp()*featureGain('loop'), ctx.currentTime, 0.03); } catch (e) { master.gain.value = deviceComp()*featureGain('loop'); } }
    if (listenMaster) { try { listenMaster.gain.setTargetAtTime(deviceComp()*featureGain('listen'), ctx.currentTime, 0.03); } catch (e) { listenMaster.gain.value = deviceComp()*featureGain('listen'); } }
    if (bgmMaster) { try { bgmMaster.gain.setTargetAtTime(deviceComp()*featureGain('bgm'), ctx.currentTime, 0.03); } catch (e) { bgmMaster.gain.value = deviceComp()*featureGain('bgm'); } }
  }
  function startVolumeWatch() {
    if (compTimer) return;
    readDeviceVolume(); applyMasterGain();
    compTimer = setInterval(function () {     // 재생 중 폰 볼륨이 바뀌어도 따라가지 않게 계속 보정
      const before = devVol; readDeviceVolume();
      if (before !== devVol) applyMasterGain();
      checkOtherApp();   /* 0.41.16 다른 앱 소리와 겹치지 않게 자동 무가청/복원 */
      if (ctx && ctx.state !== 'running' && live.size > 0) ctx.resume().catch(function(){}); /* 0.41.20 컨텍스트 잠들면 재생 중인데 무음이던 것 자가 복구 */
    }, 300);
  }
  function stopVolumeWatch() { if (compTimer) { clearInterval(compTimer); compTimer = null; } }
  function masterGain() {
    const c = audioCtx();
    if (!master) { master = c.createGain(); master.gain.value = 1; master.connect(c.destination); }
    readDeviceVolume(); applyMasterGain();
    startVolumeWatch();
    return master;
  }
  function checkOtherApp() {
    const b = window.ATNativeAudio; let active = false;
    try { active = !!(b && b.isOtherAudioActive && b.isOtherAudioActive(live.size > 0 || bgms.size > 0)); } catch (e) { active = false; }
    if (active !== otherAppMute) { otherAppMute = active; applyLiveGain(); }
    return otherAppMute;
  }
  window.ATNativeOtherAudio = function (active) { otherAppMute = !!active; applyLiveGain(); };
  const live = new Map();               // key|채널 -> { s, g, vol, silent, channel } 녹음마다·채널마다 완전 분리
  function listenGain() { const c = audioCtx(); if (!listenMaster) { listenMaster = c.createGain(); listenMaster.connect(c.destination); } readDeviceVolume(); applyMasterGain(); startVolumeWatch(); return listenMaster; }
  function bgmGain() { const c = audioCtx(); if (!bgmMaster) { bgmMaster = c.createGain(); bgmMaster.connect(c.destination); } readDeviceVolume(); applyMasterGain(); startVolumeWatch(); return bgmMaster; }
  function play(key, vol, silent, forceAudible, channel) {
    channel = channel || 'loop'; const liveKey = key + '|' + channel; startVolumeWatch(); checkOtherApp();
    return buffer(key).then(function (b) { const c0 = audioCtx(); return (c0 && c0.state === 'suspended' ? Promise.race([c0.resume().catch(function(){}), new Promise(function(r){setTimeout(r,800);})]) : Promise.resolve()).then(function(){ return b; }); }).then(function (b) {
      if (!b) return false;
      const c = audioCtx();
      const prev = live.get(liveKey);
      /* 0.41.18 루프 채널은 쉬지 않고 계속 돈다 — 이미 재생 중이면 끊고 다시 시작하지 않고 볼륨·무가청만 갱신 */
      if (prev && channel === 'loop') { prev.vol = vol; prev.silent = forceAudible ? false : !!silent; applyLiveGain(); return true; }
      /* 0.41.24 들어보기·듣기는 클릭 한 번에 딱 한 번만 — 같은 녹음이 이미 듣기 채널에서 재생 중이면 다시 시작하지 않는다 */
      if (prev && channel === 'listen') return true;
      if (prev) { try { prev.s.stop(); } catch (e) { } live.delete(liveKey); }
      /* 0.41.14 듣기는 한 번에 하나만 — 이전 듣기를 끊고, 듣는 동안 루프·배경음은 무음이라 합쳐 들리지 않는다 */
      if (channel === 'listen') live.forEach(function (v, k) { if (v.channel === 'listen') { try { v.s.stop(); } catch (e) {} live.delete(k); } });
      /* 0.41.9: 다른 녹음은 끊지 않는다 — 최대 100개까지 동시에 재생. 넘으면 가장 오래된 것부터 정리 */
      while (live.size >= CFG.MAX_SIMUL) { const oldest = live.keys().next().value; const ov = live.get(oldest); try { ov.s.stop(); } catch (e) { } live.delete(oldest); }
      const silentOut = !forceAudible && OUTPUT_MODE === 'silent';   /* 0.41.12 듣기/들어보기는 무가청이어도 들리게 */
      const g = c.createGain();
      /* 소리 없이 재생: 녹음 버퍼를 실제로 재생하되 출력 게인을 0으로 둔다.
         스피커로는 아무 소리도 나가지 않고, 오디오 포커스도 요청하지 않아
         다른 앱(유튜브·음악)의 소리를 덕킹/중단시키지 않는다. */
      g.gain.value = channel === 'listen' ? Math.max(0.5, gainFor(vol, false)) : ((silentOut || silent) ? 0 : Math.max(0.15, gainFor(vol, false) / Math.sqrt(loopCount() + 1))); /* 0.41.21 겹쳐 들려도 전부 각각 재생 — 자동 음소거(다른 앱·다른 기능·듣기)가 녹음 루프를 무음으로 만들지 않는다. 무가청을 직접 켠 경우만 소리 0 */
      const s = c.createBufferSource(); s.buffer = b;
      s.connect(g); g.connect(channel === 'loop' ? masterGain() : listenGain());
      if (c.state === 'suspended') c.resume().catch(function () { });
      /* 0.41.18 루프 재생은 파일 전체를 쉬지 않고 반복(백그라운드 틱이 늦어도 끊기지 않음),
         들어보기·듣기는 반복 없이 딱 한 번만 온전히 재생 */
      s.loop = channel === 'loop'; if (channel !== 'loop') { s.loopStart = 0; s.loopEnd = 0; } let listenTimer = null;
      s.start(); if (channel === 'listen') { try { s.stop(c.currentTime + Math.max(0.05, b.duration) + 0.05); } catch (e) {} } /* 0.41.24 한 번 재생 후 확실히 종료, 반복 없음 */
      /* 오디오 포커스를 요청하지 않는다 — 다른 앱 소리를 끊거나 덕킹하지 않는다 */
      const cur = { s: s, g: g, key: key, vol: vol, silent: forceAudible ? false : !!silent, channel: channel, dur: b.duration, timer: listenTimer };
      live.set(liveKey, cur); if (channel === 'loop') current = cur; applyLiveGain();
      s.onended = function () {
        if (cur.timer) clearTimeout(cur.timer);
        if (live.get(liveKey) === cur) live.delete(liveKey); applyLiveGain();
        if (current === cur) current = null;
      };
      return true;
    });
  }
  function stop() {
    if (current) { const cur = current; current = null; if (cur.key) live.delete(cur.key + '|' + (cur.channel || 'loop')); try { cur.s.stop(); } catch (e) { } } /* 0.41.30 live 키는 key|채널 — 옛 키로 지우면 멈춘 소스가 남아 재재생이 무음이 됐다 */
  }
  function loopCount() { let n = 0; live.forEach(function (c) { if (c.channel === 'loop') n++; }); return n; }
  function stopWish(id) { const k = wk(id) + '|loop', cur = live.get(k); if (cur) { try { cur.s.stop(); } catch (e) { } live.delete(k); if (current === cur) current = null; applyLiveGain(); } }
  function setLiveVolume(id, vol) { const cur = live.get(wk(id) + '|loop'); if (cur) { cur.vol = vol; applyLiveGain(); } }
  function stopAll() {
    live.forEach(function (v) { try { v.s.stop(); } catch (e) { } });
    live.clear(); current = null;
    releaseNativeFocus();
    stopVolumeWatch();
  }

  /* ---------- 안드로이드 오디오 포커스 ----------
     유튜브·음악 앱이 소리를 내면 OS가 우리에게 '포커스를 잃었다'고 알린다.
     그때 재생을 멈추고, 우리가 소리를 낼 때만 포커스를 요청한다.
     브라우저에는 이 다리가 없으므로 조용히 넘어간다. */
  let focusHeld = false;
  function requestNativeFocus() {
    const b = window.ATNativeAudio;
    if (!b || focusHeld) return;
    try { b.requestAudioFocus(); focusHeld = true; } catch (e) { }
  }
  function releaseNativeFocus() {
    const b = window.ATNativeAudio;
    if (!b || !focusHeld) return;
    try { b.abandonAudioFocus(); } catch (e) { }
    focusHeld = false;
  }
  /* 네이티브가 포커스 상실을 알리면 바로 재생을 멈춘다 (중복 방지) */
  /* 다른 앱(유튜브 등)이 소리를 내기 시작해 포커스를 잃으면, 우리 쪽 재생도 완전히 멈춘다.
     잠깐 멈추는 것으로 끝내지 않고 '재생 정지' 상태로 두어야, 다음 8초 틱이 다시
     포커스를 뺏어 유튜브를 덕킹시키는 일이 없다. 사용자가 재생 버튼을 누르면 다시 시작한다. */
  window.ATNativeAudioLost = function () { /* 다른 앱과 연동하지 않는다 — 재생 유지 */ };
  function applyLiveGain() {   /* 무가청 켜고 끄기를 재생 중인 소리에도 즉시 적용, 끄면 원래 볼륨 복원 */
    const silentOut = OUTPUT_MODE === 'silent';
    const scale = 1 / Math.sqrt(Math.max(1, loopCount()));
    live.forEach(function (cur) {
      /* 녹음마다 자기 볼륨으로 분리 재생. 듣기 채널은 무가청·동시재생 보정과 따로 그 녹음 볼륨 그대로 */
      try { cur.g.gain.value = cur.channel !== 'loop' ? Math.max(0.5, gainFor(cur.vol, false)) : ((silentOut || cur.silent) ? 0 : Math.max(0.15, gainFor(cur.vol, false) * scale)); } catch (e) { } /* 0.41.21 무가청 직접 설정 외에는 전부 들리게, 최소 크기 보장 */
    });
    bgms.forEach(function (b) { try { b.g.gain.setTargetAtTime((silentOut || otherAppMute) ? 0 : BGM.GAIN /* 0.41.24 배경음 볼륨은 듣기·다른 기능 소리와 분리 */ * (typeof b.vol === 'number' ? gainFor(b.vol, false) : 1) / Math.sqrt(Math.max(1, bgms.size)), audioCtx().currentTime, 0.05); } catch (e) { } });
  }
  function setOutputMode(mode) { OUTPUT_MODE = (mode === 'silent') ? 'silent' : 'audible'; if (OUTPUT_MODE === 'audible') live.forEach(function (cur) { cur.silent = false; }); /* 0.41.9 무가청 해제하면 재생 중인 내 목소리 바로 들림 */ applyLiveGain(); return OUTPUT_MODE; }
  function setLiveSilent(id, silent) { const cur = live.get(wk(id) + '|loop'); if (cur) { cur.silent = !!silent; applyLiveGain(); } }
  function getOutputMode() { return OUTPUT_MODE; }

  /* ---------- 배경음 (빗소리·파도·우주) ----------
     sounds/<이름>.mp3 = [끝 0.5초] + 24초 한 주기 + [처음 0.5초]. 0.5~24.5초만 반복하면 이음매 없이 이어진다
     (mp3 디코더가 앞에 넣는 수십 ms 지연이 있어도 그 구간은 정확히 한 주기). 목소리와 별도 GainNode 로 섞고,
     켤 때·끌 때 서서히 커지고 작아진다. 목소리 stop() 과는 따로 움직인다. */
  const BGM = { names: ['rain', 'waves', 'cosmos'], PAD: 0.5, LOOP: 24, GAIN: 0.7 };
  const bgms = new Map(); let pendingBgm = {};   /* 0.41.13 배경음도 녹음마다 따로 */
  function bgmBuffer(name) {
    const key = 'bgm:' + name;
    if (cache.has(key)) return Promise.resolve(cache.get(key));
    return fetch('sounds/' + name + '.mp3').then(function (r) { if (!r.ok) throw new Error('bgm-' + r.status); return r.arrayBuffer(); })
      .then(decode).then(function (b) { cacheSet(key, b); return b; });
  }
  function startBgm(name, key, vol) {
    key = key || 'main';
    if (BGM.names.indexOf(name) < 0) { stopBgm(key); return Promise.resolve(false); }
    const cur = bgms.get(key); if (cur && cur.name === name) { if (typeof vol === 'number' && cur.vol !== vol) { cur.vol = vol; applyLiveGain(); } return Promise.resolve(true); } /* 0.41.30 같은 배경음이면 볼륨 변경도 반영 */
    pendingBgm[key] = name;
    return bgmBuffer(name).then(function (b) {
      if (pendingBgm[key] !== name) return false;
      const c = audioCtx(); stopBgm(key, true);
      const g = c.createGain(); g.gain.value = 0;
      const target = (OUTPUT_MODE === 'silent' || otherAppMute) ? 0 : BGM.GAIN /* 0.41.24 기능별 볼륨 분리 */ * (typeof vol === 'number' ? gainFor(vol, false) : 1) / Math.sqrt(Math.max(1, bgms.size + 1));
      g.gain.setTargetAtTime(target, c.currentTime, 0.35);
      const src = c.createBufferSource(); src.buffer = b; src.loop = true; src.loopStart = BGM.PAD; src.loopEnd = BGM.PAD + BGM.LOOP;
      src.connect(g); g.connect(bgmGain()); src.start(0, BGM.PAD); /* 0.41.16 배경음 전용 출력 분리 */
      bgms.set(key, { name: name, s: src, g: g, vol: vol });
      return true;
    }).catch(function () { return false; });
  }
  function stopBgm(key, keepPending) {
    if (!key) { Array.from(bgms.keys()).forEach(function (k) { stopBgm(k, keepPending); }); if (!keepPending) pendingBgm = {}; return; }
    if (!keepPending) delete pendingBgm[key];
    const b = bgms.get(key); if (!b) return;
    bgms.delete(key);
    try { const c = audioCtx(); b.g.gain.setTargetAtTime(0, c.currentTime, 0.12); b.s.stop(c.currentTime + 0.5); } catch (e) { }
  }
  function syncBgms(list) {   /* list: [{key,name,vol}] 녹음마다 자기 배경음·볼륨으로 분리 */
    const want = {};
    (list || []).forEach(function (x) { if (x && x.name && x.name !== 'none') { want[x.key] = x; startBgm(x.name, x.key, x.vol); } });
    Array.from(bgms.keys()).forEach(function (k) { if (!want[k] && k !== 'preview') stopBgm(k); });
  }

  /* ---------- 소원 단위 API ---------- */
  function commitDraft(id, draftKey) {
    const srcKey = draftKey || dk();
    const job = draftChain.catch(function () {}).then(function () {
      return get(srcKey).then(function (ab) { return ab || (srcKey === dk() ? get('draft') : null); }).then(function (ab) {
        if (!ab) return false;
        return put(wk(id), ab).then(function () { return get(wk(id)); }).then(function (back) {
          if (!back || back.byteLength !== ab.byteLength) return false;
          return del(srcKey).then(function () { cache.delete(srcKey); cache.delete(wk(id)); cache.delete('wish:' + id); return true; });
        });
      });
    });
    draftChain = job.then(function () {}, function () {});
    return job;
  }
  function removeWish(id) { cache.delete(wk(id)); cache.delete('wish:' + id); return del(wk(id)).then(function () { return del('wish:' + id); }); }
  function hasWish(id) { return get(wk(id)).then(function (ab) { return ab || get('wish:' + id); }).then(function (ab) { return !!ab; }); }
  function reset() { cache.clear(); stop(); stopBgm(); return tx('readwrite', function (s) { return s.clear(); }); }

  /* 첫 터치에서 오디오 잠금 해제 (iOS/Chrome 자동재생 정책) */
  ['pointerdown', 'touchend', 'keydown'].forEach(function (ev) {
    document.addEventListener(ev, function () { const c = audioCtx(); if (c && c.state === 'suspended') c.resume().catch(function () { }); }, { passive: true, capture: true });
  });
  /* 권한 창·화면 전환으로 가려져도 녹음을 취소하지 않는다 */

  window.ATEngine = {
    CFG: CFG, supported: supported,
    startRecording: startRecording, stopRecording: stopRecording, cancelRecording: cancelRecording,
    pauseRecording: pauseRecording, resumeRecording: resumeRecording, isPaused: isPaused, REC_MAX_SEC: CFG.REC_MAX_SEC,
    isRecording: function () { return !!rec; },
    level: function () { return rec ? rec.level : 0; },
    elapsed: function () {
      if (!rec) return 0;
      /* 0.41.6: AudioContext 시계가 멈춰도 타이머가 멈추지 않게 벽시계·샘플 수와 함께 본다 */
      const rc2 = rec.rctx || ctx; const pauseNow = rec.paused && rec.pauseAt && rc2 ? Math.max(0, rc2.currentTime - rec.pauseAt) : 0;
      const ctxT = rc2 ? Math.max(0, rc2.currentTime - rec.t0 - rec.pausedSec - pauseNow) : 0;
      const pauseWallNow = rec.paused && rec.pauseWallAt ? Math.max(0, (Date.now() - rec.pauseWallAt) / 1000) : 0;
      const wallT = Math.max(0, (Date.now() - (rec.wall0 || Date.now())) / 1000 - (rec.pausedWallSec || 0) - pauseWallNow);
      const sampleT = rec.rate ? rec.n / rec.rate : 0;
      return Math.max(ctxT, wallT, sampleT);
    },
    ensureRunning: function () { const c = audioCtx(); if (c && c.state !== 'running') c.resume().catch(function () {}); if (rec && rec.rctx && rec.rctx.state !== 'running') rec.rctx.resume().catch(function () {}); return rec && rec.rctx ? rec.rctx.state : (c ? c.state : 'none'); },
    recSamples: function () { return rec ? rec.n : 0; },
    preview: function (key, vol) { return play(key || dk(), (typeof vol === 'number' ? vol : 0), false, true, 'listen'); },
    playWish: function (id, vol, silent, forceAudible, channel) { return play(wk(id), vol, silent, forceAudible, channel); },
    listenWish: function (id, vol) { return play(wk(id), vol, false, true, 'listen'); }, setLiveVolume: setLiveVolume,
    setAccount: function (a) { acct = String(a || 'guest').replace(/[^a-zA-Z0-9_-]/g, '') || 'guest'; cache.clear(); },
    stop: stop, stopAll: stopAll, stopWish: stopWish, gainFor: gainFor, setOutputMode: setOutputMode, getOutputMode: getOutputMode, setLiveSilent: setLiveSilent, setExternalMute: function(v, src){ src = src || 'default'; if (v) externalMuteSrc.add(src); else externalMuteSrc.delete(src); externalMute = externalMuteSrc.size > 0; applyLiveGain(); return externalMute; }, clearExternalMute: function(){ externalMuteSrc.clear(); externalMute = false; applyLiveGain(); }, externalMuteInfo: function(){ return Array.from(externalMuteSrc); }, listenActive: listenActive, setFeatureSound: function(n,v){ if(featureSound[n]&&v){ featureSound[n]={on:v.on!==false,vol:Math.max(0,Math.min(100,+v.vol==null?100:+v.vol))}; applyMasterGain(); } return featureSound[n]; }, featureSound: function(){ return JSON.parse(JSON.stringify(featureSound)); }, otherAppMute: function(){ return checkOtherApp(); }, setOtherAppMute: function(v){ otherAppMute=!!v; applyLiveGain(); return otherAppMute; },
    /* 0.41.21 워치독: 재생 중이어야 할 녹음 중 빠진 것만 골라 다시 시작한다(전부 동시 재생 보장, 이미 도는 건 건드리지 않아 최적화) */
    ensureWishes: function (list) { let started = 0; (list || []).slice(0, 100).forEach(function (w) { const k = wk(w.id) + '|loop', cur = live.get(k); if (cur) { cur.vol = w.vol; cur.silent = !!w.silent; } else { started++; play(wk(w.id), w.vol, !!w.silent, false, 'loop').catch(function () {}); } }); if (list && list.length) { const c = audioCtx(); if (c && c.state !== 'running') c.resume().catch(function () {}); applyLiveGain(); } return started; },
    isPlaying: function () { return live.size > 0; }, liveCount: function () { return live.size; }, liveInfo: function () { return Array.from(live.values()).map(function(c){return {key:c.key,gain:c.g.gain.value,silent:c.silent,vol:c.vol,channel:c.channel};}); }, MAX_SIMUL: CFG.MAX_SIMUL, ctxState: function () { return ctx ? ctx.state : 'none'; },
    deviceVolume: function () { return readDeviceVolume(); }, deviceComp: deviceComp, COMP_MAX: COMP_MAX,
    BGM: BGM, startBgm: startBgm, stopBgm: stopBgm, syncBgms: syncBgms, bgmCount: function () { return bgms.size; },
    bgm: function () { const b = bgms.values().next().value; return b ? { name: b.name, loopStart: b.s.loopStart, loopEnd: b.s.loopEnd, count: bgms.size } : null; },
    commitDraft: commitDraft, removeWish: removeWish, hasWish: hasWish, reset: reset,
    _encodeWav: encodeWav, _trim: trim
  };
})();
