// Menu déroulant de l'icône Profil : mêmes options que l'application.
(function () {
  var lien = document.querySelector('.entete a.profil');
  if (!lien) return;
  var lire = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  var connecte = function () { return !!lire('aom_session'); };
  var panneau = null;

  function item(texte, href, note) {
    var li = document.createElement('li');
    var e = document.createElement(href ? 'a' : 'span');
    e.setAttribute('role', 'menuitem');
    e.textContent = texte;
    if (href) e.href = href; else e.setAttribute('aria-disabled', 'true');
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
    if (nom) { var t = document.createElement('p'); t.className = 'mp-nom'; t.textContent = nom; d.appendChild(t); }
    var ul = document.createElement('ul');
    ul.appendChild(item('Mon profil', 'compte.html'));
    if (role === 'admin') ul.appendChild(item('Tableau de bord admin', 'admin.html'));
    if (role === 'proprietaire') ul.appendChild(item('Mon espace propriétaire', 'proprietaire.html'));
    ul.appendChild(item('Mes réservations', null, 'Bientôt'));
    ul.appendChild(item('Mes reçus', null, 'Bientôt'));
    ul.appendChild(item('Notifications', null, 'Bientôt'));
    ul.appendChild(item('Contactez-nous', 'mailto:appartomali@gmail.com'));
    ul.appendChild(item('Version 5.1.0', null));
    var sortir = item('Se déconnecter', 'compte.html?sortir=1');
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
    if (!connecte()) return; // pas connecté : on va à la page de connexion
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
