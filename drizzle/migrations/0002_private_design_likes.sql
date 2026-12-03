DROP POLICY IF EXISTS "Likes are viewable by everyone" ON public.design_likes;
CREATE POLICY "Users can view their own likes" ON public.design_likes
FOR SELECT TO authenticated
USING (user_id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.get_design_like_counts()
RETURNS TABLE(design_id uuid, like_count bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT l.design_id, count(*)::bigint
  FROM public.design_likes l
  JOIN public.shared_designs d ON d.id = l.design_id AND d.is_public = true
  GROUP BY l.design_id
$$;
REVOKE EXECUTE ON FUNCTION public.get_design_like_counts() FROM public;
GRANT EXECUTE ON FUNCTION public.get_design_like_counts() TO anon, authenticated, service_role;