/* Lalits Lechon Manok POS — offline-first, syncs to Google Sheets when online. */
(() => {
'use strict';
const DEMO = !!window.LALITS_DEMO;
const APP_VERSION = '1.1.0';
const KEY = DEMO ? 'lalits-pos-demo-v3' : 'lalits-pos-v1';
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const peso = n => '₱' + (Number(n) || 0).toLocaleString('en-PH', {minimumFractionDigits: 2, maximumFractionDigits: 2});
const num = v => { const n = parseFloat(String(v).replace(/,/g, '')); return isFinite(n) ? n : 0; };
const r2 = n => Math.round(n * 100) / 100;
const uid = p => p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const pad = n => String(n).padStart(2, '0');
const dayKey = t => { const d = new Date(t); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const stamp = t => { const d = new Date(t); return dayKey(t) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); };
const hm = t => { const d = new Date(t); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
const fmtQ = q => (Math.round(q * 100) / 100).toString();

const PCT_IDS = ['suka', 'toyo'];
const DEFAULT_ITEMS = [
  ['dressed', 'Dressed Chicken', 'pcs', 5],
  ['uling', 'Uling', 'pcs', 1],
  ['tanglad', 'Tanglad', 'pcs', 5],
  ['foil', 'Foil', 'pcs', 1],
  ['cello', 'Cellophane', 'pcs', 20],
  ['suka', 'Suka', '%', 25],
  ['toyo', 'Toyo', '%', 25],
  ['trash', 'Trash Bag', 'pcs', 5],
  ['sili', 'Sili', 'pcs', 10],
  ['calamansi', 'Calamansi', 'pcs', 20]
].map(([id, name, unit, low]) => ({id, name, unit, low, qty: id === 'dressed' ? 200 : 0}));

/* Supply icons drawn after real items: raw dressed chicken, uling in sack, tanglad, foil, cellophane, suka, toyo, trash bag, siling labuyo, calamansi. */
// Realistic-cartoon icons for Lalits POS supplies. viewBox 0 0 64 64. Gradients live in index.html (#ICONDEFS).
const OL = 'stroke="#6e1219" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"';
const ICON = {
  // Raw dressed chicken: pale pink-yellow skin, trussed drumsticks, wing tucked, no head, goose-bump dots.
  dressed: `
  <ellipse cx="31" cy="57" rx="26" ry="3.5" fill="#000" opacity=".13"/>
  <!-- back drumstick -->
  <path d="M30 28c1-8 4-15 8-19 2-2 5 0 4 3-2 6-3 12-4 18z" fill="url(#rawLeg)" ${OL}/>
  <path d="M38 9c-1-3 3-5 5-2 2-1 4 2 2 4-1 1-3 1-4 0" fill="#fff4ec" ${OL} stroke-width="1.4"/>
  <path d="M34 22c1-4 2-7 4-10" stroke="#fff" stroke-width="1.4" stroke-linecap="round" opacity=".7"/>
  <!-- body -->
  <path d="M5 40c0-12 11-21 25-21 14 0 24 8 24 19 0 10-9 16-24 16C15 54 5 50 5 40z" fill="url(#rawSkin2)" ${OL}/>
  <!-- neck opening -->
  <path d="M7 35c-3 0-5 3-4 6 1 2 4 2 5 0" fill="#f2b9a3" ${OL} stroke-width="1.4"/>
  <!-- folded wing -->
  <path d="M12 42c4-4 11-4 14-1 2 3-1 7-6 7-4 0-8-2-8-6z" fill="url(#rawLeg)" ${OL}/>
  <path d="M14 45c3 1 6 1 9 0" stroke="#e3a38c" stroke-width="1.1" fill="none"/>
  <!-- thigh -->
  <ellipse cx="40" cy="39" rx="10" ry="8" transform="rotate(-25 40 39)" fill="url(#rawSkin2)" ${OL}/>
  <!-- front drumstick, tapered -->
  <path d="M38 34c3-9 9-16 15-19 2-1 5 1 4 4-3 6-7 12-11 18-2 3-8 1-8-3z" fill="url(#rawLeg)" ${OL}/>
  <path d="M54 15c0-3 4-4 5-1 2 0 3 3 1 4-1 1-3 1-4 0" fill="#fff4ec" ${OL} stroke-width="1.4"/>
  <!-- highlights + skin texture -->
  <path d="M11 32c4-5 11-8 18-8" stroke="#fff" stroke-width="3.2" stroke-linecap="round" fill="none" opacity=".8"/>
  <path d="M44 24c2-3 5-6 8-7" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".75"/>
  <path d="M35 36c2-2 5-2 7-1" stroke="#fff" stroke-width="1.8" stroke-linecap="round" fill="none" opacity=".6"/>
  ${[[14,36],[19,33],[24,31],[22,37],[28,35],[30,42],[27,49],[34,49],[11,44],[44,43],[38,46],[18,50]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r=".8" fill="#e2a58f"/>`).join('')}`,
  // Uling: brown woven sack, open top heaped with black irregular charcoal chunks with grey cracks.
  uling: `
    <ellipse cx="32" cy="58" rx="20" ry="3" fill="#000" opacity=".12"/>
    <path d="M14 28l-2 26c0 3 4 4 20 4s20-1 20-4l-2-26z" fill="url(#sack)" ${OL}/>
    <path d="M15 36h34M14 44h36M13 52h38" stroke="#9c7442" stroke-width="1.2" opacity=".7"/>
    <path d="M22 30v26M32 30v28M42 30v26" stroke="#9c7442" stroke-width="1" opacity=".5"/>
    <path d="M14 28c8-2 28-2 36 0" fill="#2a2523" ${OL}/>
    ${[[18,24,7,5,-10],[27,20,8,6,8],[37,22,8,5,-6],[46,25,6,4.5,12],[23,16,6,4.5,20],[33,14,7,5,-14],[42,17,6,4.5,4]].map(([x,y,w,h,r])=>`<g transform="rotate(${r} ${x} ${y})"><path d="M${x-w} ${y+1}l${w*.3} ${-h}l${w*.9} ${-h*.3}l${w*.7} ${h*.6}l${.1*w} ${h*1.2}l${-w*.8} ${h*.5}z" fill="url(#coal)" ${OL}/><path d="M${x-w*.3} ${y-h*.5}l${w*.5} ${h*.7}M${x+w*.2} ${y-h*.2}l${w*.4} ${-h*.2}" stroke="#7d7672" stroke-width="1"/></g>`).join('')}
    <path d="M21 22l3-1M30 15l3 0M40 18l2 1" stroke="#b9b2ad" stroke-width="1.3" stroke-linecap="round"/>`,
  // Tanglad: 4 stalks, pale cream-pink bulbous base fading to green, long grass blades, tied with red string.
  tanglad: `
    <ellipse cx="30" cy="59" rx="16" ry="2.5" fill="#000" opacity=".12"/>
    ${[[18,-14],[25,-5],[32,4],[39,13]].map(([x,r])=>`<g transform="rotate(${r} ${x} 56)"><path d="M${x-3.4} 56c-.8-10-.6-20 .4-30h6c1 10 1.2 20 .4 30z" fill="url(#lemongrass)" ${OL}/><path d="M${x-2} 26c-1-8-2-14-5-22M${x+1} 26c1-8 2-15 6-22" fill="none" stroke="#4a1a0c" stroke-width="4" stroke-linecap="round"/><path d="M${x-2} 26c-1-8-2-14-5-22M${x+1} 26c1-8 2-15 6-22" fill="none" stroke="#6fb23e" stroke-width="2.2" stroke-linecap="round"/><path d="M${x-2.4} 54c-.4-6-.4-12 0-18" stroke="#fff" stroke-width="1.2" opacity=".8"/></g>`).join('')}
    <path d="M15 43c9 3 21 3 30-1" fill="none" stroke="#4a1a0c" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M15 43c9 3 21 3 30-1" fill="none" stroke="#d7141a" stroke-width="2.5" stroke-linecap="round"/>`,
  // Foil: cardboard dispenser box with serrated edge, silver roll sheet pulled out with crinkles.
  foil: `
    <ellipse cx="32" cy="56" rx="26" ry="3" fill="#000" opacity=".12"/>
    <path d="M6 30l42-8 10 6-42 9z" fill="#3a6db0" ${OL}/>
    <path d="M6 30l10 7v17L6 47z" fill="#2c5490" ${OL}/>
    <path d="M16 37l42-9v17l-42 9z" fill="url(#foilBox)" ${OL}/>
    <path d="M18 42l38-8" stroke="#fff" stroke-width="2" opacity=".5"/>
    <path d="M16 37l42-9" stroke="#bfc6cc" stroke-width="1.2" stroke-dasharray="1.5 1.5"/>
    <path d="M14 33l40-8c2 6 0 12-4 16L12 47c3-4 4-9 2-14z" fill="url(#foilSheet)" ${OL}/>
    <path d="M20 36l8 6M30 33l6 7M40 31l4 6" stroke="#8a949b" stroke-width="1"/>
    <path d="M18 35l28-6" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>`,
  // Cellophane: stack of clear OPP bags with blue sheen, back bag offset, resealable strip, price-tag-free.
  cello: `
    <ellipse cx="32" cy="58" rx="20" ry="2.5" fill="#000" opacity=".12"/>
    <rect x="20" y="8" width="30" height="46" rx="2" fill="#dff1fb" opacity=".8" ${OL}/>
    <rect x="13" y="12" width="30" height="46" rx="2" fill="url(#cello)" ${OL}/>
    <path d="M13 19h30" stroke="#7fb4d6" stroke-width="1.6"/>
    <path d="M13 21.5h30" stroke="#b5d9ee" stroke-width="1"/>
    <path d="M18 26l-1 26" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
    <path d="M22 26l-1 10" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>
    <path d="M36 44l4-6M38 50l4-6" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".7"/>
    <path d="M43 12c-2 2-2 4 0 6" fill="none" stroke="#7fb4d6" stroke-width="1.2"/>`,
  // Suka: clear glass bottle, pale straw liquid, red screw cap, plain cream label with red stripe.
  suka: `
    <ellipse cx="32" cy="60" rx="13" ry="2.5" fill="#000" opacity=".12"/>
    <rect x="27" y="3" width="10" height="7" rx="1.5" fill="#d7141a" ${OL}/>
    <path d="M28 6.5h8" stroke="#fff" stroke-width="1" opacity=".6"/>
    <path d="M28 10h8v8c0 3 9 6 9 14v24c0 2-2 3-4 3H23c-2 0-4-1-4-3V32c0-8 9-11 9-14z" fill="url(#glass)" ${OL}/>
    <path d="M20 30c4-2 20-2 24 0v26c0 2-2 2-3 2H23c-1 0-3 0-3-2z" fill="url(#vinegar)" opacity=".9"/>
    <rect x="19" y="35" width="26" height="15" fill="#fff6e2" ${OL}/>
    <rect x="19" y="35" width="26" height="4" fill="#d7141a"/>
    <path d="M23 43h18M25 46.5h14" stroke="#b46a2a" stroke-width="1.4"/>
    <path d="M23 22c-1 4-1 8-1 12M23 52v3" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".85"/>`,
  // Toyo: same bottle with near-black brown soy, yellow cap, cream label with brown band.
  toyo: `
    <ellipse cx="32" cy="60" rx="13" ry="2.5" fill="#000" opacity=".12"/>
    <rect x="27" y="3" width="10" height="7" rx="1.5" fill="#f2b705" ${OL}/>
    <path d="M28 6.5h8" stroke="#fff" stroke-width="1" opacity=".6"/>
    <path d="M28 10h8v8c0 3 9 6 9 14v24c0 2-2 3-4 3H23c-2 0-4-1-4-3V32c0-8 9-11 9-14z" fill="url(#soy)" ${OL}/>
    <rect x="19" y="35" width="26" height="15" fill="#fff6e2" ${OL}/>
    <rect x="19" y="35" width="26" height="4" fill="#5a2a14"/>
    <path d="M23 43h18M25 46.5h14" stroke="#5a2a14" stroke-width="1.4"/>
    <path d="M23 22c-1 4-1 8-1 12M23 52v3" stroke="#c98d5c" stroke-width="2" stroke-linecap="round" opacity=".9"/>`,
  // Trash bag: black roll of bags with core, one bag unrolled downward with perforation line.
  trash: `
    <ellipse cx="32" cy="59" rx="20" ry="3" fill="#000" opacity=".14"/>
    <path d="M28 17c-10 4-17 14-17 25 0 11 9 16 21 16s21-5 21-16c0-11-7-21-17-25z" fill="url(#binbag)" ${OL}/>
    <path d="M27 17l-3-9c3 2 5 3 8 3s5-1 8-3l-3 9z" fill="#2b2b2b" ${OL}/>
    <path d="M24 8c-4-3-8-2-9 1 3 1 6 1 9-1zM40 8c4-3 8-2 9 1-3 1-6 1-9-1z" fill="#2b2b2b" ${OL}/>
    <ellipse cx="32" cy="17.5" rx="5.5" ry="2.5" fill="#1a1a1a" ${OL}/>
    <path d="M18 30c-3 6-3 14 0 20" stroke="#8c8c8c" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M25 22c-2 4-2 8 0 11M38 24c3 5 4 12 2 18M30 40c2 5 6 8 10 9" stroke="#5c5c5c" stroke-width="1.4" fill="none" stroke-linecap="round"/>`,
  // Sili: cluster of slender siling labuyo, mostly red, one green, curved tips, green calyx stems.
  sili: `
    <ellipse cx="32" cy="57" rx="22" ry="3" fill="#000" opacity=".12"/>
    ${[[14,30,-28,'url(#chiliG)'],[24,24,-10,'url(#chiliR)'],[34,26,8,'url(#chiliR)'],[42,32,26,'url(#chiliR)'],[29,34,-2,'url(#chiliR)']].map(([x,y,r,f])=>`<g transform="rotate(${r} ${x} ${y})"><path d="M${x-3} ${y}c-1 10 0 18 3 22 3-4 4-12 3-22z" fill="${f}" ${OL}/><path d="M${x-1.4} ${y+3}c-.4 6 0 11 1 14" stroke="#fff" stroke-width="1.2" stroke-linecap="round" opacity=".75"/><path d="M${x-3.4} ${y}c1-2 6-2 7 0z" fill="#4c9a2a" ${OL}/><path d="M${x} ${y-1}c0-4 1-7 3-9" fill="none" stroke="#4a1a0c" stroke-width="3" stroke-linecap="round"/><path d="M${x} ${y-1}c0-4 1-7 3-9" fill="none" stroke="#6cb33a" stroke-width="1.4" stroke-linecap="round"/></g>`).join('')}`,
  // Calamansi: whole green-to-yellow round fruit with pores and tiny stem + cut half showing orange segments and seeds.
  calamansi: `
    <ellipse cx="32" cy="56" rx="24" ry="3" fill="#000" opacity=".12"/>
    <circle cx="22" cy="34" r="15" fill="url(#calWhole)" ${OL}/>
    ${[[16,28],[20,25],[26,27],[14,35],[19,32],[25,33],[30,36],[17,41],[23,40],[28,42]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r=".7" fill="#3d7d23" opacity=".6"/>`).join('')}
    <path d="M22 19c0-2 1-4 3-5" fill="none" stroke="#4a1a0c" stroke-width="1.6"/>
    <path d="M24 17c4-3 9-2 10 1-4 2-7 2-10-1z" fill="#4c9a2a" ${OL}/>
    <circle cx="16" cy="28" r="3" fill="#fff" opacity=".55"/>
    <circle cx="44" cy="40" r="13" fill="#5fae3a" ${OL}/>
    <circle cx="44" cy="40" r="11" fill="#fff3c4"/>
    <circle cx="44" cy="40" r="10" fill="url(#calFlesh)"/>
    ${[0,45,90,135,180,225,270,315].map(a=>`<path d="M44 40l${(10*Math.cos(a*Math.PI/180)).toFixed(1)} ${(10*Math.sin(a*Math.PI/180)).toFixed(1)}" stroke="#fff3c4" stroke-width="1.3"/>`).join('')}
    <circle cx="44" cy="40" r="2" fill="#fff3c4"/>
    <ellipse cx="40" cy="36" rx="1.3" ry="2" fill="#f7f0d2" ${OL} stroke-width="1"/><ellipse cx="48" cy="44" rx="1.3" ry="2" fill="#f7f0d2" ${OL} stroke-width="1"/>`,
  other: `<rect x="12" y="20" width="40" height="32" rx="4" fill="#d9b27a" ${OL}/><path d="M12 30h40M32 20v10" ${OL}/>`
};
const ICONDEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<radialGradient id="rawSkin" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#fff2e6"/><stop offset=".6" stop-color="#f9d2bb"/><stop offset="1" stop-color="#e9a98e"/></radialGradient>
<radialGradient id="rawSkin2" cx=".42" cy=".3" r=".85"><stop offset="0" stop-color="#fff6ea"/><stop offset=".5" stop-color="#fcdcc4"/><stop offset="1" stop-color="#eaa98f"/></radialGradient>
<linearGradient id="rawLeg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fde3cf"/><stop offset="1" stop-color="#eba98f"/></linearGradient>
<linearGradient id="sack" x2="1"><stop offset="0" stop-color="#b98d55"/><stop offset=".5" stop-color="#dcb57d"/><stop offset="1" stop-color="#a87b45"/></linearGradient>
<linearGradient id="lemongrass" y2="1" x2="0"><stop offset="0" stop-color="#8cc64a"/><stop offset=".45" stop-color="#d8e8a2"/><stop offset=".8" stop-color="#f4ead2"/><stop offset="1" stop-color="#e9c6c0"/></linearGradient>
<linearGradient id="foilBox" x2="0" y2="1"><stop offset="0" stop-color="#4f86c9"/><stop offset="1" stop-color="#2f5e9e"/></linearGradient>
<linearGradient id="foilSheet" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f7f9fa"/><stop offset=".35" stop-color="#c3cbd1"/><stop offset=".6" stop-color="#eef1f3"/><stop offset="1" stop-color="#a9b3ba"/></linearGradient>
<linearGradient id="cello" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3fbff"/><stop offset=".5" stop-color="#d4ecf8"/><stop offset="1" stop-color="#bfe0f2"/></linearGradient>
<linearGradient id="glass" x2="1"><stop offset="0" stop-color="#e9f3f1"/><stop offset=".5" stop-color="#fbfefd"/><stop offset="1" stop-color="#d3e3e0"/></linearGradient>
<linearGradient id="vinegar" x2="1"><stop offset="0" stop-color="#f3e3a6"/><stop offset=".5" stop-color="#fbf1c8"/><stop offset="1" stop-color="#e6d08a"/></linearGradient>
<linearGradient id="soy" x2="1"><stop offset="0" stop-color="#2a1208"/><stop offset=".45" stop-color="#5b2a12"/><stop offset="1" stop-color="#1e0c05"/></linearGradient>
<radialGradient id="binbag" cx=".35" cy=".35" r=".8"><stop offset="0" stop-color="#555"/><stop offset=".6" stop-color="#262626"/><stop offset="1" stop-color="#101010"/></radialGradient>
<linearGradient id="coal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4a4442"/><stop offset="1" stop-color="#151212"/></linearGradient>
<radialGradient id="binroll" cx=".35" cy=".3"><stop offset="0" stop-color="#5a5a5a"/><stop offset="1" stop-color="#151515"/></radialGradient>
<linearGradient id="chiliR" x2="1"><stop offset="0" stop-color="#b70d12"/><stop offset=".45" stop-color="#ff3b2f"/><stop offset="1" stop-color="#a00a0f"/></linearGradient>
<linearGradient id="chiliG" x2="1"><stop offset="0" stop-color="#3f8a1f"/><stop offset=".45" stop-color="#7fca45"/><stop offset="1" stop-color="#357a19"/></linearGradient>
<radialGradient id="calWhole" cx=".35" cy=".3"><stop offset="0" stop-color="#c9e86a"/><stop offset=".55" stop-color="#7cbf3a"/><stop offset="1" stop-color="#3f8a22"/></radialGradient>
<radialGradient id="calFlesh"><stop offset="0" stop-color="#ffd36a"/><stop offset="1" stop-color="#ff9e1f"/></radialGradient>
</defs></svg>`;

document.body.insertAdjacentHTML('afterbegin', ICONDEFS);
const ico = (id, size = 60) => `<svg class="ico" width="${size}" height="${size}" viewBox="-7 -7 78 78" aria-hidden="true"><rect x="-5" y="-5" width="74" height="74" rx="22" fill="#fff5f6" stroke="#f6c3c7" stroke-width="2.5"/>${ICON[id] || ICON.other}</svg>`;

/* Materials used per order (editable in Settings). Pieces for most items; Suka/Toyo in % of a bottle. Starting values are sample amounts. */
const DEFAULT_RECIPE = {
  whole: {dressed: 1, uling: 0.1, tanglad: 1, foil: 0.05, cello: 1, suka: 5, toyo: 5, trash: 0, sili: 2, calamansi: 3},
  half: {dressed: 0.5, uling: 0.05, tanglad: 0.5, foil: 0.03, cello: 1, suka: 3, toyo: 3, trash: 0, sili: 1, calamansi: 2}
};
const fresh = () => ({
  settings: {priceWhole: 295, priceHalf: 150, autoDeduct: true, recipe: JSON.parse(JSON.stringify(DEFAULT_RECIPE)), deductWhole: 1, deductHalf: 0.5, sheetUrl: '', cashier: '', device: 'Android 1', logo: ''},
  items: DEFAULT_ITEMS, shift: null, sales: [], moves: [], shifts: [], statuses: [], queue: [], lastSync: 0
});

let S;
try { S = JSON.parse(localStorage.getItem(KEY)) || fresh(); } catch (e) { S = fresh(); }
/* Upgrade older saved data: Suka/Toyo become percent; other items count in pieces. */
S.statuses = S.statuses || [];
if (!S.settings.recipe) { S.settings.recipe = JSON.parse(JSON.stringify(DEFAULT_RECIPE)); S.settings.recipe.whole.dressed = S.settings.deductWhole ?? 1; S.settings.recipe.half.dressed = S.settings.deductHalf ?? 0.5; }
S.items.forEach(i => {
  if (PCT_IDS.includes(i.id) && i.unit !== '%') { i.unit = '%'; i.low = 25; i.qty = Math.max(0, Math.min(100, i.qty)); }
  else if (!PCT_IDS.includes(i.id) && ['sako', 'bundle', 'roll', 'pack', 'bottle'].includes(i.unit)) i.unit = 'pcs';
});
/* ---------- accounts ---------- */
function sha256(str) {
  const bytes = new TextEncoder().encode(str), K = [], H = [];
  const frac = x => (x - Math.floor(x)) * 4294967296 | 0;
  for (let n = 2, c = 0; c < 64; n++) { let p = true; for (let i = 2; i * i <= n; i++) if (n % i === 0) { p = false; break; }
    if (p) { if (c < 8) H[c] = frac(Math.sqrt(n)); K[c++] = frac(Math.cbrt(n)); } }
  const l = bytes.length, bl = ((l + 9 + 63) >> 6) << 6, m = new Uint8Array(bl); m.set(bytes); m[l] = 0x80;
  const dv = new DataView(m.buffer); dv.setUint32(bl - 4, (l * 8) >>> 0); dv.setUint32(bl - 8, Math.floor(l * 8 / 4294967296));
  const W = new Int32Array(64), rr = (x, k) => (x >>> k) | (x << (32 - k));
  for (let o = 0; o < bl; o += 64) {
    for (let t = 0; t < 16; t++) W[t] = dv.getInt32(o + t * 4);
    for (let t = 16; t < 64; t++) { const a = W[t - 15], b = W[t - 2];
      W[t] = ((rr(a, 7) ^ rr(a, 18) ^ (a >>> 3)) + W[t - 7] + (rr(b, 17) ^ rr(b, 19) ^ (b >>> 10)) + W[t - 16]) | 0; }
    let [a, b, c, d, e, f, g, h] = H;
    for (let t = 0; t < 64; t++) {
      const t1 = (h + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & f) ^ (~e & g)) + K[t] + W[t]) | 0;
      const t2 = ((rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    [a, b, c, d, e, f, g, h].forEach((v, i) => H[i] = (H[i] + v) | 0);
  }
  return H.map(v => (v >>> 0).toString(16).padStart(8, '0')).join('');
}
function pwHash(pw) { return sha256('lalits-pos:' + pw); }
function defaultAccounts() { return [
  {u: 'owner', name: 'Owner', role: 'owner', h: pwHash('0000')},
  {u: 'staff', name: 'Staff', role: 'staff', h: pwHash('1234')}
]; }
if (!S.accounts) S.accounts = defaultAccounts();
const me = () => (S.accounts || []).find(a => a.u === S.session);
const isOwner = () => me()?.role === 'owner';
const ALLOWED = {owner: ['sell', 'stock', 'report', 'settings'], staff: ['sell', 'stock']};
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Hindi ma-save! Puno na ang storage.'); } };
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

let view = 'sell';
let cart = {whole: 0, half: 0};
let paid = '';


/* ---------- demo data ---------- */
function seedDemo() {
  const keepAcc = S && S.accounts, keepSes = S && S.session;
  S = fresh(); S.accounts = keepAcc || defaultAccounts(); S.session = keepSes || null;
  S.settings.cashier = 'Inday'; S.settings.device = 'Demo Tablet';
  const stock = {uling: 6, tanglad: 12, foil: 4, cello: 80, suka: 60, toyo: 20, trash: 20, sili: 40, calamansi: 15};
  S.items.forEach(i => { if (stock[i.id] !== undefined) i.qty = stock[i.id]; });
  let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const plan = [[18, 14], [22, 10], [15, 12], [26, 18], [30, 16], [21, 15]];
  plan.forEach(([w, h], k) => {
    const day = new Date(); day.setDate(day.getDate() - (6 - k)); day.setHours(9, 0, 0, 0);
    const open = day.getTime(), id = 'SH-demo' + k, opening = 1000;
    let sales = 0, exp = 0, W = 0, H = 0, t = open + 30 * 60000;
    while (W < w || H < h) {
      const sw = W < w && rnd() < .6 ? 1 : 0, sh = H < h && (!sw || rnd() < .3) ? 1 : 0;
      if (!sw && !sh) continue;
      W += sw; H += sh; const total = sw * 295 + sh * 150; sales += total; t += (8 + rnd() * 22) * 60000;
      S.sales.push({id: 'S-d' + k + '-' + S.sales.length, shiftId: id, at: t, whole: sw, half: sh, priceWhole: 295, priceHalf: 150, total, paid: total, change: 0, voided: false, cashier: 'Inday', device: 'Demo Tablet'});
    }
    const buys = [['uling', 2, 360], ['calamansi', 50, 80], ['tanglad', 10, 60]];
    const b = buys[k % 3]; exp += b[2];
    S.moves.push({id: 'M-d' + k, shiftId: id, at: open + 3 * 3600000, itemId: b[0], item: S.items.find(x => x.id === b[0]).name, unit: S.items.find(x => x.id === b[0]).unit, type: 'restock', qty: b[1], balance: S.items.find(x => x.id === b[0]).qty, cost: b[2], fromDrawer: true, note: 'Palengke', cashier: 'Inday', device: 'Demo Tablet'});
    const expected = opening + sales - exp, short = [0, -20, 0, 15, 0, -50][k];
    S.shifts.push({id, status: 'CLOSED', openedAt: stamp(open), closedAt: stamp(t + 3600000), cashier: 'Inday', device: 'Demo Tablet', openingCash: opening, cashSales: sales, drawerExpenses: exp,
      expectedCash: expected, closingCash: expected + short, overShort: short, whole: W, half: H, openingStock: '', closingStock: '', openedAtMs: open, closedAtMs: t + 3600000});
  });
  const now = new Date(); now.setHours(Math.min(now.getHours(), 9), 0, 0, 0);
  S.shift = {id: 'SH-demo-today', openedAt: now.getTime(), openingCash: 1000, cashier: 'Inday', openingStock: {}};
  S.items.forEach(i => S.shift.openingStock[i.id] = i.qty);
  for (let k = 3; k >= 1; k--) { const d = new Date(); d.setDate(d.getDate() - k); d.setHours(17, 30, 0, 0);
    S.statuses.push({id: 'ST-demo' + k, at: d.getTime(), type: 'Daily Status', cashier: 'Inday', levels: Object.fromEntries(S.items.map(i => [i.id, i.qty]))}); }
  save();
}
try { if (DEMO && !localStorage.getItem(KEY)) seedDemo(); } catch (e) { if (DEMO) seedDemo(); }

/* ---------- helpers ---------- */
const item = id => S.items.find(i => i.id === id);
const queue = (kind, row) => { S.queue.push({kind, row}); };
function addMove(itemId, type, qty, extra = {}) {
  const it = item(itemId); if (!it) return;
  it.qty = r2(it.qty + qty);
  const m = {id: uid('M'), shiftId: S.shift ? S.shift.id : '', at: Date.now(), itemId, item: it.name, unit: it.unit, type, qty, balance: it.qty,
    cost: extra.cost || 0, fromDrawer: !!extra.fromDrawer, note: extra.note || '', cashier: S.settings.cashier, device: S.settings.device};
  S.moves.push(m); queue('move', m);
}
const usage = (w, h) => S.items.map(i => ({it: i, q: r2(w * (S.settings.recipe.whole[i.id] || 0) + h * (S.settings.recipe.half[i.id] || 0))})).filter(x => x.q > 0);
const shiftSales = () => S.shift ? S.sales.filter(s => s.shiftId === S.shift.id && !s.voided) : [];
const shiftExpenses = () => S.shift ? S.moves.filter(m => m.shiftId === S.shift.id && m.fromDrawer).reduce((a, m) => a + m.cost, 0) : 0;
function shiftTotals() {
  const ss = shiftSales();
  const sales = ss.reduce((a, s) => a + s.total, 0);
  const whole = ss.reduce((a, s) => a + s.whole, 0), half = ss.reduce((a, s) => a + s.half, 0);
  const exp = shiftExpenses();
  const expected = S.shift ? r2(S.shift.openingCash + sales - exp) : 0;
  return {sales, whole, half, exp, expected, count: ss.length};
}

function toast(msg) { const t = $('#toast'); t.textContent = msg; t.style.display = 'block'; clearTimeout(toast.t); toast.t = setTimeout(() => t.style.display = 'none', 2600); }
function modal(html, onReady) { $('#sheet').innerHTML = html; $('#modal').classList.add('show'); onReady && onReady($('#sheet')); }
function closeModal() { $('#modal').classList.remove('show'); }
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
function confirmBox(title, body, okLabel, onOk) {
  modal(`<h2>${esc(title)}</h2><p>${body}</p><div class="grid2"><button class="btn-ghost" data-x>Cancel</button><button class="btn-red" data-ok>${esc(okLabel)}</button></div>`, sh => {
    sh.querySelector('[data-x]').onclick = closeModal;
    sh.querySelector('[data-ok]').onclick = () => { closeModal(); onOk(); };
  });
}

/* ---------- stock entry: pieces stepper or bottle-level slider ---------- */
const isPct = i => i.unit === '%';
const showQ = (i, q = i.qty) => isPct(i) ? Math.round(q) + '%' : fmtQ(q) + ' pcs';
const fillPct = i => isPct(i) ? Math.max(0, Math.min(100, i.qty)) : Math.max(0, Math.min(100, i.qty / Math.max(i.low * 4, 1) * 100));
function stockField(i, attr, hint = '') {
  const v = i.qty, hn = hint ? `<div class="sf-hint">${hint}</div>` : '';
  if (isPct(i)) return `<div class="sf pct">${ico(i.id, 44)}<div class="sf-main"><div class="sf-name"><b>${esc(i.name)}</b><span class="sf-val" data-val="${i.id}">${Math.round(v)}% left</span></div>${hn}
    <div class="slide"><div class="btl" aria-hidden="true"><i data-btl="${i.id}" style="height:${Math.round(v)}%;background:${i.id === 'toyo' ? '#4a1f0c' : '#f2dc8c'}"></i></div>
    <input type="range" min="0" max="100" step="5" value="${Math.round(v)}" data-${attr}="${i.id}" aria-label="${esc(i.name)} level in percent"></div>
    <div class="ticks">${[0, 25, 50, 75, 100].map(p => `<button type="button" data-set="${i.id}" data-p="${p}">${p}%</button>`).join('')}</div></div></div>`;
  return `<div class="sf">${ico(i.id, 44)}<div class="sf-main"><div class="sf-name"><b>${esc(i.name)}</b><span class="mute">pcs</span></div>${hn}
    <div class="stepper"><button type="button" data-st="${i.id}" data-d="-1" aria-label="Less">−</button><input inputmode="decimal" data-${attr}="${i.id}" value="${fmtQ(v)}" aria-label="${esc(i.name)} pieces"><button type="button" data-st="${i.id}" data-d="1" aria-label="More">+</button></div></div></div>`;
}
function bindStockFields(root, attr, onChange) {
  const inp = id => root.querySelector(`[data-${attr}="${id}"]`);
  const upd = id => { const it = item(id), e = inp(id);
    if (isPct(it)) { root.querySelector(`[data-val="${id}"]`).textContent = e.value + '% left'; root.querySelector(`[data-btl="${id}"]`).style.height = e.value + '%'; }
    onChange && onChange(it, num(e.value)); };
  root.querySelectorAll(`[data-${attr}]`).forEach(e => e.addEventListener('input', () => upd(e.getAttribute('data-' + attr))));
  root.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { const e = inp(b.dataset.st); if (!e) return; e.value = fmtQ(Math.max(0, num(e.value) + num(b.dataset.d))); upd(b.dataset.st); });
  root.querySelectorAll('[data-set]').forEach(b => b.onclick = () => { const e = inp(b.dataset.set); if (!e) return; e.value = b.dataset.p; upd(b.dataset.set); });
}
/* Save counted levels: differences become adjustments, and one Daily Stock Status record is kept and synced. */
function applyCount(root, attr, type, note) {
  root.querySelectorAll(`[data-${attr}]`).forEach(e => { const it = item(e.getAttribute('data-' + attr)); let q = num(e.value); if (isPct(it)) q = Math.max(0, Math.min(100, q));
    const d = r2(q - it.qty); if (d) addMove(it.id, 'count-adjust', d, {note}); });
  const levels = Object.fromEntries(S.items.map(i => [i.id, i.qty]));
  const st = {id: uid('ST'), at: Date.now(), type, cashier: S.settings.cashier, levels};
  S.statuses.push(st);
  queue('status', {id: st.id, at: stamp(st.at), type, cashier: st.cashier, device: S.settings.device,
    summary: S.items.map(i => i.name + ': ' + showQ(i)).join('; '), levels: JSON.stringify(levels)});
}
const statusToday = () => S.statuses.some(x => dayKey(x.at) === dayKey(Date.now()));
/* Today's movement per item, so the count form can suggest what should be left. */
function todayFlow(it) {
  const t = dayKey(Date.now()), ms = S.moves.filter(m => m.itemId === it.id && dayKey(m.at) === t);
  const sum = f => r2(ms.filter(f).reduce((a, m) => a + m.qty, 0));
  const sold = sum(m => m.type === 'sale' || m.type === 'void-return'), rest = sum(m => m.type === 'restock'), all = sum(() => true);
  return {start: r2(it.qty - all), sold, rest, other: r2(all - sold - rest), now: it.qty};
}
function flowHint(it) {
  const f = todayFlow(it), q = v => isPct(it) ? Math.round(v) + '%' : fmtQ(v);
  const parts = [`Start ${q(f.start)}`];
  if (f.sold) parts.push(`Sales ${f.sold > 0 ? '+' : '−'}${q(Math.abs(f.sold))}`);
  if (f.rest) parts.push(`Restock +${q(f.rest)}`);
  if (f.other) parts.push(`Used/adjusted ${f.other > 0 ? '+' : '−'}${q(Math.abs(f.other))}`);
  return parts.join(' · ') + ` → <b>Suggested ${q(f.now)}</b>`;
}
function salesToday() {
  const t = dayKey(Date.now()), ss = S.sales.filter(s => !s.voided && dayKey(s.at) === t);
  return {n: ss.length, whole: ss.reduce((a, s) => a + s.whole, 0), half: ss.reduce((a, s) => a + s.half, 0), total: ss.reduce((a, s) => a + s.total, 0)};
}
const lastStatusAt = () => Math.max(0, ...S.statuses.filter(x => dayKey(x.at) === dayKey(Date.now())).map(x => x.at));
const lastSaleAt = () => Math.max(0, ...S.sales.filter(s => dayKey(s.at) === dayKey(Date.now())).map(s => s.at));
/* Staff must leave an up-to-date Daily Stock Status before logging out. */
const needStatusToLeave = () => me()?.role === 'staff' && (!statusToday() || lastSaleAt() > lastStatusAt());
function statusForm(opts = {}) {
  const st = salesToday(), out = !!opts.forLogout;
  modal(`<h2>${out ? 'End Of Day Stock Status' : 'Daily Stock Status'}</h2>
    ${out ? '<p class="needed">You need to save the stock status before logging out.</p>' : ''}
    <p class="mute">${new Date().toLocaleDateString('en-PH', {weekday: 'long', month: 'long', day: 'numeric'})} · The numbers below are suggested from today's sales and restocks. Count what is really there and fix any that don't match. Suka and Toyo: slide to how full the bottle is.</p>
    <div class="daysum"><div><span>Sales Today</span><b>${peso(st.total)}</b></div><div><span>Whole Sold</span><b>${st.whole}</b></div><div><span>Half Sold</span><b>${st.half}</b></div><div><span>Chicken Used</span><b>${fmtQ(-todayFlow(item('dressed')).sold)}</b></div></div>
    <div class="sfs">${S.items.map(i => stockField(i, 'ds', flowHint(i))).join('')}</div>
    <label for="dsn">Checked by</label><input id="dsn" value="${esc(S.settings.cashier)}" placeholder="Name">
    <div class="grid2" style="margin-top:14px"><button class="btn-ghost" data-x>${out ? 'Not Yet' : 'Cancel'}</button><button class="btn-red" data-ok>${out ? 'Save & Log Out' : 'Save Status'}</button></div>`, sh => {
    bindStockFields(sh, 'ds');
    sh.querySelector('[data-x]').onclick = closeModal;
    sh.querySelector('[data-ok]').onclick = () => {
      S.settings.cashier = sh.querySelector('#dsn').value.trim() || S.settings.cashier;
      applyCount(sh, 'ds', out ? 'End Of Day Status' : 'Daily Status', 'Daily status');
      if (out) { S.session = null; cart = {whole: 0, half: 0}; paid = ''; }
      save(); closeModal(); render(); trySync(); toast(out ? 'Status saved. Logged out. Salamat!' : 'Daily stock status saved.');
    };
  });
}

/* ---------- header ---------- */
function header() {
  $('#logo').src = S.settings.logo || 'logo.png';
  const d = new Date();
  $('#sub').textContent = d.toLocaleDateString('en-PH', {weekday: 'short', month: 'short', day: 'numeric'}) + (S.shift ? ' · Open since ' + hm(S.shift.openedAt) : ' · Closed');
  const p = $('#sync'), n = S.queue.length;
  if (DEMO) { p.textContent = 'Demo Mode'; p.className = 'pill off'; }
  else if (!S.settings.sheetUrl) { p.textContent = 'Offline Mode'; p.className = 'pill off'; }
  else if (!navigator.onLine) { p.textContent = 'Offline · ' + n + ' Waiting'; p.className = 'pill off'; }
  else if (n) { p.textContent = 'Syncing ' + n + '…'; p.className = 'pill'; }
  else { p.textContent = '✓ Synced'; p.className = 'pill'; }
  document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('on', b.dataset.v === view));
  const w = $('#who'); w.style.display = me() ? '' : 'none'; w.textContent = me() ? me().name + ' · Log Out' : '';
}

/* ---------- opening ---------- */
function renderOpening() {
  const last = S.shifts[S.shifts.length - 1];
  return `<div class="hero"><img src="logo-big.png" alt="Lalits Lechon Manok logo"><div><h2>Maayong Adlaw!<br><span style="color:var(--yel)">Sindi Na Ang Uling!</span></h2><p>Pag Haling Na! Count your starting cash and stocks before the first sale.</p></div></div>
  <div class="open-grid"><div><div class="card"><h3>Starting Cash</h3>
    <label for="oc">Cash in drawer (₱)</label><input id="oc" inputmode="decimal" placeholder="0.00" value="${last ? last.closingCash : ''}">
    <label for="cn">Cashier</label><input id="cn" value="${esc(S.settings.cashier)}" placeholder="Name">
  </div><button class="btn-red" id="open" style="width:100%;font-size:19px;min-height:58px;margin-bottom:22px">Open Store</button></div>
  <div class="card"><h3>Opening Stock Count</h3><p class="mute">Pre-filled from the system. Change any that don't match what you actually have.</p>
    <div class="sfs">${S.items.map(i => stockField(i, 'os')).join('')}</div>
  </div></div>`;
}
function bindOpening() {
  bindStockFields($('#app'), 'os');
  $('#open').onclick = () => {
    const cash = num($('#oc').value);
    S.settings.cashier = $('#cn').value.trim();
    S.shift = {id: uid('SH'), openedAt: Date.now(), openingCash: cash, cashier: S.settings.cashier, openingStock: {}};
    applyCount($('#app'), 'os', 'Opening Count', 'Opening count');
    S.items.forEach(it => S.shift.openingStock[it.id] = it.qty);
    queue('shift', shiftRow('OPEN'));
    save(); toast('Store open! Starting cash ' + peso(cash)); render(); trySync();
  };
}
function shiftRow(status, extra = {}) {
  const t = shiftTotals(), sh = S.shift;
  return Object.assign({id: sh.id, status, openedAt: stamp(sh.openedAt), closedAt: '', cashier: sh.cashier, device: S.settings.device,
    openingCash: sh.openingCash, cashSales: r2(t.sales), drawerExpenses: r2(t.exp), expectedCash: t.expected, closingCash: '', overShort: '',
    whole: t.whole, half: t.half, openingStock: JSON.stringify(sh.openingStock), closingStock: ''}, extra);
}

/* ---------- sell ---------- */
function renderSell() {
  if (!S.shift) return renderOpening();
  const t = shiftTotals(), P = S.settings;
  const total = cart.whole * P.priceWhole + cart.half * P.priceHalf;
  const ch = num(paid) - total;
  const low = S.items.filter(i => i.qty <= i.low);
  const recent = S.sales.filter(s => s.shiftId === S.shift.id).slice(-8).reverse();
  const al = `${statusToday() ? '' : `<div class="card remind"><div><b>Daily Stock Status</b><br><span class="mute">Not yet done today. Count the stocks and check the Suka and Toyo levels.</span></div><button class="btn-red" id="dsGo">Enter Status</button></div>`}
  ${low.length ? `<div class="lowbox"><b>Low Stock:</b> ${low.map(i => esc(i.name) + ' (' + showQ(i) + ')').join(', ')}</div>` : ''}`;
  return `<div class="kpis">
    <div class="kpi"><span>Sales Today</span><b>${peso(t.sales)}</b></div>
    <div class="kpi"><span>Whole / Half Sold</span><b>${t.whole} / ${t.half}</b></div>
    <div class="kpi"><span>Cash Should Be</span><b>${peso(t.expected)}</b></div>
    <div class="kpi"><span>Dressed Chicken Left</span><b>${fmtQ(item('dressed').qty)}</b></div>
  </div>
  ${syncCard()}
  ${al.trim() ? `<div class="alerts">${al}</div>` : ''}
  <div class="sell"><div class="main-col"><div class="poster"><h2>Lechon Manok <b>Init Pa!</b></h2><span class="tagline">Pasmo Na\'ng Bitok? <em>Lalits Na!</em></span></div><div class="prod">
    <button data-add="whole"><img src="whole.jpg" alt="Whole lechon manok"><span class="add" aria-hidden="true"></span><span class="hot">Init<br>Pa!</span>${cart.whole ? `<span class="cnt">×${cart.whole}</span>` : ''}<span class="lbl"><span class="n">Whole</span><span class="p">${peso(P.priceWhole)}</span></span></button>
    <button data-add="half"><img src="half.jpg" alt="Half lechon manok"><span class="add" aria-hidden="true"></span><span class="hot">Init<br>Pa!</span>${cart.half ? `<span class="cnt">×${cart.half}</span>` : ''}<span class="lbl"><span class="n">Half</span><span class="p">${peso(P.priceHalf)}</span></span></button>
  </div>
  ${total ? `<div class="card"><h3>Materials For This Order</h3><p class="mute" style="margin:0">${usage(cart.whole, cart.half).map(x => esc(x.it.name) + ' ' + showQ(x.it, x.q)).join(' · ') || 'None set'}</p></div>` : ''}
  </div><div class="side">
  <div class="card"><h3>Order</h3>
    ${['whole', 'half'].map(k => `<div class="cart-line"><span class="nm">${k === "whole" ? "Whole" : "Half"}</span>
      <div class="step"><button data-dec="${k}" aria-label="Less">−</button><b>${cart[k]}</b><button data-add="${k}" aria-label="More">+</button></div>
      <span style="width:96px;text-align:right">${peso(cart[k] * (k === 'whole' ? P.priceWhole : P.priceHalf))}</span></div>`).join('')}
    <div class="total"><span class="mute" style="font-weight:800">TOTAL</span><span class="big" id="tot">${peso(total)}</span></div>
    <label for="paid">Cash received</label><input id="paid" inputmode="decimal" placeholder="Exact amount if blank" value="${esc(paid)}">
    <div class="quick">${[total, 100, 200, 500, 1000].filter((v, i, a) => v > 0 && a.indexOf(v) === i).map(v => `<button data-paid="${v}">${peso(v).replace('.00', '')}</button>`).join('')}</div>
    <div class="total"><span class="mute" style="font-weight:800">SUKLI (Change)</span><span class="big" id="chg" style="color:${ch < 0 && paid ? 'var(--red)' : 'var(--ok)'}">${paid ? peso(ch) : '—'}</span></div>
    <div class="grid2"><button class="btn-ghost" id="clr">Clear</button><button class="btn-red" id="done" ${total ? '' : 'disabled'}>Save Sale</button></div>
  </div>
  <div class="card"><div class="row" style="justify-content:space-between"><h3>Recent Sales</h3><span class="mute">${t.count} sale(s) this shift</span></div>
    ${recent.length ? `<table><tr><th>Time</th><th>Items</th><th class="r">Total</th><th></th></tr>
    ${recent.map(s => `<tr class="${s.voided ? 'void' : ''}"><td>${hm(s.at)}</td><td>${s.whole ? s.whole + ' Whole ' : ''}${s.half ? s.half + ' Half' : ''}</td><td class="r">${peso(s.total)}</td>
      <td class="r">${s.voided ? '<span class="tag">Void</span>' : `<button class="btn-ghost" style="min-height:36px;padding:4px 10px;font-size:13px" data-void="${s.id}">Void</button>`}</td></tr>`).join('')}</table>` : '<p class="mute">No sales yet.</p>'}
  </div>
  <button class="btn-yel" id="close" style="width:100%;font-size:19px;min-height:58px;margin-bottom:22px">Close Store (End Of Day)</button></div></div>`;
}
function bindSell() {
  if (!S.shift) return bindOpening();
  document.querySelectorAll('[data-add]').forEach(b => b.onclick = () => { cart[b.dataset.add]++; render(); });
  document.querySelectorAll('[data-dec]').forEach(b => b.onclick = () => { cart[b.dataset.dec] = Math.max(0, cart[b.dataset.dec] - 1); render(); });
  document.querySelectorAll('[data-paid]').forEach(b => b.onclick = () => { paid = b.dataset.paid; render(); });
  $('#paid').oninput = e => {
    paid = e.target.value;
    const P = S.settings, total = cart.whole * P.priceWhole + cart.half * P.priceHalf, ch = num(paid) - total, c = $('#chg');
    c.textContent = paid ? peso(ch) : '—'; c.style.color = ch < 0 && paid ? 'var(--red)' : 'var(--ok)';
  };
  $('#clr').onclick = () => { cart = {whole: 0, half: 0}; paid = ''; render(); };
  $('#done').onclick = sell;
  $('#close').onclick = closingForm;
  if ($('#dsGo')) $('#dsGo').onclick = statusForm;
  bindSyncCard();
  document.querySelectorAll('[data-void]').forEach(b => b.onclick = () => voidSale(b.dataset.void));
}
function sell() {
  const P = S.settings, total = cart.whole * P.priceWhole + cart.half * P.priceHalf;
  if (!total) return;
  const got = paid === '' ? total : num(paid);
  if (got < total) return toast('Kulang ang bayad: ' + peso(total - got));
  const use = P.autoDeduct ? usage(cart.whole, cart.half) : [];
  const short = use.filter(x => x.q > x.it.qty);
  const go = () => {
    const s = {id: uid('S'), shiftId: S.shift.id, at: Date.now(), whole: cart.whole, half: cart.half, priceWhole: P.priceWhole, priceHalf: P.priceHalf,
      total, paid: got, change: r2(got - total), voided: false, cashier: S.settings.cashier, device: S.settings.device};
    S.sales.push(s); queue('sale', Object.assign({}, s, {at: stamp(s.at)}));
    use.forEach(x => addMove(x.it.id, 'sale', -x.q, {note: 'Sale ' + s.id}));
    cart = {whole: 0, half: 0}; paid = '';
    save(); toast('Saved! Sukli: ' + peso(s.change)); render(); trySync();
  };
  if (short.length) confirmBox('Not Enough Stock', `This order needs more than what the system shows for: ${short.map(x => esc(x.it.name) + ' (needs ' + showQ(x.it, x.q) + ', has ' + showQ(x.it) + ')').join(', ')}. Save anyway? Please recount or restock later.`, 'Save Anyway', go);
  else go();
}
function ownerCheck(onOk) {
  if (isOwner()) return onOk();
  modal(`<h2>Owner Approval Needed</h2><p class="mute">Only the owner can void a sale. Ask the owner to enter the owner password.</p>
    <label for="opw">Owner password</label><input id="opw" type="password" inputmode="numeric" autocomplete="off">
    <div class="grid2" style="margin-top:14px"><button class="btn-ghost" data-x>Cancel</button><button class="btn-red" data-ok>Approve</button></div>`, sh => {
    const i = sh.querySelector('#opw'); i.focus();
    sh.querySelector('[data-x]').onclick = closeModal;
    const go = () => { const o = S.accounts.find(a => a.role === 'owner'); if (o && o.h === pwHash(i.value)) { closeModal(); onOk(); } else { i.value = ''; toast('Wrong owner password.'); } };
    sh.querySelector('[data-ok]').onclick = go; i.onkeydown = e => { if (e.key === 'Enter') go(); };
  });
}
function voidSale(id) { ownerCheck(() => voidSaleNow(id)); }
function voidSaleNow(id) {
  const s = S.sales.find(x => x.id === id); if (!s) return;
  confirmBox('Void This Sale?', `${hm(s.at)} · ${s.whole} Whole, ${s.half} Half · ${peso(s.total)}. The money is taken out of today's sales and the chicken and materials go back to stock.`, 'Void Sale', () => {
    s.voided = true;
    queue('void', {id: s.id, voidedAt: stamp(Date.now()), cashier: S.settings.cashier});
    S.moves.filter(m => m.type === 'sale' && m.note === 'Sale ' + s.id).forEach(m => addMove(m.itemId, 'void-return', -m.qty, {note: 'Void ' + s.id}));
    save(); render(); trySync();
  });
}

/* ---------- closing ---------- */
function closingForm() {
  const t = shiftTotals();
  modal(`<h2>Close Store</h2>
    <div class="kpis" style="margin-top:12px">
      <div class="kpi"><span>Starting Cash</span><b>${peso(S.shift.openingCash)}</b></div>
      <div class="kpi"><span>Sales</span><b>${peso(t.sales)}</b></div>
      <div class="kpi"><span>Paid From Drawer</span><b>${peso(t.exp)}</b></div>
      <div class="kpi"><span>Cash Should Be</span><b>${peso(t.expected)}</b></div>
    </div>
    <label for="cc">Actual cash on hand (count it) ₱</label><input id="cc" inputmode="decimal" placeholder="0.00">
    <p id="os" class="os"></p>
    <h3 style="margin-top:14px">Closing Stock Count</h3><p class="mute">Count what's left. Differences are saved as adjustments.</p>
    <div class="sfs">${S.items.map(i => stockField(i, 'cs')).join('')}</div>
    <div class="grid2" style="margin-top:14px"><button class="btn-ghost" data-x>Back</button><button class="btn-red" data-ok>Close Store</button></div>`, sh => {
    const cc = sh.querySelector('#cc');
    cc.oninput = () => { const d = r2(num(cc.value) - t.expected), o = sh.querySelector('#os');
      o.textContent = cc.value === '' ? '' : d === 0 ? 'Balanced ✓' : d > 0 ? 'Over by ' + peso(d) : 'Short by ' + peso(-d);
      o.className = 'os ' + (d < 0 ? 'neg' : 'pos'); };
    bindStockFields(sh, 'cs');
    sh.querySelector('[data-x]').onclick = closeModal;
    sh.querySelector('[data-ok]').onclick = () => {
      if (cc.value === '') { cc.focus(); return toast('Ilagay ang actual cash on hand.'); }
      applyCount(sh, 'cs', 'Closing Count', 'Closing count');
      const closingCash = num(cc.value), t2 = shiftTotals(), closingStock = {};
      S.items.forEach(i => closingStock[i.id] = i.qty);
      const rec = shiftRow('CLOSED', {closedAt: stamp(Date.now()), closingCash, overShort: r2(closingCash - t2.expected), closingStock: JSON.stringify(closingStock)});
      S.shifts.push(Object.assign({}, rec, {openedAtMs: S.shift.openedAt, closedAtMs: Date.now()}));
      queue('shift', rec);
      S.shift = null; save(); closeModal(); view = 'report'; render(); trySync();
      toast('Store closed. ' + (rec.overShort === 0 ? 'Balanced!' : rec.overShort > 0 ? 'Over ' + peso(rec.overShort) : 'Short ' + peso(-rec.overShort)));
    };
  });
}

/* ---------- stock ---------- */
function renderStock() {
  const max = Math.max(1, ...S.items.map(i => i.low * 4));
  const last = S.statuses[S.statuses.length - 1];
  return `<div class="row" style="justify-content:space-between;margin-bottom:10px"><h2>Stocks</h2>${isOwner() ? '<button class="btn-ghost" id="newItem">+ Add Item</button>' : ''}</div>
  <div class="card remind"><div><b>Daily Stock Status</b><br><span class="mute">${statusToday() ? 'Done today ✓ · ' : 'Not yet done today · '}Last: ${last ? stamp(last.at) + (last.cashier ? ' by ' + esc(last.cashier) : '') : 'never'}</span></div><button class="btn-red" id="dsGo">${statusToday() ? 'Update Status' : 'Enter Status'}</button></div>
  <div class="stocks" style="margin-bottom:22px">${S.items.map(i => `<div class="stock ${i.qty <= i.low ? 'low' : ''}">
    <div class="row" style="flex-wrap:nowrap">${ico(i.id)}<div><b>${esc(i.name)}</b> ${i.qty <= i.low ? '<span class="tag">Bili Na</span>' : ''}<br><span class="mute">Low alert at ${showQ(i, i.low)}</span></div></div>
    <div class="q">${isPct(i) ? Math.round(i.qty) + '<small>% left</small>' : fmtQ(i.qty) + ' <small>pcs</small>'}</div>
    <div class="bar"><i style="width:${fillPct(i)}%"></i></div>
    <div class="acts"><button class="btn-yel" data-in="${i.id}">${isPct(i) ? '+ New Bottle' : '+ Restock'}</button><button class="btn-ghost" data-out="${i.id}">${isPct(i) ? 'Set Level' : '− Used / Waste'}</button>${isOwner() ? `<button class="btn-ghost" data-edit="${i.id}" style="flex:none;width:52px" aria-label="Edit">✎</button>` : ''}</div>
  </div>`).join('')}</div>
  <div class="card"><h3>Stock History</h3>${moveTable(S.moves.slice(-25).reverse())}</div>`;
}
function moveTable(ms) {
  if (!ms.length) return '<p class="mute">No stock movements yet.</p>';
  return `<div style="overflow-x:auto"><table><tr><th>When</th><th>Item</th><th>Type</th><th class="r">Qty</th><th class="r">Cost</th></tr>
  ${ms.map(m => `<tr><td>${stamp(m.at).slice(5)}</td><td>${esc(m.item)}</td><td>${esc(m.type)}${m.note ? '<br><span class="mute">' + esc(m.note) + '</span>' : ''}</td><td class="r">${m.qty > 0 ? '+' : ''}${fmtQ(m.qty)}${m.unit === '%' ? '%' : ''}</td><td class="r">${m.cost ? peso(m.cost) : ''}</td></tr>`).join('')}</table></div>`;
}
function bindStock() {
  document.querySelectorAll('[data-in]').forEach(b => b.onclick = () => moveForm(b.dataset.in, true));
  document.querySelectorAll('[data-out]').forEach(b => b.onclick = () => moveForm(b.dataset.out, false));
  document.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => itemForm(b.dataset.edit));
  if ($('#newItem')) $('#newItem').onclick = () => itemForm(null);
  $('#dsGo').onclick = statusForm;
}
function moveForm(id, isIn) {
  const it = item(id);
  if (isPct(it) && !isIn) return levelForm(id);
  if (isPct(it)) return bottleForm(id);
  modal(`<h2>${isIn ? 'Restock' : 'Used / Waste'}: ${esc(it.name)}</h2><p class="mute">Now: ${fmtQ(it.qty)} ${esc(it.unit)}</p>
    <label for="mq">Quantity (${esc(it.unit)})</label><input id="mq" inputmode="decimal" placeholder="0">
    ${isIn ? `<label for="mc">Total cost (₱)</label><input id="mc" inputmode="decimal" placeholder="0.00">
      <label style="display:flex;gap:10px;align-items:center;font-weight:600"><input type="checkbox" id="md" style="width:24px;height:24px" ${S.shift ? 'checked' : 'disabled'}> Paid with cash from the drawer ${S.shift ? '' : '(store is closed)'}</label>`
    : `<label for="mt">Reason</label><select id="mt"><option value="used">Used in cooking</option><option value="waste">Spoiled / waste</option><option value="other">Other</option></select>`}
    <label for="mn">Note (optional)</label><input id="mn" placeholder="${isIn ? 'Supplier, etc.' : ''}">
    <div class="grid2" style="margin-top:14px"><button class="btn-ghost" data-x>Cancel</button><button class="btn-red" data-ok>Save</button></div>`, sh => {
    sh.querySelector('#mq').focus();
    sh.querySelector('[data-x]').onclick = closeModal;
    sh.querySelector('[data-ok]').onclick = () => {
      const q = num(sh.querySelector('#mq').value);
      if (q <= 0) return toast('Ilagay ang quantity.');
      if (isIn) addMove(id, 'restock', q, {cost: num(sh.querySelector('#mc').value), fromDrawer: sh.querySelector('#md').checked, note: sh.querySelector('#mn').value});
      else addMove(id, sh.querySelector('#mt').value, -q, {note: sh.querySelector('#mn').value});
      save(); closeModal(); render(); trySync();
    };
  });
}
function levelForm(id) {
  const it = item(id);
  modal(`<h2>Set Level: ${esc(it.name)}</h2><p class="mute">Slide to how full the bottle is now.</p><div class="sfs">${stockField(it, 'lv')}</div>
    <div class="grid2" style="margin-top:14px"><button class="btn-ghost" data-x>Cancel</button><button class="btn-red" data-ok>Save</button></div>`, sh => {
    bindStockFields(sh, 'lv');
    sh.querySelector('[data-x]').onclick = closeModal;
    sh.querySelector('[data-ok]').onclick = () => { const q = num(sh.querySelector('[data-lv]').value), d = r2(q - it.qty); if (d) addMove(id, d < 0 ? 'used' : 'count-adjust', d, {note: 'Level set to ' + q + '%'}); save(); closeModal(); render(); trySync(); };
  });
}
function bottleForm(id) {
  const it = item(id);
  modal(`<h2>New Bottle: ${esc(it.name)}</h2><p class="mute">Now at ${Math.round(it.qty)}%. Saving sets it back to 100% (a full new bottle).</p>
    <label for="mc">Cost of the new bottle (₱)</label><input id="mc" inputmode="decimal" placeholder="0.00">
    <label style="display:flex;gap:10px;align-items:center;font-weight:600"><input type="checkbox" id="md" style="width:24px;height:24px" ${S.shift ? 'checked' : 'disabled'}> Paid with cash from the drawer ${S.shift ? '' : '(store is closed)'}</label>
    <div class="grid2" style="margin-top:14px"><button class="btn-ghost" data-x>Cancel</button><button class="btn-red" data-ok>Save</button></div>`, sh => {
    sh.querySelector('[data-x]').onclick = closeModal;
    sh.querySelector('[data-ok]').onclick = () => { addMove(id, 'restock', r2(100 - it.qty), {cost: num(sh.querySelector('#mc').value), fromDrawer: sh.querySelector('#md').checked, note: 'New bottle (100%)'}); save(); closeModal(); render(); trySync(); };
  });
}
function itemForm(id) {
  const it = id ? item(id) : {name: '', unit: 'pcs', low: 1};
  modal(`<h2>${id ? 'Edit Item' : 'Add Item'}</h2>
    <label for="in">Name</label><input id="in" value="${esc(it.name)}">
    <div class="grid2"><div><label for="iu">Counted as</label><select id="iu"><option value="pcs" ${isPct(it) ? '' : 'selected'}>Pieces (pcs)</option><option value="%" ${isPct(it) ? 'selected' : ''}>Percentage (%)</option></select></div><div><label for="il">Low-stock alert at</label><input id="il" inputmode="decimal" value="${fmtQ(it.low)}"></div></div>
    <div class="grid2" style="margin-top:14px"><button class="btn-ghost" data-x>Cancel</button><button class="btn-red" data-ok>Save</button></div>`, sh => {
    sh.querySelector('[data-x]').onclick = closeModal;
    sh.querySelector('[data-ok]').onclick = () => {
      const name = sh.querySelector('#in').value.trim(); if (!name) return toast('Name is required.');
      if (id) { Object.assign(it, {name, unit: sh.querySelector('#iu').value.trim() || 'pcs', low: num(sh.querySelector('#il').value)}); }
      else S.items.push({id: uid('I'), name, unit: sh.querySelector('#iu').value.trim() || 'pcs', low: num(sh.querySelector('#il').value), qty: 0});
      save(); closeModal(); render();
    };
  });
}

/* ---------- reports ---------- */
function renderReport() {
  const live = S.sales.filter(s => !s.voided);
  const days = [];
  for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); days.push(dayKey(d)); }
  const byDay = days.map(k => ({k, v: live.filter(s => dayKey(s.at) === k).reduce((a, s) => a + s.total, 0)}));
  const mx = Math.max(1, ...byDay.map(d => d.v));
  const wk = byDay.reduce((a, d) => a + d.v, 0);
  const wkSales = live.filter(s => days.includes(dayKey(s.at)));
  const wkWhole = wkSales.reduce((a, s) => a + s.whole, 0), wkHalf = wkSales.reduce((a, s) => a + s.half, 0);
  const wkCost = S.moves.filter(m => m.type === 'restock' && days.includes(dayKey(m.at))).reduce((a, m) => a + m.cost, 0);
  const sh = S.shifts.slice(-14).reverse();
  return `<h2 style="margin-bottom:10px">Reports</h2>${liveCard()}
  <div class="kpis">
    <div class="kpi"><span>Sales, Last 7 Days</span><b>${peso(wk)}</b></div>
    <div class="kpi"><span>Whole / Half Sold</span><b>${wkWhole} / ${wkHalf}</b></div>
    <div class="kpi"><span>Restock Spending</span><b>${peso(wkCost)}</b></div>
    <div class="kpi"><span>Sales Minus Restock</span><b>${peso(wk - wkCost)}</b></div>
  </div>
  <div class="card"><h3>Daily Sales</h3><div class="bars">${byDay.map(d => `<div class="b"><span>${new Date(d.k + 'T00:00').toLocaleDateString('en-PH', {weekday: 'short'})}</span><div><i style="width:${d.v / mx * 100}%"></i></div><b style="text-align:right">${peso(d.v)}</b></div>`).join('')}</div></div>
  <div class="card"><h3>Opening &amp; Closing Records</h3>${sh.length ? `<div style="overflow-x:auto"><table>
    <tr><th>Date</th><th class="r">Start</th><th class="r">Sales</th><th class="r">Drawer Exp.</th><th class="r">Expected</th><th class="r">Closing</th><th class="r">Over/Short</th></tr>
    ${sh.map(s => `<tr><td>${esc(s.openedAt.slice(5))}<br><span class="mute">${s.whole}W · ${s.half}H${s.cashier ? ' · ' + esc(s.cashier) : ''}</span></td><td class="r">${peso(s.openingCash)}</td><td class="r">${peso(s.cashSales)}</td><td class="r">${peso(s.drawerExpenses)}</td><td class="r">${peso(s.expectedCash)}</td><td class="r">${peso(s.closingCash)}</td>
    <td class="r os ${s.overShort < 0 ? 'neg' : 'pos'}">${s.overShort === 0 ? '✓' : (s.overShort > 0 ? '+' : '−') + peso(Math.abs(s.overShort))}</td></tr>`).join('')}</table></div>` : '<p class="mute">No closed days yet. Close the store at end of day to see a record here.</p>'}</div>
  <div class="card"><h3>Daily Stock Status</h3>${S.statuses.length ? `<div style="overflow-x:auto"><table><tr><th>When</th>${S.items.map(i => `<th class="r">${esc(i.name)}</th>`).join('')}</tr>
    ${S.statuses.slice(-10).reverse().map(x => `<tr><td style="white-space:nowrap">${esc(stamp(x.at).slice(5))}<br><span class="mute">${esc(x.type)}${x.cashier ? ' · ' + esc(x.cashier) : ''}</span></td>${S.items.map(i => `<td class="r">${x.levels[i.id] === undefined ? '' : showQ(i, x.levels[i.id]).replace(' pcs', '')}</td>`).join('')}</tr>`).join('')}</table></div>` : '<p class="mute">No stock status yet.</p>'}</div>`;
}

/* ---------- settings ---------- */
function renderSettings() {
  const P = S.settings;
  return `<h2 style="margin-bottom:10px">Settings</h2>${DEMO ? '<div class="card"><h3>Demo Data</h3><p class="mute">Everything here is sample data. Reset to start the demo over.</p><button class="btn-yel" id="resetDemo" style="width:100%">Reset Demo</button></div>' : ''}
  <div class="card"><h3>Prices</h3><div class="grid2">
    <div><label for="pw">Whole (₱)</label><input id="pw" inputmode="decimal" value="${P.priceWhole}"></div>
    <div><label for="ph">Half (₱)</label><input id="ph" inputmode="decimal" value="${P.priceHalf}"></div></div>
    <label style="display:flex;gap:10px;align-items:center;font-weight:600"><input type="checkbox" id="ad" style="width:24px;height:24px" ${P.autoDeduct ? 'checked' : ''}> Automatically deduct materials on every sale</label>
  </div>
  <div class="card"><h3>Materials Per Order</h3><p class="mute">How much of each item one Whole and one Half use. These are deducted from stock when a sale is saved and returned if the sale is voided. Suka and Toyo are in % of a bottle; the rest in pieces (decimals are fine, e.g. 0.05 of a foil roll).</p>
    <div style="overflow-x:auto"><table><tr><th>Item</th><th class="r">Per Whole</th><th class="r">Per Half</th></tr>
    ${S.items.map(i => `<tr><td><div class="row" style="flex-wrap:nowrap">${ico(i.id, 36)}<b style="font-family:Fredoka;font-weight:600">${esc(i.name)}</b></div></td>
      <td class="r"><input style="width:92px;text-align:right" inputmode="decimal" data-rw="${i.id}" value="${P.recipe.whole[i.id] ?? 0}" aria-label="${esc(i.name)} per whole"> <span class="mute">${isPct(i) ? '%' : 'pcs'}</span></td>
      <td class="r"><input style="width:92px;text-align:right" inputmode="decimal" data-rh="${i.id}" value="${P.recipe.half[i.id] ?? 0}" aria-label="${esc(i.name)} per half"> <span class="mute">${isPct(i) ? '%' : 'pcs'}</span></td></tr>`).join('')}</table></div>

  </div>
  <div class="card"><h3>Google Sheets Sync</h3><p class="mute">Paste the Web App URL from your Google Sheet's Apps Script (see the setup guide). Records wait on this phone while offline and are sent automatically once there's internet.</p>
    <label for="su">Web App URL</label><input id="su" value="${esc(P.sheetUrl)}" placeholder="https://script.google.com/macros/s/…/exec">
    <div class="grid2"><div><label for="dv">Device name</label><input id="dv" value="${esc(P.device)}"></div><div><label for="cs">Cashier</label><input id="cs" value="${esc(P.cashier)}"></div></div>
    <p class="mute">Waiting to sync: <b>${S.queue.length}</b> · Last sync: ${S.lastSync ? stamp(S.lastSync) : 'never'}</p>
    <button class="btn-yel" id="syncNow" style="width:100%">Sync Now</button>
  </div>
  <div class="card"><h3>Logo</h3><p class="mute">Your Lalits logo is built in. Pick another image only if you want to replace it.</p><input type="file" id="lg" accept="image/*"></div>
  <div class="card"><h3>App Version</h3><p class="mute">This phone has <b>v${APP_VERSION}</b>. When there's internet, tap Update App to get the newest version. Your sales and stock records stay on the phone.</p>${updateBtn(true)}</div>
  <div class="card"><h3>Accounts</h3><p class="mute">Leave a password blank to keep it. Staff can sell, update stocks and do the daily status; only the owner sees Reports and Settings and can void sales.</p>
    ${S.accounts.map(a => `<div class="grid2"><div><label for="an-${a.u}">${a.role === 'owner' ? 'Owner' : 'Staff'} name (username: ${esc(a.u)})</label><input id="an-${a.u}" value="${esc(a.name)}"></div>
      <div><label for="ap-${a.u}">New password</label><input id="ap-${a.u}" type="password" inputmode="numeric" autocomplete="new-password" placeholder="Unchanged"></div></div>`).join('')}
  </div>
  <button class="btn-red" id="saveSet" style="width:100%;min-height:56px;margin-bottom:14px">Save Settings</button>
  <div class="card"><h3>Backup</h3><p class="mute">Save a copy of all records to this phone, or restore from one.</p>
    <div class="grid2"><button class="btn-ghost" id="bk">Download Backup</button><button class="btn-ghost" id="rs">Restore Backup</button></div><input type="file" id="rf" accept=".json" hidden></div>`;
}
function bindSettings() {
  $('#saveSet').onclick = () => {
    const P = S.settings;
    Object.assign(P, {priceWhole: num($('#pw').value), priceHalf: num($('#ph').value), autoDeduct: $('#ad').checked,
      sheetUrl: $('#su').value.trim(), device: $('#dv').value.trim() || 'Android 1', cashier: $('#cs').value.trim()});
    S.accounts.forEach(a => { const n = $('#an-' + a.u).value.trim(), p = $('#ap-' + a.u).value; if (n) a.name = n; if (p) a.h = pwHash(p); });
    if (me()) S.settings.cashier = me().name;
    document.querySelectorAll('[data-rw]').forEach(e => P.recipe.whole[e.dataset.rw] = Math.max(0, num(e.value)));
    document.querySelectorAll('[data-rh]').forEach(e => P.recipe.half[e.dataset.rh] = Math.max(0, num(e.value)));
    save(); toast('Settings saved.'); render(); trySync();
  };
  $('#syncNow').onclick = () => { trySync(true); };
  bindUpdate();
  if ($('#resetDemo')) $('#resetDemo').onclick = () => confirmBox('Reset Demo?', 'This brings back the original sample data.', 'Reset', () => { seedDemo(); view = 'sell'; cart = {whole: 0, half: 0}; render(); toast('Demo reset.'); });
  $('#lg').onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    const img = new Image(), rd = new FileReader();
    rd.onload = () => { img.onload = () => { const c = document.createElement('canvas'); c.width = c.height = 192; const x = c.getContext('2d');
      const s = Math.min(img.width, img.height); x.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 192, 192);
      S.settings.logo = c.toDataURL('image/png'); save(); header(); toast('Logo updated.'); }; img.src = rd.result; };
    rd.readAsDataURL(f);
  };
  $('#bk').onclick = () => {
    const name = 'lalits-pos-backup-' + dayKey(Date.now()) + '.json';
    if (window.LalitsAndroid) { if (!window.LalitsAndroid.saveFile(name, JSON.stringify(S))) toast('Could not save the backup.'); return; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(S)], {type: 'application/json'}));
    a.download = 'lalits-pos-backup-' + dayKey(Date.now()) + '.json'; a.click();
  };
  $('#rs').onclick = () => $('#rf').click();
  $('#rf').onchange = e => {
    const f = e.target.files[0]; if (!f) return;
    f.text().then(t => { const d = JSON.parse(t); if (!d.items || !d.sales) throw 0;
      confirmBox('Restore Backup?', 'This replaces everything on this phone with the backup file.', 'Restore', () => { S = d; save(); render(); toast('Backup restored.'); });
    }).catch(() => toast('Hindi valid na backup file.'));
  };
}

/* ---------- sync ---------- */
let syncing = false;
/* ---------- Sync To Owner (staff) and Live From All Phones (owner) ---------- */
function syncLine() {
  if (DEMO) return 'Demo Mode: sending is off here. In the installed app this sends to the owner\'s Google Sheet.';
  if (!S.settings.sheetUrl) return 'Not set up on this phone yet. The owner needs to paste the Google Sheet link in Settings.';
  const n = S.queue.length, last = S.lastSync ? 'Last sent ' + (dayKey(S.lastSync) === dayKey(Date.now()) ? 'today ' + hm(S.lastSync) : stamp(S.lastSync)) : 'Never sent yet';
  return (n ? `<b>${n} record${n > 1 ? 's' : ''} waiting</b> · ` : '<b>All sent ✓</b> · ') + last + (navigator.onLine ? ' · Sends by itself every 3 minutes' : ' · <b>No internet</b>, will send when back online');
}
function syncCard() {
  return `<div class="card synccard"><div><b class="sc-t">Sync To Owner</b><br><span class="mute" id="syncLine">${syncLine()}</span></div>
    <button class="btn-red" id="syncGo" type="button">Sync Now</button></div>`;
}
function bindSyncCard() { const b = $('#syncGo'); if (b) b.onclick = async () => { b.disabled = true; b.textContent = 'Sending…'; await trySync(true); b.disabled = false; b.textContent = 'Sync Now'; const l = $('#syncLine'); if (l) l.innerHTML = syncLine(); }; }
let live = null, liveAt = 0;
async function fetchLive() {
  if (DEMO) return toast('Demo Mode: live data works in the installed app.');
  if (!S.settings.sheetUrl) return toast('Paste the Google Sheet link in Settings first.');
  if (!navigator.onLine) return toast('No internet. Connect first.');
  const btn = $('#liveGo'); if (btn) { btn.disabled = true; btn.textContent = 'Loading…'; }
  try {
    const r = await fetch(S.settings.sheetUrl + (S.settings.sheetUrl.includes('?') ? '&' : '?') + 'action=summary&day=' + dayKey(Date.now()));
    const d = await r.json(); if (!d.ok) throw new Error(d.error || 'No data');
    live = d; liveAt = Date.now(); render();
  } catch (e) { toast('Could not load live data. Update the Google Sheet script (see guide).'); if (btn) { btn.disabled = false; btn.textContent = 'Refresh'; } }
}
function liveCard() {
  const L = live;
  const body = !L ? '<p class="mute">Tap Refresh to see what every phone has sent to your Google Sheet today.</p>' : `
    <p class="mute" style="margin:0 0 8px">Updated ${hm(liveAt)} · Sales as of the last sync from each phone.</p>
    <div class="daysum"><div><span>Sales Today</span><b>${peso(L.total)}</b></div><div><span>Whole</span><b>${esc(L.whole)}</b></div><div><span>Half</span><b>${esc(L.half)}</b></div><div><span>Orders</span><b>${esc(L.orders)}</b></div></div>
    ${(L.devices || []).length ? `<div style="overflow-x:auto"><table><tr><th>Phone</th><th class="r">Orders</th><th class="r">Whole</th><th class="r">Half</th><th class="r">Sales</th><th class="r">Last Sale</th></tr>
      ${L.devices.map(d => `<tr><td>${esc(d.device)}${d.cashier ? '<br><span class="mute">' + esc(d.cashier) + '</span>' : ''}</td><td class="r">${esc(d.orders)}</td><td class="r">${esc(d.whole)}</td><td class="r">${esc(d.half)}</td><td class="r">${peso(d.total)}</td><td class="r">${esc(d.last || '')}</td></tr>`).join('')}</table></div>` : '<p class="mute">No sales synced yet today.</p>'}
    ${(L.stock || []).length ? `<h4 class="lh">Stock Left (latest from phones)</h4><div class="livestock">${L.stock.map(x => `<div><span>${esc(x.item)}</span><b>${esc(x.balance)}${x.unit === '%' ? '%' : ''}</b></div>`).join('')}</div>` : ''}
    ${L.status ? `<h4 class="lh">Last Stock Status</h4><p class="mute" style="margin:0">${esc(L.status.at)} · ${esc(L.status.type)}${L.status.cashier ? ' by ' + esc(L.status.cashier) : ''}</p>` : ''}
    ${L.shift ? `<h4 class="lh">Store</h4><p class="mute" style="margin:0">${esc(L.shift.status === 'CLOSED' ? 'Closed' : 'Open')} · opened ${esc(L.shift.openedAt)}${L.shift.closedAt ? ' · closed ' + esc(L.shift.closedAt) : ''}${L.shift.overShort !== '' && L.shift.overShort != null ? ' · over/short ' + peso(L.shift.overShort) : ''}</p>` : ''}`;
  return `<div class="card"><h3>Live From All Phones</h3><div class="row" style="justify-content:flex-end;margin-top:-6px"><button class="btn-ghost" id="liveGo" type="button">Refresh</button></div>${body}</div>`;
}

async function trySync(manual) {
  header();
  if (DEMO) { if (manual) toast('Demo Mode: sync to Google Sheets is off here.'); return; }
  const url = S.settings.sheetUrl;
  if (!url) { if (manual) toast('Wala pang Google Sheets URL sa Settings.'); return; }
  if (!navigator.onLine) { if (manual) toast('Offline. Ise-sync pag may internet na.'); return; }
  if (syncing || !S.queue.length) { if (manual && !S.queue.length) toast('All records already sent to the owner ✓'); return; }
  syncing = true;
  const batch = S.queue.slice(0, 200);
  try {
    const res = await fetch(url, {method: 'POST', headers: {'Content-Type': 'text/plain;charset=utf-8'}, body: JSON.stringify({device: S.settings.device, records: batch})});
    const out = await res.json();
    if (!out.ok) throw new Error(out.error || 'Sync failed');
    S.queue.splice(0, batch.length); S.lastSync = Date.now(); save();
    if (manual) toast('Sent ' + batch.length + ' record(s) to the owner ✓');
    if (S.queue.length) { syncing = false; return trySync(manual); }
  } catch (e) {
    if (manual) toast('Sync failed: ' + (e.message || 'no connection') + '. Will retry.');
  } finally { syncing = false; header(); if (view === 'settings') render(); const l = $('#syncLine'); if (l) l.innerHTML = syncLine(); }
  if (S.queue.length && !manual) setTimeout(trySync, 1500);
}
addEventListener('online', () => trySync());
addEventListener('offline', header);
const SYNC_EVERY = 3 * 60 * 1000; // automatic send every 3 minutes
setInterval(() => { trySync(); if (view === 'report' && isOwner() && live && document.visibilityState === 'visible') fetchLive(); }, SYNC_EVERY);

/* ---------- app updates ---------- */
const newer = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) > (y[i] || 0)) return true; if ((x[i] || 0) < (y[i] || 0)) return false; } return false; };
let latest = null;
async function checkUpdate() {
  if (!navigator.onLine) return null;
  try { const r = await fetch('version.json?t=' + Date.now(), {cache: 'no-store'}); latest = await r.json(); } catch (e) { latest = null; }
  document.querySelectorAll('.upd-badge').forEach(b => b.hidden = !(latest && newer(latest.version, APP_VERSION)));
  return latest;
}
async function updateApp() {
  if (!navigator.onLine) return toast('Walay internet. Connect first, then tap Update App.');
  toast('Checking for updates…');
  const v = await checkUpdate();
  if (!v) return toast('Could not reach the update server. Try again later.');
  if (!newer(v.version, APP_VERSION)) return toast('You already have the latest version (v' + APP_VERSION + ').');
  save();
  try { const reg = await navigator.serviceWorker?.getRegistration(); if (reg) await reg.update(); } catch (e) {}
  try { for (const k of await caches.keys()) await caches.delete(k); } catch (e) {}
  toast('Updating to v' + v.version + '… your records stay on this phone.');
  setTimeout(() => location.reload(), 900);
}
const updateBtn = (full) => `<button type="button" class="btn-ghost upd" data-update ${full ? 'style="width:100%"' : ''}>Update App <span class="upd-badge" hidden>New!</span></button>`;
function bindUpdate() { document.querySelectorAll('[data-update]').forEach(b => b.onclick = updateApp); checkUpdate(); }

/* ---------- login ---------- */
function renderLogin() {
  return `<div class="login"><div class="login-wrap">
    <img class="login-logo" src="logo-big.png" alt="Lalits Lechon Manok logo">
    <h2>Pag Haling <b>Na!</b></h2>
    <span class="tagline">Init pa ang <em>lechon manok</em></span>
    <div class="card"><h3>Log In</h3>
      <label for="lu">Username</label><input id="lu" autocomplete="username" autocapitalize="none" spellcheck="false">
      <label for="lp">Password</label><input id="lp" type="password" inputmode="numeric" autocomplete="current-password">
      <p id="lerr" class="os neg" style="min-height:1.4em;margin:.6em 0"></p>
      <button class="btn-red" id="li" style="width:100%;font-size:22px;min-height:60px">Log In</button>
      <div style="margin-top:12px">${updateBtn(true)}</div>
      <p class="mute" style="text-align:center;margin:10px 0 0">Version ${APP_VERSION}</p>
      ${DEMO ? '<p class="mute" style="text-align:center;margin:6px 0 0">Demo accounts: <b>staff</b> / 1234 · <b>owner</b> / 0000</p>' : ''}
    </div>
  </div></div>`;
}
function bindLogin() {
  const go = () => {
    const u = $('#lu').value.trim().toLowerCase(), a = S.accounts.find(x => x.u === u);
    if (!a || a.h !== pwHash($('#lp').value)) { $('#lerr').textContent = 'Wrong username or password.'; $('#lp').value = ''; return; }
    S.session = a.u; S.settings.cashier = a.name; view = 'sell'; save(); render(); toast('Welcome, ' + a.name + '!');
  };
  $('#li').onclick = go; $('#lp').onkeydown = $('#lu').onkeydown = e => { if (e.key === 'Enter') go(); };
  $('#lu').focus(); bindUpdate();
}
function logout() {
  if (needStatusToLeave()) return statusForm({forLogout: true});
  confirmBox('Log Out?', 'You will need to log in again to use the POS.', 'Log Out', () => { S.session = null; save(); cart = {whole: 0, half: 0}; paid = ''; render(); });
}

/* ---------- router ---------- */
const views = {sell: [renderSell, bindSell], stock: [renderStock, bindStock], report: [renderReport, () => { if ($('#liveGo')) $('#liveGo').onclick = fetchLive; }], settings: [renderSettings, bindSettings]};
function render() {
  const u = me(), nav = $('#nav');
  if (!u) { $('#app').innerHTML = renderLogin(); bindLogin(); nav.style.display = 'none'; header(); return; }
  const ok = ALLOWED[u.role];
  if (!ok.includes(view)) view = 'sell';
  nav.style.display = ''; nav.style.gridTemplateColumns = `repeat(${ok.length},1fr)`;
  nav.querySelectorAll('button').forEach(b => b.style.display = ok.includes(b.dataset.v) ? '' : 'none');
  const [r, b] = views[view];
  $('#app').innerHTML = r(); b(); header();
}
document.querySelectorAll('#nav button').forEach(b => b.onclick = () => { view = b.dataset.v; render(); scrollTo(0, 0); });
$('#sync').onclick = () => trySync(true);
$('#who').onclick = logout;
render(); trySync();

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
