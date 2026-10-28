/* Contenu commercial du kit (français et arabe) : une seule source pour la démonstration, le manuel, la présentation, les e-mails, le flyer et le dépliant.
 * Règle : rien d'inventé (ni prix, ni chiffres de clients, ni témoignages). Seules des fonctions réellement présentes dans les applications sont annoncées. */
const SIGNATURE = { nom: 'Rayane Redha Madani', court: 'Rayane M.', tel: '0670779792', telIntl: '213670779792', email: 'rayanem@gmail.com' };

const APPS = {
  'suivi-cdc': {
    nom: 'Suivi CDC', couleur: '#0b6e8a', sombre: '#07506a', clair: '#e3f1f5', aide: require('../../commun/aide-cdc.js'),
    fr: {
      accroche: 'Tous vos cahiers des charges, enfin sous contrôle.',
      sousTitre: 'Saisissez, suivez l\'avancement et pilotez vos statistiques : du brouillon à l\'attribution.',
      probleme: 'Les cahiers des charges avancent dans des fichiers dispersés. On ne sait plus lequel est publié, lequel est en retard, ni combien de marchés ont été attribués.',
      pourQui: 'Pour les commerciaux, les responsables d\'édition et toute personne qui édite des cahiers des charges.',
      points: [
        ['Une fiche par cahier', 'Référence, client, type de marché, responsable, montants et toutes les dates clés : publication, remise des offres, ouverture, attribution.', 'liste'],
        ['Un avancement clair', 'Dix statuts, de Brouillon à Attribué, un bouton « Étape suivante » et l\'historique de chaque changement.', 'fiche'],
        ['Des alertes visibles', 'Les cahiers dont la date limite est dépassée ou proche passent en rouge ; le bloc « À traiter » les regroupe.', 'tableau'],
        ['Des statistiques prêtes', 'Délai moyen de publication, taux d\'infructueux, offres par cahier, montants estimé et attribué, tableau par responsable.', 'tableau'],
        ['Vos colonnes, votre suivi', 'Ajoutez vos propres colonnes et importez votre fichier Excel (CSV) : rien à ressaisir.', 'colonnes']
      ],
      etapes: [['Saisissez', 'Créez la fiche du cahier en une minute.'], ['Suivez', 'Faites avancer le statut ; les retards s\'affichent seuls.'], ['Pilotez', 'Lisez le tableau de bord et exportez vers Excel.']],
      roles: [['Administrateur', 'Réglages, colonnes, comptes et sauvegardes.'], ['Éditeur', 'Saisit et fait avancer les cahiers.'], ['Lecteur', 'Consulte le tableau de bord et la liste (direction).']],
      demo: [
        ['tableau', 'Le tableau de bord', 'Dès l\'ouverture : chiffres clés, cahiers en retard et ouvertures de la semaine.'],
        ['liste', 'La liste des cahiers', 'Recherche et filtres ; les dates limites proches sont signalées.'],
        ['saisie', 'Saisir un cahier', 'Une fiche claire : référence proposée, client, type, responsable, montant et dates.'],
        ['fiche', 'Faire avancer', 'Un clic sur « Étape suivante » ; la date de publication se remplit seule.'],
        ['filtres', 'Retrouver vite', 'Filtrer par statut, type ou responsable.'],
        ['colonnes', 'Vos propres colonnes', 'Ajoutez les colonnes de votre suivi actuel.'],
        ['import', 'Reprendre votre fichier', 'Importez votre Excel enregistré en CSV : les colonnes sont reconnues.']
      ]
    },
    ar: {
      accroche: 'كل دفاتر شروطكم، أخيرا تحت السيطرة.',
      sousTitre: 'أدخلوا وتابعوا التقدّم وقودوا إحصائياتكم: من المسودة إلى المنح.',
      probleme: 'تتقدّم دفاتر الشروط في ملفات متفرقة. لا نعرف أيّها نُشر وأيّها متأخر، ولا كم صفقة مُنحت.',
      pourQui: 'للتجاريين ومسؤولي التحرير وكل من يعدّ دفاتر الشروط.',
      points: [
        ['بطاقة لكل دفتر', 'المرجع والزبون ونوع الصفقة والمسؤول والمبالغ وكل التواريخ الأساسية: النشر، إيداع العروض، الفتح، المنح.', 'liste'],
        ['تقدّم واضح', 'عشر حالات، من المسودة إلى الممنوح، وزرّ « المرحلة الموالية » وسجلّ لكل تغيير.', 'fiche'],
        ['تنبيهات ظاهرة', 'الدفاتر التي تجاوزت أجلها أو اقترب أجلها تصبح حمراء، وتجمعها خانة « للمعالجة ».', 'tableau'],
        ['إحصائيات جاهزة', 'متوسط أجل النشر، نسبة غير المجدية، العروض لكل دفتر، المبلغان التقديري والممنوح، وجدول حسب المسؤول.', 'tableau'],
        ['أعمدتكم، متابعتكم', 'أضيفوا أعمدتكم الخاصة واستوردوا ملف Excel (CSV): لا شيء يُعاد إدخاله.', 'colonnes']
      ],
      etapes: [['أدخلوا', 'أنشئوا بطاقة الدفتر في دقيقة.'], ['تابعوا', 'قدّموا الحالة؛ وتظهر التأخيرات وحدها.'], ['قودوا', 'اقرؤوا لوحة القيادة وصدّروا إلى Excel.']],
      roles: [['مسؤول', 'الإعدادات والأعمدة والحسابات والنسخ الاحتياطي.'], ['محرّر', 'يُدخل الدفاتر ويقدّمها.'], ['قارئ', 'يطّلع على لوحة القيادة والقائمة (الإدارة).']],
      demo: [
        ['tableau', 'لوحة القيادة', 'عند الفتح: الأرقام الأساسية، الدفاتر المتأخرة وفتح أظرفة الأسبوع.'],
        ['liste', 'قائمة الدفاتر', 'بحث ومرشحات؛ وتُبرَز الآجال القريبة.'],
        ['saisie', 'إدخال دفتر', 'بطاقة واضحة: مرجع مقترح، زبون، نوع، مسؤول، مبلغ وتواريخ.'],
        ['fiche', 'تقديم الدفتر', 'ضغطة على « المرحلة الموالية »؛ ويُملأ تاريخ النشر تلقائيا.'],
        ['filtres', 'العثور بسرعة', 'التصفية حسب الحالة أو النوع أو المسؤول.'],
        ['colonnes', 'أعمدتكم الخاصة', 'أضيفوا أعمدة متابعتكم الحالية.'],
        ['import', 'استرجاع ملفكم', 'استوردوا Excel محفوظا بصيغة CSV: تُتعرَّف الأعمدة تلقائيا.']
      ]
    }
  },
  'prepa-offre': {
    nom: 'Prépa Offre', couleur: '#1f6f4a', sombre: '#14502f', clair: '#e1f3e8', aide: require('../../commun/aide-ao.js'),
    fr: {
      accroche: 'Déposez des offres sans faute.',
      sousTitre: 'Préparez chaque dossier de soumission, contrôlez-le avant le dépôt et suivez toutes vos offres.',
      probleme: 'Une pièce périmée, une signature oubliée, un montant en lettres différent du chiffre : une offre peut être éliminée pour un simple détail.',
      pourQui: 'Pour les entrepreneurs, les sociétés et les prestataires qui répondent à des appels d\'offres.',
      points: [
        ['Un contrôle avant le dépôt', 'Près de 40 points vérifiés : pièces administratives, capacités, offre technique, offre financière, forme et dépôt.', 'dossier'],
        ['Validité jugée à la bonne date', 'RC, CNAS, extrait de rôles, casier… comparés à la date limite de dépôt, pas à la date du jour.', 'validite'],
        ['Prix et montant en lettres', 'Bordereau avec HT, TVA et TTC, et contrôle que le montant en lettres correspond au chiffre.', 'prix'],
        ['Dépôt verrouillé', 'Impossible de passer à « Prêt à déposer » tant qu\'un point bloquant n\'est pas levé.', 'bloque'],
        ['Toutes vos offres suivies', 'Échéances de la semaine, taux de réussite, motifs de perte ou de rejet, fin du délai de recours.', 'tableau']
      ],
      etapes: [['Créez', 'Une fiche par appel d\'offres, avec sa date limite.'], ['Contrôlez', 'Cochez les pièces, saisissez les dates : le contrôle vous dit ce qui bloque.'], ['Suivez', 'Dépôt, résultat, motif, recours : tout est tracé.']],
      roles: [['Administrateur', 'Ma société, pièces supplémentaires, comptes, sauvegardes.'], ['Éditeur', 'Prépare les dossiers et suit les offres.'], ['Lecteur', 'Consulte les échéances et les résultats (direction).']],
      demo: [
        ['tableau', 'Le tableau de bord', 'Échéances de la semaine, taux de réussite, délais de recours à examiner.'],
        ['infos', 'Créer la soumission', 'Référence, objet, maître d\'ouvrage, date limite et pièces exigées.'],
        ['dossier', 'Le contrôle du dossier', 'Score de préparation et points bloquants, famille par famille.'],
        ['validite', 'Des pièces valables le jour du dépôt', 'La validité est comparée à la date limite de dépôt.'],
        ['prix', 'Le bordereau de prix', 'Totaux HT, TVA et TTC calculés pour vous.'],
        ['lettres', 'Le montant en lettres', 'Généré depuis le total TTC et comparé au chiffre.'],
        ['bloque', 'Le dépôt verrouillé', 'La liste exacte des points à lever avant de passer à « Prêt à déposer ».'],
        ['suivi', 'Le résultat et le motif', 'Rang, moins-disant, motif de perte ou de rejet.'],
        ['recours', 'Le délai de recours', 'La fin du délai, indicative, est calculée et signalée.']
      ]
    },
    ar: {
      accroche: 'قدّموا عروضا دون أخطاء.',
      sousTitre: 'أعدّوا كل ملف تعهد، وراقبوه قبل الإيداع، وتابعوا كل عروضكم.',
      probleme: 'وثيقة منتهية الصلاحية، أو توقيع منسي، أو مبلغ بالحروف يختلف عن الرقم: قد يُقصى عرض لتفصيل بسيط.',
      pourQui: 'للمقاولين والشركات ومقدّمي الخدمات الذين يجيبون على طلبات العروض.',
      points: [
        ['مراقبة قبل الإيداع', 'قرابة 40 نقطة مراقَبة: الوثائق الإدارية، القدرات، العرض التقني، العرض المالي، الشكل والإيداع.', 'dossier'],
        ['صلاحية تُقدَّر بالتاريخ الصحيح', 'السجل التجاري، CNAS، مستخرج الجدول، السوابق… تُقارَن بالأجل الأقصى للإيداع وليس بتاريخ اليوم.', 'validite'],
        ['الأسعار والمبلغ بالحروف', 'جدول أسعار بالمبلغ دون رسم والرسم والمجموع بكل الرسوم، ومراقبة تطابق المبلغ بالحروف مع الرقم.', 'prix'],
        ['إيداع مقفل', 'يستحيل الانتقال إلى « جاهز للإيداع » ما دامت نقطة مانعة قائمة.', 'bloque'],
        ['كل عروضكم متابَعة', 'آجال الأسبوع، نسبة النجاح، أسباب الخسارة أو الرفض، ونهاية أجل الطعن.', 'tableau']
      ],
      etapes: [['أنشئوا', 'بطاقة لكل طلب عروض مع أجله الأقصى.'], ['راقبوا', 'علّموا الوثائق وأدخلوا التواريخ: تخبركم المراقبة بما يمنع.'], ['تابعوا', 'الإيداع والنتيجة والسبب والطعن: كل شيء مُسجَّل.']],
      roles: [['مسؤول', 'مؤسستي، وثائق إضافية، الحسابات، النسخ الاحتياطي.'], ['محرّر', 'يُعدّ الملفات ويتابع العروض.'], ['قارئ', 'يطّلع على الآجال والنتائج (الإدارة).']],
      demo: [
        ['tableau', 'لوحة القيادة', 'آجال الأسبوع، نسبة النجاح، آجال طعن للدراسة.'],
        ['infos', 'إنشاء العرض', 'المرجع والموضوع وصاحب المشروع والأجل الأقصى والوثائق المطلوبة.'],
        ['dossier', 'مراقبة الملف', 'مستوى التحضير والنقاط المانعة، صنفا بعد صنف.'],
        ['validite', 'وثائق صالحة يوم الإيداع', 'تُقارَن الصلاحية بالأجل الأقصى للإيداع.'],
        ['prix', 'جدول الأسعار', 'المجاميع دون رسم والرسم وبكل الرسوم تُحسب لكم.'],
        ['lettres', 'المبلغ بالحروف', 'يُنشأ من المجموع بكل الرسوم ويُقارَن بالرقم.'],
        ['bloque', 'الإيداع المقفل', 'القائمة الدقيقة للنقاط التي يجب رفعها قبل « جاهز للإيداع ».'],
        ['suivi', 'النتيجة والسبب', 'الرتبة، الأقل عرضا، سبب الخسارة أو الرفض.'],
        ['recours', 'أجل الطعن', 'تُحسب نهاية الأجل (إرشادي) وتُنبَّهون إليها.']
      ]
    }
  }
};

/* Éléments communs aux deux produits */
const COMMUN = {
  fr: {
    essai: 'Essai gratuit, sans engagement',
    essaiTexte: 'Je vous prépare une démonstration avec vos propres données et vous testez l\'application gratuitement.',
    versions: [['Dans le navigateur', 'Rien à installer ; installable sur le téléphone.'], ['Avec Google Sheets (Apps Script)', 'Vos données dans votre classeur, comptes et rôles inclus.'], ['Sur votre serveur PHP / MySQL', 'Hébergement de votre choix, comptes et rôles inclus.']],
    langues: 'Français et arabe (droite → gauche), thème clair et sombre.',
    securite: 'Comptes avec rôles (administrateur, éditeur, lecteur), mots de passe protégés, blocage après 5 essais ratés, sauvegarde en un clic.',
    contact: 'Contact', appelez: 'Appelez, écrivez ou scannez le code pour demander votre essai gratuit.', whatsapp: 'Écrire sur WhatsApp', lien: 'Demander mon essai gratuit',
    comment: 'Comment ça marche', pourquoi: 'Pourquoi', profils: 'Un profil pour chacun', deploiement: 'Trois façons de l\'utiliser', sommaire: 'Sommaire',
    manuel: 'Manuel d\'utilisation', version: 'Version', guideProfil: 'Quel guide pour quel profil ?', tousProfils: 'Pour tous les profils',
    demandeWhatsapp: n => 'Bonjour, je souhaite un essai gratuit de ' + n + '.', sujetMail: n => 'Essai gratuit de ' + n,
    presentation: 'Présentation', problemeTitre: 'Le problème', solutionTitre: 'La solution', merci: 'Merci', questions: 'Des questions ?', note: 'Capture d\'écran avec des données fictives.'
  },
  ar: {
    essai: 'تجربة مجانية دون التزام',
    essaiTexte: 'أُعدّ لكم عرضا توضيحيا ببياناتكم الخاصة وتجرّبون التطبيق مجانا.',
    versions: [['في المتصفح', 'لا شيء يُثبَّت؛ ويمكن تثبيته على الهاتف.'], ['مع Google Sheets (Apps Script)', 'بياناتكم في جدولكم، مع الحسابات والأدوار.'], ['على خادمكم PHP / MySQL', 'الاستضافة التي تختارونها، مع الحسابات والأدوار.']],
    langues: 'الفرنسية والعربية (من اليمين إلى اليسار)، مظهر فاتح وداكن.',
    securite: 'حسابات بأدوار (مسؤول، محرّر، قارئ)، كلمات مرور محمية، حجب بعد 5 محاولات خاطئة، ونسخ احتياطي بضغطة واحدة.',
    contact: 'للتواصل', appelez: 'اتصلوا أو راسلونا أو امسحوا الرمز لطلب تجربتكم المجانية.', whatsapp: 'المراسلة عبر واتساب', lien: 'أطلب تجربتي المجانية',
    comment: 'كيف يعمل', pourquoi: 'لماذا', profils: 'صفة لكل شخص', deploiement: 'ثلاث طرق لاستعماله', sommaire: 'الفهرس',
    manuel: 'دليل الاستعمال', version: 'الإصدار', guideProfil: 'أي دليل لأي صفة؟', tousProfils: 'لكل الصفات',
    demandeWhatsapp: n => 'السلام عليكم، أرغب في تجربة مجانية لتطبيق ' + n + '.', sujetMail: n => 'تجربة مجانية لـ ' + n,
    presentation: 'عرض تقديمي', problemeTitre: 'المشكلة', solutionTitre: 'الحل', merci: 'شكرا', questions: 'هل لديكم أسئلة؟', note: 'لقطة شاشة ببيانات وهمية.'
  }
};

/* E-mails vendeur : points importants, puis proposition d'essai gratuit. */
function emails(appId, langue) {
  const a = APPS[appId], t = a[langue], c = COMMUN[langue], n = a.nom;
  const pts = t.points.slice(0, 4).map(p => [p[0], p[1]]);
  if (langue === 'fr') return {
    premier: { objet: `${n} : ${t.accroche.replace(/\.$/, '')}`, salut: 'Bonjour,', intro: [t.probleme, `${n} répond à ce besoin : ${t.sousTitre.charAt(0).toLowerCase() + t.sousTitre.slice(1)}`], titrePoints: 'Les points importants', points: pts,
      essai: [c.essai + '.', c.essaiTexte], cta: c.lien, fin: 'Quand seriez-vous disponible pour une démonstration de 15 minutes ?' },
    direction: { objet: `Pour la direction : garder la main sur ${appId === 'suivi-cdc' ? 'les cahiers des charges' : 'les appels d\'offres'}`, salut: 'Bonjour,',
      intro: appId === 'suivi-cdc'
        ? ['Combien de cahiers des charges sont en retard, combien ont été attribués, combien d\'offres reçoit-on en moyenne ? Avec ' + n + ', la direction le lit en un coup d\'œil, sans demander un fichier à personne.']
        : ['Quelles offres sont à déposer cette semaine, lesquelles sont prêtes, et pourquoi perd-on celles qui sont perdues ? Avec ' + n + ', la direction le lit en un coup d\'œil, sans relancer personne.'],
      titrePoints: 'Ce que la direction y gagne', points: appId === 'suivi-cdc'
        ? [['Visibilité', 'Un tableau de bord à jour : retards, ouvertures de la semaine, montants estimé et attribué.'], ['Maîtrise', 'Chaque cahier a un responsable, un statut et un historique.'], ['Décision', 'Délai moyen de publication, taux d\'infructueux, offres par cahier.'], ['Simplicité', 'Un profil « lecteur » : la direction consulte, sans rien modifier.']]
        : [['Visibilité', 'Les échéances de la semaine et l\'état de préparation de chaque offre.'], ['Moins de risques', 'Un dossier incomplet ne peut pas être déclaré « prêt à déposer ».'], ['Apprendre', 'Taux de réussite et motifs de perte ou de rejet, pour s\'améliorer.'], ['Simplicité', 'Un profil « lecteur » : la direction consulte, sans rien modifier.']],
      essai: [c.essai + '.', c.essaiTexte], cta: c.lien, fin: 'Je peux présenter l\'application à votre équipe en 15 minutes.' },
    relance: { objet: `Re : ${n}, un essai gratuit vous attend`, salut: 'Bonjour,', intro: [`Je me permets de revenir vers vous au sujet de ${n}.`, 'En deux mots :'], titrePoints: 'À retenir', points: pts.slice(0, 3),
      essai: [c.essai + '.', c.essaiTexte], cta: c.lien, fin: 'Si le moment n\'est pas bon, dites-le-moi simplement : je ne vous relancerai pas.' },
    court: `Bonjour, Rayane M. ici. ${n} — ${t.accroche} ${t.points.slice(0, 3).map(p => p[0]).join(' · ')}. Essai gratuit, sans engagement : je vous prépare une démonstration. Ça vous intéresse ? 0670779792`
  };
  return {
    premier: { objet: `${n}: ${t.accroche.replace(/\.$/, '')}`, salut: 'السلام عليكم،', intro: [t.probleme, `${n} يجيب على هذه الحاجة: ${t.sousTitre}`], titrePoints: 'أهمّ النقاط', points: pts,
      essai: [c.essai + '.', c.essaiTexte], cta: c.lien, fin: 'متى تكونون متاحين لعرض توضيحي مدته 15 دقيقة؟' },
    direction: { objet: `للإدارة: الإمساك بزمام ${appId === 'suivi-cdc' ? 'دفاتر الشروط' : 'طلبات العروض'}`, salut: 'السلام عليكم،',
      intro: appId === 'suivi-cdc'
        ? ['كم دفتر شروط متأخر؟ كم دفترا مُنح؟ وكم عرضا نتلقى في المتوسط؟ مع ' + n + ' تقرأ الإدارة ذلك بنظرة واحدة، دون أن تطلب ملفا من أحد.']
        : ['ما العروض الواجب إيداعها هذا الأسبوع؟ وأيّها جاهز؟ ولماذا نخسر ما نخسره؟ مع ' + n + ' تقرأ الإدارة ذلك بنظرة واحدة، دون أن تلحّ على أحد.'],
      titrePoints: 'ماذا تكسب الإدارة', points: appId === 'suivi-cdc'
        ? [['رؤية', 'لوحة قيادة محيَّنة: التأخيرات، فتح أظرفة الأسبوع، المبلغان التقديري والممنوح.'], ['تحكّم', 'لكل دفتر مسؤول وحالة وسجلّ.'], ['قرار', 'متوسط أجل النشر، نسبة غير المجدية، العروض لكل دفتر.'], ['بساطة', 'صفة « قارئ »: تطّلع الإدارة دون تعديل أي شيء.']]
        : [['رؤية', 'آجال الأسبوع ومستوى تحضير كل عرض.'], ['مخاطر أقل', 'لا يمكن اعتبار ملف ناقص « جاهزا للإيداع ».'], ['التعلّم', 'نسبة النجاح وأسباب الخسارة أو الرفض، للتحسّن.'], ['بساطة', 'صفة « قارئ »: تطّلع الإدارة دون تعديل أي شيء.']],
      essai: [c.essai + '.', c.essaiTexte], cta: c.lien, fin: 'يمكنني تقديم التطبيق لفريقكم في 15 دقيقة.' },
    relance: { objet: `تذكير: ${n}، تجربة مجانية في انتظاركم`, salut: 'السلام عليكم،', intro: [`أسمح لنفسي بالعودة إليكم بخصوص ${n}.`, 'باختصار:'], titrePoints: 'للتذكير', points: pts.slice(0, 3),
      essai: [c.essai + '.', c.essaiTexte], cta: c.lien, fin: 'إن لم يكن الوقت مناسبا فأخبروني ببساطة: لن أزعجكم بعد ذلك.' },
    court: `السلام عليكم، Rayane M. معكم. ${n} — ${t.accroche} ${t.points.slice(0, 3).map(p => p[0]).join(' · ')}. تجربة مجانية دون التزام: أُعدّ لكم عرضا توضيحيا. هل يهمّكم؟ 0670779792`
  };
}

/* Parcours de démonstration (actions réalisées dans l'application, légendes dans APPS[...].demo) */
module.exports = { SIGNATURE, APPS, COMMUN, emails };
