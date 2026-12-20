-- The historical updated_at is touched by votes/views; it cannot reliably
-- reconstruct significant content changes. Existing rows deliberately stay NULL.
ALTER TABLE public.channels ADD COLUMN content_updated_at timestamptz;
--> statement-breakpoint
COMMENT ON COLUMN public.channels.content_updated_at IS
  'Last significant channel content or publication-status change; NULL means historical date unknown. Not updated by engagement counters.';
--> statement-breakpoint
CREATE FUNCTION public.track_channel_content_lastmod()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $track$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.content_updated_at := statement_timestamp();
  ELSIF ROW(
    NEW.slug, NEW.title, NEW.description, NEW.telegram_url, NEW.image_url,
    NEW.type, NEW.is_adult, NEW.category_id, NEW.language, NEW.status, NEW.created_at
  ) IS DISTINCT FROM ROW(
    OLD.slug, OLD.title, OLD.description, OLD.telegram_url, OLD.image_url,
    OLD.type, OLD.is_adult, OLD.category_id, OLD.language, OLD.status, OLD.created_at
  ) THEN
    NEW.content_updated_at := statement_timestamp();
  ELSE
    -- Also neutralizes a direct attempt to forge the content timestamp.
    NEW.content_updated_at := OLD.content_updated_at;
  END IF;
  RETURN NEW;
END;
$track$;
--> statement-breakpoint
REVOKE ALL ON FUNCTION public.track_channel_content_lastmod() FROM PUBLIC, anon, authenticated, service_role;
--> statement-breakpoint
-- Runs after channels_a_guard has normalized the final public fields. The
-- separate updated_at trigger and all moderation/payment rules stay untouched.
CREATE TRIGGER channels_content_lastmod
BEFORE INSERT OR UPDATE ON public.channels
FOR EACH ROW EXECUTE FUNCTION public.track_channel_content_lastmod();
