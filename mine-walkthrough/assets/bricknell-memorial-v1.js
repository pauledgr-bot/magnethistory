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

/* Four further memorials — historical interpretation, shared across editions.
 * Individual markers are representative; no tunnel or accident geometry is added.
 */
(function () {
  'use strict';
  if (typeof archiveData === 'undefined' || typeof namePlaque !== 'function') return;
  const memorials = [
    {id:'newitt',level:13,year:1932,sign:['DAVID','NEWITT'],short:'David Newitt · 1932',
      title:'Remembering David George Newitt',meta:'11 February 1932 · No. 13 north drive',
      anchors:[[-48.3,202.7],[-47.75,204.8],[-49.0,198.6]],
      body:'David George Newitt, aged 32, was killed by a fall of earth on 11 February 1932. At the inquest, Harry W. Green described work on a rise near the hanging wall in the north drive of No. 13 Level. The jury recommended that future rises be surveyed to establish the nature of the ground above. Newitt left his wife Stella and four children, the youngest just one week old.',
      source:'Advocate (Burnie), 15 February 1932, p. 6; inquest report.',
      url:'https://trove.nla.gov.au/newspaper/article/67907744',
      note:'The memorial stands in the reconstructed north drive near the northern stope study. MRT 0040_037 (30 July 1924) and MRT 040_030 (31 March 1933) support the general area. The particular rise and precise accident point remain unlocated.'},
    {id:'kelly',level:11,year:1914,sign:['ANDREW','KELLY'],short:'Andrew Kelly · 1914',
      title:'Remembering Andrew Kelly',meta:'7 March 1914 · No. 11 Level',
      anchors:[[-12.05,209.7],[-11.44,215.2],[-9.5,220.3]],
      body:'Andrew Kelly, about 40 years of age, died on 7 March 1914 while working with his mate in a leading stope on No. 11 Level. The Mines Department recorded that a large fall of rock crushed the timber supports and carried Kelly into the ore pass, killing him instantly.',
      source:'Tasmania, Report of the Secretary for Mines for 1914, accident return, printed p. 127 (PDF p. 132).',
      url:'https://www.mrt.tas.gov.au/mrtdoc/dominfo/download/AR1914/AR1914.pdf#page=132',
      note:'No. 11 is confirmed by the official accident return. This representative memorial is beside the northern main-workings stope study; the individual leading stope and ore pass involved in the accident are not identified.'},
    {id:'bowman',level:9,year:1919,sign:['THOMAS','BOWMAN'],short:'Thomas Bowman · 1919',
      title:'Remembering Thomas Leslie Bowman',meta:'Reported 24 December 1919 · No. 9 plat',
      anchors:[[58.6,183.116],[57.6,183.28],[56.0,183.468]],
      body:'Thomas Leslie Bowman, a pump attendant at Magnet, was found dead on No. 9 plat in December 1919. Dr Heyer attributed his death to pulmonary haemorrhage following asthma. He left a wife and four children.',
      source:'Contemporary newspaper report, 24 December 1919 (Trove).',
      url:'https://trove.nla.gov.au/newspaper/article/66587868',
      note:'The memorial is near the reconstructed No. 9 shaft landing, on the shaft crosscut, separate from Alfred Bricknell’s marker. The report places Bowman on No. 9 plat; his exact position is unknown.'},
    {id:'devlin',level:4,year:1932,sign:['LEONARD','DEVLIN'],short:'Leonard Devlin · 1932 (tentative site)',
      title:'Remembering Leonard John Devlin',meta:'2 December 1932 · Main tunnel winch chamber (No. 4 tentative)',
      anchors:[[94.2,172.1],[99.5,169.1],[104.0,166.45]],
      body:'Leonard John Devlin, aged 19, died on 2 December 1932 after accidental electrical contact. The inquest described men repairing a bailing tank in the winch chamber approximately 450 feet (137 metres) inside the main tunnel. The jury recommended that the electrical installation be overhauled by a qualified electrical engineer.',
      source:'Advocate (Burnie), 5 December 1932, p. 8; inquest report.',
      url:'https://trove.nla.gov.au/newspaper/article/67987104',
      note:'PROVISIONAL MEMORIAL SITE: the main tunnel may be the No. 4 adit. The reconstructed adit-to-shaft route is only about 109 metres, so the historical distance cannot yet be matched to this plan. The board near the shaft is a tribute to Devlin, not a confirmed location of the winch chamber or accident.'}
  ];
  for (const m of memorials) {
    const r={id:m.id,category:'news',levels:[m.level],year:m.year,title:m.title,
      body:m.body,source:m.source,url:m.url,note:m.note,context:'memorial-'+m.id};
    const old=archiveData.records.find(x=>x.id===r.id);
    if(old)Object.assign(old,r);else archiveData.records.push(r);
  }

  // Supplement the existing hand-painted lettering used for Bricknell.
  Object.assign(handLetters,{
    V:[[[0,1],[.50,0],[1,1]]],
    Y:[[[0,1],[.5,.50],[1,1]],[[.5,.50],[.5,0]]]
  });

  let memorialGeometry=null,mesh=null,placed=[],prepared=false;
  const standard=()=>g===geometry[current]&&!ride&&!ventMode&&!stopeStudy;
  function markerFor(m,gg){
    for(const anchor of m.anchors){
      const f={level:m.level,anchor,sign:m.sign};
      const p=namePlaque(null,f,gg);
      if(p&&namedView(f,gg))return {m,f,p};
    }
    return null;
  }
  const oldDraw=drawPoints;
  drawPoints=function(dt){
    oldDraw(dt);
    if(g!==memorialGeometry){
      if(mesh)mesh.free();
      memorialGeometry=g;mesh=null;placed=[];prepared=false;
    }
    if(!standard())return;
    if(!prepared){
      prepared=true;
      const applicable=memorials.filter(m=>m.level===levels[current].level);
      if(!applicable.length)return;
      const buffer=new Mesh();
      for(const m of applicable){
        const marker=markerFor(m,g);
        if(marker){namePlaque(buffer,marker.f,g);placed.push(marker);}
      }
      if(buffer.v.length)mesh=buffer.upload();
    }
    if(mesh)mesh.draw();
  };
  function nearest(){
    if(!standard())return null;
    let best=null,min=3;
    for(const marker of placed){
      const d=Math.hypot(player.x-marker.p.x,player.z-marker.p.z);
      if(d<min){best=marker.m;min=d;}
    }
    return best;
  }
  const oldContext=activeHistoryContext;
  activeHistoryContext=function(){
    const m=nearest();return m?'memorial-'+m.id:oldContext();
  };
  const oldPrompt=historyPromptUpdate;
  historyPromptUpdate=function(){
    oldPrompt();
    if(!started||paused||ride)return;
    const m=nearest();if(!m)return;
    const prompt=$('historyPrompt');
    prompt.classList.toggle('hidden',false);
    prompt.classList.toggle('face',!nearCage());
    prompt.classList.toggle('bricknell-near-cage',nearCage());
    prompt.innerHTML='<b>H</b> '+m.short;
  };

  const oldRender=renderHistory;
  renderHistory=function(tab){
    oldRender(tab);
    const content=$('historyContent'),num=levels[current].level;
    const selected=memorials.find(m=>'memorial-'+m.id===historyContext);
    const articles=[...content.querySelectorAll('article.evidence')];
    for(const m of memorials){
      const article=articles.find(x=>x.querySelector('h4')?.textContent===m.title);
      if(!article)continue;
      const meta=article.querySelector('.meta');
      if(meta)meta.textContent=m.meta;
      if(historyTab==='level'&&m===selected){
        article.classList.add('full');
        const heading=content.querySelector('h3');
        if(heading)heading.textContent='In memory';
        const intro=content.querySelector('.archive-intro');
        if(intro)intro.textContent='Remembering a man who died at Magnet Mine. The memorial’s placement reflects the surviving historical evidence.';
      }
    }
    if(historyTab==='level'&&num===4&&!selected){
      const intro=content.querySelector('.archive-intro');
      if(intro)intro.textContent+=' Leonard Devlin’s memorial is provisionally placed near the No. 4 shaft; the historical winch chamber has yet to be located.';
    }
  };
})();
