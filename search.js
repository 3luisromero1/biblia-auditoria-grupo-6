((root) => {
  'use strict';

  function normalize(value) {
    return String(value).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      .replace(/\bitil\s*4\b/g, 'itil 4').replace(/\biso\s*(?=(?:iec\s*)?20000)/g, 'iso ').replace(/(\d)\s*[.,]\s*(?=\d)/g, '$1.').replace(/[^a-z0-9.]+/g, ' ')
      .replace(/(^|\D)\.|\.(?!\d)/g, '$1 ').replace(/\s+/g, ' ').trim();
  }

  const words = new Set(['a', 'al', 'con', 'como', 'cual', 'de', 'del', 'el', 'en', 'es', 'la', 'las', 'lo', 'los', 'para', 'por', 'que', 'se', 'un', 'una', 'y', 'gestion', 'manejo', 'numeral', 'clausula', 'capitulo', 'seccion', 'control']);
  const referencePattern = /^\d+(?:\.\d+)+$/;

  function includesTerm(value, term) {
    if (referencePattern.test(term)) {
      return value.split(/\s+/).some(word => word === term || word.startsWith(term + '.'));
    }
    const terms = value.split(/\s+/);
    if (term.length < 4) return terms.includes(term);
    return terms.some(word => word.startsWith(term));
  }

  function buildSearch(data) {
    const keywords = Object.entries(data.keywordGroups).flatMap(([group, terms]) =>
      Object.entries(terms).map(([label, aliases]) => ({
        group, label, phrases: [label, ...aliases.split('|')].map(normalize)
      }))
    );

    const catalog = data.entries.map(entry => {
      const framework = entry.framework === 'iso' ? 'ISO/IEC 20000-1:2018' : 'ITIL 4';
      return {
        entry,
        code: normalize(entry.reference),
        codeParts: normalize(entry.reference).split(' '),
        head: normalize(framework + ' ' + entry.title + ' ' + entry.reference),
        aliases: keywords.filter(keyword => entry.topics.includes(keyword.label)).flatMap(keyword => keyword.phrases),
        body: normalize([entry.objective, ...entry.evidence, entry.test, entry.risk].join(' '))
      };
    });

    function find({ query = '', framework = 'all', keyword = '' } = {}) {
      const raw = normalize(query);
      const mentions = new Set();
      const phrase = raw.replace(/\bitil 4\b|\biso (?:iec )?20000(?: 1)?(?: 2018)?\b/g, name => {
        mentions.add(name.startsWith('iso') ? 'iso' : 'itil');
        return ' ';
      }).replace(/\s+/g, ' ').trim();
      const implied = mentions.size === 1 ? [...mentions][0] : 'all';
      const allTokens = phrase.split(/\s+/).filter(Boolean);
      const tokens = allTokens.filter(token => !words.has(token));
      const effectiveTokens = tokens.length ? tokens : allTokens;
      const isoChapter = /^(?:(?:capitulo|clausula|numeral|seccion|iso(?: iec)?) )?(10|[1-9])$/.exec(phrase);
      const namedFramework = /^(?:iso(?: iec)?(?: 20000(?: 1(?::? ?2018)?)?)?|itil(?: 4)?)$/.test(phrase);
      const matches = catalog.flatMap(item => {
        const { entry, code, codeParts, head, aliases, body } = item;
        if (framework !== 'all' && entry.framework !== framework) return [];
        if (implied !== 'all' && entry.framework !== implied) return [];
        if (keyword) return entry.topics.includes(keyword) ? [{ entry, rank: 0 }] : [];
        if (!phrase) return [{ entry, rank: 0 }];
        if (isoChapter) {
          const chapter = isoChapter[1];
          return entry.framework === 'iso' && codeParts.some(part => part === chapter || part.startsWith(chapter + '.'))
            ? [{ entry, rank: codeParts.includes(chapter) ? 100 : 0 }] : [];
        }
        if (namedFramework) {
          return phrase.startsWith(entry.framework) ? [{ entry, rank: 0 }] : [];
        }

        if (effectiveTokens.length === 1 && referencePattern.test(effectiveTokens[0])) {
          const term = effectiveTokens[0];
          return entry.framework === 'iso' && includesTerm(code, term)
            ? [{ entry, rank: codeParts.includes(term) ? 100 : 70 }] : [];
        }
        const explicitRefs = effectiveTokens.filter(token => referencePattern.test(token));
        if (explicitRefs.length && (entry.framework !== 'iso' || !explicitRefs.every(term => includesTerm(code, term)))) return [];
        const singular = token => token.replace(/s$/, '');
        const inText = (value, token) => includesTerm(value, token) || (token.length > 4 && includesTerm(value, singular(token)));
        const matchesAlias = effectiveTokens.some(token => aliases.includes(token)) || aliases.includes(phrase);
        if (!aliases.includes(phrase) && !effectiveTokens.every(token =>
          inText(head, token) || aliases.some(alias => inText(alias, token)) || inText(body, token))) return [];

        const rank = (explicitRefs.some(term => codeParts.includes(term)) ? 100 : 0) + (head.includes(phrase) ? 40 : 0) + (aliases.includes(phrase) ? 55 : 0)
          + (matchesAlias ? 12 : 0)
          + effectiveTokens.reduce((score, token) => score +
            (inText(code, token) ? 9 : inText(head, token) ? 6 : aliases.some(alias => inText(alias, token)) ? 4 : 1), 0);
        return [{ entry, rank }];
      });
      return matches.sort((left, right) => right.rank - left.rank).map(item => item.entry);
    }

    return { find, keywords };
  }

  if (typeof module === 'object' && module.exports) module.exports = { buildSearch, normalize };
  else root.auditSearch = { buildSearch };
})(typeof window === 'object' ? window : globalThis);
