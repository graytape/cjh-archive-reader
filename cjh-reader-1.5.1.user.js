// ==UserScript==
// @name         CJH Archive Reader
// @namespace    https://digipres.cjh.org/
// @author       graytape.org
// @version      1.5.1
// @description  A full-window reader for CJH archival documents.
// @match        https://digipres.cjh.org/delivery/DeliveryManagerServlet*
// @match        https://digipres.cjh.org/view/*
// @match        https://digipres.cjh.org/flex-paper-html5/*
// @run-at       document-start
// @grant        none
// ==/UserScript==
(() => {
  'use strict';
  const controllerId = 'cjh-reader-controls';
  const viewerPath = /^\/(delivery\/DeliveryManagerServlet|view\/|flex-paper-html5\/)/;
  let owner = document;
  try {
    while (owner.defaultView.frameElement) {
      const parent = owner.defaultView.frameElement.ownerDocument;
      if (parent.location.origin !== location.origin || !viewerPath.test(parent.location.pathname)) break;
      owner = parent;
    }
  } catch { /* An external catalogue can embed the CJH viewer. */ }

  function routeZoom(event) {
    if (!event.ctrlKey || event.altKey || event.metaKey) return;
    const controls = owner.getElementById(controllerId);
    if (!controls || controls.hasAttribute('original')) return;
    const keyboard = event.type === 'keydown';
    if (keyboard ? controls.hasAttribute('pointer-inside') : event.composedPath().includes(controls)) return;
    let direction;
    if (keyboard) {
      if (event.key === '+' || event.key === '=' || event.code === 'NumpadAdd') direction = 1;
      else if (event.key === '-' || event.code === 'NumpadSubtract') direction = -1;
      else return;
    } else {
      if (!event.deltaY) return;
      direction = -Math.sign(event.deltaY);
    }
    // Cancel in the originating browsing context before FlowPaper sees the gesture.
    event.preventDefault();
    event.stopImmediatePropagation();
    controls.dispatchEvent(new owner.defaultView.CustomEvent('cjh-document-zoom', {
      detail: direction * (keyboard ? 2 : 1)
    }));
  }
  window.addEventListener('wheel', routeZoom, {capture:true, passive:false});
  window.addEventListener('keydown', routeZoom, true);
  if (owner !== document) return;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, {once:true});
  else start();

  function start() {
    if (document.getElementById('cjh-reader-controls')) return;
    const key = 'cjh-reader-v1-theme';
    let theme = 'system';
    try { theme = localStorage.getItem(key) || theme; } catch {}
    const darkSystem = matchMedia('(prefers-color-scheme: dark)');
    let compact = true;
    let toolsOpen = false;
    let outer, file, archive, pdf;
    const host = document.createElement('div');
    host.id = controllerId;
    host.addEventListener('pointerenter', () => host.setAttribute('pointer-inside', ''));
    host.addEventListener('pointerleave', () => host.removeAttribute('pointer-inside'));
    (document.body || document.documentElement).append(host);
    const ui = host.attachShadow({mode:'open'});
    const labels = {
      en: {reader:'Archive reader', files:'Table of contents', nextFile:'Next document', prev:'Previous page', next:'Next page', page:'Current page', info:'Descriptive information', settings:'Settings', download:'Download document', width:'Fit to width', fit:'Fit page', tools:'Document tools', theme:'Theme', system:'System', light:'Light', dark:'Dark', close:'Close', reopen:'Open reader', waiting:'Waiting for document…', record:'Collection record', file:'Selected file'},
      it: {reader:'Lettore archivistico', files:'Indice dei file', nextFile:'Documento successivo', prev:'Pagina precedente', next:'Pagina successiva', page:'Pagina corrente', info:'Informazioni descrittive', settings:'Impostazioni', download:'Scarica documento', width:'Adatta alla larghezza', fit:'Adatta pagina intera', tools:'Strumenti del documento', theme:'Tema', system:'Sistema', light:'Chiaro', dark:'Scuro', close:'Chiudi', reopen:'Apri lettore', waiting:'In attesa del documento…', record:'Scheda del fascicolo', file:'File selezionato'},
      pl: {
        reader: "Czytnik archiwalny",
        files: "Spis treści",
        nextFile: "Następny dokument",
        prev: "Poprzednia strona",
        next: "Następna strona",
        page: "Bieżąca strona",
        info: "Informacje opisowe",
        settings: "Ustawienia",
        download: "Pobierz dokument",
        width: "Dopasuj do szerokości",
        fit: "Dopasuj stronę",
        tools: "Narzędzia dokumentu",
        theme: "Motyw",
        system: "Systemowy",
        light: "Jasny",
        dark: "Ciemny",
        close: "Zamknij",
        reopen: "Otwórz czytnik",
        waiting: "Oczekiwanie na dokument…",
        record: "Opis jednostki archiwalnej",
        file: "Wybrany plik"
      },
      ru: {
        reader: "Архивная читалка",
        files: "Оглавление",
        nextFile: "Следующий документ",
        prev: "Предыдущая страница",
        next: "Следующая страница",
        page: "Текущая страница",
        info: "Описание документа",
        settings: "Настройки",
        download: "Скачать документ",
        width: "По ширине",
        fit: "Страница целиком",
        tools: "Инструменты документа",
        theme: "Тема",
        system: "Системная",
        light: "Светлая",
        dark: "Тёмная",
        close: "Закрыть",
        reopen: "Открыть читалку",
        waiting: "Загрузка документа…",
        record: "Описание архивной единицы",
        file: "Выбранный файл"
      },
      he: {
        reader: "קורא מסמכי ארכיון",
        files: "תוכן העניינים",
        nextFile: "המסמך הבא",
        prev: "העמוד הקודם",
        next: "העמוד הבא",
        page: "העמוד הנוכחי",
        info: "מידע תיאורי",
        settings: "הגדרות",
        download: "הורדת המסמך",
        width: "התאמה לרוחב",
        fit: "עמוד שלם",
        tools: "כלי מסמך",
        theme: "ערכת נושא",
        system: "לפי המערכת",
        light: "בהירה",
        dark: "כהה",
        close: "סגירה",
        reopen: "פתיחת הקורא",
        waiting: "בהמתנה למסמך…",
        record: "תיאור התיק",
        file: "הקובץ שנבחר"
      },
      yi: {
        reader: "לייענער פֿאַר אַרכיוו־דאָקומענטן",
        files: "אינהאַלט",
        nextFile: "דער ווײַטערדיקער דאָקומענט",
        prev: "דער פֿריִערדיקער בלאַט",
        next: "דער ווײַטערדיקער בלאַט",
        page: "דער איצטיקער בלאַט",
        info: "באַשרײַבונג פֿונעם דאָקומענט",
        settings: "אײַנשטעלונגען",
        download: "אַראָפּלאָדן דעם דאָקומענט",
        width: "צופּאַסן צו דער ברייט",
        fit: "ווײַזן דעם גאַנצן בלאַט",
        tools: "געצײַגן פֿאַרן דאָקומענט",
        theme: "אויסזען",
        system: "לויט דער סיסטעם",
        light: "ליכטיק",
        dark: "טונקל",
        close: "פֿאַרמאַכן",
        reopen: "עפֿענען דעם לייענער",
        waiting: "מע וואַרט אויפֿן דאָקומענט…",
        record: "באַשרײַבונג פֿונעם טעקע־באַנד",
        file: "די אויסגעקליבענע טעקע"
      },
      fr: {
        reader: "Lecteur d’archives",
        files: "Table des matières",
        nextFile: "Document suivant",
        prev: "Page précédente",
        next: "Page suivante",
        page: "Page actuelle",
        info: "Informations descriptives",
        settings: "Paramètres",
        download: "Télécharger le document",
        width: "Ajuster à la largeur",
        fit: "Page entière",
        tools: "Outils du document",
        theme: "Thème",
        system: "Système",
        light: "Clair",
        dark: "Sombre",
        close: "Fermer",
        reopen: "Ouvrir le lecteur",
        waiting: "En attente du document…",
        record: "Description du dossier",
        file: "Fichier sélectionné"
      }
    };
    const language = (navigator.languages || [navigator.language])
      .map(locale => {
        const base = locale.toLowerCase().split('-')[0];
        return ({iw:'he', ji:'yi'})[base] || base;
      }).find(locale => labels[locale]) || 'en';
    const t = labels[language];
    const paths = {
      nextFile:'M5 3h8l4 4v3M5 3v18h8 M11 15h10m-4-4 4 4-4 4', prev:'m14 6-6 6 6 6', next:'m10 6 6 6-6 6', close:'m6 6 12 12 M18 6 6 18',
      info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 11v6 M12 7v.5',
      settings:'m10 2-.7 2.5-2 .9L5 4.5 2.7 8.4l1.8 1.9v3.4l-1.8 1.9L5 19.5l2.3-.9 2 .9L10 22h4l.7-2.5 2-.9 2.3.9 2.3-3.9-1.8-1.9v-3.4l1.8-1.9L19 4.5l-2.3.9-2-.9L14 2z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
      download:'M12 3v12m-5-5 5 5 5-5 M4 16v5h16v-5', width:'M3 4v16m18-16v16 M5 12h14m-11-3-3 3 3 3m8-6 3 3-3 3',
      fit:'M6 3h12v18H6z', tools:'M3 7h18M3 17h18 M8 4v6m8 4v6', theme:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 0v20'
    };
    const icon = id => `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${paths[id]}"/></svg>`;
    const button = (id, showText = false) => `<button id="${id}" title="${t[id]}" aria-label="${t[id]}">${icon(id)}${showText ? t[id] : ''}</button>`;
    ui.innerHTML = `
      <style>
        :host{all:initial;position:fixed;inset:0 0 auto;z-index:2147483647;display:block;color-scheme:light;--bar:#f7f7f4;--ink:#252d30;--line:#cbd1ce;--hover:#e1e8e4;--accent:#176358}
        :host([dark]){color-scheme:dark;--bar:#202729;--ink:#eff2ef;--line:#475253;--hover:#344340;--accent:#a0d7c5}
        :host([dir=rtl]) nav,:host([dir=rtl]) .panel{direction:rtl}
        :host([dir=rtl]) :is(#prev,#next,#nextFile) svg{transform:scaleX(-1)}
        output{direction:ltr;unicode-bidi:isolate}
        nav{height:40px;box-sizing:border-box;display:flex;align-items:center;gap:4px;padding:0 8px;background:var(--bar);color:var(--ink);border-bottom:1px solid var(--line);font:13px/1.2 system-ui,sans-serif;overflow-x:auto;scrollbar-width:thin;white-space:nowrap}
        strong{flex:1;overflow:hidden;text-overflow:ellipsis;font-weight:600;min-width:0;margin-right:6px}
        button,select{font:inherit;color:inherit;background:var(--bar);border:1px solid var(--line);border-radius:5px;height:29px;padding:0 8px;cursor:pointer;flex:none}
        button:hover,select:hover,button[aria-pressed=true]{background:var(--hover)}
        :focus-visible{outline:2px solid var(--accent);outline-offset:-2px}
        output{font-variant-numeric:tabular-nums;white-space:nowrap}
        :host([original]){inset:auto 8px 8px auto}
        :host([original]) nav{height:auto;padding:3px;border:1px solid var(--line);border-radius:8px}
        :host([original]) nav>:not(#archive){display:none}
        [hidden]{display:none!important}
        @media(max-width:760px){strong{display:none} nav{padding:0 4px}button,select{padding:0 5px}}
        svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;flex:none}
        #brand{width:28px;height:28px;margin-right:3px;stroke:none}
        button:disabled{opacity:.5;cursor:default}
        button,label{display:inline-flex;align-items:center;gap:7px}
        .panel{position:absolute;top:42px;right:6px;box-sizing:border-box;max-height:calc(100vh - 52px);overflow:auto;background:var(--bar);color:var(--ink);font:13px/1.45 system-ui,sans-serif;border:1px solid var(--line);border-radius:7px;box-shadow:0 4px 18px #0003;padding:6px}
        #menu{display:grid;grid-template-columns:minmax(0,1fr);width:max-content;max-width:calc(100vw - 12px)}
        #menu button,#menu label{height:32px;box-sizing:border-box;border:0;padding:0 9px}
        #menu select{margin-inline-start:auto}
        #metadata{width:min(390px,calc(100vw - 12px));padding:12px 16px;overflow-wrap:anywhere}
        h3{margin:0 0 6px} h4{margin:12px 0 4px} dl{margin:0} dt{font-weight:600} dd{margin:0 0 6px}
        #files{min-width:0;max-width:min(38vw,35em);flex:0 1 auto}
      </style>
      <nav aria-label="${t.reader}"><svg id="brand" viewBox="0 0 225 225" role="img" aria-label="CJH">
        <circle cx="112.5" cy="112.5" r="112.5" fill="#146681"/>
        <path fill="#fff" d="M80 77C73 74 66 73 58 73C35 73 20 88 20 111C20 134 35 148 58 148C67 148 75 146 81 143L80 131C74 134 67 136 60 136C44 136 34 127 34 111C34 95 44 85 60 85C67 85 73 87 80 90ZM102 74H115V139C115 159 105 172 82 173V161C96 160 102 153 102 139ZM134 74H147V104H185V74H199V146H185V116H147V146H134Z"/>
      </svg><strong></strong><select id="files" aria-label="${t.files}" title="${t.files}"></select>${button('nextFile')}
      ${button('prev')}<output aria-label="${t.page}"></output>${button('next')}${button('width')}${button('fit')}${button('info')}${button('settings')}
      <button id="archive"></button></nav>
      <section class="panel" id="menu" hidden>${['download','tools'].map(id=>button(id,true)).join('')}
      <label>${icon('theme')}${t.theme}<select id="theme">${['system','light','dark'].map(id=>`<option value="${id}">${t[id]}</option>`).join('')}</select></label></section>
      <section class="panel" id="metadata" aria-label="${t.info}" hidden><h3>${t.info}</h3><div></div></section>`;
    host.lang = language;
    host.dir = ['he','yi'].includes(language) ? 'rtl' : 'ltr';
    const get = selector => ui.querySelector(selector);
    get('strong').textContent = document.querySelector('h1')?.textContent.trim() || document.title;
    get('strong').title = get('strong').textContent;
    get('#theme').value = ['dark','light','system'].includes(theme) ? theme : 'system';
    const shellCSS = `
      html.cjh-focus,html.cjh-focus body{box-sizing:border-box!important;width:100%!important;max-width:100vw!important;min-width:0!important;overflow-x:clip!important}
      .cjh-focus iframe#viewer,.cjh-focus #fileViewerFrame,.cjh-focus #filePane{min-width:0!important;max-width:100vw!important;contain:inline-size!important}`;
    const topCSS = `
      html.cjh-focus,html.cjh-focus body{overflow:hidden!important}
      .cjh-focus #main-menu,.cjh-focus iframe#viewer{position:fixed!important;inset:40px 0 0!important;width:100%!important;height:calc(100% - 40px)!important;max-width:100vw!important;max-height:none!important;margin:0!important;padding:0!important;border:0!important;z-index:2147483600!important;box-sizing:border-box!important}
      .cjh-focus iframe#viewer{position:absolute!important;inset:0!important;height:100%!important}`;
    const archiveCSS = `
      .cjh-focus .contentWrap,.cjh-focus .full-container,.cjh-focus .panes,.cjh-focus #filePane,.cjh-focus #fileViewerFrame{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;max-width:100vw!important;max-height:none!important;margin:0!important;padding:0!important;border:0!important;box-sizing:border-box!important}
      .cjh-focus #filePane,.cjh-focus #fileViewerFrame{z-index:20000!important}
      .cjh-focus #filePane>:not(#fileViewerFrame){visibility:hidden!important}
      .cjh-focus #fileViewerFrame{visibility:visible!important}`;
    const pdfCSS = `
      html.cjh-focus,html.cjh-focus body{box-sizing:border-box!important;width:100%!important;min-width:0!important;max-width:100%!important;margin:0!important;overflow-x:clip!important}
      .cjh-focus .flowpaper_viewer_wrap,.cjh-focus #documentViewer,.cjh-focus #pagesContainer_documentViewer{box-sizing:border-box!important;min-width:0!important;max-width:100%!important}
      .cjh-focus .flowpaper_viewer_wrap,.cjh-focus #documentViewer{width:100%!important;contain:inline-size!important;overflow:hidden!important}
      .cjh-focus #pagesContainer_documentViewer{width:100%!important;overflow:auto!important;overscroll-behavior:contain;touch-action:pan-x pan-y}
      .cjh-focus.cjh-fit-width #pagesContainer_documentViewer{width:100%!important;overflow-x:hidden!important}
      .cjh-focus.cjh-fit-width #pagesContainer_documentViewer > .flowpaper_page{margin-inline:auto!important;zoom:var(--cjh-page-scale,1)}
      .cjh-focus.cjh-fit-width .flowpaper_page > [id^="dummyPage"],.cjh-focus.cjh-fit-width .flowpaper_page > .flowpaper_textLayer{margin-inline:0!important}
      .cjh-focus{--desk:#dce1de}
      .cjh-focus.cjh-dark{--desk:#14191b;color-scheme:normal}
      .cjh-focus #documentViewer,.cjh-focus #pagesContainer_documentViewer,.cjh-focus .flowpaper_viewer_wrap{background:var(--desk)!important}
      .cjh-focus:not(.cjh-tools) #toolbar_documentViewer{display:none!important}
      .cjh-focus:not(.cjh-tools) #documentViewer{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;margin:0!important}
      .cjh-focus #toolbar_documentViewer{overflow-x:auto!important;overflow-y:hidden!important;background:#f2f4f2!important}
      .cjh-focus.cjh-dark #toolbar_documentViewer{background:#abb8b4!important}`;
    const directCSS = `
      .cjh-focus #fileViewerFrame,.cjh-focus .flowpaper_viewer_wrap{top:40px!important;height:calc(100% - 40px)!important;position:absolute!important}`;
    function style(doc, css) {
      if (!doc?.documentElement || doc.getElementById('cjh-reader-style')) return;
      const tag = doc.createElement('style');
      tag.id = 'cjh-reader-style';
      tag.textContent = css;
      (doc.head || doc.documentElement).append(tag);
    }
    function content(frame) {
      try { return frame?.contentDocument; } catch { return null; }
    }
    function apply() {
      const ready = !!(file || pdf);
      const active = compact && ready;
      const dark = get('#theme').value === 'dark' || (get('#theme').value === 'system' && darkSystem.matches);
      host.toggleAttribute('original', !active);
      host.toggleAttribute('dark', dark);
      const caption = !ready ? t.waiting : active ? t.close : t.reopen;
      if (get('#archive').textContent !== caption) get('#archive').innerHTML = (active ? icon('close') : '') + caption;
      get('#archive').disabled = !ready;
      get('#tools').setAttribute('aria-pressed', String(toolsOpen));
      for (const doc of [document, archive, pdf]) {
        if (!doc?.documentElement) continue;
        doc.documentElement.classList.toggle('cjh-focus', active);
        doc.documentElement.classList.toggle('cjh-dark', active && dark);
        doc.documentElement.classList.toggle('cjh-tools', active && toolsOpen);
      }
      if (!active) { setPanel(null); setWheelSurface(false); }
      refresh();
    }
    const actions = {prev:'.flowpaper_bttnPrevPage',next:'.flowpaper_bttnPrevNext',width:'.flowpaper_bttnFitWidth',fit:'.flowpaper_bttnFitHeight'};
    function refresh() {
      for (const [id, selector] of Object.entries(actions))
        get('#' + id).hidden = !pdf?.querySelector(selector);
      if (compact && pdf?.documentElement.classList.contains('cjh-fit-width')) alignPages(pdf);
      refreshFiles();
      get('#download').disabled = !archive?.querySelector('#downloadLinkSingle[href]:not([href="#"])');
      get('#info').disabled = !archive?.getElementById('metaDataPane');
      if (!get('#metadata').hidden) refreshMetadata();
      const bar = pdf?.querySelector('#toolbar_documentViewer');
      get('#tools').hidden = !bar;
      const current = bar?.querySelector('.flowpaper_txtPageNumber')?.value;
      const total = bar?.textContent.match(/\/\s*(\d+)/)?.[1];
      get('output').textContent = current ? current + (total ? ' / ' + total : '') : '';
    }
    function attach() {
      const nextOuter = document.querySelector('iframe#viewer, iframe[name="viewer"]');
      if (nextOuter !== outer) {
        outer?.removeEventListener('load', attach);
        outer = nextOuter;
        outer?.addEventListener('load', attach);
      }
      archive = outer ? content(outer) : document;
      const nextFile = archive?.querySelector('iframe#fileViewerFrame, iframe[name="fileViewerFrame"]');
      if (file !== nextFile) {
        file?.removeEventListener('load', attach);
        file = nextFile;
        file?.addEventListener('load', attach);
      }
      pdf = file ? content(file) : archive?.querySelector('#documentViewer') ? archive : null;
      bindDocument(document);
      bindDocument(archive);
      bindPageFrames(pdf);
      if (outer) style(document, shellCSS + topCSS);
      if (file) style(archive, shellCSS + archiveCSS + (archive === document ? directCSS : ''));
      if (pdf) style(pdf, pdfCSS + (pdf === document ? directCSS : ''));
      apply();
    }
    let fileSignature = '';
    const fileList = get('#files');
    const expandedBranches = new WeakSet();
    function refreshFiles() {
      // jsTree inserts the children of collapsed branches only after expansion.
      if (compact) {
        for (const branch of archive?.querySelectorAll('[id^="colTree-"] li.jstree-closed') || []) {
          if (expandedBranches.has(branch)) continue;
          const toggle = branch.querySelector(':scope > .jstree-ocl');
          if (toggle) { expandedBranches.add(branch); toggle.click(); }
        }
      }
      const entries = Array.from(archive?.querySelectorAll('.jstree-anchor[id^="FL"][id$="_anchor"]') || []);
      const signature = JSON.stringify(entries.map(node => [node.id, node.textContent.trim()]));
      if (signature !== fileSignature) {
        fileSignature = signature;
        fileList.replaceChildren(...entries.map((node, index) => new Option(`${index + 1}. ${node.textContent.trim()}`, node.id)));
      }
      fileList.hidden = entries.length < 2;
      const selected = entries.find(node => node.classList.contains('jstree-clicked') || node.getAttribute('aria-selected') === 'true');
      if (selected) fileList.value = selected.id;
      get('#nextFile').hidden = fileList.hidden;
      get('#nextFile').disabled = fileList.selectedIndex >= entries.length - 1;
    }
    get('#nextFile').onclick = () => {
      const next = fileList.options[fileList.selectedIndex + 1];
      if (next) archive?.getElementById(next.value)?.click();
      refreshFiles();
    };
    fileList.onchange = () => archive?.getElementById(fileList.value)?.click();

    let metadataSignature = '';
    function refreshMetadata() {
      const pane = archive?.getElementById('metaDataPane');
      const selected = fileList.value.replace(/_anchor$/, '');
      const groups = [
        [t.record, pane?.querySelector('.ieMetadata')],
        [t.file, Array.from(pane?.querySelectorAll('[id^="fileMetadata-"]') || [])
          .find(node => selected ? node.id.endsWith('-' + selected) : node.style.display !== 'none')]
      ];
      const fields = groups.map(([title, group]) => [title, Array.from(group?.querySelectorAll('li') || [], row =>
        [row.firstElementChild?.textContent.trim().replace(/\s*:\s*$/, ''), row.children[1]?.textContent.trim() || row.textContent.trim()])]);
      const signature = JSON.stringify(fields);
      if (signature === metadataSignature) return;
      metadataSignature = signature;
      const body = get('#metadata div');
      body.replaceChildren();
      for (const [title, rows] of fields) {
        if (!rows.length) continue;
        const heading = document.createElement('h4');
        heading.textContent = title;
        const list = document.createElement('dl');
        for (const [label, value] of rows) {
          const term = document.createElement('dt');
          term.textContent = label || '';
          const description = document.createElement('dd');
          description.textContent = value;
          list.append(term, description);
        }
        body.append(heading, list);
      }
    }
    function setPanel(id) {
      for (const [trigger, panel] of [['settings','menu'], ['info','metadata']]) {
        get('#' + panel).hidden = id !== panel;
        get('#' + trigger).setAttribute('aria-expanded', String(id === panel));
        get('#' + trigger).setAttribute('aria-controls', panel);
      }
      if (id === 'metadata') refreshMetadata();
    }
    get('#settings').onclick = () => setPanel(get('#menu').hidden ? 'menu' : null);
    get('#info').onclick = () => setPanel(get('#metadata').hidden ? 'metadata' : null);
    get('#download').onclick = () => { archive?.querySelector('#downloadLinkSingle[href]')?.click(); setPanel(null); };
    function escapePanel(event) {
      if (event.key !== 'Escape') return;
      const trigger = !get('#menu').hidden ? 'settings' : !get('#metadata').hidden ? 'info' : null;
      if (trigger) { setPanel(null); get('#' + trigger).focus(); }
    }
    document.addEventListener('keydown', escapePanel);
    document.addEventListener('pointerdown', event => {
      if (!event.composedPath().includes(host)) setPanel(null);
    });
    // FlowPaper can retain a horizontal pan after fitting. Keep each scan and
    // its text layer together, including wider landscape pages in mixed files.
    function alignPages(doc) {
      const viewport = doc.getElementById('pagesContainer_documentViewer');
      if (!viewport || !viewport.clientWidth) return;
      const available = viewport.clientWidth - 2;
      for (const page of viewport.querySelectorAll(':scope > .flowpaper_page')) {
        const width = parseFloat(page.style.width);
        if (!(width > 0)) continue;
        const scale = String(Math.min(1, available / width));
        if (page.style.getPropertyValue('--cjh-page-scale') !== scale)
          page.style.setProperty('--cjh-page-scale', scale);
      }
      if (viewport.scrollLeft) viewport.scrollLeft = 0;
    }
    // Wheel events do not bubble from a frame to its parent, including
    // FlowPaper's embedded frames. Bind each accessible document separately.
    const watchedFrames = new WeakSet();
    function bindPageFrames(doc) {
      if (!doc) return;
      bindDocument(doc);
      for (const frame of doc.querySelectorAll('iframe, frame')) {
        if (!watchedFrames.has(frame)) {
          watchedFrames.add(frame);
          frame.addEventListener('load', () => bindPageFrames(content(frame)));
        }
        bindPageFrames(content(frame));
      }
    }
    let lastWheelStep = -Infinity;
    host.addEventListener('cjh-document-zoom', event => {
      const direction = Math.sign(event.detail);
      const input = pdf?.querySelector('.flowpaper_txtZoomFactor');
      const scale = parseFloat(input?.value);
      if (!Number.isFinite(scale) || !direction) return;
      if (Math.abs(event.detail) === 1) {
        const now = performance.now();
        if (now - lastWheelStep < 90) return;
        lastWheelStep = now;
      }
      pdf.documentElement.classList.remove('cjh-fit-width');
      const step = Math.max(10, Math.round(scale * 0.15 / 10) * 10);
      const next = Math.max(10, Math.min(500, scale + direction * step));
      const view = input.ownerDocument.defaultView;
      // Ask the PDF renderer to rasterize the page at its new scale.
      // Older deployments only expose the scale field to userscripts.
      try {
        const player = view.$FlowPaper?.('documentViewer');
        if (typeof player?.setZoom === 'function') {
          player.setZoom(next / 100);
          return;
        }
      } catch { /* The native control remains available in isolated worlds. */ }
      input.value = next + '%';
      for (const type of ['keydown', 'keypress', 'keyup']) {
        input.dispatchEvent(new view.KeyboardEvent(type, {key:'Enter', code:'Enter', keyCode:13, which:13, bubbles:true}));
      }
    });
    // While Control is held, receive the wheel in the outer document even
    // when the pointer is above a frame that is being replaced or repainted.
    const wheelSurface = document.createElement('div');
    wheelSurface.setAttribute('aria-hidden', 'true');
    wheelSurface.style.cssText = 'display:none;position:fixed;inset:40px 0 0;z-index:2147483646;touch-action:none;background:transparent';
    host.after(wheelSurface);
    function setWheelSurface(active) {
      wheelSurface.style.display = active && compact && !host.hasAttribute('original') ? 'block' : 'none';
    }
    wheelSurface.addEventListener('wheel', routeZoom, {passive:false});
    window.addEventListener('blur', () => setWheelSurface(false));
    document.addEventListener('visibilitychange', () => setWheelSurface(false));
    const bound = new WeakSet();
    function bindDocument(doc) {
      if (!doc || bound.has(doc)) return;
      bound.add(doc);
      doc.addEventListener('keydown', event => {
        if (event.key === 'Control') setWheelSurface(true);
      }, true);
      doc.addEventListener('keyup', event => {
        if (!event.ctrlKey) setWheelSurface(false);
      }, true);
      doc.addEventListener('pointermove', event => setWheelSurface(event.ctrlKey), {capture:true, passive:true});
      if (doc !== document) {
        doc.addEventListener('pointerdown', () => setPanel(null), true);
        doc.addEventListener('keydown', escapePanel);
      }
      doc.addEventListener('scroll', event => {
        if (compact && event.target.id === 'pagesContainer_documentViewer' && event.target.scrollLeft &&
            doc.documentElement.classList.contains('cjh-fit-width')) event.target.scrollLeft = 0;
      }, true);
      doc.addEventListener('pointerdown', event => {
        if (event.target.closest?.('#toolbar_documentViewer')) doc.documentElement.classList.remove('cjh-fit-width');
      }, true);
      // Cover about:blank descendants where userscript managers do not inject.
      doc.addEventListener('wheel', routeZoom, {capture:true, passive:false});
      doc.addEventListener('keydown', routeZoom, true);
    }
    for (const [id, selector] of Object.entries(actions)) {
      get('#'+id).onclick = () => {
        if (id === 'width' || id === 'fit') pdf?.documentElement.classList.toggle('cjh-fit-width', id === 'width');
        pdf?.querySelector(selector)?.click();
        setPanel(null);
        refresh();
      };
    }
    get('#tools').onclick = () => { toolsOpen = !toolsOpen; setPanel(null); apply(); };
    get('#archive').onclick = () => { compact = !compact; apply(); };
    get('#theme').onchange = () => {
      try { localStorage.setItem(key, get('#theme').value); } catch {}
      apply();
    };
    darkSystem.addEventListener('change', apply);
    attach();
    // Rosetta inserts the file frame asynchronously. FlowPaper updates page values
    // directly as the user scrolls, without consistently emitting input events.
    window.setInterval(() => {
      if (document.hidden) return;
      attach();
    }, 600);
  }
})();
