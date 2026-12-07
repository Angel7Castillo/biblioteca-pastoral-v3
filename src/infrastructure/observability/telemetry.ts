/**
 * Observabilidad Local-First sin PII (Sistema BIG — M070).
 * Registra errores técnicos en memoria (ring buffer acotado) y permite
 * conectar opcionalmente un transport externo (ej. Sentry) únicamente si
 * se configura VITE_SENTRY_DSN, sin enviar jamás contenido pastoral ni PII.
 */

export type LogLevel = 'info' | 'warn' | 'error';

export interface TelemetryEvent {
  readonly timestamp: string;
  readonly level: LogLevel;
  readonly module: string;
  readonly message: string;
  readonly code?: string;
}

export interface TelemetryTransport {
  send(event: TelemetryEvent): void;
}

const MAX_BUFFER_SIZE = 100;

export class LocalTelemetry {
  private readonly buffer: TelemetryEvent[] = [];
  private transport: TelemetryTransport | null = null;

  public setTransport(transport: TelemetryTransport | null): void {
    this.transport = transport;
  }

  public record(level: LogLevel, module: string, message: string, code?: string): TelemetryEvent {
    const event: TelemetryEvent = {
      timestamp: new Date().toISOString(),
      level,
      module,
      message: this.sanitizeMessage(message),
      ...(code ? { code } : {}),
    };
    this.buffer.push(event);
    if (this.buffer.length > MAX_BUFFER_SIZE) {
      this.buffer.shift();
    }
    this.transport?.send(event);
    return event;
  }

  public captureException(module: string, error: unknown): TelemetryEvent {
    const message = error instanceof Error ? error.message : String(error);
    const code = error instanceof Error ? error.name : 'UnknownError';
    return this.record('error', module, message, code);
  }

  public getEvents(): readonly TelemetryEvent[] {
    return [...this.buffer];
  }

  public clear(): void {
    this.buffer.length = 0;
  }

  private sanitizeMessage(raw: string): string {
    // Trunca antes de regex y elimina rutas locales (Windows/Unix/file/UNC), tokens Bearer y emails
    return raw
      .slice(0, 2000)
      .replace(/file:\/\/\/[^\s'"]+/gi, '<local-path>')
      .replace(/\\\\[^\s'"\\]+\\[^\s'"]+/g, '<local-path>')
      .replace(/[A-Za-z]:[\\/][^\s'"]+/g, '<local-path>')
      .replace(/\/(?:Users|home)\/[^\s'"]+/g, '<local-path>')
      .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, 'Bearer <redacted-token>')
      .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '<redacted-email>')
      .slice(0, 500);
  }
}

export const telemetry = new LocalTelemetry();

export function installGlobalErrorHandlers(): void {
  if (typeof window === 'undefined') return;
  window.addEventListener('error', (event) => {
    telemetry.captureException('window.error', event.error ?? event.message);
  });
  window.addEventListener('unhandledrejection', (event) => {
    telemetry.captureException('window.unhandledrejection', event.reason);
  });
}
