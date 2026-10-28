#!/usr/bin/env node
/* Démonstration simulée de bout en bout : déroule un scénario réaliste dans chaque application (données fictives, mode ?demo=1),
 * échoue à la moindre erreur de console, et produit un story-board numéroté + le script de présentation.
 *   kit/<application>/0-demonstration/<langue>/NN-<étape>.jpg   et   kit/<application>/0-demonstration/scenario-<langue>.md
 * Usage : node outils/kit/demo.js */
const fs = require('node:fs');
const path = require('node:path');
const { racine, attendre, serveurStatique, lancerNavigateurs, surligner } = require('./commun.js');
const { APPS, COMMUN } = require('./contenu.js');

const LARGEUR = 1100;
const aujourdhui = (dj = 0) => new Date(Date.now() + dj * 864e5).toISOString().slice(0, 10);

/** Chaque étape : [clé, hauteur, action(p) exécutée avant la prise, éléments à entourer]. Les clés ont leur légende dans contenu.js. */
const PARCOURS = {
  'suivi-cdc': {
    cle: 'cdc-demo',
    etapes: [
      ['tableau', 760, async p => { await aller(p, '#/tableau'); }, ['.grille.g4']],
      ['liste', 700, async p => { await aller(p, '#/cahiers'); }, ['.titre-page .btn.primaire', 'input[type=search]']],
      ['saisie', 820, async p => {
        await aller(p, '#/saisie');
        await p.fill('[name=intitule]', 'Réhabilitation de la bibliothèque municipale'); await p.fill('[name=client]', 'APC de Béjaïa'); await p.fill('[name=responsable]', 'Karim Haddad');
        await p.fill('[name=montantEstime]', '7600000'); await p.fill('[name=dateLimite]', aujourdhui(20));
      }, ['[name=intitule]', 'button.primaire']],
      ['fiche', 820, async p => {
        await p.click('button.primaire'); await attendre(300);                       // enregistrer
        await p.evaluate(() => { const s = window.__cdc.store; const c = s.liste('cahiers').filter(x => x.intitule.indexOf('bibliothèque') >= 0)[0]; location.hash = '#/saisie/' + c.id; }); await attendre(300);
        for (let i = 0; i < 3; i++) { await p.click('.titre-page button.ecriture'); await attendre(250); }   // Brouillon → En rédaction → En validation → Publié
      }, ['.titre-page button.ecriture']],
      ['filtres', 700, async p => { await p.evaluate(() => localStorage.removeItem('cdc:moi')); await aller(p, '#/cahiers'); await p.reload(); await attendre(300); await p.selectOption('.outils select:nth-of-type(1)', 'publie'); }, ['.outils']],
      ['colonnes', 560, async p => { await aller(p, '#/reglages'); await p.fill('main > div.carte:nth-child(3) input', 'Chef de projet'); await p.click('main > div.carte:nth-child(3) .btn.primaire'); await attendre(200); }, ['main > div.carte:nth-child(3)']],
      ['import', 700, async p => {
        await p.evaluate(() => window.__cdc.importerCsv('Référence;Objet;Client;Statut;Date limite;Montant estimé;Chef de projet\nX-01;Pont sur oued Sahel;DTP de Bouira;Publié;15/12/2026;12 400 000;Hamid\nX-02;Station de pompage;DRE de Sétif;Attribué;;3 800 000;Lyes'));
        await p.evaluate(() => localStorage.removeItem('cdc:moi')); await aller(p, '#/cahiers'); await p.reload(); await attendre(300);
        await p.fill('input[type=search]', 'X-0'); await attendre(200);
      }, ['th:last-child']]
    ]
  },
  'prepa-offre': {
    cle: 'ao-demo',
    etapes: [
      ['tableau', 760, async p => { await aller(p, '#/tableau'); }, ['.grille.g4']],
      ['infos', 820, async p => {
        await aller(p, '#/offre');
        await p.fill('[name=objet]', 'Construction d\'une école primaire de 6 classes'); await p.fill('[name=maitre]', 'APC de Béjaïa'); await p.fill('[name=dateLimite]', aujourdhui(12)); await p.fill('[name=heureLimite]', '10:00');
        await p.check('[name=caution]');
      }, ['[name=dateLimite]', 'button.primaire']],
      ['dossier', 900, async p => {
        await p.click('button.primaire'); await p.waitForSelector('.onglets button:nth-child(2):not([disabled])'); await attendre(300);    // enregistré : les onglets s'ouvrent
        await p.click('.onglets button:nth-child(2)'); await attendre(250);
        for (let i = 0; i < 4; i++) { await p.locator('.point .etat3 button:first-child').nth(i).click(); await attendre(150); }   // quelques pièces cochées à la main
      }, ['.score']],
      ['validite', 620, async p => {
        // le reste du dossier : pièces prêtes, avec leurs dates (raccourci de démonstration)
        await p.evaluate(({ valide, emis }) => {
          const s = window.__ao.store, M = window.Moteur, o = s.liste('offres').filter(x => x.objet.indexOf('école primaire') >= 0 && x.ref !== 'AO/2026/001')[0];
          const ch = Object.assign({}, o.check);
          M.modelePour(o.type, s.reglages().pieces || []).forEach(m => { if (m.id === 'cnas') ch[m.id] = { etat: 'ok', valide: aujourdhuiPlus(5) }; else if (!ch[m.id] || !ch[m.id].etat) ch[m.id] = { etat: 'ok', valide, emis }; });
          function aujourdhuiPlus(n) { return new Date(Date.now() + n * 864e5).toISOString().slice(0, 10); }
          s.sauver('offres', Object.assign({}, o, { check: ch, visite: false }));
        }, { valide: aujourdhui(400), emis: aujourdhui(-15) });
        await p.reload(); await attendre(400); await p.click('.onglets button:nth-child(2)'); await attendre(250);
        await p.evaluate(() => { const e = document.querySelector('.point .dates'); if (e) { e.scrollIntoView({ block: 'center' }); } });
      }, ['.point .dates']],
      ['prix', 820, async p => {
        await p.click('.onglets button:nth-child(3)'); await attendre(250);
        const lignes = [['Installation de chantier', 'forfait', '1', '850000'], ['Terrassement en déblai', 'm3', '1200', '640'], ['Béton armé pour fondations', 'm3', '85', '38000']];
        for (let i = 0; i < lignes.length; i++) {
          if (i > 0) { await p.click('button:has-text("+")'); await attendre(150); }
          const ins = p.locator('tbody tr').nth(i).locator('input');
          for (let k = 0; k < 4; k++) { await ins.nth(k).fill(lignes[i][k]); await ins.nth(k).dispatchEvent('change'); }
        }
        await attendre(250);
      }, ['.onglets + div .carte table']],
      ['lettres', 560, async p => {
        await p.click('.onglets + div > .carte:nth-of-type(2) .btn:not(.primaire)'); await attendre(250);
        await p.evaluate(() => { const e = document.querySelector('.onglets + div > .carte:nth-of-type(2)'); e.scrollIntoView({ block: 'start' }); window.scrollBy(0, -70); });
      }, ['.onglets + div > .carte:nth-of-type(2)']],
      ['bloque', 780, async p => {
        // passage à « Prêt à déposer » : la caution exigée n'est pas encore cochée → le dépôt est verrouillé
        await p.evaluate(() => { const s = window.__ao.store, o = s.liste('offres').filter(x => x.objet.indexOf('école primaire') >= 0 && x.ref !== 'AO/2026/001')[0]; s.sauver('offres', Object.assign({}, o, { statut: 'controle' })); });
        await p.reload(); await attendre(400);
        await p.click('.titre-page button.ecriture'); await attendre(300);
      }, []],
      ['suivi', 820, async p => {
        await p.click('.modale .btn'); await attendre(150);
        await p.evaluate(() => { const s = window.__ao.store, o = s.liste('offres').filter(x => x.objet.indexOf('école primaire') >= 0 && x.ref !== 'AO/2026/001')[0]; const ch = Object.assign({}, o.check); ch.caution = { etat: 'ok' }; ch.cnas = { etat: 'ok', valide: new Date(Date.now() + 400 * 864e5).toISOString().slice(0, 10) }; s.sauver('offres', Object.assign({}, o, { check: ch, statut: 'depose', dateDepose: new Date().toISOString().slice(0, 10) })); });
        await p.reload(); await attendre(400); await p.click('.onglets button:nth-child(4)'); await attendre(250);
        await p.selectOption('[name=statut]', 'perdu'); await p.fill('[name=rang]', '3'); await p.fill('[name=nbSoumissionnaires]', '9'); await p.selectOption('[name=motifRejet]', { index: 4 });
        await p.fill('[name=datePubAttribution]', aujourdhui(-2)); await p.click('.titre-page ~ div .btn.primaire, .carte .btn.primaire'); await attendre(300);
      }, ['[name=statut]', '[name=motifRejet]']],
      ['recours', 820, async p => { await p.click('.onglets button:nth-child(4)'); await attendre(250); }, ['.alerte']]
    ]
  }
};

async function aller(p, hash) { await p.evaluate(h => { location.hash = h; }, hash); await attendre(250); }

(async () => {
  const { srv, port } = await serveurStatique();
  const navigateurs = await lancerNavigateurs();
  try {
    for (const [app, parcours] of Object.entries(PARCOURS)) {
      const a = APPS[app];
      for (const langue of ['fr', 'ar']) {
        const ctx = await navigateurs[langue].newContext({ viewport: { width: LARGEUR, height: 760 }, locale: langue === 'ar' ? 'ar-DZ' : 'fr-FR' });
        await ctx.addInitScript(([c, l]) => { localStorage.setItem(c + '-lang', l); localStorage.setItem(c + '-theme', 'light'); }, [parcours.cle, langue]);
        const p = await ctx.newPage(); const erreurs = [];
        p.on('pageerror', e => erreurs.push('PAGEERR ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) erreurs.push('CONSOLE ' + m.text()); });
        await p.goto(`http://127.0.0.1:${port}/${app}/index.html?demo=1`); await attendre(500);
        const dossier = path.join(racine, 'kit', app, '0-demonstration', langue); fs.rmSync(dossier, { recursive: true, force: true }); fs.mkdirSync(dossier, { recursive: true });
        const legendes = Object.fromEntries(a[langue].demo.map(d => [d[0], d]));
        let n = 0; const lignes = [];
        for (const [cle, hauteur, action, entourer] of parcours.etapes) {
          await p.setViewportSize({ width: LARGEUR, height: hauteur });
          await action(p);
          await p.addStyleTag({ content: '.bdp-prefs{display:none!important}.toast{display:none!important}' });   // sans les boutons langue / thème ni les messages éphémères
          await p.evaluate(() => document.querySelectorAll('.alerte').forEach(e => { if (/Démonstration|تجريبي/.test(e.textContent) && e.querySelector('b')) e.remove(); }));   // ni le bandeau « Démonstration »
          await surligner(p, entourer); await attendre(150);
          n++; const nom = String(n).padStart(2, '0') + '-' + cle + '.jpg';
          await p.screenshot({ path: path.join(dossier, nom), type: 'jpeg', quality: 86 });
          const l = legendes[cle] || [cle, cle, ''];
          lignes.push(`${n}. **${l[1]}**\n   ${l[2]}\n\n   ![${l[1]}](${langue}/${nom})\n`);
        }
        if (erreurs.length) throw new Error(`${app} ${langue} : erreurs de console\n` + erreurs.join('\n'));
        const c = COMMUN[langue];
        fs.writeFileSync(path.join(dossier, '..', `scenario-${langue}.md`), `# ${a.nom} — ${langue === 'ar' ? 'سيناريو العرض التوضيحي' : 'Scénario de démonstration'}\n\n` + (langue === 'ar' ? `> ${a.ar.accroche} ${a.ar.sousTitre}\n\n` : `> ${a.fr.accroche} ${a.fr.sousTitre}\n\n`) +
          (langue === 'ar' ? `بيانات وهمية. الرابط: \`${app}/index.html?demo=1\` (الوضع التجريبي معزول عن البيانات الحقيقية).\n\n` : `Données fictives. Adresse : \`${app}/index.html?demo=1\` (le mode démonstration est isolé des vraies données).\n\n`) +
          lignes.join('\n') + `\n---\n${c.essai}. ${c.essaiTexte}\n`);
        await ctx.close();
        console.log(app, langue, ':', n, 'étapes, 0 erreur');
      }
    }
  } finally { await navigateurs.fr.close(); await navigateurs.ar.close(); srv.close(); }
})().catch(e => { console.error('ÉCHEC', e.message); process.exit(1); });
