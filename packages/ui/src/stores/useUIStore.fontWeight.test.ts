import { beforeEach, describe, expect, test } from 'bun:test';
import { DEFAULT_UI_FONT_WEIGHT } from '@/lib/fontOptions';
import { useUIStore } from './useUIStore';

beforeEach(() => {
  useUIStore.setState({ uiFontWeight: DEFAULT_UI_FONT_WEIGHT });
});

describe('useUIStore uiFontWeight', () => {
  test('defaults to regular so the current appearance is preserved', () => {
    expect(useUIStore.getState().uiFontWeight).toBe('regular');
  });

  test('setUiFontWeight updates the stored weight', () => {
    useUIStore.getState().setUiFontWeight('strong');

    expect(useUIStore.getState().uiFontWeight).toBe('strong');
  });

  test('includes uiFontWeight in the persisted slice so it survives restarts', () => {
    useUIStore.getState().setUiFontWeight('balanced');

    const options = useUIStore.persist.getOptions();
    const persisted = options.partialize?.(useUIStore.getState()) as
      | Record<string, unknown>
      | undefined;

    expect(persisted?.uiFontWeight).toBe('balanced');
  });
});