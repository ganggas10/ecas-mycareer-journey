-- ============================================================================
-- MyCareer Journey — Migration 202612290004: Seasonal Effects (Christmas & New Year)
-- Global admin-controlled seasonal theme configuration persisted in PostgreSQL.
-- Non-destructive incremental migration.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.seasonal_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key TEXT NOT NULL UNIQUE DEFAULT 'global',

  -- Main Controls
  is_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  activation_mode TEXT NOT NULL DEFAULT 'manual'
    CHECK (activation_mode IN ('manual', 'auto')),
  theme_type TEXT NOT NULL DEFAULT 'christmas_new_year'
    CHECK (theme_type IN ('christmas', 'new_year', 'christmas_new_year')),
  animation_intensity TEXT NOT NULL DEFAULT 'medium'
    CHECK (animation_intensity IN ('low', 'medium', 'high')),

  -- Individual Effect Toggles
  enable_snowfall BOOLEAN NOT NULL DEFAULT TRUE,
  enable_christmas_decorations BOOLEAN NOT NULL DEFAULT TRUE,
  enable_christmas_lights BOOLEAN NOT NULL DEFAULT TRUE,
  enable_new_year_fireworks BOOLEAN NOT NULL DEFAULT TRUE,
  enable_new_year_confetti BOOLEAN NOT NULL DEFAULT TRUE,
  enable_sparkle_effect BOOLEAN NOT NULL DEFAULT TRUE,

  -- Automatic Period Schedule
  start_date TIMESTAMPTZ NULL,
  end_date TIMESTAMPTZ NULL,

  -- Fine-grained Display Tuning
  snow_intensity INTEGER NOT NULL DEFAULT 55 CHECK (snow_intensity BETWEEN 10 AND 100),
  animation_speed INTEGER NOT NULL DEFAULT 50 CHECK (animation_speed BETWEEN 10 AND 100),
  particle_count INTEGER NOT NULL DEFAULT 60 CHECK (particle_count BETWEEN 10 AND 150),
  firework_intensity INTEGER NOT NULL DEFAULT 45 CHECK (firework_intensity BETWEEN 10 AND 100),

  updated_by UUID NULL REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (start_date IS NULL OR end_date IS NULL OR end_date >= start_date)
);

DROP TRIGGER IF EXISTS trg_seasonal_settings_updated_at ON public.seasonal_settings;
CREATE TRIGGER trg_seasonal_settings_updated_at
  BEFORE UPDATE ON public.seasonal_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Enable RLS: everyone (public/anon + all logged-in roles) can READ global settings;
-- ONLY Administrators can INSERT/UPDATE/DELETE.
ALTER TABLE public.seasonal_settings ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.seasonal_settings TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.seasonal_settings TO authenticated;

DROP POLICY IF EXISTS "Anyone can read global seasonal settings" ON public.seasonal_settings;
CREATE POLICY "Anyone can read global seasonal settings"
  ON public.seasonal_settings FOR SELECT
  TO anon, authenticated
  USING (setting_key = 'global');

DROP POLICY IF EXISTS "Only admins manage seasonal settings" ON public.seasonal_settings;
CREATE POLICY "Only admins manage seasonal settings"
  ON public.seasonal_settings FOR ALL
  TO authenticated
  USING (public.is_admin((select auth.uid())))
  WITH CHECK (public.is_admin((select auth.uid())));

-- Seed singleton default row (disabled by default until Admin enables it)
INSERT INTO public.seasonal_settings (
  setting_key,
  is_enabled,
  activation_mode,
  theme_type,
  animation_intensity,
  enable_snowfall,
  enable_christmas_decorations,
  enable_christmas_lights,
  enable_new_year_fireworks,
  enable_new_year_confetti,
  enable_sparkle_effect,
  start_date,
  end_date,
  snow_intensity,
  animation_speed,
  particle_count,
  firework_intensity
)
VALUES (
  'global',
  FALSE,
  'manual',
  'christmas_new_year',
  'medium',
  TRUE,
  TRUE,
  TRUE,
  TRUE,
  TRUE,
  TRUE,
  make_timestamptz(EXTRACT(YEAR FROM NOW())::INT, 12, 15, 0, 0, 0, 'Asia/Jakarta'),
  make_timestamptz(EXTRACT(YEAR FROM NOW())::INT + 1, 1, 5, 23, 59, 59, 'Asia/Jakarta'),
  55,
  50,
  60,
  45
)
ON CONFLICT (setting_key) DO NOTHING;
