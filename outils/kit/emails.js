#!/usr/bin/env node
/* E-mails vendeur, prêts à envoyer (HTML mis en page, en ligne, sans image externe), en français et en arabe :
 *   kit/<application>/4-emails/<langue>/01-premier-contact.html, 02-direction.html, 03-relance.html, 04-message-court.txt (WhatsApp / SMS)
 * Style : les points importants d'abord, puis la proposition d'essai gratuit. L'objet est dans <title> et dans le commentaire d'en-tête.
 * Usage : node outils/kit/emails.js */
const fs = require('node:fs');
const path = require('node:path');
const { racine } = require('./commun.js');
const { SIGNATURE, APPS, COMMUN, emails } = require('./contenu.js');

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function html(app, langue, m) {
  const a = APPS[app], c = COMMUN[langue], rtl = langue === 'ar', al = rtl ? 'right' : 'left';
  const police = rtl ? "Tahoma, 'Segoe UI', Arial, sans-serif" : "'Segoe UI', Helvetica, Arial, sans-serif";
  const wa = `https://wa.me/${SIGNATURE.telIntl}?text=${encodeURIComponent(c.demandeWhatsapp(a.nom))}`;
  const mail = `mailto:${SIGNATURE.email}?subject=${encodeURIComponent(c.sujetMail(a.nom))}`;
  const bouton = (href, texte, plein) => `<a href="${href}" style="display:inline-block;padding:12px 22px;margin:4px 6px 4px 0;border-radius:8px;font-weight:700;text-decoration:none;${plein ? `background:${a.couleur};color:#ffffff;border:2px solid ${a.couleur};` : `background:#ffffff;color:${a.couleur};border:2px solid ${a.couleur};`}">${esc(texte)}</a>`;
  const points = m.points.map(p => `<tr><td width="14" valign="top" style="padding:6px 0 6px 0;"><div style="width:10px;height:10px;background:${a.couleur};border-radius:50%;margin-top:6px;"></div></td><td style="padding:6px ${rtl ? '10px' : '0'} 6px ${rtl ? '0' : '10px'};font-size:15px;line-height:1.5;color:#1d2733;"><b>${esc(p[0])}</b><br><span style="color:#4a5565;">${esc(p[1])}</span></td></tr>`).join('');
  return `<!doctype html>
<html lang="${langue}" dir="${rtl ? 'rtl' : 'ltr'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(m.objet)}</title>
<!-- Objet : ${esc(m.objet)} -->
</head>
<body style="margin:0;padding:0;background:#f4f2eb;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f2eb;"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:12px;overflow:hidden;font-family:${police};" dir="${rtl ? 'rtl' : 'ltr'}">
  <tr><td style="background:${a.couleur};padding:22px 28px;text-align:${al};">
    <div style="font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#d9edf2;font-weight:700;">${esc(a.nom)}</div>
    <div style="font-size:24px;line-height:1.25;color:#ffffff;font-weight:800;margin-top:6px;">${esc(a[langue].accroche)}</div>
  </td></tr>
  <tr><td style="padding:26px 28px 6px;text-align:${al};font-size:15px;line-height:1.6;color:#1d2733;">
    <p style="margin:0 0 12px;">${esc(m.salut)}</p>
    ${m.intro.map(p => `<p style="margin:0 0 12px;">${esc(p)}</p>`).join('')}
  </td></tr>
  <tr><td style="padding:6px 28px 6px;text-align:${al};">
    <div style="font-size:16px;font-weight:800;color:${a.sombre};margin:6px 0 4px;">${esc(m.titrePoints)}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${points}</table>
  </td></tr>
  <tr><td style="padding:14px 28px 6px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${a.clair};border-radius:10px;"><tr><td style="padding:16px 18px;text-align:${al};">
      <div style="font-size:17px;font-weight:800;color:${a.sombre};">${esc(m.essai[0])}</div>
      <div style="font-size:15px;line-height:1.5;color:#1d2733;margin:4px 0 12px;">${esc(m.essai[1])}</div>
      ${bouton(wa, c.whatsapp, true)}${bouton(mail, c.lien, false)}
    </td></tr></table>
  </td></tr>
  <tr><td style="padding:14px 28px 24px;text-align:${al};font-size:15px;line-height:1.6;color:#1d2733;">
    <p style="margin:0 0 14px;">${esc(m.fin)}</p>
    <p style="margin:0;"><b><bdi dir="ltr">${esc(SIGNATURE.nom)}</bdi></b> — <bdi dir="ltr">${esc(SIGNATURE.court)}</bdi><br>
    <a href="tel:+${SIGNATURE.telIntl}" style="color:${a.couleur};text-decoration:none;" dir="ltr">${esc(SIGNATURE.tel)}</a> · <a href="mailto:${SIGNATURE.email}" style="color:${a.couleur};text-decoration:none;" dir="ltr">${esc(SIGNATURE.email)}</a></p>
  </td></tr>
</table>
</td></tr></table>
</body>
</html>
`;
}

for (const app of Object.keys(APPS)) {
  for (const langue of ['fr', 'ar']) {
    const m = emails(app, langue), dossier = path.join(racine, 'kit', app, '4-emails', langue);
    fs.mkdirSync(dossier, { recursive: true });
    fs.writeFileSync(path.join(dossier, '01-premier-contact.html'), html(app, langue, m.premier));
    fs.writeFileSync(path.join(dossier, '02-direction.html'), html(app, langue, m.direction));
    fs.writeFileSync(path.join(dossier, '03-relance.html'), html(app, langue, m.relance));
    fs.writeFileSync(path.join(dossier, '04-message-court.txt'), m.court + '\n');
    fs.writeFileSync(path.join(dossier, 'objets.txt'), [m.premier, m.direction, m.relance].map((x, i) => `${['01-premier-contact', '02-direction', '03-relance'][i]} : ${x.objet}`).join('\n') + '\n');
    console.log(app, langue, ': 3 e-mails HTML + message court');
  }
}
