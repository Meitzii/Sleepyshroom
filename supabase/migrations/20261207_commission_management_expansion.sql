-- Cheumeitzii Commission Management Expansion Migration
-- Run this SQL in your Supabase SQL Editor if you already ran 20261206_portfolio_and_commissions.sql.
-- Safe and idempotent: uses ADD COLUMN IF NOT EXISTS.

-- 1. Expand commission_packages with optional price_range
ALTER TABLE public.commission_packages
  ADD COLUMN IF NOT EXISTS price_range text DEFAULT '';

-- 2. Expand commission_requests with budget, deadline, attachments, private admin notes, and completed delivery fields
ALTER TABLE public.commission_requests
  ADD COLUMN IF NOT EXISTS budget text DEFAULT '',
  ADD COLUMN IF NOT EXISTS deadline text DEFAULT '',
  ADD COLUMN IF NOT EXISTS attachments jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS private_admin_notes text DEFAULT '',
  ADD COLUMN IF NOT EXISTS completed_work_url text DEFAULT '',
  ADD COLUMN IF NOT EXISTS completed_notes text DEFAULT '',
  ADD COLUMN IF NOT EXISTS completed_at timestamptz;
