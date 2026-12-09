/* My Pet Dumpling — buying Dumpling Coins.
 * In the App Store app, the native wrapper provides window.DGNativeIAP.purchase(productId) -> Promise<{ ok, error }>.
 * While js/dev.js is loaded (testing), DG.IAP_TEST is on and a purchase just adds the coins, without any money.
 * On the website (no wrapper, no dev.js) coin packs aren't sold. */
(function (DG) {
  // a grown-up check before any purchase: a times-table sum a young child can't easily do
  function grownUp(then) {
    const a = 6 + Math.floor(Math.random() * 4), b = 6 + Math.floor(Math.random() * 4);
    DG.ui.modal({ title: '👋 Ask a grown-up', html: `<p>Buying coins costs real money. Grown-ups, please answer to carry on:</p>
        <p style="font-size:1.4em;font-weight:700;text-align:center;margin:8px 0">${a} × ${b} = ?</p>
        <input class="gu-in" type="number" inputmode="numeric" autocomplete="off" style="display:block;margin:0 auto;width:6em;font-size:1.3em;text-align:center;padding:6px;border-radius:10px;border:2px solid #e3c9a3">
        <div style="display:flex;gap:10px;justify-content:center;margin-top:12px"><button class="btn ghost gu-no">Cancel</button><button class="btn primary gu-ok">Continue</button></div>`,
      onOpen(el, close) {
        const inp = el.querySelector('.gu-in'); setTimeout(() => inp.focus(), 200);
        const go = () => { if (+inp.value === a * b) { close(); setTimeout(then, 230); } else { DG.audio.play('bad'); inp.value = ''; DG.ui.toast('Not quite. Ask a grown-up for help!'); } };
        el.querySelector('.gu-ok').onclick = go; inp.onkeydown = (e) => { if (e.key === 'Enter') go(); };
        el.querySelector('.gu-no').onclick = () => close();
      } });
  }
  function credit(pack) {
    DG.addCoins(pack.coins); DG.save(); DG.audio.play('coin');
    DG.ui.toast(`🎉 +${pack.coins} Dumpling Coins!`); if (DG.Home && DG.Home.renderHud) DG.Home.renderHud();
  }
  const failed = () => DG.ui.toast('The purchase didn\'t go through. No money was taken.');
  function buy(id, after) {
    const pack = DG.COIN_PACKS.find((x) => x.id === id); if (!pack) return;
    const native = window.DGNativeIAP && window.DGNativeIAP.purchase;
    if (!native && !DG.IAP_TEST) { DG.ui.toast('Coin packs are available in the My Pet Dumpling app on the App Store.'); return; }
    (() => { // Apple's own purchase sheet (Face ID / password, Ask to Buy) guards real purchases
      if (native) {
        Promise.resolve(window.DGNativeIAP.purchase(id)).then((r) => { if (r && r.ok) { credit(pack); if (after) after(); } else if (r && r.error) failed(); }).catch(failed);
        return;
      }
      // tester: no money, no store
      DG.ui.modal({ title: '🧪 Test purchase', html: `<p>This is a <b>test</b>: no real money is taken.</p><p>Add <b>${pack.coins} coins</b> (normally ${pack.price})?</p>
          <div style="display:flex;gap:10px;justify-content:center;margin-top:12px"><button class="btn ghost tp-no">Cancel</button><button class="btn primary tp-ok">Add coins</button></div>`,
        onOpen(el, close) { el.querySelector('.tp-no').onclick = () => close(); el.querySelector('.tp-ok').onclick = () => { close(); credit(pack); if (after) setTimeout(after, 240); }; } });
    })();
  }
  DG.coinStore = { buy, grownUp };
})(window.DG);
