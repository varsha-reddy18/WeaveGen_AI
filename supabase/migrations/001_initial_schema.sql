-- WeaveGen AI - Phase 3: Initial PostgreSQL Schema (15 tables)
-- Run in Supabase Dashboard -> SQL Editor (or via supabase db push).

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Shared trigger helper to keep updated_at current
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- 1. profiles (linked 1:1 to auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL DEFAULT 'artisan' CHECK (role IN ('artisan', 'designer', 'admin')),
  role_selected BOOLEAN NOT NULL DEFAULT FALSE,
  avatar_url TEXT,
  avatar_path TEXT,
  bio TEXT NOT NULL DEFAULT '',
  preferred_region TEXT NOT NULL DEFAULT 'Telangana',
  preferred_colors JSONB NOT NULL DEFAULT '["#681C2B", "#C6A15B", "#FAF6EF"]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. user_preferences
CREATE TABLE IF NOT EXISTS public.user_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  email_notifications BOOLEAN NOT NULL DEFAULT TRUE,
  community_notifications BOOLEAN NOT NULL DEFAULT TRUE,
  generation_notifications BOOLEAN NOT NULL DEFAULT TRUE,
  default_symmetry TEXT NOT NULL DEFAULT 'Horizontal' CHECK (default_symmetry IN ('Horizontal', 'Vertical', 'Radial', 'None')),
  default_density TEXT NOT NULL DEFAULT 'Medium' CHECK (default_density IN ('Low', 'Medium', 'High')),
  default_product TEXT NOT NULL DEFAULT 'Saree',
  privacy_public_profile BOOLEAN NOT NULL DEFAULT TRUE,
  privacy_show_activity BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. generation_jobs
CREATE TABLE IF NOT EXISTS public.generation_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'running', 'completed', 'failed')),
  motif TEXT NOT NULL,
  region TEXT NOT NULL DEFAULT 'Other',
  color_palette JSONB NOT NULL DEFAULT '[]'::jsonb,
  symmetry TEXT NOT NULL DEFAULT 'Horizontal' CHECK (symmetry IN ('Horizontal', 'Vertical', 'Radial', 'None')),
  pattern_density TEXT NOT NULL DEFAULT 'Medium' CHECK (pattern_density IN ('Low', 'Medium', 'High')),
  num_variations INT NOT NULL DEFAULT 6 CHECK (num_variations BETWEEN 1 AND 12),
  reference_image_url TEXT,
  reference_storage_path TEXT,
  model_version TEXT,
  processing_ms INT,
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

-- 4. design_variations
CREATE TABLE IF NOT EXISTS public.design_variations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  job_id UUID NOT NULL REFERENCES public.generation_jobs(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  variation_index INT NOT NULL CHECK (variation_index >= 1),
  image_url TEXT,
  storage_path TEXT NOT NULL,
  conditions JSONB NOT NULL DEFAULT '{}'::jsonb,
  seed INT,
  is_selected BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (job_id, variation_index)
);

-- 5. designs
CREATE TABLE IF NOT EXISTS public.designs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  motif TEXT NOT NULL DEFAULT 'Floral',
  region TEXT NOT NULL DEFAULT 'Telangana',
  product_type TEXT NOT NULL DEFAULT 'Saree',
  symmetry TEXT NOT NULL DEFAULT 'Horizontal' CHECK (symmetry IN ('Horizontal', 'Vertical', 'Radial', 'None')),
  pattern_density TEXT NOT NULL DEFAULT 'Medium' CHECK (pattern_density IN ('Low', 'Medium', 'High')),
  color_palette JSONB NOT NULL DEFAULT '[]'::jsonb,
  image_url TEXT,
  storage_path TEXT,
  source_variation_id UUID REFERENCES public.design_variations(id) ON DELETE SET NULL,
  parent_design_id UUID REFERENCES public.designs(id) ON DELETE SET NULL,
  is_public BOOLEAN NOT NULL DEFAULT FALSE,
  is_ai_generated BOOLEAN NOT NULL DEFAULT FALSE,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. design_collections
CREATE TABLE IF NOT EXISTS public.design_collections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, name)
);

-- 7. collection_items
CREATE TABLE IF NOT EXISTS public.collection_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  collection_id UUID NOT NULL REFERENCES public.design_collections(id) ON DELETE CASCADE,
  design_id UUID NOT NULL REFERENCES public.designs(id) ON DELETE CASCADE,
  added_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (collection_id, design_id)
);

-- 8. design_favourites
CREATE TABLE IF NOT EXISTS public.design_favourites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  design_id UUID NOT NULL REFERENCES public.designs(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, design_id)
);

-- 9. design_analysis
CREATE TABLE IF NOT EXISTS public.design_analysis (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  design_id UUID REFERENCES public.designs(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  dominant_colors JSONB NOT NULL DEFAULT '[]'::jsonb,
  color_percentages JSONB NOT NULL DEFAULT '[]'::jsonb,
  color_distance NUMERIC(8, 3),
  horizontal_symmetry NUMERIC(5, 4),
  vertical_symmetry NUMERIC(5, 4),
  radial_symmetry NUMERIC(5, 4),
  pattern_density_score NUMERIC(5, 4),
  density_label TEXT,
  similarity_score NUMERIC(5, 4),
  similarity_method TEXT,
  traditional_style_match TEXT,
  insights JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. community_posts
CREATE TABLE IF NOT EXISTS public.community_posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  design_id UUID REFERENCES public.designs(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  caption TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL,
  storage_path TEXT,
  tags TEXT[] NOT NULL DEFAULT '{}',
  challenge_name TEXT,
  visibility TEXT NOT NULL DEFAULT 'public' CHECK (visibility IN ('public', 'hidden', 'flagged')),
  likes_count INT NOT NULL DEFAULT 0 CHECK (likes_count >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. community_likes
CREATE TABLE IF NOT EXISTS public.community_likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (post_id, user_id)
);

-- 12. assistant_conversations
CREATE TABLE IF NOT EXISTS public.assistant_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL DEFAULT 'New Design Chat',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. assistant_messages
CREATE TABLE IF NOT EXISTS public.assistant_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.assistant_conversations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  provider TEXT NOT NULL DEFAULT 'local',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. notifications
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'info' CHECK (type IN ('info', 'success', 'warning', 'community', 'generation')),
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. dataset_images
CREATE TABLE IF NOT EXISTS public.dataset_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  filename TEXT NOT NULL,
  source_folder TEXT NOT NULL,
  storage_path TEXT,
  image_url TEXT,
  width INT CHECK (width > 0),
  height INT CHECK (height > 0),
  motif_label TEXT,
  dominant_colors JSONB NOT NULL DEFAULT '[]'::jsonb,
  symmetry_label TEXT,
  density_label TEXT,
  region_label TEXT,
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  verified_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_generation_jobs_user_created ON public.generation_jobs(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_design_variations_job ON public.design_variations(job_id, variation_index);
CREATE INDEX IF NOT EXISTS idx_designs_user_created ON public.designs(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_designs_public ON public.designs(is_public) WHERE is_public = TRUE;
CREATE INDEX IF NOT EXISTS idx_design_favourites_user ON public.design_favourites(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_design_analysis_design ON public.design_analysis(design_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_community_posts_feed ON public.community_posts(visibility, created_at DESC, likes_count DESC);
CREATE INDEX IF NOT EXISTS idx_community_posts_tags ON public.community_posts USING GIN(tags);
CREATE INDEX IF NOT EXISTS idx_community_likes_post ON public.community_likes(post_id);
CREATE INDEX IF NOT EXISTS idx_assistant_messages_conv ON public.assistant_messages(conversation_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON public.notifications(user_id, is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_dataset_images_verified ON public.dataset_images(verified, source_folder);

-- updated_at triggers
DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_user_preferences_updated_at ON public.user_preferences;
CREATE TRIGGER trg_user_preferences_updated_at BEFORE UPDATE ON public.user_preferences FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_designs_updated_at ON public.designs;
CREATE TRIGGER trg_designs_updated_at BEFORE UPDATE ON public.designs FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_design_collections_updated_at ON public.design_collections;
CREATE TRIGGER trg_design_collections_updated_at BEFORE UPDATE ON public.design_collections FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_community_posts_updated_at ON public.community_posts;
CREATE TRIGGER trg_community_posts_updated_at BEFORE UPDATE ON public.community_posts FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_assistant_conversations_updated_at ON public.assistant_conversations;
CREATE TRIGGER trg_assistant_conversations_updated_at BEFORE UPDATE ON public.assistant_conversations FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_dataset_images_updated_at ON public.dataset_images;
CREATE TRIGGER trg_dataset_images_updated_at BEFORE UPDATE ON public.dataset_images FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Auto-create profile + preferences when a new auth.users row is created
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', ''),
    NEW.raw_user_meta_data->>'avatar_url'
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_preferences (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Keep community_posts.likes_count synchronized with community_likes
CREATE OR REPLACE FUNCTION public.sync_post_likes_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.community_posts SET likes_count = likes_count + 1 WHERE id = NEW.post_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.community_posts SET likes_count = GREATEST(likes_count - 1, 0) WHERE id = OLD.post_id;
    RETURN OLD;
  END IF;
  RETURN NULL;
END;
$$;

DROP TRIGGER IF EXISTS trg_community_likes_insert ON public.community_likes;
CREATE TRIGGER trg_community_likes_insert
  AFTER INSERT ON public.community_likes
  FOR EACH ROW EXECUTE FUNCTION public.sync_post_likes_count();

DROP TRIGGER IF EXISTS trg_community_likes_delete ON public.community_likes;
CREATE TRIGGER trg_community_likes_delete
  AFTER DELETE ON public.community_likes
  FOR EACH ROW EXECUTE FUNCTION public.sync_post_likes_count();
