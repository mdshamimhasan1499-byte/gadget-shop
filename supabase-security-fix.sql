-- Gadget Shop security hardening
-- Run once in Supabase Dashboard > SQL Editor.
-- Assumes public.admin_users has a UUID column named user_id containing the owner's auth.users.id.

-- Admin membership table: users can read only their own membership row.
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.admin_users FROM anon, authenticated;
GRANT SELECT ON TABLE public.admin_users TO authenticated;

DROP POLICY IF EXISTS "Admins can view own admin record" ON public.admin_users;
CREATE POLICY "Admins can view own admin record"
ON public.admin_users
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

-- Product catalog remains publicly readable; writes require an admin_users membership row.
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated admins can add products" ON public.products;
DROP POLICY IF EXISTS "Authenticated admins can edit products" ON public.products;
DROP POLICY IF EXISTS "Authenticated admins can delete products" ON public.products;
DROP POLICY IF EXISTS "Only admins can add products" ON public.products;
DROP POLICY IF EXISTS "Only admins can edit products" ON public.products;
DROP POLICY IF EXISTS "Only admins can delete products" ON public.products;

CREATE POLICY "Only admins can add products"
ON public.products FOR INSERT TO authenticated
WITH CHECK (EXISTS (
  SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()
));

CREATE POLICY "Only admins can edit products"
ON public.products FOR UPDATE TO authenticated
USING (EXISTS (
  SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()
))
WITH CHECK (EXISTS (
  SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()
));

CREATE POLICY "Only admins can delete products"
ON public.products FOR DELETE TO authenticated
USING (EXISTS (
  SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()
));

-- Product photos are public to view, but only admins may upload, update or delete them.
DROP POLICY IF EXISTS "Authenticated admins can upload product images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated admins can update product images" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated admins can delete product images" ON storage.objects;
DROP POLICY IF EXISTS "Only admins can upload product images" ON storage.objects;
DROP POLICY IF EXISTS "Only admins can update product images" ON storage.objects;
DROP POLICY IF EXISTS "Only admins can delete product images" ON storage.objects;

CREATE POLICY "Only admins can upload product images"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'product-images'
  AND EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid())
);

CREATE POLICY "Only admins can update product images"
ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'product-images'
  AND EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid())
)
WITH CHECK (
  bucket_id = 'product-images'
  AND EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid())
);

CREATE POLICY "Only admins can delete product images"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'product-images'
  AND EXISTS (SELECT 1 FROM public.admin_users WHERE user_id = auth.uid())
);
