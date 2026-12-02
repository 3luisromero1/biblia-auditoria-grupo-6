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
  const state = { query: '', framework: 'all', keyword: '', limit: pageSize };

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
      ? (/^[1-3](?:\.|$)/.test(entry.reference) ? 'Referencia' : 'Requisito')
      : (entry.source === 'foundation' ? 'Concepto' : 'Práctica');
    meta.append(element('span', 'card-type', type));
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
    division.append(body, cardFooter);
    return division;
  }

  function render({ append = false } = {}) {
    const records = find(state);
    $('#status').textContent = records.length + (records.length === 1 ? ' resultado' : ' resultados');
    const first = append ? resultList.children.length : 0;
    if (!append) resultList.replaceChildren();
    if (records.length === 0) {
      const empty = element('div', 'empty');
      empty.append(element('h3', '', 'No hay coincidencias'), element('p', '', 'Prueba un término más corto o restablece los filtros.'));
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
    Object.assign(state, changes, { limit: pageSize });
    render();
  }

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
  mountIndex();
  render();
})();
