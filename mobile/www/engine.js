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
  const CFG = { MAX_SEC: 8, DB_PER_STEP: 1, SILENT_CAP: -12, TRIM_PAD: 0.08, WIN: 0.02, MIN_VOICE_SEC: 0.35, FLOOR: 0.012, PEAK: 0.89, FADE: 0.01 };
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
  const put = function (k, v) { return tx('readwrite', function (s) { return s.put(v, k); }); };
  const get = function (k) { return tx('readonly', function (s) { return s.get(k); }); };
  const del = function (k) { return tx('readwrite', function (s) { return s.delete(k); }); };

  /* ---------- 녹음 ---------- */
  let rec = null;
  function startRecording() {
    if (!supported()) return Promise.reject(Object.assign(new Error('unsupported'), { name: 'NotSupportedError' }));
    if (rec) cancelRecording();
    const c = audioCtx();
    return navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } }).then(function (stream) {
      const src = c.createMediaStreamSource(stream);
      const proc = c.createScriptProcessor(4096, 1, 1);
      const mute = c.createGain(); mute.gain.value = 0;      // 출력은 무음(하울링 방지). 연결은 해야 onaudioprocess가 돈다
      const r = { stream: stream, src: src, proc: proc, mute: mute, chunks: [], n: 0, t0: c.currentTime, level: 0, rate: c.sampleRate };
      proc.onaudioprocess = function (e) {
        const d = e.inputBuffer.getChannelData(0);
        if (r.n < CFG.MAX_SEC * r.rate) { r.chunks.push(new Float32Array(d)); r.n += d.length; }
        let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] * d[i];
        r.level = Math.min(1, Math.sqrt(s / (d.length / 4)) * 5);
      };
      src.connect(proc); proc.connect(mute); mute.connect(c.destination);
      rec = r;
      return true;
    });
  }
  function teardown(r) {
    try { r.src.disconnect(); r.proc.disconnect(); r.mute.disconnect(); } catch (e) { }
    r.proc.onaudioprocess = null;
    r.stream.getTracks().forEach(function (t) { t.stop(); });
  }
  function cancelRecording() { if (rec) { teardown(rec); rec = null; } }
  function stopRecording() {
    if (!rec) return Promise.reject(new Error('not-recording'));
    const r = rec; rec = null; teardown(r);
    const total = Math.min(r.n, Math.round(CFG.MAX_SEC * r.rate));
    const all = new Float32Array(total); let o = 0;
    for (let i = 0; i < r.chunks.length && o < total; i++) { const a = r.chunks[i], k = Math.min(a.length, total - o); all.set(a.subarray(0, k), o); o += k; }
    const raw = total / r.rate;
    const cut = trim(all, r.rate);
    if (!cut) return Promise.reject(new Error('no-voice'));
    const shaped = shape(cut, r.rate);
    const ds = downsample(shaped, r.rate);
    cache.delete('draft');
    const dur = shaped.length / r.rate;
    return put('draft', encodeWav(ds.data, ds.rate)).then(function () {
      return { raw: +raw.toFixed(2), dur: +dur.toFixed(2), trimmed: +Math.max(0, raw - dur).toFixed(2), rate: ds.rate };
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
  let current = null;
  function decode(ab) {
    const c = audioCtx();
    return new Promise(function (res, rej) { c.decodeAudioData(ab.slice(0), res, rej); });
  }
  function buffer(key) {
    if (cache.has(key)) return Promise.resolve(cache.get(key));
    return get(key).then(function (ab) { if (!ab) return null; return decode(ab).then(function (b) { cache.set(key, b); return b; }); });
  }
  function gainFor(vol, silent) {
    let v = Math.max(-20, Math.min(0, +vol || 0));
    if (silent) v = Math.min(v, CFG.SILENT_CAP);
    return Math.pow(10, (v * CFG.DB_PER_STEP) / 20);
  }
  function play(key, vol, silent) {
    return buffer(key).then(function (b) {
      if (!b) return false;
      const c = audioCtx(); stop();
      const g = c.createGain(); g.gain.value = gainFor(vol, silent);
      const s = c.createBufferSource(); s.buffer = b; s.connect(g); g.connect(c.destination); s.start();
      const cur = { s: s, g: g }; current = cur;
      s.onended = function () { if (current === cur) current = null; };
      return true;
    });
  }
  function stop() { if (current) { try { current.s.stop(); } catch (e) { } current = null; } }

  /* ---------- 배경음 (빗소리·파도·우주) ----------
     sounds/<이름>.mp3 = [끝 0.5초] + 24초 한 주기 + [처음 0.5초]. 0.5~24.5초만 반복하면 이음매 없이 이어진다
     (mp3 디코더가 앞에 넣는 수십 ms 지연이 있어도 그 구간은 정확히 한 주기). 목소리와 별도 GainNode 로 섞고,
     켤 때·끌 때 서서히 커지고 작아진다. 목소리 stop() 과는 따로 움직인다. */
  const BGM = { names: ['rain', 'waves', 'cosmos'], PAD: 0.5, LOOP: 24, GAIN: 0.7 };
  let bgm = null, pendingBgm = null;
  function bgmBuffer(name) {
    const key = 'bgm:' + name;
    if (cache.has(key)) return Promise.resolve(cache.get(key));
    return fetch('sounds/' + name + '.mp3').then(function (r) { if (!r.ok) throw new Error('bgm-' + r.status); return r.arrayBuffer(); })
      .then(decode).then(function (b) { cache.set(key, b); return b; });
  }
  function startBgm(name) {
    if (BGM.names.indexOf(name) < 0) { stopBgm(); return Promise.resolve(false); }
    if (bgm && bgm.name === name) return Promise.resolve(true);
    pendingBgm = name;
    return bgmBuffer(name).then(function (b) {
      if (pendingBgm !== name) return false;                 // 받는 사이 다른 배경음이나 끄기를 골랐다
      const c = audioCtx(); stopBgm(true);
      const g = c.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(BGM.GAIN, c.currentTime, 0.35);
      const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = BGM.PAD; s.loopEnd = BGM.PAD + BGM.LOOP;
      s.connect(g); g.connect(c.destination); s.start(0, BGM.PAD);
      bgm = { name: name, s: s, g: g };
      return true;
    }).catch(function () { return false; });
  }
  function stopBgm(keepPending) {
    if (!keepPending) pendingBgm = null;
    if (!bgm) return;
    const b = bgm; bgm = null;
    try { const c = audioCtx(); b.g.gain.setTargetAtTime(0, c.currentTime, 0.12); b.s.stop(c.currentTime + 0.5); } catch (e) { }
  }

  /* ---------- 소원 단위 API ---------- */
  function commitDraft(id) {
    return get('draft').then(function (ab) {
      if (!ab) return false;
      return put('wish:' + id, ab).then(function () { return del('draft'); }).then(function () { cache.delete('draft'); cache.delete('wish:' + id); return true; });   // 다시 녹음이면 예전 목소리 캐시도 비운다
    });
  }
  function removeWish(id) { cache.delete('wish:' + id); return del('wish:' + id); }
  function hasWish(id) { return get('wish:' + id).then(function (ab) { return !!ab; }); }
  function exportWish(id) { return get(id === 'draft' ? 'draft' : 'wish:' + id).then(function (ab) { return ab ? new Blob([ab], { type: 'audio/wav' }) : null; }); }
  function reset() { cache.clear(); stop(); stopBgm(); return tx('readwrite', function (s) { return s.clear(); }); }

  /* 첫 터치에서 오디오 잠금 해제 (iOS/Chrome 자동재생 정책) */
  ['pointerdown', 'touchend', 'keydown'].forEach(function (ev) {
    document.addEventListener(ev, function () { const c = audioCtx(); if (c && c.state === 'suspended') c.resume().catch(function () { }); }, { passive: true, capture: true });
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden && rec) cancelRecording(); });

  window.ATEngine = {
    CFG: CFG, supported: supported,
    startRecording: startRecording, stopRecording: stopRecording, cancelRecording: cancelRecording,
    isRecording: function () { return !!rec; },
    level: function () { return rec ? rec.level : 0; },
    elapsed: function () { return rec && ctx ? Math.max(0, ctx.currentTime - rec.t0) : 0; },
    preview: function () { return play('draft', 0, false); },
    playWish: function (id, vol, silent) { return play('wish:' + id, vol, silent); },
    stop: stop, gainFor: gainFor,
    BGM: BGM, startBgm: startBgm, stopBgm: function () { stopBgm(); },
    bgm: function () { return bgm ? { name: bgm.name, loopStart: bgm.s.loopStart, loopEnd: bgm.s.loopEnd } : null; },
    commitDraft: commitDraft, removeWish: removeWish, hasWish: hasWish, exportWish: exportWish, reset: reset,
    _encodeWav: encodeWav, _trim: trim
  };
})();
