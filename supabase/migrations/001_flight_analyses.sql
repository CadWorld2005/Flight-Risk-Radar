-- FlightRiskRadar: Supabase Schema Migration
-- Run this in the Supabase SQL Editor:
-- https://supabase.com/dashboard/project/rqgsnueqtbtsynvqbtml/sql/new

-- ─── flight_analyses ──────────────────────────────────────────────────────────
-- Stores every flight risk analysis run by users.
-- Feeds the dashboard stats cards and recent flights panel.

CREATE TABLE IF NOT EXISTS public.flight_analyses (
  id           UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id      TEXT,                                    -- NULL = anonymous visitor
  flight_number TEXT,                                   -- e.g. "EK203"
  airline      TEXT,                                    -- e.g. "Emirates"
  origin       TEXT NOT NULL,                           -- IATA e.g. "DEL"
  destination  TEXT NOT NULL,                           -- IATA e.g. "DXB"
  flight_date  TEXT,                                    -- "YYYY-MM-DD"
  dep_time     TEXT,                                    -- "HH:MM"
  risk_score   INTEGER NOT NULL CHECK (risk_score BETWEEN 0 AND 100),
  risk_level   TEXT NOT NULL CHECK (risk_level IN ('Low', 'Medium', 'High')),
  price        NUMERIC(10, 2),
  currency     TEXT,
  analyzed_at  TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Index for fast recent-flights queries
CREATE INDEX IF NOT EXISTS idx_flight_analyses_analyzed_at
  ON public.flight_analyses (analyzed_at DESC);

-- Index for stats queries
CREATE INDEX IF NOT EXISTS idx_flight_analyses_risk_level
  ON public.flight_analyses (risk_level);

-- Enable Row Level Security
ALTER TABLE public.flight_analyses ENABLE ROW LEVEL SECURITY;

-- Allow anonymous read/write (hackathon mode — no auth required)
DROP POLICY IF EXISTS "anon_all" ON public.flight_analyses;
CREATE POLICY "anon_all"
  ON public.flight_analyses
  FOR ALL
  TO anon
  USING (true)
  WITH CHECK (true);
