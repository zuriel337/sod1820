-- Removes the entry point only. Media data rollback uses its separately approved manifest.
BEGIN;
DROP FUNCTION public.admin_apply_cipher_media_337_v1(text, boolean);
COMMIT;
