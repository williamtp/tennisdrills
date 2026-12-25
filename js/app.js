/* Tennis Star Training — all data stays on this device (localStorage + IndexedDB for photos/videos). */
(function () {
  'use strict';

  /* ================= storage ================= */
  const KEY = 'tennis-star-v1';
  const DEFAULT = () => ({
    v: 1, profile: null,
    settings: { length: 15, place: 'home', sound: true, voice: false },
    sessions: [], scores: {}, milestones: {}, badges: {}, plans: {}, pbCount: 0, mediaCount: 0,
    rewards: DEFAULT_REWARDS(), rewardsGiven: {},
  });
  /* Real-life rewards set by the parent. "every" = number of training days (full daily trainings) to earn it once.
     Defaults: ~2 weeks and ~1 month of training with a few rest days allowed. */
  function DEFAULT_REWARDS() {
    return [
      { id: 'r_snack', emoji: '🍭', name: 'Pick your own snack', every: 10 },
      { id: 'r_yes', emoji: '🎉', name: 'Yes Day!', every: 20 },
    ];
  }
  let data;
  try { data = Object.assign(DEFAULT(), JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { data = DEFAULT(); }
  const save = () => localStorage.setItem(KEY, JSON.stringify(data));

  /* ---- rewards ---- */
  const trainingDays = () => new Set(data.sessions.filter(s => !s.single).map(s => s.date)).size;
  function rewardState(r, days = trainingDays()) {
    const earned = Math.floor(days / r.every); const given = (data.rewardsGiven[r.id] || []).length;
    const into = days % r.every;
    return { earned, given, pending: Math.max(0, earned - given), into, left: r.every - into };
  }

  const MediaDB = {
    db: null,
    open() {
      if (this.db) return Promise.resolve(this.db);
      return new Promise((res, rej) => {
        const r = indexedDB.open('tennis-star-media', 1);
        r.onupgradeneeded = () => r.result.createObjectStore('media', { keyPath: 'id' });
        r.onsuccess = () => { this.db = r.result; res(this.db); };
        r.onerror = () => rej(r.error);
      });
    },
    async tx(mode, fn) {
      const db = await this.open();
      return new Promise((res, rej) => {
        const t = db.transaction('media', mode); const st = t.objectStore('media');
        const out = fn(st);
        t.oncomplete = () => res(out && out.result !== undefined ? out.result : out);
        t.onerror = () => rej(t.error);
      });
    },
    add(rec) { return this.tx('readwrite', st => st.put(rec)); },
    all() { return this.tx('readonly', st => st.getAll()); },
    del(id) { return this.tx('readwrite', st => st.delete(id)); },
  };
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

  /* ================= helpers ================= */
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = n => String(n).padStart(2, '0');
  const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const fromKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const fmtDate = k => fromKey(k).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  const mmss = s => `${Math.floor(s / 60)}:${pad(Math.max(0, Math.round(s % 60)))}`;
  const byId = id => DRILLS.find(d => d.id === id);
  /* Hand-checked videos only (js/videos.js). Played in-app via youtube-nocookie, no related videos from other channels. */
  function videoHtml(d) {
    const list = (typeof VIDEOS !== 'undefined' && VIDEOS[d.id]) || [];
    if (!list.length) return '';
    return `<div class="videos"><h3>🎬 Watch how it's done</h3>${list.map(v => `
      <div class="video" data-video="${esc(v.id)}"${v.start ? ` data-start="${Number(v.start)}"` : ''}>
        <button class="video-cover" aria-label="Play video: ${esc(v.title)}">
          <img src="https://i.ytimg.com/vi/${esc(v.id)}/hqdefault.jpg" alt="" loading="lazy"/><span class="play">▶</span>
        </button>
        <div class="video-meta"><b>${esc(v.title)}</b><div class="small">✅ ${esc(v.channel)}${v.note ? ` · ${esc(v.note)}` : ''}</div></div>
      </div>`).join('')}</div>`;
  }
  document.addEventListener('click', e => {
    const cover = e.target.closest('.video-cover'); if (!cover) return;
    const box = cover.closest('[data-video]'); const id = box.dataset.video; const start = box.dataset.start;
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0&playsinline=1&modestbranding=1${start ? '&start=' + start : ''}`;
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; f.title = 'Video';
    cover.replaceWith(f);
  });
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  function hash(str) { let h = 2166136261; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  function toast(msg) {
    const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
    document.body.appendChild(t); setTimeout(() => t.remove(), 2200);
  }
  function confetti(n = 45) {
    const box = $('#confetti'); const em = ['🎾', '⭐', '🎉', '🏆', '💛', '✨', '🌟'];
    for (let i = 0; i < n; i++) {
      const e = document.createElement('i'); e.textContent = em[i % em.length];
      e.style.left = Math.random() * 100 + 'vw'; e.style.animationDuration = 2 + Math.random() * 2.2 + 's';
      e.style.animationDelay = Math.random() * .6 + 's'; box.appendChild(e); setTimeout(() => e.remove(), 5200);
    }
  }

  /* ---- sound & voice ---- */
  let actx;
  function beep(freq = 660, dur = .15, delay = 0, type = 'sine') {
    if (!data.settings.sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + delay;
      o.type = type; o.frequency.value = freq; o.connect(g); g.connect(actx.destination);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.25, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.start(t); o.stop(t + dur + .05);
    } catch (e) { /* no audio */ }
  }
  const chime = () => [523, 659, 784, 1047].forEach((f, i) => beep(f, .25, i * .12, 'triangle'));
  function speak(text) {
    if (!data.settings.voice || !window.speechSynthesis) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF]/gu, ''));
    u.rate = .95; u.pitch = 1.1; speechSynthesis.speak(u);
  }
  let wakeLock = null;
  async function keepAwake(on) {
    try {
      if (on && 'wakeLock' in navigator) wakeLock = await navigator.wakeLock.request('screen');
      else if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
    } catch (e) { /* not supported */ }
  }

  /* ================= stats ================= */
  function bestOf(id) {
    const arr = data.scores[id] || []; if (!arr.length) return null;
    const d = byId(id); const vals = arr.map(x => x.v);
    return d && d.challenge && d.challenge.lowerIsBetter ? Math.min(...vals) : Math.max(...vals);
  }
  function stats() {
    const days = [...new Set(data.sessions.map(s => s.date))].sort();
    const set = new Set(days);
    let streak = 0; let d = new Date();
    if (!set.has(dayKey(d))) d = addDays(d, -1);
    while (set.has(dayKey(d))) { streak++; d = addDays(d, -1); }
    let best = 0, run = 0, prev = null;
    for (const k of days) {
      run = prev && dayKey(addDays(fromKey(prev), 1)) === k ? run + 1 : 1;
      best = Math.max(best, run); prev = k;
    }
    const totalMin = Math.round(data.sessions.reduce((a, s) => a + (s.secs || 0), 0) / 60);
    const stars = data.sessions.reduce((a, s) => a + (s.stars || 0), 0);
    const cats = new Set(); data.sessions.forEach(s => s.items.forEach(i => i.done && cats.add(i.cat)));
    return { streak, bestStreak: best, totalMin, stars, catsDone: cats.size, pbCount: data.pbCount, best: id => bestOf(id) ?? -1, days: set };
  }
  function levelOf(stars) {
    let i = 0; while (i + 1 < LEVELS.length && stars >= LEVELS[i + 1].stars) i++;
    const cur = LEVELS[i], next = LEVELS[i + 1];
    const pct = next ? Math.round((stars - cur.stars) / (next.stars - cur.stars) * 100) : 100;
    return { i, cur, next, pct };
  }

  /* ================= plan builder ================= */
  function buildPlan(key, length, place, salt = 0) {
    const r = rng(hash(key + '|' + length + '|' + place + '|' + salt));
    const theme = THEMES[fromKey(key).getDay()];
    const used = new Set(); const items = [];
    for (const [slot, secs] of TEMPLATES[length]) {
      const cat = slot === 'focus' ? theme.focus : slot === 'second' ? theme.second : slot;
      let pool = DRILLS.filter(d => d.cat === cat && d.where.includes(place) && !used.has(d.id));
      if (!pool.length) pool = DRILLS.filter(d => d.cat === cat && !used.has(d.id));
      const d = pool[Math.floor(r() * pool.length)];
      used.add(d.id); items.push({ id: d.id, cat: d.cat, secs });
    }
    return { key, length, place, salt, items };
  }
  function todayPlan() {
    const k = dayKey(); const s = data.settings;
    let p = data.plans[k];
    if (!p || p.length !== s.length || p.place !== s.place) {
      p = data.plans[k] = buildPlan(k, s.length, s.place, p ? p.salt : 0);
      const keys = Object.keys(data.plans).sort(); while (keys.length > 7) delete data.plans[keys.shift()];
      save();
    }
    return p;
  }

  /* ================= top bar / tabs ================= */
  let tab = 'today';
  function renderTop() {
    const st = stats();
    $('#topStats').innerHTML = `<span title="stars">⭐ ${st.stars}</span><span title="days in a row">🔥 ${st.streak}</span>`;
    $('#brandName').textContent = data.profile ? `${data.profile.name}'s Tennis` : 'Tennis Star';
    document.documentElement.style.setProperty('--kid', (data.profile && data.profile.color) || '#ff5d8f');
  }
  function render() {
    renderTop();
    $$('#tabs button').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    const v = $('#view');
    if (tab === 'today') v.innerHTML = viewToday();
    else if (tab === 'drills') v.innerHTML = viewDrills();
    else if (tab === 'progress') v.innerHTML = viewProgress();
    else if (tab === 'journal') { v.innerHTML = viewJournal(); loadMedia(); }
    window.scrollTo(0, 0);
  }
  $('#tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { tab = b.dataset.tab; render(); } });

  /* ================= TODAY ================= */
  function rewardsCard() {
    if (!data.rewards.length) return '';
    const days = trainingDays();
    return `<div class="card rewards-card">
      <h3>🎁 My rewards</h3>
      ${data.rewards.map(r => {
        const st = rewardState(r, days);
        return `${st.pending ? `<div class="reward-ready">
            <div class="re">${esc(r.emoji)}</div>
            <div class="grow"><b>You earned: ${esc(r.name)}${st.pending > 1 ? ` ×${st.pending}` : ''}!</b><div class="small">Show this to your grown-up 🥳</div></div>
            <button class="btn yellow" data-give="${esc(r.id)}">✓ Given</button>
          </div>` : ''}
          <div class="reward-row">
            <div class="re">${esc(r.emoji)}</div>
            <div class="grow"><div class="row between"><b>${esc(r.name)}</b><span class="small muted">${st.into}/${r.every}</span></div>
              <div class="level-bar"><div style="width:${(st.into / r.every) * 100}%;background:linear-gradient(90deg,#7c5cff,#ff5d8f)"></div></div>
              <div class="small muted">${st.left} more training day${st.left === 1 ? '' : 's'} to go!</div></div>
          </div>`;
      }).join('')}
      <div class="small muted">A training day = finishing a full daily training. 🎾</div>
    </div>`;
  }
  function viewToday() {
    const st = stats(); const lv = levelOf(st.stars); const p = todayPlan();
    const theme = THEMES[new Date().getDay()]; const s = data.settings;
    const doneToday = data.sessions.filter(x => x.date === dayKey() && !x.single);
    const total = p.items.reduce((a, i) => a + i.secs, 0);
    return `
      <div class="card hello">
        <div class="avatar">${esc(data.profile.avatar)}</div>
        <div class="grow">
          <h1>Hi ${esc(data.profile.name)}! 👋</h1>
          <div class="small muted"><b>${lv.cur.emoji} ${lv.cur.name}</b>${lv.next ? ` · ${lv.next.stars - st.stars} ⭐ to ${lv.next.emoji} ${lv.next.name}` : ' · Top level!'}</div>
          <div class="level-bar"><div style="width:${lv.pct}%"></div></div>
        </div>
      </div>
      ${doneToday.length ? `
        <div class="card done-banner">
          <div class="big-emoji">🏆</div>
          <h2>Training done today!</h2>
          <div>You earned ${doneToday.reduce((a, x) => a + x.stars, 0)} ⭐ — see you tomorrow, champ!</div>
        </div>` : ''}
      ${rewardsCard()}
      <div class="card theme-card">
        <div class="small" style="opacity:.85;font-weight:800">TODAY'S THEME</div>
        <h2>${CATS[theme.focus].emoji} ${theme.name}</h2>
        <div class="small">${Math.round(total / 60)} minutes · ${p.items.length} activities · ${s.place === 'home' ? '🏠 at home' : '🎾 on court'}</div>
      </div>
      <div class="card">
        <div class="row between">
          <div class="chips" data-set="length">
            ${[10, 15, 20].map(m => `<button class="chip ${s.length === m ? 'on' : ''}" data-v="${m}">⏱️ ${m} min</button>`).join('')}
          </div>
          <div class="chips" data-set="place">
            <button class="chip ${s.place === 'home' ? 'on' : ''}" data-v="home">🏠 Home</button>
            <button class="chip ${s.place === 'court' ? 'on' : ''}" data-v="court">🎾 Court</button>
          </div>
        </div>
        <ul class="plan-list">
          ${p.items.map((it, i) => {
            const d = byId(it.id); const c = CATS[d.cat];
            return `<li class="plan-item">
              <div class="thumb" data-open="${d.id}">${art(d.art)}</div>
              <div class="info" data-open="${d.id}">
                <span class="tag" style="background:${c.color}">${c.emoji} ${c.label}</span>
                <div class="name">${d.emoji} ${esc(d.name)}</div>
                <div class="small muted">${mmss(it.secs)} min${d.challenge ? ' · 🏅 record challenge' : ''}</div>
              </div>
              <button class="swap" data-swap="${i}" title="Swap for another activity">🔀</button>
            </li>`;
          }).join('')}
        </ul>
        <div class="row" style="margin-top:6px">
          <button class="btn ghost" id="reshuffle">🎲 New mix</button>
          <button class="btn primary big grow" id="startBtn">▶ ${doneToday.length ? 'Bonus training' : 'Start training!'}</button>
        </div>
      </div>
      <p class="small muted" style="text-align:center">${s.place === 'home'
        ? '🏠 Home tip: use a foam or red ball (or a balloon), clear some space and move anything breakable.'
        : '🎾 Court tip: use red balls and the small red court.'}</p>`;
  }
  $('#view').addEventListener('click', e => {
    const t = e.target;
    const chip = t.closest('.chips[data-set] .chip');
    if (chip) {
      const set = chip.parentElement.dataset.set; const v = chip.dataset.v;
      if (set === 'length') data.settings.length = Number(v);
      if (set === 'place') data.settings.place = v;
      if (set === 'cat') drillFilter.cat = v;
      if (set === 'dplace') drillFilter.place = v;
      save(); render(); return;
    }
    const give = t.closest('[data-give]');
    if (give) {
      const r = data.rewards.find(x => x.id === give.dataset.give);
      if (r && confirm(`Mark "${r.name}" as given?`)) {
        (data.rewardsGiven[r.id] = data.rewardsGiven[r.id] || []).push(dayKey());
        save(); render(); confetti(); chime();
      }
      return;
    }
    const sw = t.closest('[data-swap]');
    if (sw) {
      const p = todayPlan(); const i = Number(sw.dataset.swap); const cur = p.items[i];
      const inPlan = new Set(p.items.map(x => x.id));
      let pool = DRILLS.filter(d => d.cat === cur.cat && !inPlan.has(d.id) && d.where.includes(p.place));
      if (!pool.length) pool = DRILLS.filter(d => d.cat === cur.cat && !inPlan.has(d.id));
      if (!pool.length) { toast('No other activity of this type yet'); return; }
      const d = pool[Math.floor(Math.random() * pool.length)];
      p.items[i] = { id: d.id, cat: d.cat, secs: cur.secs }; save(); render(); return;
    }
    if (t.closest('#reshuffle')) {
      const p = todayPlan(); data.plans[p.key] = buildPlan(p.key, p.length, p.place, (p.salt || 0) + 1); save(); render(); return;
    }
    if (t.closest('#startBtn')) { startPlayer(todayPlan().items.map(x => ({ ...x })), false); return; }
    const op = t.closest('[data-open]'); if (op) { openDrill(op.dataset.open); return; }
    const pb = t.closest('[data-pb]'); if (pb) { openPbChart(pb.dataset.pb); return; }
    const cal = t.closest('[data-cal]'); if (cal) { calMonth = addDays(new Date(calMonth.getFullYear(), calMonth.getMonth() + Number(cal.dataset.cal), 1), 0); render(); return; }
    if (t.closest('#recBtn')) { $('#mediaInput').click(); return; }
    if (t.closest('#pickBtn')) { $('#mediaPick').click(); return; }
    const dm = t.closest('[data-delmedia]');
    if (dm) { if (confirm('Delete this photo/video? This cannot be undone.')) MediaDB.del(dm.dataset.delmedia).then(() => { data.mediaCount = Math.max(0, data.mediaCount - 1); save(); render(); }); return; }
  });
  $('#view').addEventListener('change', e => {
    const m = e.target.closest('[data-ms]');
    if (m) {
      if (m.checked) { data.milestones[m.dataset.ms] = dayKey(); confetti(25); chime(); }
      else delete data.milestones[m.dataset.ms];
      save(); render();
    }
  });

  /* ================= DRILLS LIBRARY ================= */
  const drillFilter = { cat: 'all', place: 'home' };
  function viewDrills() {
    const list = DRILLS.filter(d => (drillFilter.cat === 'all' || d.cat === drillFilter.cat) && (drillFilter.place === 'all' || d.where.includes(drillFilter.place)));
    return `
      <h2>📚 All activities</h2>
      <div class="chips" data-set="dplace" style="margin-bottom:8px">
        <button class="chip ${drillFilter.place === 'home' ? 'on' : ''}" data-v="home">🏠 Can do at home</button>
        <button class="chip ${drillFilter.place === 'all' ? 'on' : ''}" data-v="all">Show all</button>
      </div>
      <div class="chips" data-set="cat" style="margin-bottom:12px">
        <button class="chip ${drillFilter.cat === 'all' ? 'on' : ''}" data-v="all">All</button>
        ${Object.entries(CATS).map(([k, c]) => `<button class="chip ${drillFilter.cat === k ? 'on' : ''}" data-v="${k}">${c.emoji} ${c.label}</button>`).join('')}
      </div>
      <div class="drill-grid">
        ${list.map(d => {
          const c = CATS[d.cat]; const b = bestOf(d.id);
          return `<button class="drill-card" data-open="${d.id}">${art(d.art)}
            <div class="body"><span class="tag" style="background:${c.color}">${c.emoji} ${c.label}</span>
            <div class="name">${d.emoji} ${esc(d.name)}</div>
            <div class="small muted">${d.where.includes('home') ? '🏠 ' : ''}${d.where.includes('court') ? '🎾' : ''}${typeof VIDEOS !== 'undefined' && VIDEOS[d.id] ? ' 🎬' : ''}${b != null ? ` · 🏅 ${b} ${esc(d.challenge.unit)}` : ''}</div></div>
          </button>`;
        }).join('')}
      </div>`;
  }
  function drillDetailHtml(d) {
    const c = CATS[d.cat];
    return `
      <div style="text-align:center"><span class="tag" style="background:${c.color}">${c.emoji} ${c.label}</span></div>
      <h1 style="text-align:center">${d.emoji} ${esc(d.name)}</h1>
      ${art(d.art)}
      <ol class="steps">${d.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
      <div class="tip"><b>Coach tip:</b> ${esc(d.tip)}</div>
      <div class="variants"><div>🐢 <b>Easier:</b> ${esc(d.easier)}</div><div>💪 <b>Harder:</b> ${esc(d.harder)}</div></div>
      ${d.gear.length ? `<div class="gear">🧰 You need: ${d.gear.map(esc).join(', ')}</div>` : '<div class="gear">🧰 No equipment needed!</div>'}
      ${!d.where.includes('home') ? `<div class="home-tip">🎾 This one needs a court.</div>` : ''}
      ${d.challenge ? `<div class="small muted" style="margin-top:8px">🏅 Record: <b>${bestOf(d.id) ?? '—'}</b> ${esc(d.challenge.unit)}</div>` : ''}
      ${videoHtml(d)}`;
  }
  function openDrill(id) {
    const d = byId(id);
    showModal(`${drillDetailHtml(d)}
      <div class="row" style="margin-top:14px">
        <button class="btn" data-close>Close</button>
        <button class="btn primary grow" id="practiceOne">▶ Practice now (3 min)</button>
      </div>`);
    $('#practiceOne').onclick = () => { closeModal(); startPlayer([{ id: d.id, cat: d.cat, secs: 180 }], true); };
  }

  /* ================= PLAYER ================= */
  let P = null;
  function startPlayer(items, single) {
    P = { items, idx: 0, phase: 'drill', running: false, remaining: items[0].secs, endAt: 0, tick: null, results: [], single, startedAt: Date.now() };
    $('#overlay').classList.remove('hidden'); document.body.style.overflow = 'hidden';
    keepAwake(true); renderPlayer();
  }
  function closePlayer() {
    if (P) clearInterval(P.tick); P = null; keepAwake(false);
    if (window.speechSynthesis) speechSynthesis.cancel();
    $('#overlay').classList.add('hidden'); $('#overlay').innerHTML = ''; document.body.style.overflow = '';
    render();
  }
  function dotsHtml() {
    return `<div class="dots">${P.items.map((_, i) => `<i class="${i < P.idx ? 'done' : i === P.idx ? 'now' : ''}"></i>`).join('')}</div>`;
  }
  const RING = 2 * Math.PI * 54;
  function renderPlayer() {
    if (P.phase === 'finish') {
      $('#overlay').innerHTML = finishHtml(); bindFinish();
      $('#pClose').onclick = () => { saveFinishExtras(); closePlayer(); };
      return;
    }
    const it = P.items[P.idx]; const d = byId(it.id); const c = CATS[d.cat]; const o = $('#overlay');
    const top = `<div class="player-top"><button class="icon-btn" style="background:#fff" id="pClose" aria-label="Stop">✖</button>${dotsHtml()}<b>${P.idx + 1}/${P.items.length}</b></div>`;
    if (P.phase === 'drill') {
      o.innerHTML = `<div class="player">${top}
        <div class="cat"><span class="tag" style="background:${c.color}">${c.emoji} ${c.label}</span></div>
        <h1>${d.emoji} ${esc(d.name)}</h1>
        ${art(d.art)}
        <div class="timer-wrap">
          <div class="ring" id="ring"><svg width="132" height="132" viewBox="0 0 132 132"><circle class="bgc" cx="66" cy="66" r="54"/><circle class="fgc" id="ringFg" cx="66" cy="66" r="54" stroke-dasharray="${RING}" stroke-dashoffset="0"/></svg><div class="t" id="ringT">${mmss(P.remaining)}</div></div>
          <div class="timer-btns">
            <button class="btn primary" id="pGo">${P.running ? '⏸ Pause' : '▶ Go!'}</button>
            <button class="btn yellow" id="pDone">✓ Done</button>
            <button class="btn small" id="pSkip">Skip ⏭</button>
          </div>
        </div>
        <ol class="steps">${d.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
        <div class="tip"><b>Coach tip:</b> ${esc(d.tip)}</div>
        <div class="variants"><div>🐢 <b>Easier:</b> ${esc(d.easier)}</div><div>💪 <b>Harder:</b> ${esc(d.harder)}</div></div>
        ${d.gear.length ? `<div class="gear">🧰 ${d.gear.map(esc).join(', ')}</div>` : ''}
        ${d.challenge ? `<div class="home-tip">🏅 Challenge: <b>${esc(d.challenge.q)}</b> — record: <b>${bestOf(d.id) ?? '—'}</b> ${esc(d.challenge.unit)}</div>` : ''}
        ${data.settings.voice ? `<div class="row" style="margin-top:10px"><button class="btn" id="pSpeak">🔊 Read again</button></div>` : ''}
        ${videoHtml(d)}
      </div>`;
      updateRing();
      $('#pGo').onclick = toggleTimer;
      $('#pDone').onclick = () => toResult();
      $('#pSkip').onclick = () => { P.results[P.idx] = { ...it, done: false }; nextDrill(); };
      const sp = $('#pSpeak'); if (sp) sp.onclick = () => speak(`${d.name}. ${d.steps.join('. ')}. Coach tip: ${d.tip}`);
      speak(`${d.name}. ${d.steps.join('. ')}`);
    } else if (P.phase === 'result') {
      const r = P.results[P.idx] || (P.results[P.idx] = { ...it, done: true, rating: 0, score: null });
      const best = bestOf(d.id);
      o.innerHTML = `<div class="player result">${top}
        <h1>${d.emoji} ${esc(d.name)}</h1>
        ${d.challenge ? `<h2>🏅 ${esc(d.challenge.q)}?</h2>
          <div class="stepper"><button data-step="-1">−</button><input id="scoreIn" type="number" inputmode="numeric" min="0" value="${r.score ?? ''}" placeholder="?"/><button data-step="1">+</button><button data-step="5" style="font-size:1rem">+5</button></div>
          <div class="pb-note">${best != null ? `Record so far: <b>${best}</b> ${esc(d.challenge.unit)}${d.challenge.lowerIsBetter ? ' (lower is better)' : ''}` : 'First try — this will be your first record!'}</div>` : ''}
        <h2>How did it go?</h2>
        <div class="faces">
          ${[[1, '😅', 'Tricky'], [2, '🙂', 'Good'], [3, '🤩', 'Awesome']].map(([v, e, l]) => `<button data-rate="${v}" class="${r.rating === v ? 'on' : ''}">${e}<small>${l}</small></button>`).join('')}
        </div>
        <button class="btn primary big" id="pNext">${P.idx + 1 < P.items.length ? 'Next activity ➜' : 'Finish 🏁'}</button>
      </div>`;
      $$('[data-rate]', o).forEach(b => b.onclick = () => { r.rating = Number(b.dataset.rate); beep(600 + r.rating * 150, .12); $$('[data-rate]', o).forEach(x => x.classList.toggle('on', x === b)); });
      const si = $('#scoreIn');
      if (si) {
        si.oninput = () => { r.score = si.value === '' ? null : Math.max(0, Number(si.value)); };
        $$('[data-step]', o).forEach(b => b.onclick = () => { r.score = Math.max(0, (r.score || 0) + Number(b.dataset.step)); si.value = r.score; beep(880, .05); });
      }
      $('#pNext').onclick = () => { if (!r.rating) r.rating = 2; nextDrill(); };
    }
    $('#pClose').onclick = () => {
      if (confirm('Stop this training? Progress from this session will not be saved.')) closePlayer();
    };
  }
  function updateRing() {
    const fg = $('#ringFg'); if (!fg) return;
    const it = P.items[P.idx];
    fg.setAttribute('stroke-dashoffset', RING * (1 - P.remaining / it.secs));
    $('#ringT').textContent = mmss(P.remaining);
    $('#ring').classList.toggle('ending', P.remaining <= 10);
  }
  function toggleTimer() {
    if (P.running) { clearInterval(P.tick); P.running = false; }
    else {
      P.running = true; P.endAt = Date.now() + P.remaining * 1000; beep(880, .12);
      if (window.speechSynthesis) speechSynthesis.cancel();
      P.tick = setInterval(() => {
        const left = Math.max(0, Math.ceil((P.endAt - Date.now()) / 1000));
        if (left !== P.remaining) { P.remaining = left; if (left <= 3 && left > 0) beep(990, .1); updateRing(); }
        if (left <= 0) { clearInterval(P.tick); P.running = false; chime(); speak("Time's up! Great job!"); toResult(); }
      }, 250);
    }
    $('#pGo').textContent = P.running ? '⏸ Pause' : '▶ Go!';
  }
  function toResult() {
    clearInterval(P.tick); P.running = false;
    const it = P.items[P.idx];
    P.results[P.idx] = { ...it, done: true, rating: 0, score: null, used: it.secs - P.remaining };
    P.phase = 'result'; renderPlayer(); window.scrollTo(0, 0); $('#overlay').scrollTop = 0;
  }
  function nextDrill() {
    P.idx++;
    if (P.idx >= P.items.length) { completeSession(); return; }
    P.phase = 'drill'; P.remaining = P.items[P.idx].secs; renderPlayer(); $('#overlay').scrollTop = 0;
  }

  function completeSession() {
    const before = stats(); const lvBefore = levelOf(before.stars);
    const k = dayKey(); const pbs = [];
    let stars = 0;
    P.results.forEach(r => {
      if (!r || !r.done) return;
      stars += r.rating || 2;
      const d = byId(r.id);
      if (d.challenge && r.score != null && !isNaN(r.score)) {
        const prev = bestOf(d.id);
        const isPb = prev == null ? r.score > 0 : (d.challenge.lowerIsBetter ? r.score < prev && r.score > 0 : r.score > prev);
        (data.scores[d.id] = data.scores[d.id] || []).push({ date: k, v: r.score });
        if (isPb && prev != null) { pbs.push({ id: d.id, v: r.score, prev }); stars += 2; data.pbCount++; }
      }
    });
    const doneCount = P.results.filter(r => r && r.done).length;
    if (!P.single && doneCount === P.items.length) stars += 3;
    const secs = Math.max(60, Math.round((Date.now() - P.startedAt) / 1000));
    const sess = { id: uid(), date: k, ts: Date.now(), secs: Math.min(secs, P.items.reduce((a, i) => a + i.secs, 0) + 600), single: P.single,
      items: P.results.filter(Boolean).map(r => ({ id: r.id, cat: r.cat, done: r.done, rating: r.rating || 0, score: r.score ?? null })), stars, mood: null, note: '' };
    const daysBefore = trainingDays();
    data.sessions.push(sess);
    const daysAfter = trainingDays();
    P.newRewards = data.rewards.filter(r => Math.floor(daysAfter / r.every) > Math.floor(daysBefore / r.every));
    const after = stats();
    const newBadges = BADGES.filter(b => !data.badges[b.id] && b.test(data, after));
    newBadges.forEach(b => data.badges[b.id] = k);
    save();
    const lvAfter = levelOf(after.stars);
    P.phase = 'finish'; P.sess = sess; P.pbs = pbs; P.newBadges = newBadges; P.levelUp = lvAfter.i > lvBefore.i ? lvAfter.cur : null; P.after = after;
    renderPlayer(); $('#overlay').scrollTop = 0; chime(); confetti();
  }
  function finishHtml() {
    const s = P.sess;
    return `<div class="player celebrate">
      <div class="player-top"><button class="icon-btn" style="background:#fff" id="pClose" aria-label="Close">✖</button><div class="grow"></div></div>
      <div class="huge">🏆</div>
      <h1>Amazing work, ${esc(data.profile.name)}!</h1>
      <h2>+${s.stars} ⭐</h2>
      ${P.newRewards.map(r => `<div class="card reward-unlocked"><div class="re-big">${esc(r.emoji)}</div><div class="small" style="font-weight:900;letter-spacing:.08em">🎁 REWARD UNLOCKED!</div><h2>${esc(r.name)}</h2><div>Show this to your grown-up!</div></div>`).join('')}
      <div class="muted">🔥 ${P.after.streak} day${P.after.streak === 1 ? '' : 's'} in a row · ${Math.round(s.secs / 60)} min of tennis</div>
      ${P.levelUp ? `<div class="card" style="margin-top:12px"><div style="font-size:3rem">${P.levelUp.emoji}</div><h2>LEVEL UP! You are now a ${P.levelUp.name}!</h2></div>` : ''}
      ${P.pbs.length ? `<div class="card" style="margin-top:12px"><h2>📈 New records!</h2>${P.pbs.map(p => { const d = byId(p.id); return `<div><b>${d.emoji} ${esc(d.name)}</b>: ${p.v} ${esc(d.challenge.unit)} <span class="muted">(was ${p.prev})</span></div>`; }).join('')}</div>` : ''}
      ${P.newBadges.length ? `<div class="card" style="margin-top:12px"><h2>🎖️ New badge${P.newBadges.length > 1 ? 's' : ''}!</h2><div class="new-badges">${P.newBadges.map(b => `<div class="badge"><div class="e">${b.emoji}</div><div class="n">${b.name}</div><div class="d">${b.desc}</div></div>`).join('')}</div></div>` : ''}
      <div class="card" style="margin-top:12px;text-align:left">
        <h3>How do you feel?</h3>
        <div class="moods">${['🤩', '😄', '🙂', '😐', '😴'].map(m => `<button data-mood="${m}">${m}</button>`).join('')}</div>
        <label class="f">📝 Note (what went well, what to work on)</label>
        <textarea id="noteIn" rows="2" placeholder="e.g. Backhand felt better today!"></textarea>
        <div class="row" style="margin-top:10px">
          <button class="btn" id="fRec">📷 Record photo/video</button>
          <button class="btn" id="fPick">🖼️ Add from gallery</button>
        </div>
        <div class="small muted" id="fMediaMsg"></div>
      </div>
      <button class="btn primary big" id="fDone">Save & finish ✓</button>
    </div>`;
  }
  function bindFinish() {
    $$('[data-mood]').forEach(b => b.onclick = () => { P.sess.mood = b.dataset.mood; $$('[data-mood]').forEach(x => x.classList.toggle('on', x === b)); });
    $('#fRec').onclick = () => { mediaTarget = P.sess.id; $('#mediaInput').click(); };
    $('#fPick').onclick = () => { mediaTarget = P.sess.id; $('#mediaPick').click(); };
    $('#fDone').onclick = () => { saveFinishExtras(); closePlayer(); confetti(30); };
  }
  function saveFinishExtras() {
    const n = $('#noteIn'); const s = data.sessions.find(x => x.id === P.sess.id);
    if (s) { s.mood = P.sess.mood; s.note = n ? n.value.trim() : ''; save(); }
  }

  /* ================= media ================= */
  let mediaTarget = null;
  async function onMedia(e) {
    const f = e.target.files && e.target.files[0]; e.target.value = '';
    if (!f) return;
    const capEl = $('#capIn');
    const caption = capEl && capEl.value.trim() ? capEl.value.trim() : (mediaTarget ? 'Training day' : '');
    try {
      await MediaDB.add({ id: uid(), date: dayKey(), ts: Date.now(), type: f.type, blob: f, caption, sessionId: mediaTarget });
      data.mediaCount++;
      const b = BADGES.find(x => x.id === 'b_movie');
      if (!data.badges[b.id]) { data.badges[b.id] = dayKey(); toast('🎖️ New badge: Movie Star!'); }
      save();
      const msg = $('#fMediaMsg'); if (msg) msg.textContent = '✅ Saved to the journal!'; else toast('✅ Saved to the journal');
      if (tab === 'journal' && !P) render();
    } catch (err) { alert('Could not save this file (the device may be out of space).'); }
    mediaTarget = null;
  }
  $('#mediaInput').addEventListener('change', onMedia);
  $('#mediaPick').addEventListener('change', onMedia);

  /* ================= PROGRESS ================= */
  let calMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  function sparkline(arr, lower) {
    if (arr.length < 2) return '<svg class="spark"></svg>';
    const vals = arr.map(x => x.v); const mx = Math.max(...vals), mn = Math.min(...vals); const span = mx - mn || 1;
    const pts = vals.map((v, i) => `${(i / (vals.length - 1)) * 104 + 3},${33 - ((lower ? mx - v : v - mn) / span) * 28}`).join(' ');
    return `<svg class="spark" viewBox="0 0 110 36"><polyline points="${pts}" fill="none" stroke="#2bb673" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
  }
  function bigChart(arr, unit, lower) {
    const W = 340, H = 180, L = 34, B = 26, T = 12, R = 10;
    const vals = arr.map(x => x.v); const mx = Math.max(...vals, 1); const n = vals.length;
    const x = i => L + (n === 1 ? (W - L - R) / 2 : i / (n - 1) * (W - L - R));
    const y = v => T + (1 - v / mx) * (H - T - B);
    const grid = [0, .5, 1].map(f => `<line x1="${L}" x2="${W - R}" y1="${y(mx * f)}" y2="${y(mx * f)}" stroke="#e5ebf0"/><text x="${L - 6}" y="${y(mx * f) + 4}" font-size="11" text-anchor="end" fill="#6b7a8c">${Math.round(mx * f)}</text>`).join('');
    const pts = vals.map((v, i) => `${x(i)},${y(v)}`).join(' ');
    let bestIdx = 0; vals.forEach((v, i) => { if (lower ? v < vals[bestIdx] : v > vals[bestIdx]) bestIdx = i; });
    return `<svg class="chart" viewBox="0 0 ${W} ${H}">${grid}
      <polyline points="${pts}" fill="none" stroke="#2bb673" stroke-width="3" stroke-linejoin="round"/>
      ${vals.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="${i === bestIdx ? 6 : 4}" fill="${i === bestIdx ? '#ffbe0b' : '#2bb673'}" stroke="#fff" stroke-width="1.5"/>`).join('')}
      <text x="${L}" y="${H - 6}" font-size="11" fill="#6b7a8c">${fmtDate(arr[0].date)}</text>
      <text x="${W - R}" y="${H - 6}" font-size="11" text-anchor="end" fill="#6b7a8c">${fmtDate(arr[n - 1].date)}</text>
    </svg>`;
  }
  function openPbChart(id) {
    const d = byId(id); const arr = data.scores[id] || [];
    showModal(`<h2>${d.emoji} ${esc(d.name)}</h2><div class="muted">${esc(d.challenge.q)} (${esc(d.challenge.unit)})${d.challenge.lowerIsBetter ? ' — lower is better' : ''}</div>
      <div class="card" style="margin-top:10px">${bigChart(arr, d.challenge.unit, d.challenge.lowerIsBetter)}</div>
      <div class="card">${arr.slice().reverse().map(x => `<div class="row between"><span>${fmtDate(x.date)}</span><b>${x.v}</b></div>`).join('')}</div>
      <button class="btn" data-close>Close</button>`);
  }
  function viewProgress() {
    const st = stats(); const lv = levelOf(st.stars);
    // calendar
    const y = calMonth.getFullYear(), m = calMonth.getMonth();
    const first = new Date(y, m, 1); const daysIn = new Date(y, m + 1, 0).getDate();
    const offset = (first.getDay() + 6) % 7; // Monday first
    const perDay = {}; data.sessions.forEach(s => perDay[s.date] = (perDay[s.date] || 0) + 1);
    let cells = ''; for (let i = 0; i < offset; i++) cells += '<div class="d empty"></div>';
    for (let d = 1; d <= daysIn; d++) {
      const k = `${y}-${pad(m + 1)}-${pad(d)}`; const n = perDay[k] || 0;
      cells += `<div class="d ${n ? (n > 1 ? 'has2' : 'has') : ''} ${k === dayKey() ? 'today' : ''}">${n ? '🎾' : d}</div>`;
    }
    const monthCount = Object.keys(perDay).filter(k => k.startsWith(`${y}-${pad(m + 1)}`)).length;
    // personal bests
    const pbList = DRILLS.filter(d => d.challenge && (data.scores[d.id] || []).length);
    // minutes per category
    const catSecs = {}; data.sessions.forEach(s => s.items.forEach(i => { if (i.done) { const t = (s.secs / Math.max(1, s.items.length)); catSecs[i.cat] = (catSecs[i.cat] || 0) + t; } }));
    const maxCat = Math.max(1, ...Object.values(catSecs));
    return `
      <h2>📈 ${esc(data.profile.name)}'s progress</h2>
      <div class="stats" style="margin-bottom:14px">
        <div class="stat"><b>${data.sessions.length}</b><span>trainings</span></div>
        <div class="stat"><b>${st.totalMin}</b><span>minutes</span></div>
        <div class="stat"><b>🔥 ${st.streak}</b><span>days in a row</span></div>
        <div class="stat"><b>${st.bestStreak}</b><span>best streak</span></div>
      </div>
      <div class="card">
        <div class="row"><div class="avatar" style="font-size:2rem;width:54px;height:54px">${lv.cur.emoji}</div>
          <div class="grow"><b>Level ${lv.i + 1}: ${lv.cur.name}</b> · ⭐ ${st.stars}
          <div class="level-bar"><div style="width:${lv.pct}%"></div></div>
          <div class="small muted">${lv.next ? `${lv.next.stars - st.stars} more stars to ${lv.next.emoji} ${lv.next.name}` : 'Highest level reached! 🏆'}</div></div></div>
      </div>
      <div class="card">
        <div class="row between"><button class="btn" data-cal="-1">◀</button><b>${first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })} · ${monthCount} day${monthCount === 1 ? '' : 's'}</b><button class="btn" data-cal="1">▶</button></div>
        <div class="cal" style="margin-top:10px">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(x => `<div class="h">${x}</div>`).join('')}${cells}</div>
      </div>
      <div class="card">
        <h3>🏅 Personal records</h3>
        ${pbList.length ? pbList.map(d => { const arr = data.scores[d.id]; return `<div class="pb-row" data-pb="${d.id}" style="cursor:pointer">
          <span style="font-size:1.4rem">${d.emoji}</span><div class="nm">${esc(d.name)}<div class="small muted">${esc(d.challenge.q)} · ${arr.length} tr${arr.length === 1 ? 'y' : 'ies'}</div></div>
          ${sparkline(arr, d.challenge.lowerIsBetter)}<div class="best">${bestOf(d.id)}<div class="small muted">${esc(d.challenge.unit)}</div></div></div>`; }).join('')
          : '<p class="muted">Finish activities with a 🏅 challenge to start tracking records.</p>'}
      </div>
      <div class="card bars">
        <h3>⏱️ Practice by skill</h3>
        ${Object.entries(CATS).map(([k, c]) => `<div class="bar"><span class="lbl">${c.emoji} ${c.label}</span><div class="track"><div class="fill" style="width:${((catSecs[k] || 0) / maxCat) * 100}%;background:${c.color}"></div></div><span class="small">${Math.round((catSecs[k] || 0) / 60)}m</span></div>`).join('')}
      </div>
      <div class="card">
        <h3>🎁 Rewards received</h3>
        ${(() => {
          const got = []; data.rewards.forEach(r => (data.rewardsGiven[r.id] || []).forEach(d => got.push({ r, d })));
          Object.keys(data.rewardsGiven).filter(id => !data.rewards.some(r => r.id === id)).forEach(id => data.rewardsGiven[id].forEach(d => got.push({ r: { emoji: '🎁', name: 'Reward' }, d })));
          got.sort((a, b) => b.d.localeCompare(a.d));
          return got.length ? got.map(g => `<div class="row between" style="padding:6px 0;border-bottom:1px solid #eef2f6"><span>${esc(g.r.emoji)} <b>${esc(g.r.name)}</b></span><span class="small muted">${fmtDate(g.d)}</span></div>`).join('')
            : `<p class="muted">No rewards yet. Keep training — the first one is ${Math.min(...data.rewards.map(r => rewardState(r).left), Infinity)} training days away!</p>`;
        })()}
      </div>
      <div class="card">
        <h3>🎖️ Badges (${Object.keys(data.badges).length}/${BADGES.length})</h3>
        <div class="badges">${BADGES.map(b => `<div class="badge ${data.badges[b.id] ? '' : 'locked'}"><div class="e">${b.emoji}</div><div class="n">${b.name}</div><div class="d">${data.badges[b.id] ? fmtDate(data.badges[b.id]) : esc(b.desc)}</div></div>`).join('')}</div>
      </div>
      <div class="card">
        <h3>✅ Red-ball skill checklist</h3>
        <p class="small muted">Tick a skill when you see it happen (at home, in a lesson or at the club).</p>
        ${MILESTONES.map(ms => `<label class="milestone"><input type="checkbox" data-ms="${ms.id}" ${data.milestones[ms.id] ? 'checked' : ''}/><span>${CATS[ms.cat].emoji} ${esc(ms.text)}</span><span class="when">${data.milestones[ms.id] ? fmtDate(data.milestones[ms.id]) : ''}</span></label>`).join('')}
      </div>`;
  }

  /* ================= JOURNAL ================= */
  function viewJournal() {
    const hist = data.sessions.slice().reverse();
    return `
      <h2>🎬 Video & photo journal</h2>
      <div class="card">
        <p class="small muted" style="margin-top:0">Film a stroke every few weeks to see how it improves. Files stay on this device only.</p>
        <input type="text" id="capIn" placeholder="Caption, e.g. Forehand — December"/>
        <div class="row" style="margin-top:10px">
          <button class="btn primary" id="recBtn">📷 Record now</button>
          <button class="btn" id="pickBtn">🖼️ Choose from gallery</button>
        </div>
      </div>
      <div class="media-grid" id="mediaGrid"><p class="muted">Loading…</p></div>
      <div class="card" style="margin-top:14px">
        <h3>📝 Training history</h3>
        ${hist.length ? hist.map(s => `<div class="hist-item"><div class="m">${s.mood || '🎾'}</div><div class="grow">
          <b>${fmtDate(s.date)}</b> · ${Math.round(s.secs / 60)} min · ⭐ ${s.stars}${s.single ? ' · single activity' : ''}
          <div class="small muted">${s.items.map(i => { const d = byId(i.id); return d ? `${d.emoji} ${esc(d.name)}${i.score != null ? ` (${i.score})` : ''}${i.done ? '' : ' ⏭'}` : ''; }).join(' · ')}</div>
          ${s.note ? `<div class="small">“${esc(s.note)}”</div>` : ''}</div></div>`).join('') : '<p class="muted">No trainings yet — go to Today and press Start!</p>'}
      </div>`;
  }
  const objUrls = [];
  async function loadMedia() {
    const grid = $('#mediaGrid'); if (!grid) return;
    objUrls.splice(0).forEach(u => URL.revokeObjectURL(u));
    let items = [];
    try { items = await MediaDB.all(); } catch (e) { grid.innerHTML = '<p class="muted">Photo/video storage is not available in this browser.</p>'; return; }
    items.sort((a, b) => b.ts - a.ts);
    if (!items.length) { grid.innerHTML = '<p class="muted">No photos or videos yet.</p>'; return; }
    grid.innerHTML = items.map(m => {
      const u = URL.createObjectURL(m.blob); objUrls.push(u);
      const media = (m.type || '').startsWith('video') ? `<video src="${u}" controls playsinline preload="metadata"></video>` : `<img src="${u}" alt="">`;
      return `<div class="media-item">${media}<div class="cap row between"><span><b>${fmtDate(m.date)}</b>${m.caption ? ' · ' + esc(m.caption) : ''}</span><button class="btn small danger" data-delmedia="${m.id}">🗑</button></div></div>`;
    }).join('');
  }

  /* ================= modal / settings / onboarding ================= */
  function showModal(html, locked) {
    const m = $('#modal'); m.innerHTML = `<div class="sheet">${html}</div>`; m.classList.remove('hidden');
    m.onclick = e => { if (!locked && (e.target === m || e.target.closest('[data-close]'))) closeModal(); };
  }
  function closeModal() { $('#modal').classList.add('hidden'); $('#modal').innerHTML = ''; }

  const AVATARS = ['🎾', '🦄', '🐱', '🐶', '🦊', '🐼', '🐰', '🦋', '🐯', '🐸', '🌟', '👑'];
  const COLORS = ['#ff5d8f', '#7c5cff', '#3a86ff', '#06b58a', '#ff8a3d', '#f4a100', '#e63946', '#00a6d6'];
  function profileForm(p) {
    return `
      <label class="f">Player's first name (or nickname)</label>
      <input type="text" id="pfName" maxlength="20" value="${esc(p.name || '')}" placeholder="e.g. Champ"/>
      <label class="f">Pick an avatar</label>
      <div class="pick-grid" id="pfAvatar">${AVATARS.map(a => `<button data-v="${a}" class="${p.avatar === a ? 'on' : ''}">${a}</button>`).join('')}</div>
      <label class="f">Favourite colour</label>
      <div class="pick-grid" id="pfColor">${COLORS.map(c => `<button data-v="${c}" class="color-dot ${p.color === c ? 'on' : ''}" style="background:${c}"></button>`).join('')}</div>`;
  }
  function bindPick(id, obj, key) {
    $$(`#${id} button`).forEach(b => b.onclick = () => { obj[key] = b.dataset.v; $$(`#${id} button`).forEach(x => x.classList.toggle('on', x === b)); });
  }
  function onboarding() {
    const p = { name: '', avatar: '🎾', color: '#ff5d8f' };
    showModal(`<div style="text-align:center;font-size:3.5rem">🎾</div><h1 style="text-align:center">Welcome to Tennis Star!</h1>
      <p class="muted" style="text-align:center">10–20 minutes of fun tennis every day, made for red-ball players. Almost everything can be done at home!</p>
      ${profileForm(p)}
      <button class="btn primary big" id="pfGo" style="margin-top:16px">Let's play! 🚀</button>`, true);
    bindPick('pfAvatar', p, 'avatar'); bindPick('pfColor', p, 'color');
    $('#pfGo').onclick = () => {
      p.name = $('#pfName').value.trim() || 'Champ';
      data.profile = p; save(); closeModal(); render(); confetti(30);
    };
  }
  const REWARD_IDEAS = [
    { emoji: '🎬', name: 'Movie night — she picks the film', every: 7 },
    { emoji: '🍕', name: 'She picks dinner', every: 10 },
    { emoji: '🎾', name: 'New tennis balls or wristband', every: 15 },
    { emoji: '🏊', name: 'Special outing', every: 30 },
  ];
  function rewardRow(r) {
    return `<div class="rw-row" data-rid="${esc(r.id)}">
      <input type="text" class="rw-emoji" maxlength="4" value="${esc(r.emoji)}" aria-label="Emoji"/>
      <input type="text" class="rw-name" maxlength="40" value="${esc(r.name)}" placeholder="Reward name" aria-label="Reward name"/>
      <label class="rw-every-l">every <input type="number" class="rw-every" min="1" max="365" value="${Number(r.every) || 10}" aria-label="Training days"/> days</label>
      <button class="btn small danger" data-rwdel title="Remove">✖</button>
    </div>`;
  }
  function openSettings() {
    const p = { ...data.profile }; const s = data.settings;
    showModal(`<h2>⚙️ Settings</h2>
      ${profileForm(p)}
      <label class="f">Sound & voice</label>
      <label class="milestone"><input type="checkbox" id="stSound" ${s.sound ? 'checked' : ''}/> 🔔 Beeps & timer sounds</label>
      <label class="milestone"><input type="checkbox" id="stVoice" ${s.voice ? 'checked' : ''}/> 🗣️ Coach voice reads the instructions out loud</label>
      <label class="f">🎁 Rewards (for grown-ups)</label>
      <p class="small muted" style="margin-top:0">She earns a reward each time she reaches the number of training days. Example: 10 ≈ every 2 weeks, 20 ≈ every month, with a few rest days allowed.</p>
      <div id="rwList">${data.rewards.map(rewardRow).join('')}</div>
      <div class="chips" style="margin:8px 0">
        ${REWARD_IDEAS.map((x, i) => `<button class="chip" data-idea="${i}">+ ${x.emoji} ${esc(x.name)}</button>`).join('')}
        <button class="chip" data-idea="-1">+ Other…</button>
      </div>
      <label class="f">Backup</label>
      <p class="small muted" style="margin-top:0">Progress is saved on this device. Export a backup file now and then (photos/videos are not included).</p>
      <div class="row"><button class="btn" id="stExport">⬇️ Export backup</button><button class="btn" id="stImport">⬆️ Import backup</button></div>
      <label class="f">Danger zone</label>
      <button class="btn danger" id="stReset">Reset all progress</button>
      <div class="row" style="margin-top:16px"><button class="btn" data-close>Cancel</button><button class="btn primary grow" id="stSave">Save</button></div>`);
    bindPick('pfAvatar', p, 'avatar'); bindPick('pfColor', p, 'color');
    $('#rwList').onclick = e => { const x = e.target.closest('[data-rwdel]'); if (x) x.closest('.rw-row').remove(); };
    $$('[data-idea]').forEach(b => b.onclick = () => {
      const i = Number(b.dataset.idea); const idea = i >= 0 ? REWARD_IDEAS[i] : { emoji: '🎁', name: '', every: 10 };
      $('#rwList').insertAdjacentHTML('beforeend', rewardRow({ id: 'r_' + uid(), ...idea }));
      if (i < 0) $('#rwList .rw-row:last-child .rw-name').focus();
    });
    $('#stSave').onclick = () => {
      data.rewards = $$('#rwList .rw-row').map(row => ({
        id: row.dataset.rid,
        emoji: $('.rw-emoji', row).value.trim() || '🎁',
        name: $('.rw-name', row).value.trim(),
        every: Math.max(1, Math.round(Number($('.rw-every', row).value) || 10)),
      })).filter(r => r.name);
      p.name = $('#pfName').value.trim() || data.profile.name;
      data.profile = p; s.sound = $('#stSound').checked; s.voice = $('#stVoice').checked;
      save(); closeModal(); render(); toast('Saved ✓');
    };
    $('#stExport').onclick = () => {
      const blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `tennis-star-backup-${dayKey()}.json`; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    };
    $('#stImport').onclick = () => $('#importInput').click();
    $('#stReset').onclick = () => {
      if (confirm('Delete ALL trainings, records, badges and checklist? (Photos/videos stay in the journal.) This cannot be undone.')) {
        const keepProfile = data.profile, keepRewards = data.rewards; data = DEFAULT(); data.profile = keepProfile; data.rewards = keepRewards; save(); closeModal(); render(); toast('Progress reset');
      }
    };
  }
  $('#importInput').addEventListener('change', async e => {
    const f = e.target.files[0]; e.target.value = ''; if (!f) return;
    try {
      const obj = JSON.parse(await f.text());
      if (!obj || !Array.isArray(obj.sessions) || !obj.profile) throw new Error('bad');
      if (!confirm(`Replace current progress with this backup (${obj.sessions.length} trainings)?`)) return;
      data = Object.assign(DEFAULT(), obj); save(); closeModal(); render(); toast('Backup imported ✓');
    } catch (err) { alert('This file is not a Tennis Star backup.'); }
  });
  $('#settingsBtn').onclick = () => data.profile && openSettings();

  /* ================= boot ================= */
  if (!data.profile) { renderTop(); onboarding(); } else render();
  // refresh "today" when the app is reopened on a new day
  let lastDay = dayKey();
  document.addEventListener('visibilitychange', () => { if (!document.hidden && dayKey() !== lastDay && !P) { lastDay = dayKey(); render(); } });
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
