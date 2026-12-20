-- 19 Dec 2026: the trigger that keeps excluded deals out reads private.deal_exclusions, which the imports (service
-- role, through the API) cannot see, so every import failed with "permission denied for schema private". It now runs
-- with its owner's rights, as the other private functions do.
alter function private.skip_excluded_deal() security definer set search_path = '';
