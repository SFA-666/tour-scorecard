// Tour Scorecard app logic. Runs in the browser only (started from app/ScorecardApp.js).
import { createClient } from '@supabase/supabase-js';

let started = false;
export function start() {
  if (started) return; // React may call effects twice in development
  started = true;
  const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || '';
  const CONFIGURED = !!(SUPABASE_URL && SUPABASE_KEY);
  const sb = CONFIGURED ? createClient(SUPABASE_URL, SUPABASE_KEY) : null;
  const S = {user:null,g:null,me:null,members:[],crit:[],wts:[],apts:[],subs:[],scores:[],votes:[],decs:[],fit:[],tab:'apts',scoring:null,mode:'avg',msg:''};
  const $ = id => document.getElementById(id), app = $('app');
  // ===== Look & feel: theme, background trail/ripples, "Liquid Type" landing title =====
  const FX = (() => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    // theme: follows the device setting until the user taps the toggle
    let saved = null; try { saved = localStorage.getItem('ts-theme'); } catch {}
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const setTheme = t => { document.documentElement.setAttribute('data-theme', t); };
    setTheme(saved || (mq.matches ? 'dark' : 'light'));
    mq.addEventListener?.('change', e => { if (!saved) setTheme(e.matches ? 'dark' : 'light'); });
    function toggleTheme(){ const t = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      saved = t; try { localStorage.setItem('ts-theme', t); } catch {} setTheme(t); render(); }
    const themeBtn = () => `<button class="themebtn" title="Switch light/dark" aria-label="Switch light/dark mode" onclick="FX.toggleTheme()"><span aria-hidden="true">${document.documentElement.getAttribute('data-theme') === 'dark' ? '☀' : '☾'}</span></button>`;
    const rgb = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  
    // background canvas (mouse trail dots + click ripple rings), behind every screen
    const cv = document.createElement('canvas'); cv.id = 'bgfx'; document.body.prepend(cv);
    const cx = cv.getContext('2d'); let W = 0, H = 0, dpr = 1;
    function size(){ dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    size(); addEventListener('resize', size); requestAnimationFrame(() => cv.style.opacity = 1);
    const dots = [], ripples = []; let mx = -9999, my = -9999, lastT = 0, lastX = 0, lastY = 0, inHero = false;
    addEventListener('pointermove', e => {
      mx = e.clientX; my = e.clientY; const hs = document.getElementById('heroSec');
      inHero = !!hs && e.target instanceof Node && hs.contains(e.target); if (inHero) lockWidths();
      const now = performance.now(); if (reduce || now - lastT < 18) return;
      const speed = Math.hypot(mx - lastX, my - lastY) / Math.max(1, now - lastT) * 16;
      dots.push({x: mx, y: my, s: Math.max(3, 12 - speed * 0.04), age: 0, max: 45 + Math.random() * 15});
      lastT = now; lastX = mx; lastY = my;
    }, {passive: true});
    addEventListener('pointerleave', () => { inHero = false; });
    document.addEventListener('mouseleave', () => { inHero = false; });
    addEventListener('pointerdown', e => { if (!reduce) ripples.push({x: e.clientX, y: e.clientY, r: 0, max: Math.max(W, H) * 0.6}); });
  
    // liquid title state
    const BASE_W = 300, MAX_W = 850, RADIUS = 180, SPRING = 0.035, DAMP = 0.92, SCALE_PEAK = 0.12;
    let chars = [], locked = false, idleMix = 1, entered = false;
    function splitTitle(text){ return text.split(' ').map(w => `<span class="w">${[...w].map(c => `<span class="cw"><span class="ch">${c}</span></span>`).join('')}</span>`).join(''); }
    function lockWidths(){ if (locked || !chars.length) return; const h = document.getElementById('lt'); if (!h) return;
      chars.forEach(c => { c.wrap.style.width = ''; c.el.style.fontVariationSettings = `'wght' ${BASE_W}`; }); void h.offsetHeight;
      chars.forEach(c => { c.wrap.style.width = c.el.getBoundingClientRect().width + 'px'; }); locked = true; }
    addEventListener('resize', () => { if (locked) { locked = false; lockWidths(); } });
    const EASE = 'cubic-bezier(0.165,0.84,0.44,1)'; // ~ power4.out
    function initHero(){ // called after each render
      const h = document.getElementById('lt'); if (!h) { chars = []; return; }
      locked = false;
      chars = [...h.querySelectorAll('.ch')].map(el => ({el, wrap: el.parentElement, weight: BASE_W, wVel: 0, scale: 1, sVel: 0, ready: entered || reduce}));
      if (entered || reduce) return; entered = true;
      chars.forEach((c, i) => { c.el.style.opacity = 0;
        const a = c.el.animate([{opacity: 0, transform: 'translateY(40px) scale(.85)', filter: 'blur(8px)'}, {opacity: 1, transform: 'none', filter: 'blur(0px)'}],
          {duration: 900, delay: 500 + i * 45, easing: EASE, fill: 'forwards'});
        a.onfinish = () => { c.el.style.opacity = 1; a.cancel(); c.ready = true; }; });
      document.querySelectorAll('[data-reveal]').forEach((el, i) => el.animate(
        [{opacity: 0, transform: 'translateY(30px) scale(.94)', filter: 'blur(6px)'}, {opacity: 1, transform: 'none', filter: 'blur(0px)'}],
        {duration: 1000, delay: 400 + i * 130, easing: EASE, fill: 'backwards'}));
    }
  
    function frame(t){
      const T = rgb('--trail'), TA = parseFloat(rgb('--trailA')) || 0.05, R = rgb('--ripple'), G = rgb('--glow');
      cx.clearRect(0, 0, W, H);
      for (let i = dots.length - 1; i >= 0; i--) { const d = dots[i]; d.age++; const life = 1 - d.age / d.max;
        if (life <= 0) { dots.splice(i, 1); continue; }
        cx.beginPath(); cx.arc(d.x, d.y, d.s * (0.5 + life * 0.5), 0, 7); cx.fillStyle = `rgba(${T},${life * TA})`; cx.fill(); }
      for (let i = ripples.length - 1; i >= 0; i--) { const r = ripples[i]; r.r += 5; if (r.r > r.max) { ripples.splice(i, 1); continue; }
        const p = r.r / r.max, a = (1 - p) ** 2;
        cx.beginPath(); cx.arc(r.x, r.y, r.r, 0, 7); cx.strokeStyle = `rgba(${R},${a * 0.22})`; cx.lineWidth = 2.5 * (1 - p * 0.5); cx.stroke();
        cx.beginPath(); cx.arc(r.x, r.y, r.r * 0.92, 0, 7); cx.strokeStyle = `rgba(${R},${a * 0.1})`; cx.lineWidth = 8 * (1 - p); cx.stroke(); }
      if (chars.length && chars[0].el.isConnected) {
        idleMix += ((inHero ? 0 : 1) - idleMix) * 0.05; const time = t / 1000;
        chars.forEach((c, i) => { if (!c.ready) return;
          const b = c.wrap.getBoundingClientRect(), ccx = b.left + b.width / 2, ccy = b.top + b.height / 2;
          let inf = 0; if (inHero) { const dist = Math.hypot(ccx - mx, ccy - my); if (dist < RADIUS) inf = (1 - dist / RADIUS) ** 2; }
          const tW = BASE_W + (MAX_W - BASE_W) * inf + (reduce ? 0 : (Math.sin(time * 0.8 + i * 0.5) * 0.5 + 0.5) * 20 * idleMix), tS = 1 + SCALE_PEAK * inf;
          ripples.forEach(r => { const d = Math.abs(Math.hypot(ccx - r.x, ccy - r.y) - r.r); if (d < 60) { const prox = 1 - d / 60, fade = 1 - r.r / r.max; c.wVel += fade * prox * 45; c.sVel += fade * prox * 0.008; } });
          c.wVel += (tW - c.weight) * SPRING; c.wVel *= DAMP; c.weight += c.wVel;
          c.sVel += (tS - c.scale) * SPRING; c.sVel *= DAMP; c.scale += c.sVel;
          const w = Math.round(Math.min(900, Math.max(100, c.weight))), glow = Math.max(0, (c.weight - BASE_W) / (MAX_W - BASE_W));
          c.el.style.fontVariationSettings = `'wght' ${w}`; c.el.style.fontWeight = w; c.el.style.transform = `scale(${c.scale.toFixed(4)})`;
          c.el.style.textShadow = glow > 0.1 ? `0 0 ${(30 * glow).toFixed(1)}px rgba(${G},${(glow * 0.15).toFixed(3)})` : 'none'; });
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    return {toggleTheme, themeBtn, splitTitle, initHero};
  })();
  
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money = n => '$' + Math.round(n).toLocaleString();
  const mname = id => esc((S.members.find(m => m.id === id) || {}).display_name || 'Someone');
  async function db(p){ const {data, error} = await p; if (error) throw error; return data; }
  async function go(fn){ try { S.msg = ''; await fn(); await load(); } catch (e) { S.msg = e.message || String(e); render(); } }
  
  async function load(){
    const me = await db(sb.from('members').select('*, groups(*)').eq('user_id', S.user.id).limit(1));
    if (!me.length) { S.g = S.me = null; return render(); }
    S.me = me[0]; S.g = me[0].groups;
    const q = t => sb.from(t).select('*').eq('group_id', S.g.id);
    const r = await Promise.all(['members','criteria','weights','apartments','submissions','scores','votes','decisions'].map(q).concat(sb.rpc('group_fit', {gid: S.g.id})));
    const bad = r.find(x => x.error); if (bad) S.msg = bad.error.message;
    [S.members,S.crit,S.wts,S.apts,S.subs,S.scores,S.votes,S.decs,S.fit] = r.map(x => x.data || []);
    S.members.sort((a,b) => a.created_at < b.created_at ? -1 : 1);
    S.crit.sort((a,b) => a.sort - b.sort || (a.created_at < b.created_at ? -1 : 1));
    S.decs.sort((a,b) => a.created_at < b.created_at ? 1 : -1);
    render();
  }
  
  // ---------- helpers ----------
  const mySub = aid => S.subs.find(s => s.apartment_id === aid && s.member_id === S.me.id);
  const myW = cid => S.wts.find(w => w.criterion_id === cid && w.member_id === S.me.id) || {weight:3, dealbreaker:false};
  const perPerson = a => a.rent ? a.rent / (a.bedrooms || S.members.length || 1) : null;
  function haversine(a,b,c,d){ const R=3958.8,t=x=>x*Math.PI/180,dl=t(c-a),dn=t(d-b);
    const h=Math.sin(dl/2)**2+Math.cos(t(a))*Math.cos(t(c))*Math.sin(dn/2)**2; return 2*R*Math.asin(Math.sqrt(h)); }
  async function geocode(q){
    try { const r = await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&q=' + encodeURIComponent(q));
          const j = await r.json(); return j[0] ? {lat:+j[0].lat, lng:+j[0].lon} : null; } catch { return null; }
  }
  async function shrink(file){ // resize photo to max 1280px JPEG so uploads stay small
    const img = await createImageBitmap(file), k = Math.min(1, 1280 / Math.max(img.width, img.height));
    const c = document.createElement('canvas'); c.width = img.width * k; c.height = img.height * k;
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return new Promise(res => c.toBlob(res, 'image/jpeg', 0.8));
  }
  
  // ---------- ranking math (Use case 4) ----------
  function ranking(){
    return S.apts.filter(a => a.status !== 'rejected').map(a => {
      const rows = S.fit.filter(f => f.apartment_id === a.id).map(f => ({...f, fit: Number(f.fit)}));
      const unlocked = !!mySub(a.id);
      const avg = rows.length ? rows.reduce((s,r) => s + r.fit, 0) / rows.length : null;
      const min = rows.length ? Math.min(...rows.map(r => r.fit)) : null;
      const dis = [];
      if (unlocked) S.crit.forEach(c => {
        const sc = S.scores.filter(s => s.apartment_id === a.id && s.criterion_id === c.id);
        if (sc.length > 1) { const v = sc.map(s => s.score); if (Math.max(...v) - Math.min(...v) >= 3)
          dis.push(`${esc(c.name)}: ` + sc.map(s => `${mname(s.member_id)} ${s.score}`).join(', ')); }
      });
      return {a, rows, unlocked, avg, min, dis, votes: S.votes.filter(v => v.apartment_id === a.id)};
    }).sort((x,y) => (y.unlocked - x.unlocked) || ((S.mode === 'avg' ? y.avg - x.avg : y.min - x.min) || 0));
  }
  
  // ---------- views ----------
  function shell(inner, tabs){
    const t = [['apts','Apartments'],['rank','Ranking'],['prio','My priorities'],['group','Group']];
    return `<header><b>Tour Scorecard</b>${S.g ? `<span class="grp">${esc(S.g.name)}</span>` : '<span class="grp"></span>'}${FX.themeBtn()}</header>${S.msg ? `<div class="msg" role="alert">${esc(S.msg)}</div>` : ''}${inner}` +
      (tabs ? `<nav>${t.map(x => `<button class="${S.tab === x[0] && !S.scoring ? 'on' : ''}" onclick="S.scoring=null;S.tab='${x[0]}';render();scrollTo(0,0)">${x[1]}</button>`).join('')}</nav>` : '');
  }
  function authV(){ return `<section id="heroSec"><div class="topbar"><b>Tour Scorecard</b>${FX.themeBtn()}</div>
    <h2 class="lt" id="lt" aria-label="Every voice has weight">${FX.splitTitle('Every voice has weight')}</h2>
    <p class="lsub" data-reveal>Score apartment tours with your roommates. Everyone\u2019s priorities count,<br>and the app finds the fairest pick. Tap anywhere to send a ripple.</p>
    <div class="lbtns" data-reveal><button onclick="goAuth()">Get started</button><button class="sec" onclick="$('how').scrollIntoView({behavior:'smooth'})">How it works</button></div>
    <div class="proof" data-reveal><div class="av"><span style="background:#9a7b4f">S</span><span style="background:#5f7a6a">M</span><span style="background:#7a6a8f">L</span><span style="background:#b4432f">+</span></div><span><b>2\u20136 roommates</b>, one fair decision</span></div></section>
    <div class="authwrap"><div class="card" id="how"><h2>How it works</h2><div class="steps">
      <div>Start a group and share the invite code with your roommates.</div>
      <div>Each person privately sets what matters to them, like rent, noise, or light.</div>
      <div>Score every tour on your phone. Scores stay hidden until you submit yours.</div>
      <div>See the ranking: best for the group, or the pick where no one loses out.</div></div></div>
    ${S.msg ? `<div class="msg" role="alert">${esc(S.msg)}</div>` : ''}
    <div class="card" id="auth"><h2>Sign in or create an account</h2><form onsubmit="auth(event,'in')">
    <input id="em" name="email" type="email" placeholder="Email" aria-label="Email" required autocomplete="email" spellcheck="false">
    <input id="pw" name="password" type="password" placeholder="Password (6+ characters)" aria-label="Password" required minlength="6" autocomplete="current-password">
    <button>Sign in</button><button type="button" class="sec" onclick="auth(null,'up')">Create account</button></form></div></div>`; }
  function goAuth(){ $('auth').scrollIntoView({behavior:'smooth', block:'center'}); setTimeout(() => $('em').focus({preventScroll:true}), 500); }
  function setupV(){ return shell(`<div class="card"><h2>Start a group</h2><form onsubmit="createG(event)">
    <input name="g" placeholder="Group name (e.g. Fall 2027 apartment)" aria-label="Group name" required autocomplete="off"><input name="d" placeholder="Your first name" aria-label="Your first name" required autocomplete="given-name"><button>Create group</button></form></div>
    <div class="card"><h2>Join your roommates</h2><form onsubmit="joinG(event)">
    <input name="c" placeholder="6-character invite code" aria-label="Invite code" required autocomplete="off" spellcheck="false" autocapitalize="none"><input name="d" placeholder="Your first name" aria-label="Your first name" required autocomplete="given-name"><button>Join group</button></form></div>
    <button class="sec" onclick="sb.auth.signOut()">Sign out</button>`); }
  
  function decisionCard(){
    const d = S.decs[0]; if (!d) return '';
    const a = S.apts.find(x => x.id === d.apartment_id), snap = d.snapshot || {};
    const ok = (snap.people || []).filter(p => !p.dealbreakers.length).length;
    return `<div class="card hero"><div class="mu">Decision made ${new Date(d.created_at).toLocaleDateString()}</div>
      <div class="big">${esc(a ? a.name : snap.name || 'Apartment')}</div>
      <div class="mu">Group average fit ${snap.avg ?? '–'} · least happy ${snap.min ?? '–'}</div>
      ${(snap.people || []).map(p => `<div class="pr"><span>${esc(p.name)}</span><div class="bar"><i style="width:${p.fit}%"></i></div><b>${p.fit}</b></div>`).join('')}
      <div class="ok" style="margin-top:6px">${ok} of ${(snap.people || []).length} roommates had no deal-breakers hit</div></div>`;
  }
  function aptsV(){
    const order = {chosen:0, finalist:1, 'to tour':2, rejected:3};
    const list = [...S.apts].sort((a,b) => order[a.status] - order[b.status] || String(a.tour_date || '9').localeCompare(String(b.tour_date || '9')));
    return shell(decisionCard() + `<div class="card"><details ${S.apts.length ? '' : 'open'}><summary>+ Add an apartment to tour</summary>
      <form onsubmit="addApt(event)" style="margin-top:8px"><input name="n" placeholder="Name (e.g. Maple Court #204)" aria-label="Apartment name" required autocomplete="off">
      <input name="ad" placeholder="Street address, city" aria-label="Street address and city" autocomplete="off">
      <div class="g2"><input name="r" type="number" min="0" step="1" inputmode="numeric" placeholder="Monthly rent ($)" aria-label="Monthly rent in dollars"><input name="b" type="number" min="1" inputmode="numeric" placeholder="Bedrooms" aria-label="Bedrooms"></div>
      <div class="g2"><input name="t" type="date" title="Tour date" aria-label="Tour date"><input name="u" type="url" placeholder="Listing link (optional)" aria-label="Listing link (optional)" autocomplete="off"></div>
      <button>Add apartment</button><div class="mu">The address is used to work out the distance to ${esc(S.g.campus_name)}.</div></form></details></div>` +
      (list.map(a => { const pp = perPerson(a), mine = mySub(a.id), n = S.subs.filter(s => s.apartment_id === a.id).length;
        return `<div class="card"><div class="row"><b>${esc(a.name)}</b><span class="chip ${a.status.replace(' ','')}">${esc(a.status)}</span></div>
        <div class="mu">${a.rent ? `${money(a.rent)}/mo · <b>${money(pp)}/person</b>` : 'Rent not set'}${a.distance_mi != null ? ` · ${Number(a.distance_mi).toFixed(1)} mi to campus` : ''}${a.tour_date ? ` · tour ${new Date(a.tour_date + 'T00:00').toLocaleDateString()}` : ''}</div>
        ${a.address ? `<div class="mu">${esc(a.address)}</div>` : ''}${safeUrl(a.listing_url) ? `<div class="mu"><a href="${esc(a.listing_url)}" target="_blank" rel="noopener">View listing</a></div>` : ''}
        <div class="mu" style="margin:4px 0">${mine ? `<span class="ok">You scored it</span> · ${n} of ${S.members.length} roommates scored` : 'You haven’t scored this yet'}</div>
        <div class="row wrap"><button class="sm" onclick="S.scoring='${a.id}';render();scrollTo(0,0)">${mine ? 'Edit my scores' : 'Score this tour'}</button>
        <select style="width:auto;margin:0;padding:6px" aria-label="Status for ${esc(a.name)}" onchange="setStatus('${a.id}',this.value)">${['to tour','finalist','rejected'].map(s => `<option ${a.status === s ? 'selected' : ''}>${s}</option>`).join('')}${a.status === 'chosen' ? '<option selected>chosen</option>' : ''}</select>
        <button class="link" onclick="delApt('${a.id}')">Delete</button></div></div>`; }).join('') || '<p class="mu">No apartments yet. Add the places you plan to tour.</p>'), 1);
  }
  function scoreV(){
    const a = S.apts.find(x => x.id === S.scoring); if (!a) { S.scoring = null; return aptsV(); }
    const mine = mySub(a.id), my = c => (S.scores.find(s => s.apartment_id === a.id && s.member_id === S.me.id && s.criterion_id === c) || {}).score;
    const others = mine ? S.subs.filter(s => s.apartment_id === a.id && s.member_id !== S.me.id) : [];
    return shell(`<button class="sec sm" onclick="S.scoring=null;render()">&larr; Back</button>
      <div class="card" style="margin-top:10px"><h2>${esc(a.name)}</h2><div class="mu">Rate each factor from 1 (bad) to 5 (great). Your roommates can’t see your scores until they submit their own, and you can’t see theirs until you submit.</div>
      <form onsubmit="saveScores(event,'${a.id}')">${S.crit.map(c => `<div class="crit"><div class="row"><b style="font-size:14px">${esc(c.name)}</b>${myW(c.id).dealbreaker ? '<span class="chip">your deal-breaker</span>' : ''}</div>
        <div class="seg" role="radiogroup" aria-label="${esc(c.name)} score, 1 to 5">${[1,2,3,4,5].map(v => `<label><input type="radio" name="c_${c.id}" value="${v}" ${my(c.id) === v ? 'checked' : ''} required><span>${v}</span></label>`).join('')}</div></div>`).join('')}
      <h3>Notes</h3><textarea name="notes" aria-label="Notes" placeholder="What stood out? (e.g. thin walls, great closet)">${esc(mine ? mine.notes : '')}</textarea>
      <h3>Photo (optional)</h3><input name="ph" type="file" accept="image/*" aria-label="Photo (optional)">${mine && mine.photo_url ? `<img class="ph" src="${esc(mine.photo_url)}" alt="">` : ''}
      <button id="sv">${mine ? 'Update my scores' : 'Submit scores'}</button></form></div>` +
      (mine ? `<h3>Roommates’ scorecards</h3>` + (others.map(s => `<div class="card"><b>${mname(s.member_id)}</b>
        <div class="mu">${S.crit.map(c => { const v = (S.scores.find(x => x.apartment_id === a.id && x.member_id === s.member_id && x.criterion_id === c.id) || {}).score; return `${esc(c.name)} <b>${v ?? '–'}</b>`; }).join(' · ')}</div>
        ${s.notes ? `<div style="margin-top:6px">“${esc(s.notes)}”</div>` : ''}${s.photo_url ? `<img class="ph" src="${esc(s.photo_url)}" alt="">` : ''}</div>`).join('') || '<p class="mu">No one else has submitted yet.</p>') : ''), 1);
  }
  function rankV(){
    const R = ranking();
    return shell(decisionCard() + `<div class="toggle"><button class="${S.mode === 'avg' ? 'on' : ''}" onclick="S.mode='avg';render()">Best for the group</button><button class="${S.mode === 'min' ? 'on' : ''}" onclick="S.mode='min';render()">No one loses out</button></div>
      <div class="mu" style="margin:-4px 0 10px">${S.mode === 'avg' ? 'Ranked by the average of everyone’s personal fit score.' : 'Ranked by the least happy roommate’s fit score.'} Fit = how well an apartment matches each person’s own priorities (0–100).</div>` +
      (R.map((x, i) => !x.unlocked ? `<div class="card"><div class="row"><b>${esc(x.a.name)}</b><span class="chip">locked</span></div>
        <div class="mu">Score this apartment to unlock the group’s results.</div><button class="sm" style="margin-top:6px" onclick="S.scoring='${x.a.id}';render()">Score it</button></div>` :
        `<div class="card"><div class="row"><b>#${i + 1} ${esc(x.a.name)}</b><span class="chip ${x.a.status.replace(' ','')}">${esc(x.a.status)}</span></div>
        <div class="row" style="margin:6px 0"><div><div class="big">${x.avg?.toFixed(0) ?? '–'}</div><div class="mu">group average</div></div>
        <div><div class="big">${x.min?.toFixed(0) ?? '–'}</div><div class="mu">least happy</div></div>
        <div><div class="big">${perPerson(x.a) ? money(perPerson(x.a)) : '–'}</div><div class="mu">per person</div></div></div>
        ${x.rows.map(r => `<div class="pr"><span>${mname(r.member_id)}</span><div class="bar"><i style="width:${r.fit}%"></i></div><b>${r.fit.toFixed(0)}</b></div>`).join('')}
        <div class="mu">${x.rows.length} of ${S.members.length} roommates scored${x.a.distance_mi != null ? ` · ${Number(x.a.distance_mi).toFixed(1)} mi to campus` : ''}</div>
        ${x.rows.filter(r => r.dealbreakers?.length).map(r => `<div class="flag bad"><b>Deal-breaker:</b> ${mname(r.member_id)} rated ${r.dealbreakers.map(esc).join(', ')} 2 or lower</div>`).join('')}
        ${x.dis.length ? `<div class="flag"><b>Talk about it:</b> ${x.dis.join('<br>')}</div>` : ''}
        ${x.a.status === 'finalist' ? `<div class="row" style="margin-top:9px">
          <button class="sec sm" onclick="vote('${x.a.id}')">${x.votes.some(v => v.member_id === S.me.id) ? 'Remove my vote' : 'Vote for this'} (${x.votes.length})</button>
          <button class="sm" onclick="choose('${x.a.id}')">Choose this apartment</button></div>` : ''}</div>`).join('') ||
        '<p class="mu">Add apartments and score them to see the ranking. Tip: mark your top picks as “finalist” to vote and decide.</p>'), 1);
  }
  function prioV(){
    const nDb = S.crit.filter(c => myW(c.id).dealbreaker).length;
    return shell(`<div class="card tip"><b>Only you can see these.</b><div class="mu">Set how much each factor matters to you (0 = don’t care, 5 = very important). Mark up to 3 deal-breakers. If you rate a deal-breaker 2 or lower on a tour, that apartment gets flagged.</div></div>
      <div class="card"><form onsubmit="saveW(event)">${S.crit.map(c => { const w = myW(c.id); return `<div class="crit">
        <div class="row"><b style="font-size:14px">${esc(c.name)}</b><b id="v_${c.id}">${w.weight}</b></div>
        <input type="range" min="0" max="5" name="w_${c.id}" aria-label="How much ${esc(c.name)} matters, 0 to 5" value="${w.weight}" oninput="$('v_${c.id}').textContent=this.value">
        <label class="chk"><input type="checkbox" name="d_${c.id}" ${w.dealbreaker ? 'checked' : ''} onchange="dbLimit(this)">Deal-breaker</label></div>`; }).join('')}
      <button>Save my priorities</button></form><div class="mu">${nDb} of 3 deal-breakers used</div></div>`, 1);
  }
  function groupV(){
    return shell(`<div class="card"><h2>${esc(S.g.name)}</h2><div>Invite code: <b style="font-size:20px;letter-spacing:2px">${esc(S.g.invite_code)}</b></div>
      <div class="mu">Send this code to your roommates so they can join.</div><h3>Members</h3><div>${S.members.map(m => esc(m.display_name) + (m.id === S.me.id ? ' (you)' : '')).join(', ')}</div></div>
      <div class="card"><h2>Campus</h2><div class="mu">Distances are measured to: <b>${esc(S.g.campus_name)}</b></div>
      <form onsubmit="setCampus(event)"><input name="c" placeholder="Campus name or address" aria-label="Campus name or address" autocomplete="off"><button class="sec">Update campus</button></form></div>
      <div class="card"><h2>Factors everyone scores</h2>${S.crit.map(c => `<div class="row crit"><span>${esc(c.name)}</span><button class="link" onclick="delCrit('${c.id}')">Remove</button></div>`).join('')}
      <form onsubmit="addCrit(event)" class="row" style="margin-top:8px"><input name="n" placeholder="Add a factor (e.g. Parking)" aria-label="New factor name" required autocomplete="off"><button class="sm">Add</button></form></div>
      <button class="sec" onclick="sb.auth.signOut()">Sign out</button>`, 1);
  }
  function render(){
    if (!CONFIGURED) { app.innerHTML = shell('<div class="msg" role="alert">Setup needed: add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to .env.local (on your laptop) or to Vercel’s Environment Variables (online), then restart or redeploy.</div>'); return; }
    app.className = S.user ? '' : 'landing';
    app.innerHTML = !S.user ? authV() : !S.g ? setupV() : S.scoring ? scoreV() : {apts:aptsV, rank:rankV, prio:prioV, group:groupV}[S.tab]();
    FX.initHero();
  }
  
  // ---------- actions (create / read / update / delete) ----------
  async function auth(e, mode){
    if (e) e.preventDefault(); const email = $('em').value.trim(), password = $('pw').value;
    if (!email || password.length < 6) { S.msg = 'Enter an email and a password of 6+ characters.'; return render(); }
    const {data, error} = mode === 'up' ? await sb.auth.signUp({email, password}) : await sb.auth.signInWithPassword({email, password});
    if (error) { S.msg = error.message; render(); goAuth(); }
    else if (mode === 'up' && !data.session) { S.msg = 'Account created. Check your email to confirm, then sign in.'; render(); }
  }
  const fv = (e, n) => new FormData(e.target).get(n);
  // lock the form's submit button while saving, so a double tap can't save twice (render() restores it)
  const busy = (e, label) => { const b = e.target.querySelector('button:not([type=button])'); if (b) { b.disabled = true; b.textContent = label; } };
  const safeUrl = u => /^https?:\/\//i.test(u || '') ? u : null; // only allow normal web links
  const createG = e => { e.preventDefault(); busy(e, 'Creating…'); const g = fv(e,'g'), d = fv(e,'d'); go(() => db(sb.rpc('create_group', {gname:g, dname:d}))); };
  const joinG = e => { e.preventDefault(); busy(e, 'Joining…'); const c = fv(e,'c'), d = fv(e,'d'); go(() => db(sb.rpc('join_group', {code:c, dname:d}))); };
  const addApt = e => { e.preventDefault(); const f = new FormData(e.target); busy(e, 'Adding…');
    go(async () => {
      const ad = f.get('ad').trim(), row = {group_id:S.g.id, name:f.get('n'), address:ad || null, rent:f.get('r') ? +f.get('r') : null,
        bedrooms:f.get('b') ? +f.get('b') : null, tour_date:f.get('t') || null, listing_url:f.get('u') || null, added_by:S.me.id};
      if (row.listing_url && !safeUrl(row.listing_url)) throw new Error('The listing link must start with http:// or https://');
      if (ad) { const p = await geocode(ad); // external data: OpenStreetMap Nominatim
        if (p) { row.lat = p.lat; row.lng = p.lng; if (S.g.campus_lat != null) row.distance_mi = +haversine(p.lat, p.lng, +S.g.campus_lat, +S.g.campus_lng).toFixed(2); } }
      await db(sb.from('apartments').insert(row));
    }); };
  const setStatus = (id, s) => go(() => db(sb.from('apartments').update({status:s}).eq('id', id)));
  const delApt = id => { if (confirm('Delete this apartment and all its scores?')) go(() => db(sb.from('apartments').delete().eq('id', id))); };
  const saveScores = (e, aid) => { e.preventDefault(); const f = new FormData(e.target), file = f.get('ph'); $('sv').disabled = true; $('sv').textContent = 'Saving…';
    go(async () => {
      await db(sb.from('scores').upsert(S.crit.map(c => ({group_id:S.g.id, apartment_id:aid, member_id:S.me.id, criterion_id:c.id, score:+f.get('c_' + c.id)})), {onConflict:'apartment_id,member_id,criterion_id'}));
      const sub = {group_id:S.g.id, apartment_id:aid, member_id:S.me.id, notes:f.get('notes') || null};
      if (file && file.size) { const path = `${S.g.id}/${aid}/${S.me.id}-${Date.now()}.jpg`;
        await db(sb.storage.from('photos').upload(path, await shrink(file), {contentType:'image/jpeg'}));
        sub.photo_url = sb.storage.from('photos').getPublicUrl(path).data.publicUrl; }
      await db(sb.from('submissions').upsert(sub, {onConflict:'apartment_id,member_id'}));
    }); };
  function dbLimit(box){ if (box.checked && box.form.querySelectorAll('input[type=checkbox]:checked').length > 3) { box.checked = false; alert('You can pick up to 3 deal-breakers.'); } }
  const saveW = e => { e.preventDefault(); const f = new FormData(e.target); busy(e, 'Saving…');
    go(() => db(sb.from('weights').upsert(S.crit.map(c => ({group_id:S.g.id, member_id:S.me.id, criterion_id:c.id, weight:+f.get('w_' + c.id), dealbreaker:f.get('d_' + c.id) === 'on'})), {onConflict:'member_id,criterion_id'}))); };
  const vote = aid => go(async () => { const v = S.votes.find(x => x.apartment_id === aid && x.member_id === S.me.id);
    await db(v ? sb.from('votes').delete().eq('id', v.id) : sb.from('votes').insert({group_id:S.g.id, apartment_id:aid, member_id:S.me.id})); });
  const choose = aid => { const x = ranking().find(r => r.a.id === aid); if (!confirm(`Choose ${x.a.name} as your apartment?`)) return;
    go(async () => {
      await db(sb.from('apartments').update({status:'finalist'}).eq('group_id', S.g.id).eq('status', 'chosen'));
      await db(sb.from('apartments').update({status:'chosen'}).eq('id', aid));
      await db(sb.from('decisions').insert({group_id:S.g.id, apartment_id:aid, snapshot:{name:x.a.name, avg:x.avg?.toFixed(0), min:x.min?.toFixed(0),
        people:x.rows.map(r => ({name:(S.members.find(m => m.id === r.member_id) || {}).display_name, fit:Math.round(r.fit), dealbreakers:r.dealbreakers || []}))}}));
      S.tab = 'rank';
    }); };
  const setCampus = e => { e.preventDefault(); const c = fv(e,'c').trim(); if (!c) return; busy(e, 'Updating…');
    go(async () => { const p = await geocode(c); if (!p) throw new Error('Could not find that place. Try a fuller name or address.');
      await db(sb.from('groups').update({campus_name:c, campus_lat:p.lat, campus_lng:p.lng}).eq('id', S.g.id));
      for (const a of S.apts.filter(a => a.lat != null)) // refresh distances
        await db(sb.from('apartments').update({distance_mi:+haversine(+a.lat, +a.lng, p.lat, p.lng).toFixed(2)}).eq('id', a.id)); }); };
  const addCrit = e => { e.preventDefault(); const n = fv(e,'n'); busy(e, 'Adding…'); go(() => db(sb.from('criteria').insert({group_id:S.g.id, name:n, sort:S.crit.length + 1}))); };
  const delCrit = id => { if (confirm('Remove this factor? Scores for it will be deleted.')) go(() => db(sb.from('criteria').delete().eq('id', id))); };
  
  if (CONFIGURED) sb.auth.onAuthStateChange((_ev, s) => { S.user = s ? s.user : null; if (S.user) setTimeout(() => go(() => 0), 0); else { S.g = null; render(); } });
  render();

  // The page's buttons use onclick="..." attributes, so these need to be reachable from the window.
  Object.assign(window, { FX, S, sb, $, render, goAuth, auth, createG, joinG, addApt, setStatus, delApt, saveScores, dbLimit, saveW, vote, choose, setCampus, addCrit, delCrit });
}
