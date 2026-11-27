(function () {
  const $ = id => document.getElementById(id);
  const view = $('view');
  let S = null;            // laatste state van de server
  let current = 'kaart';   // kaart | raadsel | rondjes
  let shownFound = null;   // welke stand de kaart het laatst liet zien (voor de animatie)
  let busy = false;
  let message = null;      // {text, bad}

  /* ---------- wie ben jij + live locatie ---------- */
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  let playerName = store('speurNaam') || '';
  let deviceId = store('speurId');
  if (!deviceId) { deviceId = Math.random().toString(36).slice(2) + Date.now().toString(36); store('speurId', deviceId); }
  let watchId = null, lastPing = 0, liveOn = false;
  function startLive() {
    if (liveOn || !navigator.geolocation) return;
    liveOn = true;
    watchId = navigator.geolocation.watchPosition(p => {
      const now = Date.now();
      if (now - lastPing < 15000) return;
      lastPing = now;
      fetch('/api/ping', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: deviceId, name: playerName, lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy }) })
        .then(r => r.json()).then(j => { if (j.done && watchId !== null) { navigator.geolocation.clearWatch(watchId); watchId = null; } }).catch(() => {});
    }, () => {}, { enableHighAccuracy: true, maximumAge: 10000, timeout: 30000 });
  }
  function renderNaam() {
    view.innerHTML = `<div class="panel">
      <div class="card"><div class="label">Welkom bij de kerstspeurtocht</div>
        <p class="riddle">Hoe heet je?</p>
        <label for="naam" class="muted">Je naam</label>
        <input id="naam" type="text" autocomplete="given-name" maxlength="30" style="font:inherit;font-size:17px;padding:12px;border:1.5px solid var(--line);border-radius:12px">
        <p class="muted">Tijdens de speurtocht ziet de organisatie op een kaart waar jullie zijn, zodat ze kunnen helpen als het misgaat. Na de laatste deur stopt dat vanzelf.</p>
        <div id="naam-fout" class="notice bad" hidden>Vul eerst je naam in.</div>
      </div>
      <div class="spacer"></div>
      <button type="button" class="btn red" id="naam-ok">Doe mee</button>
    </div>`;
    const go = () => {
      const v = $('naam').value.trim();
      if (!v) { $('naam-fout').hidden = false; $('naam').focus(); return; }
      playerName = v; store('speurNaam', v); startLive(); render();
    };
    $('naam-ok').onclick = go;
    $('naam').addEventListener('input', () => { $('naam-fout').hidden = true; });
    $('naam').addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
  }

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  async function api(path, body) {
    const r = await fetch(path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {});
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'Er ging iets mis. Probeer het opnieuw.');
    return j;
  }

  function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('show'), 2800); }

  function confirmBox(title, text, yes) {
    return new Promise(res => {
      $('modal-title').textContent = title; $('modal-text').textContent = text; $('modal-yes').textContent = yes || 'Ja';
      const m = $('modal'); m.hidden = false; $('modal-yes').focus();
      const done = v => { m.hidden = true; $('modal-yes').onclick = $('modal-no').onclick = null; res(v); };
      $('modal-yes').onclick = () => done(true); $('modal-no').onclick = () => done(false);
    });
  }

  /* ---------- timer ---------- */
  let clockOffset = 0;
  function tick() {
    if (!S) return;
    const now = Date.now() + clockOffset, start = Date.parse(S.startTime), end = Date.parse(S.endTime);
    const el = $('timer');
    if (S.phase === 'done') { el.textContent = 'Binnen!'; el.classList.remove('late'); return; }
    if (!S.started) { el.textContent = 'Nog niet gestart'; el.classList.remove('late'); return; }
    const left = Math.round((end - now) / 1000);
    if (left < 0) { el.textContent = 'Te laat!'; el.classList.add('late'); return; }
    const h = Math.floor(left / 3600), m = Math.floor(left % 3600 / 60), s = left % 60;
    el.textContent = h + ':' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
    el.classList.remove('late');
  }
  setInterval(tick, 1000);

  /* ---------- views ---------- */
  function doorsStrip() {
    let h = '<div class="doors" aria-label="' + S.found + ' van ' + S.total + ' deurtjes open">';
    for (let i = 1; i <= S.total; i++) {
      const cls = ['door']; if (i === S.total) cls.push('star');
      if (i <= S.found) cls.push('done'); else if (i === S.found + 1) cls.push('next');
      h += '<div class="' + cls.join(' ') + '">' + (i <= S.found ? '✓' : (i === S.total ? '★' : i)) + '</div>';
    }
    return h + '</div>';
  }

  function renderKaart() {
    const from = shownFound == null ? S.found : Math.min(shownFound, S.found);
    let sheet;
    if (!S.started) {
      sheet = `<div class="sheet-row"><div class="big">Bijna beginnen!</div></div>
        <p class="muted">De organisatie geeft zo het startsignaal. Dan verschijnt hier het eerste raadsel en begint de klok te lopen.</p>
        <button type="button" class="btn red" disabled>Wachten op de start</button>`;
    } else if (S.phase === 'done') {
      sheet = `<div class="sheet-row"><div class="big">De eindbestemming is gevonden!</div></div>
        <p class="muted">Alle ${S.total} deurtjes zijn open.</p>
        <button type="button" class="btn red" data-go="einde">Naar de eindafrekening</button>`;
    } else if (S.phase === 'task') {
      sheet = `<div class="sheet-row"><div class="big">Deur ${S.lastFound.number} is open</div></div>
        <p class="muted">${esc(S.lastFound.name)}. Doe eerst de kerstopdracht.</p>
        <button type="button" class="btn red" data-go="opdracht">Naar de kerstopdracht</button>`;
    } else {
      sheet = `<div class="sheet-row"><div class="big">Deur ${S.found + 1} <small>van ${S.total}</small></div><span class="muted">${S.found} open</span></div>
        <p class="muted">${S.total - S.found - 1 > 0 ? 'Nog ' + (S.total - S.found - 1) + ' deurtjes tot de geheime eindbestemming.' : 'Dit is het laatste deurtje.'}</p>
        <button type="button" class="btn red" data-go="raadsel">Open het raadsel</button>`;
    }
    view.innerHTML = `<div class="map" id="map">${window.KerstKaart.render(from, S.total)}</div><div class="sheet">${sheet}</div>`;
    if (from !== S.found) {
      const [x, y] = window.KerstKaart.santaPos(S.found);
      requestAnimationFrame(() => requestAnimationFrame(() => {
        const s = document.getElementById('santa-pos');
        if (s) s.style.transform = 'translate(' + x + 'px,' + y + 'px)';
        setTimeout(() => { if (current === 'kaart') { $('map').innerHTML = window.KerstKaart.render(S.found, S.total); } }, 2500);
      }));
    }
    shownFound = S.found;
  }

  function renderRaadsel() {
    const d = S.door;
    if (!d) { current = 'kaart'; return render(); }
    const hints = d.revealed.map(h => `<div class="hint"><b>${esc(h.label)}</b> · ${esc(h.text)}${h.maps ? ` · <a href="${esc(h.maps)}" target="_blank" rel="noopener">Open in Google Maps</a>` : ''}</div>`).join('');
    let hintBtn = '';
    if (d.nextLevel !== null) {
      const name = d.nextLevel === 2 ? 'Noodknop: toon het adres' : 'Hint ' + (d.nextLevel + 1);
      const cost = d.nextCost === 2 ? 'iedereen 2 drankjes' : 'iedereen 1 drankje';
      hintBtn = `<button type="button" class="btn ghost" id="hint">${name} (${cost})</button>`;
    }
    const msg = message ? `<div class="notice ${message.bad ? 'bad' : ''}">${esc(message.text)}</div>` : '';
    const help = S.helpPending
      ? '<p class="cost">Hulpverzoek verstuurd. De organisatie kijkt mee.</p>'
      : '<button type="button" class="btn link" id="help">Lukt inchecken niet? Vraag de organisatie om hulp</button>';
    view.innerHTML = `<div class="panel">
      <button type="button" class="back" data-go="kaart">← Kaart</button>
      ${doorsStrip()}
      <div class="card"><div class="label">Deur ${d.number} · Wat zoeken jullie?</div><p class="riddle">${esc(d.raadsel)}</p>${d.minuten ? `<p class="muted">Ongeveer ${d.minuten} minuten lopen vanaf de vorige plek.</p>` : ''}</div>
      ${hints}
      ${hintBtn}
      <div class="spacer"></div>
      ${msg}
      <p class="cost">Waar dit is, zie je pas als jullie er staan.</p>
      <button type="button" class="btn red" id="checkin" ${busy ? 'disabled' : ''}>${busy ? 'Locatie zoeken…' : 'Zijn we er? Open de deur'}</button>
      ${help}
    </div>`;
    if ($('hint')) $('hint').onclick = askHint;
    $('checkin').onclick = checkin;
    if ($('help')) $('help').onclick = askHelp;
  }

  function renderOpdracht() {
    const f = S.lastFound;
    view.innerHTML = `<div class="panel">
      <button type="button" class="back" data-go="kaart">← Kaart</button>
      <div class="opened"><div class="opened-inner"><div class="label">Deur ${f.number} is open</div><h2>${esc(f.name)}</h2></div></div>
      <div class="card"><div class="label green">Kerstopdracht</div><p style="margin:0;font-size:16px;line-height:1.45">${esc(f.opdracht)}</p></div>
      <div class="spacer"></div>
      <p class="cost">Verplicht: stuur een foto of video van de opdracht. Pas daarna gaat deur ${f.number + 1} open.</p>
      <button type="button" class="btn red" id="photo" ${busy ? 'disabled' : ''}>${busy ? 'Uploaden… (video kan even duren)' : 'Foto of video versturen'}</button>
    </div>`;
    $('photo').onclick = () => pickPhoto('opdracht');
  }

  function renderRondjes() {
    const open = S.roundsOpen;
    view.innerHTML = `<div class="panel">
      <button type="button" class="back" data-go="kaart">← Kaart</button>
      <div class="card"><div class="label">Openstaande rondjes</div>
        <p class="riddle">${open === 0 ? 'Niets openstaand. Netjes!' : open + (open === 1 ? ' rondje' : ' rondjes')}</p>
        <p class="muted">Elke hint is een rondje: iedereen drinkt 1 drankje. De noodknop telt als 2 rondjes. Per rondje uploaden jullie één groepsfoto. Betalen mag nu of later, uiterlijk bij de eindbestemming.</p>
      </div>
      <div class="stat"><div><b>${S.roundsOwed}</b><span>verdiend</span></div><div><b>${S.roundsPaid}</b><span>gedronken</span></div><div><b>${open}</b><span>open</span></div></div>
      <div class="spacer"></div>
      ${open > 0 ? `<button type="button" class="btn red" id="photo" ${busy ? 'disabled' : ''}>${busy ? 'Foto uploaden…' : 'Rondje gedronken: foto of video versturen'}</button>` : ''}
    </div>`;
    if ($('photo')) $('photo').onclick = () => pickPhoto('drankje');
  }

  function renderEinde() {
    const open = S.roundsOpen;
    const mins = S.finishedAt ? Math.round((Date.parse(S.finishedAt) - Date.parse(S.startTime)) / 60000) : null;
    view.innerHTML = `<div class="panel">
      <div class="opened"><div class="opened-inner"><div class="label">Deur ${S.total} is open</div><h2>Jullie zijn er!</h2></div></div>
      <div class="card"><div class="label green">Jullie eindbestemming</div><p class="riddle">${esc(S.lastFound.name)}</p><p class="muted">Hier eindigt de speurtocht.</p></div>
      <div class="stat"><div><b>${mins != null && mins > 0 ? mins : '-'}</b><span>minuten</span></div><div><b>${S.hintsUsed || 0}</b><span>hints</span></div><div><b>${open}</b><span>rondjes open</span></div></div>
      ${S.latePenalty ? '<div class="notice bad">Te laat binnen: er staat 1 strafrondje voor jullie klaar.</div>' : ''}
      <div class="card"><div class="label">Eindafrekening</div><p class="muted">${open > 0 ? 'Per rondje drinkt iedereen een drankje. Stuur van elk rondje een groepsfoto.' : 'Alles is betaald. Proost!'}</p></div>
      <div class="spacer"></div>
      ${open > 0 ? `<button type="button" class="btn red" id="photo" ${busy ? 'disabled' : ''}>${busy ? 'Foto uploaden…' : 'Rondje gedronken: foto of video versturen'}</button>` : ''}
      <button type="button" class="btn ghost" data-go="kaart">Bekijk de kaart</button>
    </div>`;
    if ($('photo')) $('photo').onclick = () => pickPhoto('drankje');
  }

  function render() {
    if (!S) return;
    if (!playerName) { renderNaam(); return; }
    const rc = $('rounds-count'); rc.textContent = S.roundsOpen; $('rounds-btn').classList.toggle('has', S.roundsOpen > 0);
    let v = current;
    if (v === 'raadsel' && S.phase !== 'riddle') v = 'kaart';
    if (v === 'opdracht' && S.phase !== 'task') v = 'kaart';
    if (v === 'einde' && S.phase !== 'done') v = 'kaart';
    current = v;
    if (v === 'kaart') renderKaart();
    else if (v === 'raadsel') renderRaadsel();
    else if (v === 'opdracht') renderOpdracht();
    else if (v === 'rondjes') renderRondjes();
    else if (v === 'einde') renderEinde();
    tick();
  }

  view.addEventListener('click', e => {
    const b = e.target.closest('[data-go]'); if (!b) return;
    current = b.getAttribute('data-go'); message = null; render(); window.scrollTo(0, 0);
  });
  $('rounds-btn').onclick = () => { current = 'rondjes'; render(); };

  /* ---------- acties ---------- */
  async function askHint() {
    const d = S.door; const nood = d.nextLevel === 2;
    const ok = await confirmBox(nood ? 'Noodknop' : 'Hint ' + (d.nextLevel + 1),
      nood ? 'Het adres kost 2 rondjes: iedereen drinkt 2 drankjes. Zeker weten?' : 'Deze hint kost een rondje: iedereen drinkt 1 drankje. Zeker weten?',
      nood ? 'Ja, toon het adres' : 'Ja, geef de hint');
    if (!ok) return;
    try { S = await api('/api/hint', { level: d.nextLevel }); toast(nood ? '+2 rondjes erbij' : '+1 rondje erbij'); render(); }
    catch (e) { toast(e.message); }
  }

  function getPosition() {
    return new Promise((res, rej) => {
      if (!navigator.geolocation) return rej(new Error('Deze telefoon deelt geen locatie.'));
      navigator.geolocation.getCurrentPosition(p => res(p.coords), err => {
        if (err.code === 1) rej(new Error('Locatie geweigerd. Zet locatietoegang voor deze site aan in je browserinstellingen en probeer opnieuw.'));
        else rej(new Error('Geen locatie gevonden. Ga even buiten staan, weg van hoge gebouwen, en probeer opnieuw.'));
      }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
    });
  }

  async function checkin() {
    if (busy) return; busy = true; message = null; render();
    try {
      const c = await getPosition();
      const r = await api('/api/checkin', { lat: c.latitude, lng: c.longitude, accuracy: c.accuracy });
      if (r.ok) { S = r.state; current = 'opdracht'; if (S.phase === 'done') current = 'einde'; if (S.phase === 'riddle') { current = 'kaart'; toast('Deur ' + S.found + ' is een freebie: geen opdracht!'); } else toast('Deur ' + S.found + ' gaat open!'); }
      else if (r.reason === 'accuracy') message = { text: 'Jullie locatie is nog te onnauwkeurig. Ga even buiten staan en probeer het over een paar seconden opnieuw.', bad: true };
      else message = { text: 'Nog niet goed. Dit deurtje zit hier niet.', bad: true };
    } catch (e) { message = { text: e.message, bad: true }; }
    busy = false; render();
  }

  async function askHelp() {
    const ok = await confirmBox('Hulp vragen', 'De organisatie krijgt een melding en kan het deurtje voor jullie openen als inchecken echt niet lukt. Versturen?', 'Versturen');
    if (!ok) return;
    let c = {}; try { const p = await getPosition(); c = { lat: p.latitude, lng: p.longitude }; } catch (e) { /* ook zonder locatie */ }
    try { S = await api('/api/help', c); toast('Hulpverzoek verstuurd'); render(); } catch (e) { toast(e.message); }
  }

  let photoType = null;
  function pickPhoto(type) { photoType = type; $('file').value = ''; $('file').click(); }
  $('file').addEventListener('change', async () => {
    const f = $('file').files[0]; if (!f) return;
    busy = true; render();
    try {
      const isVideo = /^video\//.test(f.type);
      const blob = isVideo ? f : await shrink(f);
      const fd = new FormData(); fd.append('type', photoType); fd.append('photo', blob, isVideo ? (f.name || 'video.mp4') : 'foto.jpg');
      const r = await fetch('/api/photo', { method: 'POST', body: fd });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'Uploaden mislukt. Probeer opnieuw.');
      S = j;
      if (photoType === 'opdracht') { current = 'kaart'; toast('Top! Op naar deur ' + (S.found + 1)); }
      else toast('Rondje afgestreept. Proost!');
    } catch (e) { toast(e.message); }
    busy = false; render();
  });

  function shrink(file) {
    return new Promise(res => {
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => {
        const max = 1600, k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob(b => res(b || file), 'image/jpeg', 0.82);
      };
      img.onerror = () => { URL.revokeObjectURL(url); res(file); };
      img.src = url;
    });
  }

  /* ---------- sync tussen de telefoons ---------- */
  async function poll() {
    try {
      const n = await api('/api/state');
      clockOffset = Date.parse(n.now) - Date.now();
      const changed = !S || n.started !== S.started || n.found !== S.found || n.phase !== S.phase || n.roundsOwed !== S.roundsOwed || n.roundsPaid !== S.roundsPaid || JSON.stringify(n.door) !== JSON.stringify(S.door) || n.helpPending !== S.helpPending;
      const first = !S;
      S = n;
      if (first) { current = S.phase === 'done' ? 'einde' : 'kaart'; render(); }
      else if (changed && !busy && $('modal').hidden && playerName) render();
    } catch (e) { /* netwerk even weg: volgende keer opnieuw */ }
  }
  if (playerName) startLive();
  poll(); setInterval(poll, 8000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });
})();
