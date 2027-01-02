-- Portal Zamera Studio. Jalankan sekali di Supabase: SQL Editor, New query, tempel semua, Run.
-- SEBELUM membuat akun: Authentication, Sign In / Providers, matikan "Allow new users to sign up".
-- Semua data dibaca dan ditulis lewat fungsi di bawah. Tabelnya sendiri tidak bisa dibuka langsung.

create table if not exists public.anggota (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique,
  nama text not null check (char_length(nama) between 1 and 40),
  role text not null check (role in ('Owner', 'Admin', 'Tim')),
  aktif boolean not null default true,
  dibuat timestamptz not null default now()
);
create table if not exists public.simpanan (
  kunci text primary key,
  isi jsonb not null,
  versi bigint not null default 1,
  diubah timestamptz not null default now(),
  oleh uuid
);
alter table public.simpanan drop constraint if exists simpanan_kunci_check;
alter table public.simpanan add constraint simpanan_kunci_check check (kunci in ('kpi', 'timeline', 'order', 'order-uang', 'biaya', 'setelan', 'inventaris', 'inventaris-uang', 'keuangan', 'rencana'));
create table if not exists public.akses (role text primary key check (role in ('Admin', 'Tim')), izin jsonb not null);
create table if not exists public.keadaan (satu boolean primary key default true check (satu), versi bigint not null default 1);
insert into public.akses values
  ('Admin', '{"uang":true,"biaya":true,"order":true,"timeline":true}'),
  ('Tim', '{"uang":false,"biaya":false,"order":false,"timeline":false}') on conflict do nothing;
update public.akses set izin = jsonb_build_object('inventaris', role = 'Admin') || izin where not izin ? 'inventaris';
insert into public.keadaan values (true, 1) on conflict do nothing;

-- Riwayat: siapa mengubah apa. Dicatat server saat data disimpan, jadi tidak bisa diubah dari browser
create table if not exists public.riwayat (
  id bigint generated always as identity primary key,
  waktu timestamptz not null default now(),
  oleh uuid references public.anggota (id) on delete set null,
  nama text not null,
  jenis text not null,
  aksi text not null,
  barang text not null,
  hal text not null,
  ket jsonb not null default '{}'
);
create index if not exists riwayat_oleh on public.riwayat (oleh, id desc);

alter table public.riwayat enable row level security;
alter table public.anggota enable row level security;
alter table public.simpanan enable row level security;
alter table public.akses enable row level security;
alter table public.keadaan enable row level security;
revoke all on public.anggota, public.simpanan, public.akses, public.keadaan, public.riwayat from public, anon, authenticated;

-- Naikkan versi supaya halaman yang sedang terbuka tahu ada yang berubah
create or replace function public.tandai_berubah() returns trigger language plpgsql security definer set search_path = '' as $$
begin update public.keadaan set versi = versi + 1 where satu; return null; end $$;
drop trigger if exists berubah on public.anggota; create trigger berubah after insert or update or delete on public.anggota for each statement execute function public.tandai_berubah();
drop trigger if exists berubah on public.simpanan; create trigger berubah after insert or update or delete on public.simpanan for each statement execute function public.tandai_berubah();
drop trigger if exists berubah on public.akses; create trigger berubah after insert or update or delete on public.akses for each statement execute function public.tandai_berubah();

-- Maksimal 15 akun, satu untuk tiap orang. Perannya dari username: owner, admin, dan selain itu Tim
create or replace function public.akun_baru() returns trigger language plpgsql security definer set search_path = '' as $$
declare u text := lower(split_part(coalesce(new.email, ''), '@', 1));
begin
  perform pg_advisory_xact_lock(20261228);
  if u = '' then raise exception 'Akun harus memakai email'; end if;
  if (select count(*) from public.anggota) >= 15 then raise exception 'Sudah penuh, maksimal 15 akun'; end if;
  insert into public.anggota (id, username, nama, role)
  values (new.id, case when lower(new.email) like '%@zamera.example' then u else lower(new.email) end, left(initcap(u), 40), case u when 'owner' then 'Owner' when 'admin' then 'Admin' else 'Tim' end);
  return new;
end $$;
drop trigger if exists akun_baru on auth.users;
create trigger akun_baru after insert on auth.users for each row execute function public.akun_baru();

create or replace function public.punya_izin(p text) returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select a.role = 'Owner' or coalesce((x.izin ->> p)::boolean, false) from public.anggota a left join public.akses x on x.role = a.role where a.id = (select auth.uid()) and a.aktif), false)
$$;

-- Baca data. Harga, pengeluaran, dan keuangan studio hanya dikirim ke yang punya izin. Izin keuangan bawaannya mati, jadi hanya owner
create or replace function public.ambil(p_versi bigint default 0) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare s public.anggota; v bigint; uang boolean;
begin
  select * into s from public.anggota where id = (select auth.uid()) and aktif;
  if s.id is null then return jsonb_build_object('versi', 0, 'saya', null, 'anggota', '[]'::jsonb, 'akses', '{}'::jsonb, 'simpanan', '{}'::jsonb); end if;
  select versi into v from public.keadaan;
  if v = p_versi then return null; end if;
  uang := public.punya_izin('uang');
  return jsonb_build_object('versi', v,
    'saya', jsonb_build_object('id', s.id, 'nama', s.nama, 'username', s.username, 'role', s.role, 'aktif', s.aktif),
    'anggota', (select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'nama', a.nama, 'username', a.username, 'role', a.role, 'aktif', a.aktif) order by a.dibuat, a.username), '[]') from public.anggota a where s.role = 'Owner' or a.id = s.id),
    'akses', (select coalesce(jsonb_object_agg(role, izin), '{}') from public.akses),
    'simpanan', (select coalesce(jsonb_object_agg(kunci, jsonb_build_object('isi', isi, 'versi', versi)), '{}') from public.simpanan where (uang or kunci not in ('order-uang', 'biaya', 'inventaris-uang')) and (public.punya_izin('keuangan') or kunci not in ('keuangan', 'rencana'))));
end $$;

-- Buang kolom yang boleh diubah semua orang, supaya sisanya bisa dibandingkan
create or replace function public.inti(p jsonb, buang text[]) returns jsonb language sql immutable set search_path = '' as $$
  select coalesce(jsonb_agg(x - buang order by x ->> 'id'), '[]') from jsonb_array_elements(case when jsonb_typeof(p) = 'array' then p else '[]'::jsonb end) x
$$;

-- Bandingkan isi lama dan baru, lalu catat bedanya. Geseran progres dalam 10 menit digabung jadi satu catatan
create or replace function public.catat(p_oleh uuid, p_nama text, p_kunci text, p_lama jsonb, p_baru jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare r record; a text; k jsonb;
begin
  if p_lama is null or p_kunci not in ('kpi', 'timeline', 'order', 'biaya', 'inventaris', 'keuangan') then return; end if;
  for r in
    select coalesce(b.x, l.x) as x, l.x as l, b.x as b
    from (select x from jsonb_array_elements(case when p_kunci = 'order' then p_lama -> 'orders' else p_lama end) x) l
    full join (select x from jsonb_array_elements(case when p_kunci = 'order' then p_baru -> 'orders' else p_baru end) x) b on l.x ->> 'id' = b.x ->> 'id'
    where l.x is distinct from b.x limit 200
  loop
    -- Omzet yang dihitung otomatis dari order tidak dicatat sebagai pekerjaan orang
    if p_kunci = 'kpi' and r.l is not null and r.b ? 'base' and r.l - array['base', 'desk', 'persen'] = r.b - array['base', 'desk', 'persen'] then continue; end if;
    k := '{}';
    a := case when r.l is null then 'tambah' when r.b is null then 'hapus'
      when p_kunci = 'timeline' and coalesce(r.l ->> 'done', 'false') <> coalesce(r.b ->> 'done', 'false') then case when r.b ->> 'done' = 'true' then 'selesai' else 'batal' end
      when p_kunci = 'kpi' and r.l -> 'persen' is distinct from r.b -> 'persen' then 'progres'
      when p_kunci = 'order' and r.l -> 'status' is distinct from r.b -> 'status' then 'pindah'
      when p_kunci = 'order' and r.l -> 'tahap' is distinct from r.b -> 'tahap' then 'tahap' else 'ubah' end;
    if a = 'progres' then k := jsonb_build_object('dari', r.l -> 'persen', 'ke', r.b -> 'persen'); elsif a = 'pindah' then k := jsonb_build_object('ke', r.b -> 'status'); end if;
    if a in ('progres', 'ubah', 'tahap') then
      update public.riwayat h set waktu = now(), ket = h.ket || (k - 'dari') where h.id = (select q.id from public.riwayat q where q.oleh = p_oleh and q.jenis = p_kunci and q.aksi = a and q.barang = r.x ->> 'id' and q.waktu > now() - interval '10 minutes' order by q.id desc limit 1);
      if found then continue; end if;
    end if;
    insert into public.riwayat (waktu, oleh, nama, jenis, aksi, barang, hal, ket) values (clock_timestamp(), p_oleh, p_nama, p_kunci, a, coalesce(r.x ->> 'id', ''), left(coalesce(nullif(r.x ->> 'judul', ''), nullif(r.x ->> 'brief', ''), nullif(r.x ->> 'ket', ''), '-'), 200), k);
  end loop;
end $$;

-- Tiap orang hanya melihat riwayatnya sendiri. Owner bisa melihat riwayat siapa pun
create or replace function public.lihat_riwayat(p_oleh uuid, p_sebelum timestamptz default null) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare s public.anggota;
begin
  select * into s from public.anggota where id = (select auth.uid()) and aktif;
  if s.id is null then raise exception 'Akun ini tidak punya akses' using errcode = '42501'; end if;
  if s.role <> 'Owner' and p_oleh is distinct from s.id then raise exception 'Kamu hanya bisa melihat riwayatmu sendiri' using errcode = '42501'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id', q.id, 'waktu', q.waktu, 'jenis', q.jenis, 'aksi', q.aksi, 'hal', q.hal, 'ket', q.ket) order by q.waktu desc, q.id desc), '[]')
    from (select * from public.riwayat h where h.oleh = p_oleh and (p_sebelum is null or h.waktu < p_sebelum) order by h.waktu desc, h.id desc limit 30) q);
end $$;

-- Simpan data. Kalau orang lain sudah mengubah lebih dulu, isi terbarunya dikembalikan untuk digabungkan
create or replace function public.simpan(p_kunci text, p_isi jsonb, p_versi bigint) returns jsonb language plpgsql security definer set search_path = '' as $$
declare s public.anggota; lama public.simpanan; isi_lama jsonb; jenis text := case when p_kunci in ('order', 'order-uang', 'setelan', 'inventaris-uang') then 'object' else 'array' end;
begin
  select * into s from public.anggota where id = (select auth.uid()) and aktif;
  if s.id is null then raise exception 'Akun ini tidak punya akses' using errcode = '42501'; end if;
  if p_kunci is null or p_kunci not in ('kpi', 'timeline', 'order', 'order-uang', 'biaya', 'setelan', 'inventaris', 'inventaris-uang', 'keuangan', 'rencana') then raise exception 'Data tidak dikenal' using errcode = '22023'; end if;
  if p_isi is null or jsonb_typeof(p_isi) <> jenis or pg_column_size(p_isi) > 3000000 then raise exception 'Isi data tidak sesuai' using errcode = '22023'; end if;
  if p_kunci = 'setelan' and s.role <> 'Owner' then raise exception 'Hanya owner yang bisa mengubah pengaturan' using errcode = '42501'; end if;
  if p_kunci = 'setelan' and pg_column_size(p_isi) > 4000 then raise exception 'Isi data tidak sesuai' using errcode = '22023'; end if;
  if p_kunci = 'order' and jsonb_typeof(p_isi -> 'orders') is distinct from 'array' then raise exception 'Isi data tidak sesuai' using errcode = '22023'; end if;
  if p_kunci = 'order' and exists (select 1 from jsonb_array_elements(p_isi -> 'orders') x where x ?| array['sepakat', 'real', 'biaya', 'bayar']) then raise exception 'Harga tidak boleh disimpan di sini' using errcode = '22023'; end if;
  if p_kunci = 'inventaris' and exists (select 1 from jsonb_array_elements(p_isi) x where x ? 'harga') then raise exception 'Harga tidak boleh disimpan di sini' using errcode = '22023'; end if;
  if (p_kunci in ('keuangan', 'rencana') and not public.punya_izin('keuangan')) or (p_kunci = 'inventaris' and not public.punya_izin('inventaris')) or (p_kunci = 'inventaris-uang' and not (public.punya_izin('uang') and public.punya_izin('inventaris'))) or (p_kunci = 'biaya' and not (public.punya_izin('uang') and public.punya_izin('biaya'))) or (p_kunci = 'order-uang' and not (public.punya_izin('uang') and public.punya_izin('order')))
    then raise exception 'Kamu belum punya izin untuk mengubah ini' using errcode = '42501'; end if;
  perform pg_advisory_xact_lock(hashtext('zamera-' || p_kunci));
  select * into lama from public.simpanan where kunci = p_kunci;
  if coalesce(lama.versi, 0) <> p_versi then return jsonb_build_object('ok', false, 'isi', lama.isi, 'versi', coalesce(lama.versi, 0)); end if;
  isi_lama := lama.isi;
  -- Tanpa izin, timeline hanya bisa dicentang dan order hanya bisa dipindah tahap
  if p_kunci = 'timeline' and not public.punya_izin('timeline') and public.inti(p_isi, array['done']) <> public.inti(lama.isi, array['done'])
    then raise exception 'Kamu hanya bisa mencentang timeline' using errcode = '42501'; end if;
  if p_kunci = 'order' and not public.punya_izin('order') and public.inti(p_isi -> 'orders', array['status', 'selesai', 'tahap']) <> public.inti(lama.isi -> 'orders', array['status', 'selesai', 'tahap'])
    then raise exception 'Kamu hanya bisa memindahkan tahap order' using errcode = '42501'; end if;
  insert into public.simpanan as t (kunci, isi, versi, diubah, oleh) values (p_kunci, p_isi, 1, now(), s.id)
    on conflict (kunci) do update set isi = excluded.isi, versi = t.versi + 1, diubah = now(), oleh = s.id returning * into lama;
  begin perform public.catat(s.id, s.nama, p_kunci, isi_lama, p_isi); exception when others then raise warning 'riwayat tidak tercatat: %', sqlerrm; end;
  return jsonb_build_object('ok', true, 'versi', lama.versi);
end $$;

create or replace function public.pastikan_owner() returns void language plpgsql stable security definer set search_path = '' as $$
begin if not exists (select 1 from public.anggota where id = (select auth.uid()) and aktif and role = 'Owner') then raise exception 'Hanya owner yang bisa mengatur akun' using errcode = '42501'; end if; end $$;

create or replace function public.atur_anggota(p_id uuid, p_nama text, p_role text, p_aktif boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.pastikan_owner(); perform pg_advisory_xact_lock(20261228);
  update public.anggota set nama = trim(p_nama), role = p_role, aktif = p_aktif where id = p_id;
  if not found then raise exception 'Akun tidak ditemukan' using errcode = '22023'; end if;
  if not exists (select 1 from public.anggota where role = 'Owner' and aktif) then raise exception 'Harus ada minimal satu owner yang aktif' using errcode = '22023'; end if;
end $$;

-- Owner mengganti nama login: username biasa (jadi nama@zamera.example) atau email asli. Passwordnya tetap
create or replace function public.atur_login(p_id uuid, p_login text) returns void language plpgsql security definer set search_path = '' as $$
declare l text := lower(trim(p_login)); e text;
begin
  perform public.pastikan_owner(); perform pg_advisory_xact_lock(20261228);
  e := case when l like '%@%' then l else l || '@zamera.example' end;
  if length(e) > 200 or e !~ '^[a-z0-9][a-z0-9._%+-]*@[a-z0-9-]+(\.[a-z0-9-]+)+$' then raise exception 'Nama login tidak sesuai. Pakai huruf, angka, atau email lengkap' using errcode = '22023'; end if;
  if not exists (select 1 from public.anggota where id = p_id) then raise exception 'Akun tidak ditemukan' using errcode = '22023'; end if;
  if exists (select 1 from auth.users where lower(email) = e and id <> p_id) then raise exception 'Nama login itu sudah dipakai akun lain' using errcode = '22023'; end if;
  update auth.users set email = e, updated_at = now() where id = p_id;
  update auth.identities set identity_data = identity_data || jsonb_build_object('email', e), updated_at = now() where user_id = p_id and provider = 'email';
  update public.anggota set username = case when e like '%@zamera.example' then split_part(e, '@', 1) else e end where id = p_id;
end $$;

create or replace function public.atur_izin(p_role text, p_izin text, p_boleh boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.pastikan_owner();
  if p_izin not in ('uang', 'biaya', 'order', 'timeline', 'inventaris', 'keuangan') then raise exception 'Izin tidak dikenal' using errcode = '22023'; end if;
  update public.akses set izin = jsonb_set(izin, array[p_izin], to_jsonb(p_boleh)) where role = p_role;
end $$;

revoke all on function public.tandai_berubah(), public.akun_baru(), public.punya_izin(text), public.inti(jsonb, text[]), public.pastikan_owner(), public.catat(uuid, text, text, jsonb, jsonb), public.lihat_riwayat(uuid, timestamptz), public.ambil(bigint), public.simpan(text, jsonb, bigint), public.atur_anggota(uuid, text, text, boolean), public.atur_login(uuid, text), public.atur_izin(text, text, boolean) from public, anon, authenticated;
grant execute on function public.lihat_riwayat(uuid, timestamptz), public.ambil(bigint), public.simpan(text, jsonb, bigint), public.atur_anggota(uuid, text, text, boolean), public.atur_login(uuid, text), public.atur_izin(text, text, boolean) to authenticated;
