// Store purchases of courses in the phone apps (19 Dec 2026). Preeti Sinha, 19 Dec 2026: "I would like options 1 2
// and 3" (3 = buying a course inside the store apps). Google Play Billing now; the App Store once the Apple account
// exists (set STORE_SALES_IOS to true then). Each purchase is checked with the store by the server function
// pn-store-purchase, which opens the course; only then is the purchase finished (acknowledged) on the phone.
// A course is offered for sale only when its product exists in Play Console: until then the course page shows no
// price and no buy button (teach-only), so the same build works before and after the products are created.
import { Platform } from 'react-native';
import {
  fetchProducts, finishTransaction, getAvailablePurchases, initConnection, purchaseErrorListener,
  purchaseUpdatedListener, requestPurchase, type Purchase,
} from 'expo-iap';
import { supabase } from './supabase';

export type BuyResult = 'ok' | 'cancelled' | 'pending' | 'error';

export const STORE_APP = true;
const STORE_SALES_IOS = false;
const SALES = Platform.OS === 'android' || (Platform.OS === 'ios' && STORE_SALES_IOS);
const STORE = Platform.OS === 'ios' ? 'app_store' : 'play';

let ready: Promise<boolean> | null = null;
function connect(): Promise<boolean> {
  if (!ready) {
    ready = initConnection().then((ok: boolean) => !!ok).catch(() => { ready = null; return false; });
  }
  return ready;
}

export async function storePrices(productIds: string[]): Promise<Map<string, string>> {
  const ids = productIds.filter(Boolean);
  if (!SALES || !ids.length || !(await connect())) return new Map();
  try {
    const products = (await fetchProducts({ skus: ids, type: 'in-app' })) ?? [];
    return new Map((products as { id: string; displayPrice: string }[]).map((p) => [p.id, p.displayPrice]));
  } catch {
    return new Map();
  }
}

/** Tell the server; it checks the purchase with the store and opens the course. */
async function record(p: Purchase): Promise<'ok' | 'pending' | 'error'> {
  if (p.purchaseState === 'pending') return 'pending';
  const token = p.purchaseToken ?? (p as { transactionId?: string }).transactionId ?? null;
  if (!token) return 'error';
  const { data, error } = await supabase.functions.invoke('pn-store-purchase', {
    body: { store: STORE, productId: p.productId, purchaseToken: token },
  });
  if (error || !(data as { ok?: boolean })?.ok) return (data as { pending?: boolean })?.pending ? 'pending' : 'error';
  try { await finishTransaction({ purchase: p, isConsumable: false }); } catch { /* the server has acknowledged it */ }
  return 'ok';
}

export async function buyCourse(productId: string, memberId: string): Promise<{ result: BuyResult; message?: string }> {
  if (!SALES || !(await connect())) return { result: 'error', message: 'The store could not be reached. Please try again.' };
  return new Promise((resolve) => {
    let done = false;
    const finish = (r: { result: BuyResult; message?: string }) => {
      if (done) return;
      done = true;
      upd.remove();
      err.remove();
      resolve(r);
    };
    const upd = purchaseUpdatedListener(async (p) => {
      if (p.productId !== productId) return;
      const r = await record(p);
      finish(r === 'ok' ? { result: 'ok' }
        : r === 'pending' ? { result: 'pending', message: 'Your payment is being processed. The course opens as soon as it is complete.' }
        : { result: 'error', message: 'The payment went through, but the course could not be opened yet. It opens automatically the next time you visit Courses.' });
    });
    const err = purchaseErrorListener((e) => {
      finish(String(e.code) === 'user-cancelled' ? { result: 'cancelled' } : { result: 'error', message: e.message || 'The purchase did not go through.' });
    });
    requestPurchase({
      request: { google: { skus: [productId], obfuscatedAccountId: memberId }, apple: { sku: productId, appAccountToken: memberId } },
      type: 'in-app',
    }).catch((e: unknown) => finish({ result: 'error', message: e instanceof Error ? e.message : 'The purchase did not start.' }));
  });
}

export async function recoverPurchases(_memberId: string): Promise<number> {
  if (!SALES || !(await connect())) return 0;
  let opened = 0;
  try {
    const held = ((await getAvailablePurchases()) ?? []) as Purchase[];
    for (const p of held) {
      if (p.purchaseState !== 'purchased') continue;
      if (Platform.OS === 'android' && (p as { isAcknowledgedAndroid?: boolean | null }).isAcknowledgedAndroid) continue;
      if ((await record(p)) === 'ok') opened++;
    }
  } catch { /* try again next time */ }
  return opened;
}
