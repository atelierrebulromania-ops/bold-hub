-- HoReCa catalogs: a read-only link per catalog. Whoever has the link sees the catalog live in the browser
-- (and can download its PDF), without an account. Only what the PDF shows is exposed: active collections
-- and active products. Editors create, replace or turn off the link; a new link kills the old one.

create table public.horeca_catalog_share_links (
  catalog_id uuid primary key references public.horeca_catalogs(id) on delete cascade,
  token text not null unique constraint horeca_catalog_share_links_token_check check (token ~ '^[A-Za-z0-9_-]{32,64}$'),
  created_at timestamptz not null default now(),
  created_by uuid references public.app_users(id) on delete set null
);
alter table public.horeca_catalog_share_links enable row level security;
create policy catalog_editors on public.horeca_catalog_share_links for all to authenticated
  using ((select private.can_edit_horeca_catalogs())) with check ((select private.can_edit_horeca_catalogs()));
revoke all on public.horeca_catalog_share_links from anon;
grant select, insert, update, delete on public.horeca_catalog_share_links to authenticated;

-- The shared catalog for a link, or null. Callable without an account; it returns only the catalog the
-- token belongs to, and only its active collections and products.
create function public.shared_horeca_catalog(p_token text) returns jsonb
language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'id', c.id, 'title', c.title, 'language', c.language, 'currency', c.currency,
    'cover_title', c.cover_title, 'cover_subtitle', c.cover_subtitle, 'website', c.website,
    'terms_vat', c.terms_vat, 'terms_currency', c.terms_currency, 'terms_payment', c.terms_payment,
    'terms_delivery', c.terms_delivery, 'terms_other', c.terms_other, 'discount_percent', c.discount_percent,
    'collections', coalesce((
      select jsonb_agg(jsonb_build_object('id', col.id, 'label', col.label, 'name', col.name, 'position', col.position, 'active', true) order by col.position)
      from public.horeca_catalog_collections col where col.catalog_id = c.id and col.active), '[]'::jsonb),
    'products', coalesce((
      select jsonb_agg(jsonb_build_object(
          'id', p.id, 'collection_id', p.collection_id, 'name', p.name, 'price', p.price, 'currency', p.currency,
          'size_value', p.size_value, 'size_unit', p.size_unit, 'sku', p.sku, 'image_path', p.image_path,
          'position', p.position, 'active', true, 'discount_percent', p.discount_percent) order by p.position)
      from public.horeca_catalog_products p
      join public.horeca_catalog_collections col on col.id = p.collection_id and col.active
      where p.catalog_id = c.id and p.active), '[]'::jsonb))
  from public.horeca_catalog_share_links l
  join public.horeca_catalogs c on c.id = l.catalog_id
  where p_token ~ '^[A-Za-z0-9_-]{32,64}$' and l.token = p_token
$$;
revoke all on function public.shared_horeca_catalog(text) from public;
grant execute on function public.shared_horeca_catalog(text) to anon, authenticated;

-- A stored photo that a shared catalog shows (active product, active collection). Used by the storage
-- policy below, so the shared page can read those photos without an account, and no other photo.
create function public.horeca_photo_is_shared(p_path text) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.horeca_catalog_products p
    join public.horeca_catalog_collections col on col.id = p.collection_id and col.active
    join public.horeca_catalog_share_links l on l.catalog_id = p.catalog_id
    where p.image_path = p_path and p.active)
$$;
revoke all on function public.horeca_photo_is_shared(text) from public;
grant execute on function public.horeca_photo_is_shared(text) to anon, authenticated;

create policy horeca_catalog_images_shared_read on storage.objects for select to anon, authenticated
  using (bucket_id = 'horeca-catalog-images' and public.horeca_photo_is_shared(name));
