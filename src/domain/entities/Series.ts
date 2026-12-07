import { ForbiddenAccessError, ValidationError } from '../errors/DomainError';

export interface SeriesProps {
  readonly id: string;
  readonly userId: string;
  readonly title: string;
  readonly description?: string;
  readonly color?: string;
  readonly startDate?: string | null;
  readonly endDate?: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

const DEFAULT_SERIES_COLOR = '#0F766E';
const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export class Series {
  public readonly id: string;
  public readonly userId: string;
  public readonly title: string;
  public readonly description: string;
  public readonly color: string;
  public readonly startDate: string | null;
  public readonly endDate: string | null;
  public readonly createdAt: string;
  public readonly updatedAt: string;

  private constructor(props: {
    readonly id: string;
    readonly userId: string;
    readonly title: string;
    readonly description: string;
    readonly color: string;
    readonly startDate: string | null;
    readonly endDate: string | null;
    readonly createdAt: string;
    readonly updatedAt: string;
  }) {
    this.id = props.id;
    this.userId = props.userId;
    this.title = props.title;
    this.description = props.description;
    this.color = props.color;
    this.startDate = props.startDate;
    this.endDate = props.endDate;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
    Object.freeze(this);
  }

  public static create(props: SeriesProps): Series {
    const id = props.id.trim();
    const userId = props.userId.trim();
    const title = props.title.trim();
    const color = (props.color ?? DEFAULT_SERIES_COLOR).trim();
    const startDate = props.startDate?.trim() || null;
    const endDate = props.endDate?.trim() || null;

    if (id.length === 0) throw new ValidationError('El identificador de la serie es obligatorio.');
    if (userId.length === 0) throw new ValidationError('El userId de la serie es obligatorio.');
    if (title.length < 2 || title.length > 150) {
      throw new ValidationError('El título de la serie debe tener entre 2 y 150 caracteres.');
    }
    if (!HEX_COLOR_REGEX.test(color)) {
      throw new ValidationError(`Color de serie inválido: "${color}"`);
    }
    if (startDate && !ISO_DATE_REGEX.test(startDate)) {
      throw new ValidationError('La fecha de inicio de la serie debe usar formato YYYY-MM-DD.');
    }
    if (endDate && !ISO_DATE_REGEX.test(endDate)) {
      throw new ValidationError('La fecha de fin de la serie debe usar formato YYYY-MM-DD.');
    }
    if (startDate && endDate && endDate < startDate) {
      throw new ValidationError('La fecha de fin de la serie no puede ser anterior a la fecha de inicio.');
    }

    return new Series({
      id,
      userId,
      title,
      description: (props.description ?? '').trim(),
      color,
      startDate,
      endDate,
      createdAt: props.createdAt,
      updatedAt: props.updatedAt,
    });
  }

  public assertOwnedBy(userId: string): void {
    if (this.userId !== userId.trim()) {
      throw new ForbiddenAccessError('La serie pertenece a otro perfil ministerial.');
    }
  }
}
