import { ValidationError } from '../errors/DomainError';

export interface BibleRefProps {
  readonly book: string;
  readonly chapter: number;
  readonly verseStart?: number;
  readonly verseEnd?: number;
}

const REFERENCE_REGEX = /^([1-3]?\s?[A-Za-zÁÉÍÓÚáéíóúÑñ.]+(?:\s+[A-Za-zÁÉÍÓÚáéíóúÑñ.]+)*)\s+(\d+)(?::(\d+)(?:-(\d+))?)?$/;

export class BibleRef {
  public readonly book: string;
  public readonly chapter: number;
  public readonly verseStart: number | undefined;
  public readonly verseEnd: number | undefined;

  private constructor(props: BibleRefProps) {
    this.book = props.book;
    this.chapter = props.chapter;
    this.verseStart = props.verseStart;
    this.verseEnd = props.verseEnd;
    Object.freeze(this);
  }

  public static create(props: BibleRefProps): BibleRef {
    const book = props.book.trim();
    if (book.length < 2 || book.length > 60) {
      throw new ValidationError('El libro bíblico debe tener entre 2 y 60 caracteres.');
    }
    if (!Number.isInteger(props.chapter) || props.chapter < 1 || props.chapter > 150) {
      throw new ValidationError('El capítulo bíblico debe ser un entero entre 1 y 150.');
    }
    if (props.verseStart !== undefined) {
      if (!Number.isInteger(props.verseStart) || props.verseStart < 1 || props.verseStart > 176) {
        throw new ValidationError('El versículo inicial debe ser un entero entre 1 y 176.');
      }
    }
    if (props.verseEnd !== undefined) {
      if (props.verseStart === undefined) {
        throw new ValidationError('No se puede definir un versículo final sin versículo inicial.');
      }
      if (!Number.isInteger(props.verseEnd) || props.verseEnd < props.verseStart || props.verseEnd > 176) {
        throw new ValidationError('El versículo final debe ser mayor o igual al inicial y menor o igual a 176.');
      }
    }

    return new BibleRef({
      book,
      chapter: props.chapter,
      verseStart: props.verseStart,
      verseEnd: props.verseEnd,
    });
  }

  public static parse(raw: string): BibleRef {
    const cleaned = raw.trim().replace(/\s+/g, ' ');
    const match = REFERENCE_REGEX.exec(cleaned);
    if (!match || !match[1] || !match[2]) {
      throw new ValidationError(`Referencia bíblica inválida: "${raw}"`);
    }

    const book = match[1].trim();
    const chapter = Number.parseInt(match[2], 10);
    const verseStart = match[3] ? Number.parseInt(match[3], 10) : undefined;
    const verseEnd = match[4] ? Number.parseInt(match[4], 10) : undefined;

    return BibleRef.create({ book, chapter, verseStart, verseEnd });
  }

  public toCanonical(): string {
    if (this.verseStart === undefined) {
      return `${this.book} ${this.chapter}`;
    }
    if (this.verseEnd === undefined || this.verseEnd === this.verseStart) {
      return `${this.book} ${this.chapter}:${this.verseStart}`;
    }
    return `${this.book} ${this.chapter}:${this.verseStart}-${this.verseEnd}`;
  }

  public equals(other: BibleRef): boolean {
    return (
      this.book.toLowerCase() === other.book.toLowerCase() &&
      this.chapter === other.chapter &&
      this.verseStart === other.verseStart &&
      this.verseEnd === other.verseEnd
    );
  }
}
