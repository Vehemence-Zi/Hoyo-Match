/* =========================================
   HoyoMatch compare page
   1. Mix & Match: any Path + any Element
   2. Character vs Character: any two characters from either game
   ========================================= */
(function () {
  const meta = window.HOYO_META;
  const all = window.HOYO_CHARACTERS || {};
  const GAME_PAGE = { starrail: 'starrail.html', genshin: 'genshin.html' };

  // ---------- helpers ----------
  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function sym(key) {
    const span = el('span', 'sym');
    const img = el('img', 'sym-img');
    img.alt = '';
    if (key !== 'multi') img.src = 'images/icons/' + key + '.png';   // no official multi icon
    img.addEventListener('load', function () { span.classList.add('img-ok'); });
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('class', 'icon');
    svg.setAttribute('aria-hidden', 'true');
    const use = document.createElementNS(svgNS, 'use');
    use.setAttribute('href', '#i-' + key);
    svg.appendChild(use);
    span.append(img, svg);
    return span;
  }
  function face(game, id, c) {
    const box = el('span', 'cmp-face');
    const img = el('img');
    img.src = 'images/characters/' + game + '/' + id + '.png';
    img.alt = '';
    img.addEventListener('error', function () { box.textContent = c.mono; });
    box.appendChild(img);
    return box;
  }
  function cosine(a, b) {
    let dot = 0, na = 0, nb = 0;
    meta.axes.forEach(function (k) {
      dot += (a[k] || 0) * (b[k] || 0);
      na += (a[k] || 0) ** 2;
      nb += (b[k] || 0) ** 2;
    });
    return na && nb ? dot / Math.sqrt(na * nb) : 0;
  }
  function pct(sim) { return Math.round((sim + 1) * 50); }
  function members(game, groupKey) {
    const chars = all[game] || {};
    return Object.keys(chars).filter(function (id) {
      return (chars[id].matchGroup || chars[id].group).split('-')[1] === groupKey;
    }).map(function (id) { return { id: id, c: chars[id], game: game }; });
  }
  function average(list) {
    const avg = {};
    meta.axes.forEach(function (k) {
      avg[k] = list.reduce(function (s, m) { return s + (m.c.axes[k] || 0); }, 0) / (list.length || 1);
    });
    return avg;
  }
  function lean(v, k) {
    const labels = meta.axisLabels[k];
    return v > 0.4 ? labels[1] : v < -0.4 ? labels[0] : 'Balanced';
  }
  // two meters per axis, one for each side
  function axisCompare(a, b, nameA, nameB, limit) {
    const table = el('table', 'data-table data-table-compact axis-compare');
    table.appendChild(el('caption', '', 'Personality axes compared (bars run from the left word to the right word)'));
    const head = el('tr');
    ['Axis', nameA, nameB].forEach(function (h) { const th = el('th', '', h); th.scope = 'col'; head.appendChild(th); });
    const thead = el('thead'); thead.appendChild(head);
    const tbody = el('tbody');
    meta.axes.forEach(function (k) {
      const tr = el('tr');
      const th = el('th', '', meta.axisLabels[k][0] + ' / ' + meta.axisLabels[k][1]);
      th.scope = 'row';
      tr.appendChild(th);
      [a[k], b[k]].forEach(function (v) {
        const td = el('td');
        const m = el('meter', 'axis-meter');
        m.min = -limit; m.max = limit; m.value = v;
        m.textContent = lean(v, k);
        td.append(m, el('span', 'axis-word', lean(v, k)));
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    table.append(thead, tbody);
    const wrap = el('div', 'table-wrap');
    wrap.appendChild(table);
    return wrap;
  }
  function sharedWords(a, b) {
    const same = [], diff = [];
    meta.axes.forEach(function (k) {
      const la = lean(a[k], k), lb = lean(b[k], k);
      if (la === 'Balanced' || lb === 'Balanced') return;
      (la === lb ? same : diff).push(la === lb ? la : la + ' vs ' + lb);
    });
    return { same: same, diff: diff };
  }
  function chipRow(label, items, cls) {
    const p = el('div', 'cmp-chips');
    p.appendChild(el('strong', '', label));
    const ul = el('ul', 'trait-cloud');
    (items.length ? items : ['None']).forEach(function (t) { ul.appendChild(el('li', cls, t)); });
    p.appendChild(ul);
    return p;
  }

  // ---------- 1. Mix & Match ----------
  const pathSel = document.getElementById('mix-path');
  const elemSel = document.getElementById('mix-elem');
  const mixOut = document.getElementById('mix-result');

  function mix() {
    const pk = pathSel.value, ek = elemSel.value;
    const pGroup = meta.groups.starrail.find(function (g) { return g.key === pk; });
    const eGroup = meta.groups.genshin.find(function (g) { return g.key === ek; });
    const pa = meta.archetypes[pk], ea = meta.archetypes[ek];
    const pm = members('starrail', pk), em = members('genshin', ek);
    const pAvg = average(pm), eAvg = average(em);
    const combo = {};
    meta.axes.forEach(function (k) { combo[k] = (pAvg[k] + eAvg[k]) / 2; });
    const sim = cosine(pAvg, eAvg);
    const natural = meta.pairs[pk] === ek;

    mixOut.textContent = '';
    const card = el('div', 'mix-card');
    const head = el('div', 'mix-head');
    const syms = el('span', 'mix-syms');
    const s1 = el('span', 'mix-sym ' + pGroup.accent); s1.appendChild(sym(pk));
    const s2 = el('span', 'mix-sym ' + eGroup.accent); s2.appendChild(sym(ek));
    syms.append(s1, s2);
    const title = el('div');
    title.append(
      el('p', 'result-kicker', pGroup.name + ' + ' + eGroup.name),
      el('h3', 'mix-title', pa.title + ' of the ' + ea.title.replace(/^The /, '')),
      el('p', 'mix-score', pct(sim) + '% compatible' + (natural ? ' • a natural pair' : ''))
    );
    head.append(syms, title);
    card.appendChild(head);
    card.appendChild(el('p', 'mix-desc', 'You combine ' + pa.title.replace(/^The /, '').toLowerCase() + ' energy with the spirit of ' +
      ea.title.replace(/^The /, '').toLowerCase() + '. ' + pa.desc + ' ' + ea.desc));

    const words = sharedWords(pAvg, eAvg);
    card.appendChild(chipRow('Shared leanings:', words.same, 'is-shared'));
    card.appendChild(chipRow('Where they pull apart:', words.diff, ''));

    // characters from each group closest to the combined personality
    const picks = el('div', 'mix-picks');
    [[pm, pGroup.name], [em, eGroup.name]].forEach(function (pair) {
      const col = el('div');
      col.appendChild(el('h4', 'section-subhead', 'Best fits from ' + pair[1]));
      const ul = el('ul', 'runner-list');
      pair[0].map(function (m) { return Object.assign({ sim: cosine(combo, m.c.axes) }, m); })
        .sort(function (a, b) { return b.sim - a.sim; }).slice(0, 3)
        .forEach(function (m) {
          const li = el('li');
          const a = el('a', 'runner-card ' + (m.c.matchGroup || m.c.group));
          a.href = GAME_PAGE[m.game] + '#char=' + m.id;
          const t = el('span', 'runner-text');
          t.append(el('strong', '', m.c.name), el('span', '', pct(m.sim) + '% fit'));
          a.append(face(m.game, m.id, m.c), t);
          li.appendChild(a);
          ul.appendChild(li);
        });
      col.appendChild(ul);
      picks.appendChild(col);
    });
    card.appendChild(picks);
    card.appendChild(axisCompare(pAvg, eAvg, pGroup.name, eGroup.name, 4));
    mixOut.appendChild(card);
  }
  pathSel.addEventListener('change', mix);
  elemSel.addEventListener('change', mix);
  document.getElementById('mix-random').addEventListener('click', function () {
    pathSel.selectedIndex = Math.floor(Math.random() * pathSel.options.length);
    elemSel.selectedIndex = Math.floor(Math.random() * elemSel.options.length);
    mix();
  });

  // ---------- 2. Character vs Character ----------
  const index = {};   // "Name" -> {game, id, c}
  const list = document.getElementById('vs-names');
  ['starrail', 'genshin'].forEach(function (game) {
    Object.keys(all[game] || {}).forEach(function (id) {
      const c = all[game][id];
      index[c.name.toLowerCase()] = { game: game, id: id, c: c };
      const o = el('option');
      o.value = c.name;
      o.label = (game === 'starrail' ? 'Star Rail' : 'Genshin') + ' • ' + c.groupName;
      list.appendChild(o);
    });
  });
  const inA = document.getElementById('vs-a');
  const inB = document.getElementById('vs-b');
  const vsOut = document.getElementById('vs-result');

  function side(m) {
    const col = el('article', 'vs-side ' + (m.game === 'starrail' ? 'theme-starrail ' : 'theme-genshin ') + (m.c.matchGroup || m.c.group));
    col.appendChild(face(m.game, m.id, m.c));
    col.appendChild(el('p', 'result-kicker', (m.game === 'starrail' ? 'Honkai: Star Rail' : 'Genshin Impact') + ' // ' + m.c.groupName));
    col.appendChild(el('h3', 'vs-name', m.c.name));
    col.appendChild(el('p', 'spot-meta', '★'.repeat(m.c.rarity) + '  ' + m.c.type + ' • ' + m.c.affiliation));
    const traits = el('ul', 'cp-traits');
    m.c.traits.forEach(function (t) { traits.appendChild(el('li', '', t)); });
    col.appendChild(traits);
    const link = el('a', 'btn-outline btn-small', 'Read Profile');
    link.href = GAME_PAGE[m.game] + '#char=' + m.id;
    col.appendChild(link);
    return col;
  }

  function versus() {
    const a = index[inA.value.trim().toLowerCase()];
    const b = index[inB.value.trim().toLowerCase()];
    vsOut.textContent = '';
    if (!a || !b) {
      if (inA.value && inB.value) vsOut.appendChild(el('p', 'muted', 'Pick both names from the list to compare them.'));
      return;
    }
    const sim = cosine(a.c.axes, b.c.axes);
    const row = el('div', 'vs-row');
    const mid = el('div', 'vs-mid');
    mid.append(el('strong', 'vs-score', pct(sim) + '%'), el('span', '', 'alike'));
    row.append(side(a), mid, side(b));
    vsOut.appendChild(row);

    const sharedTraits = a.c.traits.filter(function (t) { return b.c.traits.indexOf(t) !== -1; });
    const words = sharedWords(a.c.axes, b.c.axes);
    vsOut.appendChild(chipRow('Shared traits:', sharedTraits.concat(words.same.filter(function (w) { return sharedTraits.indexOf(w) === -1; })), 'is-shared'));
    vsOut.appendChild(chipRow('Where they differ:', words.diff, ''));
    vsOut.appendChild(axisCompare(a.c.axes, b.c.axes, a.c.name, b.c.name, 6));
  }
  [inA, inB].forEach(function (input) {
    input.addEventListener('change', versus);
    input.addEventListener('input', function () { if (index[input.value.trim().toLowerCase()]) versus(); });
  });
  document.getElementById('vs-random').addEventListener('click', function () {
    const names = Object.keys(index);
    inA.value = index[names[Math.floor(Math.random() * names.length)]].c.name;
    inB.value = index[names[Math.floor(Math.random() * names.length)]].c.name;
    versus();
  });
  // forms never submit; everything updates live
  ['mix-form', 'vs-form'].forEach(function (id) {
    document.getElementById(id).addEventListener('submit', function (e) { e.preventDefault(); });
  });

  // start with the first natural pair and two well-known characters
  pathSel.value = 'hunt';
  elemSel.value = meta.pairs.hunt || 'electro';
  mix();
  inA.value = 'Kafka';
  inB.value = 'Furina';
  versus();
})();
