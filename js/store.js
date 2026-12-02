/* My Pet Dumpling — in-app purchases.
   In the App Store build, the native wrapper handles payment with Apple's StoreKit: it listens on
   window.webkit.messageHandlers.store, and answers by calling DG.storeResult(productId, ok).
   In the web version there is no real payment: a "test purchase" dialog stands in, and no money is charged. */
(function (DG) {
  const PRODUCTS = {
    second_dumpling: { name: 'Second Dumpling', price: '99¢', key: 'secondDumpling' },
    third_dumpling: { name: 'Third Dumpling', price: '$1.99', key: 'thirdDumpling' },
  };
  DG.PRODUCTS = PRODUCTS;
  const waiting = {};
  function grant(id) {
    const s = DG.state; s.purchases = s.purchases || {}; s.purchases[PRODUCTS[id].key] = true; DG.save();
  }
  /** Buys a product; resolves true once it's paid for (and remembered in the save), false if cancelled. */
  DG.purchase = function (id) {
    const pr = PRODUCTS[id]; if (!pr) return Promise.resolve(false);
    if (DG.state.purchases && DG.state.purchases[pr.key]) return Promise.resolve(true);
    const native = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.store;
    if (native) return new Promise((res) => { waiting[id] = res; native.postMessage({ buy: id }); });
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
  /** Called by the App Store wrapper when Apple finishes (or cancels) a purchase. */
  DG.storeResult = function (id, ok) { if (ok && PRODUCTS[id]) grant(id); const r = waiting[id]; delete waiting[id]; if (r) r(!!ok); };
})(window.DG = window.DG || {});
