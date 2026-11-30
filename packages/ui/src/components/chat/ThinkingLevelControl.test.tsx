import { describe, expect, test } from 'bun:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ThinkingLevelPicker, ThinkingLevelControl } from './ThinkingLevelControl';

const LEVELS = ['off', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max'] as const;

describe('ThinkingLevelControl colors', () => {
  test('slider fill follows the level band', () => {
    const html = (level: string) =>
      renderToStaticMarkup(
        <ThinkingLevelPicker levels={LEVELS as any} value={level as any} onChange={() => {}} />,
      );
    expect(html('low')).toContain('background-color:var(--status-info)');
    expect(html('medium')).toContain('background-color:var(--status-warning)');
    expect(html('high')).toContain('background-color:var(--status-warning)');
    expect(html('xhigh')).toContain('background-color:var(--status-error)');
    expect(html('max')).toContain('background-color:var(--status-error)');
  });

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
    expect(set).not.toContain('text-muted-foreground');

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
