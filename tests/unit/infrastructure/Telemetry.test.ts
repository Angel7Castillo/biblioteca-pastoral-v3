import { describe, expect, it, vi } from 'vitest';
import { LocalTelemetry } from '@infrastructure/observability/telemetry';

describe('LocalTelemetry (Observabilidad sin PII)', () => {
  it('redacta rutas locales de Windows/Unix y correos electrónicos en mensajes', () => {
    const tel = new LocalTelemetry();
    const evt = tel.record(
      'error',
      'backup',
      'Fallo leyendo C:\\Users\\pastor\\secreto.json o /home/user/db.sqlite para pastor@iglesia.org',
      'IOError',
    );

    expect(evt.message).not.toContain('C:\\Users');
    expect(evt.message).not.toContain('/home/user');
    expect(evt.message).not.toContain('pastor@iglesia.org');
    expect(evt.message).toContain('<local-path>');
    expect(evt.message).toContain('<redacted-email>');
  });

  it('mantiene el ring buffer acotado a 100 eventos y notifica al transport opcional', () => {
    const tel = new LocalTelemetry();
    const send = vi.fn();
    tel.setTransport({ send });

    for (let i = 0; i < 120; i++) {
      tel.record('info', 'test', `Evento ${i}`);
    }

    expect(tel.getEvents()).toHaveLength(100);
    expect(tel.getEvents()[0]?.message).toBe('Evento 20');
    expect(send).toHaveBeenCalledTimes(120);

    tel.captureException('core', new TypeError('Dato inválido'));
    expect(tel.getEvents().at(-1)?.code).toBe('TypeError');

    tel.clear();
    expect(tel.getEvents()).toHaveLength(0);
  });
});
