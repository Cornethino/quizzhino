// Accès aux comptes et à la base Supabase. Sans réglages dans config.js, le jeu fonctionne seul, sans compte ni ligue.
const Serveur = (() => {
  const { url, cle } = window.CONFIG || {}, actif = !!(url && cle && window.supabase);
  const sb = actif && supabase.createClient(url, cle, { auth: { storageKey: 'quiz-session', detectSessionInUrl: false } });
  const MESSAGES = {
    user_already_exists: 'Un compte existe déjà avec cette adresse. Connectez-vous.', email_exists: 'Un compte existe déjà avec cette adresse. Connectez-vous.',
    invalid_credentials: 'Adresse ou mot de passe incorrect.', weak_password: 'Ce mot de passe est trop simple. Choisissez-en un plus long.',
    email_address_invalid: 'Cette adresse e-mail n\'est pas acceptée.', validation_failed: 'Vérifiez l\'adresse e-mail.',
    over_request_rate_limit: 'Trop d\'essais. Patientez quelques minutes.', over_email_send_rate_limit: 'Trop d\'inscriptions en même temps. Réessayez dans une heure.',
    email_not_confirmed: 'Confirmez d\'abord votre adresse avec le lien reçu par e-mail.', signup_disabled: 'Les inscriptions sont fermées pour le moment.',
    ligue_inconnue: 'Aucune ligue ne porte ce code. Vérifiez-le avec votre ami.', ligue_pleine: 'Cette ligue est complète : elle compte déjà 50 joueurs.',
    trop_de_ligues: 'Vous participez déjà à 10 ligues. Quittez-en une pour continuer.', pseudo_vide: 'Choisissez d\'abord un pseudo.', exclu: 'Vous avez été retiré de cette ligue par son chef.',
    defi_ferme: 'Ce défi est terminé.', defi_invalide: 'Ce défi ne peut pas être lancé. Rechargez la page et réessayez.', trop_de_defis: 'Vous avez déjà lancé 20 défis aujourd\'hui. Revenez demain.',
    trop_de_mots: 'Vous avez envoyé beaucoup de mots aujourd\'hui. Revenez demain.', reserve_au_chef: 'Seul le chef de la ligue peut faire cela.', nom_vide: 'Donnez un nom à la ligue.',
    salle_fermee: 'Cette salle est fermée : le match a commencé ou l\'hôte est parti.', salle_pleine: 'Cette salle est complète : huit joueurs y sont déjà.', seul: 'Il faut être au moins deux pour lancer le match.', reserve_a_l_hote: 'Seul l\'hôte de la salle peut lancer le match.',
    trop_d_essais: 'Vous avez déjà envoyé beaucoup d\'essais. Réessayez dans une heure.', adresse_refusee: 'Ce navigateur utilise un service de notifications que le jeu ne connaît pas. Essayez avec Chrome, Firefox, Edge ou Safari.',
    PGRST202: 'Cette nouveauté arrive bientôt. Réessayez dans quelques minutes.'
  };
  const lire = ({ data, error }) => { if (error) throw error; return data; };
  const rpc = async (nom, args) => lire(await sb.rpc(nom, args));
  // Message à afficher au joueur pour une erreur donnée
  const expliquer = x => MESSAGES[x?.code] || MESSAGES[x?.message] || (navigator.onLine === false || /fetch|network/i.test(x?.message) ? 'Pas de connexion. Réessayez dans un moment.' : 'Le serveur n\'a pas répondu comme prévu. Réessayez dans un moment.');
  return {
    actif, expliquer,
    // Joueur connecté { id, email }, ou null
    joueur: async () => { const u = lire(await sb.auth.getSession()).session?.user; return u ? { id: u.id, email: u.email } : null; },
    inscrire: async (email, password) => { const d = lire(await sb.auth.signUp({ email, password })); if (!d.session) throw { code: 'email_not_confirmed' }; return { id: d.user.id, email: d.user.email }; },
    connecter: async (email, password) => { const { user: u } = lire(await sb.auth.signInWithPassword({ email, password })); return { id: u.id, email: u.email }; },
    deconnecter: () => sb.auth.signOut({ scope: 'local' }),
    supprimer: async () => { await rpc('supprimer_compte'); await sb.auth.signOut({ scope: 'local' }); },
    versionProgres: async id => lire(await sb.from('progres').select('maj').eq('joueur', id).maybeSingle())?.maj,
    lireProgres: async id => lire(await sb.from('progres').select('etat,maj').eq('joueur', id).maybeSingle()),
    ecrireProgres: async (id, etat) => lire(await sb.from('progres').upsert({ joueur: id, etat }).select('maj').single()).maj,
    envoyerParties: parties => rpc('envoyer_parties', { parties }),
    profil: (pseudo, ballon, badges) => rpc('enregistrer_profil', { pseudo, ballon, badges }),
    creerLigue: nom => rpc('creer_ligue', { nom }), rejoindreLigue: code => rpc('rejoindre_ligue', { code }), quitterLigue: code => rpc('quitter_ligue', { code }),
    mesLigues: semaine => rpc('mes_ligues', { semaine }),
    equiper: deco => rpc('equiper', { deco }), pageLigue: (code, jour) => rpc('page_ligue', { code, jour }), attente: () => rpc('defis_en_attente'),
    lancerDefi: d => rpc('lancer_defi', d), repondreDefi: (defi, reponses, duree) => rpc('repondre_defi', { defi, reponses, duree }), jouerEpreuve: (jour, reponses, duree) => rpc('jouer_epreuve', { jour, reponses, duree }),
    mesDirects: () => rpc('mes_directs'), creerDirect: d => rpc('creer_direct', d), rejoindreDirect: direct => rpc('rejoindre_direct', { direct }), lancerDirect: direct => rpc('lancer_direct', { direct }), suivreDirect: direct => rpc('suivre_direct', { direct }),
    repondreDirect: (direct, etape, ok) => rpc('repondre_direct', { direct, etape, ok }), quitterDirect: direct => rpc('quitter_direct', { direct }), reagirDirect: (direct, geste) => rpc('reagir_direct', { direct, geste }),
    mesNotifs: () => rpc('mes_notifs'), abonner: (adresse, p256dh, auth, fuseau) => rpc('abonner', { adresse, p256dh, auth, fuseau }), desabonner: adresse => rpc('desabonner', { adresse }), reglerNotifs: (direct, defi, mot, serie) => rpc('regler_notifs', { direct, defi, mot, serie }), noterSerie: (fait, jours) => rpc('noter_serie', { fait, jours }), essayerNotif: () => rpc('essayer_notif'),
    envoyerMot: (code, cible, mot) => rpc('envoyer_mot', { code, cible, mot }), renommerLigue: (code, nom) => rpc('renommer_ligue', { code, nom }), exclure: (code, joueur) => rpc('exclure_membre', { code, joueur })
  };
})();
