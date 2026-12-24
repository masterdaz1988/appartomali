// Outils communs des espaces de travail (admin, propriétaire, gérant, agent).
(function () {
  var URL_SB = 'https://facfdjfnonlebwasoedo.supabase.co';
  var CLE = 'sb_publishable_tBKk8vgHrZzG8lJlTdubAQ_RQXVm70i';
  var A = (window.AOM = {});
  var ICO = {
    admin: '<path d="M12 3l8 3v6c0 4.5-3.2 7.8-8 9-4.8-1.2-8-4.5-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
    proprietaire: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    gerant: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v3H9z"/><path d="M8.5 12h7M8.5 16h5"/>',
    agent: '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/><path d="M19 20c0 1.5-2 2-5 2"/>'
  };
  A.bandeau = function (role, titre, sous) {
    return '<div class="role-card role-' + role + '"><span class="role-pastille" aria-hidden="true"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + ICO[role] + '</svg></span><div><h1>' + titre + '</h1><p class="sous">' + sous + '</p></div></div>';
  };

  A.esc = function (t) { return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  A.f = function (n) { return Number(n || 0).toLocaleString('fr-FR'); };
  A.date = function (iso) { var d = new Date(iso); return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) + ' ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); };
  A.numResa = function (n) { return 'AOM-R-' + String(n).padStart(6, '0'); };
  var lire = function () { try { return JSON.parse(localStorage.getItem('aom_session') || 'null'); } catch (e) { return null; } };
  var ecrire = function (s) { try { if (s) localStorage.setItem('aom_session', JSON.stringify(s)); else localStorage.removeItem('aom_session'); } catch (e) {} };
  var hdr = function (j) { return { apikey: CLE, Authorization: 'Bearer ' + (j || CLE), 'Content-Type': 'application/json' }; };
  A.appel = function (ch, opts, j) {
    opts = opts || {};
    var h = Object.assign({}, hdr(j), opts.headers || {});
    return fetch(URL_SB + ch, Object.assign({}, opts, { headers: h })).then(function (r) {
      return r.json().catch(function () { return null; }).then(function (c) { return { ok: r.ok, status: r.status, corps: c }; });
    });
  };
  A.sessionValide = function () {
    var s = lire(); if (!s) return Promise.resolve(null);
    return A.appel('/auth/v1/user', { method: 'GET' }, s.access).then(function (r) {
      if (r.ok) return s;
      return A.appel('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: JSON.stringify({ refresh_token: s.refresh }) }).then(function (rr) {
        if (rr.ok && rr.corps && rr.corps.access_token) { var n = { access: rr.corps.access_token, refresh: rr.corps.refresh_token, id: rr.corps.user.id }; ecrire(n); return n; }
        ecrire(null); return null;
      });
    });
  };
  A.get = function (ch) { return A.appel(ch, { method: 'GET' }, A.s.access).then(function (r) { return r.ok && Array.isArray(r.corps) ? r.corps : null; }); };
  A.rpc = function (nom, args) { return A.appel('/rest/v1/rpc/' + nom, { method: 'POST', body: JSON.stringify(args || {}) }, A.s.access); };
  A.patch = function (table, filtre, corps) { return A.appel('/rest/v1/' + table + '?' + filtre, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(corps) }, A.s.access); };
  A.erreurTexte = function (r) {
    var m = String((r && r.corps && (r.corps.message || r.corps.msg || r.corps.error_description)) || '').toLowerCase();
    if (m.indexOf('permission') >= 0 || m.indexOf('autoris') >= 0 || m.indexOf('seul') >= 0) return 'Action non autorisée pour ton compte.';
    return 'Action impossible pour le moment. Réessaie dans un instant.';
  };
  A.pastille = function (cls, t) { return '<span class="pastille ' + cls + '">' + t + '</span>'; };
  A.tableau = function (cols, lignes) {
    if (!lignes.length) return '<p class="vide2">Rien pour le moment.</p>';
    return '<div class="tw"><table><thead><tr>' + cols.map(function (c) { return '<th>' + c + '</th>'; }).join('') + '</tr></thead><tbody>' + lignes.map(function (l) { return '<tr>' + l.map(function (x) { return '<td>' + x + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
  };
  A.moyen = function (r) { return r.moyen === 'wave' ? 'Wave' : r.moyen === 'orange_money' ? 'Orange Money' : 'Mobile Money'; };
  // Preuve du paiement : numéro de transaction Wave ou Orange Money.
  A.preuve = function (r) {
    if (r.reference_paiement) return A.esc(A.moyen(r)) + '<br><small>' + A.esc(r.reference_paiement) + '</small>';
    return r.statut === 'payee' && r.montant > 0 ? A.pastille('o', 'Sans numéro') : '—';
  };
  A.STAT = { payee: ['v', 'Payée'], en_attente: ['o', 'En attente'], annulee: ['r', 'Annulée'], expiree: ['', 'Expirée'] };
  A.refus = function (titre, texte, lien) {
    document.getElementById('page').innerHTML = '<div class="refuse"><h1 style="font-size:24px">' + A.esc(titre) + '</h1><p>' + A.esc(texte) + '</p>' + (lien ? '<a class="btn or" href="compte.html">Aller à mon profil</a>' : '') + '</div>';
  };
  // Statut affiché d'un appartement : disponible, réservé ou occupé.
  A.statutDe = function (a, reserves) {
    if (a.statut_occupation === 'occupe') return ['r', a._sans ? 'Occupé sans paiement' : 'Occupé'];
    if (reserves.indexOf(a.id) >= 0) return ['m', 'Réservé'];
    return ['v', 'Disponible'];
  };
  // Occupés en ce moment sans réservation payée : ajoute a._sans (motif et montant donnés par le gérant).
  A.ajouterSansPaiement = function (apparts) {
    var ids = apparts.filter(function (a) { return a.statut_occupation === 'occupe'; }).map(function (a) { return a.id; });
    if (!ids.length) return Promise.resolve(apparts);
    return A.get('/rest/v1/historique_occupation?appartement_id=in.(' + ids.join(',') + ')&fin=is.null&sans_paiement=is.true&select=appartement_id,motif,montant_recu').then(function (l) {
      (l || []).forEach(function (h) { apparts.forEach(function (a) { if (a.id === h.appartement_id) a._sans = h; }); });
      return apparts;
    });
  };
  A.detailSans = function (h) {
    var p = [];
    if (h.montant_recu != null) p.push('Montant reçu déclaré : ' + A.f(h.montant_recu) + ' F');
    if (h.motif) p.push('Motif : ' + h.motif);
    return p.length ? p.join(' · ') : 'Aucun motif ni montant donné';
  };
  // Colonne « Paiement » de l'historique (vide pour les séjours d'avant cette règle).
  A.paiementSejour = function (h) {
    if (h.sans_paiement == null) return '—';
    return h.sans_paiement ? A.pastille('r', 'Sans paiement') + '<br><small>' + A.esc(A.detailSans(h)) + '</small>' : A.pastille('v', 'Payé');
  };
  // Change l'occupation. Sans réservation payée, « Occupé » demande le motif ou le montant reçu.
  A.changerOccupation = function (zone, a, statut) {
    var refus = function (r) { A.message(zone, (r.corps && r.corps.message) || A.erreurTexte(r), true); };
    var envoyer = function (extra) {
      return A.rpc('changer_occupation', Object.assign({ p_appart: a.id, p_statut: statut }, extra || {})).then(function (r) { return r.ok ? A.recharger() : refus(r); });
    };
    var simple = function () {
      return A.confirmer(statut === 'occupe' ? 'Marquer « Occupé » ?' : 'Marquer « Disponible » ?', a.titre + '\nLe propriétaire et l\'administrateur recevront une notification.', statut === 'occupe' ? 'Oui, occupé' : 'Oui, disponible').then(function (ok) { if (ok) return envoyer(); });
    };
    if (statut !== 'occupe') return simple();
    return A.rpc('occupation_a_justifier', { p_appart: a.id }).then(function (r) {
      if (!r.ok) return refus(r);
      if (r.corps !== true) return simple();
      return A.formulaire('Occupé sans paiement', [
        { info: a.titre + ' n\'a pas de réservation payée en ce moment.\nÉcris le montant reçu, le motif, ou les deux : le propriétaire et l\'administrateur les verront.' },
        { id: 'montant', label: 'Montant reçu (F)', aide: 'Ex. 15000' },
        { id: 'motif', label: 'Motif', aide: 'Ex. travaux, famille du propriétaire' }
      ], 'Marquer occupé').then(function (v) {
        if (!v) return;
        var m = v.montant.replace(/[\s.]/g, '');
        if (!m && !v.motif) return A.message(zone, 'Rien n\'a changé : écris le montant reçu ou le motif.', true);
        if (m && !/^\d{1,9}$/.test(m)) return A.message(zone, 'Rien n\'a changé : écris le montant en chiffres, par exemple 15000.', true);
        return envoyer({ p_motif: v.motif || null, p_montant: m ? Number(m) : null });
      });
    });
  };
  // Boîte de confirmation.
  A.confirmer = function (titre, texte, ok) {
    return new Promise(function (resolve) {
      var fond = document.createElement('div');
      fond.className = 'modal-fond';
      fond.innerHTML = '<div class="modal" role="dialog" aria-modal="true" aria-label="' + A.esc(titre) + '"><h2>' + A.esc(titre) + '</h2><p>' + A.esc(texte) + '</p><div class="modal-btn"><button type="button" class="btn" data-r="0">Annuler</button><button type="button" class="btn or" data-r="1">' + A.esc(ok || 'Confirmer') + '</button></div></div>';
      var fin = function (v) { fond.remove(); resolve(v); };
      fond.addEventListener('click', function (e) { var b = e.target.closest('button[data-r]'); if (b) fin(b.dataset.r === '1'); else if (e.target === fond) fin(false); });
      document.addEventListener('keydown', function esc(e) { if (e.key === 'Escape') { document.removeEventListener('keydown', esc); if (fond.isConnected) fin(false); } });
      document.body.appendChild(fond);
      fond.querySelector('[data-r="1"]').focus();
    });
  };
  // Fenêtre de saisie : champs [{id,label,valeur,type}] -> promesse d'un objet (ou null).
  A.formulaire = function (titre, champs, ok) {
    return new Promise(function (resolve) {
      var fond = document.createElement('div');
      fond.className = 'modal-fond';
      fond.innerHTML = '<form class="modal" role="dialog" aria-modal="true" aria-label="' + A.esc(titre) + '"><h2>' + A.esc(titre) + '</h2>' + champs.map(function (c) { if (c.info) return '<p class="info-f">' + A.esc(c.info).replace(/\n/g, '<br>') + '</p>'; if (c.options) return '<label class="ch">' + A.esc(c.label) + '<select id="mf-' + c.id + '" class="sel">' + c.options.map(function (o) { return '<option value="' + A.esc(o[0]) + '"' + (o[0] === c.valeur ? ' selected' : '') + '>' + A.esc(o[1]) + '</option>'; }).join('') + '</select></label>'; return '<label class="ch">' + A.esc(c.label) + '<input id="mf-' + c.id + '" type="' + (c.type || 'text') + '"' + (c.type === 'password' ? ' autocomplete="new-password"' : '') + ' value="' + A.esc(c.valeur == null ? '' : c.valeur) + '"' + (c.aide ? ' placeholder="' + A.esc(c.aide) + '"' : '') + '></label>'; }).join('') + '<div class="modal-btn"><button type="button" class="btn" data-r="0">Annuler</button><button type="submit" class="btn or">' + A.esc(ok || 'Enregistrer') + '</button></div></form>';
      var fin = function (v) { fond.remove(); resolve(v); };
      fond.addEventListener('click', function (e) { var b = e.target.closest('button[data-r="0"]'); if (b || e.target === fond) fin(null); });
      fond.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); var o = {}; champs.forEach(function (c) { if (c.info) return; var v = document.getElementById('mf-' + c.id).value; o[c.id] = c.type === 'password' ? v : v.trim(); }); fin(o); });
      document.body.appendChild(fond);
      fond.querySelector('input').focus();
    });
  };
  A.solde = function (calc) {
    var z = document.getElementById('solde-mois'); if (!z) return;
    var b = z.querySelector('b'), plus = z.querySelector('.plus'), courant = null;
    var reduit = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    function fmt(n) { return A.f(n) + ' F CFA'; }
    function anime(de, vers) {
      if (reduit) { b.textContent = fmt(vers); return; }
      var t0 = performance.now(), d = 1100;
      (function pas(t) { var k = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - k, 3); b.textContent = fmt(Math.round(de + (vers - de) * e)); if (k < 1) requestAnimationFrame(pas); })(t0);
    }
    function maj() {
      calc().then(function (n) {
        if (n == null) return;
        if (courant === null) anime(0, n);
        else if (n !== courant) {
          anime(courant, n);
          if (n > courant && plus) { plus.textContent = '+' + A.f(n - courant) + ' F'; z.classList.remove('monte'); void z.offsetWidth; z.classList.add('monte'); }
        }
        courant = n;
      }).catch(function () { if (courant === null) b.textContent = '—'; });
    }
    maj(); setInterval(maj, 60000);
  };
  A.message = function (zone, texte, erreur) {
    var e = zone.querySelector('.msg-zone');
    if (!e) { e = document.createElement('div'); e.className = 'msg-zone'; e.setAttribute('role', 'status'); zone.prepend(e); }
    e.innerHTML = texte ? '<div class="' + (erreur ? 'erreur' : 'ok') + '">' + A.esc(texte) + '</div>' : '';
  };
  // Onglets : defs = [{id, label, rendu: function(zone)}]
  A.onglets = function (conteneur, defs) {
    var actif = (location.hash || '').slice(1);
    if (!defs.some(function (d) { return d.id === actif; })) actif = defs[0].id;
    conteneur.innerHTML = '<div class="onglets-esp" role="tablist">' + defs.map(function (d) { return '<button type="button" role="tab" id="tab-' + d.id + '" data-id="' + d.id + '">' + A.esc(d.label) + '</button>'; }).join('') + '</div><div id="zone-onglet" role="tabpanel"></div>';
    var zone = conteneur.querySelector('#zone-onglet');
    var montrer = function (id) {
      actif = id;
      history.replaceState(null, '', '#' + id);
      defs.forEach(function (d) { var b = conteneur.querySelector('#tab-' + d.id); b.setAttribute('aria-selected', String(d.id === id)); });
      if (typeof SUIVI !== 'undefined' && SUIVI[id]) { marquerVu(id); }
      zone.innerHTML = '<p class="vide">Chargement…</p>';
      var d = defs.filter(function (x) { return x.id === id; })[0];
      Promise.resolve(d.rendu(zone)).catch(function () { zone.innerHTML = '<p class="vide">Impossible de charger cette section pour le moment.</p>'; });
    };
    // Pastilles rouges : nouveautés depuis la dernière ouverture de l'onglet.
    var SUIVI = {
      reservations: ['Réservations', '/rest/v1/reservations?created_at=gt.{vu}&statut=in.(en_attente,payee)&select=id&limit=100'],
      appels: ['Appels', '/rest/v1/appels?created_at=gt.{vu}&select=id&limit=100'],
      finances: ['Finances', '/rest/v1/reservations?statut=eq.payee&paye_at=gt.{vu}&select=id&limit=100']
    };
    var cleVu = function (id) { return 'aom_vu_' + id + '_' + (A.s && A.s.id); };
    var lireVu = function (id) { try { return localStorage.getItem(cleVu(id)); } catch (x) { return null; } };
    var ecrireVu = function (id) { try { localStorage.setItem(cleVu(id), new Date().toISOString()); } catch (x) {} };
    var marquerVu = function (id) { ecrireVu(id); poser(id, 0); };
    var poser = function (id, n) {
      var b = conteneur.querySelector('#tab-' + id); if (!b) return;
      var p = b.querySelector('.nb');
      if (n > 0) { if (!p) { p = document.createElement('span'); p.className = 'nb'; b.appendChild(p); } p.textContent = n > 9 ? '9+' : String(n); b.setAttribute('aria-label', SUIVI[id][0] + ', ' + n + ' nouveau' + (n > 1 ? 'x' : '')); }
      else if (p) { p.remove(); b.removeAttribute('aria-label'); }
    };
    var compter = function () {
      Object.keys(SUIVI).forEach(function (id) {
        if (!conteneur.querySelector('#tab-' + id) || actif === id) return;
        var vu = lireVu(id);
        if (!vu) { ecrireVu(id); return; }
        A.get(SUIVI[id][1].replace('{vu}', encodeURIComponent(vu))).then(function (l) { if (l) poser(id, l.length); });
      });
    };
    compter();
    setInterval(compter, 60000);
    A.recharger = function () { montrer(actif); };
    conteneur.querySelector('.onglets-esp').addEventListener('click', function (e) { var b = e.target.closest('button[data-id]'); if (b) montrer(b.dataset.id); });
    montrer(actif);
  };
  // Démarrage : vérifie la connexion et le rôle, puis lance la page.
  A.demarrer = function (titre, rolesOk, lancer) {
    A.sessionValide().then(function (s) {
      if (!s) return A.refus(titre, 'Connecte-toi pour voir cette page.', true);
      A.s = s;
      return A.get('/rest/v1/profiles?id=eq.' + encodeURIComponent(s.id) + '&select=role,nom,prenom,numero').then(function (p) {
        var moi = p && p[0];
        if (moi) { try { localStorage.setItem('aom_role', moi.role); localStorage.setItem('aom_nom', [moi.prenom, moi.nom].filter(Boolean).join(' ')); if (moi.numero) localStorage.setItem('aom_num', 'AOM-' + String(moi.numero).padStart(5, '0')); } catch (x) {} }
        if (!moi || rolesOk.indexOf(moi.role) < 0) return A.refus(titre, 'Cette page n\'est pas accessible avec ton compte.', true);
        A.moi = moi; A.moi.id = s.id;
        return lancer(moi);
      });
    });
  };
  A.reserves = function () { return A.appel('/rest/v1/rpc/apparts_reserves', { method: 'POST', body: '{}' }, A.s.access).then(function (r) { return r.ok && Array.isArray(r.corps) ? r.corps.map(String) : []; }); };
  A.photo = function (a) { var l = (a.photos || []).filter(function (p) { return String(p).indexOf(URL_SB + '/storage/') === 0; }); return l[0] || ''; };
})();
