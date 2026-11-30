import React from 'react';

import { Icon } from "@/components/icon/Icon";
import { useAssistantStatus } from '@/hooks/useAssistantStatus';
import { cn } from '@/lib/utils';

interface ScrollToBottomButtonProps {
    visible: boolean;
    onClick: () => void;
}

const ScrollToBottomButton: React.FC<ScrollToBottomButtonProps> = ({ visible, onClick }) => {
    // Carry the model's live activity into the pill while the user is away, so
    // it doubles as a "the turn is still working" marker instead of a bare
    // arrow. The hook memoizes its summary by status signature, so this
    // re-renders on real status changes only, never per streaming tick.
    const { working } = useAssistantStatus();
    const statusText = working.isWorking ? working.statusText : null;
    const label = statusText ? `Scroll to bottom · ${statusText}` : 'Scroll to bottom';

    return (
        <div
            className={cn(
                'absolute bottom-full left-1/2 -translate-x-1/2 mb-2 transition-all duration-150',
                visible ? 'opacity-100 translate-y-0 scale-100 pointer-events-auto' : 'opacity-0 translate-y-2 scale-95 pointer-events-none',
            )}
        >
            <button
                type="button"
                onClick={onClick}
                aria-label={label}
                className={cn(
                    'inline-flex h-8 items-center gap-2 rounded-full border border-border/60',
                    'bg-background/95 shadow-sm hover:bg-interactive-hover',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--interactive-focus)]',
                    statusText ? 'px-3' : 'size-8 justify-center',
                )}
            >
                <Icon name="arrow-down" className="h-4 w-4 shrink-0" />
                {statusText ? (
                    <span data-scroll-pill-status="true" className="typography-meta max-w-[160px] truncate">
                        {statusText.charAt(0).toUpperCase() + statusText.slice(1)}
                    </span>
                ) : null}
            </button>
        </div>
    );
};

export default React.memo(ScrollToBottomButton);
