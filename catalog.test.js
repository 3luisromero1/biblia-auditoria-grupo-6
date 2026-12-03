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
  for (const clause of ['8.6.1', '8.6.2', '8.6.3', '8.3.3', '8.5.1.1', '8.7.3.2', '9.2.2', '10.1.2']) {
    assert.deepEqual(ids(find({ query: clause })), ['iso-' + clause.replaceAll('.', '-')]);
  }
  assert.deepEqual(new Set(ids(find({ query: '8.6' }))), new Set(['iso-8-6', 'iso-8-6-1', 'iso-8-6-3', 'iso-8-6-2']));
  assert.equal(find({ query: 'capítulo 9' }).length, 7);
  assert.equal(find({ query: 'numeral 4.2' })[0].id, 'iso-4-2');
  assert.equal(find({ query: 'ISO/IEC 20000-1 8.6.1' })[0].id, 'iso-8-6-1');
  assert.equal(find({ query: '8.6.10' }).length, 0);
});

test('case, accents, acronyms, synonyms and practice names work', () => {
  for (const [query, expected] of [
    ['CAÍDA DE ENLACE', 'iso-8-6-1'], ['caida de enlace', 'iso-8-6-1'],
    ['ANS', 'iso-8-3-3'], ['SLA', 'iso-8-3-3'], ['CMDB', 'iso-8-2-6'],
    ['RCA', 'itil-problem-management'], ['Change Enablement', 'itil-change-enablement'],
    ['cambio de emergencia', 'iso-8-5-1'], ['catalogo', 'iso-8-2-4'],
    ['cambio climático', 'iso-4-1'], ['principios rectores', 'itil-guiding-principles']
  ]) {
    assert.ok(ids(find({ query }).slice(0, 2)).includes(expected), query);
  }
});

test('framework filters compose with query and index, including empty results', () => {
  assert.ok(find({ query: 'SLA', framework: 'itil' }).every(entry => entry.framework === 'itil'));
  assert.ok(find({ keyword: 'Cambios', framework: 'iso' }).every(entry => entry.framework === 'iso' && entry.topics.includes('Cambios')));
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
  assert.ok(ids(find({ keyword: topic })).includes('iso-8-7-3'));
  assert.deepEqual(ids(find({ query: '8.7.3' })), ['iso-8-7-3', 'iso-8-7-3-1', 'iso-8-7-3-2', 'iso-8-7-3-3']);
});


test('all ISO sections, numbered requirements and definitions are searchable', () => {
  const sections = '1 1.1 1.2 2 3 3.1 3.2 4 4.1 4.2 4.3 4.4 5 5.1 5.2 5.2.1 5.2.2 5.3 6 6.1 6.2 6.2.1 6.2.2 6.3 7 7.1 7.2 7.3 7.4 7.5 7.5.1 7.5.2 7.5.3 7.5.4 7.6 8 8.1 8.2 8.2.1 8.2.2 8.2.3 8.2.4 8.2.5 8.2.6 8.3 8.3.1 8.3.2 8.3.3 8.3.4 8.3.4.1 8.3.4.2 8.4 8.4.1 8.4.2 8.4.3 8.5 8.5.1 8.5.1.1 8.5.1.2 8.5.1.3 8.5.2 8.5.2.1 8.5.2.2 8.5.2.3 8.5.3 8.6 8.6.1 8.6.2 8.6.3 8.7 8.7.1 8.7.2 8.7.3 8.7.3.1 8.7.3.2 8.7.3.3 9 9.1 9.2 9.2.1 9.2.2 9.3 9.4 10 10.1 10.1.1 10.1.2 10.2'.split(' ');
  const terms = [21, 29].flatMap((count, index) => Array.from({ length: count }, (_, term) => '3.' + (index + 1) + '.' + (term + 1)));
  assert.deepEqual(new Set(data.entries.filter(e => e.framework === 'iso').map(e => e.reference)), new Set([...sections, ...terms]));
  for (const reference of [...sections, ...terms]) assert.equal(find({ query: reference })[0]?.reference, reference);
  assert.equal(find({ query: '8 . 7 . 3 . 2' })[0]?.reference, '8.7.3.2');
  assert.deepEqual(ids(find({ keyword: 'Cambio climático' })), ['iso-4-1', 'iso-4-2']);
});

test('all 34 ITIL practices are present and searchable by their official names', () => {
  const names = 'Architecture management|Availability management|Business analysis|Capacity and performance management|Change enablement|Continual improvement|Deployment management|IT asset management|Incident management|Information security management|Infrastructure and platform management|Knowledge management|Measurement and reporting|Monitoring and event management|Organizational change management|Portfolio management|Problem management|Project management|Relationship management|Release management|Risk management|Service catalogue management|Service configuration management|Service continuity management|Service design|Service desk|Service financial management|Service level management|Service request management|Service validation and testing|Software development and management|Strategy management|Supplier management|Workforce and talent management'.split('|');
  assert.deepEqual(new Set(data.entries.filter(e => e.framework === 'itil' && e.source !== 'foundation').map(e => e.reference)), new Set(names));
  for (const query of names) assert.equal(find({ query, framework: 'itil' })[0]?.reference, query);
});

test('coverage cannot silently regress below 179 cards and 49 keywords', () => {
  assert.equal(data.entries.length, 179);
  assert.equal(keywords.length, 49);
  assert.equal(data.entries.filter(entry => entry.framework === 'iso').length, 138);
  assert.equal(data.entries.filter(entry => entry.framework === 'itil').length, 41);
  const climate = find({ keyword: 'Cambio climático' });
  assert.deepEqual(climate.map(entry => [entry.reference, entry.source]), [['4.1', 'climate'], ['4.2', 'climate']]);
});

test('search recognizes compact framework names and common security synonyms', () => {
  assert.equal(find({ query: 'ITIL4' }).length, 41);
  assert.equal(find({ query: 'ISO20000-1:2018' }).length, 138);
  const target = 'itil-information-security-management';
  assert.equal(find({ query: 'ITIL4 seguridad informática' })[0]?.id, target);
  assert.equal(find({ query: 'ciberseguridad', framework: 'itil' })[0]?.id, target);
  assert.equal(find({ query: 'ITIL4 SLA', framework: 'iso' }).length, 0);
});

test('clause searches accept comma separators and keep exact references with a title', () => {
  assert.equal(find({ query: '8,7,3,2' })[0]?.id, 'iso-8-7-3-2');
  assert.equal(find({ query: '§8.7.3.2' })[0]?.id, 'iso-8-7-3-2');
  assert.equal(find({ query: 'ISO 20000-1 8.6.1 incidentes' })[0]?.id, 'iso-8-6-1');
  assert.equal(find({ query: '9.2.2 auditoría' })[0]?.id, 'iso-9-2-2');
});

test('the full browser indexes all 179 cards once, organized by chapter and ITIL family', () => {
  const { buildGroups } = require('./browse.js');
  const grouped = buildGroups(data.entries);
  assert.equal(grouped.iso.length, 10);
  assert.deepEqual(grouped.iso.map(g => g.records.length), [3, 1, 53, 5, 6, 6, 11, 41, 7, 5]);
  assert.deepEqual(grouped.itil.map(g => g.records.length), [14, 17, 3, 7]);
  const complete = [...grouped.iso, ...grouped.itil].flatMap(g => g.records);
  assert.equal(complete.length, 179);
  assert.deepEqual(new Set(ids(complete)), new Set(ids(data.entries)));
  assert.equal(grouped.iso[7].records.find(e => e.id === 'iso-8-7-3-2')?.reference, '8.7.3.2');
  assert.ok(grouped.itil[0].records.some(e => e.id === 'itil-information-security-management'));
});
