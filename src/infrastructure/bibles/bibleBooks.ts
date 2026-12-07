export interface BibleBookMeta {
  readonly index: number;
  readonly abbrev: string;
  readonly esName: string;
  readonly enName: string;
  readonly testament: 'OT' | 'NT';
  readonly aliases: readonly string[];
}

export const BIBLE_BOOKS: readonly BibleBookMeta[] = [
  { index: 0, abbrev: 'gn', esName: 'Génesis', enName: 'Genesis', testament: 'OT', aliases: ['gen', 'genesis'] },
  { index: 1, abbrev: 'ex', esName: 'Éxodo', enName: 'Exodus', testament: 'OT', aliases: ['exo', 'exodo'] },
  { index: 2, abbrev: 'lv', esName: 'Levítico', enName: 'Leviticus', testament: 'OT', aliases: ['lev', 'levitico'] },
  { index: 3, abbrev: 'nm', esName: 'Números', enName: 'Numbers', testament: 'OT', aliases: ['num', 'numeros'] },
  { index: 4, abbrev: 'dt', esName: 'Deuteronomio', enName: 'Deuteronomy', testament: 'OT', aliases: ['deut', 'deuteronomio'] },
  { index: 5, abbrev: 'js', esName: 'Josué', enName: 'Joshua', testament: 'OT', aliases: ['jos', 'josue'] },
  { index: 6, abbrev: 'jud', esName: 'Jueces', enName: 'Judges', testament: 'OT', aliases: ['jue', 'jueces'] },
  { index: 7, abbrev: 'rt', esName: 'Rut', enName: 'Ruth', testament: 'OT', aliases: ['rut', 'ruth'] },
  { index: 8, abbrev: '1sm', esName: '1 Samuel', enName: '1 Samuel', testament: 'OT', aliases: ['1sa', '1 sam', '1samuel'] },
  { index: 9, abbrev: '2sm', esName: '2 Samuel', enName: '2 Samuel', testament: 'OT', aliases: ['2sa', '2 sam', '2samuel'] },
  { index: 10, abbrev: '1kgs', esName: '1 Reyes', enName: '1 Kings', testament: 'OT', aliases: ['1re', '1 rey', '1reyes'] },
  { index: 11, abbrev: '2kgs', esName: '2 Reyes', enName: '2 Kings', testament: 'OT', aliases: ['2re', '2 rey', '2reyes'] },
  { index: 12, abbrev: '1ch', esName: '1 Crónicas', enName: '1 Chronicles', testament: 'OT', aliases: ['1cr', '1 cronicas', '1cronicas'] },
  { index: 13, abbrev: '2ch', esName: '2 Crónicas', enName: '2 Chronicles', testament: 'OT', aliases: ['2cr', '2 cronicas', '2cronicas'] },
  { index: 14, abbrev: 'ezr', esName: 'Esdras', enName: 'Ezra', testament: 'OT', aliases: ['esd', 'esdras'] },
  { index: 15, abbrev: 'ne', esName: 'Nehemías', enName: 'Nehemiah', testament: 'OT', aliases: ['neh', 'nehemias'] },
  { index: 16, abbrev: 'et', esName: 'Ester', enName: 'Esther', testament: 'OT', aliases: ['est', 'ester'] },
  { index: 17, abbrev: 'job', esName: 'Job', enName: 'Job', testament: 'OT', aliases: ['job'] },
  { index: 18, abbrev: 'ps', esName: 'Salmos', enName: 'Psalms', testament: 'OT', aliases: ['sal', 'salmo', 'salmos', 'psalm'] },
  { index: 19, abbrev: 'prv', esName: 'Proverbios', enName: 'Proverbs', testament: 'OT', aliases: ['pro', 'prov', 'proverbios'] },
  { index: 20, abbrev: 'ec', esName: 'Eclesiastés', enName: 'Ecclesiastes', testament: 'OT', aliases: ['ecl', 'eclesiastes'] },
  { index: 21, abbrev: 'so', esName: 'Cantares', enName: 'Song of Solomon', testament: 'OT', aliases: ['cnt', 'cantar', 'cantares'] },
  { index: 22, abbrev: 'is', esName: 'Isaías', enName: 'Isaiah', testament: 'OT', aliases: ['isa', 'isaias'] },
  { index: 23, abbrev: 'jr', esName: 'Jeremías', enName: 'Jeremiah', testament: 'OT', aliases: ['jer', 'jeremias'] },
  { index: 24, abbrev: 'lm', esName: 'Lamentaciones', enName: 'Lamentations', testament: 'OT', aliases: ['lam', 'lamentaciones'] },
  { index: 25, abbrev: 'ez', esName: 'Ezequiel', enName: 'Ezekiel', testament: 'OT', aliases: ['eze', 'ezequiel'] },
  { index: 26, abbrev: 'dn', esName: 'Daniel', enName: 'Daniel', testament: 'OT', aliases: ['dan', 'daniel'] },
  { index: 27, abbrev: 'ho', esName: 'Oseas', enName: 'Hosea', testament: 'OT', aliases: ['ose', 'oseas'] },
  { index: 28, abbrev: 'jl', esName: 'Joel', enName: 'Joel', testament: 'OT', aliases: ['joe', 'joel'] },
  { index: 29, abbrev: 'am', esName: 'Amós', enName: 'Amos', testament: 'OT', aliases: ['amo', 'amos'] },
  { index: 30, abbrev: 'ob', esName: 'Abdías', enName: 'Obadiah', testament: 'OT', aliases: ['abd', 'abdias'] },
  { index: 31, abbrev: 'jn', esName: 'Jonás', enName: 'Jonah', testament: 'OT', aliases: ['jon', 'jonas'] },
  { index: 32, abbrev: 'mi', esName: 'Miqueas', enName: 'Micah', testament: 'OT', aliases: ['miq', 'miqueas'] },
  { index: 33, abbrev: 'na', esName: 'Nahúm', enName: 'Nahum', testament: 'OT', aliases: ['nah', 'nahum'] },
  { index: 34, abbrev: 'hk', esName: 'Habacuc', enName: 'Habakkuk', testament: 'OT', aliases: ['hab', 'habacuc'] },
  { index: 35, abbrev: 'zp', esName: 'Sofonías', enName: 'Zephaniah', testament: 'OT', aliases: ['sof', 'sofonias'] },
  { index: 36, abbrev: 'hg', esName: 'Hageo', enName: 'Haggai', testament: 'OT', aliases: ['hag', 'hageo'] },
  { index: 37, abbrev: 'zc', esName: 'Zacarías', enName: 'Zechariah', testament: 'OT', aliases: ['zac', 'zacarias'] },
  { index: 38, abbrev: 'ml', esName: 'Malaquías', enName: 'Malachi', testament: 'OT', aliases: ['mal', 'malaquias'] },
  { index: 39, abbrev: 'mt', esName: 'Mateo', enName: 'Matthew', testament: 'NT', aliases: ['mat', 'mateo'] },
  { index: 40, abbrev: 'mk', esName: 'Marcos', enName: 'Mark', testament: 'NT', aliases: ['mar', 'mc', 'marcos'] },
  { index: 41, abbrev: 'lk', esName: 'Lucas', enName: 'Luke', testament: 'NT', aliases: ['luc', 'lc', 'lucas'] },
  { index: 42, abbrev: 'jo', esName: 'Juan', enName: 'John', testament: 'NT', aliases: ['jua', 'juan', 'john'] },
  { index: 43, abbrev: 'act', esName: 'Hechos', enName: 'Acts', testament: 'NT', aliases: ['hch', 'hec', 'hechos'] },
  { index: 44, abbrev: 'rm', esName: 'Romanos', enName: 'Romans', testament: 'NT', aliases: ['rom', 'romanos'] },
  { index: 45, abbrev: '1co', esName: '1 Corintios', enName: '1 Corinthians', testament: 'NT', aliases: ['1co', '1 cor', '1corintios'] },
  { index: 46, abbrev: '2co', esName: '2 Corintios', enName: '2 Corinthians', testament: 'NT', aliases: ['2co', '2 cor', '2corintios'] },
  { index: 47, abbrev: 'gl', esName: 'Gálatas', enName: 'Galatians', testament: 'NT', aliases: ['gal', 'galatas'] },
  { index: 48, abbrev: 'eph', esName: 'Efesios', enName: 'Ephesians', testament: 'NT', aliases: ['efe', 'ef', 'efesios'] },
  { index: 49, abbrev: 'ph', esName: 'Filipenses', enName: 'Philippians', testament: 'NT', aliases: ['fil', 'flp', 'filipenses'] },
  { index: 50, abbrev: 'cl', esName: 'Colosenses', enName: 'Colossians', testament: 'NT', aliases: ['col', 'colosenses'] },
  { index: 51, abbrev: '1ts', esName: '1 Tesalonicenses', enName: '1 Thessalonians', testament: 'NT', aliases: ['1te', '1 tes', '1tesalonicenses'] },
  { index: 52, abbrev: '2ts', esName: '2 Tesalonicenses', enName: '2 Thessalonians', testament: 'NT', aliases: ['2te', '2 tes', '2tesalonicenses'] },
  { index: 53, abbrev: '1tm', esName: '1 Timoteo', enName: '1 Timothy', testament: 'NT', aliases: ['1ti', '1 tim', '1timoteo'] },
  { index: 54, abbrev: '2tm', esName: '2 Timoteo', enName: '2 Timothy', testament: 'NT', aliases: ['2ti', '2 tim', '2timoteo'] },
  { index: 55, abbrev: 'tt', esName: 'Tito', enName: 'Titus', testament: 'NT', aliases: ['tit', 'tito'] },
  { index: 56, abbrev: 'phm', esName: 'Filemón', enName: 'Philemon', testament: 'NT', aliases: ['flm', 'filemon'] },
  { index: 57, abbrev: 'hb', esName: 'Hebreos', enName: 'Hebrews', testament: 'NT', aliases: ['heb', 'hebreos'] },
  { index: 58, abbrev: 'jm', esName: 'Santiago', enName: 'James', testament: 'NT', aliases: ['stg', 'santiago'] },
  { index: 59, abbrev: '1pe', esName: '1 Pedro', enName: '1 Peter', testament: 'NT', aliases: ['1pe', '1 ped', '1pedro'] },
  { index: 60, abbrev: '2pe', esName: '2 Pedro', enName: '2 Peter', testament: 'NT', aliases: ['2pe', '2 ped', '2pedro'] },
  { index: 61, abbrev: '1jo', esName: '1 Juan', enName: '1 John', testament: 'NT', aliases: ['1jn', '1 juan', '1juan'] },
  { index: 62, abbrev: '2jo', esName: '2 Juan', enName: '2 John', testament: 'NT', aliases: ['2jn', '2 juan', '2juan'] },
  { index: 63, abbrev: '3jo', esName: '3 Juan', enName: '3 John', testament: 'NT', aliases: ['3jn', '3 juan', '3juan'] },
  { index: 64, abbrev: 'jd', esName: 'Judas', enName: 'Jude', testament: 'NT', aliases: ['judas'] },
  { index: 65, abbrev: 're', esName: 'Apocalipsis', enName: 'Revelation', testament: 'NT', aliases: ['apo', 'ap', 'apocalipsis'] },
];

export function normalizeBibleKey(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\./g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

const BOOK_LOOKUP = new Map<string, BibleBookMeta>();
for (const book of BIBLE_BOOKS) {
  BOOK_LOOKUP.set(normalizeBibleKey(book.abbrev), book);
  BOOK_LOOKUP.set(normalizeBibleKey(book.esName), book);
  BOOK_LOOKUP.set(normalizeBibleKey(book.enName), book);
  for (const alias of book.aliases) {
    BOOK_LOOKUP.set(normalizeBibleKey(alias), book);
  }
}

export function resolveBibleBook(input: string): BibleBookMeta | null {
  return BOOK_LOOKUP.get(normalizeBibleKey(input)) ?? null;
}
