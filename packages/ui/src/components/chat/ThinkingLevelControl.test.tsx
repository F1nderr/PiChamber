import { describe, expect, test } from 'bun:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ThinkingLevelPicker, ThinkingLevelControl } from './ThinkingLevelControl';

const LEVELS = ['off', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max'] as const;

describe('ThinkingLevelControl colors', () => {
  test('trigger icon and label use the level color when set, muted when unset', () => {
    const set = renderToStaticMarkup(
      <ThinkingLevelControl
        levels={LEVELS as any}
        value="high"
        onChange={() => {}}
        buttonHeight=""
        iconSize=""
        textSize=""
      />,
    );
    expect(set).toContain('color:var(--status-warning)');
    expect(set).not.toContain('model-controls__variant-label text-muted-foreground');

    const unset = renderToStaticMarkup(
      <ThinkingLevelControl
        levels={LEVELS as any}
        value={undefined}
        onChange={() => {}}
        buttonHeight=""
        iconSize=""
        textSize=""
      />,
    );
    expect(unset).toContain('text-muted-foreground');
    expect(unset).not.toContain('color:var(--status-');
  });
});

describe('ThinkingLevelPicker list', () => {
  test('renders Default plus every level, with the selected row marked', () => {
    const html = renderToStaticMarkup(
      <ThinkingLevelPicker levels={LEVELS as any} value="medium" onChange={() => {}} />,
    );
    expect(html).toContain('Default');
    for (const label of ['Off', 'Minimal', 'Low', 'Medium', 'High', 'Extra high', 'Max']) {
      expect(html).toContain(label);
    }
    expect(html).toContain('aria-pressed="true"');
  });

  test('unset value marks Default as selected', () => {
    const html = renderToStaticMarkup(
      <ThinkingLevelPicker levels={LEVELS as any} value={undefined} onChange={() => {}} />,
    );
    expect(html).toContain('Default');
    expect(html).toContain('aria-pressed="true"');
  });
});

describe('ThinkingLevelControl motion', () => {
  test('the trigger label animates on change and the brain icon eases its color', () => {
    const html = renderToStaticMarkup(
      <ThinkingLevelControl
        levels={LEVELS as any}
        value="high"
        onChange={() => {}}
        buttonHeight=""
        iconSize=""
        textSize=""
      />,
    );
    expect(html).toContain('label-swap-enter');
    expect(html).toContain('transition-colors duration-200');
  });

  test('the picker rows fade their check instead of snapping', () => {
    const html = renderToStaticMarkup(
      <ThinkingLevelPicker levels={LEVELS as any} value="medium" onChange={() => {}} />,
    );
    expect(html).toContain('transition-opacity duration-200');
  });
});

describe('ThinkingLevelControl dropdown', () => {
  test('the trigger offers a dropdown with a chevron and a label', () => {
    const html = renderToStaticMarkup(
      <ThinkingLevelControl
        levels={LEVELS as any}
        value="medium"
        onChange={() => {}}
        buttonHeight=""
        iconSize=""
        textSize=""
      />,
    );
    expect(html).toContain('brain-ai-3');
    expect(html).toContain('arrow-down-s');
    expect(html).toContain('Medium');
  });
});
