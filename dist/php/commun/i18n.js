/* i18n — traduction par le texte français (comme Sijil) : t('Texte') rend la traduction si elle existe, sinon le texte.
 * Les dictionnaires s'ajoutent avec I18n.ajouter('ar', { 'Texte': 'ترجمة' }). */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.I18n = factory(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var dicos = {}, courante = 'fr', vus = {};

  function ajouter(code, dico) { dicos[code] = Object.assign(dicos[code] || {}, dico); }
  function langue(code) { if (code) courante = code; return courante; }
  /** t('Bonjour {nom}', { nom: 'Sara' }) */
  function t(texte, vars) {
    vus[texte] = 1;
    var d = dicos[courante], s = d && Object.prototype.hasOwnProperty.call(d, texte) ? d[texte] : texte;
    if (vars) s = s.replace(/\{(\w+)\}/g, function (m, k) { return vars[k] === undefined ? m : vars[k]; });
    return s;
  }
  function manquants(code, textes) { var d = dicos[code] || {}; return textes.filter(function (x) { return !Object.prototype.hasOwnProperty.call(d, x); }); }

  /** Textes demandés depuis le chargement (sert au contrôle de couverture des traductions). */
  function textesVus() { return Object.keys(vus); }

  return { ajouter: ajouter, langue: langue, t: t, manquants: manquants, textesVus: textesVus };
});
