(function () {
  function money(cents, fmt) {
    var v = cents / 100;
    function f(dec, th, ds) {
      var p = v.toFixed(dec).split('.');
      p[0] = p[0].replace(/\B(?=(\d{3})+(?!\d))/g, th);
      return p.join(ds);
    }
    return fmt.replace(/\{\{\s*(\w+)\s*\}\}/, function (_, k) {
      switch (k) {
        case 'amount_no_decimals': return f(0, ',', '.');
        case 'amount_with_comma_separator': return f(2, '.', ',');
        case 'amount_no_decimals_with_comma_separator': return f(0, '.', ',');
        case 'amount_with_apostrophe_separator': return f(2, "'", '.');
        case 'amount_no_decimals_with_space_separator': return f(0, ' ', ',');
        case 'amount_with_space_separator': return f(2, ' ', ',');
        default: return f(2, ',', '.');
      }
    });
  }
  function fill(t, map) {
    return t.replace(/\[(\w)\]/g, function (m, k) { return k in map ? map[k] : m; });
  }

  function init(root) {
    var d = root.dataset;
    var tiers = JSON.parse(d.tiers).sort(function (a, b) { return a.q - b.q; });
    var maxQ = tiers[tiers.length - 1].q;
    var items = []; // {id, price, img, label}
    var $ = function (s) { return root.querySelector(s); };
    var msg = $('[data-atp-msg]'), fillEl = $('[data-atp-fill]'), meter = $('[data-atp-meter]'),
      list = $('[data-atp-items]'), full = $('[data-atp-full]'), total = $('[data-atp-total]'),
      save = $('[data-atp-save]'), submit = $('[data-atp-submit]'), err = $('[data-atp-err]');
    var ctaLabel = submit.textContent;

    root.querySelectorAll('[data-atp-product]').forEach(function (card) {
      var data = JSON.parse(card.querySelector('[data-atp-json]').textContent);
      var groups = card.querySelectorAll('[data-atp-opt]');
      var btn = card.querySelector('[data-atp-add]');
      var img = card.querySelector('[data-atp-img]');
      var price = card.querySelector('[data-atp-price]');
      var addLabel = btn.textContent;

      function selected() {
        var out = [];
        groups.forEach(function (g) {
          var c = g.querySelector('input:checked');
          out.push(c ? c.value : null);
        });
        return out;
      }
      function find(opts) {
        return data.variants.filter(function (v) {
          return opts.every(function (o, i) { return v.o[i] === o; });
        })[0];
      }
      function current() {
        if (!groups.length) return data.variants.filter(function (v) { return v.id === data.first; })[0];
        return find(selected());
      }
      function sync() {
        var sel = selected();
        groups.forEach(function (g, gi) {
          g.querySelectorAll('input').forEach(function (inp) {
            var test = sel.slice(); test[gi] = inp.value;
            var v = find(test);
            inp.classList.toggle('is-off', !v || !v.a);
          });
        });
        var v = current();
        btn.disabled = !v || !v.a;
        if (v) {
          price.textContent = money(v.p, d.moneyFormat);
          if (v.img && img) img.src = v.img;
        }
      }
      card.addEventListener('change', sync);
      btn.addEventListener('click', function () {
        var v = current();
        if (!v || !v.a) return;
        items.push({
          id: v.id, price: v.p,
          img: v.img || (img ? img.src : ''),
          label: data.title + (groups.length ? ' / ' + v.o.join(' / ') : '')
        });
        btn.classList.add('is-done');
        btn.textContent = '✓ ' + addLabel;
        setTimeout(function () { btn.classList.remove('is-done'); btn.textContent = addLabel; }, 900);
        render();
      });
      sync();
    });

    list.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-i]');
      if (!b) return;
      items.splice(+b.dataset.i, 1);
      render();
    });

    function render() {
      var n = items.length, pct = 0, next = null;
      tiers.forEach(function (t) { if (n >= t.q) pct = t.p; else if (!next) next = t; });
      var sum = items.reduce(function (a, i) { return a + i.price; }, 0);
      var disc = Math.round(sum * (100 - pct) / 100);

      if (!n) msg.textContent = d.txtEmpty;
      else if (!next) msg.textContent = fill(d.txtMax, { p: pct });
      else if (!pct) msg.textContent = fill(d.txtMissing, { n: next.q - n, p: next.p });
      else msg.textContent = fill(d.txtReached, { p: pct, n: next.q - n, q: next.p });

      fillEl.style.width = Math.min(100, n / maxQ * 100) + '%';
      meter.setAttribute('aria-valuenow', Math.min(n, maxQ));

      list.innerHTML = '';
      items.forEach(function (it, i) {
        var li = document.createElement('li');
        var im = document.createElement('img');
        im.src = it.img; im.alt = it.label; im.title = it.label;
        var b = document.createElement('button');
        b.type = 'button'; b.dataset.i = i; b.textContent = '×';
        b.setAttribute('aria-label', d.txtRemove + ': ' + it.label);
        li.appendChild(im); li.appendChild(b); list.appendChild(li);
      });
      list.scrollLeft = list.scrollWidth;

      total.textContent = n ? money(disc, d.moneyFormat) : '';
      full.hidden = save.hidden = !pct;
      if (pct) {
        full.textContent = money(sum, d.moneyFormat);
        save.textContent = '-' + pct + '% (' + money(sum - disc, d.moneyFormat) + ')';
      }
      submit.disabled = !n;
      submit.textContent = n ? ctaLabel + ' (' + n + ')' : ctaLabel;
      err.hidden = true;
    }

    submit.addEventListener('click', function () {
      if (!items.length) return;
      var q = {};
      items.forEach(function (i) { q[i.id] = (q[i.id] || 0) + 1; });
      var payload = { items: Object.keys(q).map(function (id) { return { id: +id, quantity: q[id] }; }) };
      submit.disabled = true;
      fetch(d.cartAdd + '.js', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload)
      }).then(function (r) {
        return r.json().then(function (j) { if (!r.ok) throw j; return j; });
      }).then(function () {
        if (d.afterAdd === 'cart') { window.location.href = d.cartUrl; return; }
        items = []; render();
        msg.textContent = d.txtAdded;
        document.dispatchEvent(new CustomEvent('cart:refresh', { bubbles: true }));
      }).catch(function (e) {
        err.textContent = (e && e.description) || d.txtError;
        err.hidden = false;
        submit.disabled = false;
      });
    });

    render();
  }

  function boot() { document.querySelectorAll('[data-atp]:not([data-atp-ready])').forEach(function (r) { r.dataset.atpReady = '1'; init(r); }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  document.addEventListener('shopify:section:load', boot);
})();
