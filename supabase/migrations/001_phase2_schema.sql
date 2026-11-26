-- ==============================================================================
-- GAMBITIQ PHASE 2: DATABASE MIGRATION
-- Core Schema: Profiles, Linked Profiles, Chess Games, Import Jobs, RLS & Grants
-- ==============================================================================

-- 1. Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 2. Profiles Table
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    display_name TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Linked External Chess Profiles (Public handles for import tracking)
CREATE TABLE IF NOT EXISTS public.linked_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    provider TEXT NOT NULL CHECK (provider IN ('chesscom', 'lichess')),
    username TEXT NOT NULL,
    normalized_username TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    last_imported_at TIMESTAMPTZ,
    CONSTRAINT unique_user_provider_username UNIQUE (user_id, provider, normalized_username)
);

-- 4. Chess Games Table
CREATE TABLE IF NOT EXISTS public.chess_games (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    provider TEXT NOT NULL CHECK (provider IN ('chesscom', 'lichess', 'pgn')),
    provider_game_id TEXT,
    content_hash TEXT NOT NULL,
    external_url TEXT,
    white_player TEXT NOT NULL,
    black_player TEXT NOT NULL,
    white_rating INT CHECK (white_rating IS NULL OR white_rating >= 0),
    black_rating INT CHECK (black_rating IS NULL OR black_rating >= 0),
    white_title TEXT,
    black_title TEXT,
    result TEXT NOT NULL,
    player_color TEXT CHECK (player_color IN ('white', 'black')),
    player_result TEXT CHECK (player_result IN ('win', 'loss', 'draw')),
    played_at TIMESTAMPTZ,
    time_control TEXT,
    game_speed TEXT,
    rated BOOLEAN,
    opening TEXT,
    eco TEXT,
    termination TEXT,
    pgn TEXT NOT NULL,
    clock_data_available BOOLEAN NOT NULL DEFAULT false,
    source_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Deduplication Constraints & Indexes
CREATE UNIQUE INDEX IF NOT EXISTS idx_chess_games_unique_provider_game
ON public.chess_games(user_id, provider, provider_game_id)
WHERE provider_game_id IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_chess_games_unique_content_hash
ON public.chess_games(user_id, content_hash);

CREATE INDEX IF NOT EXISTS idx_chess_games_user_id ON public.chess_games(user_id);
CREATE INDEX IF NOT EXISTS idx_chess_games_played_at ON public.chess_games(played_at DESC);
CREATE INDEX IF NOT EXISTS idx_chess_games_user_played_at ON public.chess_games(user_id, played_at DESC NULLS LAST);
CREATE INDEX IF NOT EXISTS idx_chess_games_provider ON public.chess_games(provider);
CREATE INDEX IF NOT EXISTS idx_chess_games_result ON public.chess_games(result);
CREATE INDEX IF NOT EXISTS idx_chess_games_opening ON public.chess_games(opening);
CREATE INDEX IF NOT EXISTS idx_chess_games_game_speed ON public.chess_games(game_speed);

-- 5. Import Jobs Table
CREATE TABLE IF NOT EXISTS public.import_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    provider TEXT NOT NULL CHECK (provider IN ('chesscom', 'lichess', 'pgn')),
    username TEXT,
    status TEXT NOT NULL CHECK (status IN ('pending', 'running', 'completed', 'partially_completed', 'failed')),
    requested_limit INT NOT NULL DEFAULT 50 CHECK (requested_limit > 0),
    fetched_count INT NOT NULL DEFAULT 0 CHECK (fetched_count >= 0),
    inserted_count INT NOT NULL DEFAULT 0 CHECK (inserted_count >= 0),
    duplicate_count INT NOT NULL DEFAULT 0 CHECK (duplicate_count >= 0),
    skipped_count INT NOT NULL DEFAULT 0 CHECK (skipped_count >= 0),
    error_count INT NOT NULL DEFAULT 0 CHECK (error_count >= 0),
    safe_error_message TEXT,
    resume_cursor JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_import_jobs_user_id ON public.import_jobs(user_id, created_at DESC);

-- 6. Explicit Table Privileges (Defense-in-Depth alongside RLS)
REVOKE ALL PRIVILEGES
ON TABLE
    public.profiles,
    public.linked_profiles,
    public.chess_games,
    public.import_jobs
FROM anon, PUBLIC;

REVOKE ALL PRIVILEGES
ON TABLE
    public.profiles,
    public.linked_profiles,
    public.chess_games,
    public.import_jobs
FROM authenticated;

GRANT USAGE ON SCHEMA public TO authenticated;

-- Profiles allow SELECT/INSERT/UPDATE; account deletion cascades from auth.users
GRANT SELECT, INSERT, UPDATE
ON TABLE public.profiles
TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE
    public.linked_profiles,
    public.chess_games,
    public.import_jobs
TO authenticated;

-- 7. Row Level Security (RLS) Policies
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.linked_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chess_games ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.import_jobs ENABLE ROW LEVEL SECURITY;

-- Profiles Policies (scoped to authenticated user)
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
CREATE POLICY "Users can view their own profile"
ON public.profiles
FOR SELECT
TO authenticated
USING (auth.uid() = id);

DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
CREATE POLICY "Users can insert their own profile"
ON public.profiles
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
CREATE POLICY "Users can update their own profile"
ON public.profiles
FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

-- Linked Profiles Policies (scoped to authenticated user across full CRUD)
DROP POLICY IF EXISTS "Users can manage their linked profiles" ON public.linked_profiles;
DROP POLICY IF EXISTS "Users can view their own linked profiles" ON public.linked_profiles;
CREATE POLICY "Users can view their own linked profiles"
ON public.linked_profiles
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own linked profiles" ON public.linked_profiles;
CREATE POLICY "Users can insert their own linked profiles"
ON public.linked_profiles
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own linked profiles" ON public.linked_profiles;
CREATE POLICY "Users can update their own linked profiles"
ON public.linked_profiles
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own linked profiles" ON public.linked_profiles;
CREATE POLICY "Users can delete their own linked profiles"
ON public.linked_profiles
FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- Chess Games Policies (scoped to authenticated user across full CRUD)
DROP POLICY IF EXISTS "Users can manage their own games" ON public.chess_games;
DROP POLICY IF EXISTS "Users can view their own games" ON public.chess_games;
CREATE POLICY "Users can view their own games"
ON public.chess_games
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own games" ON public.chess_games;
CREATE POLICY "Users can insert their own games"
ON public.chess_games
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own games" ON public.chess_games;
CREATE POLICY "Users can update their own games"
ON public.chess_games
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own games" ON public.chess_games;
CREATE POLICY "Users can delete their own games"
ON public.chess_games
FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- Import Jobs Policies (scoped to authenticated user across full CRUD)
DROP POLICY IF EXISTS "Users can manage their import jobs" ON public.import_jobs;
DROP POLICY IF EXISTS "Users can view their own import jobs" ON public.import_jobs;
CREATE POLICY "Users can view their own import jobs"
ON public.import_jobs
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own import jobs" ON public.import_jobs;
CREATE POLICY "Users can insert their own import jobs"
ON public.import_jobs
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own import jobs" ON public.import_jobs;
CREATE POLICY "Users can update their own import jobs"
ON public.import_jobs
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own import jobs" ON public.import_jobs;
CREATE POLICY "Users can delete their own import jobs"
ON public.import_jobs
FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- 8. Automated updated_at Timestamp Trigger
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    NEW.updated_at = pg_catalog.now();
    RETURN NEW;
END;
$$;

REVOKE ALL
ON FUNCTION public.set_updated_at()
FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS set_profiles_updated_at ON public.profiles;
CREATE TRIGGER set_profiles_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS set_chess_games_updated_at ON public.chess_games;
CREATE TRIGGER set_chess_games_updated_at
    BEFORE UPDATE ON public.chess_games
    FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 9. Automated Profile Creation Trigger on Signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    INSERT INTO public.profiles (id, display_name)
    VALUES (
        NEW.id,
        COALESCE(
            NULLIF(NEW.raw_user_meta_data ->> 'display_name', ''),
            pg_catalog.split_part(NEW.email, '@', 1)
        )
    )
    ON CONFLICT (id) DO NOTHING;

    RETURN NEW;
END;
$$;

REVOKE ALL
ON FUNCTION public.handle_new_user()
FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
