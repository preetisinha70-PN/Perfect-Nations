-- Notifications for the Co-Designer tier: a member asks or is invited (to the Steward-General), and a member is made a Co-Designer.
alter table public.notifications drop constraint if exists notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check check (kind = any (array['like', 'comment', 'connect_request', 'connect_accept', 'room_reply', 'moderation', 'topic', 'repost', 'co_designer_request', 'co_designer']));
