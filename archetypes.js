/* =========================================
   HoyoMatch archetypes page
   Clicking a card opens a pop-up with the full profile of that
   archetype and the Aeon or Archon who embodies it.
   ========================================= */
(function () {
  const data = JSON.parse(document.getElementById('arch-data').textContent);
  const dialog = document.getElementById('arch-dialog');
  const box = document.getElementById('arch-dialog-box');
  let opener = null;

  function setText(id, text) { document.getElementById(id).textContent = text; }
  function fillList(id, items) {
    const ul = document.getElementById(id);
    ul.textContent = '';
    items.forEach(function (t) {
      const li = document.createElement('li');
      li.textContent = t;
      ul.appendChild(li);
    });
  }

  function open(key, button) {
    const a = data[key];
    if (!a) return;
    dialog.className = 'arch-dialog ' + a.theme + ' ' + a.accent;
    // reuse the icon already drawn on the card
    const sigil = document.getElementById('ad-sigil');
    sigil.innerHTML = '';
    const cardSym = button.querySelector('.arch-sigil .sym');
    if (cardSym) sigil.appendChild(cardSym.cloneNode(true));

    setText('ad-group', a.group);
    setText('ad-title', a.title);
    setText('ad-desc', a.desc);
    setText('ad-leader-label', 'Embodied by the ' + a.leaderLabel);
    setText('ad-leader-name', a.leader);
    setText('ad-leader-role', a.leaderRole);
    setText('ad-motto', '"' + a.motto + '"');
    setText('ad-doctrine', a.doctrine);
    fillList('ad-strengths', a.strengths);
    fillList('ad-watch', a.watch);

    const notable = document.getElementById('ad-notable');
    notable.textContent = '';
    a.notable.forEach(function (n) {
      const li = document.createElement('li');
      const link = document.createElement('a');
      link.href = n.link;
      link.textContent = n.name;
      li.appendChild(link);
      notable.appendChild(li);
    });
    document.getElementById('ad-quiz').href = a.theme === 'theme-starrail' ? 'quiz-starrail.html' : 'quiz-genshin.html';

    opener = button;
    box.scrollTop = 0;
    dialog.showModal();
  }

  document.querySelectorAll('[data-arch]').forEach(function (button) {
    button.addEventListener('click', function () { open(button.dataset.arch, button); });
  });

  // close with the X / Close buttons, or by clicking outside the box
  dialog.querySelectorAll('[data-close]').forEach(function (b) {
    b.addEventListener('click', function () { dialog.close(); });
  });
  dialog.addEventListener('click', function (event) {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', function () {
    if (opener) opener.focus();
  });
})();
