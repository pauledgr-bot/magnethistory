/* Alfred Henry Bricknell, 1911 — public walkthrough historical interpretation.
 * Shared by the desktop, iPad and phone editions; no mine-route changes.
 */
(function () {
  'use strict';
  if (typeof archiveData === 'undefined' || typeof namePlaque !== 'function') return;
  const record = archiveData.records.find(r => r.id === 'bricknell');
  if (!record) return;

  Object.assign(record, {
    title: 'The Death of Alfred Henry Bricknell',
    body: 'On 2 October 1911, Alfred Henry Bricknell, aged 35, was last seen at the No. 8 shaft plat (landing), preparing to repair a broken signalling or “knocker” line. He fell down the shaft between Nos. 8 and 9. Underground foreman Charles Leonard found him in water beneath the pump shaft. Bricknell died the following morning at Waratah Hospital. His wife had died just over four weeks earlier, leaving their three children orphaned. The inquest could not establish how he fell and recommended that a second man assist whenever shaft signalling equipment was repaired.',
    note: 'The approximate locations of the shaft landings follow the 1924 mine plans (MRT 0040_034 and 0040_042), surveyed thirteen years after the accident. The markers commemorate the documented accident area; the precise position of the fall, gate and recovery point remains uncertain.'
  });

  // Reuse the existing painted wooden-sign lettering and placement rules.
  Object.assign(handLetters, {
    B: [[[0,0],[0,1],[.62,1],[.91,.79],[.87,.61],[.62,.51],[0,.51]],[[.62,.51],[.96,.32],[.87,.09],[.62,0],[0,0]]],
    F: [[[0,0],[0,1],[1,1]],[[0,.53],[.79,.53]]],
    K: [[[0,0],[0,1]],[[.98,1],[0,.47],[.98,0]]]
  });

  let boardGeometry = null, board = null, boardPosition = null;
  const existingDrawPoints = drawPoints;
  const isMemorialLevel = () => levels[current].level === 8 || levels[current].level === 9;
  const inStandardMine = () => g === geometry[current] && !ride && !ventMode && !stopeStudy;

  function placeBoard(gg, number) {
    const sign = number === 8 ? ['ALFRED','BRICKNELL'] : ['BRICKNELL'];
    const [x,z] = gg.landing, v = gg.heading;
    // Try shoulders along the shaft access, leaving the cage and rail centre clear.
    for (const d of [3.25,3.50,3.00,2.75,3.75,4.00]) {
      const feature = {level:number, anchor:[x+v[0]*d,-(z+v[1]*d)], sign};
      const place = namePlaque(null, feature, gg);
      if (place) return {feature, place};
    }
    return null;
  }

  drawPoints = function (dt) {
    existingDrawPoints(dt);
    if (g !== boardGeometry) {
      if (board) board.free();
      board = null;
      boardPosition = null;
      boardGeometry = g;
      if (inStandardMine() && isMemorialLevel()) {
        const marker = placeBoard(g, levels[current].level);
        if (marker) {
          const m = new Mesh();
          namePlaque(m, marker.feature, g);
          if (m.v.length) {
            board = m.upload();
            boardPosition = marker.place;
          }
        }
      }
    }
    if (board && inStandardMine() && isMemorialLevel()) board.draw();
  };

  function nearMemorial() {
    return inStandardMine() && isMemorialLevel() &&
      (nearCage() || (boardPosition && Math.hypot(player.x-boardPosition.x,player.z-boardPosition.z)<3.0));
  }
  const existingContext = activeHistoryContext;
  activeHistoryContext = function () {
    return nearMemorial() ? 'shaft' : existingContext();
  };

  const existingPromptUpdate = historyPromptUpdate;
  historyPromptUpdate = function () {
    existingPromptUpdate();
    const prompt = $('historyPrompt');
    const show = started && !paused && !ride && nearMemorial();
    prompt.classList.toggle('bricknell-memorial', !!show);
    prompt.classList.toggle('bricknell-near-cage', !!show && nearCage());
    if (show) {
      const atCage = nearCage();
      prompt.classList.toggle('face', !atCage);
      prompt.innerHTML = levels[current].level === 8
        ? '<b>H</b> Alfred Bricknell · 1911'
        : '<b>H</b> Bricknell · No. 9 landing';
    }
  };

  // Expand the existing record in-place, emphasising the relevant location
  // when it is opened from either landing. Other history tabs remain intact.
  const existingRenderHistory = renderHistory;
  renderHistory = function (tab) {
    existingRenderHistory(tab);
    if (historyTab !== 'level' || !isMemorialLevel()) return;
    const article = [...$('historyContent').querySelectorAll('article.evidence')]
      .find(el => el.querySelector('h4')?.textContent === record.title);
    if (!article) return;
    article.classList.add('full');
    const meta = article.querySelector('.meta');
    if (meta) meta.textContent = levels[current].level === 8
      ? '2 October 1911 · No. 8 shaft plat'
      : '2 October 1911 · No. 9 shaft landing';
    const note = article.querySelector('.note');
    if (note) note.textContent = (levels[current].level === 8
      ? 'This reconstructed landing is the vicinity of Bricknell’s last known position. '
      : 'This lower landing commemorates the lower end of the documented shaft accident area. ') + record.note;
  };

  // Touch layouts historically position both prompts at the same height.
  // Separate the memorial and cage prompts only when they are both visible.
  const path = location.pathname;
  if (path.endsWith('/ipad.html') || path.endsWith('/iphone-preview.html')) {
    const style = document.createElement('style');
    style.textContent = path.endsWith('/ipad.html')
      ? '@media(any-pointer:coarse){#historyPrompt.bricknell-near-cage{bottom:calc(var(--touch-bottom,72px) + 195px)}}@media(any-pointer:coarse) and (max-height:550px){#historyPrompt.bricknell-near-cage{bottom:calc(var(--touch-bottom,72px) + 166px)}}'
      : '#historyPrompt.bricknell-near-cage{bottom:265px}@media(orientation:landscape){#historyPrompt.bricknell-near-cage{bottom:115px}}';
    document.head.appendChild(style);
  }
})();
