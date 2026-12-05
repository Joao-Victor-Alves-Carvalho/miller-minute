import { describe, expect, it } from 'vitest';
import { CLOUD_EVERY_MS, shouldCloudBackup } from './cloud';

const NOW = Date.UTC(2026, 11, 5, 12);

describe('cópia na nuvem', () => {
  it('só envia com servidor configurado, internet e depois do intervalo', () => {
    expect(shouldCloudBackup(null, NOW, true, true)).toBe(true);
    expect(shouldCloudBackup(NOW - CLOUD_EVERY_MS, NOW, true, true)).toBe(true);
    expect(shouldCloudBackup(NOW - 60_000, NOW, true, true)).toBe(false);
    expect(shouldCloudBackup(null, NOW, false, true)).toBe(false);
    expect(shouldCloudBackup(null, NOW, true, false)).toBe(false);
  });
});
