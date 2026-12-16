-- Run this in Supabase > SQL Editor.
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  price numeric(12,2) not null default 0 check (price >= 0),
  description text default '',
  image_url text default '',
  featured boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.products enable row level security;
-- Everyone can view products; only signed-in admin users can change them.
create policy "Public can view products" on public.products for select using (true);
create policy "Authenticated admins can add products" on public.products for insert to authenticated with check (true);
create policy "Authenticated admins can edit products" on public.products for update to authenticated using (true) with check (true);
create policy "Authenticated admins can delete products" on public.products for delete to authenticated using (true);
insert into storage.buckets (id,name,public) values ('product-images','product-images',true) on conflict (id) do nothing;
create policy "Public can view product images" on storage.objects for select using (bucket_id='product-images');
create policy "Authenticated admins can upload product images" on storage.objects for insert to authenticated with check (bucket_id='product-images');
create policy "Authenticated admins can update product images" on storage.objects for update to authenticated using (bucket_id='product-images') with check (bucket_id='product-images');
create policy "Authenticated admins can delete product images" on storage.objects for delete to authenticated using (bucket_id='product-images');
-- IMPORTANT: Create your own admin user in Supabase Authentication > Users.
-- For stronger security, restrict authenticated access to a dedicated admin role before inviting other users.
