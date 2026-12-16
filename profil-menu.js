// Menu déroulant de l'icône Profil : mêmes options que l'application.
(function () {
  var lien = document.querySelector('.entete a.profil');
  if (!lien) return;
  var lire = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var connecte = function () { return !!lire('aom_session'); };
  var panneau = null;
  var nonLues = 0;
  var URL_SB = 'https://facfdjfnonlebwasoedo.supabase.co';
  var CLE = 'sb_publishable_tBKk8vgHrZzG8lJlTdubAQ_RQXVm70i';
  function pastilleIcone() {
    var p = lien.querySelector('.pico');
    if (!p) return;
    var b = p.querySelector('.notif-pt');
    if (nonLues > 0) {
      if (!b) { b = document.createElement('span'); b.className = 'notif-pt'; p.appendChild(b); }
      b.textContent = nonLues > 9 ? '9+' : String(nonLues);
      lien.setAttribute('aria-label', 'Mon profil, ' + nonLues + ' notification' + (nonLues > 1 ? 's' : '') + ' non lue' + (nonLues > 1 ? 's' : ''));
    } else if (b) { b.remove(); lien.setAttribute('aria-label', 'Mon profil'); }
  }
  function compter() {
    if (!connecte()) return;
    var s; try { s = JSON.parse(lire('aom_session')); } catch (e) { return; }
    if (!s || !s.access) return;
    fetch(URL_SB + '/rest/v1/notifications?lu=eq.false&select=id&limit=100', { headers: { apikey: CLE, Authorization: 'Bearer ' + s.access } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (l) { if (Array.isArray(l)) { nonLues = l.length; pastilleIcone(); } })
      .catch(function () {});
  }
  compter();
  setInterval(compter, 60000);
  var NS = 'http://www.w3.org/2000/svg';
  var ICONES = {
    profil: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.5 4.5-6 8-6s7 1.5 8 6"/>',
    admin: '<path d="M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6z"/>',
    maison: '<path d="M3 12l9-9 9 9"/><path d="M5 10v10h14V10"/>',
    calendrier: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    recu: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
    coeur: '<path d="M12 21s-7-4.6-9.5-9C.8 8.6 2.6 4.5 6.5 4.5c2.2 0 3.8 1.2 5.5 3.2 1.700-2 3.300-3.200 5.500-3.200 3.900 0 5.700 4.100 4 7.500C19 16.400 12 21 12 21z"/>',
    cloche: '<path d="M6 17V11a6 6 0 0112 0v6l2 2H4z"/><path d="M10 21a2 2 0 004 0"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
    sortie: '<path d="M10 4H5v16h5"/><path d="M15 8l4 4-4 4M19 12H9"/>'
  };
  var ROLES = { client: 'Client', proprietaire: 'Propriétaire', gerant: 'Gérant', agent: 'Service client', admin: 'Administrateur' };

  function icone(nom) {
    var s = document.createElementNS(NS, 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = ICONES[nom];
    return s;
  }
  function item(texte, ico, href, note) {
    var li = document.createElement('li');
    var e = document.createElement(href ? 'a' : 'span');
    e.setAttribute('role', 'menuitem');
    if (href) e.href = href; else e.setAttribute('aria-disabled', 'true');
    e.appendChild(icone(ico));
    e.appendChild(document.createTextNode(texte));
    if (note) { var n = document.createElement('small'); n.textContent = note; e.appendChild(n); }
    li.appendChild(e);
    return li;
  }
  function construire() {
    var role = lire('aom_role');
    var nom = lire('aom_nom');
    var d = document.createElement('div');
    d.className = 'menu-profil';
    d.id = 'menu-profil';
    d.setAttribute('role', 'menu');
    var tete = document.createElement('div');
    tete.className = 'mp-tete';
    var num = lire('aom_num');
    var av = document.createElement('div');
    av.className = 'mp-av';
    av.setAttribute('aria-hidden', 'true');
    av.textContent = (nom || 'M').charAt(0).toUpperCase();
    var tx = document.createElement('div');
    tx.className = 'mp-tx';
    var n = document.createElement('p'); n.className = 'mp-nom'; n.textContent = nom || 'Mon compte';
    var r = document.createElement('p'); r.className = 'mp-role'; r.textContent = ROLES[role] || 'Connecté';
    tx.appendChild(n); tx.appendChild(r);
    if (num) { var i = document.createElement('p'); i.className = 'mp-num'; i.textContent = 'N° ' + num; tx.appendChild(i); }
    tete.appendChild(av); tete.appendChild(tx);
    d.appendChild(tete);
    var ul = document.createElement('ul');
    ul.appendChild(item('Mon profil', 'profil', 'compte.html'));
    if (role === 'admin') ul.appendChild(item('Tableau de bord admin', 'admin', 'admin.html'));
    if (role === 'proprietaire') ul.appendChild(item('Mon espace propriétaire', 'admin', 'proprietaire.html'));
    if (role === 'agent') ul.appendChild(item('Mon espace service client', 'admin', 'agent.html'));
    if (role === 'gerant') ul.appendChild(item('Mon espace gérant', 'admin', 'gerant.html'));
    if (role !== 'proprietaire' && role !== 'gerant') ul.appendChild(item('Les appartements', 'maison', './'));
    if (role !== 'gerant' && role !== 'proprietaire' && role !== 'agent' && role !== 'admin') ul.appendChild(item('Mes réservations', 'calendrier', 'reservations.html'));
    if (role === 'client' || !role) ul.appendChild(item('Mes favoris', 'coeur', 'favoris.html'));
    ul.appendChild(item('Notifications', 'cloche', 'notifications.html', nonLues > 0 ? String(nonLues) : null));
    if (role === 'agent' || role === 'admin') ul.appendChild(item('Tous les reçus', 'recu', 'tous-recus.html'));
    else ul.appendChild(item('Mes reçus', 'recu', null, 'Bientôt'));
    if (role !== 'agent') {
      var corps = '\n\n---\nMon compte : ' + (nom || 'sans nom') + (num ? ' (N° ' + num + ')' : '') + ' – ' + (ROLES[role] || '');
      ul.appendChild(item('Contactez-nous', 'mail', 'mailto:appartomali@gmail.com?subject=' + encodeURIComponent("Contact Appart'O Mali") + '&body=' + encodeURIComponent(corps)));
    }
    ul.appendChild(item('Version 5.1.0', 'info', null));
    var sortir = item('Se déconnecter', 'sortie', 'compte.html?sortir=1');
    sortir.className = 'mp-sortir';
    ul.appendChild(sortir);
    d.appendChild(ul);
    return d;
  }
  function fermer() {
    if (panneau) { panneau.remove(); panneau = null; }
    lien.setAttribute('aria-expanded', 'false');
  }
  function ouvrir() {
    panneau = construire();
    lien.parentNode.appendChild(panneau);
    lien.setAttribute('aria-expanded', 'true');
    var premier = panneau.querySelector('a');
    if (premier) premier.focus();
  }
  lien.setAttribute('aria-haspopup', 'menu');
  lien.setAttribute('aria-expanded', 'false');
  lien.setAttribute('aria-controls', 'menu-profil');
  lien.addEventListener('click', function (e) {
    if (!connecte()) return;
    e.preventDefault();
    if (panneau) fermer(); else ouvrir();
  });
  document.addEventListener('click', function (e) {
    if (panneau && !panneau.contains(e.target) && !lien.contains(e.target)) fermer();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && panneau) { fermer(); lien.focus(); }
  });
})();
