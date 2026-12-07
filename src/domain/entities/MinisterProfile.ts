import { ValidationError } from '../errors/DomainError';

export interface MinisterProfileProps {
  readonly id: string;
  readonly name: string;
  readonly churchName?: string | null;
  readonly role?: string | null;
  readonly phone?: string | null;
  readonly email?: string | null;
  readonly avatarColor?: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

const DEFAULT_AVATAR_COLOR = '#2563EB';
const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;
const BASIC_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export class MinisterProfile {
  public readonly id: string;
  public readonly name: string;
  public readonly churchName: string | null;
  public readonly role: string | null;
  public readonly phone: string | null;
  public readonly email: string | null;
  public readonly avatarColor: string;
  public readonly createdAt: string;
  public readonly updatedAt: string;

  private constructor(props: Required<Omit<MinisterProfileProps, 'churchName' | 'role' | 'phone' | 'email'>> & {
    readonly churchName: string | null;
    readonly role: string | null;
    readonly phone: string | null;
    readonly email: string | null;
  }) {
    this.id = props.id;
    this.name = props.name;
    this.churchName = props.churchName;
    this.role = props.role;
    this.phone = props.phone;
    this.email = props.email;
    this.avatarColor = props.avatarColor;
    this.createdAt = props.createdAt;
    this.updatedAt = props.updatedAt;
    Object.freeze(this);
  }

  public static create(props: MinisterProfileProps): MinisterProfile {
    const id = props.id.trim();
    const name = props.name.trim();
    const avatarColor = (props.avatarColor ?? DEFAULT_AVATAR_COLOR).trim();
    const phone = props.phone?.trim() || null;
    const email = props.email?.trim() || null;

    if (id.length === 0) {
      throw new ValidationError('El identificador del perfil ministerial es obligatorio.');
    }
    if (name.length < 2 || name.length > 100) {
      throw new ValidationError('El nombre del perfil ministerial debe tener entre 2 y 100 caracteres.');
    }
    if (!HEX_COLOR_REGEX.test(avatarColor)) {
      throw new ValidationError(`Color de avatar inválido: "${avatarColor}"`);
    }
    if (phone && phone.length > 40) {
      throw new ValidationError('El teléfono no puede superar 40 caracteres.');
    }
    if (email && (email.length > 120 || !BASIC_EMAIL_REGEX.test(email))) {
      throw new ValidationError(`Correo electrónico inválido: "${email}"`);
    }

    return new MinisterProfile({
      id,
      name,
      churchName: props.churchName?.trim() || null,
      role: props.role?.trim() || null,
      phone,
      email,
      avatarColor,
      createdAt: props.createdAt,
      updatedAt: props.updatedAt,
    });
  }

  public withDetails(
    changes: {
      readonly name?: string;
      readonly churchName?: string | null;
      readonly role?: string | null;
      readonly phone?: string | null;
      readonly email?: string | null;
      readonly avatarColor?: string;
    },
    nowIso: string,
  ): MinisterProfile {
    return MinisterProfile.create({
      id: this.id,
      name: changes.name ?? this.name,
      churchName: changes.churchName !== undefined ? changes.churchName : this.churchName,
      role: changes.role !== undefined ? changes.role : this.role,
      phone: changes.phone !== undefined ? changes.phone : this.phone,
      email: changes.email !== undefined ? changes.email : this.email,
      avatarColor: changes.avatarColor ?? this.avatarColor,
      createdAt: this.createdAt,
      updatedAt: nowIso,
    });
  }
}
