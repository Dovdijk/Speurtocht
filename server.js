'use strict';
const express = require('express');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const STATE_FILE = path.join(DATA_DIR, 'state.json');
const ADMIN_KEY = process.env.ADMIN_KEY || 'kerstman';
const DEFAULT_MINUTES = Number(process.env.DURATION_MIN) || 150; // standaard speelduur na de start
const MAX_ACCURACY = 120; // meter: slechtere GPS-meting wordt geweigerd

fs.mkdirSync(UPLOAD_DIR, { recursive: true });
const DOORS = JSON.parse(fs.readFileSync(path.join(__dirname, 'doors.json'), 'utf8'));
const TOTAL = DOORS.length;

/* Live locaties: alleen in het geheugen, niet op schijf. */
const live = {};   // id -> {name, lat, lng, acc, at}
const trail = [];  // laatste posities van de groep

function freshState() {
  return {
    found: 0,               // aantal gevonden deuren
    phase: 'riddle',        // riddle | task | done
    hints: {},              // deurindex -> 0..3 (2 hints + noodknop)
    roundsOwed: 0,
    roundsPaid: 0,
    latePenalty: false,
    checkins: [],
    attempts: [],
    helpRequests: [],
    photos: [],
    coordOverrides: {},
    finishedAt: null,
    startedAt: null,
    durationMin: DEFAULT_MINUTES
  };
}
let state;
try { state = Object.assign(freshState(), JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'))); }
catch (e) { state = freshState(); }
function save() {
  const tmp = STATE_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(state, null, 2));
  fs.renameSync(tmp, STATE_FILE);
}

function door(i) {
  const d = DOORS[i];
  const o = state.coordOverrides[i];
  return o ? Object.assign({}, d, o) : d;
}
function distance(lat1, lng1, lat2, lng2) {
  const R = 6371000, toRad = x => x * Math.PI / 180;
  const dLat = toRad(lat2 - lat1), dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}
function endTime() { return state.startedAt ? new Date(Date.parse(state.startedAt) + state.durationMin * 60000) : null; }
function notStarted(res) { if (state.startedAt) return false; res.status(409).json({ error: 'De speurtocht is nog niet gestart.' }); return true; }
function hintCost(level) { return level === 2 ? 2 : 1; } // level 0,1 = hint, 2 = noodknop

/* Wat de spelers zien. Toekomstige locaties en coördinaten gaan nooit naar de telefoon. */
function publicState() {
  const i = state.found;
  const out = {
    total: TOTAL,
    found: state.found,
    phase: state.phase,
    foundNames: DOORS.slice(0, state.found).map(d => d.name),
    roundsOpen: Math.max(0, state.roundsOwed - state.roundsPaid),
    roundsOwed: state.roundsOwed,
    roundsPaid: state.roundsPaid,
    latePenalty: state.latePenalty,
    started: !!state.startedAt,
    startTime: state.startedAt,
    endTime: state.startedAt ? endTime().toISOString() : null,
    now: new Date().toISOString(),
    helpPending: state.helpRequests.some(h => h.door === i && !h.handled)
  };
  if (state.startedAt && state.phase === 'riddle' && i < TOTAL) {
    const d = DOORS[i];
    const level = state.hints[i] || 0;
    out.door = {
      number: i + 1,
      raadsel: d.raadsel,
      minuten: d.minuten || null,
      revealed: [
        ...d.hints.slice(0, Math.min(level, 2)).map((t, k) => ({ label: 'Hint ' + (k + 1), text: t })),
        ...(level >= 3 ? [{ label: 'Adres', text: d.nood, maps: 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(d.nood) }] : [])
      ],
      nextLevel: level < 3 ? level : null,
      nextCost: level < 3 ? hintCost(level) : null
    };
  }
  if (state.phase === 'task' || state.phase === 'done') {
    const d = DOORS[state.found - 1];
    out.lastFound = { number: state.found, name: d.name, opdracht: d.opdracht };
  }
  if (state.phase === 'done') {
    out.finishedAt = state.finishedAt;
    out.hintsUsed = Object.values(state.hints).reduce((a, b) => a + b, 0);
  }
  return out;
}

const app = express();
app.use(express.json({ limit: '100kb' }));
app.use(express.static(path.join(__dirname, 'public'), { extensions: ['html'] }));
app.use('/vendor/leaflet', express.static(path.join(__dirname, 'node_modules', 'leaflet', 'dist')));

app.get('/api/state', (req, res) => res.json(publicState()));

app.post('/api/hint', (req, res) => {
  if (notStarted(res)) return;
  const i = state.found;
  if (state.phase !== 'riddle' || i >= TOTAL) return res.status(409).json({ error: 'Er is nu geen raadsel open.' });
  const level = state.hints[i] || 0;
  if (level >= 3) return res.status(409).json({ error: 'Alle hints zijn al gebruikt.' });
  if (typeof req.body.level === 'number' && req.body.level !== level) return res.json(publicState()); // dubbele klik
  state.hints[i] = level + 1;
  state.roundsOwed += hintCost(level);
  save();
  res.json(publicState());
});

app.post('/api/checkin', (req, res) => {
  if (notStarted(res)) return;
  const i = state.found;
  if (state.phase !== 'riddle' || i >= TOTAL) return res.status(409).json({ error: 'Inchecken kan nu niet.' });
  const lat = Number(req.body.lat), lng = Number(req.body.lng), acc = Number(req.body.accuracy) || 999;
  if (!isFinite(lat) || !isFinite(lng)) return res.status(400).json({ error: 'Geen locatie ontvangen.' });
  const d = door(i);
  const dist = distance(lat, lng, d.lat, d.lng);
  state.attempts.push({ door: i, at: new Date().toISOString(), lat, lng, acc, dist: Math.round(dist) });
  if (acc > MAX_ACCURACY) { save(); return res.json({ ok: false, reason: 'accuracy' }); }
  const ok = dist - Math.min(acc, 40) <= d.radius;
  if (!ok) { save(); return res.json({ ok: false, reason: 'far' }); }
  advance(i, { lat, lng, acc, dist: Math.round(dist) });
  res.json({ ok: true, state: publicState() });
});

function advance(i, info) {
  state.checkins.push(Object.assign({ door: i, at: new Date().toISOString() }, info));
  state.found = i + 1;
  state.helpRequests.forEach(h => { if (h.door === i) h.handled = true; });
  if (state.found >= TOTAL) {
    state.phase = 'done';
    state.finishedAt = new Date().toISOString();
    if (endTime() && new Date() > endTime() && !state.latePenalty) { state.latePenalty = true; state.roundsOwed += 1; }
  } else {
    state.phase = DOORS[i].opdracht ? 'task' : 'riddle'; // zonder opdracht: freebie
  }
  save();
}

app.post('/api/ping', (req, res) => {
  const id = String(req.body.id || '').slice(0, 40);
  const lat = Number(req.body.lat), lng = Number(req.body.lng), acc = Number(req.body.accuracy) || null;
  if (!id || !isFinite(lat) || !isFinite(lng)) return res.status(400).json({ error: 'Ongeldige locatie.' });
  const name = String(req.body.name || '').trim().slice(0, 30) || 'Onbekend';
  const at = new Date().toISOString();
  live[id] = { name, lat, lng, acc, at };
  trail.push({ lat, lng, at, name });
  if (trail.length > 1500) trail.splice(0, trail.length - 1500);
  res.json({ ok: true, done: state.phase === 'done' });
});

app.post('/api/help', (req, res) => {
  if (notStarted(res)) return;
  const i = state.found;
  if (state.phase !== 'riddle') return res.status(409).json({ error: 'Niet nodig.' });
  state.helpRequests.push({ door: i, at: new Date().toISOString(), lat: Number(req.body.lat) || null, lng: Number(req.body.lng) || null, handled: false });
  save();
  res.json(publicState());
});

const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (req, file, cb) => {
      const ext = /^video\//.test(file.mimetype) ? (path.extname(file.originalname || '').toLowerCase().replace(/[^.a-z0-9]/g, '') || '.mp4') : '.jpg';
      cb(null, Date.now() + '-' + crypto.randomBytes(4).toString('hex') + ext);
    }
  }),
  limits: { fileSize: 200 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(null, /^(image|video)\//.test(file.mimetype))
});

app.post('/api/photo', upload.single('photo'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Geen foto ontvangen.' });
  const type = req.body.type === 'drankje' ? 'drankje' : 'opdracht';
  if (type === 'drankje') {
    if (state.roundsPaid >= state.roundsOwed) { fs.unlink(req.file.path, () => {}); return res.status(409).json({ error: 'Er staan geen rondjes open.' }); }
    state.roundsPaid += 1;
  } else {
    if (state.phase !== 'task') { fs.unlink(req.file.path, () => {}); return res.status(409).json({ error: 'Er is nu geen opdracht open.' }); }
    state.phase = 'riddle';
  }
  state.photos.push({ file: req.file.filename, video: /^video\//.test(req.file.mimetype), type, door: type === 'opdracht' ? state.found - 1 : state.found, at: new Date().toISOString() });
  save();
  res.json(publicState());
});

/* ---------- beheer ---------- */
function admin(req, res, next) {
  const key = req.get('x-admin-key') || req.query.key;
  if (key !== ADMIN_KEY) return res.status(401).json({ error: 'Verkeerde beheercode.' });
  next();
}
app.get('/uploads/:file', admin, (req, res) => {
  const f = path.basename(req.params.file);
  res.sendFile(path.join(UPLOAD_DIR, f));
});
app.get('/api/admin', admin, (req, res) => {
  res.json({
    state,
    public: publicState(),
    defaultMinutes: DEFAULT_MINUTES,
    doors: DOORS.map((d, i) => { const x = door(i); return { name: d.name, lat: x.lat, lng: x.lng, radius: x.radius, nood: d.nood, raadsel: d.raadsel }; }),
    live: Object.entries(live).map(([id, p]) => Object.assign({ id }, p)),
    trail: trail.slice(-400),
    now: new Date().toISOString()
  });
});
app.post('/api/admin/:action', admin, (req, res) => {
  const a = req.params.action, i = state.found;
  if (a === 'start') {
    const m = Number(req.body.minutes);
    if (m >= 10 && m <= 600) state.durationMin = Math.round(m);
    state.startedAt = new Date().toISOString(); save(); return res.json({ ok: true });
  }
  if (a === 'extend') {
    if (!state.startedAt) return res.status(409).json({ error: 'Nog niet gestart.' });
    state.durationMin = Math.max(10, state.durationMin + (Number(req.body.minutes) || 0)); save(); return res.json({ ok: true });
  }
  if (a === 'force' && state.phase === 'riddle' && i < TOTAL) advance(i, { forced: true });
  else if (a === 'skip-task' && state.phase === 'task') { state.phase = 'riddle'; save(); }
  else if (a === 'rounds') { const n = Number(req.body.delta) || 0; state.roundsOwed = Math.max(state.roundsPaid, state.roundsOwed + n); save(); }
  else if (a === 'back' && state.found > 0) { state.found -= 1; state.phase = 'riddle'; state.finishedAt = null; save(); }
  else if (a === 'help-done') { state.helpRequests.forEach(h => h.handled = true); save(); }
  else if (a === 'coords') {
    const k = Number(req.body.door), lat = Number(req.body.lat), lng = Number(req.body.lng), radius = Number(req.body.radius);
    if (!(k >= 0 && k < TOTAL) || !isFinite(lat) || !isFinite(lng)) return res.status(400).json({ error: 'Ongeldige coördinaten.' });
    state.coordOverrides[k] = { lat, lng, radius: radius > 10 ? radius : door(k).radius };
    save();
  }
  else if (a === 'reset') { const keep = state.coordOverrides; state = freshState(); state.coordOverrides = keep; save(); }
  else return res.status(400).json({ error: 'Onbekende actie.' });
  res.json({ ok: true });
});

app.listen(PORT, () => console.log('Kerstspeurtocht draait op poort ' + PORT));
