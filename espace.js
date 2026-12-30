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
  // Réservation inscrite par le gérant pour un client venu par WhatsApp : qui l'a inscrite, et le prix affiché s'il est différent.
  A.detailWa = function (r) {
    if (r.origine !== 'whatsapp') return '';
    return '<br><small>WhatsApp · inscrite par ' + A.esc(r.inscrite_par_nom || 'un gérant') + (r.montant_normal != null && r.montant_normal !== r.montant ? '<br>Prix affiché : ' + A.f(r.montant_normal) + ' F' : '') + '</small>';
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
  // « Ajouter une réservation WhatsApp » : le client a déjà payé, le numéro de transaction est obligatoire.
  var FORMULES = [['6h', 'Passage 6 h', 'prix_6h'], ['24h', '24 heures', 'prix'], ['semaine', 'Semaine', 'prix_semaine'], ['mois', 'Mois', 'prix_mois']];
  A.ajouterWhatsApp = async function (zone, apparts) {
    var a = apparts[0];
    if (!a) return A.message(zone, 'Aucun appartement ne t\'est attribué pour le moment.', true);
    if (apparts.length > 1) {
      var c = await A.formulaire('Réservation WhatsApp', [{ id: 'ap', label: 'Appartement', options: apparts.map(function (x) { return [x.id, x.titre]; }) }], 'Continuer');
      if (!c) return;
      a = apparts.filter(function (x) { return x.id === c.ap; })[0];
    }
    var deux = function (n) { return String(n).padStart(2, '0'); };
    var d = new Date();
    var formules = FORMULES.filter(function (x) { return a[x[2]] != null; });
    var v = { nom: '', tel: '', formule: a.prix != null ? '24h' : formules[0][0], qte: '1', jour: d.getFullYear() + '-' + deux(d.getMonth() + 1) + '-' + deux(d.getDate()), heure: deux(d.getHours()) + ':' + deux(d.getMinutes()), moyen: 'wave', montant: '', ref: '' };
    var erreur = '';
    for (;;) {
      // En cas d'erreur, la fenêtre se rouvre avec ce qui était déjà écrit.
      var s = await A.formulaire('Réservation WhatsApp', [
        { info: (erreur ? '⚠ ' + erreur + '\n' : '') + a.titre + '\nPour un client qui a déjà payé. Le propriétaire verra la vente, le numéro de transaction et ton nom.' },
        { id: 'nom', label: 'Nom du client', aide: 'Ex. Awa Diallo', valeur: v.nom },
        { id: 'tel', label: 'Numéro WhatsApp du client', type: 'tel', aide: 'Ex. 76 12 34 56', valeur: v.tel },
        { id: 'formule', label: 'Formule', valeur: v.formule, options: formules.map(function (x) { return [x[0], x[1] + ' · ' + A.f(a[x[2]]) + ' F']; }) },
        { id: 'qte', label: 'Combien de fois (ex. 3 pour 3 × 24 h)', type: 'number', valeur: v.qte },
        { id: 'jour', label: 'Jour d\'arrivée', type: 'date', valeur: v.jour },
        { id: 'heure', label: 'Heure d\'arrivée', type: 'time', valeur: v.heure },
        { id: 'moyen', label: 'Payé avec', valeur: v.moyen, options: [['wave', 'Wave'], ['orange_money', 'Orange Money']] },
        { id: 'montant', label: 'Montant reçu (F), seulement si différent du prix affiché', aide: 'Vide = prix affiché', valeur: v.montant },
        { id: 'ref', label: 'Numéro de transaction', aide: 'Dans Wave ou le SMS Orange Money', valeur: v.ref }
      ], 'Continuer');
      if (!s) return;
      v = s;
      var qte = Number(v.qte), chiffres = v.montant.replace(/[\s.]/g, ''), debut = new Date(v.jour + 'T' + v.heure);
      erreur = !v.nom ? 'Écris le nom du client.' : !v.tel ? 'Écris le numéro WhatsApp du client.' : !/^\d{1,2}$/.test(v.qte) || qte < 1 ? 'Écris la durée en chiffres, par exemple 1.'
        : isNaN(debut) ? 'Choisis le jour et l\'heure d\'arrivée.' : chiffres && !/^\d{1,9}$/.test(chiffres) ? 'Écris le montant en chiffres, par exemple 25000.' : !v.ref ? 'Écris le numéro de transaction.' : '';
      if (erreur) continue;
      var f = formules.filter(function (x) { return x[0] === v.formule; })[0];
      var normal = a[f[2]] * qte, paye = chiffres ? Number(chiffres) : normal;
      var ok = await A.confirmer('Ajouter cette réservation ?', a.titre + '\n' + v.nom + ' · ' + v.tel + '\n' + (qte > 1 ? qte + ' × ' : '') + f[1] + ', arrivée ' + A.date(debut) + '\n' + A.f(paye) + ' F reçus par ' + A.moyen(v) + ', n° ' + v.ref
        + (paye !== normal ? '\nPrix affiché : ' + A.f(normal) + ' F. Le propriétaire verra la différence.' : '') + '\nVérifie bien : tu ne pourras plus la modifier.', 'Oui, ajouter');
      if (!ok) continue;
      var r = await A.rpc('ajouter_reservation_whatsapp', { p_appart: a.id, p_client_nom: v.nom, p_client_tel: v.tel, p_formule: v.formule, p_quantite: qte, p_debut: debut.toISOString(), p_moyen: v.moyen, p_reference: v.ref, p_montant: paye });
      if (r.ok) {
        A.recharger('Réservation ajoutée' + (a.proprietaire_id ? ', le propriétaire est prévenu' : '') + '. Envoie maintenant son reçu au client avec « Envoyer le reçu ».');
        return;
      }
      erreur = (r.corps && r.corps.message) || A.erreurTexte(r);
    }
  };
  // Boutons d'une réservation WhatsApp payée et pas terminée : arrivée du client, et reçu à lui envoyer (il n'a pas de compte).
  A.actionsWa = function (r, a, position) {
    if (r.origine !== 'whatsapp' || r.statut !== 'payee' || new Date(r.fin) <= new Date()) return '';
    var tel = String(r.client_tel || '').replace(/\D/g, '').replace(/^00/, ''); if (tel.length === 8) tel = '223' + tel;
    var texte = ['Reçu Appart\'O Mali n° ' + A.numResa(r.numero), a ? [a.titre, a.quartier].filter(Boolean).join(', ') : '', 'Arrivée : ' + A.date(r.debut), 'Départ : ' + A.date(r.fin), 'Payé : ' + A.f(r.montant) + ' F, ' + A.moyen(r) + ' n° ' + (r.reference_paiement || ''),
      position && position.adresse ? 'Adresse : ' + position.adresse : '', position && position.latitude != null ? 'Itinéraire : https://www.google.com/maps/dir/?api=1&destination=' + position.latitude + ',' + position.longitude : ''].filter(Boolean).join('\n');
    return (r.arrivee_at ? '' : '<button type="button" class="btn plein-vert petit" data-wa="arrive" data-id="' + r.id + '">Client arrivé</button> ')
      + '<a class="btn contour petit" target="_blank" rel="noopener" href="https://wa.me/' + tel + '?text=' + A.esc(encodeURIComponent(texte)) + '">Envoyer le reçu</a>';
  };
  A.positions = function (resas) {
    var ids = resas.filter(function (r) { return r.origine === 'whatsapp'; }).map(function (r) { return r.appartement_id; }).filter(function (x, i, l) { return l.indexOf(x) === i; });
    return ids.length ? A.get('/rest/v1/appartement_positions?appartement_id=in.(' + ids.join(',') + ')&select=appartement_id,adresse,latitude,longitude').then(function (l) { return Object.fromEntries((l || []).map(function (p) { return [p.appartement_id, p]; })); }) : Promise.resolve({});
  };
  A.clientArrive = async function (zone, r) {
    if (!(await A.confirmer('Le client est arrivé ?', (r.client_nom || 'Le client') + ' est dans l\'appartement. Il sera marqué « Occupé » et le propriétaire le verra.', 'Oui, il est arrivé'))) return;
    var x = await A.rpc('arrivee_whatsapp', { p_resa: r.id });
    return x.ok ? A.recharger() : A.message(zone, (x.corps && x.corps.message) || A.erreurTexte(x), true);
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
      (fond.querySelector('input') || fond.querySelector('select')).focus();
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
    var montrer = function (id, info) {
      actif = id;
      history.replaceState(null, '', '#' + id);
      defs.forEach(function (d) { var b = conteneur.querySelector('#tab-' + d.id); b.setAttribute('aria-selected', String(d.id === id)); });
      if (typeof SUIVI !== 'undefined' && SUIVI[id]) { marquerVu(id); }
      zone.innerHTML = '<p class="vide">Chargement…</p>';
      var d = defs.filter(function (x) { return x.id === id; })[0];
      Promise.resolve(d.rendu(zone)).then(function () { if (info) A.message(zone, info); }).catch(function () { zone.innerHTML = '<p class="vide">Impossible de charger cette section pour le moment.</p>'; });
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
    A.recharger = function (info) { montrer(actif, info); };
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
