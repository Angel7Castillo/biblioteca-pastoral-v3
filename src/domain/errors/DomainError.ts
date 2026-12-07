export class DomainError extends Error {
  public readonly code: string;

  constructor(message: string, code: string = 'DOMAIN_ERROR') {
    super(message);
    this.name = new.target.name;
    this.code = code;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class ValidationError extends DomainError {
  constructor(message: string) {
    super(message, 'VALIDATION_ERROR');
  }
}

export class NotFoundError extends DomainError {
  constructor(entity: string, identifier: string) {
    super(`${entity} no encontrado: ${identifier}`, 'NOT_FOUND');
  }
}

export class ForbiddenAccessError extends DomainError {
  constructor(message: string = 'Acceso denegado: el recurso pertenece a otro perfil ministerial.') {
    super(message, 'FORBIDDEN_ACCESS');
  }
}

export class ConflictError extends DomainError {
  constructor(message: string) {
    super(message, 'CONFLICT_ERROR');
  }
}
