-- Public access for all published lessons/resources in a free course.
-- Paid course lessons remain limited to free previews or enrolled students.
CREATE POLICY "Public can view published lessons in free courses"
ON public.course_lessons
FOR SELECT
TO anon, authenticated
USING (
  status = 'published'
  AND EXISTS (
    SELECT 1
    FROM public.course_chapters ch
    JOIN public.course_units u ON u.id = ch.unit_id
    JOIN public.course_board_mappings bm ON bm.id = u.board_mapping_id
    JOIN public.courses c ON c.id = bm.course_id
    WHERE ch.id = course_lessons.chapter_id
      AND bm.is_active = true
      AND c.status = 'published'
      AND (c.is_free IS TRUE OR c.price = 0)
  )
);

CREATE POLICY "Public can view published resources in free courses"
ON public.course_resources
FOR SELECT
TO anon, authenticated
USING (
  status = 'published'
  AND EXISTS (
    SELECT 1
    FROM public.course_lessons l
    JOIN public.course_chapters ch ON ch.id = l.chapter_id
    JOIN public.course_units u ON u.id = ch.unit_id
    JOIN public.course_board_mappings bm ON bm.id = u.board_mapping_id
    JOIN public.courses c ON c.id = bm.course_id
    WHERE l.id = course_resources.lesson_id
      AND l.status = 'published'
      AND bm.is_active = true
      AND c.status = 'published'
      AND (c.is_free IS TRUE OR c.price = 0)
  )
);

-- This function is intended to run only as the auth.users insert trigger.
-- Prevent direct RPC invocation by public client roles.
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
