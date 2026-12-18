-- Perfect Nations app: ready for Google Play and the App Store (18 Dec 2026).
-- Both stores require that deleting an account deletes its data. The database removes every row of a deleted member
-- (each table cascades from members), but files in Storage can only be removed through the Storage API, and that
-- API needs read as well as delete rights on the files. Members could delete their own photo files but not read them,
-- so removing them silently did nothing. This lets each member read the files in his or her own folder (the bucket is
-- public, so nothing new becomes visible to anyone else); the app removes them just before delete_my_account().
drop policy if exists "Members read their own post photo files" on storage.objects;
create policy "Members read their own post photo files" on storage.objects for select to authenticated
  using (bucket_id = 'post-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
