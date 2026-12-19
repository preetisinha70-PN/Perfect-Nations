// The member's profile photo (19 Dec 2026; Preeti Sinha, President and CEO: "I need to be able to upload my profile
// photo. Please add feature").
// The photo is chosen from the phone's photos (the system picker needs no permission), cut to a square from its
// centre, made 640 pixels across as a JPEG and uploaded to <member id>/profile/. Like every photo in the Community it
// is checked by the AI reviewer before others see it; the member sees it at once, marked while it waits.
import * as ImagePicker from 'expo-image-picker';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { Platform } from 'react-native';
import { supabase } from './supabase';
import { photoUrl } from './data';

const SIDE = 640;
const bucket = () => supabase.storage.from('post-photos');

// The photo waiting for its check, if any: its public address, for the member's own eyes.
export async function myPendingPhoto(uid: string): Promise<string | null> {
  const { data } = await supabase.from('profile_photos').select('path').eq('member_id', uid).eq('ai_status', 'pending')
    .order('created_at', { ascending: false }).limit(1).maybeSingle();
  return data?.path ? photoUrl(data.path as string) : null;
}

// Returns the new photo's local address to show at once, null when the member closed the picker, or throws with a
// line to show.
export async function chooseProfilePhoto(uid: string): Promise<string | null> {
  const r = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'], quality: 1,
    // Phones offer a square crop; on the web the centre is taken below.
    allowsEditing: Platform.OS !== 'web', aspect: [1, 1],
  });
  if (r.canceled || !r.assets?.length) return null;
  const a = r.assets[0];
  const w = a.width || SIDE, h = a.height || SIDE;
  const side = Math.min(w, h);
  const actions = [
    ...(w !== h ? [{ crop: { originX: Math.floor((w - side) / 2), originY: Math.floor((h - side) / 2), width: side, height: side } }] : []),
    ...(side > SIDE ? [{ resize: { width: SIDE, height: SIDE } }] : []),
  ];
  const out = await manipulateAsync(a.uri, actions, { compress: 0.85, format: SaveFormat.JPEG, base64: true });
  const bin = atob(out.base64 ?? '');
  const bytes = new Uint8Array(bin.length);
  for (let k = 0; k < bin.length; k++) bytes[k] = bin.charCodeAt(k);
  const path = `${uid}/profile/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const up = await bucket().upload(path, bytes.buffer, { contentType: 'image/jpeg', upsert: false });
  if (up.error) throw new Error(/row-level security/i.test(up.error.message) ? 'Posting is paused for this account.' : 'The photo could not be uploaded. Check the connection and try again.');
  const { data, error } = await supabase.rpc('add_profile_photo', { p_path: path, p_width: out.width, p_height: out.height });
  if (error) {
    await bucket().remove([path]);
    throw new Error(/a day at most/i.test(error.message) ? 'Ten new profile photos a day at most. Try again tomorrow.' : /paused/i.test(error.message) ? 'Posting is paused for this account.' : error.message);
  }
  const gone = ((data as { remove?: string[] } | null)?.remove ?? []).filter(Boolean);
  if (gone.length) await bucket().remove(gone);
  return out.uri;
}

export async function removeProfilePhoto(): Promise<void> {
  const { data, error } = await supabase.rpc('remove_profile_photo');
  if (error) throw new Error(error.message);
  const gone = ((data as string[] | null) ?? []).filter(Boolean);
  if (gone.length) await bucket().remove(gone);
}
