/* Contenu de l'aide de Prépa Offre (français et arabe). Source unique : page d'aide intégrée ET manuel PDF du kit commercial.
 * Les images (img) sont des captures nommées <img>.jpg, produites par outils/captures.js dans prepa-offre/aide/<langue>/. */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.AIDE_AO = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var TOUS = ['admin', 'editeur', 'lecteur'], SAISIE = ['admin', 'editeur'], ADMIN = ['admin'];

  var fr = {
    titre: 'Aide — Prépa Offre',
    intro: 'Prépa Offre vous aide à préparer chaque dossier de soumission sans faute (pièces, dates de validité, prix, montant en lettres) et à suivre la situation de toutes vos offres. Choisissez votre profil ci-dessous : seuls les guides qui vous concernent s\'affichent.',
    guides: [
      { id: 'demarrer', titre: 'Premiers pas', resume: 'Connexion, langue, thème, démonstration', roles: TOUS, etapes: [
        { texte: 'Ouvrez l\'application. Si un serveur est utilisé, connectez-vous avec votre adresse e-mail et le mot de passe donné par votre administrateur.', img: 'connexion', conseil: 'Après 5 mots de passe erronés, le compte est bloqué 10 minutes.' },
        { texte: 'Choisissez la langue (Français ou العربية) et le thème clair ou sombre avec les deux boutons en bas à droite de l\'écran. Votre choix est mémorisé.', img: 'tableau' },
        { texte: 'Pour essayer sans risque : Réglages → « Charger la démonstration ». Des soumissions fictives apparaissent ; « Tout effacer » les retire.', conseil: 'Ne chargez pas la démonstration sur vos vraies données : elle remplace la liste.' },
        { texte: 'Le bouton « ? » en haut de l\'écran ouvre cette aide, directement au guide de la page où vous êtes.' }
      ] },
      { id: 'creer', titre: 'Créer une soumission', resume: 'Une fiche par appel d\'offres', roles: SAISIE, etapes: [
        { texte: 'Cliquez sur « + Nouvelle soumission ».', img: 'liste' },
        { texte: 'Saisissez la référence de l\'appel d\'offres, l\'objet, le maître d\'ouvrage, le type de marché (travaux, fournitures, services, études), la date et l\'heure limites de dépôt et le mode de dépôt.', img: 'infos', conseil: 'La date limite est essentielle : la validité de vos pièces est jugée à cette date.' },
        { texte: 'Cochez « Caution de soumission exigée » et « Visite des lieux obligatoire » si le cahier des charges les demande : le contrôle les vérifiera.' },
        { texte: 'Cliquez sur « Enregistrer ». Les onglets Dossier, Prix et Suivi s\'ouvrent à vous.' }
      ] },
      { id: 'dossier', titre: 'Préparer le dossier : contrôle « sans faute »', resume: 'Pièces, validité, points bloquants', roles: SAISIE, etapes: [
        { texte: 'Ouvrez la soumission puis l\'onglet « Dossier ». Les pièces sont classées en familles : candidature, capacité, offre technique, offre financière, forme et dépôt. La liste s\'adapte au type de marché.', img: 'dossier' },
        { texte: 'Quand une pièce est prête dans votre dossier, cliquez sur « ✓ Prêt ». Si elle ne concerne pas cet appel d\'offres, cliquez sur « Sans objet ».' },
        { texte: 'Pour les pièces datées (RC, CNAS, extrait de rôles, casier…), saisissez la date de fin de validité ou d\'émission. Prépa Offre vérifie qu\'elles seront encore valables à la date limite de dépôt.', img: 'validite', conseil: 'Le bouton « Lire un PDF… » relève les dates d\'un document scanné : vérifiez toujours avant de valider.' },
        { texte: 'Le cercle de score montre la préparation du dossier. Les pièces marquées « Bloquant » éliminent l\'offre si elles manquent : levez-les d\'abord.' },
        { texte: '« Imprimer le rapport de contrôle » produit la liste à garder avec le dossier.' }
      ] },
      { id: 'prix', titre: 'Bordereau de prix et montant en lettres', resume: 'Totaux HT / TVA / TTC, contrôle du montant en lettres', roles: SAISIE, etapes: [
        { texte: 'Onglet « Prix » : saisissez chaque ligne (désignation, unité, quantité, prix unitaire HT). Le total de la ligne et les totaux se calculent seuls.', img: 'prix' },
        { texte: 'Choisissez le taux de TVA (19 %, 9 % ou 0 %). Les totaux HT, TVA et TTC se mettent à jour.' },
        { texte: 'Cliquez sur « Générer depuis le total TTC » pour obtenir le montant en lettres, ou saisissez-le : un ✓ confirme qu\'il correspond au total TTC.', img: 'lettres', conseil: 'Un écart entre le montant en lettres et le montant en chiffres est une cause d\'élimination : recopiez le même texte dans votre lettre de soumission.' },
        { texte: 'Toute ligne incomplète (sans quantité ou sans prix) est signalée dans le contrôle du dossier.' }
      ] },
      { id: 'deposer', titre: 'Passer à « Prêt à déposer » puis déposer', resume: 'Le dossier est bloqué tant qu\'il a des points bloquants', roles: SAISIE, etapes: [
        { texte: 'En haut de la fiche, « Étape suivante » fait avancer le statut : Repéré → En préparation → En contrôle → Prêt à déposer → Déposé → En évaluation.' },
        { texte: 'Pour passer à « Prêt à déposer » ou « Déposé », le dossier ne doit plus avoir de point bloquant. Sinon une fenêtre les liste.', img: 'bloque' },
        { texte: 'Corrigez chaque point (pièce prête, date de validité, montant en lettres…) puis recommencez.', conseil: 'Si un point ne concerne pas cet appel d\'offres, marquez la pièce « Sans objet ».' },
        { texte: 'À « Déposé », la date de dépôt se remplit automatiquement. La soumission quitte la liste des échéances.' }
      ] },
      { id: 'suivi', titre: 'Suivre le résultat, le motif et le recours', resume: 'Gagné, perdu, rejeté : apprendre de chaque offre', roles: SAISIE, etapes: [
        { texte: 'Onglet « Suivi » : choisissez le statut final (Gagné, Perdu, Rejeté, Sans suite).', img: 'suivi' },
        { texte: 'Renseignez le rang obtenu, le nombre de soumissionnaires et le montant du moins-disant. Pour une offre perdue ou rejetée, choisissez le motif.' },
        { texte: 'Saisissez la date de publication de l\'attribution provisoire : la fin du délai de recours (10 jours, indicative) s\'affiche et le tableau de bord vous alerte.', img: 'recours', conseil: 'Vérifiez toujours le délai exact dans l\'avis d\'attribution et la réglementation en vigueur.' },
        { texte: 'Notez dans « Enseignements » ce qu\'il faudra faire différemment : c\'est ce qui fait progresser votre taux de réussite.' }
      ] },
      { id: 'tableau', titre: 'Lire le tableau de bord', resume: 'Échéances, taux de réussite, motifs', roles: TOUS, etapes: [
        { texte: 'Les tuiles donnent les soumissions en cours, les échéances de la semaine et dépassées, le taux de réussite, les montants gagné et en jeu et le délai moyen de préparation.', img: 'tableau' },
        { texte: 'Le bloc « Échéances de la semaine » montre, pour chaque offre à déposer, le pourcentage de préparation et le nombre de points bloquants : cliquez pour l\'ouvrir.' },
        { texte: '« Délais de recours en cours » liste les offres perdues ou rejetées dont le délai de recours court encore.' },
        { texte: 'Les graphiques montrent la situation des soumissions, les motifs de perte ou de rejet, les maîtres d\'ouvrage les plus fréquents et les échéances par mois.' }
      ] },
      { id: 'pieces', titre: 'Ma société et pièces supplémentaires', resume: 'Adapter le contrôle à votre activité', roles: ADMIN, etapes: [
        { texte: 'Réglages → « Ma société » : raison sociale, NIF, registre du commerce. Elle sert à vérifier que les documents lus sont à votre nom.', img: 'pieces' },
        { texte: '« Pièces supplémentaires à contrôler » : saisissez le libellé, la famille, la validité éventuelle et cochez « Bloquant » si son absence élimine l\'offre, puis « Ajouter ».' },
        { texte: 'Ces pièces s\'ajoutent à la liste de base pour toutes les soumissions du type concerné.', conseil: 'La liste de base et les durées de validité sont un point de départ : adaptez-les à chaque cahier des charges.' }
      ] },
      { id: 'comptes', titre: 'Comptes et rôles', resume: 'Créer des utilisateurs (serveur)', roles: ADMIN, serveur: true, etapes: [
        { texte: 'Réglages → « Comptes et rôles » : la liste des comptes s\'affiche.', img: 'comptes' },
        { texte: 'Pour créer un compte : adresse e-mail, nom, rôle et mot de passe provisoire (8 caractères au moins), puis « Créer le compte ».' },
        { texte: 'Rôles : Administrateur = tout, y compris réglages et comptes ; Éditeur = prépare les dossiers et suit les offres ; Lecteur = consulte seulement (par exemple la direction).' },
        { texte: 'Changez le rôle dans la liste, réinitialisez un mot de passe ou supprimez un compte. Il doit toujours rester un administrateur.' }
      ] },
      { id: 'sauvegarde', titre: 'Sauvegarde et serveur', resume: 'Exporter, importer, synchroniser', roles: ADMIN, etapes: [
        { texte: 'Réglages → « Sauvegarde » → « Exporter (JSON) » : gardez cette copie en lieu sûr, régulièrement.', img: 'sauvegarde' },
        { texte: 'Pour restaurer : « Importer » puis choisissez le fichier JSON.' },
        { texte: 'Sans serveur, les données restent dans ce navigateur. Avec Apps Script ou PHP, elles sont dans votre classeur Google Sheets ou votre base MySQL.' }
      ] }
    ],
    faq: [
      { q: 'Où sont mes données ?', a: 'Sans serveur : dans ce navigateur seulement. Avec Apps Script : dans votre classeur Google Sheets. Avec PHP : dans la base MySQL de votre hébergeur.' },
      { q: 'La liste des pièces est-elle officielle ?', a: 'C\'est une base de départ inspirée des marchés publics algériens. Chaque cahier des charges prime : ajoutez ou marquez « Sans objet » selon l\'appel d\'offres.' },
      { q: 'Pourquoi je ne peux pas passer à « Prêt à déposer » ?', a: 'Le dossier a des points bloquants (pièce manquante ou périmée, montant en lettres différent, bordereau incomplet…). Une fenêtre les liste.' },
      { q: 'La lecture d\'un PDF est-elle fiable ?', a: 'Elle relève des dates et le nom de la société, mais vous devez toujours vérifier avant de valider.' },
      { q: 'Comment installer l\'application sur mon téléphone ?', a: 'Utilisez le bouton « Installer » en haut de l\'écran. Sur iPhone : Partager → Sur l\'écran d\'accueil.' }
    ],
    contact: 'Support : Rayane M. — 0670779792 — rayanem@gmail.com'
  };

  var ar = {
    titre: 'المساعدة — Prépa Offre',
    intro: 'يساعدكم Prépa Offre على إعداد كل ملف تعهد دون أخطاء (الوثائق، تواريخ الصلاحية، الأسعار، المبلغ بالحروف) ومتابعة وضعية كل عروضكم. اختاروا صفتكم أدناه: لا تظهر إلا الأدلة التي تخصّكم.',
    guides: [
      { id: 'demarrer', titre: 'الخطوات الأولى', resume: 'الدخول واللغة والمظهر والتجربة', roles: TOUS, etapes: [
        { texte: 'افتحوا التطبيق. إذا كان هناك خادم، سجّلوا الدخول بعنوان بريدكم الإلكتروني وكلمة المرور التي سلّمها لكم المسؤول.', img: 'connexion', conseil: 'بعد 5 محاولات خاطئة يُجمَّد الحساب لمدة 10 دقائق.' },
        { texte: 'اختاروا اللغة (Français أو العربية) والمظهر الفاتح أو الداكن بالزرّين أسفل الشاشة. يُحفظ اختياركم.', img: 'tableau' },
        { texte: 'للتجربة دون أي خطر: الإعدادات ← « تحميل البيانات التجريبية ». تظهر عروض وهمية، ويزيلها « مسح الكل ».', conseil: 'لا تحمّلوا البيانات التجريبية فوق بياناتكم الحقيقية: فهي تحلّ محلّ القائمة.' },
        { texte: 'يفتح الزرّ « ? » أعلى الشاشة هذه المساعدة مباشرة عند دليل الصفحة التي أنتم فيها.' }
      ] },
      { id: 'creer', titre: 'إنشاء عرض', resume: 'بطاقة لكل طلب عروض', roles: SAISIE, etapes: [
        { texte: 'اضغطوا على « + عرض جديد ».', img: 'liste' },
        { texte: 'أدخلوا مرجع طلب العروض والموضوع وصاحب المشروع ونوع الصفقة (أشغال، لوازم، خدمات، دراسات) والأجل والساعة القصوى للإيداع وطريقة الإيداع.', img: 'infos', conseil: 'الأجل الأقصى أساسي: يُحكم على صلاحية وثائقكم بهذا التاريخ.' },
        { texte: 'ضعوا علامة على « كفالة التعهد مطلوبة » و« زيارة الموقع إلزامية » إن طلبها دفتر الشروط: ستراقبها الأداة.' },
        { texte: 'اضغطوا على « حفظ ». تُفتح لكم تبويبات الملف والأسعار والمتابعة.' }
      ] },
      { id: 'dossier', titre: 'إعداد الملف: مراقبة « دون أخطاء »', resume: 'الوثائق والصلاحية والنقاط المانعة', roles: SAISIE, etapes: [
        { texte: 'افتحوا العرض ثم تبويب « الملف ». تُصنَّف الوثائق في أصناف: الترشح، القدرات، العرض التقني، العرض المالي، الشكل والإيداع. وتتكيّف القائمة مع نوع الصفقة.', img: 'dossier' },
        { texte: 'عندما تكون الوثيقة جاهزة في ملفكم، اضغطوا على « ✓ جاهز ». وإن كانت لا تخص طلب العروض هذا، اضغطوا على « لا ينطبق ».' },
        { texte: 'بالنسبة للوثائق المؤرخة (السجل التجاري، CNAS، مستخرج الجدول، السوابق…) أدخلوا تاريخ نهاية الصلاحية أو تاريخ الإصدار. يتحقق Prépa Offre أنها ستبقى صالحة عند الأجل الأقصى للإيداع.', img: 'validite', conseil: 'يستخرج زرّ « قراءة ملف PDF… » التواريخ من وثيقة ممسوحة: تحقّقوا دائما قبل التأكيد.' },
        { texte: 'تبيّن دائرة المستوى مدى جاهزية الملف. الوثائق المعلَّمة « مانع » تُقصي العرض إن غابت: ارفعوها أولا.' },
        { texte: 'يُنتج « طباعة تقرير المراقبة » القائمة التي تُحفظ مع الملف.' }
      ] },
      { id: 'prix', titre: 'جدول الأسعار والمبلغ بالحروف', resume: 'المجاميع دون رسم / الرسم / بكل الرسوم، ومراقبة المبلغ بالحروف', roles: SAISIE, etapes: [
        { texte: 'تبويب « الأسعار »: أدخلوا كل سطر (التعيين، الوحدة، الكمية، السعر الوحدوي دون رسم). يُحسب مجموع السطر والمجاميع تلقائيا.', img: 'prix' },
        { texte: 'اختاروا نسبة الرسم على القيمة المضافة (19 % أو 9 % أو 0 %). تتحدّث المجاميع.' },
        { texte: 'اضغطوا على « إنشاء من المجموع بكل الرسوم » للحصول على المبلغ بالحروف، أو أدخلوه بأنفسكم: تؤكد العلامة ✓ أنه مطابق للمجموع بكل الرسوم.', img: 'lettres', conseil: 'الاختلاف بين المبلغ بالحروف والمبلغ بالأرقام سبب للإقصاء: انسخوا النص نفسه في رسالة التعهد.' },
        { texte: 'يُبلَّغ في مراقبة الملف عن كل سطر ناقص (دون كمية أو دون سعر).' }
      ] },
      { id: 'deposer', titre: 'الانتقال إلى « جاهز للإيداع » ثم الإيداع', resume: 'يُحجب الملف ما دامت فيه نقاط مانعة', roles: SAISIE, etapes: [
        { texte: 'أعلى البطاقة، يقدّم « المرحلة الموالية » الحالة: تم رصده ← قيد التحضير ← قيد المراجعة ← جاهز للإيداع ← مودَع ← قيد التقييم.' },
        { texte: 'للانتقال إلى « جاهز للإيداع » أو « مودَع »، يجب ألا تبقى في الملف نقطة مانعة. وإلا تسردها نافذة.', img: 'bloque' },
        { texte: 'صحّحوا كل نقطة (وثيقة جاهزة، تاريخ صلاحية، مبلغ بالحروف…) ثم أعيدوا المحاولة.', conseil: 'إن كانت نقطة لا تخص طلب العروض هذا، علّموا الوثيقة « لا ينطبق ».' },
        { texte: 'عند « مودَع » يُملأ تاريخ الإيداع تلقائيا. ويغادر العرضُ قائمة الآجال.' }
      ] },
      { id: 'suivi', titre: 'متابعة النتيجة والسبب والطعن', resume: 'فائز، خاسر، مرفوض: التعلّم من كل عرض', roles: SAISIE, etapes: [
        { texte: 'تبويب « المتابعة »: اختاروا الحالة النهائية (فائز، خاسر، مرفوض، دون متابعة).', img: 'suivi' },
        { texte: 'أدخلوا الرتبة المحصَّلة وعدد المتعهدين ومبلغ الأقل عرضا. وبالنسبة لعرض خاسر أو مرفوض اختاروا السبب.' },
        { texte: 'أدخلوا تاريخ نشر المنح المؤقت: يظهر تاريخ نهاية أجل الطعن (10 أيام، إرشادي) وتنبّهكم لوحة القيادة.', img: 'recours', conseil: 'تحقّقوا دائما من الأجل الدقيق في إعلان المنح والتنظيم الساري المفعول.' },
        { texte: 'دوّنوا في « الدروس المستفادة » ما يجب فعله بشكل مختلف: هذا ما يرفع نسبة نجاحكم.' }
      ] },
      { id: 'tableau', titre: 'قراءة لوحة القيادة', resume: 'الآجال ونسبة النجاح والأسباب', roles: TOUS, etapes: [
        { texte: 'تعطي البطاقات العروض الجارية وآجال الأسبوع والمتجاوزة ونسبة النجاح والمبالغ المحصَّلة والمعروضة ومتوسط أجل التحضير.', img: 'tableau' },
        { texte: 'تُظهر خانة « آجال الأسبوع » لكل عرض للإيداع نسبة التحضير وعدد النقاط المانعة: اضغطوا لفتحه.' },
        { texte: 'تسرد « آجال الطعن الجارية » العروض الخاسرة أو المرفوضة التي لم ينته أجل الطعن فيها.' },
        { texte: 'تعرض الرسوم وضعية العروض وأسباب الخسارة أو الرفض وأكثر أصحاب المشاريع تكرارا والآجال حسب الشهر.' }
      ] },
      { id: 'pieces', titre: 'مؤسستي ووثائق إضافية', resume: 'تكييف المراقبة مع نشاطكم', roles: ADMIN, etapes: [
        { texte: 'الإعدادات ← « مؤسستي »: التسمية الاجتماعية، NIF، السجل التجاري. تُستعمل للتحقق من أن الوثائق المقروءة باسمكم.', img: 'pieces' },
        { texte: '« وثائق إضافية للمراقبة »: أدخلوا العنوان والصنف والصلاحية إن وُجدت وضعوا علامة « مانع » إن كان غيابها يُقصي العرض، ثم « إضافة ».' },
        { texte: 'تُضاف هذه الوثائق إلى القائمة الأساسية لكل العروض من النوع المعني.', conseil: 'القائمة الأساسية ومدد الصلاحية نقطة انطلاق: كيّفوها مع كل دفتر شروط.' }
      ] },
      { id: 'comptes', titre: 'الحسابات والأدوار', resume: 'إنشاء مستخدمين (الخادم)', roles: ADMIN, serveur: true, etapes: [
        { texte: 'الإعدادات ← « الحسابات والأدوار »: تظهر قائمة الحسابات.', img: 'comptes' },
        { texte: 'لإنشاء حساب: عنوان البريد الإلكتروني والاسم والدور وكلمة مرور مؤقتة (8 أحرف على الأقل) ثم « إنشاء الحساب ».' },
        { texte: 'الأدوار: المسؤول = كل شيء بما فيه الإعدادات والحسابات؛ المحرّر = يُعدّ الملفات ويتابع العروض؛ القارئ = يطّلع فقط (مثلا الإدارة).' },
        { texte: 'غيّروا الدور من القائمة، أو أعيدوا تعيين كلمة مرور، أو احذفوا حسابا. يجب أن يبقى مسؤول واحد على الأقل.' }
      ] },
      { id: 'sauvegarde', titre: 'النسخ الاحتياطي والخادم', resume: 'تصدير واستيراد ومزامنة', roles: ADMIN, etapes: [
        { texte: 'الإعدادات ← « نسخ احتياطي » ← « تصدير (JSON) »: احتفظوا بهذه النسخة في مكان آمن، بانتظام.', img: 'sauvegarde' },
        { texte: 'للاسترجاع: « استيراد » ثم اختاروا ملف JSON.' },
        { texte: 'دون خادم تبقى البيانات في هذا المتصفح. ومع Apps Script أو PHP تكون في جدول Google Sheets أو في قاعدة MySQL.' }
      ] }
    ],
    faq: [
      { q: 'أين توجد بياناتي؟', a: 'دون خادم: في هذا المتصفح فقط. مع Apps Script: في جدول Google Sheets الخاص بكم. مع PHP: في قاعدة MySQL لدى المستضيف.' },
      { q: 'هل قائمة الوثائق رسمية؟', a: 'هي نقطة انطلاق مستوحاة من الصفقات العمومية الجزائرية. ودفتر الشروط هو المرجع: أضيفوا أو علّموا « لا ينطبق » حسب طلب العروض.' },
      { q: 'لماذا لا أستطيع الانتقال إلى « جاهز للإيداع »؟', a: 'في الملف نقاط مانعة (وثيقة ناقصة أو منتهية، مبلغ بالحروف مختلف، جدول أسعار ناقص…). تسردها نافذة.' },
      { q: 'هل قراءة ملف PDF موثوقة؟', a: 'تستخرج التواريخ واسم الشركة، لكن عليكم دائما التحقق قبل التأكيد.' },
      { q: 'كيف أثبّت التطبيق على هاتفي؟', a: 'استعملوا زرّ « تثبيت » أعلى الشاشة. على iPhone: مشاركة ← إلى الشاشة الرئيسية.' }
    ],
    contact: 'الدعم: Rayane M. — 0670779792 — rayanem@gmail.com'
  };

  return { fr: fr, ar: ar };
});
