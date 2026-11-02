/* WriteFreely YouTube embed picker — responsive, no dependencies */
(() => {
  'use strict';
  const PREFIX = 'wf-youtube-embed';
  if (document.getElementById(`${PREFIX}-launcher`)) return;

  const store = {
    get(key) { try { return localStorage.getItem(key) || ''; } catch { return ''; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch {} }
  };
  const state = {
    textarea: null, selectionStart: 0, selectionEnd: 0,
    panel: null, overlay: null, results: null, status: null, searchInput: null,
    loading: false, nextToken: null, finished: false, total: 0,
    query: '', controller: null, generation: 0, observer: null, scrollRoot: null,
    apiKey: store.get('youtubeEmbedApiKey'),
    channelId: store.get('youtubeChannelId')
  };

  const css = `
    .${PREFIX}-launcher { all:initial!important; box-sizing:border-box!important; position:fixed!important;
      right:0!important;top:64%!important;left:auto!important;bottom:auto!important;
      z-index:2147482990!important;display:flex!important;align-items:center!important;justify-content:center!important;
      writing-mode:vertical-rl!important;gap:6px!important;width:36px!important;min-height:116px!important;
      padding:11px 8px!important;border:1px solid #b8c9d8!important;border-right:0!important;
      border-radius:9px 0 0 9px!important;color:#124d7c!important;background:#f3f9ff!important;
      font:600 12px/1.4 system-ui,sans-serif!important;cursor:pointer!important;touch-action:manipulation!important;
      box-shadow:0 2px 12px #0002!important;user-select:none!important; }
    .${PREFIX}-launcher:focus-visible, .${PREFIX} button:focus-visible, .${PREFIX} input:focus-visible {
      outline:3px solid #2681da!important;outline-offset:2px!important; }
    .${PREFIX} {box-sizing:border-box;font:14px/1.45 system-ui,-apple-system,sans-serif;color:#202933;}
    .${PREFIX} * {box-sizing:border-box;}
    .${PREFIX}-overlay {position:fixed;inset:0;background:#0006;z-index:2147483000;}
    .${PREFIX}-panel {position:fixed;z-index:2147483001;right:0;top:0;bottom:0;width:min(480px,100vw);
      display:flex;flex-direction:column;background:#fff;box-shadow:-8px 0 32px #0003;overflow:hidden;}
    .${PREFIX} button, .${PREFIX} input {font:inherit;}
    .${PREFIX} button {cursor:pointer;min-height:40px;border:1px solid #ccd5df;border-radius:8px;
      padding:8px 12px;background:white;color:#203344;touch-action:manipulation;}
    .${PREFIX} button.primary {background:#0865a9;border-color:#0865a9;color:white;font-weight:600;}
    .${PREFIX} button:disabled {opacity:.55;cursor:default;}
    .${PREFIX} input {width:100%;min-width:0;min-height:42px;border-radius:8px;border:1px solid #bfcbd7;
      padding:9px 10px;font-size:16px;}
    .${PREFIX} .head {display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 16px;
      border-bottom:1px solid #e5eaf0;flex:none;}
    .${PREFIX} .head strong {font-size:17px;}
    .${PREFIX} .head button {padding:6px 10px;min-width:42px;}
    .${PREFIX} .search {display:flex;gap:8px;padding:12px 16px;flex:none;}
    .${PREFIX} .scroll {overflow-y:auto;overscroll-behavior:contain;flex:1;min-height:0;padding:0 14px 14px;}
    .${PREFIX} .grid {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;}
    .${PREFIX} .video {display:block;padding:0!important;text-align:left;overflow:hidden;width:100%;min-height:0!important;
      border:1px solid #dce3e9;border-radius:10px;background:#fff;}
    .${PREFIX} .video .thumb {display:block;aspect-ratio:16/9;background:#e7edf1;position:relative;}
    .${PREFIX} .video img {display:block;width:100%;height:100%;object-fit:cover;}
    .${PREFIX} .video .play {position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);
      background:#000b;color:white;border-radius:8px;padding:3px 12px;font-size:20px;}
    .${PREFIX} .video .name {display:-webkit-box;overflow:hidden;-webkit-line-clamp:2;-webkit-box-orient:vertical;
      min-height:2.9em;font-size:13px;line-height:1.45;margin:8px 9px 2px;overflow-wrap:anywhere;}
    .${PREFIX} .video .meta {display:block;color:#64748b;font-size:11px;margin:0 9px 8px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
    .${PREFIX} .status {text-align:center;padding:16px 10px;color:#536174;min-height:56px;}
    .${PREFIX} .status.error {color:#aa2727;}
    .${PREFIX} .preview {position:absolute;inset:0;background:#fff;z-index:2;display:flex;flex-direction:column;}
    .${PREFIX} .preview-body {flex:1;min-height:0;overflow:auto;padding:20px 16px;}
    .${PREFIX} .preview-body img {display:block;width:100%;height:auto;aspect-ratio:16/9;object-fit:contain;background:#f0f2f4;}
    .${PREFIX} .preview-body h3 {font-size:17px;line-height:1.4;overflow-wrap:anywhere;}
    .${PREFIX} .preview-foot {display:flex;gap:8px;padding:12px 16px;border-top:1px solid #e5eaf0;}
    .${PREFIX} .preview-foot button {flex:1;}
    .${PREFIX} .settings {padding:18px 16px;overflow-y:auto;display:flex;flex-direction:column;gap:14px;}
    .${PREFIX} label {display:block;font-weight:600;margin-bottom:5px;}
    .${PREFIX} .hint {color:#667588;font-size:12px;margin-top:5px;}
    @media (max-width:640px) {
      .${PREFIX}-panel {left:0;right:0;top:auto;bottom:0;width:100%;height:min(88dvh,800px);
        border-radius:18px 18px 0 0;padding-bottom:env(safe-area-inset-bottom);}
      .${PREFIX} .grid {gap:9px;}
      .${PREFIX} .head {padding:11px 14px;}
      .${PREFIX} .search {padding:10px 14px;}
    }
  `;
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }
  function button(label, onClick, className = '') {
    const b = el('button', className, label);
    b.type = 'button';
    b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); onClick(); });
    return b;
  }
  function rememberSelection() {
    const ta = state.textarea;
    if (ta) {
      state.selectionStart = ta.selectionStart;
      state.selectionEnd = ta.selectionEnd;
    }
  }
  function findEditor() {
    const all = Array.from(document.querySelectorAll('textarea'));
    return all.find(t => t.offsetWidth > 0 && t.offsetHeight > 0 && !t.disabled) || all[0] || null;
  }
  function setStatus(message, error = false) {
    if (!state.status) return;
    state.status.textContent = message;
    state.status.classList.toggle('error', error);
  }
  function cancelFetch() {
    state.generation++;
    state.controller?.abort();
    state.controller = null;
    state.loading = false;
  }
  function closePanel() {
    cancelFetch();
    state.observer?.disconnect();
    state.observer = null;
    state.panel?.remove();
    state.overlay?.remove();
    state.panel = state.overlay = state.results = state.status = state.searchInput = state.scrollRoot = null;
    document.removeEventListener('keydown', onKeydown);
  }
  function onKeydown(e) { if (e.key === 'Escape') { e.preventDefault(); closePanel(); } }
  function createHead(title, closeAction) {
    const head = el('div', 'head');
    head.append(el('strong', '', title), button('閉じる ×', closeAction));
    return head;
  }
  function openSettings(backToPicker = false) {
    if (!state.panel) return;
    cancelFetch();
    state.observer?.disconnect();
    state.panel.replaceChildren(createHead('YouTube API設定', backToPicker ? renderPicker : closePanel));
    const form = el('form', 'settings');
    const keyBlock = el('div');
    const keyLabel = el('label', '', 'YouTube Data APIキー');
    const keyInput = el('input');
    keyInput.type = 'text'; keyInput.value = state.apiKey; keyInput.autocomplete = 'off';
    keyLabel.appendChild(keyInput); keyBlock.append(keyLabel, el('div', 'hint', 'APIキーはこのブラウザのlocalStorageに保存されます。'));
    const channelBlock = el('div');
    const channelLabel = el('label', '', 'チャンネルID');
    const channelInput = el('input');
    channelInput.type = 'text'; channelInput.value = state.channelId;
    channelInput.placeholder = 'UC...';
    channelLabel.appendChild(channelInput);
    channelBlock.append(channelLabel, el('div', 'hint', '空欄検索で、このチャンネルの新着動画を表示します。'));
    const save = button('保存して戻る', () => {
      state.apiKey = keyInput.value.trim(); state.channelId = channelInput.value.trim();
      store.set('youtubeEmbedApiKey', state.apiKey);
      store.set('youtubeChannelId', state.channelId);
      renderPicker();
    }, 'primary');
    form.addEventListener('submit', e => { e.preventDefault(); save.click(); });
    form.append(keyBlock, channelBlock, save);
    state.panel.append(form);
  }
  function openPanel() {
    if (state.panel) { closePanel(); return; }
    state.textarea = findEditor();
    if (!state.textarea) { alert('本文のテキストエリアが見つかりません。'); return; }
    rememberSelection();
    state.overlay = el('div', `${PREFIX}-overlay`);
    state.overlay.addEventListener('click', closePanel);
    state.panel = el('div', `${PREFIX} ${PREFIX}-panel`);
    state.panel.setAttribute('role', 'dialog');
    state.panel.setAttribute('aria-label', 'YouTube動画を挿入');
    document.body.append(state.overlay, state.panel);
    document.addEventListener('keydown', onKeydown);
    if (!state.apiKey || !state.channelId) openSettings(true);
    else renderPicker();
  }
  function renderPicker() {
    if (!state.panel) return;
    cancelFetch();
    state.observer?.disconnect();
    state.panel.replaceChildren();
    const head = createHead('YouTube 動画を挿入', closePanel);
    const settingsBtn = button('設定', () => openSettings(true));
    head.insertBefore(settingsBtn, head.lastChild);
    const form = el('form', 'search');
    const input = el('input'); input.type = 'search'; input.placeholder = 'キーワード（空欄ならチャンネルの新着）';
    input.value = state.query;
    input.setAttribute('aria-label', '動画を検索');
    const submit = button('検索', () => {
      state.query = input.value.trim(); resetSearch();
    }, 'primary');
    form.addEventListener('submit', e => { e.preventDefault(); submit.click(); });
    form.append(input, submit);
    const scroll = el('div', 'scroll');
    const grid = el('div', 'grid');
    const status = el('div', 'status');
    status.setAttribute('role', 'status');
    scroll.append(grid, status);
    state.panel.append(head, form, scroll);
    state.results = grid; state.status = status; state.searchInput = input; state.scrollRoot = scroll;
    scroll.addEventListener('scroll', onScroll, {passive:true});
    resetSearch();
  }
  function resetSearch() {
    cancelFetch();
    state.nextToken = null; state.finished = false; state.total = 0;
    state.results?.replaceChildren();
    if (!state.apiKey || (!state.query && !state.channelId)) {
      setStatus('APIキーまたはチャンネルIDを設定してください。', true); return;
    }
    fetchNext();
  }
  function onScroll() {
    const root = state.scrollRoot;
    if (!root || state.loading || state.finished) return;
    if (root.scrollTop + root.clientHeight >= root.scrollHeight - 260) fetchNext();
  }
  async function fetchNext() {
    if (!state.panel || !state.results || state.loading || state.finished) return;
    state.loading = true;
    const run = state.generation;
    const controller = new AbortController(); state.controller = controller;
    setStatus(`読み込み中…（${state.total}件表示）`);
    const params = new URLSearchParams({
      part:'snippet', type:'video', maxResults:'25', key:state.apiKey
    });
    if (state.query) params.set('q', state.query);
    else {params.set('channelId', state.channelId);params.set('order','date');}
    if (state.nextToken) params.set('pageToken', state.nextToken);
    try {
      const response = await fetch(`https://www.googleapis.com/youtube/v3/search?${params}`, {signal: controller.signal});
      const data = await response.json();
      if (!response.ok || data.error) throw new Error(data.error?.message || `HTTP ${response.status}`);
      if (run !== state.generation || !state.panel) return;
      const items = (data.items || []).filter(item => item.id?.videoId);
      for (const item of items) appendVideo(item);
      state.total += items.length;
      const token = data.nextPageToken || null;
      state.finished = !token || token === state.nextToken;
      state.nextToken = token;
      setStatus(state.finished ? `すべて表示しました（${state.total}件）` : `${state.total}件表示中 · 下へスクロールすると追加読み込み`);
    } catch (err) {
      if (run !== state.generation || err.name === 'AbortError') return;
      setStatus(`読み込みに失敗しました：${err.message}`, true);
      const retry = button('再試行', () => fetchNext());
      state.status.append(el('div'), retry);
    } finally {
      if (run === state.generation) {
        state.loading = false;state.controller = null;
        // If the screen is not filled, continue automatically; stop on error.
        if (!state.finished && state.status && !state.status.classList.contains('error')) {
          requestAnimationFrame(() => {
            const root = state.scrollRoot;
            if (root && root.scrollHeight <= root.clientHeight + 260) fetchNext();
          });
        }
      }
    }
  }
  function appendVideo(video) {
    const id = video.id.videoId;
    const sn = video.snippet || {};
    const thumbUrl = sn.thumbnails?.medium?.url || sn.thumbnails?.default?.url || `https://i.ytimg.com/vi/${encodeURIComponent(id)}/mqdefault.jpg`;
    const card = button('', () => openPreview(id, sn, thumbUrl), 'video');
    const thumb = el('span', 'thumb');
    const img = el('img'); img.src = thumbUrl; img.alt = '';img.loading = 'lazy';
    thumb.append(img, el('span', 'play', '▶'));
    card.append(thumb, el('span', 'name', sn.title || '無題の動画'), el('span', 'meta', sn.channelTitle || ''));
    state.results.append(card);
  }
  function openPreview(id, sn, thumbUrl) {
    if (!state.panel) return;
    const preview = el('div', 'preview');
    const hide = () => preview.remove();
    const body = el('div', 'preview-body');
    const img = el('img'); img.src = sn.thumbnails?.high?.url || thumbUrl; img.alt = sn.title || '';
    body.append(img, el('h3', '', sn.title || '無題の動画'), el('p', '', sn.channelTitle || ''));
    const foot = el('div', 'preview-foot');
    foot.append(button('戻る', hide), button('本文に挿入', () => insertEmbed(id), 'primary'));
    preview.append(createHead('動画プレビュー', hide), body, foot);
    state.panel.append(preview);
  }
  function insertEmbed(id) {
    const ta = state.textarea;
    if (!ta || !ta.isConnected) { alert('本文のテキストエリアが見つかりません。'); return; }
    const safeId = String(id).replace(/[^\w-]/g, '');
    const code = `\n<div style="position:relative;height:0;padding-bottom:56.25%">\n<iframe width="560" height="315" src="https://www.youtube.com/embed/${safeId}" frameborder="0" style="position:absolute;width:100%;height:100%;left:0" allowfullscreen></iframe>\n</div>`;
    const start = Math.min(state.selectionStart, ta.value.length);
    const end = Math.min(state.selectionEnd, ta.value.length);
    ta.setRangeText(code, start, end, 'end');
    rememberSelection();
    ta.dispatchEvent(new Event('input', {bubbles:true}));
    document.querySelector(`#${PREFIX}-panel .preview`)?.remove();
    ta.focus({preventScroll:true});
  }

  const launcher = el('button', `${PREFIX}-launcher`, '▶ YouTube');
  launcher.id = `${PREFIX}-launcher`;
  launcher.type = 'button';
  launcher.setAttribute('aria-label', 'YouTube動画を挿入');
  launcher.addEventListener('pointerdown', () => {
    state.textarea = findEditor();rememberSelection();
  });
  launcher.addEventListener('click', e => { e.preventDefault();e.stopPropagation();openPanel(); });
  document.body.appendChild(launcher);
})();

