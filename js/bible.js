/** Built-in list of Bible books (with deuterocanon) so they can be found offline, with page estimates. */

const BIBLE = [
  [
    'Old Testament',
    '#4a1f1c',
    '#c9a45c',
    [
      'Genesis',
      'Exodus',
      'Leviticus',
      'Numbers',
      'Deuteronomy',
      'Joshua',
      'Judges',
      'Ruth',
      '1 Samuel',
      '2 Samuel',
      '1 Kings',
      '2 Kings',
      '1 Chronicles',
      '2 Chronicles',
      'Ezra',
      'Nehemiah',
      'Esther',
      'Job',
      'Psalms',
      'Proverbs',
      'Ecclesiastes',
      'Song of Songs',
      'Isaiah',
      'Jeremiah',
      'Lamentations',
      'Ezekiel',
      'Daniel',
      'Hosea',
      'Joel',
      'Amos',
      'Obadiah',
      'Jonah',
      'Micah',
      'Nahum',
      'Habakkuk',
      'Zephaniah',
      'Haggai',
      'Zechariah',
      'Malachi',
    ],
  ],
  [
    'New Testament',
    '#1f2a44',
    '#c9a45c',
    [
      'Matthew',
      'Mark',
      'Luke',
      'John',
      'Acts',
      'Romans',
      '1 Corinthians',
      '2 Corinthians',
      'Galatians',
      'Ephesians',
      'Philippians',
      'Colossians',
      '1 Thessalonians',
      '2 Thessalonians',
      '1 Timothy',
      '2 Timothy',
      'Titus',
      'Philemon',
      'Hebrews',
      'James',
      '1 Peter',
      '2 Peter',
      '1 John',
      '2 John',
      '3 John',
      'Jude',
      'Revelation',
    ],
  ],
  [
    'Deuterocanon',
    '#2f3d2a',
    '#c9a45c',
    ['Tobit', 'Judith', '1 Maccabees', '2 Maccabees', 'Wisdom', 'Sirach', 'Baruch'],
  ],
];

const BIBLE_CH = {
  Genesis: 50,
  Exodus: 40,
  Leviticus: 27,
  Numbers: 36,
  Deuteronomy: 34,
  Joshua: 24,
  Judges: 21,
  Ruth: 4,
  '1 Samuel': 31,
  '2 Samuel': 24,
  '1 Kings': 22,
  '2 Kings': 25,
  '1 Chronicles': 29,
  '2 Chronicles': 36,
  Ezra: 10,
  Nehemiah: 13,
  Esther: 10,
  Job: 42,
  Psalms: 150,
  Proverbs: 31,
  Ecclesiastes: 12,
  'Song of Songs': 8,
  Isaiah: 66,
  Jeremiah: 52,
  Lamentations: 5,
  Ezekiel: 48,
  Daniel: 12,
  Hosea: 14,
  Joel: 3,
  Amos: 9,
  Obadiah: 1,
  Jonah: 4,
  Micah: 7,
  Nahum: 3,
  Habakkuk: 3,
  Zephaniah: 3,
  Haggai: 2,
  Zechariah: 14,
  Malachi: 4,
  Matthew: 28,
  Mark: 16,
  Luke: 24,
  John: 21,
  Acts: 28,
  Romans: 16,
  '1 Corinthians': 16,
  '2 Corinthians': 13,
  Galatians: 6,
  Ephesians: 6,
  Philippians: 4,
  Colossians: 4,
  '1 Thessalonians': 5,
  '2 Thessalonians': 3,
  '1 Timothy': 6,
  '2 Timothy': 4,
  Titus: 3,
  Philemon: 1,
  Hebrews: 13,
  James: 5,
  '1 Peter': 5,
  '2 Peter': 3,
  '1 John': 5,
  '2 John': 1,
  '3 John': 1,
  Jude: 1,
  Revelation: 22,
  Tobit: 14,
  Judith: 16,
  '1 Maccabees': 16,
  '2 Maccabees': 15,
  Wisdom: 19,
  Sirach: 51,
  Baruch: 6,
};

export const biblePages = (t) =>
  t === 'The Holy Bible'
    ? 1200
    : BIBLE_CH[t]
      ? Math.max(1, Math.round(BIBLE_CH[t] * (t === 'Psalms' ? 0.55 : 1.4)))
      : null;

const BIBLE_ALIAS = {
  Psalms: ['Psalm'],
  'Song of Songs': ['Song of Solomon', 'Canticles'],
  Ecclesiastes: ['Qoheleth'],
  Acts: ['Acts of the Apostles'],
  Revelation: ['Revelations', 'Apocalypse'],
  Sirach: ['Ecclesiasticus'],
  Wisdom: ['Wisdom of Solomon'],
};

const bnorm = (v) =>
  v
    .toLowerCase()
    .trim()
    .replace(
      /^(the\s+)?(holy\s+)?(gospel\s+(according\s+)?(to|of)|book\s+of(\s+the)?|letter\s+(to|of)(\s+the)?|epistle\s+(to|of)(\s+the)?|first\s+letter\s+of|second\s+letter\s+of)\s+/,
      '',
    )
    .replace(/^(third|iii)\s+/, '3')
    .replace(/^(second|ii)\s+/, '2')
    .replace(/^(first|i)\s+/, '1')
    .replace(/[^a-z0-9]/g, '');

const BIBLE_ALL = [
  {
    title: 'The Holy Bible',
    sub: 'The whole Bible',
    color: '#2b1a14',
    accent: '#c9a45c',
    keys: ['bible', 'holybible', 'scripture'],
  },
].concat(
  BIBLE.flatMap(([part, color, accent, names]) =>
    names.map((n) => ({
      title: n,
      sub: 'Bible · ' + part,
      color,
      accent,
      keys: [n, ...(BIBLE_ALIAS[n] || [])].map(bnorm),
    })),
  ),
);

export function bibleHits(q) {
  const n = bnorm(q);
  if (n.length < 2) return [];
  if (['bible', 'thebible', 'holybible', 'scripture'].includes(n))
    return BIBLE_ALL.map((h) => ({
      ...h,
      bible: true,
    }));
  const sw = [],
    inc = [];
  for (const h of BIBLE_ALL) {
    if (h.keys.some((scale) => scale.startsWith(n))) sw.push(h);
    else if (n.length >= 3 && h.keys.some((scale) => scale.includes(n))) inc.push(h);
  }
  return sw
    .concat(inc)
    .slice(0, 12)
    .map((h) => ({
      ...h,
      bible: true,
    }));
}
