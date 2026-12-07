import { ValidationError } from '../errors/DomainError';

export type StrongTestament = 'OT' | 'NT';

export interface StrongEntryProps {
  readonly code: string;
  readonly lemma: string;
  readonly transliteration: string;
  readonly pronunciation?: string;
  readonly definition: string;
  readonly usage?: string;
}

const STRONG_CODE_REGEX = /^([HG])(\d{1,4})$/;

export class StrongEntry {
  public readonly code: string;
  public readonly testament: StrongTestament;
  public readonly lemma: string;
  public readonly transliteration: string;
  public readonly pronunciation: string;
  public readonly definition: string;
  public readonly usage: string;

  private constructor(props: {
    readonly code: string;
    readonly testament: StrongTestament;
    readonly lemma: string;
    readonly transliteration: string;
    readonly pronunciation: string;
    readonly definition: string;
    readonly usage: string;
  }) {
    this.code = props.code;
    this.testament = props.testament;
    this.lemma = props.lemma;
    this.transliteration = props.transliteration;
    this.pronunciation = props.pronunciation;
    this.definition = props.definition;
    this.usage = props.usage;
    Object.freeze(this);
  }

  public static create(props: StrongEntryProps): StrongEntry {
    const normalizedCode = props.code.trim().toUpperCase();
    const match = STRONG_CODE_REGEX.exec(normalizedCode);
    if (!match || !match[1] || !match[2]) {
      throw new ValidationError(`Código Strong inválido: "${props.code}"`);
    }

    const prefix = match[1];
    const num = Number.parseInt(match[2], 10);
    if (prefix === 'H' && (num < 1 || num > 8674)) {
      throw new ValidationError(`Código Strong Hebreo fuera de rango (H1–H8674): "${normalizedCode}"`);
    }
    if (prefix === 'G' && (num < 1 || num > 5624)) {
      throw new ValidationError(`Código Strong Griego fuera de rango (G1–G5624): "${normalizedCode}"`);
    }

    const lemma = props.lemma.trim();
    const transliteration = props.transliteration.trim();
    const definition = props.definition.trim();
    if (lemma.length === 0 || transliteration.length === 0 || definition.length === 0) {
      throw new ValidationError('Una entrada Strong requiere lema, transliteración y definición.');
    }

    return new StrongEntry({
      code: `${prefix}${num}`,
      testament: prefix === 'H' ? 'OT' : 'NT',
      lemma,
      transliteration,
      pronunciation: (props.pronunciation ?? '').trim(),
      definition,
      usage: (props.usage ?? '').trim(),
    });
  }
}
