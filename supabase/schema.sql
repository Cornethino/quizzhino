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
  ballon smallint not null default 0 check (ballon between 0 and 5),
  badges smallint not null default 0 check (badges between 0 and 27)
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

-- ---- Droits : tout est fermé, sauf la progression de chacun ----
alter table public.progres enable row level security;
alter table public.profils enable row level security;
alter table public.ligues enable row level security;
alter table public.membres enable row level security;
alter table public.parties enable row level security;
revoke all on public.progres, public.profils, public.ligues, public.membres, public.parties from public, anon, authenticated;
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
    select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'p', p.pseudo, 'b', p.ballon, 'n', p.badges,
      'l', coalesce(v.l, '[]'), 'c', coalesce(v.c, '{}'),
      's', jsonb_build_object(semaine::text, coalesce(s.s0, 0), (semaine - 1)::text, coalesce(s.s1, 0)))), '[]')
    from public.profils p left join vus v on v.joueur = p.id left join scores s on s.joueur = p.id
    where p.id = moi or v.joueur is not null);
end $$;

-- Efface le compte et, par cascade, toutes les données du joueur.
create or replace function public.supprimer_compte() returns void language plpgsql security definer set search_path = '' as $$
declare moi uuid := public.exiger_joueur();
begin delete from auth.users u where u.id = moi; end $$;

revoke execute on function public.dater_progres(), public.fermer_ligue_vide(), public.km_partie(int, boolean, jsonb), public.exiger_joueur(),
  public.envoyer_parties(jsonb), public.enregistrer_profil(text, int, int), public.rejoindre_ligue(text), public.creer_ligue(text),
  public.quitter_ligue(text), public.mes_ligues(int), public.supprimer_compte() from public, anon, authenticated;
grant execute on function public.envoyer_parties(jsonb), public.enregistrer_profil(text, int, int), public.rejoindre_ligue(text),
  public.creer_ligue(text), public.quitter_ligue(text), public.mes_ligues(int), public.supprimer_compte() to authenticated;

commit;
notify pgrst, 'reload schema';
