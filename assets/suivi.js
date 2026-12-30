/* Mesure d'audience du site agathemassage.fr.
   Ce fichier n'est chargé qu'après l'accord du visiteur (bandeau cookies).
   Chaque événement est décrit dans le « Plan de marquage ». */
(function () {
  var d = document, w = window, OFF = 'ga-disable-G-TE3Z639D70';
  function ev(nom, p) { if (!w[OFF] && w.gtag) w.gtag('event', nom, p || {}); }
  function txt(e) { return (e ? e.textContent : '').replace(/\s+/g, ' ').replace(/[ →+]+$/, '').trim().slice(0, 100); }
  function zone(e) { e = e && e.closest && e.closest('[data-s]'); return e ? e.getAttribute('data-s') : 'Contenu de la page'; }
  function massage(u, e) { var x = d.querySelector('.dd-panel a[href="' + u + '"]'); return x ? x.getAttribute('data-fr') || txt(x) : txt(e); }
  function tous(s, f) { [].forEach.call(d.querySelectorAll(s), f); }
  var premiere = d.querySelector('main section[data-s]'), courante = premiere ? premiere.getAttribute('data-s') : 'Contenu de la page';

  /* ---- Lecture : zones vues, temps par zone, temps par page, défilement ---- */
  var dernierGeste = Date.now(), secZone = 0, secPage = 0, maxi = 0;
  ['scroll', 'pointermove', 'pointerdown', 'keydown', 'touchstart'].forEach(function (n) {
    addEventListener(n, function () { dernierGeste = Date.now(); }, { passive: true });
  });
  function finZone() { if (secZone >= 2) ev('lecture_zone', { emplacement: courante, duree_zone: secZone }); secZone = 0; }
  if (w.IntersectionObserver) {
    var vues = {}, T = {};
    var oz = new IntersectionObserver(function (l) {
      l.forEach(function (i) {
        var k = i.target.getAttribute('data-s'); clearTimeout(T[k]);
        if (!i.isIntersecting) return;
        T[k] = setTimeout(function () {
          if (k !== courante) { finZone(); courante = k; }
          if (!vues[k]) { vues[k] = 1; ev('section_vue', { emplacement: k }); }
        }, 1000);
      });
    }, { rootMargin: '-45% 0px -45% 0px' });
    tous('main section[data-s]', function (x) { oz.observe(x); });
    /* Massages vraiment vus dans les cartes et les carrousels */
    var mv = {}, M = {};
    var om = new IntersectionObserver(function (l) {
      l.forEach(function (i) {
        var u = i.target.getAttribute('href'), k = zone(i.target) + u; clearTimeout(M[k]);
        if (i.isIntersecting && !mv[k]) M[k] = setTimeout(function () {
          mv[k] = 1; om.unobserve(i.target); ev('massage_vu', { massage_choisi: massage(u, i.target), emplacement: zone(i.target) });
        }, 1000);
      });
    }, { threshold: .6 });
    tous('main a.card, main .rail a', function (x) { om.observe(x); });
  }
  var paliers = { 10: '10 s', 30: '30 s', 60: '1 min', 120: '2 min', 300: '5 min' };
  setInterval(function () {
    if (d.hidden || Date.now() - dernierGeste > 3e4) return;
    secZone++; secPage++; if (paliers[secPage]) ev('temps_page', { detail: paliers[secPage] });
  }, 1000);
  var pas = [25, 50, 75, 100];
  addEventListener('scroll', function () {
    var p = (scrollY + innerHeight) / d.documentElement.scrollHeight * 100; if (p > maxi) maxi = Math.min(100, Math.round(p));
    while (pas.length && maxi >= (pas[0] === 100 ? 98 : pas[0])) ev('defilement_page', { percent_scrolled: pas.shift() });
  }, { passive: true });

  /* ---- Carrousels : flèches, glissement, dernière carte ---- */
  var fleche = 0;
  tous('.rail', function (r) {
    var glisse = 0, fin = 0;
    r.addEventListener('scroll', function () {
      if (!glisse && r.scrollLeft > 40 && Date.now() - fleche > 1500) { glisse = 1; ev('carrousel', { emplacement: zone(r), detail: 'Glissement' }); }
      if (!fin && r.scrollLeft + r.clientWidth >= r.scrollWidth - 20) { fin = 1; ev('carrousel', { emplacement: zone(r), detail: 'Dernier massage atteint' }); }
    }, { passive: true });
  });

  /* ---- Menus ---- */
  tous('.dd', function (x) {
    var t, fait = 0;
    x.addEventListener('mouseenter', function () { if (!fait) t = setTimeout(function () { fait = 1; ev('ouverture_menu', { emplacement: 'Menu ordinateur', detail: 'Soins' }); }, 400); });
    x.addEventListener('mouseleave', function () { clearTimeout(t); });
  });

  /* ---- Clics ---- */
  var suite = '', contact = null, trois = [];
  function versOu(s) { suite = s; setTimeout(function () { suite = ''; }, 4000); }
  function quoi(t) { /* sur quoi le visiteur a cliqué quand rien n'est prévu */
    var x;
    if (t.tagName === 'IMG') return 'Image : ' + t.alt;
    x = t.closest('li,div');
    if (x && x.textContent.length < 60 && x.textContent.indexOf('€') > 0) return 'Tarif : ' + [].map.call(x.children, txt).join(' · ');
    x = t.closest('h1,h2,h3'); if (x) return 'Titre : ' + txt(x);
    x = t.closest('li'); if (x) return 'Info : ' + txt(x);
    return '';
  }
  d.addEventListener('click', function (e) {
    var t = e.target; if (!t.closest) return;
    var l = t.closest('a,button,summary'), z = zone(t), p = { emplacement: z }, u, x;
    if (e.isTrusted && !(l && l.hasAttribute('data-rail-dir'))) {
      trois.push([Date.now(), e.clientX, e.clientY]); trois = trois.slice(-3);
      if (trois.length === 3 && trois[2][0] - trois[0][0] < 1200 && Math.abs(trois[2][1] - trois[0][1]) + Math.abs(trois[2][2] - trois[0][2]) < 40) {
        trois = []; ev('clics_repetes', { emplacement: z, detail: (l ? 'Bouton : ' + (txt(l) || l.getAttribute('aria-label')) : quoi(t) || 'Texte').slice(0, 100) });
      }
    }
    if (!l) { x = t.closest('main') && !String(getSelection()) && quoi(t); if (x) { p.detail = x.slice(0, 100); ev('clic_sans_effet', p); } return; }
    if (l.hasAttribute('data-rail-dir')) { fleche = Date.now(); p.detail = l.getAttribute('data-rail-dir') === '1' ? 'Flèche suivante' : 'Flèche précédente'; ev('carrousel', p); return; }
    if (l.hasAttribute('data-menu-toggle')) { x = l.getAttribute('aria-expanded') === 'true'; ev(x ? 'ouverture_menu' : 'fermeture_menu', { emplacement: 'Menu mobile', detail: x ? 'Menu' : 'Refermé sans choix' }); return; }
    if (l.hasAttribute('data-cc-open')) { ev('ouverture_cookies', p); return; }
    u = l.getAttribute('href'); if (!u) return;
    if (l.hasAttribute('hreflang')) { p.detail = l.getAttribute('hreflang'); ev('choix_langue', p); versOu('Vers une autre langue'); return; }
    x = l.querySelector('h2,h3') || l; p.link_text = txt(x) || 'Logo';
    if (u.indexOf('wa.me') > 0) {
      x = d.body.getAttribute('data-d'); x = x ? [0, x] : /(?:réserver une séance de|réserver un|commander une) (.+?)(?: à domicile)?\.?(?:\n|$)/.exec(decodeURIComponent(u.split('text=')[1] || ''));
      p.moyen = 'WhatsApp'; p.demande = x ? x[1] : 'massage'; ev('clic_whatsapp', p);
    } else if (u.indexOf('tel:') === 0) { p.moyen = 'Téléphone'; ev('clic_telephone', p); }
    else if (u.indexOf('mailto:') === 0) { p.moyen = 'E-mail'; ev('clic_email', p); }
    if (p.moyen) { contact = p.moyen; versOu('Vers ' + p.moyen); return; }
    if (u.charAt(0) !== '#') versOu('Vers une autre page');
    p.link_url = decodeURI(u);
    if (/\/(soins|massages|masajes)\/./.test(u)) { p.massage_choisi = massage(u, x); ev('choix_massage', p); } else ev('clic_lien', p);
  });
  d.addEventListener('toggle', function (e) {
    var t = e.target, s = t.querySelector && t.querySelector('summary'); if (!s || !t.open) return;
    if (t.closest('.lg')) ev('ouverture_menu', { emplacement: zone(t), detail: 'Langue' });
    else if (t.closest('#menu')) ev('ouverture_menu', { emplacement: 'Menu mobile', detail: 'Soins' });
    else ev('ouverture_question', { emplacement: zone(t), question: (s.getAttribute('data-fr') || txt(s.querySelector('h3') || s)).slice(0, 100) });
  }, true);

  /* ---- Copie d'un numéro, d'un e-mail ou d'un texte ---- */
  d.addEventListener('copy', function () {
    var g = getSelection(), n = g.anchorNode, brut = String(g), v = brut.replace(/[\s.]/g, ''), z = zone(n && (n.closest ? n : n.parentElement));
    var m = v.indexOf('767943264') >= 0 ? 'Téléphone' : v.indexOf('contact@agathe') >= 0 ? 'E-mail' : '';
    if (m) ev('copie_contact', { moyen: m, emplacement: z });
    else if (v) ev('copie_texte', { emplacement: z, detail: brut.replace(/\s+/g, ' ').trim().slice(0, 100) });
  });

  /* ---- Retour sur le site après WhatsApp, un appel ou un e-mail ---- */
  var cache = 0;
  d.addEventListener('visibilitychange', function () {
    if (d.hidden) { cache = Date.now(); return; }
    if (contact && cache) {
      var s = (Date.now() - cache) / 1000;
      ev('retour_contact', { moyen: contact, detail: s < 10 ? 'Absent moins de 10 s' : s < 60 ? 'Absent 10 s à 1 min' : 'Absent plus de 1 min' }); contact = null;
    }
  });

  /* ---- Retour arrière et sortie de page ---- */
  var nav = (performance.getEntriesByType && performance.getEntriesByType('navigation')[0]) || {}, sorti = 0;
  if (nav.type === 'back_forward') ev('retour_arriere');
  addEventListener('pageshow', function (e) { if (e.persisted) { sorti = 0; ev('retour_arriere'); } });
  addEventListener('pagehide', function () {
    if (sorti) return; sorti = 1;
    ev('sortie_page', { emplacement: courante, detail: suite || 'Quitte le site ou ferme la page', percent_scrolled: maxi, duree_zone: secZone, transport_type: 'beacon' }); secZone = 0;
  });

  /* ---- Signaux de gêne : zoom, impression, erreurs ---- */
  var zoom = 0, err = 0;
  if (w.visualViewport) visualViewport.addEventListener('resize', function () { if (!zoom && visualViewport.scale > 1.3) { zoom = 1; ev('zoom_page', { emplacement: courante }); } });
  addEventListener('beforeprint', function () { ev('impression_page', { emplacement: courante }); });
  addEventListener('error', function (e) {
    var t = e.target, m = t && t.tagName === 'IMG' ? 'Image introuvable : ' + (t.currentSrc || t.src).split('/').pop() : e.message && e.message !== 'Script error.' ? 'Script : ' + e.message : '';
    if (m && err < 3) { err++; ev('erreur_page', { detail: m.slice(0, 100) }); }
  }, true);
})();
