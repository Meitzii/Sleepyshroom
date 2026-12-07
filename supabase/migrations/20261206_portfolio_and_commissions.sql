-- Cheumeitzii Portfolio & Commissions Migration
-- Run this SQL in your Supabase SQL Editor to enable persistent Portfolio Artworks,
-- Commission Packages, and Commission Queue / Request tracking in Postgres.

-- 1. Portfolio Artworks (Explore Showcase)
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

DROP POLICY IF EXISTS "Public read published portfolio artworks" ON public.portfolio_artworks;
CREATE POLICY "Public read published portfolio artworks"
  ON public.portfolio_artworks
  FOR SELECT
  USING (status = 'published');

DROP POLICY IF EXISTS "Admin manage portfolio artworks" ON public.portfolio_artworks;
CREATE POLICY "Admin manage portfolio artworks"
  ON public.portfolio_artworks
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- 2. Commission Packages (4 Core Offerings)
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

ALTER TABLE public.commission_packages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read active commission packages" ON public.commission_packages;
CREATE POLICY "Public read active commission packages"
  ON public.commission_packages
  FOR SELECT
  USING (active = true);

DROP POLICY IF EXISTS "Admin manage commission packages" ON public.commission_packages;
CREATE POLICY "Admin manage commission packages"
  ON public.commission_packages
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );

-- 3. Commission Requests & Live Queue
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

ALTER TABLE public.commission_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public create commission requests" ON public.commission_requests;
CREATE POLICY "Public create commission requests"
  ON public.commission_requests
  FOR INSERT
  WITH CHECK (accepted_terms = true);

DROP POLICY IF EXISTS "Admin manage commission requests" ON public.commission_requests;
CREATE POLICY "Admin manage commission requests"
  ON public.commission_requests
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    )
  );
