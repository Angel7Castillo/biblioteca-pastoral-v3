import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { createAppContainer } from '@main/container';

const TEST_WASM_URL = path.resolve(process.cwd(), 'public/sql-wasm.wasm');

describe('Demo Web — Precarga automática de 5 ejemplos pastorales', () => {
  it('precarga 5 bosquejos de ejemplo, 2 series y 3 notas exegéticas cuando seedDemoData=true y es idempotente', async () => {
    const container = await createAppContainer({
      persistToIndexedDb: false,
      wasmUrl: TEST_WASM_URL,
      seedDemoData: true,
    });

    try {
      const profiles = await container.profiles.list();
      expect(profiles.length).toBe(1);
      const userId = profiles[0]?.id ?? '';
      expect(userId).not.toBe('');

      const teachings = await container.teachings.list({ userId });
      const series = await container.series.listByUser(userId);
      const notes = await container.notes.list({ userId });

      expect(teachings).toHaveLength(5);
      expect(series).toHaveLength(2);
      expect(notes).toHaveLength(3);

      for (const t of teachings) {
        expect(t.title.length).toBeGreaterThan(5);
        expect(t.content).toContain('<h2>');
        expect(t.biblicalReferences.length).toBeGreaterThanOrEqual(1);
        expect(t.tags.length).toBeGreaterThanOrEqual(2);
      }

      // Idempotencia: una segunda ejecución no duplica registros
      const secondRun = await container.seedDemo.execute(userId);
      expect(secondRun.seeded).toBe(false);
      expect(await container.teachings.list({ userId })).toHaveLength(5);
    } finally {
      container.close();
    }
  });

  it('mantiene el espacio vacío por defecto cuando seedDemoData=false', async () => {
    const container = await createAppContainer({
      persistToIndexedDb: false,
      wasmUrl: TEST_WASM_URL,
      seedDemoData: false,
    });

    try {
      const profiles = await container.profiles.list();
      const userId = profiles[0]?.id ?? '';
      expect(await container.teachings.list({ userId })).toHaveLength(0);
      expect(await container.series.listByUser(userId)).toHaveLength(0);
      expect(await container.notes.list({ userId })).toHaveLength(0);
    } finally {
      container.close();
    }
  });
});
