import React from 'react';
import { describe, expect, mock, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';

const statusState = {
    working: { isWorking: false, statusText: null as string | null },
};

mock.module('@/hooks/useAssistantStatus', () => ({
    useAssistantStatus: () => ({
        working: statusState.working,
        activeModel: null,
        forming: { isActive: false, characterCount: 0 },
    }),
}));

const { default: ScrollToBottomButton } = await import('./ScrollToBottomButton');

describe('ScrollToBottomButton', () => {
    test('renders a bare arrow when the session is idle', () => {
        statusState.working = { isWorking: false, statusText: null };
        const markup = renderToStaticMarkup(<ScrollToBottomButton visible onClick={() => {}} />);
        expect(markup).toContain('aria-label="Scroll to bottom"');
        expect(markup).toContain('arrow-down');
        expect(markup).not.toContain('data-scroll-pill-status');
    });

    test('carries the live working status in the pill while the turn runs', () => {
        statusState.working = { isWorking: true, statusText: 'thinking' };
        const markup = renderToStaticMarkup(<ScrollToBottomButton visible onClick={() => {}} />);
        expect(markup).toContain('aria-label="Scroll to bottom · thinking"');
        expect(markup).toContain('data-scroll-pill-status="true"');
        expect(markup).toContain('Thinking');
    });

    test('stays hidden when not visible', () => {
        statusState.working = { isWorking: true, statusText: 'writing response' };
        const markup = renderToStaticMarkup(<ScrollToBottomButton visible={false} onClick={() => {}} />);
        expect(markup).toContain('opacity-0');
        expect(markup).toContain('pointer-events-none');
    });
});
