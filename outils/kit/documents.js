#!/usr/bin/env node
/* Documents imprimables du kit commercial, en PDF (français et arabe) :
 *   kit/<application>/2-manuel/manuel-<langue>.pdf              manuel d'utilisation avec captures, par profil
 *   kit/<application>/5-flyers/flyer-A5-<langue>.pdf             flyer A5 recto-verso avec code QR
 *   kit/<application>/5-flyers/depliant-A4-<langue>.pdf          dépliant A4 à deux plis (recto = extérieur, verso = intérieur)
 * Le manuel est fabriqué à partir du même contenu que l'aide intégrée (commun/aide-*.js) et des mêmes captures.
 * Usage : node outils/kit/documents.js */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { chromium, racine } = require('./commun.js');
const { SIGNATURE, APPS, COMMUN } = require('./contenu.js');
const VERSION = require('../../' + 'suivi-cdc/version.json').version;

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ROLES = { fr: { admin: 'Administrateur', editeur: 'Éditeur', lecteur: 'Lecteur' }, ar: { admin: 'مسؤول', editeur: 'محرّر', lecteur: 'قارئ' } };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'kit-'));

function qr(app, langue) {
  const a = APPS[app], c = COMMUN[langue];
  const url = `https://wa.me/${SIGNATURE.telIntl}?text=${encodeURIComponent(c.demandeWhatsapp(a.nom))}`;
  const f = path.join(tmp, `qr-${app}-${langue}.png`);
  const r = spawnSync('python3', [path.join(__dirname, 'qr.py'), url, f, a.sombre], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error('QR : ' + r.stderr);
  return { fichier: f, url };
}
const ltr = s => '<bdi dir="ltr">' + esc(s) + '</bdi>';
const img = (app, langue, cle) => 'file://' + path.join(racine, app, 'aide', langue, cle + '.jpg');

/* ───────────── Style commun ───────────── */
function css(a, langue) {
  const rtl = langue === 'ar';
  return `
  :root { --c: ${a.couleur}; --d: ${a.sombre}; --l: ${a.clair}; --ink: #1d2733; --mut: #5b6675; --line: #dfe3e8; }
  * { box-sizing: border-box; }
  html { font-family: ${rtl ? '"Noto Naskh Arabic","Noto Sans Arabic","DejaVu Sans",sans-serif' : 'Inter,"Noto Sans","DejaVu Sans",sans-serif'}; color: var(--ink); }
  body { margin: 0; direction: ${rtl ? 'rtl' : 'ltr'}; ${rtl ? 'line-height: 1.75;' : 'line-height: 1.45;'} }
  h1, h2, h3, p, ul { margin: 0; }
  img { display: block; }
  .tag { display: inline-block; background: var(--l); color: var(--d); border-radius: 99px; padding: 1px 10px; font-size: 9pt; font-weight: 700; margin-inline-end: 4px; }
  .num { display: inline-grid; place-items: center; width: 7mm; height: 7mm; border-radius: 50%; background: var(--c); color: #fff; font-weight: 700; font-size: 10pt; flex: none; }
  .ico { width: 8mm; height: 8mm; border-radius: 50%; background: var(--c); color: #fff; display: grid; place-items: center; flex: none; font-weight: 800; }
  .cadre { border: 1px solid var(--line); border-radius: 3mm; overflow: hidden; box-shadow: 0 1mm 3mm rgba(0,0,0,.12); background: #fff; }
  .cadre img { width: 100%; }`;
}

/* ───────────── Manuel ───────────── */
function manuel(app, langue) {
  const a = APPS[app], t = a[langue], c = COMMUN[langue], aide = a.aide[langue], R = ROLES[langue];
  const guides = aide.guides;
  const profils = ['admin', 'editeur', 'lecteur'];
  const sommaire = guides.map((g, i) => `<li><a href="#g-${g.id}">${esc(g.titre)}</a></li>`).join('');
  const parProfil = profils.map(p => `<tr><th>${R[p]}</th><td>${guides.filter(g => g.roles.includes(p)).map(g => `<a href="#g-${g.id}">${esc(g.titre)}</a>`).join(' · ')}</td></tr>`).join('');
  const sections = guides.map(g => `
    <section id="g-${g.id}" class="guide">
      <div class="tete"><h2>${esc(g.titre)}</h2>
      <p class="res">${esc(g.resume)}</p>
      <p>${g.roles.map(r => `<span class="tag">${R[r]}</span>`).join('')}${g.serveur ? `<span class="tag">${langue === 'ar' ? 'نسخة الخادم' : 'Version serveur'}</span>` : ''}</p></div>
      ${g.etapes.map((e, i) => `<div class="etape"><span class="num">${i + 1}</span><div>
        <p>${esc(e.texte)}</p>${e.conseil ? `<p class="conseil">${esc(e.conseil)}</p>` : ''}
        ${e.img ? `<div class="cadre"><img src="${img(app, langue, e.img)}"></div>` : ''}</div></div>`).join('')}
    </section>`).join('');
  const faq = aide.faq.map(f => `<div class="q"><h3>${esc(f.q)}</h3><p>${esc(f.a)}</p></div>`).join('');
  const q = qr(app, langue);
  return `<!doctype html><html lang="${langue}"><head><meta charset="utf-8"><style>
  ${css(a, langue)}
  @page { size: A4; margin: 16mm 16mm 18mm; }
  @page :first { margin: 0; }
  .couv { height: 297mm; background: linear-gradient(160deg, var(--d), var(--c)); color: #fff; padding: 26mm 20mm; position: relative; page-break-after: always; overflow: hidden; }
  .couv h1 { font-size: 40pt; line-height: 1.1; margin-bottom: 6mm; }
  .couv .sous { font-size: 15pt; opacity: .95; max-width: 150mm; }
  .couv .manuel { display: inline-block; border: 1.5px solid rgba(255,255,255,.8); border-radius: 99px; padding: 2mm 6mm; font-size: 12pt; margin-bottom: 10mm; }
  .couv .hero { position: absolute; inset-inline: 20mm; bottom: 28mm; }
  .couv .pied { position: absolute; inset-inline: 20mm; bottom: 12mm; font-size: 10pt; opacity: .9; }
  h2 { font-size: 20pt; color: var(--d); margin-bottom: 2mm; }
  h3 { font-size: 12pt; margin: 4mm 0 1mm; }
  p { margin-bottom: 2mm; }
  .res { color: var(--mut); }
  .page-titre { margin-top: 10mm; } h2 { break-after: avoid; } h3 { break-after: avoid; }
  ol.som { padding-inline-start: 7mm; font-size: 12pt; } ol.som li { margin-bottom: 2mm; } a { color: var(--c); text-decoration: none; }
  table { width: 100%; border-collapse: collapse; margin: 3mm 0 6mm; } th, td { border-bottom: 1px solid var(--line); padding: 2.5mm 2mm; text-align: start; vertical-align: top; } th { width: 30mm; color: var(--d); }
  .points { display: grid; gap: 3mm; margin-top: 3mm; } .point { display: flex; gap: 3mm; } .point b { display: block; }
  .guide { margin-top: 10mm; } .tete { break-after: avoid; break-inside: avoid; } .etape { display: flex; gap: 4mm; margin: 5mm 0; page-break-inside: avoid; } .etape > div { flex: 1; min-width: 0; }
  .etape .cadre { margin-top: 2mm; max-height: 95mm; } .etape .cadre img { object-fit: cover; object-position: top; max-height: 95mm; }
  .conseil { background: var(--l); border-inline-start: 1.2mm solid var(--c); padding: 2mm 3mm; border-radius: 1.5mm; font-size: 10.5pt; }
  .q { page-break-inside: avoid; }
  .fin { page-break-before: always; text-align: center; padding-top: 40mm; } .fin img { margin: 8mm auto; width: 45mm; } .fin h2 { font-size: 24pt; }
  </style></head><body>
  <section class="couv">
    <span class="manuel">${esc(c.manuel)} · ${esc(c.version)} ${VERSION}</span>
    <h1>${esc(a.nom)}</h1><p class="sous">${esc(t.accroche)} ${esc(t.sousTitre)}</p>
    <div class="hero cadre"><img src="${img(app, langue, a.fr.points[0][2] === 'liste' ? 'tableau' : a.fr.points[0][2])}"></div>
    <div class="pied">${ltr(SIGNATURE.nom)} — ${ltr(SIGNATURE.tel)} — ${ltr(SIGNATURE.email)}</div>
  </section>
  <section><h2>${esc(c.sommaire)}</h2><ol class="som"><li><a href="#presentation">${esc(c.presentation)}</a></li><li><a href="#profils">${esc(c.guideProfil)}</a></li>${sommaire}<li><a href="#faq">${esc(aide.faq.length ? (langue === 'ar' ? 'الأسئلة الشائعة' : 'Questions fréquentes') : '')}</a></li></ol></section>
  <section id="presentation" class="page-titre"><h2>${esc(c.presentation)}</h2><p>${esc(aide.intro)}</p>
    <p><b>${esc(t.probleme)}</b></p><div class="points">${t.points.map((p, i) => `<div class="point"><span class="num">${i + 1}</span><div><b>${esc(p[0])}</b>${esc(p[1])}</div></div>`).join('')}</div>
    <h3>${esc(c.deploiement)}</h3><ul>${c.versions.map(v => `<li><b>${esc(v[0])}</b> — ${esc(v[1])}</li>`).join('')}</ul><p>${esc(c.langues)} ${esc(c.securite)}</p></section>
  <section id="profils" class="page-titre"><h2>${esc(c.guideProfil)}</h2><p>${esc(t.pourQui)}</p><table>${parProfil}</table>
    <h3>${esc(c.profils)}</h3><table>${t.roles.map((r, i) => `<tr><th>${esc(r[0])}</th><td>${esc(r[1])}</td></tr>`).join('')}</table></section>
  ${sections}
  <section id="faq" class="page-titre"><h2>${langue === 'ar' ? 'الأسئلة الشائعة' : 'Questions fréquentes'}</h2>${faq}</section>
  <section class="fin"><h2>${esc(c.essai)}</h2><p>${esc(c.essaiTexte)}</p><img src="file://${q.fichier}"><p>${esc(c.appelez)}</p><p><b>${ltr(SIGNATURE.nom)}</b><br>${ltr(SIGNATURE.tel)} — ${ltr(SIGNATURE.email)}</p></section>
  </body></html>`;
}

/* ───────────── Flyer A5 ───────────── */
function flyer(app, langue) {
  const a = APPS[app], t = a[langue], c = COMMUN[langue], q = qr(app, langue);
  const hero = a.fr.points[0][2] === 'liste' ? 'tableau' : a.fr.points[0][2];
  const puces = t.points.slice(0, 3).map(p => `<li><span class="ico">✓</span><div><b>${esc(p[0])}</b><span>${esc(p[1])}</span></div></li>`).join('');
  return `<!doctype html><html lang="${langue}"><head><meta charset="utf-8"><style>
  ${css(a, langue)}
  @page { size: 148mm 210mm; margin: 0; }
  .p { width: 148mm; height: 210mm; position: relative; overflow: hidden; page-break-after: always; }
  .recto { background: #fff; color: #fff; padding: 14mm 12mm; }
  .recto .haut { position: absolute; inset: 0 0 auto 0; height: 138mm; background: linear-gradient(165deg, var(--d), var(--c)); clip-path: polygon(0 0, 100% 0, 100% 90%, 0 100%); z-index: 0; }
  .recto > * { position: relative; z-index: 1; } .recto .hero { position: absolute; }
  .recto .nom { font-size: 11pt; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; opacity: .9; }
  .recto h1 { font-size: 27pt; line-height: 1.12; margin: 4mm 0 3mm; } .recto .sous { font-size: 11.5pt; max-width: 118mm; opacity: .95; }
  .recto .hero { position: absolute; inset-inline: 10mm; top: 70mm; height: 60mm; } .recto .hero img { height: 60mm; object-fit: cover; object-position: top; }
  .recto .bas { position: absolute; inset-inline: 0; top: 141mm; color: var(--ink); padding: 0 12mm; }
  .bas ul { list-style: none; padding: 0; display: grid; gap: 3mm; } .bas li { display: flex; gap: 3mm; align-items: flex-start; font-size: 9.5pt; line-height: 1.3; } .bas li b { display: block; font-size: 11pt; color: var(--d); } .bas li span:not(.ico) { color: var(--mut); }
  .essai { position: absolute; inset-inline: 0; bottom: 0; background: var(--c); color: #fff; text-align: center; padding: 3mm; font-weight: 800; font-size: 11pt; }
  .verso { padding: 12mm; background: #fff; }
  .verso h2 { font-size: 17pt; color: var(--d); margin-bottom: 4mm; }
  .pts { display: grid; gap: 3mm; } .pt { display: flex; gap: 3mm; font-size: 9.5pt; line-height: 1.35; } .pt b { display: block; font-size: 10.5pt; color: var(--d); }
  .ver { background: var(--l); border-radius: 3mm; padding: 3.5mm 4mm; margin-top: 5mm; font-size: 9pt; } .ver b { color: var(--d); }
  .cta { position: absolute; inset-inline: 12mm; bottom: 12mm; display: flex; gap: 5mm; align-items: center; background: var(--d); color: #fff; border-radius: 4mm; padding: 5mm; }
  .cta img { width: 33mm; height: 33mm; border-radius: 2mm; background: #fff; padding: 1.5mm; flex: none; } .cta h3 { font-size: 13pt; margin-bottom: 1.5mm; } .cta p { font-size: 9pt; margin-bottom: 1.5mm; } .cta .tel { font-weight: 800; font-size: 12pt; }
  </style></head><body>
  <div class="p recto"><div class="haut"></div><div class="nom">${esc(a.nom)}</div><h1>${esc(t.accroche)}</h1><p class="sous">${esc(t.sousTitre)}</p>
    <div class="hero cadre"><img src="${img(app, langue, hero)}"></div>
    <div class="bas"><ul style="margin-top:44mm">${''}</ul></div></div>
  <div class="p verso"><h2>${esc(c.pourquoi)} <bdi>${esc(a.nom)}</bdi>${langue === 'ar' ? '؟' : ' ?'}</h2>
    <div class="pts">${t.points.map(p => `<div class="pt"><span class="ico">✓</span><div><b>${esc(p[0])}</b>${esc(p[1])}</div></div>`).join('')}</div>
    <div class="ver"><b>${esc(c.deploiement)} :</b> ${c.versions.map(v => esc(v[0])).join(' · ')}. ${esc(c.langues)}</div>
    <div class="cta"><img src="file://${q.fichier}"><div><h3>${esc(c.essai)}</h3><p>${esc(c.appelez)}</p><p class="tel">${ltr(SIGNATURE.tel)}</p><p>${ltr(SIGNATURE.email)}<br>${ltr(SIGNATURE.court)}</p></div></div></div>
  </body></html>`.replace('<div class="bas"><ul style="margin-top:44mm"></ul></div>', `<div class="bas"><ul>${puces}</ul></div><div class="essai">${esc(c.essai)}</div>`);
}

/* ───────────── Dépliant A4, deux plis ───────────── */
function depliant(app, langue) {
  const a = APPS[app], t = a[langue], c = COMMUN[langue], q = qr(app, langue), rtl = langue === 'ar';
  const hero = a.fr.points[0][2] === 'liste' ? 'tableau' : a.fr.points[0][2];
  const cap = (i) => img(app, langue, a.fr.points[i][2]);
  const pt = i => `<div class="pt"><span class="ico">✓</span><div><b>${esc(t.points[i][0])}</b>${esc(t.points[i][1])}</div></div>`;
  // Chaque face : trois volets de 99 mm. En arabe l'ordre de lecture est inversé (le volet 1 est à droite).
  const ordre = rtl ? (x) => x.slice().reverse() : (x) => x;
  const exterieur = ordre([
    `<div class="v rabat"><h2>${esc(c.comment)}</h2>${t.etapes.map((e, i) => `<div class="et"><span class="num">${i + 1}</span><div><b>${esc(e[0])}</b>${esc(e[1])}</div></div>`).join('')}<div class="ver"><b>${esc(c.deploiement)}</b>${c.versions.map(v => `<div>• ${esc(v[0])}</div>`).join('')}</div></div>`,
    `<div class="v dos"><h2>${esc(c.essai)}</h2><p>${esc(c.essaiTexte)}</p><img class="qr" src="file://${q.fichier}"><p>${esc(c.appelez)}</p><p class="tel">${ltr(SIGNATURE.tel)}</p><p>${ltr(SIGNATURE.email)}</p><p class="sig">${ltr(SIGNATURE.nom)}</p></div>`,
    `<div class="v couv"><div class="nom">${esc(a.nom)}</div><h1>${esc(t.accroche)}</h1><p>${esc(t.sousTitre)}</p><div class="cadre"><img src="${img(app, langue, hero)}"></div></div>`
  ]);
  const interieur = ordre([
    `<div class="v"><h2>${esc(c.problemeTitre)}</h2><p>${esc(t.probleme)}</p><h2 style="margin-top:6mm">${esc(c.solutionTitre)}</h2><p>${esc(t.sousTitre)}</p><p>${esc(t.pourQui)}</p><div class="pts" style="margin-top:4mm">${t.roles.map(r => `<div class="pt"><span class="ico">•</span><div><b>${esc(r[0])}</b>${esc(r[1])}</div></div>`).join('')}</div></div>`,
    `<div class="v"><h2>${esc(c.pourquoi)}</h2><div class="pts">${pt(0)}${pt(1)}${pt(2)}</div><div class="cadre rog" style="margin-top:4mm"><img src="${cap(1)}"></div></div>`,
    `<div class="v"><div class="pts">${pt(3)}${pt(4)}</div><div class="cadre rog" style="margin-top:4mm"><img src="${cap(4)}"></div><div class="ess"><b>${esc(c.essai)}</b>${esc(c.appelez)} ${ltr(SIGNATURE.tel)}</div></div>`
  ]);
  return `<!doctype html><html lang="${langue}"><head><meta charset="utf-8"><style>
  ${css(a, langue)}
  @page { size: 297mm 210mm; margin: 0; }
  .face { width: 297mm; height: 210mm; display: flex; direction: ltr; page-break-after: always; overflow: hidden; }
  .v { width: 99mm; height: 210mm; padding: 11mm 9mm; position: relative; overflow: hidden; direction: ${rtl ? 'rtl' : 'ltr'}; }
  .v:nth-child(odd) { background: #fff; } .v:nth-child(even) { background: #f6f8f9; }
  h2 { font-size: 15pt; color: var(--d); margin-bottom: 3mm; } p { font-size: 10pt; margin-bottom: 2.5mm; }
  .pts { display: grid; gap: 3.5mm; } .pt { display: flex; gap: 3mm; font-size: 9.5pt; line-height: 1.35; } .pt b { display: block; font-size: 10.5pt; color: var(--d); }
  .couv { background: linear-gradient(170deg, var(--d), var(--c)) !important; color: #fff; } .couv .nom { font-size: 10pt; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; margin-bottom: 4mm; opacity: .9; }
  .couv h1 { font-size: 24pt; line-height: 1.12; margin-bottom: 4mm; } .couv p { font-size: 11pt; } .couv .cadre { position: absolute; inset-inline: 7mm; bottom: 12mm; }
  .dos { text-align: center; background: var(--l) !important; } .dos .qr { width: 45mm; margin: 4mm auto; background: #fff; padding: 2mm; border-radius: 2mm; } .dos .tel { font-size: 15pt; font-weight: 800; color: var(--d); } .dos .sig { margin-top: 4mm; color: var(--mut); }
  .et { display: flex; gap: 3mm; margin-bottom: 4mm; font-size: 9.5pt; } .et b { display: block; font-size: 11pt; color: var(--d); }
  .ver { margin-top: 6mm; background: var(--l); border-radius: 2.5mm; padding: 3mm 4mm; font-size: 9pt; } .ver b { display: block; color: var(--d); margin-bottom: 1mm; }
  .ess { position: absolute; inset-inline: 9mm; bottom: 11mm; background: var(--c); color: #fff; border-radius: 3mm; padding: 4mm; font-size: 9.5pt; } .ess b { display: block; font-size: 12pt; }
  .cadre { border-radius: 2mm; } .rog { max-height: 64mm; } .rog img { width: 100%; height: auto; }
  .couv .cadre { max-height: 80mm; } .couv .cadre img { width: 100%; height: auto; }
  </style></head><body>
  <div class="face">${exterieur.join('')}</div>
  <div class="face">${interieur.join('')}</div>
  </body></html>`;
}

/* ───────────── Rendu PDF ───────────── */
async function pdf(browser, html, sortie, opts = {}) {
  const fichier = path.join(tmp, path.basename(sortie, '.pdf') + '-' + Math.random().toString(36).slice(2, 6) + '.html');
  fs.writeFileSync(fichier, html);
  const p = await browser.newPage();
  await p.goto('file://' + fichier); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400);
  fs.mkdirSync(path.dirname(sortie), { recursive: true });
  await p.pdf(Object.assign({ path: sortie, printBackground: true, preferCSSPageSize: true }, opts));
  await p.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  try {
    for (const app of Object.keys(APPS)) {
      const a = APPS[app];
      for (const langue of ['fr', 'ar']) {
        const c = COMMUN[langue];
        const pied = `<div style="font-size:8px;width:100%;padding:0 16mm;color:#667;display:flex;justify-content:space-between;direction:${langue === 'ar' ? 'rtl' : 'ltr'}"><span>${esc(a.nom)} — ${esc(c.manuel)}</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>`;
        await pdf(browser, manuel(app, langue), path.join(racine, 'kit', app, '2-manuel', `manuel-${langue}.pdf`), { displayHeaderFooter: true, headerTemplate: '<div></div>', footerTemplate: pied });
        await pdf(browser, flyer(app, langue), path.join(racine, 'kit', app, '5-flyers', `flyer-A5-${langue}.pdf`));
        await pdf(browser, depliant(app, langue), path.join(racine, 'kit', app, '5-flyers', `depliant-A4-${langue}.pdf`));
        console.log(app, langue, ': manuel, flyer A5, dépliant A4');
      }
    }
  } finally { await browser.close(); }
})().catch(e => { console.error('ÉCHEC', e.message); process.exit(1); });
