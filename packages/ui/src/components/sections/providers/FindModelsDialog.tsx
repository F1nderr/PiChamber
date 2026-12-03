import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Icon } from '@/components/icon/Icon';
import type { PiFindModelsModel } from '@/lib/pi/protocol';
import { cn } from '@/lib/utils';

export type FindModelsDialogState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; models: PiFindModelsModel[] };

interface FindModelsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  state: FindModelsDialogState;
  /** Base URL the models were read from (shown for context). */
  baseUrl: string;
  /** Ids already in the form; they are shown but cannot be selected. */
  existingIds: ReadonlySet<string>;
  selected: ReadonlySet<string>;
  onToggle: (id: string, checked: boolean) => void;
  onConfirm: () => void;
  onRetry: () => void;
}

const formatContextWindow = (value: number): string => {
  if (value >= 1000) return `${Math.round(value / 1000)}k context`;
  return `${value} context`;
};

export const FindModelsDialog: React.FC<FindModelsDialogProps> = ({
  open,
  onOpenChange,
  state,
  baseUrl,
  existingIds,
  selected,
  onToggle,
  onConfirm,
  onRetry,
}) => {
  const host = (() => {
    try {
      return new URL(baseUrl.trim()).host;
    } catch {
      return baseUrl.trim();
    }
  })();
  const ready = state.status === 'ready' ? state.models : [];
  const busy = state.status === 'loading' || state.status === 'idle';
  const selectable = ready.filter((model) => !existingIds.has(model.id));
  const selectedCount = selectable.filter((model) => selected.has(model.id)).length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg w-full @container p-4 sm:p-6">
        <DialogHeader>
          <DialogTitle>Find models</DialogTitle>
          <DialogDescription>
            {state.status === 'loading' || state.status === 'idle'
              ? `Reading the model list from ${host}…`
              : state.status === 'error'
                ? `Could not read models from ${host}.`
                : `Models found on ${host}. Choose which ones to add.`}
          </DialogDescription>
        </DialogHeader>

        {busy ? (
          <div className="flex items-center gap-2 py-6 text-muted-foreground" role="status">
            <Icon name="refresh" className="size-4 animate-spin" aria-hidden />
            <span className="typography-ui-label">Reading models…</span>
          </div>
        ) : state.status === 'error' ? (
          <div className="flex flex-col gap-3 py-2" role="alert">
            <p className="typography-meta text-[var(--status-error)]">{state.message}</p>
            <Button type="button" variant="outline" size="xs" className="!font-normal self-start" onClick={onRetry}>
              {"Try again"}
            </Button>
          </div>
        ) : ready.length === 0 ? (
          <p className="typography-meta text-muted-foreground py-2">
            The server did not report any models.
          </p>
        ) : (
          <div className="max-h-72 overflow-y-auto rounded-md border border-border/60">
            {ready.map((model) => {
              const already = existingIds.has(model.id);
              const checked = selected.has(model.id);
              return (
                <label
                  key={model.id}
                  className={cn(
                    'flex items-start gap-2 border-b border-border/60 px-3 py-2 last:border-b-0',
                    already ? 'opacity-50' : 'cursor-pointer hover:bg-muted/40',
                  )}
                >
                  <Checkbox
                    checked={checked}
                    disabled={already}
                    onChange={(next) => onToggle(model.id, next)}
                    ariaLabel={`Add ${model.id}`}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-mono text-xs">{model.id}</span>
                    <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
                      {model.contextWindow ? <span>{formatContextWindow(model.contextWindow)}</span> : null}
                      <span>{model.inputImage ? 'text + image' : 'text'}</span>
                      {model.ownedBy ? <span>{model.ownedBy}</span> : null}
                      {already ? <span className="text-[var(--status-warning)]">Already in the form</span> : null}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" size="xs" className="!font-normal" onClick={() => onOpenChange(false)}>
            {state.status === 'error' ? 'Close' : 'Cancel'}
          </Button>
          {state.status === 'ready' && ready.length > 0 ? (
            <Button type="button" size="xs" className="!font-normal" disabled={selectedCount === 0} onClick={onConfirm}>
              {selectedCount === 1 ? 'Add 1 model' : `Add ${selectedCount} models`}
            </Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
