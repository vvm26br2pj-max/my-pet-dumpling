/* My Pet Dumpling — in-app purchases (coin packs and the second / third dumpling).
   In the App Store app, the native wrapper answers window.webkit.messageHandlers.iap.postMessage({ op, ... })
   with a Promise (Swift: Store.swift, Apple's StoreKit 2):
     products            -> [{ id, price }]       local prices, e.g. "£0.99"
     buy { id }          -> { ok, id, tx } | { pending } | { cancelled } | { error }
     finish { tx }       -> true once Apple is told the purchase was delivered
     unfinished          -> [{ id, tx }]          paid but not yet delivered (the app closed mid-purchase, Ask to Buy approved later)
     owned               -> [id]                  one-time purchases this Apple account owns
     restore             -> [id]                  the same, after asking Apple to refresh (the "Restore purchases" button)
   and calls DG.iap.sync() whenever Apple reports a purchase made outside the game's own buy (Ask to Buy, another device).
   Every purchase is saved in the game BEFORE Apple is told it was delivered, so a crash can't lose it, and transaction
   ids are remembered so nothing is ever given twice.
   In the web version there is no real payment: a "test purchase" dialog stands in for dumplings, and coin packs aren't sold. */
(function (DG) {
  const PRODUCTS = {
    second_dumpling: { name: 'Second Dumpling', price: '99¢', key: 'secondDumpling' },
    third_dumpling: { name: 'Third Dumpling', price: '$1.99', key: 'thirdDumpling' },
  };
  DG.PRODUCTS = PRODUCTS;
  function grant(id) {
    const s = DG.state; s.purchases = s.purchases || {}; s.purchases[PRODUCTS[id].key] = true; DG.save();
  }

  /* ---------- the App Store app ---------- */
  const bridge = () => window.DG_NATIVE && window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.iap;
  const call = (op, args) => bridge().postMessage(Object.assign({ op }, args || {}));
  const isCoins = (id) => DG.COIN_PACKS.some((x) => x.id === id);

  /** Gives what a paid transaction bought, once. Returns true if it was new. */
  function deliver(id, tx) {
    const s = DG.state; s.iapDone = s.iapDone || [];
    if (tx && s.iapDone.includes(tx)) return false;
    if (isCoins(id)) DG.coinStore.credit(DG.COIN_PACKS.find((x) => x.id === id));
    else if (PRODUCTS[id]) grant(id);
    else return false;
    if (tx) { s.iapDone.push(tx); if (s.iapDone.length > 200) s.iapDone.splice(0, s.iapDone.length - 200); }
    DG.save();
    return true;
  }
  let syncing = null;
  /** Delivers anything paid for but not yet given, and brings back one-time purchases (a reinstall, a new device). */
  function sync() {
    if (!bridge()) return Promise.resolve();
    if (syncing) return syncing;
    syncing = (async () => {
      try {
        const left = (await call('unfinished')) || [];
        for (const t of left) {
          if (deliver(t.id, t.tx) && !isCoins(t.id)) DG.ui.toast(`🥟 ${PRODUCTS[t.id].name} unlocked! Visit Dumpling Adoption in Dumpling Town.`, 'gold');
          await call('finish', { tx: t.tx });
        }
        restoreOwned((await call('owned')) || []);
      } catch (e) { /* no connection to the App Store right now: try again next time */ }
      syncing = null;
    })();
    return syncing;
  }
  function restoreOwned(ids) {
    let n = 0;
    ids.forEach((id) => { const p = PRODUCTS[id]; if (p && !(DG.state.purchases && DG.state.purchases[p.key])) { grant(id); n++; } });
    return n;
  }
  /** Shows the shopper's own currency instead of the US prices written in the game. */
  async function loadPrices() {
    try {
      const list = (await call('products')) || [];
      list.forEach(({ id, price }) => {
        if (PRODUCTS[id]) PRODUCTS[id].price = price;
        const pack = DG.COIN_PACKS.find((x) => x.id === id); if (pack) pack.price = price;
      });
    } catch (e) { /* keep the written prices */ }
  }
  /** Buys through Apple. Resolves true once it's paid for and saved. */
  async function nativeBuy(id) {
    let r;
    try { r = await call('buy', { id }); } catch (e) { r = { error: String(e) }; }
    if (r && r.ok) {
      deliver(r.id || id, r.tx);
      try { await call('finish', { tx: r.tx }); } catch (e) { /* finished on the next sync */ }
      return true;
    }
    if (r && r.pending) DG.ui.toast('⏳ Waiting for a grown-up to approve the purchase. It will arrive by itself once they do.');
    else if (r && r.error) DG.ui.toast('The purchase didn\'t go through. No money was taken.');
    return false;
  }
  /** Settings' "Restore purchases" button. */
  async function restore() {
    if (!bridge()) return;
    DG.ui.toast('Checking with the App Store…');
    try {
      await sync();
      const n = restoreOwned((await call('restore')) || []);
      DG.ui.toast(n ? `✅ Restored ${n} purchase${n > 1 ? 's' : ''}!` : '✅ All your purchases are already here.');
    } catch (e) { DG.ui.toast('Couldn\'t reach the App Store. Check the internet connection and try again.'); }
  }
  DG.iap = { native: () => !!bridge(), buy: nativeBuy, sync, restore, start: () => { if (bridge()) loadPrices().then(sync); } };

  /** Buys a dumpling slot; resolves true once it's paid for (and remembered in the save), false if cancelled. */
  DG.purchase = function (id) {
    const pr = PRODUCTS[id]; if (!pr) return Promise.resolve(false);
    if (DG.state.purchases && DG.state.purchases[pr.key]) return Promise.resolve(true);
    if (bridge()) return nativeBuy(id); // Apple's own purchase sheet (Face ID / password, Ask to Buy) guards it, like the coin packs
    return new Promise((res) => {
      let done = false;
      DG.ui.modal({
        title: 'Test purchase',
        html: `<p style="text-align:center">${pr.name} · <b>${pr.price}</b></p><p class="fine" style="text-align:center">This is the web preview, so <b>no money is charged</b>. In the App Store version, Apple's in-app purchase takes payment here.</p>`,
        buttons: [{ label: 'Cancel', cls: 'ghost' }, { label: 'Complete test purchase', cls: 'primary', onClick: () => { done = true; grant(id); DG.audio.play('levelup'); res(true); } }],
        onClose: () => { if (!done) res(false); },
      });
    });
  };
})(window.DG = window.DG || {});
