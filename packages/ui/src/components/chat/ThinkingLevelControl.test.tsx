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
  test('the trigger swaps its label in place under a width morph, never re-keyed', () => {
    // OpenChamber's level-change mechanism: the label is not keyed by its
    // text and carries no enter animation — the text swaps in place while
    // the trigger's width morphs on the layout spring (useWidthMorph).
    // overflow-visible is deliberate: while the morph animates the button's
    // width its box is briefly narrower than its content, and clipping there
    // would cut the label and chevron instead of letting them paint into the
    // space the wrapper's invisible sizer already reserved. The brain icon
    // keeps easing its color on the tuned curve.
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
      expect(html).toContain('model-controls__variant-trigger');
      expect(html).toContain('overflow-visible');
      expect(html).not.toContain('overflow-hidden');
      expect(html).not.toContain('thinking-level-swap-enter');
      expect(html).toContain('transition-colors thinking-level-ease');
    }
  });

  test('the wrapper reserves the destination width with an invisible in-flow sizer while the button stays out of flow', () => {
    // The sizer duplicates the trigger content in flow so the wrapper's
    // layout width comes from the destination content, never from the
    // button's animated width; the absolutely positioned button keeps its
    // spring unclamped in both directions.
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
      expect(html).toContain('model-controls__variant-wrapper');
      expect(html).toContain('invisible');
      expect(html).toContain('model-controls__variant-trigger absolute');
      // The sizer and the button render the same content: label appears twice.
      expect(html.match(/model-controls__variant-label/g)).toHaveLength(2);
    }
  });

  test('the picker rows fade their check and ease their selection background', () => {
    const html = renderToStaticMarkup(
      <ThinkingLevelPicker levels={LEVELS} value="medium" onChange={() => {}} />,
    );
    expect(html).toContain('transition-opacity thinking-level-ease');
    expect(html).toContain('transition-colors thinking-level-ease');
  });

  test('the level change runs on the layout spring and the swap animation is gone', () => {
    const here = dirname(fileURLToPath(import.meta.url));
    const designCss = readFileSync(join(here, '../../styles/design-system.css'), 'utf8');
    const css = readFileSync(join(here, '../../index.css'), 'utf8');

    // The morph reads the layout spring's duration and sampled position
    // curve from these variables (lib/motion/useSizeMorph.ts); springs.test.ts
    // pins their values to the ported primitive.
    expect(designCss).toContain('--oc-motion-layout-duration: 294ms;');
    expect(designCss).toContain('--oc-motion-layout-easing: linear(');

    // The keyed label swap is removed; the color/opacity transitions keep
    // the tuned house curve.
    expect(css).not.toContain('.thinking-level-swap-enter');
    expect(css).toContain('transition-duration: 240ms;');
    expect(css).toContain('transition-timing-function: cubic-bezier(0.22, 1, 0.36, 1);');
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
