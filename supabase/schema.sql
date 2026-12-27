-- Quiz du jour : base de données (comptes, sauvegarde de la progression, ligue entre amis).
-- À coller en entier dans Supabase, SQL Editor, puis « Run ». Peut être relancé sans rien effacer.
--
-- Principe : un joueur ne lit et n'écrit directement que sa propre progression.
-- Tout ce qui touche à la ligue passe par les fonctions ci-dessous, qui recalculent les kilomètres
-- à partir des réponses et ne montrent que les membres d'une ligue commune.

begin;

-- ---- Tables ----
create table if not exists public.progres (
  joueur uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  etat jsonb not null check (octet_length(etat::text) < 2000000),
  maj timestamptz not null default clock_timestamp()
);
create table if not exists public.profils (
  id uuid primary key references auth.users (id) on delete cascade,
  pseudo text not null check (char_length(pseudo) between 1 and 20),
  ballon smallint not null default 0,
  badges smallint not null default 0
);
create table if not exists public.ligues (
  code text primary key check (code ~ '^[A-HJ-NP-Z2-9]{6}$'),
  nom text not null check (char_length(nom) between 1 and 30),
  cree timestamptz not null default now()
);
create table if not exists public.membres (
  code text not null references public.ligues (code) on delete cascade,
  joueur uuid not null references public.profils (id) on delete cascade,
  primary key (code, joueur)
);
create index if not exists membres_joueur on public.membres (joueur);
create table if not exists public.parties (
  joueur uuid not null references auth.users (id) on delete cascade,
  id uuid not null,
  jour int not null, -- nombre de jours depuis le 1er janvier 1970, dans le fuseau du joueur
  km int not null,
  primary key (joueur, id)
);
create index if not exists parties_jour on public.parties (joueur, jour);

-- Ajouts à la ligue. Les colonnes et les tables existantes sont conservées.
alter table public.profils drop constraint if exists profils_ballon_check, drop constraint if exists profils_badges_check;
alter table public.profils add constraint profils_ballon_check check (ballon between 0 and 60), add constraint profils_badges_check check (badges between 0 and 200);
alter table public.profils add column if not exists deco jsonb not null default '{}' check (octet_length(deco::text) < 300); -- équipement du ballon, grade, série
do $$ begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'membres' and column_name = 'depuis') then
    alter table public.membres add column depuis timestamptz not null default clock_timestamp();
    update public.membres m set depuis = l.cree from public.ligues l where l.code = m.code;
  end if;
end $$;
create table if not exists public.exclus (
  code text not null references public.ligues (code) on delete cascade,
  joueur uuid not null references public.profils (id) on delete cascade,
  primary key (code, joueur)
);
create index if not exists exclus_joueur on public.exclus (joueur);
-- Défi : les mêmes questions pour un ami (cible) ou pour toute la ligue (cible vide).
create table if not exists public.defis (
  id uuid primary key default gen_random_uuid(),
  code text not null references public.ligues (code) on delete cascade,
  auteur uuid not null references public.profils (id) on delete cascade,
  cible uuid references public.profils (id) on delete cascade,
  theme text not null check (theme ~ '^[a-z]{2,10}$'),
  niveau smallint not null check (niveau between 1 and 4),
  graine text not null check (graine ~ '^[a-z0-9]{1,30}$'),
  questions jsonb not null check (jsonb_typeof(questions) = 'array' and octet_length(questions::text) < 1000),
  cree timestamptz not null default clock_timestamp()
);
create index if not exists defis_code on public.defis (code, cree);
create index if not exists defis_auteur on public.defis (auteur);
create index if not exists defis_cible on public.defis (cible);
create table if not exists public.resultats (
  defi uuid not null references public.defis (id) on delete cascade,
  joueur uuid not null references public.profils (id) on delete cascade,
  bonnes smallint not null, duree int not null, -- durée en millisecondes
  cree timestamptz not null default clock_timestamp(),
  primary key (defi, joueur)
);
create index if not exists resultats_joueur on public.resultats (joueur);
-- Épreuve du jour : dix questions identiques pour tout le monde, un seul essai.
create table if not exists public.epreuves (
  joueur uuid not null references public.profils (id) on delete cascade,
  jour int not null, bonnes smallint not null, duree int not null,
  primary key (joueur, jour)
);
-- Petits mots tout faits : seul leur numéro circule, aucun texte libre.
create table if not exists public.mots (
  id bigint generated always as identity primary key,
  code text not null references public.ligues (code) on delete cascade,
  joueur uuid not null references public.profils (id) on delete cascade,
  cible uuid references public.profils (id) on delete cascade,
  mot smallint not null check (mot between 0 and 99),
  cree timestamptz not null default clock_timestamp()
);
create index if not exists mots_code on public.mots (code, cree);
create index if not exists mots_joueur on public.mots (joueur);
create index if not exists mots_cible on public.mots (cible);
-- Classements des semaines closes, gardés après l'effacement des parties.
create table if not exists public.palmares (
  code text not null references public.ligues (code) on delete cascade,
  semaine int not null,
  joueur uuid not null references public.profils (id) on delete cascade,
  km int not null, rang smallint not null,
  primary key (code, semaine, joueur)
);
create index if not exists palmares_joueur on public.palmares (joueur);

-- ---- Droits : tout est fermé, sauf la progression de chacun ----
alter table public.progres enable row level security;
alter table public.profils enable row level security;
alter table public.ligues enable row level security;
alter table public.membres enable row level security;
alter table public.parties enable row level security;
alter table public.exclus enable row level security;
alter table public.defis enable row level security;
alter table public.resultats enable row level security;
alter table public.epreuves enable row level security;
alter table public.mots enable row level security;
alter table public.palmares enable row level security;
revoke all on public.progres, public.profils, public.ligues, public.membres, public.parties, public.exclus, public.defis, public.resultats,
  public.epreuves, public.mots, public.palmares from public, anon, authenticated;
grant select, insert, update on public.progres to authenticated;
drop policy if exists "chacun la sienne" on public.progres;
create policy "chacun la sienne" on public.progres for all to authenticated
  using (joueur = (select auth.uid())) with check (joueur = (select auth.uid()));

create or replace function public.dater_progres() returns trigger language plpgsql set search_path = '' as $$
begin new.maj := clock_timestamp(); return new; end $$;
drop trigger if exists dater on public.progres;
create trigger dater before insert or update on public.progres for each row execute function public.dater_progres();

-- Une ligue sans membre disparaît.
create or replace function public.fermer_ligue_vide() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.ligues l where l.code = old.code and not exists (select 1 from public.membres m where m.code = old.code);
  return null;
end $$;
drop trigger if exists fermer on public.membres;
create trigger fermer after delete on public.membres for each row execute function public.fermer_ligue_vide();

-- ---- Règles du jeu : mêmes gains que dans public/moteur.js ----
create or replace function public.km_partie(niveau int, vent boolean, reponses jsonb) returns int language plpgsql immutable set search_path = '' as $$
declare r jsonb; suite int := 0; total int := 0; bonnes int := 0;
begin
  for r in select value from jsonb_array_elements(reponses) loop
    if r = '1'::jsonb then
      suite := suite + 1; bonnes := bonnes + 1;
      total := total + niveau * 10 * (case when vent then 2 else 1 end) + least(25, greatest(0, suite - 2) * 5);
    else suite := 0; end if;
  end loop;
  if bonnes >= 10 and bonnes = jsonb_array_length(reponses) then total := total + 100; end if;
  return total;
end $$;

create or replace function public.exiger_joueur() returns uuid language plpgsql stable set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'non_connecte'; end if;
  return auth.uid();
end $$;

-- ---- Fonctions appelées par le jeu ----
-- Reçoit des parties terminées : [{ id, jour, niveau, vent, reponses: [1, 0, …] }]. Une partie déjà reçue est ignorée.
create or replace function public.envoyer_parties(parties jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare moi uuid := public.exiger_joueur(); p jsonb; j int; n int; auj int := (now() at time zone 'utc')::date - date '1970-01-01';
begin
  if jsonb_typeof(parties) <> 'array' or jsonb_array_length(parties) > 200 then raise exception 'parties_invalides'; end if;
  perform pg_advisory_xact_lock(hashtextextended(moi::text, 0));
  for p in select value from jsonb_array_elements(parties) loop
    begin
      j := (p ->> 'jour')::int; n := (p ->> 'niveau')::int;
      -- Une partie jouée hors connexion est acceptée pendant trois jours.
      continue when j is null or n is null or n not between 1 and 4
        or j < auj - 3 or j > (now() at time zone 'utc' + interval '14 hours')::date - date '1970-01-01'
        or jsonb_typeof(p -> 'reponses') is distinct from 'array'
        or jsonb_array_length(p -> 'reponses') not between 1 and 20
        or (select count(*) from public.parties x where x.joueur = moi and x.jour = j) >= 200;
      insert into public.parties (joueur, id, jour, km)
        values (moi, (p ->> 'id')::uuid, j, public.km_partie(n, coalesce((p ->> 'vent')::boolean, false), p -> 'reponses'))
        on conflict do nothing;
    exception when data_exception or not_null_violation then null; -- partie illisible : ignorée, pour ne pas bloquer les suivantes
    end;
  end loop;
  delete from public.parties x where x.joueur = moi and x.jour < auj - 60;
end $$;

create or replace function public.enregistrer_profil(pseudo text, ballon int, badges int) returns void language plpgsql security definer set search_path = '' as $$
declare moi uuid := public.exiger_joueur(); nom text := left(btrim(regexp_replace(pseudo, '\s+', ' ', 'g')), 20);
begin
  if coalesce(nom, '') = '' then raise exception 'pseudo_vide'; end if;
  insert into public.profils as x (id, pseudo, ballon, badges) values (moi, nom, ballon, badges)
    on conflict (id) do update set pseudo = excluded.pseudo, ballon = excluded.ballon, badges = excluded.badges;
end $$;

create or replace function public.rejoindre_ligue(code text) returns void language plpgsql security definer set search_path = '' as $$
declare moi uuid := public.exiger_joueur(); c text := code;
begin
  perform 1 from public.ligues l where l.code = c for update;
  if not found then raise exception 'ligue_inconnue'; end if;
  if exists (select 1 from public.membres m where m.code = c and m.joueur = moi) then return; end if;
  if exists (select 1 from public.exclus x where x.code = c and x.joueur = moi) then raise exception 'exclu'; end if;
  if (select count(*) from public.membres m where m.code = c) >= 50 then raise exception 'ligue_pleine'; end if;
  if (select count(*) from public.membres m where m.joueur = moi) >= 10 then raise exception 'trop_de_ligues'; end if;
  insert into public.membres (code, joueur) values (c, moi);
end $$;

create or replace function public.creer_ligue(nom text) returns text language plpgsql security definer set search_path = '' as $$
declare moi uuid := public.exiger_joueur(); c text; o bytea; n text := left(btrim(regexp_replace(nom, '\s+', ' ', 'g')), 30);
begin
  if coalesce(n, '') = '' then raise exception 'nom_vide'; end if;
  loop
    o := decode(replace(gen_random_uuid()::text, '-', ''), 'hex'); -- les octets 0 à 5 sont entièrement aléatoires
    select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', get_byte(o, i) % 32 + 1, 1), '') into c from generate_series(0, 5) i;
    exit when not exists (select 1 from public.ligues l where l.code = c);
  end loop;
  insert into public.ligues (code, nom) values (c, n);
  perform public.rejoindre_ligue(c);
  return c;
end $$;

create or replace function public.quitter_ligue(code text) returns void language plpgsql security definer set search_path = '' as $$
declare moi uuid := public.exiger_joueur(); c text := code;
begin delete from public.membres m where m.code = c and m.joueur = moi; end $$;

-- Ma fiche et celles des membres de mes ligues, au format attendu par public/ligue.js.
-- Seules les ligues communes apparaissent. Au plus 3 000 km comptent par jour.
create or replace function public.mes_ligues(semaine int) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare moi uuid := public.exiger_joueur();
begin
  return (
    with miennes as (select l.code, l.nom from public.membres m join public.ligues l using (code) where m.joueur = moi),
    vus as (select m.joueur, jsonb_agg(m.code order by m.code) l, jsonb_object_agg(m.code, x.nom) c from public.membres m join miennes x using (code) group by m.joueur),
    jours as (select p.joueur, p.jour, least(3000, sum(p.km)) km from public.parties p
      where p.jour between (semaine - 1) * 7 + 4 and semaine * 7 + 10 and (p.joueur = moi or p.joueur in (select v.joueur from vus v)) group by 1, 2),
    scores as (select j.joueur, sum(j.km) filter (where j.jour >= semaine * 7 + 4) s0, sum(j.km) filter (where j.jour < semaine * 7 + 4) s1 from jours j group by 1)
    select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'p', p.pseudo, 'b', p.ballon, 'n', p.badges, 'a', p.deco,
      'l', coalesce(v.l, '[]'), 'c', coalesce(v.c, '{}'),
      's', jsonb_build_object(semaine::text, coalesce(s.s0, 0), (semaine - 1)::text, coalesce(s.s1, 0)))), '[]')
    from public.profils p left join vus v on v.joueur = p.id left join scores s on s.joueur = p.id
    where p.id = moi or v.joueur is not null);
end $$;

create or replace function public.exiger_membre(c text) returns uuid language plpgsql stable security definer set search_path = '' as $$
declare moi uuid := public.exiger_joueur();
begin
  if not exists (select 1 from public.membres m where m.code = c and m.joueur = moi) then raise exception 'ligue_inconnue'; end if;
  return moi;
end $$;

-- Le chef est le plus ancien membre encore présent.
create or replace function public.chef_ligue(c text) returns uuid language sql stable set search_path = '' as $$
  select m.joueur from public.membres m where m.code = c order by m.depuis, m.joueur limit 1 $$;

-- Ce que les amis voient du joueur : équipement du ballon (couleurs comprises), grade et série de jours. Uniquement de petits nombres.
create or replace function public.equiper(deco jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare moi uuid := public.exiger_joueur();
begin
  update public.profils p set deco = coalesce((select jsonb_object_agg(k, greatest(0, least(99999, (equiper.deco ->> k)::numeric::int)))
    from unnest(array['t', 'n', 'd', 'c', 'g', 's']) k where jsonb_typeof(equiper.deco -> k) = 'number' and abs((equiper.deco ->> k)::numeric) < 1e9), '{}') where p.id = moi;
end $$;

create or replace function public.renommer_ligue(code text, nom text) returns void language plpgsql security definer set search_path = '' as $$
declare moi uuid := public.exiger_membre(code); c text := code; n text := left(btrim(regexp_replace(nom, '\s+', ' ', 'g')), 30);
begin
  if public.chef_ligue(c) <> moi then raise exception 'reserve_au_chef'; end if;
  if coalesce(n, '') = '' then raise exception 'nom_vide'; end if;
  update public.ligues l set nom = n where l.code = c;
end $$;

create or replace function public.exclure_membre(code text, joueur uuid) returns void language plpgsql security definer set search_path = '' as $$
declare moi uuid := public.exiger_membre(code); c text := code; j uuid := joueur;
begin
  if public.chef_ligue(c) <> moi or j = moi then raise exception 'reserve_au_chef'; end if;
  delete from public.membres m where m.code = c and m.joueur = j;
  if found then insert into public.exclus (code, joueur) values (c, j) on conflict do nothing; end if;
end $$;

create or replace function public.lancer_defi(code text, cible uuid, theme text, niveau int, graine text, questions jsonb) returns uuid language plpgsql security definer set search_path = '' as $$
declare moi uuid := public.exiger_membre(code); c text := code; k uuid := cible; r uuid;
begin
  if jsonb_typeof(questions) is distinct from 'array' or jsonb_array_length(questions) <> 10
    or exists (select 1 from jsonb_array_elements(questions) q where jsonb_typeof(q) <> 'string' or q #>> '{}' !~ '^[A-Za-z0-9_-]{1,40}$') then raise exception 'defi_invalide'; end if;
  if k = moi or k is not null and not exists (select 1 from public.membres m where m.code = c and m.joueur = k) then raise exception 'defi_invalide'; end if;
  perform pg_advisory_xact_lock(hashtextextended(moi::text, 1));
  if (select count(*) from public.defis d where d.auteur = moi and d.cree > now() - interval '1 day') >= 20 then raise exception 'trop_de_defis'; end if;
  insert into public.defis (code, auteur, cible, theme, niveau, graine, questions) values (c, moi, k, theme, niveau, graine, questions) returning id into r;
  delete from public.defis d where d.code = c and d.cree < now() - interval '60 days';
  perform public.notifier(case when k is null then array(select m.joueur from public.membres m where m.code = c) else array[k] end, 'defi', moi,
    (select p.pseudo from public.profils p where p.id = moi) || case when k is null then ' défie toute la ligue' else ' vous lance un défi' end, 'Dix questions, les mêmes pour vous. À vous de jouer !', '/#duels', 'defi-' || r);
  return r;
end $$;

create or replace function public.compter_bonnes(reponses jsonb) returns int language plpgsql immutable set search_path = '' as $$
begin
  if jsonb_typeof(reponses) is distinct from 'array' or jsonb_array_length(reponses) <> 10 then raise exception 'reponses_invalides'; end if;
  return (select count(*) from jsonb_array_elements(reponses) r where r = '1'::jsonb);
end $$;

-- Un défi se joue une seule fois, dans les sept jours.
create or replace function public.repondre_defi(defi uuid, reponses jsonb, duree int) returns void language plpgsql security definer set search_path = '' as $$
declare moi uuid := public.exiger_joueur(); d public.defis; autre uuid; joue boolean;
begin
  select * into d from public.defis x where x.id = defi;
  if not found or d.cree < now() - interval '7 days' or (d.cible is not null and moi not in (d.auteur, d.cible))
    or not exists (select 1 from public.membres m where m.code = d.code and m.joueur = moi) then raise exception 'defi_ferme'; end if;
  insert into public.resultats (defi, joueur, bonnes, duree) values (d.id, moi, public.compter_bonnes(reponses), greatest(1000, least(3600000, coalesce(duree, 3600000)))) on conflict do nothing;
  if not found then return; end if;
  autre := case when moi = d.auteur then d.cible else d.auteur end; -- un défi à toute la ligue ne prévient que son auteur
  if autre is null then return; end if;
  joue := exists (select 1 from public.resultats r where r.defi = d.id and r.joueur = autre);
  perform public.notifier(array[autre], 'defi', moi, (select p.pseudo from public.profils p where p.id = moi) || case when joue then ' a joué votre défi' else ' a relevé votre défi' end,
    case when joue then 'Le résultat vous attend.' else 'À votre tour : jouez pour voir le résultat.' end, '/#duels', 'defi-' || d.id);
end $$;

create or replace function public.jouer_epreuve(jour int, reponses jsonb, duree int) returns void language plpgsql security definer set search_path = '' as $$
declare moi uuid := public.exiger_joueur(); auj int := (now() at time zone 'utc')::date - date '1970-01-01';
begin
  if jour is null or jour not between auj - 1 and auj + 1 then raise exception 'defi_ferme'; end if;
  insert into public.epreuves (joueur, jour, bonnes, duree) values (moi, jouer_epreuve.jour, public.compter_bonnes(reponses), greatest(1000, least(3600000, coalesce(duree, 3600000)))) on conflict do nothing;
  delete from public.epreuves e where e.joueur = moi and e.jour < auj - 60;
end $$;

create or replace function public.envoyer_mot(code text, cible uuid, mot int) returns void language plpgsql security definer set search_path = '' as $$
declare moi uuid := public.exiger_membre(code); c text := code; k uuid := cible;
begin
  if k is not null and not exists (select 1 from public.membres m where m.code = c and m.joueur = k) then raise exception 'ligue_inconnue'; end if;
  perform pg_advisory_xact_lock(hashtextextended(moi::text, 2));
  if (select count(*) from public.mots m where m.joueur = moi and m.cree > now() - interval '1 day') >= 30 then raise exception 'trop_de_mots'; end if;
  insert into public.mots (code, joueur, cible, mot) values (c, moi, k, envoyer_mot.mot);
  delete from public.mots m where m.code = c and m.cree < now() - interval '14 days';
  perform public.notifier(case when k is null then array(select m.joueur from public.membres m where m.code = c) else array[k] end, 'mot', moi, (select p.pseudo from public.profils p where p.id = moi),
    coalesce('« ' || (array['Bravo !', 'Bien joué !', 'Je te rattrape !', 'Revanche ?', 'Attention derrière toi !', 'Bon vent !', 'On ne lâche rien !', 'Chapeau bas !', 'Réveille-toi, la course continue !', 'Trop fort !', 'C''était serré !', 'À demain !'])[envoyer_mot.mot + 1] || ' »', 'Un petit mot vous attend.'),
    '/#ligue', 'mot-' || moi, interval '1 minute'); -- mêmes textes que MOTS dans public/ligue.js
end $$;

-- Nombre de défis que des amis m'ont lancés et que je n'ai pas encore joués.
create or replace function public.defis_en_attente() returns int language sql stable security definer set search_path = '' as $$
  select count(*)::int from public.defis d join public.membres m on m.code = d.code and m.joueur = auth.uid()
  where d.cree > now() - interval '7 days' and d.auteur <> auth.uid() and (d.cible = auth.uid() or d.cible is null and m.depuis <= d.cree)
    and not exists (select 1 from public.resultats r where r.defi = d.id and r.joueur = auth.uid()) $$;

-- Tout ce qu'affiche la page d'une ligue. jour : aujourd'hui, dans le fuseau du joueur.
-- Les résultats d'un défi ou de l'épreuve du jour ne sont donnés qu'à ceux qui y ont déjà joué.
create or replace function public.page_ligue(code text, jour int) returns jsonb language plpgsql security definer set search_path = '' as $$
declare moi uuid := public.exiger_membre(code); c text := code; auj int := (now() at time zone 'utc')::date - date '1970-01-01'; j int := greatest(auj - 1, least(auj + 1, coalesce(jour, auj)));
  sem int := floor((j - 4) / 7.0); close int := floor((auj - 3 - 4) / 7.0) - 1; -- dernière semaine définitivement close : les parties tardives sont acceptées trois jours
begin
  insert into public.palmares (code, semaine, joueur, km, rang)
    select c, t.semaine, t.joueur, t.km, rank() over (partition by t.semaine order by t.km desc) from (
      select x.semaine, x.joueur, sum(x.km)::int km from (
        select floor((p.jour - 4) / 7.0)::int semaine, p.joueur, p.jour, least(3000, sum(p.km)) km
        from public.parties p join public.membres m on m.joueur = p.joueur and m.code = c
        where p.jour >= (close - 6) * 7 + 4 and p.jour < close * 7 + 11 and p.jour >= (m.depuis at time zone 'utc')::date - date '1970-01-01' - 6
        group by 1, 2, 3) x group by 1, 2 having sum(x.km) > 0) t
    where not exists (select 1 from public.palmares q where q.code = c and q.semaine = t.semaine)
    on conflict do nothing;
  return jsonb_build_object(
    'chef', public.chef_ligue(c),
    'membres', (select coalesce(jsonb_agg(jsonb_build_object('id', m.joueur, 'depuis', floor(extract(epoch from m.depuis) * 1000),
      'jours', (select jsonb_agg(k.km order by g.i) from generate_series(0, 6) g(i) left join lateral
        (select least(3000, coalesce(sum(p.km), 0)) km from public.parties p where p.joueur = m.joueur and p.jour = sem * 7 + 4 + g.i) k on true),
      'v', (select count(*) from public.palmares q where q.code = c and q.joueur = m.joueur and q.rang = 1),
      'po', (select count(*) from public.palmares q where q.code = c and q.joueur = m.joueur and q.rang <= 3),
      'hier', (select jsonb_build_array(e.bonnes, e.duree) from public.epreuves e where e.joueur = m.joueur and e.jour = j - 1),
      'jour', (select case when m.joueur = moi or exists (select 1 from public.epreuves z where z.joueur = moi and z.jour = j) then jsonb_build_array(e.bonnes, e.duree) else '[]' end
        from public.epreuves e where e.joueur = m.joueur and e.jour = j))), '[]') from public.membres m where m.code = c),
    'defis', (select coalesce(jsonb_agg(x.o order by x.cree desc), '[]') from (select d.cree, jsonb_build_object('id', d.id, 'a', d.auteur, 'c', d.cible, 't', d.theme, 'n', d.niveau, 'g', d.graine,
        'q', case when d.cree > now() - interval '7 days' then d.questions end, 'cree', floor(extract(epoch from d.cree) * 1000), 'ouvert', d.cree > now() - interval '7 days',
        'r', (select coalesce(jsonb_agg(jsonb_build_object('j', r.joueur, 'quand', floor(extract(epoch from r.cree) * 1000)) || case
            when r.joueur = moi or d.cree <= now() - interval '7 days' or exists (select 1 from public.resultats z where z.defi = d.id and z.joueur = moi)
            then jsonb_build_object('b', r.bonnes, 'd', r.duree) else '{}' end), '[]') from public.resultats r where r.defi = d.id)) o
      from public.defis d where d.code = c and d.cree > now() - interval '30 days' and (d.cible is null or moi in (d.auteur, d.cible)) order by d.cree desc limit 60) x),
    'mots', (select coalesce(jsonb_agg(x.o order by x.id desc), '[]') from (select m.id, jsonb_build_object('j', m.joueur, 'c', m.cible, 'm', m.mot, 'quand', floor(extract(epoch from m.cree) * 1000)) o
      from public.mots m where m.code = c and m.cree > now() - interval '14 days' order by m.id desc limit 30) x),
    'palmares', (select coalesce(jsonb_agg(jsonb_build_object('s', q.semaine, 'j', q.joueur, 'km', q.km, 'r', q.rang) order by q.semaine desc, q.rang), '[]')
      from public.palmares q where q.code = c and q.rang <= 3 and q.semaine > sem - 30));
end $$;

-- ---- Matchs en direct ----
-- Une salle passe par : etape -1 (attente), 0 à 9 (question en cours), 10 (fini). debut et clos bornent la question en cours.
create table if not exists public.directs (
  id uuid primary key default gen_random_uuid(),
  code text not null references public.ligues (code) on delete cascade,
  hote uuid not null references public.profils (id) on delete cascade,
  theme text not null check (theme ~ '^[a-z]{2,10}$'),
  niveau smallint not null check (niveau between 1 and 4),
  graine text not null check (graine ~ '^[a-z0-9]{1,30}$'),
  questions jsonb not null check (jsonb_typeof(questions) = 'array' and octet_length(questions::text) < 1000),
  etape smallint not null default -1,
  debut timestamptz, clos timestamptz,
  suite uuid references public.directs (id) on delete set null, -- revanche
  cree timestamptz not null default clock_timestamp()
);
create index if not exists directs_code on public.directs (code, cree);
create index if not exists directs_hote on public.directs (hote);
create index if not exists directs_suite on public.directs (suite);
create table if not exists public.direct_joueurs (
  direct uuid not null references public.directs (id) on delete cascade,
  joueur uuid not null references public.profils (id) on delete cascade,
  vu timestamptz not null default clock_timestamp(), -- dernier signe de vie : un absent ne bloque pas les autres
  geste smallint, geste_le timestamptz,
  entre timestamptz not null default clock_timestamp(),
  primary key (direct, joueur)
);
create index if not exists direct_joueurs_joueur on public.direct_joueurs (joueur);
create table if not exists public.direct_reponses (
  direct uuid not null, etape smallint not null, joueur uuid not null,
  ok boolean not null, ms int not null, points smallint not null,
  primary key (direct, etape, joueur),
  foreign key (direct, joueur) references public.direct_joueurs (direct, joueur) on delete cascade
);
create index if not exists direct_reponses_joueur on public.direct_reponses (direct, joueur);
alter table public.directs enable row level security;
alter table public.direct_joueurs enable row level security;
alter table public.direct_reponses enable row level security;
revoke all on public.directs, public.direct_joueurs, public.direct_reponses from public, anon, authenticated;

-- Fait avancer la salle selon l'heure : 15 secondes par question (et une de marge pour le réseau), puis 5 secondes pour lire la réponse.
create or replace function public.avancer_direct(d uuid) returns void language plpgsql security definer set search_path = '' as $$
declare x public.directs; t timestamptz;
begin
  select * into x from public.directs y where y.id = d for update;
  if not found or x.etape not between 0 and 9 then return; end if;
  t := clock_timestamp();
  loop
    if x.clos is null then
      if t >= x.debut + interval '16 seconds' then x.clos := x.debut + interval '16 seconds';
      elsif exists (select 1 from public.direct_reponses r where r.direct = d and r.etape = x.etape)
        and not exists (select 1 from public.direct_joueurs j where j.direct = d and j.vu > t - interval '10 seconds'
          and not exists (select 1 from public.direct_reponses r where r.direct = d and r.etape = x.etape and r.joueur = j.joueur)) then x.clos := t;
      end if;
    end if;
    exit when x.clos is null or t < x.clos + interval '5 seconds';
    x.etape := x.etape + 1; exit when x.etape > 9;
    x.debut := x.clos + interval '5 seconds'; x.clos := null;
  end loop;
  update public.directs y set etape = x.etape, debut = x.debut, clos = x.clos where y.id = d and (y.etape, y.debut, y.clos) is distinct from (x.etape, x.debut, x.clos);
end $$;

-- Vérifie que le joueur est dans la salle et dans la ligue.
create or replace function public.exiger_direct(d uuid) returns uuid language plpgsql stable security definer set search_path = '' as $$
declare moi uuid := public.exiger_joueur();
begin
  if not exists (select 1 from public.direct_joueurs j join public.directs x on x.id = j.direct join public.membres m on m.code = x.code and m.joueur = moi
    where j.direct = d and j.joueur = moi) then raise exception 'salle_fermee'; end if;
  return moi;
end $$;

-- État de la salle, demandé chaque seconde. La réponse d'un adversaire reste cachée tant que la question n'est pas close.
create or replace function public.suivre_direct(direct uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare moi uuid := public.exiger_direct(direct); d uuid := direct; x public.directs;
begin
  update public.direct_joueurs j set vu = clock_timestamp() where j.direct = d and j.joueur = moi;
  perform public.avancer_direct(d);
  select * into x from public.directs y where y.id = d;
  return jsonb_build_object('id', x.id, 'code', x.code, 'hote', x.hote, 't', x.theme, 'n', x.niveau, 'g', x.graine, 'q', x.questions, 'etape', x.etape, 'suite', x.suite,
    'now', floor(extract(epoch from clock_timestamp()) * 1000), 'debut', floor(extract(epoch from x.debut) * 1000), 'clos', floor(extract(epoch from x.clos) * 1000),
    'mes', (select coalesce(jsonb_object_agg(r.etape, r.ok::int), '{}') from public.direct_reponses r where r.direct = d and r.joueur = moi),
    'joueurs', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'p', p.pseudo, 'b', p.ballon, 'a', p.deco, 'la', j.vu > clock_timestamp() - interval '10 seconds',
        'geste', j.geste, 'gl', floor(extract(epoch from j.geste_le) * 1000), 'fait', r.joueur is not null,
        'pts', s.pts, 'bonnes', s.bonnes, 'ms', s.ms) || case when x.clos is not null and r.joueur is not null then jsonb_build_object('ok', r.ok, 'gain', r.points) else '{}' end order by j.entre, j.joueur), '[]')
      from public.direct_joueurs j join public.profils p on p.id = j.joueur
      left join public.direct_reponses r on r.direct = d and r.joueur = j.joueur and r.etape = x.etape
      cross join lateral (select coalesce(sum(v.points), 0) pts, count(*) filter (where v.ok) bonnes, coalesce(sum(v.ms), 0) ms from public.direct_reponses v
        where v.direct = d and v.joueur = j.joueur and (v.etape < x.etape or x.clos is not null)) s
      where j.direct = d));
end $$;

create or replace function public.rejoindre_direct(direct uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare moi uuid := public.exiger_joueur(); d uuid := direct; x public.directs;
begin
  select * into x from public.directs y where y.id = d for update;
  if not found or not exists (select 1 from public.membres m where m.code = x.code and m.joueur = moi) then raise exception 'salle_fermee'; end if;
  if not exists (select 1 from public.direct_joueurs j where j.direct = d and j.joueur = moi) then
    if x.etape <> -1 or x.cree < now() - interval '1 hour' then raise exception 'salle_fermee'; end if;
    if (select count(*) from public.direct_joueurs j where j.direct = d and j.vu > clock_timestamp() - interval '5 minutes') >= 8 then raise exception 'salle_pleine'; end if;
    insert into public.direct_joueurs (direct, joueur) values (d, moi);
  end if;
  return public.suivre_direct(d);
end $$;

-- avant : match dont celui-ci est la revanche. Le premier qui la demande crée la salle, les autres la rejoignent.
create or replace function public.creer_direct(code text, theme text, niveau int, graine text, questions jsonb, avant uuid default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare moi uuid := public.exiger_membre(code); c text := code; r uuid; s uuid;
begin
  if jsonb_typeof(questions) is distinct from 'array' or jsonb_array_length(questions) <> 10
    or exists (select 1 from jsonb_array_elements(questions) q where jsonb_typeof(q) <> 'string' or q #>> '{}' !~ '^[A-Za-z0-9_-]{1,40}$') then raise exception 'defi_invalide'; end if;
  perform pg_advisory_xact_lock(hashtextextended(moi::text, 3));
  if avant is not null then
    perform public.exiger_direct(avant);
    select d.suite into s from public.directs d where d.id = avant and d.code = c and d.etape = 10 for update;
    if not found then raise exception 'salle_fermee'; end if;
    if exists (select 1 from public.directs d where d.id = s and d.etape = -1) then return public.rejoindre_direct(s); end if;
  end if;
  if (select count(*) from public.directs d where d.hote = moi and d.cree > now() - interval '1 day') >= 60 then raise exception 'trop_de_defis'; end if;
  delete from public.directs d where d.hote = moi and d.etape = -1;
  delete from public.directs d where d.code = c and (d.cree < now() - interval '60 days' or d.etape < 10 and d.cree < now() - interval '2 hours');
  insert into public.directs (code, hote, theme, niveau, graine, questions) values (c, moi, theme, niveau, graine, questions) returning id into r;
  if avant is not null then update public.directs d set suite = r where d.id = avant;
  else perform public.notifier(array(select m.joueur from public.membres m where m.code = c), 'direct', moi, (select p.pseudo from public.profils p where p.id = moi) || ' vous attend en direct',
    'La salle est ouverte. Rejoignez le match !', '/#direct=' || c || '.' || r, 'direct-' || moi, interval '10 minutes'); end if;
  return public.rejoindre_direct(r);
end $$;

-- L'hôte lance le match. S'il est parti, n'importe quel joueur présent peut le faire.
create or replace function public.lancer_direct(direct uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare moi uuid := public.exiger_direct(direct); d uuid := direct; x public.directs; t timestamptz;
begin
  select * into x from public.directs y where y.id = d for update; t := clock_timestamp();
  if x.etape = -1 then
    if x.hote <> moi and exists (select 1 from public.direct_joueurs j where j.direct = d and j.joueur = x.hote and j.vu > t - interval '10 seconds') then raise exception 'reserve_a_l_hote'; end if;
    delete from public.direct_joueurs j where j.direct = d and j.joueur <> moi and j.vu < t - interval '10 seconds';
    if (select count(*) from public.direct_joueurs j where j.direct = d) < 2 then raise exception 'seul'; end if;
    update public.directs y set etape = 0, debut = t + interval '4 seconds', clos = null where y.id = d;
  end if;
  return public.suivre_direct(d);
end $$;

-- Une bonne réponse vaut de 50 à 100 points selon la rapidité, mesurée par le serveur. La dernière question compte double.
create or replace function public.repondre_direct(direct uuid, etape int, ok boolean) returns jsonb language plpgsql security definer set search_path = '' as $$
declare moi uuid := public.exiger_direct(direct); d uuid := direct; n int := etape; juste boolean := coalesce(ok, false); x public.directs; m int;
begin
  perform public.avancer_direct(d);
  select * into x from public.directs y where y.id = d;
  if x.etape = n and x.clos is null and clock_timestamp() >= x.debut then
    m := least(15000, floor(extract(epoch from clock_timestamp() - x.debut) * 1000))::int;
    insert into public.direct_reponses (direct, etape, joueur, ok, ms, points)
      values (d, n, moi, juste, m, case when juste then (100 - m / 300) * (case when n = 9 then 2 else 1 end) else 0 end) on conflict do nothing;
  end if;
  return public.suivre_direct(d);
end $$;

create or replace function public.quitter_direct(direct uuid) returns void language plpgsql security definer set search_path = '' as $$
declare moi uuid := public.exiger_joueur(); d uuid := direct; x public.directs; k uuid;
begin
  select * into x from public.directs y where y.id = d for update; if not found then return; end if;
  if x.etape = -1 then
    delete from public.direct_joueurs j where j.direct = d and j.joueur = moi;
    select j.joueur into k from public.direct_joueurs j where j.direct = d order by j.vu < clock_timestamp() - interval '10 seconds', j.entre limit 1;
    if k is null then delete from public.directs y where y.id = d; elsif x.hote = moi then update public.directs y set hote = k where y.id = d; end if;
  else update public.direct_joueurs j set vu = timestamptz '2000-01-01' where j.direct = d and j.joueur = moi; end if;
end $$;

-- Une petite réaction pendant le match : seul son numéro circule.
create or replace function public.reagir_direct(direct uuid, geste int) returns void language plpgsql security definer set search_path = '' as $$
declare moi uuid := public.exiger_direct(direct);
begin
  if geste not between 0 and 9 then return; end if;
  update public.direct_joueurs j set geste = reagir_direct.geste, geste_le = clock_timestamp() where j.direct = reagir_direct.direct and j.joueur = moi;
end $$;

-- Les salles de mes ligues : celles qui attendent des joueurs ou que je peux reprendre, puis les derniers matchs finis.
create or replace function public.mes_directs() returns jsonb language sql stable security definer set search_path = '' as $$
  with s as (select d.*, exists (select 1 from public.direct_joueurs j where j.direct = d.id and j.joueur = auth.uid()) dedans
    from public.directs d join public.membres m on m.code = d.code and m.joueur = auth.uid())
  select jsonb_build_object(
    'ouverts', (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'code', s.code, 'hote', s.hote, 'p', p.pseudo, 't', s.theme, 'n', s.niveau, 'etape', s.etape, 'dedans', s.dedans,
        'joueurs', (select count(*) from public.direct_joueurs j where j.direct = s.id and j.vu > now() - interval '5 minutes')) order by s.cree desc), '[]')
      from s join public.profils p on p.id = s.hote
      where s.etape = -1 and s.cree > now() - interval '1 hour' and exists (select 1 from public.direct_joueurs j where j.direct = s.id and j.vu > now() - interval '5 minutes')
        or s.dedans and s.etape between 0 and 9 and s.debut > now() - interval '40 seconds'),
    'finis', (select coalesce(jsonb_agg(f.o order by f.cree desc), '[]') from (select s.cree, jsonb_build_object('id', s.id, 'code', s.code, 't', s.theme, 'n', s.niveau, 'quand', floor(extract(epoch from s.debut) * 1000),
        'r', (select jsonb_agg(jsonb_build_object('j', j.joueur, 'pts', coalesce(v.pts, 0), 'ms', coalesce(v.ms, 0))) from public.direct_joueurs j
          left join lateral (select sum(r.points) pts, sum(r.ms) ms from public.direct_reponses r where r.direct = s.id and r.joueur = j.joueur) v on true where j.direct = s.id)) o
      from s where s.etape = 10 order by s.cree desc limit 30) f)) $$;

-- ---- Notifications ----
-- Une ligne par appareil qui accepte les notifications. L'adresse est fournie par le navigateur (Google, Apple, Mozilla ou Microsoft).
create table if not exists public.abonnements (
  adresse text primary key check (octet_length(adresse) < 1000),
  joueur uuid not null references auth.users (id) on delete cascade,
  p256dh text not null check (p256dh ~ '^[A-Za-z0-9_-]{80,100}$'), auth text not null check (auth ~ '^[A-Za-z0-9_-]{16,40}$'),
  cree timestamptz not null default clock_timestamp()
);
create index if not exists abonnements_joueur on public.abonnements (joueur);
-- Ce que le joueur veut recevoir, son fuseau, et où en est sa série : fait = dernier jour joué, serie = nombre de jours.
create table if not exists public.reglages (
  joueur uuid primary key references auth.users (id) on delete cascade,
  direct boolean not null default true, defi boolean not null default true, mot boolean not null default true, serie boolean not null default true,
  fuseau text not null default 'Europe/Paris', fait int, jours int not null default 0, rappel int
);
-- File d'attente : remplie par le jeu, vidée par la fonction « notifier » (supabase/functions/notifier). Gardée un jour.
create table if not exists public.notifs (
  id bigint generated always as identity primary key,
  joueur uuid not null references auth.users (id) on delete cascade,
  genre text not null, de uuid references auth.users (id) on delete cascade,
  titre text not null, texte text not null, url text not null, tag text not null,
  cree timestamptz not null default clock_timestamp(), pris timestamptz
);
create index if not exists notifs_joueur on public.notifs (joueur, cree);
create index if not exists notifs_de on public.notifs (de);
create index if not exists notifs_attente on public.notifs (id) where pris is null;
-- Paire de clés qui signe les envois. Créée par la fonction « notifier » ; la clé privée ne sort jamais du serveur.
create table if not exists public.vapid (seule boolean primary key default true check (seule), publique text not null, privee text not null);
alter table public.abonnements enable row level security;
alter table public.reglages enable row level security;
alter table public.notifs enable row level security;
alter table public.vapid enable row level security;
revoke all on public.abonnements, public.reglages, public.notifs, public.vapid from public, anon, authenticated;

do $$ begin
  if exists (select 1 from pg_available_extensions where name = 'pg_net') then create extension if not exists pg_net with schema extensions; end if;
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then create extension if not exists pg_cron with schema pg_catalog; end if;
end $$;

-- Réveille la fonction d'envoi. Une panne des notifications ne doit jamais empêcher de jouer.
create or replace function public.reveiller_notifier() returns void language plpgsql security definer set search_path = '' as $$
begin
  perform net.http_post(url := 'https://jnytddzbajmilkmuxmik.supabase.co/functions/v1/notifier', body := '{}'::jsonb, timeout_milliseconds := 20000);
exception when others then raise warning 'notifier : %', sqlerrm; end $$;
create or replace function public.envoyer_notifs() returns trigger language plpgsql security definer set search_path = '' as $$
begin if exists (select 1 from ajout) then perform public.reveiller_notifier(); end if; return null; end $$;
drop trigger if exists envoyer on public.notifs;
create trigger envoyer after insert on public.notifs referencing new table as ajout for each statement execute function public.envoyer_notifs();

-- Prévient des joueurs, s'ils ont un appareil abonné et ont gardé ce genre de notification.
-- delai : un même joueur (de) ne prévient pas deux fois la même personne pendant ce temps. Au plus 40 notifications par jour et par personne.
create or replace function public.notifier(a uuid[], genre text, de uuid, titre text, texte text, url text, tag text, delai interval default '0') returns void language plpgsql security definer set search_path = '' as $$
declare g text := genre; d uuid := de;
begin
  insert into public.notifs (joueur, genre, de, titre, texte, url, tag)
    select r.joueur, g, d, titre, texte, url, tag from public.reglages r
    where r.joueur = any (a) and r.joueur is distinct from d
      and case g when 'direct' then r.direct when 'defi' then r.defi when 'mot' then r.mot when 'serie' then r.serie else true end
      and exists (select 1 from public.abonnements b where b.joueur = r.joueur)
      and not exists (select 1 from public.notifs n where n.joueur = r.joueur and n.genre = g and n.de = d and n.cree > now() - delai)
      and (select count(*) from public.notifs n where n.joueur = r.joueur and n.cree > now() - interval '1 day') < 40;
exception when others then raise warning 'notifier : %', sqlerrm; end $$;

create or replace function public.mes_notifs() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('cle', (select v.publique from public.vapid v), 'appareils', (select count(*) from public.abonnements b where b.joueur = auth.uid()),
    'direct', coalesce(r.direct, true), 'defi', coalesce(r.defi, true), 'mot', coalesce(r.mot, true), 'serie', coalesce(r.serie, true))
  from (select 1) x left join public.reglages r on r.joueur = auth.uid() $$;

-- Un appareil n'est abonné qu'au dernier compte qui s'en est servi. Dix appareils au plus par joueur.
create or replace function public.abonner(adresse text, p256dh text, auth text, fuseau text) returns void language plpgsql security definer set search_path = '' as $$
declare moi uuid := public.exiger_joueur(); f text := fuseau;
begin
  if adresse is null or adresse !~ '^https://(fcm\.googleapis\.com|[a-z0-9-]+\.google\.com|([a-z0-9-]+\.)*push\.services\.mozilla\.com|([a-z0-9-]+\.)*push\.apple\.com|([a-z0-9-]+\.)*notify\.windows\.com)/[!-~]+$' then raise exception 'adresse_refusee'; end if;
  begin perform now() at time zone f; if f is null or length(f) > 60 then f := 'Europe/Paris'; end if; exception when others then f := 'Europe/Paris'; end;
  insert into public.reglages as r (joueur, fuseau) values (moi, f) on conflict (joueur) do update set fuseau = excluded.fuseau;
  insert into public.abonnements as b (adresse, joueur, p256dh, auth) values (abonner.adresse, moi, abonner.p256dh, abonner.auth)
    on conflict on constraint abonnements_pkey do update set joueur = excluded.joueur, p256dh = excluded.p256dh, auth = excluded.auth, cree = clock_timestamp();
  delete from public.abonnements b where b.joueur = moi and b.adresse in (select x.adresse from public.abonnements x where x.joueur = moi order by x.cree desc offset 10);
end $$;
create or replace function public.desabonner(adresse text) returns void language plpgsql security definer set search_path = '' as $$
declare moi uuid := public.exiger_joueur();
begin delete from public.abonnements b where b.adresse = desabonner.adresse and b.joueur = moi; end $$;

create or replace function public.regler_notifs(direct boolean, defi boolean, mot boolean, serie boolean) returns void language plpgsql security definer set search_path = '' as $$
declare moi uuid := public.exiger_joueur();
begin
  insert into public.reglages as r (joueur, direct, defi, mot, serie) values (moi, coalesce(regler_notifs.direct, true), coalesce(regler_notifs.defi, true), coalesce(regler_notifs.mot, true), coalesce(regler_notifs.serie, true))
    on conflict (joueur) do update set direct = excluded.direct, defi = excluded.defi, mot = excluded.mot, serie = excluded.serie;
end $$;
create or replace function public.noter_serie(fait int, jours int) returns void language plpgsql security definer set search_path = '' as $$
declare moi uuid := public.exiger_joueur();
begin update public.reglages r set fait = noter_serie.fait, jours = greatest(0, least(99999, coalesce(noter_serie.jours, 0))) where r.joueur = moi; end $$;
create or replace function public.essayer_notif() returns void language plpgsql security definer set search_path = '' as $$
declare moi uuid := public.exiger_joueur();
begin
  if (select count(*) from public.notifs n where n.joueur = moi and n.genre = 'essai' and n.cree > now() - interval '1 hour') >= 10 then raise exception 'trop_d_essais'; end if;
  perform public.notifier(array[moi], 'essai', null, 'Les notifications marchent', 'Vous serez prévenu quand un ami vous attend.', '/#compte', 'essai');
end $$;

-- Chaque heure : à 19 h chez le joueur, rappelle une série d'au moins deux jours qui s'arrête ce soir. Fait aussi le ménage.
create or replace function public.rappeler_series() returns void language plpgsql security definer set search_path = '' as $$
declare r record;
begin
  delete from public.notifs n where n.cree < now() - interval '1 day';
  for r in with x as (select g.*, (now() at time zone g.fuseau) ici from public.reglages g where g.serie and g.jours > 1), y as (select x.*, x.ici::date - date '1970-01-01' auj from x where extract(hour from x.ici) = 19)
    select y.joueur, y.jours, y.auj from y where y.fait = y.auj - 1 and y.rappel is distinct from y.auj loop
    update public.reglages g set rappel = r.auj where g.joueur = r.joueur;
    perform public.notifier(array[r.joueur], 'serie', null, 'Votre série de ' || r.jours || ' jours s''arrête ce soir', 'Terminez un quiz du jour avant minuit pour la garder.', '/#aujourdhui', 'serie');
  end loop;
  if exists (select 1 from public.notifs n where n.pris is null) then perform public.reveiller_notifier(); end if;
end $$;
do $$ begin
  if exists (select 1 from pg_namespace where nspname = 'cron') then perform cron.schedule('rappeler-series', '3 * * * *', 'select public.rappeler_series()'); end if;
end $$;

-- Réservées à la fonction « notifier » : prendre la file, retirer les appareils disparus, garder la paire de clés.
create or replace function public.prendre_notifs() returns jsonb language sql security definer set search_path = '' as $$
  with p as (update public.notifs n set pris = now() where n.id in (select x.id from public.notifs x where x.pris is null order by x.id limit 50 for update skip locked) returning n.*)
  select coalesce(jsonb_agg(jsonb_build_object('genre', p.genre, 'titre', p.titre, 'texte', p.texte, 'url', p.url, 'tag', p.tag, 'adresse', b.adresse, 'p256dh', b.p256dh, 'auth', b.auth)), '[]')
  from p left join public.abonnements b on b.joueur = p.joueur and p.cree > now() - case p.genre when 'direct' then interval '10 minutes' else interval '3 hours' end $$;
create or replace function public.retirer_abonnements(adresses text[]) returns void language sql security definer set search_path = '' as $$
  delete from public.abonnements b where b.adresse = any (adresses) $$;
create or replace function public.garder_vapid(publique text default null, privee text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if publique is not null and privee is not null then insert into public.vapid (publique, privee) values (publique, privee) on conflict do nothing; end if;
  return (select jsonb_build_object('publique', v.publique, 'privee', v.privee) from public.vapid v);
end $$;

-- Efface le compte et, par cascade, toutes les données du joueur.
create or replace function public.supprimer_compte() returns void language plpgsql security definer set search_path = '' as $$
declare moi uuid := public.exiger_joueur();
begin delete from auth.users u where u.id = moi; end $$;

revoke execute on function public.dater_progres(), public.fermer_ligue_vide(), public.km_partie(int, boolean, jsonb), public.exiger_joueur(),
  public.exiger_membre(text), public.chef_ligue(text), public.compter_bonnes(jsonb),
  public.envoyer_parties(jsonb), public.enregistrer_profil(text, int, int), public.rejoindre_ligue(text), public.creer_ligue(text),
  public.quitter_ligue(text), public.mes_ligues(int), public.supprimer_compte(), public.equiper(jsonb), public.renommer_ligue(text, text),
  public.exclure_membre(text, uuid), public.lancer_defi(text, uuid, text, int, text, jsonb), public.repondre_defi(uuid, jsonb, int),
  public.jouer_epreuve(int, jsonb, int), public.envoyer_mot(text, uuid, int), public.defis_en_attente(), public.page_ligue(text, int),
  public.avancer_direct(uuid), public.exiger_direct(uuid), public.creer_direct(text, text, int, text, jsonb, uuid), public.rejoindre_direct(uuid), public.lancer_direct(uuid), public.suivre_direct(uuid),
  public.repondre_direct(uuid, int, boolean), public.quitter_direct(uuid), public.reagir_direct(uuid, int), public.mes_directs(),
  public.reveiller_notifier(), public.envoyer_notifs(), public.notifier(uuid[], text, uuid, text, text, text, text, interval), public.rappeler_series(), public.prendre_notifs(), public.retirer_abonnements(text[]), public.garder_vapid(text, text),
  public.mes_notifs(), public.abonner(text, text, text, text), public.desabonner(text), public.regler_notifs(boolean, boolean, boolean, boolean), public.noter_serie(int, int), public.essayer_notif() from public, anon, authenticated;
grant execute on function public.envoyer_parties(jsonb), public.enregistrer_profil(text, int, int), public.rejoindre_ligue(text),
  public.creer_ligue(text), public.quitter_ligue(text), public.mes_ligues(int), public.supprimer_compte(), public.equiper(jsonb), public.renommer_ligue(text, text),
  public.exclure_membre(text, uuid), public.lancer_defi(text, uuid, text, int, text, jsonb), public.repondre_defi(uuid, jsonb, int),
  public.jouer_epreuve(int, jsonb, int), public.envoyer_mot(text, uuid, int), public.defis_en_attente(), public.page_ligue(text, int),
  public.creer_direct(text, text, int, text, jsonb, uuid), public.rejoindre_direct(uuid), public.lancer_direct(uuid), public.suivre_direct(uuid),
  public.repondre_direct(uuid, int, boolean), public.quitter_direct(uuid), public.reagir_direct(uuid, int), public.mes_directs(),
  public.mes_notifs(), public.abonner(text, text, text, text), public.desabonner(text), public.regler_notifs(boolean, boolean, boolean, boolean), public.noter_serie(int, int), public.essayer_notif() to authenticated;
grant execute on function public.prendre_notifs(), public.retirer_abonnements(text[]), public.garder_vapid(text, text) to service_role;

commit;
notify pgrst, 'reload schema';
