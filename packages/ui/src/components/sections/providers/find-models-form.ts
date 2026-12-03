import { createModelRow, type CustomProviderFormState } from './custom-provider-form';
import type { PiFindModelsModel } from '@/lib/pi/protocol';

type FindModelRow = CustomProviderFormState['models'][number];

/** Dedupe discovered models by id (first entry wins). */
export const dedupeModels = (models: PiFindModelsModel[]): PiFindModelsModel[] => {
  const seen = new Set<string>();
  const out: PiFindModelsModel[] = [];
  for (const model of models) {
    if (seen.has(model.id)) continue;
    seen.add(model.id);
    out.push(model);
  }
  return out;
};

export const isBlankModelRow = (row: FindModelRow): boolean =>
  !row.modelId.trim()
  && !(row.displayName ?? '').trim()
  && !(row.contextWindowText ?? '').trim()
  && !(row.maxTokensText ?? '').trim()
  && !(row.thinkingLevelMapText ?? '').trim()
  && !row.inputText
  && !row.inputImage
  && !row.supportsThinking
  && !row.advancedOpen;

/** Build form model rows for the models the user confirmed. */
export const buildFindModelRows = (models: PiFindModelsModel[]): FindModelRow[] =>
  models.map((model) => ({
    ...createModelRow(),
    modelId: model.id,
    displayName: '',
    contextWindowText: model.contextWindow ? String(model.contextWindow) : '',
    maxTokensText: '',
    inputText: model.inputText,
    inputImage: model.inputImage,
    supportsThinking: false,
    thinkingLevelMapText: '',
  }));

/**
 * Merge confirmed models into the form's model list. When every existing row
 * is blank (the create-mode default), the new rows replace them so a fresh
 * form does not carry an empty row. Otherwise the new rows are appended.
 */
export const mergeFindModelRows = (
  existing: FindModelRow[],
  confirmed: PiFindModelsModel[],
): { models: FindModelRow[]; keptCount: number } => {
  const newRows = buildFindModelRows(confirmed);
  const blank = existing.every(isBlankModelRow);
  const kept = blank ? [] : existing;
  return { models: [...kept, ...newRows], keptCount: kept.length };
};
