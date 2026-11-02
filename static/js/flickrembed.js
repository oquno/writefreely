/* Flickr image picker for WriteFreely — responsive, dependency-free */
(() => {
  'use strict';

  if (window.__flickrEmbedPickerInstalled) return;
  window.__flickrEmbedPickerInstalled = true;

  const PREFIX = 'fe2-';
  const SIZES = {
    s: '75 px', q: '150 px', m: '240 px', z: '640 px',
    c: '800 px', b: '1024 px', h: '1600 px', k: '2048 px'
  };
  const PER_PAGE = 30;
  const get = (key, fallback = '') => {
    try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; }
  };
  const set = (key, value) => {
    try { localStorage.setItem(key, value); } catch { /* storage unavailable */ }
  };
  let format = get('flickrEmbedFormat', 'Markdown');
  if (!['URL', 'Markdown', 'HTML Embed'].includes(format)) format = 'Markdown';
  let size = get('flickrImageSize', 'b');
  if (!(size in SIZES)) size = 'b';
  let apiKey = get('flickrApiKey');
  let userId = get('flickrUserId');

  const css = `
    .${PREFIX}panel [hidden] { display:none!important; }
    .${PREFIX}launch {position:fixed!important;right:0!important;top:42%!important;left:auto!important;bottom:auto!important;
      z-index:2147482999!important;display:flex!important;align-items:center;justify-content:center;
      writing-mode:vertical-rl;gap:5px;width:36px;min-height:100px;max-height:170px;
      margin:0!important;padding:10px 6px!important;border:1px solid #9eb9d0!important;
      border-right:0!important;border-radius:9px 0 0 9px!important;background:#f3f9ff!important;
      color:#174971!important;font:600 12px/1.3 system-ui,sans-serif!important;
      box-shadow:-2px 1px 8px rgba(0,0,0,.12);cursor:pointer!important;
      pointer-events:auto!important;visibility:visible!important;touch-action:manipulation; }
    .${PREFIX}launch:hover {background:#ddebfa!important;}
    .${PREFIX}launch:focus-visible, .${PREFIX}panel :focus-visible {outline:3px solid #388acc;outline-offset:2px;}
    .${PREFIX}overlay {position:fixed;inset:0;background:rgba(0,0,0,.32);z-index:2147483000;}
    .${PREFIX}panel {position:fixed;z-index:2147483001;right:0;top:0;bottom:0;width:min(470px,100vw);
      box-sizing:border-box;display:flex;flex-direction:column;background:#fff;color:#202b37;
      box-shadow:-6px 0 25px rgba(0,0,0,.2);font:14px/1.45 system-ui,-apple-system,sans-serif;
      padding:0;overscroll-behavior:contain;}
    .${PREFIX}panel *, .${PREFIX}panel *::before {box-sizing:border-box;}
    .${PREFIX}header {display:flex;align-items:center;gap:8px;justify-content:space-between;padding:12px 14px;border-bottom:1px solid #d9e2eb;}
    .${PREFIX}header strong {font-size:16px;}
    .${PREFIX}actions {display:flex;gap:6px;align-items:center;}
    .${PREFIX}panel button {font:inherit;cursor:pointer;min-height:38px;border-radius:7px;border:1px solid #c6d1dc;
      padding:6px 11px;background:#fff;color:inherit;touch-action:manipulation;}
    .${PREFIX}panel button:hover:not(:disabled) {background:#edf4fa;}
    .${PREFIX}panel button:disabled {opacity:.5;cursor:default;}
    .${PREFIX}panel .${PREFIX}primary {background:#176bb0;color:#fff;border-color:#176bb0;}
    .${PREFIX}panel .${PREFIX}primary:hover:not(:disabled) {background:#11558b;}
    .${PREFIX}panel input, .${PREFIX}panel select {min-width:0;font:inherit;font-size:16px;color:inherit;
      border:1px solid #b6c6d5;border-radius:7px;background:white;padding:8px;height:40px;}
    .${PREFIX}controls {padding:12px 14px;border-bottom:1px solid #e0e6ec;display:grid;gap:10px;}
    .${PREFIX}search {display:flex;gap:8px;}
    .${PREFIX}search input {flex:1;width:0;}
    .${PREFIX}options {display:grid;grid-template-columns:1fr 1fr;gap:10px;}
    .${PREFIX}options label, .${PREFIX}settings label {display:grid;gap:4px;font-size:12px;color:#495e70;}
    .${PREFIX}scroll {flex:1;min-height:0;overflow:auto;padding:12px 14px 24px;overscroll-behavior:contain;}
    .${PREFIX}grid {display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px;}
    .${PREFIX}panel .${PREFIX}tile {border:2px solid transparent;background:#e8eef4;border-radius:7px;overflow:hidden;
      padding:0;aspect-ratio:1;min-height:0;display:block;position:relative;}
    .${PREFIX}tile img {width:100%;height:100%;object-fit:cover;display:block;}
    .${PREFIX}tile:hover {border-color:#287fc4;}
    .${PREFIX}status {color:#586b7c;text-align:center;padding:14px 0 8px;min-height:38px;}
    .${PREFIX}footer {text-align:center;padding:0 0 10px;}
    .${PREFIX}preview {position:absolute;inset:0;background:#fff;display:flex;flex-direction:column;z-index:2;}
    .${PREFIX}previewHead {display:flex;align-items:center;gap:10px;padding:10px 14px;border-bottom:1px solid #e0e6ec;}
    .${PREFIX}previewHead strong {flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
    .${PREFIX}previewBody {flex:1;min-height:0;display:flex;align-items:center;justify-content:center;
      background:#edf1f4;padding:12px;}
    .${PREFIX}previewBody img {display:block;max-width:100%;max-height:100%;object-fit:contain;}
    .${PREFIX}previewFoot {display:flex;gap:8px;padding:12px 14px;border-top:1px solid #e0e6ec;}
    .${PREFIX}previewFoot button {flex:1;}
    .${PREFIX}settings {display:grid;gap:12px;padding:16px 14px;overflow:auto;}
    .${PREFIX}settings input {width:100%;}
    .${PREFIX}settings p {margin:0;color:#586b7c;font-size:13px;}
    .${PREFIX}notice {padding:8px 10px;background:#fff3db;border-radius:7px;color:#654b18;}
    @media(max-width:600px) {
      .${PREFIX}panel {left:0;right:0;top:auto;bottom:0;width:100%;height:min(88dvh,790px);
        border-radius:16px 16px 0 0;padding-bottom:env(safe-area-inset-bottom);}
      .${PREFIX}grid {grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:6px;}
      .${PREFIX}header {padding:10px 12px;}
      .${PREFIX}controls {padding:10px 12px;}
      .${PREFIX}scroll {padding:10px 12px;}
    }
    @media(prefers-reduced-motion:reduce) { .${PREFIX}panel * {scroll-behavior:auto!important;} }
  `;
  const style = document.createElement('style');
  style.id = 'flickr-embed-picker-style';
  style.textContent = css;
  document.head.appendChild(style);

  const element = (tag, className = '', text = '') => {
    const el = document.createElement(tag);
    if (className) el.className = PREFIX + className;
    if (text) el.textContent = text;
    return el;
  };
  const button = (label, handler, primary = false) => {
    const el = element('button', primary ? 'primary' : '', label);
    el.type = 'button';
    el.addEventListener('click', handler);
    return el;
  };
  const imageURL = (photo, imageSize) =>
    `https://live.staticflickr.com/${encodeURIComponent(photo.server)}/${encodeURIComponent(photo.id)}_${encodeURIComponent(photo.secret)}_${imageSize}.jpg`;
  const photoURL = (photo) =>
    `https://www.flickr.com/photos/${encodeURIComponent(photo.owner || userId)}/${encodeURIComponent(photo.id)}`;
  const escapeHTML = s => String(s).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const escapeMarkdownAlt = s => String(s).replace(/\\/g, '\\\\').replace(/\[/g, '\\[').replace(/\]/g, '\\]');

  let active = null;
  function openPicker(textarea) {
    if (active) { if (active.textarea === textarea) { active.close(); return; } active.close(); }
    const state = {textarea, selectionStart:textarea.selectionStart, selectionEnd:textarea.selectionEnd,
      page:1, pages:0, query:'', loading:false, ended:false, controller:null, generation:0, photoCount:0};
    active = state;
    const previouslyFocused = document.activeElement;
    const overlay = element('div', 'overlay');
    const panel = element('section', 'panel');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-label', 'Flickr画像の選択');
    const header = element('div','header');
    header.appendChild(element('strong','','Flickr画像'));
    const actions = element('div','actions');
    header.appendChild(actions);
    panel.appendChild(header);
    overlay.addEventListener('click', () => close());
    const onKeyDown = e => {
      if (e.key === 'Escape') { e.preventDefault(); if (preview) hidePreview(); else close(); }
      if (e.key !== 'Tab') return;
      const focusables = [...panel.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),a[href]')]
        .filter(el => el.getClientRects().length > 0);
      if (!focusables.length) return;
      if (e.shiftKey && document.activeElement === focusables[0]) { e.preventDefault(); focusables.at(-1).focus(); }
      else if (!e.shiftKey && document.activeElement === focusables.at(-1)) { e.preventDefault(); focusables[0].focus(); }
    };
    document.addEventListener('keydown', onKeyDown);
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.body.append(overlay, panel);
    let preview = null;
    function close() {
      if (state.controller) state.controller.abort();
      state.generation++;
      document.removeEventListener('keydown', onKeyDown);
      overlay.remove();panel.remove();document.body.style.overflow = originalOverflow;
      if (active === state) active = null;
      if (previouslyFocused?.isConnected) previouslyFocused.focus({preventScroll:true});
    }
    state.close = close;
    const settingsButton = button('設定', () => showSettings());
    settingsButton.setAttribute('aria-label','Flickr API設定');
    actions.appendChild(settingsButton);
    const closeBtn = button('閉じる', close);
    actions.appendChild(closeBtn);

    const controls = element('div','controls');
    const searchForm = element('form','search');
    const searchInput = element('input');
    searchInput.type = 'search';searchInput.placeholder = 'キーワード（空欄で最近の画像）';
    searchInput.setAttribute('aria-label','写真を検索');
    const searchBtn = button('検索', () => newSearch());
    searchBtn.classList.add(PREFIX+'primary');
    searchForm.append(searchInput, searchBtn);
    searchForm.addEventListener('submit', e => {e.preventDefault();newSearch();});
    controls.appendChild(searchForm);
    const options = element('div','options');
    const makeSelect = (caption, entries, chosen, change) => {
      const label = element('label');label.textContent=caption;
      const select = element('select');
      for (const [value, text] of entries) {
        const option = document.createElement('option');option.value=value;option.textContent=text;
        option.selected=value===chosen;select.appendChild(option);
      }
      select.addEventListener('change',()=>change(select.value));
      label.appendChild(select);return label;
    };
    options.append(
      makeSelect('挿入形式', ['URL','Markdown','HTML Embed'].map(v=>[v,v]),format,v=>{format=v;set('flickrEmbedFormat',v);}),
      makeSelect('画像サイズ',Object.entries(SIZES).map(([v,t])=>[v,t]),size,v=>{size=v;set('flickrImageSize',v);})
    );
    controls.appendChild(options);panel.appendChild(controls);
    const scroll = element('div','scroll');
    const grid = element('div','grid');
    const status = element('div','status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
    const footer = element('div','footer');
    const more = button('再試行',()=>{state.failed=false;loadPage();});
    more.hidden=true;footer.appendChild(more);
    scroll.append(grid,status,footer);panel.appendChild(scroll);
    // Scroll-driven pagination, including short result sets that don't fill the pane.
    function checkAutoLoad() {
      if (active !== state || state.loading || state.ended || state.failed || scroll.hidden || preview) return;
      if (scroll.scrollTop + scroll.clientHeight >= scroll.scrollHeight - 260) loadPage();
    }
    scroll.addEventListener('scroll',checkAutoLoad,{passive:true});

    function insert(photo) {
      const title = photo.title || 'Flickr Image';
      const url = imageURL(photo,size);
      const page = photoURL(photo);
      let code;
      if (format === 'URL') code=page;
      else if (format === 'HTML Embed') code=`<a href="${escapeHTML(page)}" title="${escapeHTML(title)}" target="_blank" rel="noopener noreferrer"><img src="${escapeHTML(url)}" alt="${escapeHTML(title)}" title="${escapeHTML(title)}"></a>`;
      else code=`[![${escapeMarkdownAlt(title)}](${url})](${page})`;
      const start=state.selectionStart,end=state.selectionEnd;
      textarea.focus({preventScroll:true});
      textarea.setRangeText(code,start,end,'end');
      state.selectionStart=textarea.selectionStart;
      state.selectionEnd=textarea.selectionEnd;
      textarea.dispatchEvent(new Event('input',{bubbles:true}));
      hidePreview();
      textarea.focus({preventScroll:true});
    }

    function hidePreview() { if (preview) {preview.remove();preview=null;} }
    function showPreview(photo) {
      hidePreview();
      preview=element('div','preview');
      const head=element('div','previewHead');
      const back=button('← 一覧',()=>{hidePreview();});
      const title=element('strong','',photo.title || 'Flickr Image');
      head.append(back,title);
      const body=element('div','previewBody');
      const img=document.createElement('img');img.src=imageURL(photo,'z');
      img.alt=photo.title || 'Flickr画像';
      body.appendChild(img);
      const foot=element('div','previewFoot');
      foot.append(button('戻る',hidePreview),button('本文に挿入',()=>insert(photo),true));
      preview.append(head,body,foot);panel.appendChild(preview);
      back.focus({preventScroll:true});
    }
    function newSearch() {
      state.generation++;
      if (state.controller) state.controller.abort();
      state.query=searchInput.value.trim();state.page=1;state.pages=0;
      state.ended=false;state.failed=false;state.photoCount=0;state.loading=false;
      grid.replaceChildren();scroll.scrollTop=0;
      loadPage();
    }
    async function loadPage() {
      if (state.loading || state.ended || active !== state) return;
      if (!apiKey) {status.textContent='APIキーを設定してください。';more.hidden=true;return;}
      state.loading=true;state.failed=false;
      const generation=state.generation;
      const controller=new AbortController();state.controller=controller;
      const page=state.page;
      more.hidden=true;status.textContent=`読み込み中…（${page}ページ目）`;
      const params=new URLSearchParams({method:'flickr.photos.search',api_key:apiKey,
        text:state.query,sort:'date-posted-desc',page:String(page),per_page:String(PER_PAGE),
        format:'json',nojsoncallback:'1',extras:'owner_name'});
      if (userId) params.set('user_id',userId);
      try {
        const response=await fetch(`https://www.flickr.com/services/rest/?${params}`,{signal:controller.signal});
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data=await response.json();
        if (active !== state || generation !== state.generation) return;
        if (data.stat !== 'ok' || !data.photos) throw new Error(data.message || 'API応答が不正です');
        const photos=data.photos.photo || [];
        state.pages=Number(data.photos.pages) || 0;
        for (const photo of photos) {
          if (!photo.id || !photo.server || !photo.secret) continue;
          const tile=button('',()=>showPreview(photo));
          tile.className=PREFIX+'tile';
          tile.setAttribute('aria-label',`${photo.title || 'Flickr Image'}をプレビュー`);
          tile.title=photo.title || 'Flickr Image';
          const img=document.createElement('img');img.src=imageURL(photo,'q');
          img.alt=photo.title || 'Flickr Image';img.loading='lazy';
          tile.appendChild(img);grid.appendChild(tile);
        }
        state.photoCount=grid.children.length;
        state.page=page+1;
        state.ended=page >= state.pages || photos.length === 0;
        status.textContent=state.photoCount === 0 ? '画像が見つかりませんでした。' :
          state.ended ? `すべて表示しました（${state.photoCount}件）` : `${state.photoCount}件表示中・続きがあります`;
      } catch (err) {
        if (err.name !== 'AbortError' && generation === state.generation && active === state) {
          state.failed=true;
          status.textContent=`読み込みに失敗しました: ${err.message}`;
        }
      } finally {
        if (generation === state.generation && active === state) {
          state.loading=false;state.controller=null;more.hidden=!state.failed;
          if (!state.failed) requestAnimationFrame(checkAutoLoad);
        }
      }
    }
    function showSettings() {
      hidePreview();
      const originalControls=controls.hidden,originalScroll=scroll.hidden;
      controls.hidden=true;scroll.hidden=true;
      const settings=element('div','settings');
      const keyLabel=element('label','','Flickr APIキー');
      const keyInput=element('input');keyInput.type='text';keyInput.value=apiKey;
      keyInput.autocomplete='off';keyLabel.appendChild(keyInput);
      const userLabel=element('label','','FlickrユーザーID（省略すると全体から検索）');
      const userInput=element('input');userInput.type='text';userInput.value=userId;
      userInput.autocomplete='off';userLabel.appendChild(userInput);
      settings.append(keyLabel,userLabel);
      settings.appendChild(element('p','','APIキーとユーザーIDは、このブラウザのlocalStorageに保存します。'));
      const settingActions=element('div','actions');
      const restore=()=>{settings.remove();controls.hidden=originalControls;scroll.hidden=originalScroll;requestAnimationFrame(checkAutoLoad);};
      settingActions.append(button('キャンセル',restore),button('保存',()=>{
        apiKey=keyInput.value.trim();userId=userInput.value.trim();
        set('flickrApiKey',apiKey);set('flickrUserId',userId);
        restore();newSearch();
      },true));
      settings.appendChild(settingActions);panel.appendChild(settings);
      keyInput.focus({preventScroll:true});
    }
    if (!apiKey) showSettings();
    else {loadPage();closeBtn.focus({preventScroll:true});}
  }

  function attach(textarea) {
    if (textarea.dataset.flickrEmbedPicker === 'true') return;
    textarea.dataset.flickrEmbedPicker='true';
    const launch=element('button','launch','📷 Flickr');
    launch.type='button';
    // Attach to body, not the editor's layout/toolbar: WriteFreely's editor CSS
    // can overlap or intercept a button placed immediately before the textarea.
    document.body.appendChild(launch);
    launch.setAttribute('aria-label','Flickr画像を挿入');
    launch.addEventListener('click',(event)=>{event.preventDefault();event.stopPropagation();openPicker(textarea);});
  }
  function scan() {
    document.querySelectorAll('textarea').forEach(attach);
  }
  scan();
  // WriteFreely may inject an editor after this script executes.
  const observer=new MutationObserver(scan);
  observer.observe(document.documentElement,{childList:true,subtree:true});
})();

