import { describe, expect, test } from 'bun:test';
import {
  buildFindModelRows,
  dedupeModels,
  isBlankModelRow,
  mergeFindModelRows,
} from './find-models-form';
import { createModelRow } from './custom-provider-form';
import type { PiFindModelsModel } from '@/lib/pi/protocol';

const model = (overrides: Partial<PiFindModelsModel> = {}): PiFindModelsModel => ({
  id: 'model-a',
  inputText: true,
  inputImage: false,
  ...overrides,
});

describe('dedupeModels', () => {
  test('keeps the first entry for a duplicated id', () => {
    const first = model({ id: 'dup', contextWindow: 4096 });
    const second = model({ id: 'dup', contextWindow: 8192 });
    const other = model({ id: 'other' });
    expect(dedupeModels([first, second, other])).toEqual([first, other]);
  });

  test('passes a unique list through unchanged', () => {
    const list = [model({ id: 'a' }), model({ id: 'b' })];
    expect(dedupeModels(list)).toEqual(list);
  });
});

describe('isBlankModelRow', () => {
  test('a fresh row is blank', () => {
    expect(isBlankModelRow(createModelRow())).toBe(true);
  });

  test('a row with a model id is not blank', () => {
    expect(isBlankModelRow({ ...createModelRow(), modelId: 'm-1' })).toBe(false);
  });

  test('a row with a display name or any filled text field is not blank', () => {
    expect(isBlankModelRow({ ...createModelRow(), displayName: 'Name' })).toBe(false);
    expect(isBlankModelRow({ ...createModelRow(), contextWindowText: '4096' })).toBe(false);
    expect(isBlankModelRow({ ...createModelRow(), maxTokensText: '2048' })).toBe(false);
    expect(isBlankModelRow({ ...createModelRow(), thinkingLevelMapText: '{"low":"low"}' })).toBe(false);
  });

  test('a row with modalities, thinking or advanced open is not blank', () => {
    expect(isBlankModelRow({ ...createModelRow(), inputText: true })).toBe(false);
    expect(isBlankModelRow({ ...createModelRow(), inputImage: true })).toBe(false);
    expect(isBlankModelRow({ ...createModelRow(), supportsThinking: true })).toBe(false);
    expect(isBlankModelRow({ ...createModelRow(), advancedOpen: true })).toBe(false);
  });

  test('whitespace-only text fields still count as blank', () => {
    expect(isBlankModelRow({
      ...createModelRow(),
      displayName: '   ',
      contextWindowText: '\t ',
      maxTokensText: '',
      thinkingLevelMapText: ' ',
    })).toBe(true);
  });
});

describe('buildFindModelRows', () => {
  test('maps a discovered model to a form row with its context window and modalities', () => {
    const rows = buildFindModelRows([model({ id: 'm-1', contextWindow: 8192, inputImage: true, ownedBy: 'llama.cpp' })]);
    expect(rows).toHaveLength(1);
    expect(rows[0].modelId).toBe('m-1');
    expect(rows[0].contextWindowText).toBe('8192');
    expect(rows[0].inputText).toBe(true);
    expect(rows[0].inputImage).toBe(true);
    expect(rows[0].displayName).toBe('');
    expect(rows[0].maxTokensText).toBe('');
    expect(rows[0].supportsThinking).toBe(false);
    expect(rows[0].thinkingLevelMapText).toBe('');
    expect(rows[0].advancedOpen).toBe(false);
    expect(rows[0].row).toBeTruthy();
  });

  test('leaves the context window empty when the server reported none', () => {
    const rows = buildFindModelRows([model({ id: 'm-1' })]);
    expect(rows[0].contextWindowText).toBe('');
  });
});

describe('mergeFindModelRows', () => {
  test('replaces the blank create-mode row with the confirmed rows', () => {
    const existing = [createModelRow()];
    const { models, keptCount } = mergeFindModelRows(existing, [model({ id: 'm-1' }), model({ id: 'm-2' })]);
    expect(keptCount).toBe(0);
    expect(models).toHaveLength(2);
    expect(models.map((row) => row.modelId)).toEqual(['m-1', 'm-2']);
  });

  test('appends to existing filled rows', () => {
    const existing = [{ ...createModelRow(), modelId: 'keep-me', displayName: 'Keep' }];
    const { models, keptCount } = mergeFindModelRows(existing, [model({ id: 'm-1' })]);
    expect(keptCount).toBe(1);
    expect(models.map((row) => row.modelId)).toEqual(['keep-me', 'm-1']);
  });

  test('replaces when every row is blank even if several exist', () => {
    const existing = [createModelRow(), { ...createModelRow(), displayName: '  ' }];
    const { models, keptCount } = mergeFindModelRows(existing, [model({ id: 'm-1' })]);
    expect(keptCount).toBe(0);
    expect(models.map((row) => row.modelId)).toEqual(['m-1']);
  });

  test('keeps filled rows even when other rows are blank', () => {
    const existing = [{ ...createModelRow(), modelId: 'keep-me' }, createModelRow()];
    const { models, keptCount } = mergeFindModelRows(existing, [model({ id: 'm-1' })]);
    expect(keptCount).toBe(2);
    expect(models.map((row) => row.modelId)).toEqual(['keep-me', '', 'm-1']);
  });

  test('returns an empty merge for nothing confirmed', () => {
    const existing = [{ ...createModelRow(), modelId: 'keep-me' }];
    const { models, keptCount } = mergeFindModelRows(existing, []);
    expect(keptCount).toBe(1);
    expect(models.map((row) => row.modelId)).toEqual(['keep-me']);
  });
});
