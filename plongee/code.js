// Décodage du code QR envoyé par la montre (voir montre/js/default/common/code.js).
(function (racine) {
  function n(x) { return x === '' || x === undefined ? null : parseInt(x, 36); }

  function decoder(code) {
    var c = String(code || '').trim().split('.');
    if (c[0] !== '1' || 'abc'.indexOf(c[1]) < 0 || c[1].length !== 1) throw new Error('Code non reconnu');
    var base = {
      t: n(c[2]) * 60000,
      type: c[1] === 'a' ? 'apnee' : 'bouteille',
      eau: c[3] === 'd' ? 'douce' : 'mer',
      temp: c[4] === '' ? null : n(c[4]) / 10,
      source: 'montre'
    };
    if (c[1] === 'c') {
      var morceaux = function (s, k) { var r = []; for (var i = 0; i + k <= s.length; i += k) r.push(s.slice(i, i + k)); return r; };
      base.prof = n(c[5]) / 10;
      base.durS = n(c[6]);
      base.dur = Math.round(base.durS / 60);   // minutes, comme la saisie
      base.moy = n(c[7]) / 10;
      base.vd = n(c[8]) / 10;                  // m/min
      base.vrMax = n(c[9]) / 10;               // m/min
      base.rapides = n(c[10]);
      base.surf = n(c[11]);
      base.profil = { pas: n(c[12]), pts: morceaux(c[14] || '', 2).map(function (x) { return n(x) / 10; }) };
      base.paliers = morceaux(c[13] || '', 4).map(function (x) { return { prof: n(x.slice(0, 2)) / 10, dur: n(x.slice(2)) }; });
      base.mesure = true;
      return base;
    }
    if (c[1] === 'b') {
      base.prof = n(c[5]) / 10;
      base.dur = n(c[6]);          // minutes
      return base;
    }
    base.duree = n(c[5]);          // s
    base.nb = n(c[6]);
    base.prof = n(c[7]) / 10;
    base.durMax = n(c[8]);
    base.plongees = (c[9] || '').split('_').filter(Boolean).map(function (p) {
      var v = p.split('-');
      return { prof: n(v[0]) / 10, dur: n(v[1]), surf: n(v[2]), vd: n(v[3]) / 100, vr: n(v[4]) / 100 };
    });
    return base;
  }

  var api = { decoder: decoder };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else racine.CodePlongee = api;
})(this);
