-- ============================================================================
-- MyCareer Journey — Migration 202612290005: Christmas & New Year Special Effects Upgrade
-- Non-destructive incremental migration extending public.seasonal_settings with:
--   - enable_christmas_tree, enable_santa_claus, enable_new_year_banner
--   - snowflake_size, rotation_speed, glow_intensity, confetti_intensity, santa_frequency
--   - new_year_text, new_year_year, timezone (Asia/Jakarta)
-- ============================================================================

ALTER TABLE public.seasonal_settings
  ADD COLUMN IF NOT EXISTS enable_christmas_tree BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS enable_santa_claus BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS enable_new_year_banner BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS snowflake_size INTEGER NOT NULL DEFAULT 100
    CHECK (snowflake_size BETWEEN 50 AND 160),
  ADD COLUMN IF NOT EXISTS rotation_speed INTEGER NOT NULL DEFAULT 50
    CHECK (rotation_speed BETWEEN 0 AND 100),
  ADD COLUMN IF NOT EXISTS glow_intensity INTEGER NOT NULL DEFAULT 60
    CHECK (glow_intensity BETWEEN 10 AND 100),
  ADD COLUMN IF NOT EXISTS confetti_intensity INTEGER NOT NULL DEFAULT 50
    CHECK (confetti_intensity BETWEEN 10 AND 100),
  ADD COLUMN IF NOT EXISTS santa_frequency INTEGER NOT NULL DEFAULT 40
    CHECK (santa_frequency BETWEEN 10 AND 100),
  ADD COLUMN IF NOT EXISTS new_year_text TEXT NOT NULL DEFAULT 'Happy New Year',
  ADD COLUMN IF NOT EXISTS new_year_year INTEGER NOT NULL DEFAULT 2027
    CHECK (new_year_year BETWEEN 2020 AND 2100),
  ADD COLUMN IF NOT EXISTS timezone TEXT NOT NULL DEFAULT 'Asia/Jakarta';
