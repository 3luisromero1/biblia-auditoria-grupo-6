'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const data = require('./catalog.js');
const { buildSearch } = require('./search.js');
const { find, keywords } = buildSearch(data);
const ids = results => results.map(entry => entry.id);

test('all cards have five short fields, valid sources and unique IDs', () => {
  const knownTopics = new Set(keywords.map(keyword => keyword.label));
  assert.equal(new Set(ids(data.entries)).size, data.entries.length);
  for (const entry of data.entries) {
    assert.ok(entry.title && entry.reference && entry.objective && entry.test && entry.risk, entry.id);
    assert.ok(entry.objective.length < 135 && entry.risk.length < 135, entry.id);
    assert.ok(entry.evidence.length >= 2 && entry.evidence.every(item => item.trim()), entry.id);
    assert.ok(data.sources[entry.source][1].startsWith('https://'), entry.id);
    assert.ok(entry.topics.length && entry.topics.every(topic => knownTopics.has(topic)), entry.id);
  }
});

test('the index meets the rubric and every keyword returns only its linked cards', () => {
  assert.ok(keywords.length >= 15 && keywords.length <= 50);
  for (const { label } of keywords) {
    const results = find({ keyword: label });
    assert.ok(results.length, label);
    assert.deepEqual(ids(results), ids(data.entries.filter(entry => entry.topics.includes(label))), label);
  }
});

test('clause searches distinguish adjacent ISO subclauses and support prefixes', () => {
  for (const clause of ['8.6.1', '8.6.2', '8.6.3', '8.3.3', '8.5.1', '9.2']) {
    assert.deepEqual(ids(find({ query: clause })), ['iso-' + clause.replaceAll('.', '-')]);
  }
  assert.deepEqual(ids(find({ query: '8.6' })), ['iso-8-6-1', 'iso-8-6-3', 'iso-8-6-2']);
  assert.equal(find({ query: 'capítulo 9' }).length, 4);
  assert.equal(find({ query: 'numeral 4.2' })[0].id, 'iso-4-1-y-4-2');
  assert.equal(find({ query: 'ISO/IEC 20000-1 8.6.1' })[0].id, 'iso-8-6-1');
  assert.equal(find({ query: '8.6.10' }).length, 0);
});

test('case, accents, acronyms, synonyms and practice names work', () => {
  for (const [query, expected] of [
    ['CAÍDA DE ENLACE', 'iso-8-6-1'], ['caida de enlace', 'iso-8-6-1'],
    ['ANS', 'iso-8-3-3'], ['SLA', 'iso-8-3-3'], ['CMDB', 'iso-8-2-6'],
    ['RCA', 'itil-problem-management'], ['Change Enablement', 'itil-change-enablement'],
    ['cambio de emergencia', 'iso-8-5-1'], ['catalogo', 'iso-8-2-4'],
    ['cambio climático', 'iso-4-1-y-4-2'], ['principios rectores', 'itil-guiding-principles']
  ]) {
    assert.ok(ids(find({ query }).slice(0, 2)).includes(expected), query);
  }
});

test('framework filters compose with query and index, including empty results', () => {
  assert.ok(find({ query: 'SLA', framework: 'itil' }).every(entry => entry.framework === 'itil'));
  assert.deepEqual(ids(find({ keyword: 'Cambios', framework: 'iso' })), ['iso-8-5-1']);
  assert.equal(find({ keyword: 'Auditoría interna', framework: 'itil' }).length, 0);
  assert.equal(find({ query: '<script>alert(1)</script>' }).length, 0);
  assert.equal(find().length, data.entries.length);
  assert.equal(find({ query: 'ITIL 4' }).length, data.entries.filter(entry => entry.framework === 'itil').length);
});

test('information security is accessible in ITIL 4 and ISO by text and index', () => {
  const topic = 'Seguridad de la información';
  const practice = 'itil-information-security-management';
  for (const query of ['segur', topic, 'information security management']) {
    assert.equal(find({ query, framework: 'itil' })[0]?.id, practice, query);
  }
  assert.deepEqual(ids(find({ keyword: topic, framework: 'itil' })), [practice]);
  assert.deepEqual(ids(find({ keyword: topic })), ['iso-8-7-3', practice]);
  assert.deepEqual(ids(find({ query: '8.7.3' })), ['iso-8-7-3']);
});
