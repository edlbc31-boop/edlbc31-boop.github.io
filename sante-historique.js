// Historique d'un encart santé : courbe sur toute la période + valeurs datées.
// Partagé par l'accueil (corps) et la page Santé. Aucune donnée inventée :
// sans mesure, état vide propre. Fermeture : bouton, fond, Échap, retour navigateur.
(function () {
  'use strict';
  var ouvert = null;

  function esc(t) {
    return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  }
  function dateLisible(iso) {
    if (!iso) return '';
    var p = String(iso).slice(0, 10).split('-');
    if (p.length !== 3) return String(iso);
    var d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]));
    return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  }

  var CSS = '' +
    '.hist-fond{position:fixed;inset:0;z-index:40;background:rgba(0,0,0,.62);' +
      'backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);display:flex;align-items:flex-end;justify-content:center}' +
    '.hist-feuille{background:#141619;color:#f2f4f1;width:100%;max-width:560px;max-height:92dvh;' +
      'border:1px solid rgba(255,255,255,.07);border-bottom:none;border-radius:24px 24px 0 0;' +
      'display:flex;flex-direction:column;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}' +
    '.hist-poignee{width:40px;height:4px;border-radius:2px;background:rgba(255,255,255,.22);margin:10px auto 2px;flex:none}' +
    '.hist-tete{display:flex;align-items:flex-start;gap:12px;padding:12px 20px 4px}' +
    '.hist-tete .txt{flex:1;min-width:0}' +
    '.hist-nom{font-size:11px;text-transform:uppercase;letter-spacing:2px;color:#929b95;font-weight:600}' +
    '.hist-val{font-size:40px;font-weight:300;line-height:1.1;font-variant-numeric:tabular-nums;white-space:nowrap}' +
    '.hist-val small{font-size:16px;color:#929b95}' +
    '.hist-periode{color:#929b95;font-size:13px;margin-top:2px}' +
    '.hist-fermer{flex:none;width:44px;height:44px;border-radius:50%;border:1px solid rgba(255,255,255,.07);' +
      'background:#1a1d20;color:#f2f4f1;font-size:20px;line-height:1;cursor:pointer}' +
    '.hist-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;padding:14px 20px 2px}' +
    '.hist-stats div{background:#1a1d20;border-radius:14px;padding:10px 12px}' +
    '.hist-stats b{display:block;font-size:19px;font-weight:300;font-variant-numeric:tabular-nums;white-space:nowrap}' +
    '.hist-stats span{font-size:10px;text-transform:uppercase;letter-spacing:1px;color:#929b95}' +
    '.hist-courbe{padding:10px 20px 0}' +
    '.hist-courbe svg{display:block;width:100%;height:150px}' +
    '.hist-bornes{display:flex;justify-content:space-between;color:#929b95;font-size:11px;' +
      'font-variant-numeric:tabular-nums;padding:4px 20px 0}' +
    '.hist-liste{overflow-y:auto;-webkit-overflow-scrolling:touch;margin-top:12px;' +
      'border-top:1px solid rgba(255,255,255,.07);padding:4px 20px calc(16px + env(safe-area-inset-bottom))}' +
    '.hist-ligne{display:flex;justify-content:space-between;align-items:baseline;gap:16px;' +
      'padding:11px 0;border-bottom:1px solid rgba(255,255,255,.05)}' +
    '.hist-ligne:last-child{border-bottom:none}' +
    '.hist-ligne time{color:#929b95;font-size:14px}' +
    '.hist-ligne b{font-size:17px;font-weight:400;font-variant-numeric:tabular-nums;white-space:nowrap}' +
    '.hist-ligne b small{color:#929b95;font-size:12px}' +
    '.hist-vide{color:#929b95;font-size:15px;padding:18px 20px calc(28px + env(safe-area-inset-bottom));text-align:center}' +
    '@media (min-width:900px){.hist-fond{align-items:center}.hist-feuille{border-radius:24px;border-bottom:1px solid rgba(255,255,255,.07);max-height:86dvh}}';

  function courbe(entrees, couleur) {
    if (entrees.length < 2) return '';
    var vals = entrees.map(function (e) { return e.valeur; });
    var min = Math.min.apply(null, vals), max = Math.max.apply(null, vals);
    var ecart = (max - min) || 1;
    var t0 = entrees[0].temps, t1 = entrees[entrees.length - 1].temps;
    var pts = entrees.map(function (e, i) {
      var x = t1 > t0 ? (e.temps - t0) / (t1 - t0) * 320 : i / (entrees.length - 1) * 320;
      var y = 138 - (e.valeur - min) / ecart * 124;
      return x.toFixed(1) + ',' + y.toFixed(1);
    }).join(' ');
    var dernier = pts.split(' ').pop().split(',');
    return '<div class="hist-courbe"><svg viewBox="0 0 320 150" preserveAspectRatio="none" role="img">' +
      '<polygon points="0,150 ' + pts + ' 320,150" fill="' + couleur + '" opacity="0.10"/>' +
      '<polyline points="' + pts + '" fill="none" stroke="' + couleur + '" stroke-width="2.5" ' +
        'stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>' +
      '<circle cx="' + dernier[0] + '" cy="' + dernier[1] + '" r="4" fill="' + couleur + '"/>' +
      '</svg></div>';
  }

  function fermer(depuisRetour) {
    if (!ouvert) return;
    var o = ouvert; ouvert = null;
    o.fond.remove();
    document.removeEventListener('keydown', o.touche);
    document.body.style.overflow = o.overflow;
    if (!depuisRetour && o.pousse) { o.ignoreRetour = true; history.back(); }
    if (o.retourFocus && o.retourFocus.focus) o.retourFocus.focus({ preventScroll: true });
  }

  // options : { titre, unite, couleur, entrees:[{date, valeur}], fmt(v)->texte,
  //             vide: texte si aucune mesure }
  function ouvrir(options) {
    fermer(true);
    if (!document.getElementById('hist-style')) {
      var st = document.createElement('style');
      st.id = 'hist-style'; st.textContent = CSS;
      document.head.appendChild(st);
    }
    var fmt = options.fmt || function (v) { return String(v); };
    var entrees = (options.entrees || []).filter(function (e) { return e && e.valeur != null && isFinite(e.valeur); })
      .map(function (e) {
        return { date: e.date, valeur: e.valeur,
                 temps: e.t ? e.t * 1000 : (Date.parse(e.date) || 0) };
      })
      .sort(function (a, b) { return a.temps - b.temps; });

    var fond = document.createElement('div');
    fond.className = 'hist-fond';
    fond.setAttribute('role', 'dialog');
    fond.setAttribute('aria-modal', 'true');
    fond.setAttribute('aria-label', 'Historique ' + options.titre);

    var html = '<div class="hist-feuille"><div class="hist-poignee"></div>';
    if (!entrees.length) {
      html += '<div class="hist-tete"><div class="txt">' +
        '<div class="hist-nom">' + esc(options.titre) + '</div>' +
        '<div class="hist-val">—</div></div>' +
        '<button class="hist-fermer" aria-label="Fermer">×</button></div>' +
        '<p class="hist-vide">' + esc(options.vide || 'Aucune mesure pour le moment.') + '</p>';
    } else {
      var derniere = entrees[entrees.length - 1];
      var vals = entrees.map(function (e) { return e.valeur; });
      var min = Math.min.apply(null, vals), max = Math.max.apply(null, vals);
      var moy = vals.reduce(function (a, b) { return a + b; }, 0) / vals.length;
      html += '<div class="hist-tete"><div class="txt">' +
        '<div class="hist-nom">' + esc(options.titre) + '</div>' +
        '<div class="hist-val">' + esc(fmt(derniere.valeur)) +
          (options.unite ? ' <small>' + esc(options.unite) + '</small>' : '') + '</div>' +
        '<div class="hist-periode">' + entrees.length + ' mesure' + (entrees.length > 1 ? 's' : '') +
          ' · ' + dateLisible(entrees[0].date) + ' → ' + dateLisible(derniere.date) + '</div></div>' +
        '<button class="hist-fermer" aria-label="Fermer">×</button></div>';
      html += '<div class="hist-stats">' +
        '<div><b>' + esc(fmt(min)) + '</b><span>min</span></div>' +
        '<div><b>' + esc(fmt(moy)) + '</b><span>moyenne</span></div>' +
        '<div><b>' + esc(fmt(max)) + '</b><span>max</span></div></div>';
      html += courbe(entrees, options.couleur || '#4fd8ff');
      if (entrees.length > 1) {
        html += '<div class="hist-bornes"><span>' + dateLisible(entrees[0].date) + '</span>' +
          '<span>' + dateLisible(derniere.date) + '</span></div>';
      }
      html += '<div class="hist-liste">' + entrees.slice().reverse().map(function (e) {
        return '<div class="hist-ligne"><time>' + dateLisible(e.date) + '</time>' +
          '<b>' + esc(fmt(e.valeur)) + (options.unite ? ' <small>' + esc(options.unite) + '</small>' : '') + '</b></div>';
      }).join('') + '</div>';
    }
    html += '</div>';
    fond.innerHTML = html;
    document.body.appendChild(fond);

    var etat = { fond: fond, overflow: document.body.style.overflow,
                 retourFocus: document.activeElement, pousse: false, ignoreRetour: false,
                 touche: function (e) { if (e.key === 'Escape') fermer(false); } };
    ouvert = etat;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', etat.touche);
    fond.addEventListener('click', function (e) { if (e.target === fond) fermer(false); });
    fond.querySelector('.hist-fermer').addEventListener('click', function () { fermer(false); });
    try {
      history.pushState({ historiqueSante: options.titre }, '', location.href);
      etat.pousse = true;
    } catch (e) {}
    fond.querySelector('.hist-fermer').focus({ preventScroll: true });
  }

  window.addEventListener('popstate', function () {
    if (ouvert && !ouvert.ignoreRetour) fermer(true);
  });

  function uneDecimale(v) { return String(Math.round(v * 10) / 10).replace('.', ','); }
  function entier(v) { return String(Math.round(v)); }
  function dureeSommeil(v) {
    v = Math.round(v);
    return Math.floor(v / 60) + ' h' + (v % 60 ? ' ' + String(v % 60).padStart(2, '0') : '');
  }

  // Définitions des indicateurs : source (huawei/zepp), libellé, unité, couleur, format.
  var DEFS = {
    sommeilMin:   { source: 'huawei', titre: 'Sommeil', unite: '', couleur: '#b18cff', fmt: dureeSommeil },
    sommeilScore: { source: 'huawei', titre: 'Score sommeil', unite: '', couleur: '#b18cff', fmt: entier },
    fcRepos:      { source: 'huawei', titre: 'FC repos', unite: 'bpm', couleur: '#ff5e7a', fmt: entier },
    vfc:          { source: 'huawei', titre: 'VFC', unite: 'ms', couleur: '#3ddc84', fmt: entier },
    spo2:         { source: 'huawei', titre: 'SpO2', unite: '%', couleur: '#4fd8ff', fmt: entier },
    stress:       { source: 'huawei', titre: 'Stress', unite: '', couleur: '#ff8a3c', fmt: entier },
    pas:          { source: 'huawei', titre: 'Pas', unite: '', couleur: '#3ddc84', fmt: entier },
    fcMax:        { source: 'huawei', titre: 'FC max', unite: 'bpm', couleur: '#ff5e7a', fmt: entier },
    poids:        { source: 'zepp', titre: 'Poids', unite: 'kg', couleur: '#4fd8ff', fmt: uneDecimale },
    imc:          { source: 'zepp', titre: 'IMC', unite: '', couleur: '#929b95', fmt: uneDecimale },
    graissePct:   { source: 'zepp', titre: 'Graisse', unite: '%', couleur: '#ff8a3c', fmt: uneDecimale },
    visceral:     { source: 'zepp', titre: 'Graisse viscérale', unite: '', couleur: '#ff8a3c', fmt: entier },
    muscleKg:     { source: 'zepp', titre: 'Muscle', unite: 'kg', couleur: '#3ddc84', fmt: uneDecimale },
    musclePct:    { source: 'zepp', titre: 'Muscle', unite: '%', couleur: '#3ddc84', fmt: uneDecimale },
    eauPct:       { source: 'zepp', titre: 'Eau', unite: '%', couleur: '#4fd8ff', fmt: uneDecimale },
    osKg:         { source: 'zepp', titre: 'Os', unite: 'kg', couleur: '#929b95', fmt: uneDecimale },
    metabolisme:  { source: 'zepp', titre: 'Métabolisme', unite: 'kcal', couleur: '#ffd23f', fmt: entier }
  };

  function ouvrirChamp(donnees, champ) {
    var def = DEFS[champ];
    if (!def) return;
    var tab = (donnees && donnees[def.source]) || [];
    ouvrir({
      titre: def.titre, unite: def.unite, couleur: def.couleur, fmt: def.fmt,
      entrees: tab.map(function (e) { return { date: e.date, t: e.t, valeur: e[champ] }; }),
      vide: def.source === 'huawei'
        ? 'En attente de connexion de la montre.'
        : 'Aucune mesure pour le moment.'
    });
  }

  // Branche le toucher sur tout élément [data-hist="champ"] présent dans racine.
  function brancher(racine, donnees) {
    racine.querySelectorAll('[data-hist]').forEach(function (el) {
      el.setAttribute('role', 'button');
      el.setAttribute('tabindex', '0');
      el.setAttribute('aria-label', 'Historique ' + (DEFS[el.dataset.hist] ? DEFS[el.dataset.hist].titre : ''));
      el.style.cursor = 'pointer';
      el.addEventListener('click', function (e) {
        e.stopPropagation();
        ouvrirChamp(donnees, el.dataset.hist);
      });
      el.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); ouvrirChamp(donnees, el.dataset.hist); }
      });
    });
  }

  // Ouverture directe via ?historique=poids (lien profond, aperçu).
  function ouvrirDepuisUrl(donnees) {
    try {
      var champ = new URLSearchParams(location.search).get('historique');
      if (champ && DEFS[champ]) ouvrirChamp(donnees, champ);
    } catch (e) {}
  }

  window.SanteHistorique = { ouvrir: ouvrir, ouvrirChamp: ouvrirChamp, brancher: brancher,
    ouvrirDepuisUrl: ouvrirDepuisUrl, fermer: function () { fermer(false); } };
})();
