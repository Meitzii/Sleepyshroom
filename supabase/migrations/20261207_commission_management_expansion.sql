-- Cheumeitzii Complete Portfolio & Commission Management Setup + Expansion
-- Safe, idempotent, and all-in-one: runs cleanly whether tables exist or not.
-- Paste this into Supabase Dashboard -> SQL Editor -> New Query -> Run.

-- 1. Ensure public.is_admin() helper exists
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = auth.uid()
      AND (
        lower(coalesce(p.role, '')) = 'admin'
        or lower(coalesce(p.email, '')) in ('shop.sleepyshroom@gmail.com', 'angelmusniosida376@gmail.com')
      )
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM public;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- 2. Portfolio Artworks (Explore Showcase)
CREATE TABLE IF NOT EXISTS public.portfolio_artworks (
  id text PRIMARY KEY,
  title text NOT NULL,
  category text NOT NULL DEFAULT 'digital-illustration',
  collection_name text DEFAULT '',
  image_url text NOT NULL,
  caption text DEFAULT '',
  description text DEFAULT '',
  year_label text DEFAULT '2026',
  medium text DEFAULT 'Digital Illustration',
  featured boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 1,
  status text NOT NULL DEFAULT 'published',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.portfolio_artworks ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON TABLE public.portfolio_artworks TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.portfolio_artworks TO authenticated;
GRANT ALL ON TABLE public.portfolio_artworks TO service_role;

DROP POLICY IF EXISTS "Public read published portfolio artworks" ON public.portfolio_artworks;
CREATE POLICY "Public read published portfolio artworks"
  ON public.portfolio_artworks
  FOR SELECT
  USING (status = 'published');

DROP POLICY IF EXISTS "Admin manage portfolio artworks" ON public.portfolio_artworks;
CREATE POLICY "Admin manage portfolio artworks"
  ON public.portfolio_artworks
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 3. Commission Packages / Listings
CREATE TABLE IF NOT EXISTS public.commission_packages (
  id text PRIMARY KEY,
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  subtitle text DEFAULT '',
  description text NOT NULL,
  base_price numeric(10, 2) NOT NULL DEFAULT 12.00,
  price_range text DEFAULT '',
  turnaround_days text DEFAULT '5–10 days',
  sample_images jsonb NOT NULL DEFAULT '[]'::jsonb,
  included_items jsonb NOT NULL DEFAULT '[]'::jsonb,
  addons jsonb NOT NULL DEFAULT '[]'::jsonb,
  active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 1,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.commission_packages
  ADD COLUMN IF NOT EXISTS price_range text DEFAULT '';

ALTER TABLE public.commission_packages ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON TABLE public.commission_packages TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.commission_packages TO authenticated;
GRANT ALL ON TABLE public.commission_packages TO service_role;

DROP POLICY IF EXISTS "Public read active commission packages" ON public.commission_packages;
CREATE POLICY "Public read active commission packages"
  ON public.commission_packages
  FOR SELECT
  USING (active = true);

DROP POLICY IF EXISTS "Admin manage commission packages" ON public.commission_packages;
CREATE POLICY "Admin manage commission packages"
  ON public.commission_packages
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 4. Commission Requests, Active Tracker & Completed Archive
CREATE TABLE IF NOT EXISTS public.commission_requests (
  id text PRIMARY KEY,
  ticket_number text NOT NULL UNIQUE,
  package_id text NOT NULL,
  package_title text NOT NULL,
  client_name text NOT NULL,
  client_handle text DEFAULT '',
  client_email text NOT NULL,
  preferred_contact text DEFAULT 'email',
  selected_addons jsonb NOT NULL DEFAULT '[]'::jsonb,
  estimated_total numeric(10, 2) NOT NULL DEFAULT 0,
  budget text DEFAULT '',
  deadline text DEFAULT '',
  character_brief text NOT NULL,
  reference_urls text DEFAULT '',
  attachments jsonb NOT NULL DEFAULT '[]'::jsonb,
  stage text NOT NULL DEFAULT 'pending_review',
  progress_percent integer NOT NULL DEFAULT 10,
  payment_status text NOT NULL DEFAULT 'unpaid',
  accepted_terms boolean NOT NULL DEFAULT false,
  artist_notes text DEFAULT '',
  private_admin_notes text DEFAULT '',
  completed_work_url text DEFAULT '',
  completed_notes text DEFAULT '',
  completed_at timestamptz,
  show_in_public_queue boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.commission_requests
  ADD COLUMN IF NOT EXISTS budget text DEFAULT '',
  ADD COLUMN IF NOT EXISTS deadline text DEFAULT '',
  ADD COLUMN IF NOT EXISTS attachments jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS private_admin_notes text DEFAULT '',
  ADD COLUMN IF NOT EXISTS completed_work_url text DEFAULT '',
  ADD COLUMN IF NOT EXISTS completed_notes text DEFAULT '',
  ADD COLUMN IF NOT EXISTS completed_at timestamptz;

ALTER TABLE public.commission_requests ENABLE ROW LEVEL SECURITY;
GRANT INSERT ON TABLE public.commission_requests TO anon, authenticated;
GRANT SELECT, UPDATE, DELETE ON TABLE public.commission_requests TO authenticated;
GRANT ALL ON TABLE public.commission_requests TO service_role;

DROP POLICY IF EXISTS "Public create commission requests" ON public.commission_requests;
CREATE POLICY "Public create commission requests"
  ON public.commission_requests
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (accepted_terms = true);

DROP POLICY IF EXISTS "Admin manage commission requests" ON public.commission_requests;
CREATE POLICY "Admin manage commission requests"
  ON public.commission_requests
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Refresh PostgREST schema cache immediately
NOTIFY pgrst, 'reload schema';
