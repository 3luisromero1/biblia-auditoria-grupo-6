(() => {
  'use strict';

  const data = window.auditCatalog;
  const { find, keywords } = window.auditSearch.buildSearch(data);
  const $ = selector => document.querySelector(selector);
  const input = $('#query');
  const clear = $('#clear');
  const reset = $('#reset');
  const resultList = $('#results');
  const filters = [...document.querySelectorAll('[data-framework]')];
  const keywordButtons = new Map();
  const pageSize = 10;
  const state = { query: '', framework: 'all', keyword: '', entry: '', limit: pageSize };
  const entriesById = new Map(data.entries.map(entry => [entry.id, entry]));
  const browseGroups = window.auditBrowse.buildGroups(data.entries);
  let browseFramework = 'iso';
  function readLocation() {
    const params = new URLSearchParams(location.search);
    const framework = params.get('marco');
    const topic = params.get('tema') || '';
    state.framework = ['iso', 'itil'].includes(framework) ? framework : 'all';
    state.keyword = keywords.some(record => record.label === topic) ? topic : '';
    state.query = state.keyword ? '' : (params.get('q') || '').slice(0, 180);
    const entry = entriesById.get(params.get('ficha'));
    state.entry = entry?.id || '';
    if (entry) {
      state.framework = entry.framework;
      state.query = entry.reference;
      state.keyword = '';
    }
    input.value = state.keyword || state.query;
  }
  function saveLocation() {
    const url = new URL(location.href);
    const values = state.entry ? { q: '', marco: '', tema: '', ficha: state.entry }
      : { q: state.query.trim(), marco: state.framework === 'all' ? '' : state.framework, tema: state.keyword, ficha: '' };
    if (state.entry) url.hash = 'consulta';
    for (const [key, value] of Object.entries(values)) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    try { if (url.href !== location.href) history.replaceState(null, '', url); } catch (_) { /* File-URL restrictions must not block search. */ }
  }

  function element(tag, className, value) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value) node.textContent = value;
    return node;
  }

  function link(source, text) {
    const node = element('a', '', text || source[0]);
    node.href = source[1];
    node.target = '_blank';
    node.rel = 'noopener noreferrer';
    return node;
  }

  function mountIndex() {
    const narrow = window.matchMedia('(max-width: 800px)');
    if (narrow.matches) $('.index').open = false;
    $('#keyword-count').textContent = keywords.length;
    for (const group of Object.keys(data.keywordGroups)) {
      const wrapper = element('section', 'index-group');
      wrapper.append(element('h3', '', group));
      const chips = element('div', 'chips');
      for (const keyword of keywords.filter(record => record.group === group)) {
        const button = element('button', 'chip', keyword.label);
        button.type = 'button';
        button.setAttribute('aria-pressed', 'false');
        button.addEventListener('click', () => {
          const next = state.keyword === keyword.label ? '' : keyword.label;
          input.value = next;
          update({ keyword: next, query: '' });
          if (narrow.matches) {
            $('#search-form').scrollIntoView({ block: 'start' });
          }
        });
        keywordButtons.set(keyword.label, button);
        chips.append(button);
      }
      wrapper.append(chips);
      $('#keywords').append(wrapper);
    }
  }

  function field(title, value) {
    const wrapper = element('div', 'field');
    wrapper.append(element('h4', '', title));
    if (Array.isArray(value)) {
      const list = element('ul');
      for (const item of value) list.append(element('li', '', item));
      wrapper.append(list);
    } else wrapper.append(element('p', '', value));
    return wrapper;
  }

  function card(entry) {
    const division = element('article', 'card ' + entry.framework);
    division.id = entry.id;
    const meta = element('div', 'card-meta');
    meta.append(element('span', 'badge', entry.framework === 'iso' ? 'ISO/IEC 20000-1:2018' : 'ITIL 4'));
    const type = entry.framework === 'iso'
      ? (/^3\.[12]\.\d+$/.test(entry.reference) ? 'Definición' : /^[1-3](?:\.|$)/.test(entry.reference) ? 'Referencia' : 'Requisito')
      : (entry.source === 'foundation' ? 'Concepto' : 'Práctica');
    meta.append(element('span', 'card-type', type));
    if (entry.source === 'climate') meta.append(element('span', 'amendment', 'Enmienda 1:2024'));
    const heading = element('h3', '', entry.title);
    heading.tabIndex = -1;
    division.append(meta, heading);
    division.append(element('p', 'reference', (entry.framework === 'iso' ? '§ ' : '') + entry.reference));
    const body = element('div', 'card-body');
    body.append(
      field('Objetivo de control', entry.objective),
      field('Evidencia esperada', entry.evidence),
      field('Prueba recomendada', entry.test),
      field('Riesgo asociado', entry.risk)
    );
    const cardFooter = element('div', 'card-footer');
    cardFooter.append(link(data.sources[entry.source], 'Consultar fuente ↗'));
    const details = element('details', 'card-details');
    const summary = element('summary', '', 'Ver evidencia, prueba y riesgo');
    summary.setAttribute('aria-label', 'Ver detalle: ' + entry.title);
    const compact = $('#compact').getAttribute('aria-pressed') === 'true';
    details.open = !compact;
    details.append(summary, body);
    division.append(details, cardFooter);
    return division;
  }

  function render({ append = false } = {}) {
    const records = state.entry ? [entriesById.get(state.entry)] : find(state);
    const shown = Math.min(state.limit, records.length);
    $('#status').textContent = records.length === 0 ? '0 resultados'
      : shown === records.length ? records.length + (records.length === 1 ? ' resultado' : ' resultados')
      : shown + ' de ' + records.length + ' resultados';
    const first = append ? resultList.children.length : 0;
    if (!append) resultList.replaceChildren();
    if (records.length === 0) {
      const empty = element('div', 'empty');
      empty.append(element('h3', '', 'No hay coincidencias'), element('p', '', 'Prueba un término más corto o restablece los filtros.'));
      const clearAll = element('button', 'more', 'Limpiar búsqueda y filtros');
      clearAll.type = 'button';
      clearAll.addEventListener('click', () => reset.click());
      empty.append(clearAll);
      resultList.append(empty);
    } else {
      const fragment = document.createDocumentFragment();
      for (const entry of records.slice(first, state.limit)) fragment.append(card(entry));
      resultList.append(fragment);
      if (append) resultList.children[first]?.querySelector('h3').focus();
    }
    $('#more-row').hidden = records.length <= state.limit;
    clear.hidden = !input.value;
    reset.hidden = !(input.value || state.framework !== 'all');
    for (const button of filters) button.setAttribute('aria-pressed', String(button.dataset.framework === state.framework));
    for (const [label, button] of keywordButtons) button.setAttribute('aria-pressed', String(label === state.keyword));
  }

  function update(changes) {
    Object.assign(state, { entry: '' }, changes, { limit: pageSize });
    render();
    saveLocation();
  }

  function syncExpandLabel() {
    const panels = [...document.querySelectorAll('#catalog-groups details')];
    $('#expand-catalog').textContent = panels.every(panel => panel.open) ? 'Contraer todos' : 'Expandir todos';
  }

  function renderBrowser() {
    const panel = $('#catalog-groups');
    panel.replaceChildren();
    panel.dataset.activeFramework = browseFramework;
    $('#catalog-status').textContent = browseFramework === 'iso'
      ? '138 fichas: capítulos 1 a 10, incluidos los subnumerales, 50 definiciones y la Enmienda 1:2024.'
      : '41 fichas: las 34 prácticas de gestión de ITIL 4 y 7 conceptos de Foundation.';
    for (const button of document.querySelectorAll('[data-browse]')) button.setAttribute('aria-pressed', String(button.dataset.browse === browseFramework));
    for (const group of browseGroups[browseFramework]) {
      const details = element('details', 'catalog-group');
      const summary = element('summary', 'catalog-summary');
      const title = element('span', 'catalog-group-title');
      title.append(element('small', '', group.label), element('strong', '', group.title));
      summary.append(title, element('span', 'catalog-count', group.records.length + (group.records.length === 1 ? ' ficha' : ' fichas')));
      const list = element('ul', 'catalog-entries');
      for (const record of group.records) {
        const row = element('li');
        const anchor = element('a', 'catalog-entry');
        anchor.href = '?ficha=' + encodeURIComponent(record.id) + '#consulta';
        anchor.dataset.entryId = record.id;
        if (record.framework === 'iso') anchor.append(element('span', 'catalog-reference', record.reference));
        anchor.append(element('span', 'catalog-entry-title', record.title));
        if (record.framework === 'itil') anchor.append(element('small', 'catalog-english', record.reference));
        if (record.source === 'climate') anchor.append(element('small', 'catalog-english', 'Enmienda 1:2024'));
        row.append(anchor);
        list.append(row);
      }
      details.addEventListener('toggle', syncExpandLabel);
      details.append(summary, list);
      panel.append(details);
    }
    syncExpandLabel();
  }

  for (const button of document.querySelectorAll('[data-browse]')) {
    button.addEventListener('click', () => {
      if (browseFramework === button.dataset.browse) return;
      browseFramework = button.dataset.browse;
      renderBrowser();
    });
  }
  $('#expand-catalog').addEventListener('click', () => {
    const panels = [...document.querySelectorAll('#catalog-groups details')];
    const expand = !panels.every(panel => panel.open);
    panels.forEach(panel => { panel.open = expand; });
    syncExpandLabel();
  });
  $('#catalog-groups').addEventListener('click', event => {
    const link = event.target.closest('[data-entry-id]');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    const entry = entriesById.get(link.dataset.entryId);
    if (!entry) return;
    event.preventDefault();
    input.value = entry.reference;
    update({ entry: entry.id, query: entry.reference, framework: entry.framework, keyword: '' });
    const card = document.getElementById(entry.id);
    const detail = card?.querySelector('details');
    if (detail) detail.open = true;
    card?.querySelector('h3')?.focus({ preventScroll: true });
    card?.scrollIntoView({ block: 'center' });
  });

  function runExample(query, framework, goToSearch) {
    input.value = query;
    update({ query, framework, keyword: '' });
    if (goToSearch) $('#consulta').scrollIntoView({ block: 'start' });
  }
  for (const button of document.querySelectorAll('[data-example]')) {
    button.addEventListener('click', () => runExample(button.dataset.example, button.dataset.only || 'all', false));
  }
  for (const button of document.querySelectorAll('[data-preset]')) {
    button.addEventListener('click', () => runExample('', button.dataset.preset, true));
  }
  $('#compact').addEventListener('click', event => {
    const button = event.currentTarget;
    const active = button.getAttribute('aria-pressed') !== 'true';
    button.setAttribute('aria-pressed', String(active));
    resultList.querySelectorAll('.card-details').forEach(details => { details.open = !active; });
  });
  window.addEventListener('popstate', () => { readLocation(); state.limit = pageSize; render(); });

  input.addEventListener('input', () => update({ query: input.value, keyword: '' }));
  input.addEventListener('keydown', event => {
    if (event.key === 'Escape' && input.value) {
      event.preventDefault();
      clear.click();
    }
  });
  $('#search-form').addEventListener('submit', event => event.preventDefault());
  clear.addEventListener('click', () => {
    input.value = '';
    update({ query: '', keyword: '' });
    input.focus();
  });
  reset.addEventListener('click', () => {
    input.value = '';
    update({ query: '', keyword: '', framework: 'all' });
    input.focus();
  });
  for (const button of filters) button.addEventListener('click', () => update({ framework: button.dataset.framework }));
  $('#more').addEventListener('click', () => {
    state.limit += pageSize;
    render({ append: true });
  });

  for (const source of Object.values(data.sources)) {
    const item = element('li');
    item.append(link(source));
    $('#source-list').append(item);
  }
  $('#total-count').textContent = data.entries.length;
  $('#iso-count').textContent = data.entries.filter(entry => entry.framework === 'iso').length;
  $('#itil-count').textContent = data.entries.filter(entry => entry.framework === 'itil' && entry.source !== 'foundation').length;
  $('.overview').hidden = false;
  readLocation();
  browseFramework = state.framework === 'itil' ? 'itil' : 'iso';
  renderBrowser();
  $('#catalogo').hidden = false;
  mountIndex();
  render();
})();
