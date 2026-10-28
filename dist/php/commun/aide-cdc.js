/* Contenu de l'aide de Suivi CDC (français et arabe). Source unique : page d'aide intégrée ET manuel PDF du kit commercial.
 * Les images (img) sont des captures nommées <img>.jpg, produites par outils/captures.js dans suivi-cdc/aide/<langue>/. */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.AIDE_CDC = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var TOUS = ['admin', 'editeur', 'lecteur'], SAISIE = ['admin', 'editeur'], ADMIN = ['admin'];

  var fr = {
    titre: 'Aide — Suivi CDC',
    intro: 'Suivi CDC sert à saisir les cahiers des charges que vous éditez, suivre leur avancement et lire des statistiques fiables. Choisissez votre profil ci-dessous : seuls les guides qui vous concernent s\'affichent.',
    guides: [
      { id: 'demarrer', titre: 'Premiers pas', resume: 'Connexion, langue, thème, démonstration', roles: TOUS, etapes: [
        { texte: 'Ouvrez l\'application. Si un serveur est utilisé, connectez-vous avec votre adresse e-mail et le mot de passe donné par votre administrateur.', img: 'connexion', conseil: 'Après 5 mots de passe erronés, le compte est bloqué 10 minutes.' },
        { texte: 'Choisissez la langue (Français ou العربية) et le thème clair ou sombre avec les deux boutons en bas à droite de l\'écran. Votre choix est mémorisé.', img: 'tableau' },
        { texte: 'Pour essayer sans risque : Réglages → « Charger la démonstration ». Des cahiers fictifs apparaissent ; « Tout effacer » les retire.', conseil: 'Ne chargez pas la démonstration sur vos vraies données : elle remplace la liste.' },
        { texte: 'Le bouton « ? » en haut de l\'écran ouvre cette aide, directement au guide de la page où vous êtes.' }
      ] },
      { id: 'saisir', titre: 'Saisir un cahier des charges', resume: 'Créer et enregistrer une fiche', roles: SAISIE, etapes: [
        { texte: 'Cliquez sur « + Nouveau cahier » (ou sur « Saisie » dans le menu).', img: 'liste' },
        { texte: 'Vérifiez la référence proposée (elle est unique) et saisissez l\'intitulé. Ajoutez le client ou service contractant, le type de marché, le responsable et le montant estimé.', img: 'saisie' },
        { texte: 'Renseignez les dates au fur et à mesure : création, publication, date limite de remise des offres, ouverture des plis, attribution.', conseil: 'La date limite sert aux alertes : le cahier devient rouge quand elle est dépassée.' },
        { texte: 'Cliquez sur « Enregistrer ». La fiche apparaît dans la liste et alimente le tableau de bord.' }
      ] },
      { id: 'avancer', titre: 'Faire avancer un cahier', resume: 'Statuts, étape suivante, historique', roles: SAISIE, etapes: [
        { texte: 'Ouvrez le cahier depuis la liste (un clic sur la ligne).', img: 'fiche' },
        { texte: 'Cliquez sur « Étape suivante » : Brouillon → En rédaction → En validation → Publié → Offres reçues → En analyse → Attribué. La date de publication se remplit toute seule.' },
        { texte: 'Pour « Questions / addendum », « Infructueux » ou « Annulé », changez le statut dans la fiche puis cliquez sur « Enregistrer ».' },
        { texte: 'À l\'attribution, renseignez l\'attributaire, le montant attribué et le nombre d\'offres reçues : ils alimentent les statistiques.', conseil: 'L\'historique des statuts, en bas de la fiche, garde la date de chaque changement.' }
      ] },
      { id: 'retrouver', titre: 'Retrouver, filtrer et exporter', resume: 'Recherche, filtres, export Excel', roles: TOUS, etapes: [
        { texte: 'Ouvrez « Cahiers » et tapez dans la zone de recherche : référence, intitulé, client, responsable ou attributaire.', img: 'liste' },
        { texte: 'Affinez avec les listes « Statut », « Type » et « Responsable ».', img: 'filtres' },
        { texte: 'Les dates limites proches sont signalées : orange à moins de 10 jours, rouge à moins de 3 jours ou dépassée.' },
        { texte: 'Cliquez sur « Exporter (CSV) » : le fichier s\'ouvre dans Excel et contient la liste affichée, y compris vos colonnes personnalisées.' }
      ] },
      { id: 'tableau', titre: 'Lire le tableau de bord', resume: 'Chiffres clés et avancement', roles: TOUS, etapes: [
        { texte: 'Les tuiles du haut donnent les chiffres clés : nombre de cahiers, en retard, ouvertures de la semaine, montants estimé et attribué, délai moyen de publication, taux d\'infructueux.', img: 'tableau' },
        { texte: 'Le bloc « À traiter » liste les cahiers en retard ou à ouvrir dans les 7 jours : cliquez sur une ligne pour l\'ouvrir.' },
        { texte: 'Les graphiques montrent l\'état d\'avancement, la répartition par type de marché, les créations par mois et le tableau par responsable.' },
        { texte: 'La liste « Tous les responsables » permet de ne voir que les cahiers d\'une personne.', conseil: 'Réglages → « Mon nom » choisit le responsable affiché par défaut.' }
      ] },
      { id: 'colonnes', titre: 'Ajouter vos colonnes et importer votre suivi', resume: 'Colonnes personnalisées, import CSV', roles: ADMIN, etapes: [
        { texte: 'Réglages → « Colonnes personnalisées » : saisissez le nom, choisissez le type (Texte, Nombre, Date ou Liste) puis « Ajouter ».', img: 'colonnes' },
        { texte: 'Les nouvelles colonnes apparaissent dans la saisie, la liste et l\'export.' },
        { texte: 'Pour reprendre un suivi existant : enregistrez votre fichier Excel au format CSV (première ligne = noms de colonnes), puis Réglages → « Choisir un fichier CSV ».', img: 'import' },
        { texte: 'Les colonnes reconnues (référence, objet, client, statut, dates…) sont rangées au bon endroit ; les autres deviennent des colonnes personnalisées. Les dates JJ/MM/AAAA sont acceptées.', conseil: 'Exportez une sauvegarde avant d\'importer : l\'import s\'ajoute à la liste existante.' }
      ] },
      { id: 'comptes', titre: 'Comptes et rôles', resume: 'Créer des utilisateurs (serveur)', roles: ADMIN, serveur: true, etapes: [
        { texte: 'Réglages → « Comptes et rôles » : la liste des comptes s\'affiche.', img: 'comptes' },
        { texte: 'Pour créer un compte : adresse e-mail, nom, rôle et mot de passe provisoire (8 caractères au moins), puis « Créer le compte ». Transmettez le mot de passe à la personne.' },
        { texte: 'Rôles : Administrateur = tout, y compris les réglages et les comptes ; Éditeur = saisit et modifie les cahiers ; Lecteur = consulte seulement.' },
        { texte: 'Changez le rôle dans la liste, réinitialisez un mot de passe ou supprimez un compte. Il doit toujours rester un administrateur.', conseil: 'Chaque utilisateur change lui-même son mot de passe avec le bouton « Mot de passe » en haut de l\'écran.' }
      ] },
      { id: 'sauvegarde', titre: 'Sauvegarde et serveur', resume: 'Exporter, importer, synchroniser', roles: ADMIN, etapes: [
        { texte: 'Réglages → « Sauvegarde » → « Exporter (JSON) » : gardez cette copie en lieu sûr, régulièrement.', img: 'sauvegarde' },
        { texte: 'Pour restaurer : « Importer » puis choisissez le fichier JSON.' },
        { texte: 'Sans serveur, les données restent dans ce navigateur : vider les données du navigateur les efface. Avec Apps Script ou PHP, elles sont dans votre classeur Google Sheets ou votre base MySQL.' },
        { texte: 'Le pied de page indique la version : ✓ tout est à jour, ⚠ une mise à jour est à déployer.' }
      ] }
    ],
    faq: [
      { q: 'Où sont mes données ?', a: 'Sans serveur : dans ce navigateur seulement. Avec Apps Script : dans votre classeur Google Sheets. Avec PHP : dans la base MySQL de votre hébergeur.' },
      { q: 'Puis-je travailler sans connexion Internet ?', a: 'Oui en mode local. Avec un serveur, il faut une connexion pour enregistrer.' },
      { q: 'Comment installer l\'application sur mon téléphone ?', a: 'Utilisez le bouton « Installer » en haut de l\'écran. Sur iPhone : Partager → Sur l\'écran d\'accueil.' },
      { q: 'Qui voit mes cahiers ?', a: 'Tous les comptes du même serveur. Le filtre « Responsable » est un confort de lecture, pas une restriction d\'accès.' },
      { q: 'Un cahier est en rouge, que faire ?', a: 'Sa date limite est dépassée (ou à moins de 3 jours). Ouvrez la fiche : passez à l\'étape suivante, ou corrigez la date.' }
    ],
    contact: 'Support : Rayane M. — 0670779792 — rayanem@gmail.com'
  };

  var ar = {
    titre: 'المساعدة — Suivi CDC',
    intro: 'يساعدكم Suivi CDC على إدخال دفاتر الشروط التي تعدّونها ومتابعة تقدّمها وقراءة إحصائيات موثوقة. اختاروا صفتكم أدناه: لا تظهر إلا الأدلة التي تخصّكم.',
    guides: [
      { id: 'demarrer', titre: 'الخطوات الأولى', resume: 'الدخول واللغة والمظهر والتجربة', roles: TOUS, etapes: [
        { texte: 'افتحوا التطبيق. إذا كان هناك خادم، سجّلوا الدخول بعنوان بريدكم الإلكتروني وكلمة المرور التي سلّمها لكم المسؤول.', img: 'connexion', conseil: 'بعد 5 محاولات خاطئة يُجمَّد الحساب لمدة 10 دقائق.' },
        { texte: 'اختاروا اللغة (Français أو العربية) والمظهر الفاتح أو الداكن بالزرّين أسفل الشاشة. يُحفظ اختياركم.', img: 'tableau' },
        { texte: 'للتجربة دون أي خطر: الإعدادات ← « تحميل البيانات التجريبية ». تظهر دفاتر شروط وهمية، ويزيلها « مسح الكل ».', conseil: 'لا تحمّلوا البيانات التجريبية فوق بياناتكم الحقيقية: فهي تحلّ محلّ القائمة.' },
        { texte: 'يفتح الزرّ « ? » أعلى الشاشة هذه المساعدة مباشرة عند دليل الصفحة التي أنتم فيها.' }
      ] },
      { id: 'saisir', titre: 'إدخال دفتر شروط', resume: 'إنشاء بطاقة وحفظها', roles: SAISIE, etapes: [
        { texte: 'اضغطوا على « + دفتر شروط جديد » (أو على « إدخال » في القائمة).', img: 'liste' },
        { texte: 'تحقّقوا من المرجع المقترح (وهو فريد) وأدخلوا العنوان. أضيفوا الزبون أو المصلحة المتعاقدة ونوع الصفقة والمسؤول والمبلغ التقديري.', img: 'saisie' },
        { texte: 'أدخلوا التواريخ تدريجيا: الإنشاء، النشر، الأجل الأقصى لإيداع العروض، فتح الأظرفة، المنح.', conseil: 'يُستعمل الأجل الأقصى في التنبيهات: يصبح الدفتر أحمر عند تجاوزه.' },
        { texte: 'اضغطوا على « حفظ ». تظهر البطاقة في القائمة وتغذّي لوحة القيادة.' }
      ] },
      { id: 'avancer', titre: 'تقديم دفتر الشروط في مراحله', resume: 'الحالات والمرحلة الموالية والسجل', roles: SAISIE, etapes: [
        { texte: 'افتحوا الدفتر من القائمة (بالضغط على سطره).', img: 'fiche' },
        { texte: 'اضغطوا على « المرحلة الموالية »: مسودة ← قيد التحرير ← قيد المصادقة ← منشور ← العروض المستلمة ← قيد التحليل ← ممنوح. يُملأ تاريخ النشر تلقائيا.' },
        { texte: 'للحالات « أسئلة / ملحق » و« غير مجدٍ » و« ملغى »، غيّروا الحالة في البطاقة ثم اضغطوا على « حفظ ».' },
        { texte: 'عند المنح، أدخلوا المتحصل على الصفقة والمبلغ الممنوح وعدد العروض المستلمة: فهي تغذّي الإحصائيات.', conseil: 'يحتفظ سجل الحالات، أسفل البطاقة، بتاريخ كل تغيير.' }
      ] },
      { id: 'retrouver', titre: 'البحث والتصفية والتصدير', resume: 'بحث ومرشحات وتصدير إلى Excel', roles: TOUS, etapes: [
        { texte: 'افتحوا « دفاتر الشروط » واكتبوا في خانة البحث: المرجع أو العنوان أو الزبون أو المسؤول أو المتحصل على الصفقة.', img: 'liste' },
        { texte: 'دقّقوا بالقوائم « الحالة » و« النوع » و« المسؤول ».', img: 'filtres' },
        { texte: 'تُبرَز الآجال القريبة: برتقالي قبل 10 أيام، وأحمر قبل 3 أيام أو عند التجاوز.' },
        { texte: 'اضغطوا على « تصدير (CSV) »: يُفتح الملف في Excel ويحتوي على القائمة المعروضة بما فيها أعمدتكم المخصصة.' }
      ] },
      { id: 'tableau', titre: 'قراءة لوحة القيادة', resume: 'الأرقام الأساسية والتقدّم', roles: TOUS, etapes: [
        { texte: 'تعطي البطاقات العليا الأرقام الأساسية: عدد الدفاتر، المتأخرة، فتح أظرفة الأسبوع، المبلغ التقديري والممنوح، متوسط أجل النشر، نسبة غير المجدية.', img: 'tableau' },
        { texte: 'تسرد خانة « للمعالجة » الدفاتر المتأخرة أو التي سيُفتح عليها خلال 7 أيام: اضغطوا على سطر لفتحه.' },
        { texte: 'تعرض الرسوم مستوى التقدم والتوزيع حسب نوع الصفقة والإنشاءات الشهرية وجدول المسؤولين.' },
        { texte: 'تسمح قائمة « كل المسؤولين » بعرض دفاتر شخص واحد فقط.', conseil: 'الإعدادات ← « اسمي » يحدّد المسؤول المعروض افتراضيا.' }
      ] },
      { id: 'colonnes', titre: 'إضافة أعمدتكم واستيراد متابعتكم', resume: 'أعمدة مخصصة واستيراد CSV', roles: ADMIN, etapes: [
        { texte: 'الإعدادات ← « أعمدة مخصصة »: أدخلوا الاسم، واختاروا النوع (نص أو عدد أو تاريخ أو قائمة) ثم « إضافة ».', img: 'colonnes' },
        { texte: 'تظهر الأعمدة الجديدة في الإدخال والقائمة والتصدير.' },
        { texte: 'لاسترجاع متابعة موجودة: احفظوا ملف Excel بصيغة CSV (السطر الأول = أسماء الأعمدة)، ثم الإعدادات ← « اختيار ملف CSV ».', img: 'import' },
        { texte: 'توضع الأعمدة المعروفة (المرجع، الموضوع، الزبون، الحالة، التواريخ…) في مكانها، وتصبح الأخرى أعمدة مخصصة. تُقبل التواريخ بصيغة يوم/شهر/سنة.', conseil: 'صدّروا نسخة احتياطية قبل الاستيراد: فالاستيراد يُضاف إلى القائمة الموجودة.' }
      ] },
      { id: 'comptes', titre: 'الحسابات والأدوار', resume: 'إنشاء مستخدمين (الخادم)', roles: ADMIN, serveur: true, etapes: [
        { texte: 'الإعدادات ← « الحسابات والأدوار »: تظهر قائمة الحسابات.', img: 'comptes' },
        { texte: 'لإنشاء حساب: عنوان البريد الإلكتروني والاسم والدور وكلمة مرور مؤقتة (8 أحرف على الأقل) ثم « إنشاء الحساب ». سلّموا كلمة المرور للشخص.' },
        { texte: 'الأدوار: المسؤول = كل شيء بما فيه الإعدادات والحسابات؛ المحرّر = يُدخل الدفاتر ويعدّلها؛ القارئ = يطّلع فقط.' },
        { texte: 'غيّروا الدور من القائمة، أو أعيدوا تعيين كلمة مرور، أو احذفوا حسابا. يجب أن يبقى مسؤول واحد على الأقل.', conseil: 'يغيّر كل مستخدم كلمة مروره بنفسه بزرّ « كلمة المرور » أعلى الشاشة.' }
      ] },
      { id: 'sauvegarde', titre: 'النسخ الاحتياطي والخادم', resume: 'تصدير واستيراد ومزامنة', roles: ADMIN, etapes: [
        { texte: 'الإعدادات ← « نسخ احتياطي » ← « تصدير (JSON) »: احتفظوا بهذه النسخة في مكان آمن، بانتظام.', img: 'sauvegarde' },
        { texte: 'للاسترجاع: « استيراد » ثم اختاروا ملف JSON.' },
        { texte: 'دون خادم تبقى البيانات في هذا المتصفح: مسح بيانات المتصفح يحذفها. ومع Apps Script أو PHP تكون في جدول Google Sheets أو في قاعدة MySQL.' },
        { texte: 'يشير تذييل الصفحة إلى الإصدار: ✓ كل شيء محدّث، ⚠ تحديث ينتظر النشر.' }
      ] }
    ],
    faq: [
      { q: 'أين توجد بياناتي؟', a: 'دون خادم: في هذا المتصفح فقط. مع Apps Script: في جدول Google Sheets الخاص بكم. مع PHP: في قاعدة MySQL لدى المستضيف.' },
      { q: 'هل أستطيع العمل دون اتصال بالإنترنت؟', a: 'نعم في الوضع المحلي. ومع الخادم يلزم اتصال للحفظ.' },
      { q: 'كيف أثبّت التطبيق على هاتفي؟', a: 'استعملوا زرّ « تثبيت » أعلى الشاشة. على iPhone: مشاركة ← إلى الشاشة الرئيسية.' },
      { q: 'من يرى دفاتري؟', a: 'كل حسابات الخادم نفسه. مرشح « المسؤول » مجرّد راحة في القراءة وليس تقييدا للوصول.' },
      { q: 'دفتر أحمر اللون، ماذا أفعل؟', a: 'تجاوز أجله الأقصى (أو بقي أقل من 3 أيام). افتحوا البطاقة: انتقلوا إلى المرحلة الموالية أو صحّحوا التاريخ.' }
    ],
    contact: 'الدعم: Rayane M. — 0670779792 — rayanem@gmail.com'
  };

  return { fr: fr, ar: ar };
});
