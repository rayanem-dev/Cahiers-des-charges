// Le kit commercial est complet, cohérent et sans reste de brouillon. (Régénérer avec : node outils/kit/kit.js)
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const racine = path.join(__dirname, '..', 'kit');
const APPS = { 'suivi-cdc': { demo: 7 }, 'prepa-offre': { demo: 9 } };
const lire = f => fs.readFileSync(f, 'utf8');
const taille = f => fs.statSync(f).size;

for (const [app, o] of Object.entries(APPS)) {
  for (const langue of ['fr', 'ar']) {
    test(`${app} ${langue} : tous les livrables existent`, () => {
      const d = path.join(racine, app);
      const attendus = [
        [`2-manuel/manuel-${langue}.pdf`, 150000], [`5-flyers/flyer-A5-${langue}.pdf`, 30000], [`5-flyers/depliant-A4-${langue}.pdf`, 30000],
        [`3-presentation/presentation-${langue}.pptx`, 100000], [`1-aide/aide-${langue}.md`, 2000], [`0-demonstration/scenario-${langue}.md`, 500],
        [`4-emails/${langue}/01-premier-contact.html`, 2000], [`4-emails/${langue}/02-direction.html`, 2000], [`4-emails/${langue}/03-relance.html`, 2000], [`4-emails/${langue}/04-message-court.txt`, 100], [`4-emails/${langue}/objets.txt`, 20]
      ];
      for (const [f, min] of attendus) { assert.ok(fs.existsSync(path.join(d, f)), 'manquant : ' + f); assert.ok(taille(path.join(d, f)) >= min, `trop petit : ${f}`); }
      const images = fs.readdirSync(path.join(d, '0-demonstration', langue)).filter(f => f.endsWith('.jpg'));
      assert.strictEqual(images.length, o.demo, 'étapes de la démonstration');
    });

    test(`${app} ${langue} : e-mails — signature, essai gratuit, liens, pas de brouillon`, () => {
      const d = path.join(racine, app, '4-emails', langue);
      for (const f of ['01-premier-contact.html', '02-direction.html', '03-relance.html']) {
        const h = lire(path.join(d, f));
        assert.ok(h.includes('0670779792') && h.includes('rayanem@gmail.com') && h.includes('Rayane Redha Madani'), f + ' : signature');
        assert.ok(h.includes('wa.me/213670779792') && h.includes('mailto:rayanem@gmail.com'), f + ' : liens');
        assert.ok(h.includes(langue === 'ar' ? 'تجربة مجانية' : 'Essai gratuit'), f + ' : proposition d\'essai gratuit');
        assert.ok(h.includes(`dir="${langue === 'ar' ? 'rtl' : 'ltr'}"`) && /<title>[^<]{10,}<\/title>/.test(h), f + ' : sens du texte et objet');
        assert.ok(!/<img\b/i.test(h), f + ' : aucune image distante');
        assert.ok(!/TODO|XXX|lorem|MON-DEPOT|\{\w+\}|undefined|\[object/i.test(h), f + ' : reste de brouillon');
      }
      const court = lire(path.join(d, '04-message-court.txt'));
      assert.ok(court.length < 500 && court.includes('0670779792'));
    });
  }

  test(`${app} : les PDF ont le bon format et le bon nombre de pages`, { skip: spawnSync('pdfinfo', ['-v']).error && 'pdfinfo indisponible' }, () => {
    const info = f => spawnSync('pdfinfo', [path.join(racine, app, f)], { encoding: 'utf8' }).stdout;
    for (const l of ['fr', 'ar']) {
      assert.match(info(`5-flyers/flyer-A5-${l}.pdf`), /Pages:\s+2\b/); assert.match(info(`5-flyers/flyer-A5-${l}.pdf`), /Page size:.*\(A5\)/);
      assert.match(info(`5-flyers/depliant-A4-${l}.pdf`), /Pages:\s+2\b/); assert.match(info(`5-flyers/depliant-A4-${l}.pdf`), /Page size:\s+841\.\d+ x 59\d\.\d+ pts \(A4\)/);
      assert.match(info(`2-manuel/manuel-${l}.pdf`), /Page size:\s+59\d\.\d+ x 84\d\.\d+ pts \(A4\)/);
    }
  });
}

test('présentations : 11 diapositives avec notes, sens de lecture arabe', () => {
  for (const app of Object.keys(APPS)) for (const l of ['fr', 'ar']) {
    const f = path.join(racine, app, '3-presentation', `presentation-${l}.pptx`);
    const liste = spawnSync('unzip', ['-Z1', f], { encoding: 'utf8' });
    if (liste.error) return;                                     // unzip absent : contrôle ignoré
    const diapos = liste.stdout.split('\n').filter(x => /^ppt\/slides\/slide\d+\.xml$/.test(x));
    const notes = liste.stdout.split('\n').filter(x => /^ppt\/notesSlides\/notesSlide\d+\.xml$/.test(x));
    assert.strictEqual(diapos.length, 11, f); assert.strictEqual(notes.length, 11, f + ' : notes');
    const xml = spawnSync('unzip', ['-p', f, 'ppt/slides/slide2.xml'], { encoding: 'utf8' }).stdout;
    assert.strictEqual(/rtl="1"/.test(xml), l === 'ar', f + ' : rtl');
  }
});
