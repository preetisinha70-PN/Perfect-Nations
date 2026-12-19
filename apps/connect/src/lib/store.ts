// Store purchases of courses: the web version (app.perfectnations.com). The web app sells places through its own
// request form, so nothing here: no store, no store prices. The phone apps use store.native.ts (Google Play Billing,
// and the App Store later). Both files export the same names.

export type BuyResult = 'ok' | 'cancelled' | 'pending' | 'error';

/** True in the Google Play and App Store apps: hide web prices and web request buttons there (store payment rules). */
export const STORE_APP = false;

/** Store prices by product code; empty on the web. */
export async function storePrices(_productIds: string[]): Promise<Map<string, string>> {
  return new Map();
}

/** Buy a course in the store; never used on the web. */
export async function buyCourse(_productId: string, _memberId: string): Promise<{ result: BuyResult; message?: string }> {
  return { result: 'error', message: 'Buying in the app is only possible in the phone app.' };
}

/** Check purchases the store holds but Perfect Nations has not yet recorded (an interrupted purchase). */
export async function recoverPurchases(_memberId: string): Promise<number> {
  return 0;
}
