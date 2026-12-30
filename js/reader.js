/* ── Bloom Reader: local IndexedDB multi-format reader (Moon+ style) */

let readerState = null; // { idx, bid, type, url, book, ch, saveT, title, scrollT, restT, hlColor, pdfZoom, pdfTheme, urls }
let pendingAttachIdx = -1;

const READER_THEMES = [
  ['obsidian', 'Obsidian'],
  ['amoled', 'AMOLED'],
  ['dusk', 'Dusk'],
  ['slate', 'Slate'],
  ['forest', 'Forest'],
  ['warmnight', 'Warm Night'],
  ['sepia', 'Sepia'],
  ['paper', 'Paper'],
  ['mint', 'Mint'],
  ['alabaster', 'Alabaster']
];
const RULER_STYLES = [
  ['off', 'Off'],
  ['band', 'Highlight band'],
  ['dim', 'Dim mask'],
  ['bar', 'Soft bar'],
  ['line', 'Underline'],
  ['slit', 'Focus slit'],
  ['gold', 'Champagne']
];
const HL_COLORS = [
  ['#c9a96e', 'Champagne'],
  ['#8ca389', 'Sage'],
  ['#b87a68', 'Terracotta'],
  ['#8c9dad', 'Slate']
];

/* ── IndexedDB Binary Store ────────────────────────────────────── */
function openBookDB() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) { reject(new Error('IndexedDB unavailable')); return; }
    const req = indexedDB.open('bloom-files', 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains('files')) req.result.createObjectStore('files');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Could not open file store'));
  });
}
async function idbPutFile(id, rec) {
  const db = await openBookDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('files', 'readwrite');
    tx.objectStore('files').put(rec, id);
    tx.oncomplete = () => resolve(true);
    tx.onerror = () => reject(tx.error);
  });
}
async function idbGetFile(id) {
  const db = await openBookDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('files', 'readonly');
    const r = tx.objectStore('files').get(id);
    r.onsuccess = () => resolve(r.result || null);
    r.onerror = () => reject(r.error);
  });
}
async function idbDelFile(id) {
  try {
    const db = await openBookDB();
    return new Promise((resolve) => {
      const tx = db.transaction('files', 'readwrite');
      tx.objectStore('files').delete(id);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    });
  } catch (e) { return false; }
}

/* ── Minimal Zero-Dependency ZIP Reader ────────────────────────── */
function unzipEntries(buf) {
  const view = new DataView(buf);
  const u8 = new Uint8Array(buf);
  const dec = new TextDecoder('utf-8');
  let eocd = -1;
  const minOff = Math.max(0, u8.length - 65558);
  for (let i = u8.length - 22; i >= minOff; i--) {
    if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('Not a valid ZIP/EPUB/CBZ archive.');
  const count = view.getUint16(eocd + 10, true);
  let off = view.getUint32(eocd + 16, true);
  const entries = new Map();
  for (let i = 0; i < count; i++) {
    if (view.getUint32(off, true) !== 0x02014b50) break;
    const method = view.getUint16(off + 10, true);
    const compSize = view.getUint32(off + 20, true);
    const nameLen = view.getUint16(off + 28, true);
    const extraLen = view.getUint16(off + 30, true);
    const commentLen = view.getUint16(off + 32, true);
    const localOff = view.getUint32(off + 42, true);
    const name = dec.decode(u8.subarray(off + 46, off + 46 + nameLen));
    entries.set(name, { name, method, compSize, localOff });
    off += 46 + nameLen + extraLen + commentLen;
  }
  async function getBytes(name) {
    const e = entries.get(name) || entries.get(decodeURIComponent(name));
    if (!e) return null;
    const lNameLen = view.getUint16(e.localOff + 26, true);
    const lExtraLen = view.getUint16(e.localOff + 28, true);
    const start = e.localOff + 30 + lNameLen + lExtraLen;
    const slice = u8.subarray(start, start + e.compSize);
    if (e.method === 0) return slice;
    if (e.method === 8) {
      if (typeof DecompressionStream === 'undefined') {
        throw new Error('Browser lacks DecompressionStream for compressed archives.');
      }
      const stream = new Blob([slice]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      return new Uint8Array(await new Response(stream).arrayBuffer());
    }
    throw new Error('Unsupported compression method: ' + e.method);
  }
  async function getText(name) {
    const bytes = await getBytes(name);
    return bytes ? dec.decode(bytes) : null;
  }
  return { entries, getBytes, getText };
}

function joinEpubPath(baseDir, rel) {
  const cleanRel = rel.split('#')[0];
  if (!baseDir) return cleanRel.replace(/^\/+/, '');
  const parts = (baseDir + '/' + cleanRel).split('/');
  const out = [];
  for (const p of parts) {
    if (!p || p === '.') continue;
    if (p === '..') out.pop();
    else out.push(p);
  }
  return out.join('/');
}

function sanitizeChapterHTML(raw) {
  const doc = new DOMParser().parseFromString(raw, 'text/html');
  doc.querySelectorAll('script,style,iframe,object,embed,link,meta,base').forEach(el => el.remove());
  doc.querySelectorAll('*').forEach(el => {
    for (const attr of [...el.attributes]) {
      const n = attr.name.toLowerCase();
      if (n.startsWith('on') || ((n === 'href' || n === 'src') && /^\s*javascript:/i.test(attr.value))) {
        el.removeAttribute(attr.name);
      }
    }
  });
  doc.querySelectorAll('img,image').forEach(el => el.remove());
  const h = doc.querySelector('h1,h2,h3');
  return { title: h ? h.textContent.trim().slice(0, 80) : '', html: doc.body ? doc.body.innerHTML : '' };
}

/* ── Format Parsers: EPUB, TXT, MD, HTML, FB2, CBZ ─────────────── */
async function parseEpub(buf) {
  const zip = unzipEntries(buf);
  const contXml = await zip.getText('META-INF/container.xml');
  if (!contXml) throw new Error('Invalid EPUB: missing container.xml');
  const contDoc = new DOMParser().parseFromString(contXml, 'application/xml');
  const opfPath = contDoc.querySelector('rootfile')?.getAttribute('full-path');
  if (!opfPath) throw new Error('Invalid EPUB: missing OPF path');
  const opfXml = await zip.getText(opfPath);
  if (!opfXml) throw new Error('Invalid EPUB: missing package file');
  const opfDoc = new DOMParser().parseFromString(opfXml, 'application/xml');
  const opfDir = opfPath.includes('/') ? opfPath.slice(0, opfPath.lastIndexOf('/')) : '';
  const title = opfDoc.getElementsByTagName('dc:title')[0]?.textContent?.trim() || '';
  const author = opfDoc.getElementsByTagName('dc:creator')[0]?.textContent?.trim() || '';
  const manifest = new Map();
  for (const item of opfDoc.querySelectorAll('manifest > item')) {
    const id = item.getAttribute('id'), href = item.getAttribute('href');
    if (id && href) manifest.set(id, { href: joinEpubPath(opfDir, href) });
  }
  const chapters = [];
  for (const ref of opfDoc.querySelectorAll('spine > itemref')) {
    const m = manifest.get(ref.getAttribute('idref'));
    if (m) chapters.push({ href: m.href, title: '', html: null });
  }
  if (!chapters.length) throw new Error('EPUB has no readable chapters.');
  return {
    title, author, chapters,
    async loadChapter(i) {
      const c = chapters[i];
      if (!c) return null;
      if (c.html == null) {
        const raw = await zip.getText(c.href);
        if (raw == null) { c.html = '<p><em>Chapter could not be loaded.</em></p>'; return c; }
        const parsed = sanitizeChapterHTML(raw);
        c.html = parsed.html || '<p><em>(Empty section)</em></p>';
        if (!c.title) c.title = parsed.title || `Section ${i + 1}`;
      }
      return c;
    }
  };
}

function mdToHTML(md) {
  const escLine = s => esc(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>');
  return md.replace(/\r\n/g, '\n').split(/\n{2,}/).map(block => {
    const t = block.trim();
    if (!t) return '';
    if (/^###\s+/.test(t)) return `<h3>${escLine(t.replace(/^###\s+/, ''))}</h3>`;
    if (/^##\s+/.test(t)) return `<h2>${escLine(t.replace(/^##\s+/, ''))}</h2>`;
    if (/^#\s+/.test(t)) return `<h1>${escLine(t.replace(/^#\s+/, ''))}</h1>`;
    if (/^>\s?/.test(t)) return `<blockquote>${escLine(t.replace(/^>\s?/gm, ''))}</blockquote>`;
    return `<p>${escLine(t).replace(/\n/g, '<br>')}</p>`;
  }).join('');
}

function txtToChapters(text, isMd = false) {
  const cleaned = text.replace(/\r\n/g, '\n');
  const chunkSize = 18000;
  const parts = [];
  for (let i = 0; i < cleaned.length; i += chunkSize) parts.push(cleaned.slice(i, i + chunkSize));
  if (!parts.length) parts.push('');
  const chapters = parts.map((chunk, i) => ({
    title: parts.length > 1 ? `Part ${i + 1}` : 'Document',
    html: isMd ? mdToHTML(chunk) : chunk.split(/\n{2,}/).map(p => `<p>${esc(p.trim()).replace(/\n/g, ' ')}</p>`).join('')
  }));
  return { title: '', author: '', chapters, async loadChapter(i) { return chapters[i] || null; } };
}

function parseFb2(xml) {
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const title = doc.querySelector('book-title')?.textContent?.trim() || '';
  const first = doc.querySelector('author first-name')?.textContent?.trim() || '';
  const last = doc.querySelector('author last-name')?.textContent?.trim() || '';
  const author = `${first} ${last}`.trim();
  const sections = [...doc.querySelectorAll('body > section')];
  const src = sections.length ? sections : [doc.querySelector('body')].filter(Boolean);
  const chapters = src.map((sec, i) => {
    const t = sec.querySelector(':scope > title')?.textContent?.trim() || `Chapter ${i + 1}`;
    const ps = [...sec.querySelectorAll('p,subtitle')].map(p => p.tagName.toLowerCase() === 'subtitle' ? `<h3>${esc(p.textContent)}</h3>` : `<p>${esc(p.textContent)}</p>`).join('');
    return { title: t.slice(0, 80), html: `<h2>${esc(t)}</h2>${ps}` };
  });
  return { title, author, chapters: chapters.length ? chapters : [{ title: 'Book', html: '<p><em>Empty FB2.</em></p>' }], async loadChapter(i) { return this.chapters[i] || null; } };
}

async function parseCbz(buf) {
  const zip = unzipEntries(buf);
  const imgs = [...zip.entries.keys()]
    .filter(n => /\.(jpe?g|png|webp|gif)$/i.test(n) && !n.startsWith('__MACOSX/'))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
  if (!imgs.length) throw new Error('No images found inside comic archive.');
  const urls = [];
  const chapters = imgs.map((name, i) => ({ name, title: `Page ${i + 1}`, html: null }));
  return {
    title: '', author: '', chapters, isComic: true, urls,
    async loadChapter(i) {
      const c = chapters[i];
      if (!c) return null;
      if (c.html == null) {
        const bytes = await zip.getBytes(c.name);
        if (!bytes) { c.html = '<p><em>Page could not load.</em></p>'; return c; }
        const ext = (c.name.split('.').pop() || 'jpeg').toLowerCase();
        const mime = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : ext === 'gif' ? 'image/gif' : 'image/jpeg';
        const url = URL.createObjectURL(new Blob([bytes], { type: mime }));
        urls.push(url);
        c.html = `<figure class="comic-page"><img src="${url}" alt="Page ${i + 1}"></figure>`;
      }
      return c;
    }
  };
}

function cleanBookFilename(name) {
  return String(name || 'Untitled').replace(/\.(pdf|epub|txt|md|html?|fb2|cbz)$/i, '').replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim() || 'Untitled';
}

function detectBookType(name, mime) {
  const ext = (name.split('.').pop() || '').toLowerCase();
  if (ext === 'pdf' || mime === 'application/pdf') return 'pdf';
  if (ext === 'epub' || mime === 'application/epub+zip') return 'epub';
  if (ext === 'md' || mime === 'text/markdown') return 'md';
  if (ext === 'html' || ext === 'htm' || mime === 'text/html') return 'html';
  if (ext === 'fb2') return 'fb2';
  if (ext === 'cbz') return 'cbz';
  if (ext === 'txt' || mime === 'text/plain') return 'txt';
  return '';
}

async function handleBookFilesSelected(fileList) {
  const files = [...(fileList || [])];
  if (!files.length) return;
  let lastIdx = -1, imported = 0;
  for (const file of files) {
    const type = detectBookType(file.name, file.type);
    if (!type) { toast(`Skipped unsupported file: ${file.name}`); continue; }
    let title = cleanBookFilename(file.name), author = '';
    if (type === 'epub' || type === 'fb2') {
      try {
        const meta = type === 'epub' ? await parseEpub(await file.arrayBuffer()) : parseFb2(await file.text());
        if (meta.title) title = meta.title;
        if (meta.author) author = meta.author;
      } catch (e) { toast(e.message || `Could not read ${file.name}.`, { ms: 4000 }); continue; }
    }
    S.library = S.library || [];
    let bk, idx;
    if (pendingAttachIdx >= 0 && files.length === 1 && S.library[pendingAttachIdx]) {
      idx = pendingAttachIdx;
      bk = S.library[idx];
    } else {
      bk = { t: title, a: author, tot: 0, p: 0, st: 'Reading', r: 0, note: '', tags: [], spine: rNewSpine, upd: Date.now(), finDate: '', quotes: [], journal: [], words: [] };
      bookId(bk);
      S.library.unshift(bk);
      idx = 0;
    }
    try {
      await idbPutFile(bookId(bk), { blob: file, name: file.name, type, size: file.size });
      bk.hasFile = true; bk.fileName = file.name; bk.fileType = type; bk.fileSize = file.size;
      if (!bk.a && author) bk.a = author;
      bk.upd = Date.now();
      lastIdx = idx;
      imported++;
    } catch (e) {
      if (pendingAttachIdx < 0) S.library.shift();
      toast('Browser blocked file storage.', { ms: 4500 });
    }
  }
  const wasAttach = pendingAttachIdx >= 0;
  pendingAttachIdx = -1;
  if (imported) {
    save(); draw();
    toast(wasAttach ? 'File attached' : imported > 1 ? `Imported ${imported} books` : `Imported “${S.library[lastIdx]?.t || ''}”`);
    if (!wasAttach && imported === 1 && lastIdx >= 0) openReader(lastIdx);
  }
}

/* ── Reader Prefs & Dynamic Transforms ─────────────────────────── */
function readerPrefs() {
  const p = S.readerPrefs = S.readerPrefs || {};
  return {
    theme: p.theme || (S.light ? 'alabaster' : 'obsidian'),
    font: p.font || 'serif',
    size: Math.max(14, Math.min(32, +p.size || 19)),
    line: Math.max(1.4, Math.min(2.2, +p.line || 1.75)),
    para: Math.max(0.4, Math.min(2, +p.para || 1)),
    width: Math.max(520, Math.min(1020, +p.width || 680)),
    align: p.align === 'justify' ? 'justify' : 'left',
    indent: !!p.indent,
    dual: !!p.dual,
    eink: !!p.eink,
    blue: Math.max(0, Math.min(60, +p.blue || 0)),
    ruler: p.ruler || 'off',
    tap: p.tap !== false,
    restMin: +p.restMin || 0,
    scrollMode: p.scrollMode || 'off',
    scrollSpeed: Math.max(0.5, Math.min(5, +p.scrollSpeed || 1.5))
  };
}

function applyReaderPrefs(root) {
  const pr = readerPrefs();
  const fonts = {
    serif: 'var(--serif)',
    sans: 'var(--sans)',
    georgia: 'Georgia,serif',
    mono: 'ui-monospace,SFMono-Regular,Menlo,monospace',
    custom: '"BloomCustomFont",var(--serif)'
  };
  root.dataset.rtheme = pr.theme;
  root.dataset.ruler = pr.ruler;
  root.classList.toggle('r-dual', pr.dual);
  root.classList.toggle('r-eink', pr.eink);
  root.classList.toggle('r-indent', pr.indent);
  root.style.setProperty('--r-font', fonts[pr.font] || 'var(--serif)');
  root.style.setProperty('--r-size', pr.size + 'px');
  root.style.setProperty('--r-line', String(pr.line));
  root.style.setProperty('--r-para', pr.para + 'em');
  root.style.setProperty('--r-width', pr.width + 'px');
  root.style.setProperty('--r-align', pr.align);
  root.style.setProperty('--r-blue', (pr.blue / 100 * 0.48).toFixed(2));
}

function applyNameReplacements(html, rules) {
  if (!rules || !rules.length) return html;
  let out = html;
  for (const r of rules) {
    if (!r.from) continue;
    const re = new RegExp(`(?<!<[^>]*)${r.from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`, 'g');
    out = out.replace(re, r.to || '');
  }
  return out;
}

function stopAutoScroll() {
  if (readerState?.scrollT) { clearInterval(readerState.scrollT); readerState.scrollT = 0; }
}
function startAutoScroll() {
  stopAutoScroll();
  if (!readerState) return;
  const pr = readerPrefs();
  if (pr.scrollMode === 'off') return;
  const sc = document.getElementById('reader-scroll');
  if (!sc) return;
  const ms = pr.scrollMode === 'pixel' ? 30 : pr.scrollMode === 'line' ? Math.max(250, Math.round(1400 / pr.scrollSpeed)) : Math.max(1200, Math.round(5500 / pr.scrollSpeed));
  const step = () => {
    if (pr.scrollMode === 'pixel') sc.scrollTop += pr.scrollSpeed * 0.9;
    else if (pr.scrollMode === 'line') sc.scrollTop += pr.size * pr.line;
    else sc.scrollTop += Math.round(sc.clientHeight * 0.85);
    if (sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 2) stopAutoScroll();
  };
  readerState.scrollT = setInterval(step, ms);
}

function stopTTS() { try { window.speechSynthesis?.cancel(); } catch (e) {} }
async function toggleTTS() {
  if (!window.speechSynthesis) { toast('Speech synthesis unavailable in this browser.'); return; }
  if (speechSynthesis.speaking) { stopTTS(); toast('Read aloud stopped'); return; }
  let text = '';
  if (readerState?.type === 'pdf' && readerState.pdfDoc) {
    try {
      const page = await readerState.pdfDoc.getPage(readerState.pdfPage || 1);
      const tc = await page.getTextContent();
      text = tc.items.map(it => it.str).join(' ').replace(/\s+/g, ' ').trim();
    } catch (e) { toast('Could not extract text from this PDF page.'); return; }
  } else {
    text = document.getElementById('reader-paper')?.innerText?.trim() || '';
  }
  if (!text) { toast('No selectable text found on this page.'); return; }
  const u = new SpeechSynthesisUtterance(text.slice(0, 12000));
  u.rate = Math.max(0.7, Math.min(1.8, +(S.readerPrefs?.ttsRate || 1)));
  speechSynthesis.speak(u);
  toast('Reading aloud…');
}

function updateMiniStatus() {
  const el = document.getElementById('reader-mini-stat');
  if (!el || !readerState) return;
  const sc = document.getElementById('reader-scroll');
  const pct = sc ? Math.round((sc.scrollTop / Math.max(1, sc.scrollHeight - sc.clientHeight)) * 100) : 0;
  const clock = new Date().toLocaleTimeString('en', { hour: '2-digit', minute: '2-digit' });
  const chInfo = readerState.book?.chapters?.length ? `Ch ${readerState.ch + 1}/${readerState.book.chapters.length}` : '';
  el.textContent = [chInfo, `${pct}%`, clock].filter(Boolean).join(' · ');
}

function saveReaderBookmark() {
  if (!readerState) return;
  const bk = (S.library || [])[readerState.idx];
  if (!bk) return;
  if (readerState.type !== 'pdf') {
    const body = document.getElementById('reader-scroll');
    const maxScroll = body ? Math.max(1, body.scrollHeight - body.clientHeight) : 1;
    const scrollPct = body ? Math.round((body.scrollTop / maxScroll) * 100) : 0;
    bk.bookmark = { ch: readerState.ch, scrollPct };
    const totalCh = readerState.book?.chapters?.length || 1;
    bk.tot = bk.tot || totalCh;
    const estPct = Math.min(100, Math.round(((readerState.ch + scrollPct / 100) / totalCh) * 100));
    bk.p = Math.max(+bk.p || 0, Math.round((estPct / 100) * bk.tot));
    bk.upd = Date.now();
    keep();
  }
}

async function renderBookChapter(chIdx, scrollPct = 0) {
  if (!readerState || !readerState.book) return;
  const book = readerState.book;
  const bk = (S.library || [])[readerState.idx];
  const i = Math.max(0, Math.min(book.chapters.length - 1, chIdx));
  readerState.ch = i;
  const paper = document.getElementById('reader-paper');
  const scroll = document.getElementById('reader-scroll');
  const sel = document.getElementById('reader-ch-sel');
  const prog = document.getElementById('reader-prog');
  if (paper) paper.innerHTML = '<p class="empty-state">Loading…</p>';
  const c = await book.loadChapter(i);
  if (!paper || !c) return;
  const pr = readerPrefs();
  let html = c.html;
  if (pr.indent && !book.isComic) html = html.replace(/<p>\s+/g, '<p>');
  html = applyNameReplacements(html, bk?.replacements);
  paper.innerHTML = html;
  if (sel) {
    sel.value = String(i);
    const opt = sel.querySelector(`option[value="${i}"]`);
    if (opt && c.title) opt.textContent = c.title;
  }
  const pct = Math.round(((i + 1) / book.chapters.length) * 100);
  if (prog) prog.textContent = `${book.isComic ? 'Pg' : 'Ch'} ${i + 1}/${book.chapters.length} · ${pct}%`;
  const prevBtn = document.getElementById('reader-prev');
  const nextBtn = document.getElementById('reader-next');
  if (prevBtn) prevBtn.disabled = i === 0;
  if (nextBtn) nextBtn.disabled = i >= book.chapters.length - 1;
  if (scroll) {
    const maxS = Math.max(0, scroll.scrollHeight - scroll.clientHeight);
    scroll.scrollTop = scrollPct > 0 ? Math.round((scrollPct / 100) * maxS) : 0;
  }
  updateMiniStatus();
  saveReaderBookmark();
}

function closeReader() {
  saveReaderBookmark();
  stopAutoScroll();
  stopTTS();
  if (readerState?.saveT) clearTimeout(readerState.saveT);
  if (readerState?.restT) clearInterval(readerState.restT);
  if (readerState?.pdfObs) { try { readerState.pdfObs.disconnect(); } catch (e) {} }
  if (readerState?.pdfDoc) { try { readerState.pdfDoc.destroy(); } catch (e) {} }
  if (readerState?.url) { try { URL.revokeObjectURL(readerState.url); } catch (e) {} }
  if (readerState?.book?.urls) readerState.book.urls.forEach(u => { try { URL.revokeObjectURL(u); } catch (e) {} });
  readerState = null;
  const root = document.getElementById('reader-root');
  if (root) { root.hidden = true; root.innerHTML = ''; }
  setBgInert(false);
  draw();
}

/* ── Custom PDF.js Canvas + Text Layer Viewer (Zero iframe) ────── */
function ensurePdfJs() {
  if (!window.pdfjsLib) return false;
  if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdfjs/pdf.worker.min.js';
  }
  return true;
}

async function computePdfScale(page, wrapEl, mode, customZoom, isDual) {
  const baseVp = page.getViewport({ scale: 1 });
  const availW = Math.max(240, (wrapEl?.clientWidth || window.innerWidth) - (isDual ? 56 : 36));
  const availH = Math.max(240, (wrapEl?.clientHeight || window.innerHeight - 140) - 36);
  const targetW = isDual ? Math.max(200, (availW - 18) / 2) : availW;
  if (mode === 'fit-p') return Math.min(targetW / baseVp.width, availH / baseVp.height);
  if (mode === 'fit-w') return Math.min(2.6, targetW / baseVp.width);
  return Math.max(0.4, Math.min(3, customZoom || 1));
}

async function paintPdfPage(pageNum, hostEl, scale) {
  if (!readerState?.pdfDoc || !hostEl) return;
  const doc = readerState.pdfDoc;
  if (pageNum < 1 || pageNum > doc.numPages) return;
  if (hostEl.dataset.rendered === String(scale.toFixed(3))) return;
  hostEl.dataset.rendered = String(scale.toFixed(3));
  const page = await doc.getPage(pageNum);
  const vp = page.getViewport({ scale });
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  hostEl.style.width = Math.round(vp.width) + 'px';
  hostEl.style.height = Math.round(vp.height) + 'px';
  hostEl.innerHTML = '';

  const canvas = document.createElement('canvas');
  canvas.className = 'pdf-canvas';
  canvas.width = Math.round(vp.width * dpr);
  canvas.height = Math.round(vp.height * dpr);
  canvas.style.width = Math.round(vp.width) + 'px';
  canvas.style.height = Math.round(vp.height) + 'px';
  hostEl.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    await page.render({ canvasContext: ctx, viewport: vp }).promise;
  }

  // Custom selectable text layer overlaid on the canvas
  try {
    const tc = await page.getTextContent();
    const layer = document.createElement('div');
    layer.className = 'pdf-text-layer';
    const styles = tc.styles || {};
    for (const item of tc.items) {
      if (!item.str) continue;
      const tx = pdfjsLib.Util.transform(vp.transform, item.transform);
      const fontH = Math.hypot(tx[2], tx[3]);
      if (fontH < 1) continue;
      const span = document.createElement('span');
      span.textContent = item.str;
      const angle = Math.atan2(tx[1], tx[0]);
      span.style.left = tx[4] + 'px';
      span.style.top = (tx[5] - fontH) + 'px';
      span.style.fontSize = fontH + 'px';
      if (styles[item.fontName]?.fontFamily) span.style.fontFamily = styles[item.fontName].fontFamily;
      if (Math.abs(angle) > 0.01) span.style.transform = `rotate(${angle}rad)`;
      layer.appendChild(span);
    }
    hostEl.appendChild(layer);
  } catch (e) {}
}

function updatePdfChrome(pageNum) {
  if (!readerState?.pdfDoc) return;
  const total = readerState.pdfDoc.numPages;
  const pct = Math.round((pageNum / total) * 100);
  const prog = document.getElementById('reader-prog');
  if (prog) prog.textContent = `Page ${pageNum}/${total} · ${pct}%`;
  const inp = document.getElementById('reader-pdf-page');
  if (inp) inp.value = String(pageNum);
  const prevBtn = document.getElementById('pdf-prev');
  const nextBtn = document.getElementById('pdf-next');
  const step = readerState.pdfLayout === 'dual' ? 2 : 1;
  if (prevBtn) prevBtn.disabled = pageNum <= 1;
  if (nextBtn) nextBtn.disabled = pageNum + step > total;
  const zLbl = document.getElementById('pdf-zoom-lbl');
  if (zLbl) zLbl.textContent = readerState.pdfZoomMode === 'fit-w' ? 'Fit W' : readerState.pdfZoomMode === 'fit-p' ? 'Fit P' : Math.round(readerState.pdfZoom * 100) + '%';
  const bk = (S.library || [])[readerState.idx];
  if (bk) {
    bk.tot = total;
    bk.bookmark = { ...(bk.bookmark || {}), page: pageNum };
    if (pageNum > (+bk.p || 0)) logReading(pageNum - (+bk.p || 0), 0);
    bk.p = pageNum;
    bk.upd = Date.now();
    keep();
  }
}

async function renderPdfView(targetPage) {
  if (!readerState?.pdfDoc) return;
  const doc = readerState.pdfDoc;
  const stage = document.getElementById('pdf-stage');
  const wrap = document.getElementById('reader-pdf-wrap');
  if (!stage || !wrap) return;
  if (readerState.pdfObs) { try { readerState.pdfObs.disconnect(); } catch (e) {} readerState.pdfObs = null; }
  const mode = readerState.pdfLayout || 'single';
  const pNum = Math.max(1, Math.min(doc.numPages, targetPage || readerState.pdfPage || 1));
  readerState.pdfPage = pNum;
  stage.className = 'pdf-stage ' + mode;
  stage.innerHTML = '';

  const firstPage = await doc.getPage(pNum);
  const scale = await computePdfScale(firstPage, wrap, readerState.pdfZoomMode, readerState.pdfZoom, mode === 'dual');
  readerState.pdfZoom = scale;

  if (mode === 'scroll') {
    const baseVp = firstPage.getViewport({ scale });
    const estW = Math.round(baseVp.width), estH = Math.round(baseVp.height);
    const wraps = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const box = document.createElement('div');
      box.className = 'pdf-page-wrap';
      box.dataset.page = String(i);
      box.style.width = estW + 'px';
      box.style.height = estH + 'px';
      stage.appendChild(box);
      wraps.push(box);
    }
    const obs = new IntersectionObserver(entries => {
      for (const ent of entries) {
        const pg = +ent.target.dataset.page;
        if (ent.isIntersecting) {
          paintPdfPage(pg, ent.target, scale);
          if (readerState) {
            readerState.pdfPage = pg;
            updatePdfChrome(pg);
          }
        } else if (Math.abs(pg - (readerState?.pdfPage || 1)) > 4) {
          ent.target.innerHTML = '';
          delete ent.target.dataset.rendered;
        }
      }
    }, { root: wrap, rootMargin: '700px 0px' });
    readerState.pdfObs = obs;
    wraps.forEach(w => obs.observe(w));
    wraps[pNum - 1]?.scrollIntoView?.({ block: 'start' });
    await paintPdfPage(pNum, wraps[pNum - 1], scale);
    updatePdfChrome(pNum);
    return;
  }

  const pagesToShow = mode === 'dual' && pNum + 1 <= doc.numPages ? [pNum, pNum + 1] : [pNum];
  for (const pg of pagesToShow) {
    const box = document.createElement('div');
    box.className = 'pdf-page-wrap';
    box.dataset.page = String(pg);
    stage.appendChild(box);
    await paintPdfPage(pg, box, scale);
  }
  wrap.scrollTop = 0;
  updatePdfChrome(pNum);
}

async function openPdfReader(idx, bk, bid, rec, root, timerBtn) {
  if (!ensurePdfJs()) { toast('PDF.js engine failed to load from vendor/pdfjs/.', { ms: 5000 }); return; }
  let pdfDoc;
  try {
    const data = new Uint8Array(await rec.blob.arrayBuffer());
    pdfDoc = await pdfjsLib.getDocument({ data }).promise;
  } catch (e) {
    toast('Could not parse PDF: ' + (e.message || 'invalid file'), { ms: 5000 });
    return;
  }
  const startPage = Math.max(1, Math.min(pdfDoc.numPages, +(bk.bookmark?.page || bk.p || 1)));
  const pr = readerPrefs();
  readerState = {
    idx, bid, type: 'pdf', pdfDoc, pdfPage: startPage,
    pdfLayout: pr.pdfLayout || 'single',
    pdfZoomMode: pr.pdfZoomMode || 'fit-w',
    pdfZoom: 1, pdfObs: null, hlColor: HL_COLORS[0][0], title: bk.t, restT: 0
  };
  applyReaderPrefs(root);
  root.innerHTML = `<div class="reader-overlay" role="dialog" aria-modal="true" aria-label="Reading ${esc(bk.t)}">
    <div class="reader-blue-filter" aria-hidden="true"></div>
    <div class="reader-ruler" id="reader-ruler" aria-hidden="true"></div>
    <div class="reader-bar">
      <button type="button" id="reader-close">← Library</button>
      <div class="reader-title"><b>${esc(bk.t)}</b><small id="reader-prog"></small></div>
      <div class="reader-tools">
        ${timerBtn}
        <button type="button" id="reader-tts" title="Read current page aloud">🔊</button>
        <button type="button" id="reader-hl" title="Save selected text to Quote Vault">Highlight</button>
        <div class="pdf-zoom-grp">
          <button type="button" id="pdf-zout" aria-label="Zoom out">−</button>
          <button type="button" id="pdf-fitw" title="Fit Width">Fit W</button>
          <button type="button" id="pdf-fitp" title="Fit Page">Fit P</button>
          <button type="button" id="pdf-zin" aria-label="Zoom in">+</button>
          <small id="pdf-zoom-lbl" class="reader-mini-stat"></small>
        </div>
        <select id="pdf-layout" aria-label="PDF layout mode" style="min-height:32px">
          <option value="single" ${readerState.pdfLayout === 'single' ? 'selected' : ''}>Single</option>
          <option value="dual" ${readerState.pdfLayout === 'dual' ? 'selected' : ''}>Dual</option>
          <option value="scroll" ${readerState.pdfLayout === 'scroll' ? 'selected' : ''}>Scroll</option>
        </select>
        <select id="pdf-theme-sel" aria-label="PDF theme" style="min-height:32px">${READER_THEMES.map(([k, l]) => `<option value="${k}" ${pr.theme === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
      </div>
    </div>
    <div class="reader-pdf-wrap" id="reader-pdf-wrap"><div class="pdf-stage" id="pdf-stage"></div></div>
    <div class="reader-foot">
      <button type="button" id="pdf-prev">‹ Prev</button>
      <label class="row" style="margin:0;gap:6px;flex:0 0 auto"><small>Page</small><input type="number" id="reader-pdf-page" min="1" max="${pdfDoc.numPages}" value="${startPage}" style="width:74px;min-height:34px"><button type="button" id="reader-pdf-go" class="on" style="min-height:34px;padding:4px 12px">Go</button></label>
      <button type="button" id="pdf-next" class="on">Next ›</button>
    </div>
  </div>`;
  root.hidden = false;
  setBgInert(true);

  const stepPage = delta => {
    const step = readerState.pdfLayout === 'dual' ? 2 : 1;
    renderPdfView(readerState.pdfPage + delta * step);
  };
  document.getElementById('reader-close')?.addEventListener('click', closeReader);
  document.getElementById('pdf-prev')?.addEventListener('click', () => stepPage(-1));
  document.getElementById('pdf-next')?.addEventListener('click', () => stepPage(1));
  document.getElementById('reader-tts')?.addEventListener('click', toggleTTS);
  document.getElementById('reader-hl')?.addEventListener('click', () => {
    const sel = String(window.getSelection?.() || '').trim();
    if (!sel) { toast('Select text on the PDF page first.'); return; }
    (bk.quotes = bk.quotes || []).unshift({ text: sel.slice(0, 1200), page: String(readerState.pdfPage), note: '', color: readerState.hlColor, d: iso(new Date()) });
    bk.upd = Date.now(); save(); window.getSelection?.()?.removeAllRanges?.();
    toast('Saved PDF highlight to Quote Vault');
  });
  document.getElementById('reader-pdf-go')?.addEventListener('click', () => {
    const pg = Math.max(1, Math.min(pdfDoc.numPages, Math.round(+document.getElementById('reader-pdf-page')?.value || 1)));
    renderPdfView(pg);
    toast(`Page ${pg}`);
  });
  document.getElementById('pdf-zin')?.addEventListener('click', () => { readerState.pdfZoomMode = 'custom'; readerState.pdfZoom = Math.min(3, readerState.pdfZoom + 0.2); renderPdfView(readerState.pdfPage); });
  document.getElementById('pdf-zout')?.addEventListener('click', () => { readerState.pdfZoomMode = 'custom'; readerState.pdfZoom = Math.max(0.4, readerState.pdfZoom - 0.2); renderPdfView(readerState.pdfPage); });
  document.getElementById('pdf-fitw')?.addEventListener('click', () => { readerState.pdfZoomMode = 'fit-w'; S.readerPrefs = { ...(S.readerPrefs || {}), pdfZoomMode: 'fit-w' }; save(); renderPdfView(readerState.pdfPage); });
  document.getElementById('pdf-fitp')?.addEventListener('click', () => { readerState.pdfZoomMode = 'fit-p'; S.readerPrefs = { ...(S.readerPrefs || {}), pdfZoomMode: 'fit-p' }; save(); renderPdfView(readerState.pdfPage); });
  document.getElementById('pdf-layout')?.addEventListener('change', e => {
    readerState.pdfLayout = e.target.value;
    S.readerPrefs = { ...(S.readerPrefs || {}), pdfLayout: e.target.value };
    save(); renderPdfView(readerState.pdfPage);
  });
  document.getElementById('pdf-theme-sel')?.addEventListener('change', e => {
    S.readerPrefs = { ...(S.readerPrefs || {}), theme: e.target.value };
    applyReaderPrefs(root); save();
  });
  const wrapEl = document.getElementById('reader-pdf-wrap');
  wrapEl?.addEventListener('click', e => {
    if (!readerPrefs().tap || readerState.pdfLayout === 'scroll' || String(window.getSelection?.() || '').trim()) return;
    const x = e.clientX / window.innerWidth;
    if (x < 0.18) stepPage(-1);
    else if (x > 0.82) stepPage(1);
  });
  await renderPdfView(startPage);
  if (bk.st !== 'Reading') { bk.st = 'Reading'; bk.upd = Date.now(); save(); }
}

async function openReader(idx) {
  const bk = (S.library || [])[idx];
  if (!bk) return;
  const bid = bookId(bk);
  let rec = null;
  try { rec = await idbGetFile(bid); } catch (e) {}
  if (!rec || !rec.blob) { toast('File not found in browser storage. Attach it via ⋯.'); return; }
  const root = document.getElementById('reader-root');
  if (!root) return;
  if (readerState) closeReader();

  const type = rec.type || bk.fileType || detectBookType(rec.name || '', rec.blob.type) || 'txt';
  const isTiming = rTimer && (rTimer.id === bid || (!rTimer.id && rTimer.title === bk.t));
  const timerBtn = `<button type="button" class="read-timer-btn ${isTiming ? 'running' : ''}" data-a="rtimer" data-i="${idx}" ${isTiming ? 'data-rtimer-display' : ''}>${isTiming ? 'Stop · ' + rTimerText() : '▶ Read'}</button>`;
  const pr = readerPrefs();

  if (type === 'pdf') {
    await openPdfReader(idx, bk, bid, rec, root, timerBtn);
    return;
  }

  let book;
  try {
    if (type === 'epub') book = await parseEpub(await rec.blob.arrayBuffer());
    else if (type === 'cbz') book = await parseCbz(await rec.blob.arrayBuffer());
    else if (type === 'fb2') book = parseFb2(await rec.blob.text());
    else if (type === 'html') {
      const parsed = sanitizeChapterHTML(await rec.blob.text());
      book = { title: parsed.title, author: '', chapters: [{ title: parsed.title || 'Document', html: parsed.html }], async loadChapter(i) { return this.chapters[i] || null; } };
    } else book = txtToChapters(await rec.blob.text(), type === 'md');
  } catch (e) { toast(e.message || 'Could not open file.', { ms: 4500 }); return; }

  const startCh = Math.max(0, Math.min(book.chapters.length - 1, +(bk.bookmark?.ch || 0)));
  const startScroll = +(bk.bookmark?.scrollPct || 0);
  readerState = { idx, bid, type, url: null, book, ch: startCh, saveT: 0, scrollT: 0, restT: 0, hlColor: HL_COLORS[0][0], title: bk.t };
  applyReaderPrefs(root);

  root.innerHTML = `<div class="reader-overlay" role="dialog" aria-modal="true" aria-label="Reading ${esc(bk.t)}">
    <div class="reader-blue-filter" aria-hidden="true"></div>
    <div class="reader-ruler" id="reader-ruler" aria-hidden="true"></div>
    <div class="reader-bar">
      <button type="button" id="reader-close">← Library</button>
      <div class="reader-title"><b>${esc(bk.t)}</b><small id="reader-prog"></small></div>
      <div class="reader-tools">
        ${timerBtn}
        ${book.isComic ? '' : `<button type="button" id="reader-tts" title="Read aloud">🔊</button>`}
        ${book.isComic ? '' : `<button type="button" id="reader-hl" title="Save selected text to Quote Vault">Highlight</button>`}
        <details class="reader-aa">
          <summary aria-label="Reader settings">Aa</summary>
          <div class="reader-aa-menu">
            <div class="settings-row"><span>Highlight</span><div class="accent-swatches">${HL_COLORS.map(([hex, lbl], i) => `<button type="button" class="accent-swatch ${i === 0 ? 'on' : ''}" style="--sw:${hex};width:22px;height:22px" data-hlc="${hex}" aria-label="${lbl}" title="${lbl}"></button>`).join('')}</div></div>
            <div class="settings-row"><span>Theme</span><select data-rp-sel="theme">${READER_THEMES.map(([k, l]) => `<option value="${k}" ${pr.theme === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
            <div class="settings-row"><span>Font</span><select data-rp-sel="font"><option value="serif" ${pr.font === 'serif' ? 'selected' : ''}>Serif</option><option value="sans" ${pr.font === 'sans' ? 'selected' : ''}>Sans</option><option value="georgia" ${pr.font === 'georgia' ? 'selected' : ''}>Georgia</option><option value="mono" ${pr.font === 'mono' ? 'selected' : ''}>Mono</option><option value="custom" ${pr.font === 'custom' ? 'selected' : ''}>Custom font</option></select></div>
            <div class="settings-row"><span>Sideload font</span><button type="button" id="reader-font-btn">Load .ttf/.otf</button><input type="file" id="reader-font-file" accept=".ttf,.otf,.woff2" hidden></div>
            <div class="settings-row"><span>Size</span><div class="row" style="margin:0;gap:4px"><button type="button" data-rp="size:-1">A−</button><button type="button" data-rp="size:1">A+</button></div></div>
            <div class="settings-row"><span>Spacing</span><div class="row" style="margin:0;gap:4px"><button type="button" data-rp="line:1.5">Tight</button><button type="button" data-rp="line:1.8">Norm</button><button type="button" data-rp="line:2.1">Airy</button></div></div>
            <div class="settings-row"><span>Width</span><div class="row" style="margin:0;gap:4px"><button type="button" data-rp="width:580">Nar</button><button type="button" data-rp="width:700">Mid</button><button type="button" data-rp="width:940">Wide</button></div></div>
            <div class="settings-row"><span>Blue filter</span><input type="range" min="0" max="60" value="${pr.blue}" data-rp-rng="blue" style="width:110px"></div>
            <div class="settings-row"><span>Reading ruler</span><select data-rp-sel="ruler">${RULER_STYLES.map(([k, l]) => `<option value="${k}" ${pr.ruler === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
            <div class="settings-row"><span>Auto-scroll</span><select data-rp-sel="scrollMode"><option value="off" ${pr.scrollMode === 'off' ? 'selected' : ''}>Off</option><option value="pixel" ${pr.scrollMode === 'pixel' ? 'selected' : ''}>Smooth</option><option value="line" ${pr.scrollMode === 'line' ? 'selected' : ''}>Line</option><option value="page" ${pr.scrollMode === 'page' ? 'selected' : ''}>Page</option></select></div>
            <div class="settings-row"><span>Scroll speed</span><input type="range" min="0.5" max="5" step="0.5" value="${pr.scrollSpeed}" data-rp-rng="scrollSpeed" style="width:110px"></div>
            <label class="settings-row"><span>Justify text</span><input type="checkbox" data-rp-chk="align" ${pr.align === 'justify' ? 'checked' : ''}></label>
            <label class="settings-row"><span>Indent paragraphs</span><input type="checkbox" data-rp-chk="indent" ${pr.indent ? 'checked' : ''}></label>
            <label class="settings-row"><span>Dual-page landscape</span><input type="checkbox" data-rp-chk="dual" ${pr.dual ? 'checked' : ''}></label>
            <label class="settings-row"><span>E-Ink (no motion)</span><input type="checkbox" data-rp-chk="eink" ${pr.eink ? 'checked' : ''}></label>
            <label class="settings-row"><span>Tap edges to turn</span><input type="checkbox" data-rp-chk="tap" ${pr.tap ? 'checked' : ''}></label>
            <div class="settings-row"><span>Find in chapter</span><div class="row" style="margin:0;gap:4px"><input type="search" id="reader-find" placeholder="Search…" style="width:105px;min-height:30px"><button type="button" id="reader-find-btn">Go</button></div></div>
            <div class="settings-row"><span>Name replace</span><button type="button" id="reader-repl-btn">Edit (${(bk.replacements || []).length})</button></div>
            <div class="settings-row"><span>Eye-rest</span><select data-rp-sel="restMin"><option value="0" ${pr.restMin == 0 ? 'selected' : ''}>Off</option><option value="20" ${pr.restMin == 20 ? 'selected' : ''}>20 min</option><option value="30" ${pr.restMin == 30 ? 'selected' : ''}>30 min</option><option value="45" ${pr.restMin == 45 ? 'selected' : ''}>45 min</option></select></div>
          </div>
        </details>
      </div>
    </div>
    <div class="reader-body" id="reader-scroll"><article class="reader-paper" id="reader-paper"></article></div>
    <div class="reader-foot">
      <button type="button" id="reader-prev">‹ Prev</button>
      <select id="reader-ch-sel" aria-label="Jump to chapter">${book.chapters.map((c, i) => `<option value="${i}">${esc(c.title || `${book.isComic ? 'Page' : 'Section'} ${i + 1}`)}</option>`).join('')}</select>
      <small id="reader-mini-stat" class="reader-mini-stat"></small>
      <button type="button" id="reader-next" class="on">Next ›</button>
    </div>
  </div>`;
  root.hidden = false;
  setBgInert(true);

  document.getElementById('reader-close')?.addEventListener('click', closeReader);
  document.getElementById('reader-prev')?.addEventListener('click', () => renderBookChapter(readerState.ch - 1, 0));
  document.getElementById('reader-next')?.addEventListener('click', () => renderBookChapter(readerState.ch + 1, 0));
  document.getElementById('reader-ch-sel')?.addEventListener('change', e => renderBookChapter(+e.target.value, 0));
  document.getElementById('reader-tts')?.addEventListener('click', toggleTTS);
  document.getElementById('reader-hl')?.addEventListener('click', () => {
    const sel = String(window.getSelection?.() || '').trim();
    if (!sel) { toast('Select a passage first to save a highlight.'); return; }
    (bk.quotes = bk.quotes || []).unshift({ text: sel.slice(0, 1200), page: `Ch ${readerState.ch + 1}`, note: '', color: readerState.hlColor, d: iso(new Date()) });
    bk.upd = Date.now(); save(); window.getSelection?.()?.removeAllRanges?.();
    toast('Saved highlight to Quote Vault');
  });
  document.getElementById('reader-find-btn')?.addEventListener('click', () => {
    const q = document.getElementById('reader-find')?.value.trim();
    if (!q || !window.find) { if (!q) toast('Enter text to find.'); return; }
    if (!window.find(q, false, false, true)) toast('Not found in this chapter.');
  });
  document.getElementById('reader-repl-btn')?.addEventListener('click', () => {
    const curStr = (bk.replacements || []).map(r => `${r.from}=${r.to}`).join('\n');
    const next = prompt('Name replacements (one per line, old=new):', curStr);
    if (next == null) return;
    bk.replacements = next.split('\n').map(l => { const [f, ...t] = l.split('='); return { from: (f || '').trim(), to: t.join('=').trim() }; }).filter(r => r.from);
    save(); renderBookChapter(readerState.ch, 0);
    toast(`Saved ${bk.replacements.length} replacement rule(s)`);
  });
  document.getElementById('reader-font-btn')?.addEventListener('click', () => document.getElementById('reader-font-file')?.click());
  document.getElementById('reader-font-file')?.addEventListener('change', async e => {
    const f = e.target.files?.[0]; if (!f) return;
    try {
      const ff = new FontFace('BloomCustomFont', await f.arrayBuffer());
      await ff.load(); document.fonts.add(ff);
      S.readerPrefs = S.readerPrefs || {}; S.readerPrefs.font = 'custom';
      applyReaderPrefs(root); save(); toast(`Loaded font “${f.name}”`);
    } catch (err) { toast('Could not load font file.'); }
  });

  const sc = document.getElementById('reader-scroll');
  const ruler = document.getElementById('reader-ruler');
  sc?.addEventListener('scroll', () => {
    updateMiniStatus();
    if (readerState.saveT) clearTimeout(readerState.saveT);
    readerState.saveT = setTimeout(saveReaderBookmark, 300);
  });
  sc?.addEventListener('pointermove', e => {
    if (ruler && readerPrefs().ruler !== 'off') ruler.style.setProperty('--ruler-y', e.clientY + 'px');
  });
  sc?.addEventListener('click', e => {
    if (!readerPrefs().tap || String(window.getSelection?.() || '').trim()) return;
    const x = e.clientX / window.innerWidth;
    if (x < 0.22) renderBookChapter(readerState.ch - 1, 0);
    else if (x > 0.78) renderBookChapter(readerState.ch + 1, 0);
  });

  root.querySelectorAll('[data-hlc]').forEach(sw => sw.addEventListener('click', () => {
    readerState.hlColor = sw.dataset.hlc;
    root.querySelectorAll('[data-hlc]').forEach(x => x.classList.toggle('on', x === sw));
  }));
  root.querySelectorAll('[data-rp]').forEach(btn => btn.addEventListener('click', () => {
    const [k, v] = btn.dataset.rp.split(':');
    S.readerPrefs = S.readerPrefs || {};
    const cur = readerPrefs();
    if (k === 'size') S.readerPrefs.size = Math.max(14, Math.min(32, cur.size + +v));
    else S.readerPrefs[k] = +v;
    applyReaderPrefs(root); save();
  }));
  root.querySelectorAll('[data-rp-sel]').forEach(sel => sel.addEventListener('change', () => {
    const k = sel.dataset.rpSel;
    S.readerPrefs = S.readerPrefs || {};
    S.readerPrefs[k] = k === 'restMin' ? +sel.value : sel.value;
    applyReaderPrefs(root); save();
    if (k === 'scrollMode') startAutoScroll();
    if (k === 'restMin') {
      if (readerState.restT) clearInterval(readerState.restT);
      if (+sel.value > 0) readerState.restT = setInterval(() => toast('Eye-rest check: look 20 ft away for 20 seconds.', { ms: 6000 }), +sel.value * 60000);
    }
  }));
  root.querySelectorAll('[data-rp-rng]').forEach(rng => rng.addEventListener('input', () => {
    S.readerPrefs = S.readerPrefs || {};
    S.readerPrefs[rng.dataset.rpRng] = +rng.value;
    applyReaderPrefs(root); save();
    if (rng.dataset.rpRng === 'scrollSpeed') startAutoScroll();
  }));
  root.querySelectorAll('[data-rp-chk]').forEach(chk => chk.addEventListener('change', () => {
    const k = chk.dataset.rpChk;
    S.readerPrefs = S.readerPrefs || {};
    S.readerPrefs[k] = k === 'align' ? (chk.checked ? 'justify' : 'left') : chk.checked;
    applyReaderPrefs(root); save();
  }));

  await renderBookChapter(startCh, startScroll);
  if (pr.scrollMode !== 'off') startAutoScroll();
  if (pr.restMin > 0) readerState.restT = setInterval(() => toast('Eye-rest check: look 20 ft away for 20 seconds.', { ms: 6000 }), pr.restMin * 60000);
  if (bk.st !== 'Reading') { bk.st = 'Reading'; bk.upd = Date.now(); save(); }
}

// Back-compat alias for single-file callers
const handleBookFileSelected = f => handleBookFilesSelected([f]);
window.BloomReader = { openReader, closeReader, handleBookFilesSelected, handleBookFileSelected, idbDelFile };
