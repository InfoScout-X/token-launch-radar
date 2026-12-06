// Token Radar dashboard: renders window.RADAR with no network and no framework.
// Board, detail view for every protocol, filters, and the live-token comparables.
// Hash routes: #/p/<slug> opens a protocol's detail; #/f/<params> applies a filter.
(function () {
  'use strict';
  var D = window.RADAR;
  if (!D) {
    document.getElementById('lede').textContent = 'No radar data found. This page reads data.js beside it.';
    return;
  }

  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var money = function (n) {
    if (n == null || !isFinite(n)) return '—';
    if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (n >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (n >= 1e3) return '$' + (n / 1e3).toFixed(1) + 'K';
    return '$' + Math.round(n);
  };
  var pct = function (n) {
    if (n == null || !isFinite(n)) return '—';
    return (n > 0 ? '+' : '') + n.toFixed(1) + '%';
  };
  var ageText = function (days) {
    if (days == null) return '—';
    if (days < 365) return days + 'd';
    return (days / 365).toFixed(1) + 'y';
  };
  var bySlug = {};
  D.rows.forEach(function (r) { bySlug[r.slug] = r; });

  // ---- header and method -------------------------------------------------
  var top = D.rows[0];
  $('lede').textContent =
    D.rows.length + ' pre-token protocols ranked by implied value. The watchlist holds ' +
    D.watchlist_size + ' protocols at or above $50M with no token recorded; this board adds ' +
    D.early_size + ' early ones below the floor.' +
    (top ? ' Rank 1: ' + top.name + ' at ' + money(top.implied_value_usd) + '.' : '');
  $('meta').textContent =
    'Snapshot ' + D.as_of + ' · floor $' + (D.floor_usd / 1e6) + 'M · ' +
    D.live_size + ' live-token protocols shown for comparison · model ' + D.model_version;
  $('method-text').textContent =
    'Implied value = TVL × category multiple × growth × maturity × breadth. The category multiple is the ' +
    'median market-cap / TVL of live-token protocols in the same category (global median ' +
    D.global_multiple.toFixed(3) + ' where a category has fewer than three). Growth is the 7-day TVL change, ' +
    'clamped to -50%…+150% and weighted 0.6. Maturity rises with age up to 3 years. Breadth adds 2% per extra chain, up to 8%.';
  $('source-note').textContent = 'Source: ' + D.source + '.';

  // ---- filter controls ---------------------------------------------------
  var state = { q: '', category: '', chain: '', minTvl: 0, sort: 'implied', watchlistOnly: false };
  var cats = [], chains = [];
  D.rows.forEach(function (r) {
    if (r.category && cats.indexOf(r.category) < 0) cats.push(r.category);
    r.chains.forEach(function (c) { if (chains.indexOf(c) < 0) chains.push(c); });
  });
  cats.sort(); chains.sort();
  cats.forEach(function (c) {
    var o = document.createElement('option'); o.value = c; o.textContent = c;
    $('category').appendChild(o);
  });
  chains.forEach(function (c) {
    var o = document.createElement('option'); o.value = c; o.textContent = c;
    $('chain').appendChild(o);
  });

  function filtered() {
    var q = state.q.trim().toLowerCase();
    var rows = D.rows.filter(function (r) {
      if (state.watchlistOnly && !r.watchlist) return false;
      if (state.category && r.category !== state.category) return false;
      if (state.chain && r.chains.indexOf(state.chain) < 0) return false;
      if (r.tvl_usd < state.minTvl) return false;
      if (q && r.name.toLowerCase().indexOf(q) < 0 && r.slug.toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
    var sorters = {
      implied: function (a, b) { return b.implied_value_usd - a.implied_value_usd; },
      tvl: function (a, b) { return b.tvl_usd - a.tvl_usd; },
      growth: function (a, b) { return (b.change_7d || 0) - (a.change_7d || 0); },
      age: function (a, b) { return (b.age_days || 0) - (a.age_days || 0); },
      name: function (a, b) { return a.name < b.name ? -1 : 1; },
    };
    rows.sort(sorters[state.sort] || sorters.implied);
    return rows;
  }

  function rowHtml(r) {
    var chg = r.change_7d;
    var cls = chg == null ? '' : chg >= 0 ? 'pos' : 'neg';
    return '<tr data-slug="' + esc(r.slug) + '" tabindex="0">' +
      '<td class="num">' + r.rank + '</td>' +
      '<td>' + esc(r.name) + (r.watchlist ? '<span class="badge">WATCHLIST</span>' : '') + '</td>' +
      '<td>' + esc(r.category || '—') + '</td>' +
      '<td>' + esc(r.chains.slice(0, 2).join(', ') || '—') + '</td>' +
      '<td class="num">' + money(r.tvl_usd) + '</td>' +
      '<td class="num ' + cls + '">' + pct(chg) + '</td>' +
      '<td class="num">' + ageText(r.age_days) + '</td>' +
      '<td class="num"><strong>' + money(r.implied_value_usd) + '</strong></td>' +
      '<td><span class="pill ' + r.evidence_grade.toLowerCase() + '">' + r.evidence_grade + '</span></td>' +
      '</tr>';
  }

  function renderBoard() {
    var rows = filtered();
    var body = $('board-body');
    if (rows.length === 0) {
      body.innerHTML = '<tr><td colspan="9"><div class="empty">No protocol matches this filter.</div></td></tr>';
    } else {
      body.innerHTML = rows.map(rowHtml).join('');
    }
    $('count').textContent = rows.length + ' of ' + D.rows.length + ' protocols shown.';
    var active = [];
    if (state.q) active.push('search “' + state.q + '”');
    if (state.category) active.push('category = ' + state.category);
    if (state.chain) active.push('chain = ' + state.chain);
    if (state.minTvl) active.push('TVL ≥ ' + money(state.minTvl));
    if (state.watchlistOnly) active.push('watchlist only');
    if (state.sort !== 'implied') active.push('sorted by ' + state.sort);
    var af = $('active-filters');
    if (active.length) {
      af.hidden = false;
      af.textContent = 'Filtered: ' + active.join(' · ') + ' — ' + rows.length + ' of ' + D.rows.length + ' shown.';
    } else {
      af.hidden = true;
    }
    Array.prototype.forEach.call(body.querySelectorAll('tr[data-slug]'), function (tr) {
      tr.addEventListener('click', function () { openDetail(tr.getAttribute('data-slug')); });
      tr.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') openDetail(tr.getAttribute('data-slug'));
      });
    });
  }

  // ---- detail view -------------------------------------------------------
  function openDetail(slug) {
    var r = bySlug[slug];
    if (!r) return;
    var comp = null;
    D.multiples.forEach(function (m) { if (m.category === (r.category || 'Uncategorised')) comp = m; });
    $('detail-title').textContent = '#' + r.rank + ' ' + r.name + (r.watchlist ? ' — on the watchlist' : ' — early find');
    $('detail-body').innerHTML =
      '<dl class="kv">' +
      '<div><dt>Implied value</dt><dd>' + money(r.implied_value_usd) +
      '<small>range ' + money(r.implied_low_usd) + ' – ' + money(r.implied_high_usd) + '</small></dd></div>' +
      '<div><dt>TVL</dt><dd>' + money(r.tvl_usd) + '<small>on ' + esc(r.chains.join(', ') || '—') + '</small></dd></div>' +
      '<div><dt>7-day TVL change</dt><dd>' + pct(r.change_7d) + '<small>listed ' + esc(r.listed_at || 'date unknown') + '</small></dd></div>' +
      '<div><dt>Evidence</dt><dd>Grade ' + r.evidence_grade + '<small>' + (r.age_days == null ? 'age unknown' : 'tracked ' + ageText(r.age_days)) + '</small></dd></div>' +
      '</dl>' +
      '<h3>How the value is priced</h3>' +
      '<p class="math"><code>' + money(r.tvl_usd) + ' TVL × ' + r.category_multiple.toFixed(3) +
      ' (' + esc(r.category || 'Uncategorised') + ' multiple' +
      (comp ? ', ' + comp.live_comps + ' live comps' : '') + ') × ' + r.growth_multiplier.toFixed(3) +
      ' growth × ' + r.maturity_multiplier.toFixed(3) + ' maturity × ' + r.breadth_multiplier.toFixed(3) +
      ' breadth = ' + money(r.implied_value_usd) + '</code></p>' +
      '<p class="fine">This protocol records no token: no market cap, no CoinGecko id, no symbol in the snapshot. ' +
      'The value is the board\u2019s claim if its record stays as it is — not a prediction that a token launches, or when.</p>' +
      '<h3>Farm plan</h3>' +
      '<ol>' + r.farm_steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>';
    $('detail').hidden = false;
    if (location.hash !== '#/p/' + slug) history.replaceState(null, '', '#/p/' + slug);
    $('detail').scrollIntoView({ block: 'start' });
  }

  // ---- live comparables and multiples ------------------------------------
  $('live-body').innerHTML = D.live.map(function (p) {
    var chg = p.change_7d;
    var cls = chg == null ? '' : chg >= 0 ? 'pos' : 'neg';
    return '<tr><td>' + esc(p.name) + '</td><td>' + esc(p.category || '—') + '</td>' +
      '<td>' + esc(p.chains.slice(0, 2).join(', ') || '—') + '</td>' +
      '<td class="num">' + money(p.tvl_usd) + '</td>' +
      '<td class="num">' + money(p.mcap_usd) + '</td>' +
      '<td class="num ' + cls + '">' + pct(chg) + '</td></tr>';
  }).join('');
  $('multiples-body').innerHTML = D.multiples.map(function (m) {
    return '<tr><td>' + esc(m.category) + '</td><td class="num">' + m.live_comps + '</td>' +
      '<td class="num">' + m.multiple.toFixed(3) + '</td></tr>';
  }).join('');

  // ---- wiring ------------------------------------------------------------
  function syncControls() {
    $('q').value = state.q;
    $('category').value = state.category;
    $('chain').value = state.chain;
    $('min-tvl').value = String(state.minTvl);
    $('sort').value = state.sort;
    $('watchlist-only').checked = state.watchlistOnly;
  }
  function writeFilterHash() {
    var parts = [];
    if (state.q) parts.push('q=' + encodeURIComponent(state.q));
    if (state.category) parts.push('category=' + encodeURIComponent(state.category));
    if (state.chain) parts.push('chain=' + encodeURIComponent(state.chain));
    if (state.minTvl) parts.push('min-tvl=' + state.minTvl);
    if (state.watchlistOnly) parts.push('watchlist=1');
    if (state.sort !== 'implied') parts.push('sort=' + state.sort);
    history.replaceState(null, '', parts.length ? '#/f/' + parts.join('&') : '#/');
  }
  $('q').addEventListener('input', function () { state.q = $('q').value; renderBoard(); writeFilterHash(); });
  $('category').addEventListener('change', function () { state.category = $('category').value; renderBoard(); writeFilterHash(); });
  $('chain').addEventListener('change', function () { state.chain = $('chain').value; renderBoard(); writeFilterHash(); });
  $('min-tvl').addEventListener('change', function () { state.minTvl = +$('min-tvl').value; renderBoard(); writeFilterHash(); });
  $('sort').addEventListener('change', function () { state.sort = $('sort').value; renderBoard(); writeFilterHash(); });
  $('watchlist-only').addEventListener('change', function () { state.watchlistOnly = $('watchlist-only').checked; renderBoard(); writeFilterHash(); });

  function readHash() {
    var h = location.hash || '';
    if (h.indexOf('#/p/') === 0) {
      var slug = decodeURIComponent(h.slice(4));
      renderBoard();
      if (bySlug[slug]) openDetail(slug);
      return;
    }
    if (h.indexOf('#/f/') === 0) {
      var params = new URLSearchParams(h.slice(4));
      state.q = params.get('q') || '';
      state.category = params.get('category') || '';
      state.chain = params.get('chain') || '';
      state.minTvl = +(params.get('min-tvl') || 0);
      state.watchlistOnly = params.get('watchlist') === '1';
      state.sort = params.get('sort') || 'implied';
      syncControls();
    }
    renderBoard();
  }
  window.addEventListener('hashchange', readHash);
  readHash();
})();
