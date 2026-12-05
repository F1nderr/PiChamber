import React from 'react';
import { Icon } from '@/components/icon/Icon';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { dropdownMenuPopupClass } from '@/components/ui/dropdown-menu.styles';
import { useWidthMorph } from '@/lib/motion/useSizeMorph';
import { thinkingLevelColor, thinkingLevelLabel } from '@/lib/pi/thinking';
import type { PiThinkingLevel } from '@/lib/pi/types';
import { cn } from '@/lib/utils';

const optionKey = (option: PiThinkingLevel | undefined) => option ?? 'default';

const thinkingOptions = (
  levels: readonly PiThinkingLevel[],
  allowUnset: boolean,
): Array<PiThinkingLevel | undefined> => (
  allowUnset ? [undefined, ...levels] : [...levels]
);

function LevelCheck({ selected }: { selected: boolean }) {
  return (
    <Icon
      name="check"
      className={cn('size-3.5 shrink-0 transition-opacity thinking-level-ease', selected ? 'text-primary' : 'opacity-0')}
      aria-hidden="true"
    />
  );
}

function ThinkingLevelMenuContent({
  levels,
  value,
  onSelect,
  onClose,
}: {
  levels: readonly PiThinkingLevel[];
  value: PiThinkingLevel | undefined;
  onSelect: (next: PiThinkingLevel | undefined) => void;
  onClose: () => void;
}) {
  const options = thinkingOptions(levels, true);
  return (
    <DropdownMenuContent
      data-thinking-level-menu="true"
      side="top"
      align="center"
      sideOffset={8}
      className={cn(dropdownMenuPopupClass, 'w-[min(11.5rem,calc(100vw-2rem))] p-1')}
      style={{
        backgroundColor: 'var(--surface-elevated)',
        color: 'var(--surface-elevated-foreground)',
      }}
    >
      <DropdownMenuLabel className="px-2 py-0.5 typography-micro font-semibold uppercase tracking-wider text-muted-foreground">
        Thinking
      </DropdownMenuLabel>
      <DropdownMenuRadioGroup
        value={value ?? 'default'}
        onValueChange={(next) => {
          onSelect(next === 'default' ? undefined : (next as PiThinkingLevel));
          onClose();
        }}
      >
        {options.map((option) => (
          <DropdownMenuRadioItem
            key={optionKey(option)}
            value={option ?? 'default'}
            className="items-center gap-1.5 py-1 pl-2"
          >
            <span className="min-w-0 flex-1 truncate">{thinkingLevelLabel(option)}</span>
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
    </DropdownMenuContent>
  );
}

export function ThinkingLevelPicker({
  levels,
  value,
  onChange,
  onCommit,
  allowUnset = true,
}: {
  levels: readonly PiThinkingLevel[];
  value: PiThinkingLevel | undefined;
  onChange: (next: PiThinkingLevel | undefined) => void;
  onCommit?: (next: PiThinkingLevel | undefined) => void;
  allowUnset?: boolean;
}) {
  const options = thinkingOptions(levels, allowUnset);
  return (
    <div className="flex w-full flex-col gap-1 px-1 py-1" data-no-drawer-swipe="true">
      {options.map((option) => {
        const selected = option === value;
        return (
          <button
            key={optionKey(option)}
            type="button"
            onClick={() => {
              onChange(option);
              onCommit?.(option);
            }}
            className={cn(
              'flex w-full cursor-pointer items-center justify-between gap-2 rounded-md px-3 py-2 text-left typography-meta transition-colors thinking-level-ease outline-none',
              'focus-visible:ring-2 focus-visible:ring-[var(--interactive-focus-ring)]',
              selected
                ? 'bg-interactive-selection text-interactive-selection-foreground'
                : 'text-foreground hover:bg-interactive-hover',
            )}
            aria-pressed={selected}
          >
            <span className="min-w-0 flex-1 truncate">{thinkingLevelLabel(option)}</span>
            <LevelCheck selected={selected} />
          </button>
        );
      })}
    </div>
  );
}

export function ThinkingLevelControl({
  levels,
  value,
  onChange,
  compact,
  keepLabel = false,
  onCompactOpen,
  buttonHeight,
  iconSize,
  textSize,
  isMobile,
  isDesktop,
}: {
  levels: readonly PiThinkingLevel[];
  value: PiThinkingLevel | undefined;
  onChange: (next: PiThinkingLevel | undefined) => void;
  compact?: boolean;
  keepLabel?: boolean;
  onCompactOpen?: () => void;
  buttonHeight: string;
  iconSize: string;
  textSize: string;
  isMobile?: boolean;
  isDesktop?: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  // OpenChamber's level-change mechanism: the label is not re-keyed and does
  // not fade — its text swaps in place while the trigger's width morphs from
  // the old size to the new one on the layout spring (see lib/motion).
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  useWidthMorph(triggerRef);
  const displayLabel = thinkingLevelLabel(value);
  const levelColor = thinkingLevelColor(value);
  const isDefault = !levelColor;
  const colorClass = isDefault ? 'text-muted-foreground' : undefined;
  const colorStyle = levelColor ? { color: levelColor } : undefined;

  // The trigger content is rendered twice, into two elements whose sizes are
  // deliberately independent:
  //
  //  1. An invisible in-flow SIZER gives the wrapper its layout width. It is
  //     the same JSX as the button, so it reserves exactly the destination
  //     content width (icon + label + chevron + gaps), including the
  //     container-query `model-controls__variant-label` collapse and the
  //     max-w clamps. Because it is in flow and the button is NOT, the
  //     wrapper's reservation is computed by the layout engine from the
  //     destination content on the very first frame — it can never follow the
  //     button's animated width the way a min-w-max wrapper does.
  //  2. The VISIBLE BUTTON is absolutely positioned out of flow, so its
  //     WAAPI width morph (useWidthMorph) animates freely in both directions
  //     with no min-width clamp. overflow-visible keeps the label and chevron
  //     painted at full width even while the animated box is briefly narrower
  //     than its content, and the label's min-w-max stops flex-shrink from
  //     ellipsising it mid-morph.
  const triggerContent = (
    <>
      <Icon name="brain-ai-3" className={cn(iconSize, 'flex-shrink-0 transition-colors thinking-level-ease', colorClass)} style={colorStyle} />
      <span
        className={cn(
          'model-controls__variant-label min-w-max truncate',
          textSize,
          'font-normal',
          keepLabel ? 'whitespace-nowrap' : null,
          compact && isMobile && !keepLabel && 'max-w-[60px]',
          !compact && isDesktop && 'max-w-[180px]',
          colorClass,
        )}
        style={colorStyle}
      >
        {displayLabel}
      </span>
      <Icon name="arrow-down-s" className="size-3.5 shrink-0 text-muted-foreground" />
    </>
  );

  const wrapperClass = cn(
    buttonHeight,
    'model-controls__variant-wrapper relative inline-flex max-w-full shrink-0 items-center',
  );

  const sizer = (
    <span aria-hidden="true" className="pointer-events-none invisible flex items-center gap-1.5">
      {triggerContent}
    </span>
  );

  const trigger = (
    <button
      type="button"
      onClick={compact ? onCompactOpen : undefined}
      className={cn(
        // Hugs the label so the chevron sits next to the text; the model
        // name beside it truncates (and scrolls) first when the footer is tight.
        // Absolutely positioned over the sizer: out of the wrapper's flow, so
        // the width morph neither clamps the layout reservation nor moves the
        // neighbouring composer controls. overflow-visible is deliberate — the
        // animated box is briefly narrower than its content while growing.
        'model-controls__variant-trigger absolute left-0 top-0 flex items-center gap-1.5 overflow-visible',
        buttonHeight,
        'cursor-pointer hover:bg-transparent hover:opacity-70',
        compact ? 'transition-opacity focus:outline-none' : 'transition-opacity',
      )}
      ref={triggerRef}
      aria-label={`Thinking: ${displayLabel}`}
    >
      {triggerContent}
    </button>
  );

  if (compact) {
    return (
      <span className={wrapperClass}>
        {sizer}
        {trigger}
      </span>
    );
  }

  return (
    <span className={wrapperClass}>
      {sizer}
      <DropdownMenu open={open} onOpenChange={setOpen}>
        <Tooltip delayDuration={600} {...(open ? { open: false } : {})}>
          <TooltipTrigger asChild>
            <DropdownMenuTrigger asChild>
              {trigger}
            </DropdownMenuTrigger>
          </TooltipTrigger>
          <TooltipContent side="top" align="center">
            <span className="typography-meta">Thinking: {displayLabel}</span>
          </TooltipContent>
        </Tooltip>
        <ThinkingLevelMenuContent
          levels={levels}
          value={value}
          onSelect={onChange}
          onClose={() => setOpen(false)}
        />
      </DropdownMenu>
    </span>
  );
}
