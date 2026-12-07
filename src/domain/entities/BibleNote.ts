import { ForbiddenAccessError, ValidationError } from '../errors/DomainError';
import { BibleRef } from '../value-objects/BibleRef';

export interface BibleNoteProps {
  readonly id: string;
  readonly userId: string;
  readonly reference: BibleRef;
  readonly content: string;
  readonly tags?: readonly string[];
  readonly createdAt: string;
  readonly updatedAt: string;
}

export class BibleNote {
  public readonly id: string;
  public readonly userId: string;
  public readonly reference: BibleRef;
  public readonly content: string;
  public readonly tags: readonly string[];
  public readonly createdAt: string;
  public readonly updatedAt: string;

  private constructor(props: {
    readonly id: string;
    readonly userId: string;
    readonly reference: BibleRef;
    readonly content: string;
    readonly tags: readonly string[];
    readonly createdAt: string;
    readonly updatedAt: string;
  }) {
    this.id = props.id;
    this.userId = props.userId;
    this.reference = props.reference;
    this.content = props.content;
    this.tags = props.tags;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
    Object.freeze(this);
  }

  public static create(props: BibleNoteProps): BibleNote {
    const id = props.id.trim();
    const userId = props.userId.trim();
    const content = props.content.trim();

    if (id.length === 0) throw new ValidationError('El identificador de la nota bíblica es obligatorio.');
    if (userId.length === 0) throw new ValidationError('El userId de la nota bíblica es obligatorio.');
    if (content.length === 0) throw new ValidationError('El contenido de la nota bíblica no puede estar vacío.');

    const uniqueTags = Array.from(
      new Set((props.tags ?? []).map((t) => t.trim()).filter((t) => t.length > 0)),
    );

    return new BibleNote({
      id,
      userId,
      reference: props.reference,
      content,
      tags: Object.freeze(uniqueTags),
      createdAt: props.createdAt,
      updatedAt: props.updatedAt,
    });
  }

  public assertOwnedBy(userId: string): void {
    if (this.userId !== userId.trim()) {
      throw new ForbiddenAccessError('La nota bíblica pertenece a otro perfil ministerial.');
    }
  }
}
