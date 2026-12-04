import { describe, expect, test } from 'bun:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ThinkingLevelPicker, ThinkingLevelControl } from './ThinkingLevelControl';

const LEVELS = ['off', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max'] as const;

describe('ThinkingLevelControl colors', () => {
  test('trigger icon and label use the level color when set, muted when unset', () => {
    const set = renderToStaticMarkup(
      <ThinkingLevelControl
        levels={LEVELS}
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
        levels={LEVELS}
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
      <ThinkingLevelPicker levels={LEVELS} value="medium" onChange={() => {}} />,
    );
    expect(html).toContain('Default');
    for (const label of ['Off', 'Minimal', 'Low', 'Medium', 'High', 'Extra high', 'Max']) {
      expect(html).toContain(label);
    }
    expect(html).toContain('aria-pressed="true"');
  });

  test('unset value marks Default as selected', () => {
    const html = renderToStaticMarkup(
      <ThinkingLevelPicker levels={LEVELS} value={undefined} onChange={() => {}} />,
    );
    expect(html).toContain('Default');
    expect(html).toContain('aria-pressed="true"');
  });
});

describe('ThinkingLevelControl motion', () => {
  test("every level's label carries the tuned swap animation on the trigger", () => {
    // Switching to any level must re-key the label so the enter animation
    // restarts cleanly on every change (no stale-frame flicker), and the
    // brain icon eases its color on the same tuned curve.
    for (const value of LEVELS) {
      const html = renderToStaticMarkup(
        <ThinkingLevelControl
          levels={LEVELS}
          value={value}
          onChange={() => {}}
          buttonHeight=""
          iconSize=""
          textSize=""
        />,
      );
      expect(html).toContain('thinking-level-swap-enter');
      expect(html).toContain('transition-colors thinking-level-ease');
    }
  });

  test('the picker rows fade their check and ease their selection background', () => {
    const html = renderToStaticMarkup(
      <ThinkingLevelPicker levels={LEVELS} value="medium" onChange={() => {}} />,
    );
    expect(html).toContain('transition-opacity thinking-level-ease');
    expect(html).toContain('transition-colors thinking-level-ease');
  });

  test('the CSS recipe is 240ms on the house ease-out curve and honors reduced motion', () => {
    const here = dirname(fileURLToPath(import.meta.url));
    const css = readFileSync(join(here, '../../index.css'), 'utf8');

    // The label enter: slower than the shared 180ms swap, tuned decelerating
    // curve, transform + opacity only.
    expect(css).toContain('animation: label-swap-in 240ms cubic-bezier(0.22, 1, 0.36, 1) both;');
    // The color/opacity transitions share the same duration and curve.
    expect(css).toContain('transition-duration: 240ms;');
    expect(css).toContain('transition-timing-function: cubic-bezier(0.22, 1, 0.36, 1);');

    // Reduced motion: the class is defined, and also listed in the
    // reduced-motion rule that drops the animation entirely.
    expect(css).toContain('.thinking-level-swap-enter {');
    expect(css).toContain('.thinking-level-swap-enter {\n    animation: none;\n  }');
  });
});

describe('ThinkingLevelControl dropdown', () => {
  test('the trigger offers a dropdown with a chevron and a label', () => {
    const html = renderToStaticMarkup(
      <ThinkingLevelControl
        levels={LEVELS}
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
