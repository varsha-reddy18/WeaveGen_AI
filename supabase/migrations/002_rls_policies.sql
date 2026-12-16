-- WeaveGen AI - Phase 3: Row Level Security (RLS) Policies

-- Helper: checks whether current authenticated user is an admin without RLS recursion
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- Enable RLS on all 15 tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.generation_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.design_variations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.designs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.design_collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collection_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.design_favourites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.design_analysis ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assistant_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assistant_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dataset_images ENABLE ROW LEVEL SECURITY;

-- 1. profiles
DROP POLICY IF EXISTS "profiles_select_own_or_public" ON public.profiles;
CREATE POLICY "profiles_select_own_or_public" ON public.profiles
  FOR SELECT USING (
    auth.uid() = id
    OR public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.user_preferences p
      WHERE p.user_id = profiles.id AND p.privacy_public_profile = TRUE
    )
  );

DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own" ON public.profiles
  FOR INSERT WITH CHECK (
    auth.uid() = id AND role IN ('artisan', 'designer')
  );

-- Prevent role self-escalation to admin on client updates
DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (
    public.is_admin()
    OR (auth.uid() = id AND role IN ('artisan', 'designer'))
  );

-- 2. user_preferences
DROP POLICY IF EXISTS "preferences_owner_all" ON public.user_preferences;
CREATE POLICY "preferences_owner_all" ON public.user_preferences
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 3. generation_jobs
DROP POLICY IF EXISTS "jobs_owner_all" ON public.generation_jobs;
CREATE POLICY "jobs_owner_all" ON public.generation_jobs
  FOR ALL USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id);

-- 4. design_variations
DROP POLICY IF EXISTS "variations_owner_all" ON public.design_variations;
CREATE POLICY "variations_owner_all" ON public.design_variations
  FOR ALL USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id);

-- 5. designs (private by default; readable by others only if is_public = TRUE)
DROP POLICY IF EXISTS "designs_select" ON public.designs;
CREATE POLICY "designs_select" ON public.designs
  FOR SELECT USING (auth.uid() = user_id OR is_public = TRUE OR public.is_admin());

DROP POLICY IF EXISTS "designs_insert" ON public.designs;
CREATE POLICY "designs_insert" ON public.designs
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "designs_update" ON public.designs;
CREATE POLICY "designs_update" ON public.designs
  FOR UPDATE USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "designs_delete" ON public.designs;
CREATE POLICY "designs_delete" ON public.designs
  FOR DELETE USING (auth.uid() = user_id OR public.is_admin());

-- 6. design_collections
DROP POLICY IF EXISTS "collections_owner_all" ON public.design_collections;
CREATE POLICY "collections_owner_all" ON public.design_collections
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 7. collection_items (access governed by parent collection ownership)
DROP POLICY IF EXISTS "collection_items_owner_all" ON public.collection_items;
CREATE POLICY "collection_items_owner_all" ON public.collection_items
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.design_collections c
      WHERE c.id = collection_items.collection_id AND c.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.design_collections c
      WHERE c.id = collection_items.collection_id AND c.user_id = auth.uid()
    )
  );

-- 8. design_favourites
DROP POLICY IF EXISTS "favourites_owner_all" ON public.design_favourites;
CREATE POLICY "favourites_owner_all" ON public.design_favourites
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 9. design_analysis
DROP POLICY IF EXISTS "analysis_owner_all" ON public.design_analysis;
CREATE POLICY "analysis_owner_all" ON public.design_analysis
  FOR ALL USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id);

-- 10. community_posts
DROP POLICY IF EXISTS "community_posts_select" ON public.community_posts;
CREATE POLICY "community_posts_select" ON public.community_posts
  FOR SELECT USING (
    visibility = 'public' OR auth.uid() = user_id OR public.is_admin()
  );

DROP POLICY IF EXISTS "community_posts_insert" ON public.community_posts;
CREATE POLICY "community_posts_insert" ON public.community_posts
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "community_posts_update" ON public.community_posts;
CREATE POLICY "community_posts_update" ON public.community_posts
  FOR UPDATE USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "community_posts_delete" ON public.community_posts;
CREATE POLICY "community_posts_delete" ON public.community_posts
  FOR DELETE USING (auth.uid() = user_id OR public.is_admin());

-- 11. community_likes
DROP POLICY IF EXISTS "community_likes_select" ON public.community_likes;
CREATE POLICY "community_likes_select" ON public.community_likes
  FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "community_likes_insert" ON public.community_likes;
CREATE POLICY "community_likes_insert" ON public.community_likes
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "community_likes_delete" ON public.community_likes;
CREATE POLICY "community_likes_delete" ON public.community_likes
  FOR DELETE USING (auth.uid() = user_id);

-- 12. assistant_conversations
DROP POLICY IF EXISTS "assistant_conversations_owner_all" ON public.assistant_conversations;
CREATE POLICY "assistant_conversations_owner_all" ON public.assistant_conversations
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 13. assistant_messages
DROP POLICY IF EXISTS "assistant_messages_owner_all" ON public.assistant_messages;
CREATE POLICY "assistant_messages_owner_all" ON public.assistant_messages
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 14. notifications
DROP POLICY IF EXISTS "notifications_owner_all" ON public.notifications;
CREATE POLICY "notifications_owner_all" ON public.notifications
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 15. dataset_images (readable by authenticated users; managed only by admins)
DROP POLICY IF EXISTS "dataset_images_select_auth" ON public.dataset_images;
CREATE POLICY "dataset_images_select_auth" ON public.dataset_images
  FOR SELECT USING (auth.role() = 'authenticated' OR public.is_admin());

DROP POLICY IF EXISTS "dataset_images_admin_write" ON public.dataset_images;
CREATE POLICY "dataset_images_admin_write" ON public.dataset_images
  FOR ALL USING (public.is_admin())
  WITH CHECK (public.is_admin());
