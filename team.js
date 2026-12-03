/* =========================================
   HoyoMatch Team Builder (team.html)
   Drag characters from the panel into the four squad slots
   (or click them), then read the team's combined personality.
   ========================================= */
(function () {
  const meta = window.HOYO_META;
  const chars = window.HOYO_CHARACTERS || {};
  const SIZE = 4;
  const squad = [null, null, null, null];        // each item: "game:id"
  const pool = document.getElementById('team-pool');
  const slots = Array.from(document.querySelectorAll('.team-slot'));
  const search = document.getElementById('team-search');
  const empty = document.getElementById('team-empty');
  const report = document.getElementById('team-report');
  const verdict = document.getElementById('team-verdict');
  const members = document.getElementById('team-members');
  const axesBox = document.getElementById('team-axes');
  const traitsBox = document.getElementById('team-traits');

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function lookup(value) {
    if (!value) return null;
    const parts = value.split(':');
    const c = (chars[parts[0]] || {})[parts[1]];
    return c ? { key: value, game: parts[0], id: parts[1], c: c } : null;
  }
  function face(m) {
    const box = el('span', 'team-face');
    const img = el('img');
    img.src = 'images/characters/' + m.game + '/' + m.id + '.png';
    img.alt = '';
    img.loading = 'lazy';
    img.draggable = false;
    img.addEventListener('error', function () { box.textContent = m.c.mono; });
    box.appendChild(img);
    return box;
  }

  // ---------- character panel ----------
  const everyone = [];
  ['starrail', 'genshin'].forEach(function (game) {
    Object.keys(chars[game] || {}).forEach(function (id) {
      const m = lookup(game + ':' + id);
      everyone.push(m);
      const li = el('li');
      li.dataset.game = game;
      li.dataset.search = (m.c.name + ' ' + m.c.groupName + ' ' + m.c.type).toLowerCase();
      const b = el('button', 'pool-card ' + (game === 'starrail' ? 'is-hsr ' : 'is-gi ') + (m.c.matchGroup || m.c.group));
      b.type = 'button';
      b.draggable = true;
      b.dataset.key = m.key;
      b.title = m.c.name + ' (' + m.c.groupName + ')';
      b.append(face(m), el('span', 'pool-name', m.c.name));
      b.addEventListener('click', function () { add(m.key); });
      b.addEventListener('dragstart', function (e) {
        e.dataTransfer.setData('text/plain', m.key);
        e.dataTransfer.effectAllowed = 'copyMove';
        document.body.classList.add('is-dragging');
      });
      b.addEventListener('dragend', function () { document.body.classList.remove('is-dragging'); });
      li.appendChild(b);
      pool.appendChild(li);
    });
  });

  function filter() {
    const game = document.querySelector('input[name="game"]:checked').value;
    const q = search.value.trim().toLowerCase();
    pool.querySelectorAll('li').forEach(function (li) {
      li.hidden = !((game === 'all' || li.dataset.game === game) && (!q || li.dataset.search.includes(q)));
    });
  }
  document.querySelectorAll('input[name="game"]').forEach(function (r) { r.addEventListener('change', filter); });
  search.addEventListener('input', filter);
  document.getElementById('team-form').addEventListener('submit', function (e) { e.preventDefault(); });

  // ---------- squad slots ----------
  function add(key, index) {
    const already = squad.indexOf(key);
    if (index === undefined) {
      if (already !== -1) return;                 // already in the squad
      index = squad.indexOf(null);
      if (index === -1) index = SIZE - 1;         // squad full: replace the last member
    } else if (already !== -1) {
      squad[already] = squad[index];              // dragging onto a slot swaps places
    }
    squad[index] = key;
    render();
  }

  slots.forEach(function (slot, i) {
    slot.addEventListener('dragover', function (e) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
      slot.classList.add('is-over');
    });
    slot.addEventListener('dragleave', function () { slot.classList.remove('is-over'); });
    slot.addEventListener('drop', function (e) {
      e.preventDefault();
      slot.classList.remove('is-over');
      const key = e.dataTransfer.getData('text/plain');
      if (lookup(key)) add(key, i);
    });
  });

  function render() {
    slots.forEach(function (slot, i) {
      const body = slot.querySelector('.slot-body');
      body.textContent = '';
      const m = lookup(squad[i]);
      slot.className = 'team-slot' + (m ? ' is-filled ' + (m.c.matchGroup || m.c.group) : '');
      if (!m) {
        body.textContent = 'Drag a character here, or click one below';
        return;
      }
      const b = el('button', 'slot-member');
      b.type = 'button';
      b.draggable = true;
      b.title = 'Remove ' + m.c.name;
      b.append(face(m), el('strong', '', m.c.name), el('span', 'slot-meta', m.c.groupName + ' • ' + m.c.type), el('span', 'slot-remove', 'Remove'));
      b.addEventListener('click', function () { squad[i] = null; render(); });
      b.addEventListener('dragstart', function (e) { e.dataTransfer.setData('text/plain', m.key); e.dataTransfer.effectAllowed = 'copyMove'; });
      body.appendChild(b);
    });
    pool.querySelectorAll('.pool-card').forEach(function (b) {
      b.classList.toggle('is-picked', squad.indexOf(b.dataset.key) !== -1);
    });
    update();
  }

  // ---------- team report ----------
  const PHRASES = {
    energy:  ['a patient, steady squad that waits for the right moment', 'a reckless strike team that charges in first'],
    social:  ['a quiet crew of lone wolves who work best apart', 'a loud, tight-knit group that never stops talking'],
    playful: ['an all-business unit that takes the mission seriously', 'a chaotic party that turns every fight into a game'],
    heart:   ['a cool-headed team that puts results before feelings', 'a protective family that would die for each other'],
    mind:    ['a gut-instinct team that improvises everything', 'a think tank that has a plan for every plan'],
    drive:   ['a laid-back group happy to go with the flow', 'a relentless squad that will not stop until they win']
  };

  function update() {
    const picked = squad.map(lookup).filter(Boolean);
    members.textContent = '';
    axesBox.textContent = '';
    traitsBox.textContent = '';
    if (picked.length < 2) {
      empty.hidden = false;
      report.hidden = true;
      return;
    }
    empty.hidden = true;
    report.hidden = false;

    const avg = {};
    meta.axes.forEach(function (k) {
      avg[k] = picked.reduce(function (sum, p) { return sum + (p.c.axes[k] || 0); }, 0) / picked.length;
    });
    const limit = Math.max(3, Math.max.apply(null, meta.axes.map(function (k) { return Math.abs(avg[k]); })));
    meta.axes.forEach(function (k) {
      const labels = meta.axisLabels[k];
      const v = avg[k];
      const lean = v > 0.4 ? labels[1] : v < -0.4 ? labels[0] : 'Balanced';
      const dt = el('dt');
      dt.append(el('span', '', labels[0]), el('span', 'axis-lean', lean), el('span', '', labels[1]));
      const dd = el('dd');
      const m = el('meter', 'axis-meter');
      m.min = -limit; m.max = limit; m.value = v;
      m.textContent = lean;
      m.setAttribute('aria-label', labels[0] + ' to ' + labels[1] + ': ' + lean);
      dd.appendChild(m);
      axesBox.append(dt, dd);
    });

    const counts = {};
    picked.forEach(function (p) { p.c.traits.forEach(function (t) { counts[t] = (counts[t] || 0) + 1; }); });
    Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a] || a.localeCompare(b); }).forEach(function (t) {
      traitsBox.appendChild(el('li', counts[t] > 1 ? 'is-shared' : '', counts[t] > 1 ? t + ' ×' + counts[t] : t));
    });

    const strongest = meta.axes.slice().sort(function (a, b) { return Math.abs(avg[b]) - Math.abs(avg[a]); });
    const first = PHRASES[strongest[0]][avg[strongest[0]] >= 0 ? 1 : 0];
    const second = PHRASES[strongest[1]][avg[strongest[1]] >= 0 ? 1 : 0];
    const games = new Set(picked.map(function (p) { return p.game; }));
    const groups = new Set(picked.map(function (p) { return p.c.matchGroup || p.c.group; }));
    verdict.textContent = 'This is ' + first + ', and also ' + second + '.' +
      (groups.size === 1 ? ' Everyone shares the same ' + (picked[0].game === 'starrail' ? 'Path' : 'Element') + ', so expect very few arguments.' : '') +
      (games.size > 1 ? ' A true crossover: the Astral Express just made a stop in Teyvat.' : '');
  }

  document.getElementById('team-clear').addEventListener('click', function () {
    for (let i = 0; i < SIZE; i++) squad[i] = null;
    render();
  });
  document.getElementById('team-random').addEventListener('click', function () {
    const visible = everyone.filter(function (m) {
      const li = pool.querySelector('[data-key="' + m.key + '"]').parentElement;
      return !li.hidden;
    });
    const list = visible.length >= SIZE ? visible : everyone;
    const chosen = [];
    while (chosen.length < SIZE) {
      const pick = list[Math.floor(Math.random() * list.length)].key;
      if (chosen.indexOf(pick) === -1) chosen.push(pick);
    }
    chosen.forEach(function (k, i) { squad[i] = k; });
    render();
  });

  // team.html?add=starrail:kafka puts a character in the first slot
  const added = new URLSearchParams(location.search).get('add');
  if (lookup(added)) squad[0] = added;
  render();
})();
