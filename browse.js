((root) => {
  'use strict';

  const general = new Set([
    'architecture management', 'continual improvement', 'information security management',
    'knowledge management', 'measurement and reporting', 'organizational change management',
    'portfolio management', 'project management', 'relationship management', 'risk management',
    'service financial management', 'strategy management', 'supplier management', 'workforce and talent management'
  ]);
  const technical = new Set([
    'deployment management', 'infrastructure and platform management', 'software development and management'
  ]);
  const byReference = (a, b) => a.reference.localeCompare(b.reference, 'es', { numeric: true });
  const byTitle = (a, b) => a.title.localeCompare(b.title, 'es');

  function buildGroups(entries) {
    const iso = entries.filter(entry => entry.framework === 'iso').sort(byReference);
    const itil = entries.filter(entry => entry.framework === 'itil').sort(byTitle);
    const groups = Array.from({ length: 10 }, (_, index) => {
      const chapter = String(index + 1);
      const records = iso.filter(entry => entry.reference.split('.')[0] === chapter);
      return { label: 'Capítulo ' + chapter, title: records[0]?.title || 'Capítulo ' + chapter, records };
    });
    const practices = [
      { label: 'Prácticas', title: 'Gestión general', records: [] },
      { label: 'Prácticas', title: 'Gestión de servicios', records: [] },
      { label: 'Prácticas', title: 'Gestión técnica', records: [] },
      { label: 'Fundamentos', title: 'Conceptos de Foundation', records: [] }
    ];
    for (const entry of itil) {
      const name = entry.reference.toLowerCase();
      const group = entry.source === 'foundation' ? 3 : general.has(name) ? 0 : technical.has(name) ? 2 : 1;
      practices[group].records.push(entry);
    }
    return { iso: groups, itil: practices };
  }

  if (typeof module === 'object' && module.exports) module.exports = { buildGroups };
  else root.auditBrowse = { buildGroups };
})(typeof window === 'object' ? window : globalThis);
