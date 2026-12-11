(function () {
  'use strict';
  var CLE = 'plongee.journal';
  var $ = function (id) { return document.getElementById(id); };
  var journal = charger();
  var filtre = 'tout';
  var courant = null;   // séance ouverte dans la fiche
  var nouvelle = false;

  // ---------- stockage ----------
  function charger() {
    try { var j = JSON.parse(localStorage.getItem(CLE) || '[]'); return Array.isArray(j) ? j : []; }
    catch (e) { return []; }
  }
  function sauver() {
    journal.sort(function (a, b) { return b.t - a.t; });
    try { localStorage.setItem(CLE, JSON.stringify(journal)); } catch (e) { alert('Impossible d\'enregistrer sur ce téléphone.'); }
  }
  function trouver(t) {
    for (var i = 0; i < journal.length; i++) if (journal[i].t === t) return i;
    return -1;
  }

  // ---------- format ----------
  function deux(n) { return (n < 10 ? '0' : '') + n; }
  function duree(s) {
    if (s === null || s === undefined || isNaN(s)) return '–';
    s = Math.round(s);
    var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), r = s % 60;
    return h ? h + ' h ' + deux(m) : m + ':' + deux(r);
  }
  function m(x) { return (x === null || x === undefined || x === '' || isNaN(x)) ? '–' : (Math.round(x * 10) / 10).toLocaleString('fr-FR'); }
  function echap(s) { return String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function sousEau(s) { // secondes
    if (s.type === 'bouteille') return s.durS || (s.dur || 0) * 60;
    if (s.plongees && s.plongees.length) return s.plongees.reduce(function (a, p) { return a + p.dur; }, 0);
    return 0;
  }

  // ---------- accueil ----------
  function rendreStats() {
    var ap = journal.filter(function (s) { return s.type === 'apnee'; });
    var bo = journal.filter(function (s) { return s.type === 'bouteille'; });
    var max = function (l, f) { return l.reduce(function (a, s) { var v = f(s); return v > a ? v : a; }, 0); };
    var nbImm = ap.reduce(function (a, s) { return a + (s.nb || 0); }, 0);
    var total = journal.reduce(function (a, s) { return a + sousEau(s); }, 0);
    var lieux = {}; journal.forEach(function (s) { if (s.lieu) lieux[s.lieu.trim().toLowerCase()] = 1; });
    $('stats').innerHTML = [
      ['<b>' + journal.length + ' séances</b><span>' + nbImm + ' immersions · ' + Object.keys(lieux).length + ' lieux</span>', ''],
      ['<b>' + duree(total) + '</b><span>sous l\'eau au total</span>', ''],
      ['<b>' + m(max(ap, function (s) { return s.prof || 0; })) + ' m</b><span>record apnée</span>', ''],
      ['<b>' + duree(max(ap, function (s) { return s.durMax || 0; })) + '</b><span>apnée la plus longue</span>', ''],
      ['<b>' + m(max(bo, function (s) { return s.prof || 0; })) + ' m</b><span>record bouteille · ' + bo.length + ' plongées</span>', ''],
      ['<b>' + duree(max(bo, function (s) { return s.durS || (s.dur || 0) * 60; })) + '</b><span>plus longue en bouteille</span>', '']
    ].map(function (x) { return '<div class="stat ' + x[1] + '">' + x[0] + '</div>'; }).join('');
  }

  function rendreListe() {
    var l = journal.filter(function (s) { return filtre === 'tout' || s.type === filtre; });
    if (!l.length) {
      $('liste').innerHTML = '<div class="vide">' + (journal.length ? 'Rien dans ce filtre.' :
        'Aucune plongée pour l\'instant.<br>Scanne le QR code de ta montre ou ajoute une plongée à la main.') + '</div>';
      return;
    }
    var html = '', moisPrec = '';
    l.forEach(function (s) {
      var d = new Date(s.t);
      var mois = d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
      if (mois !== moisPrec) { html += '<div class="mois">' + mois + '</div>'; moisPrec = mois; }
      var det = s.type === 'apnee'
        ? (s.nb || 0) + ' immersions · max ' + duree(s.durMax)
        : (s.dur || '–') + ' min' + (s.paliers && s.paliers.length ? ' · palier ' + m(s.paliers[s.paliers.length - 1].prof) + ' m' : '');
      if (s.temp !== null && s.temp !== undefined && s.temp !== '') det += ' · ' + m(s.temp) + '\u00a0°C';
      if (s.binome) det += ' · avec ' + echap(s.binome);
      html += '<button class="carte" data-t="' + s.t + '">' +
        '<div class="jour"><b>' + d.getDate() + '</b><span>' + d.toLocaleDateString('fr-FR', { weekday: 'short' }) + '</span></div>' +
        '<div class="quoi"><div class="lieu"><span class="badge ' + s.type + '">' + (s.type === 'apnee' ? 'Apnée' : 'Bouteille') + '</span>' +
        echap(s.lieu || 'Lieu à préciser') + (s.site ? ' · ' + echap(s.site) : '') + '</div>' +
        '<div class="det">' + det + '</div></div>' +
        '<div class="prof">' + m(s.prof) + '<small> m</small></div></button>';
    });
    $('liste').innerHTML = html;
  }

  function rendre() { rendreStats(); rendreListe(); rendreListes(); }

  function rendreListes() {
    var uniq = function (k) {
      var v = {}; journal.forEach(function (s) { if (s[k]) v[s[k].trim()] = 1; });
      return Object.keys(v).sort().map(function (x) { return '<option value="' + echap(x) + '">'; }).join('');
    };
    $('lieux').innerHTML = uniq('lieu'); $('sites').innerHTML = uniq('site'); $('binomes').innerHTML = uniq('binome');
  }

  // ---------- fiche ----------
  function ouvrir(s, estNouvelle, bandeau) {
    courant = JSON.parse(JSON.stringify(s));
    nouvelle = estNouvelle;
    var d = new Date(courant.t);
    $('ficheDate').textContent = d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
    $('bandeau').innerHTML = bandeau || '';
    $('fLieu').value = courant.lieu || '';
    $('fSite').value = courant.site || '';
    $('fBinome').value = courant.binome || '';
    $('fDate').value = d.getFullYear() + '-' + deux(d.getMonth() + 1) + '-' + deux(d.getDate());
    $('fHeure').value = deux(d.getHours()) + ':' + deux(d.getMinutes());
    $('fProf').value = courant.prof === undefined || courant.prof === null ? '' : courant.prof;
    $('fDur').value = courant.dur || '';
    $('fNb').value = courant.nb === undefined ? '' : courant.nb;
    $('fDurMax').value = courant.durMax === undefined ? '' : courant.durMax;
    $('fTemp').value = courant.temp === null || courant.temp === undefined ? '' : courant.temp;
    $('fEau').value = courant.eau || 'mer';
    $('fNotes').value = courant.notes || '';
    $('supprimer').classList.toggle('masque', estNouvelle);
    choisirType(courant.type);
    $('fiche').classList.add('ouverte');
    window.scrollTo(0, 0);
    $('fiche').scrollTop = 0;
  }

  function choisirType(type) {
    courant.type = type;
    [].forEach.call($('segType').children, function (b) { b.classList.toggle('actif', b.dataset.v === type); });
    var ap = type === 'apnee';
    $('lDur').classList.toggle('masque', ap);
    $('lNb').classList.toggle('masque', !ap);
    $('lDurMax').classList.toggle('masque', !ap);
    var avecDetail = ap && courant.plongees && courant.plongees.length;
    $('detailApnee').classList.toggle('masque', !avecDetail);
    if (avecDetail) rendreImmersions();
    var avecProfil = !ap && courant.profil && courant.profil.pts && courant.profil.pts.length > 1;
    $('detailBouteille').classList.toggle('masque', !avecProfil);
    if (avecProfil) rendreProfil();
  }

  function rendreImmersions() {
    var pl = courant.plongees;
    var pmax = pl.reduce(function (a, p) { return Math.max(a, p.prof); }, 0) || 1;
    var echelle = Math.ceil(pmax / 5) * 5;
    var W = 340, H = 150, g = 26, b = 18, top = 8, n = pl.length;
    var larg = (W - g - 6) / n;
    var svg = '<svg viewBox="0 ' + (-top) + ' ' + W + ' ' + (H + b + top) + '" role="img" aria-label="Profondeur de chaque immersion">';
    for (var k = 0; k <= echelle; k += echelle / 5) {
      var y = k / echelle * H;
      svg += '<line x1="' + g + '" x2="' + W + '" y1="' + y + '" y2="' + y + '" stroke="#232323"/>' +
        '<text x="' + (g - 6) + '" y="' + (y + 4) + '" fill="#8a8a8a" font-size="10" text-anchor="end">' + k + '</text>';
    }
    pl.forEach(function (p, i) {
      var h = p.prof / echelle * H, x = g + 3 + i * larg;
      var rec = p.prof === pmax;
      svg += '<rect x="' + (x + larg * 0.18) + '" y="0" width="' + (larg * 0.64) + '" height="' + Math.max(h, 1) +
        '" rx="3" fill="' + (rec ? '#4fd8ff' : '#2b6f82') + '"><title>#' + (i + 1) + ' · ' + m(p.prof) + ' m · ' + duree(p.dur) + '</title></rect>';
      if (n <= 16 || i % 2 === 0) svg += '<text x="' + (x + larg / 2) + '" y="' + (H + 13) + '" fill="#8a8a8a" font-size="10" text-anchor="middle">' + (i + 1) + '</text>';
    });
    svg += '</svg>';
    $('graph').innerHTML = svg;

    var html = '<tr><th>#</th><th>PROF.</th><th>DURÉE</th><th>SURFACE AVANT</th><th>DESC.</th><th>REM.</th></tr>';
    pl.forEach(function (p, i) {
      html += '<tr' + (p.prof === pmax ? ' class="record"' : '') + '><td>' + (i + 1) + '</td><td>' + m(p.prof) + ' m</td><td>' + duree(p.dur) +
        '</td><td>' + (i ? duree(p.surf) : '–') + '</td><td>' + m(p.vd) + '</td><td>' + m(p.vr) + '</td></tr>';
    });
    $('tableau').innerHTML = html;
    var note = 'Vitesses en m/s.';
    if (courant.nb > pl.length) note += ' Le QR code ne transporte que les ' + pl.length + ' premières immersions sur ' + courant.nb + '.';
    if (courant.duree) note += ' Séance de ' + duree(courant.duree) + '.';
    $('noteImm').textContent = note;
  }

  // Profil de plongée bouteille : profondeur vers le bas, paliers surlignés.
  function rendreProfil() {
    var c = courant, pts = c.profil.pts, pas = c.profil.pas;
    var W = 340, H = 170, g = 28, b = 20, top = 8;
    var tot = (pts.length - 1) * pas;
    var pmax = Math.max.apply(null, pts) || 1, echelle = Math.ceil(pmax / 5) * 5;
    var x = function (t) { return g + (W - g - 4) * t / tot; };
    var y = function (p) { return p / echelle * H; };
    var svg = '<svg viewBox="0 ' + (-top) + ' ' + W + ' ' + (H + b + top) + '" role="img" aria-label="Profil de la plongée">';
    var k, pasY = echelle <= 10 ? 2 : 5;
    for (k = 0; k <= echelle; k += pasY) {
      svg += '<line x1="' + g + '" x2="' + W + '" y1="' + y(k) + '" y2="' + y(k) + '" stroke="#232323"/>' +
        '<text x="' + (g - 6) + '" y="' + (y(k) + 4) + '" fill="#8a8a8a" font-size="10" text-anchor="end">' + k + '</text>';
    }
    var pasX = tot > 3600 ? 900 : tot > 1800 ? 600 : 300;
    for (k = 0; k <= tot; k += pasX) {
      svg += '<text x="' + x(k) + '" y="' + (H + 14) + '" fill="#8a8a8a" font-size="10" text-anchor="middle">' + Math.round(k / 60) + '\u2032</text>';
    }
    // paliers : bandes horizontales
    (c.paliers || []).forEach(function (pl) {
      svg += '<rect x="' + g + '" y="' + (y(pl.prof) - 3) + '" width="' + (W - g) + '" height="6" fill="#4fd8ff" opacity=".12"/>' +
        '<text x="' + (g + 4) + '" y="' + (y(pl.prof) + 4) + '" fill="#4fd8ff" font-size="10" text-anchor="start" paint-order="stroke" stroke="#0e0e0e" stroke-width="3">' + m(pl.prof) + ' m · ' + duree(pl.dur) + '</text>';
    });
    var chemin = pts.map(function (p, i) { return (i ? 'L' : 'M') + x(i * pas).toFixed(1) + ' ' + y(p).toFixed(1); }).join(' ');
    svg += '<path d="' + chemin + ' L' + x(tot) + ' 0 L' + g + ' 0 Z" fill="#4fd8ff" opacity=".18"/>';
    svg += '<path d="' + chemin + '" fill="none" stroke="#4fd8ff" stroke-width="2" stroke-linejoin="round"/>';
    var iMax = pts.indexOf(pmax);
    svg += '<circle cx="' + x(iMax * pas) + '" cy="' + y(pmax) + '" r="3.5" fill="#f5f5f2"/>' +
      '<text x="' + (x(iMax * pas) + 6) + '" y="' + (y(pmax) + 4) + '" fill="#f5f5f2" font-size="11">' + m(pmax) + ' m</text>';
    svg += '</svg>';
    $('graphB').innerHTML = svg;

    var t = [
      ['<b>' + duree(c.durS) + '</b><span>durée</span>', ''],
      ['<b>' + m(c.moy) + ' m</b><span>prof. moyenne</span>', ''],
      ['<b>' + (c.surf ? duree(c.surf) : '–') + '</b><span>surface avant</span>', ''],
      ['<b>' + m(c.vd) + '</b><span>descente m/min</span>', ''],
      ['<b>' + m(c.vrMax) + '</b><span>remontée max m/min</span>', c.vrMax > 10 ? 'alerte' : ''],
      ['<b>' + (c.rapides || 0) + '</b><span>remontées &gt; 10 m/min</span>', c.rapides ? 'alerte' : ''],
      ['<b>' + ((c.paliers || []).length ? c.paliers.map(function (p) { return m(p.prof) + ' m · ' + duree(p.dur); }).join('&nbsp;&nbsp; ') : 'aucun') +
        '</b><span>paliers effectués</span>', 'large']
    ];
    $('tuilesB').innerHTML = t.map(function (x) { return '<div class="tuile ' + x[1] + '">' + x[0] + '</div>'; }).join('');
  }

  function nombre(id) { var v = $(id).value; return v === '' ? null : parseFloat(v); }

  function enregistrer() {
    var s = courant;
    var dt = new Date($('fDate').value + 'T' + ($('fHeure').value || '12:00'));
    var ancienT = s.t;
    if (!isNaN(dt)) s.t = dt.getTime();
    s.lieu = $('fLieu').value.trim();
    s.site = $('fSite').value.trim();
    s.binome = $('fBinome').value.trim();
    s.prof = nombre('fProf');
    s.temp = nombre('fTemp');
    s.eau = $('fEau').value;
    s.notes = $('fNotes').value.trim();
    if (s.type === 'bouteille') { s.dur = nombre('fDur'); delete s.nb; delete s.durMax; }
    else { s.nb = nombre('fNb') || 0; s.durMax = nombre('fDurMax'); }
    var i = trouver(nouvelle ? s.t : ancienT);
    if (nouvelle && i >= 0) s.t += 1;           // deux plongées à la même minute
    if (!nouvelle && i >= 0) journal[i] = s; else journal.push(s);
    sauver();
    fermer();
  }

  function fermer() {
    $('fiche').classList.remove('ouverte');
    courant = null;
    if (location.search) history.replaceState(null, '', location.pathname);
    rendre();
  }

  // ---------- import depuis la montre ----------
  function importerQR() {
    var p = new URLSearchParams(location.search).get('s');
    if (!p) return;
    var s;
    try { s = CodePlongee.decoder(p); } catch (e) {
      alert('Ce code ne vient pas de l\'appli Plongée de la montre.');
      history.replaceState(null, '', location.pathname);
      return;
    }
    var i = trouver(s.t);
    if (i >= 0) {
      ouvrir(journal[i], false, '<div class="bandeau info">Cette séance est déjà dans ton journal.</div>');
      return;
    }
    // Reprend lieu et binôme de la dernière séance du même jour
    var meme = journal.filter(function (x) { return new Date(x.t).toDateString() === new Date(s.t).toDateString(); })[0];
    if (meme) { s.lieu = meme.lieu; s.site = meme.site; s.binome = meme.binome; }
    ouvrir(s, true, '<div class="bandeau">Séance reçue de la montre. Complète le lieu et enregistre.</div>');
  }

  // ---------- export / import ----------
  function exporter() {
    var donnees = { app: 'plongee', version: 1, date: new Date().toISOString(), journal: journal };
    var url = URL.createObjectURL(new Blob([JSON.stringify(donnees, null, 1)], { type: 'application/json' }));
    var a = document.createElement('a');
    a.href = url; a.download = 'plongee-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
  }

  function importer(f) {
    var lecteur = new FileReader();
    lecteur.onload = function () {
      try {
        var d = JSON.parse(lecteur.result);
        var l = Array.isArray(d) ? d : (d.journal || (d['plongee.journal']) || []);
        if (typeof l === 'string') l = JSON.parse(l);
        var ajout = 0;
        l.forEach(function (s) { if (s && s.t && trouver(s.t) < 0) { journal.push(s); ajout++; } });
        sauver(); rendre();
        alert(ajout + ' séance(s) ajoutée(s).');
      } catch (e) { alert('Fichier illisible.'); }
    };
    lecteur.readAsText(f);
  }

  // ---------- évènements ----------
  $('ajouter').onclick = function () {
    var der = journal[0] || {};
    ouvrir({ t: Date.now(), type: der.type || 'bouteille', eau: der.eau || 'mer', temp: der.temp, lieu: '', source: 'manuel' }, true);
  };
  $('liste').onclick = function (e) {
    var c = e.target.closest('.carte'); if (!c) return;
    var i = trouver(+c.dataset.t); if (i >= 0) ouvrir(journal[i], false);
  };
  $('filtres').onclick = function (e) {
    var b = e.target.closest('button'); if (!b) return;
    filtre = b.dataset.f;
    [].forEach.call(this.children, function (x) { x.classList.toggle('actif', x === b); });
    rendreListe();
  };
  $('segType').onclick = function (e) { var b = e.target.closest('button'); if (b) choisirType(b.dataset.v); };
  $('fermer').onclick = fermer;
  $('enregistrer').onclick = enregistrer;
  $('supprimer').onclick = function () {
    if (!confirm('Supprimer cette plongée ?')) return;
    var i = trouver(courant.t); if (i >= 0) journal.splice(i, 1);
    sauver(); fermer();
  };
  $('exporter').onclick = exporter;
  $('importer').onclick = function () { $('fichier').click(); };
  $('fichier').onchange = function () { if (this.files[0]) importer(this.files[0]); this.value = ''; };

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('../sw.js', { scope: '../' }).catch(function () {});

  rendre();
  importerQR();
})();
