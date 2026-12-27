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
  return r;
end $$;

create or replace function public.compter_bonnes(reponses jsonb) returns int language plpgsql immutable set search_path = '' as $$
begin
  if jsonb_typeof(reponses) is distinct from 'array' or jsonb_array_length(reponses) <> 10 then raise exception 'reponses_invalides'; end if;
  return (select count(*) from jsonb_array_elements(reponses) r where r = '1'::jsonb);
end $$;

-- Un défi se joue une seule fois, dans les sept jours.
create or replace function public.repondre_defi(defi uuid, reponses jsonb, duree int) returns void language plpgsql security definer set search_path = '' as $$
declare moi uuid := public.exiger_joueur(); d public.defis;
begin
  select * into d from public.defis x where x.id = defi;
  if not found or d.cree < now() - interval '7 days' or (d.cible is not null and moi not in (d.auteur, d.cible))
    or not exists (select 1 from public.membres m where m.code = d.code and m.joueur = moi) then raise exception 'defi_ferme'; end if;
  insert into public.resultats (defi, joueur, bonnes, duree) values (d.id, moi, public.compter_bonnes(reponses), greatest(1000, least(3600000, coalesce(duree, 3600000)))) on conflict do nothing;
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

-- Efface le compte et, par cascade, toutes les données du joueur.
create or replace function public.supprimer_compte() returns void language plpgsql security definer set search_path = '' as $$
declare moi uuid := public.exiger_joueur();
begin delete from auth.users u where u.id = moi; end $$;

revoke execute on function public.dater_progres(), public.fermer_ligue_vide(), public.km_partie(int, boolean, jsonb), public.exiger_joueur(),
  public.exiger_membre(text), public.chef_ligue(text), public.compter_bonnes(jsonb),
  public.envoyer_parties(jsonb), public.enregistrer_profil(text, int, int), public.rejoindre_ligue(text), public.creer_ligue(text),
  public.quitter_ligue(text), public.mes_ligues(int), public.supprimer_compte(), public.equiper(jsonb), public.renommer_ligue(text, text),
  public.exclure_membre(text, uuid), public.lancer_defi(text, uuid, text, int, text, jsonb), public.repondre_defi(uuid, jsonb, int),
  public.jouer_epreuve(int, jsonb, int), public.envoyer_mot(text, uuid, int), public.defis_en_attente(), public.page_ligue(text, int) from public, anon, authenticated;
grant execute on function public.envoyer_parties(jsonb), public.enregistrer_profil(text, int, int), public.rejoindre_ligue(text),
  public.creer_ligue(text), public.quitter_ligue(text), public.mes_ligues(int), public.supprimer_compte(), public.equiper(jsonb), public.renommer_ligue(text, text),
  public.exclure_membre(text, uuid), public.lancer_defi(text, uuid, text, int, text, jsonb), public.repondre_defi(uuid, jsonb, int),
  public.jouer_epreuve(int, jsonb, int), public.envoyer_mot(text, uuid, int), public.defis_en_attente(), public.page_ligue(text, int) to authenticated;

commit;
notify pgrst, 'reload schema';
