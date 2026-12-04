import { describe, expect, test } from 'bun:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DensityAndTypeSection } from './DensityAndTypeSection';
import type { UiFontWeight } from '@/lib/fontOptions';

const baseProps = {
  shouldShow: () => true,
  uiFont: 'system' as const,
  setUiFont: () => undefined,
  uiFontWeight: 'regular' as UiFontWeight,
  setUiFontWeight: () => undefined,
  monoFont: 'system-mono' as const,
  setMonoFont: () => undefined,
  fontSize: 100,
  setFontSize: () => undefined,
  terminalFontSize: 14,
  setTerminalFontSize: () => undefined,
  editorFontSize: 13,
  setEditorFontSize: () => undefined,
  padding: 100,
  setPadding: () => undefined,
  inputBarOffset: 0,
  setInputBarOffset: () => undefined,
  isMobile: false,
};

const countOccurrences = (markup: string, needle: string): number =>
  markup.split(needle).length - 1;

describe('DensityAndTypeSection interface font weight', () => {
  test('renders the weight field with its label, info hint, and settings anchor', () => {
    const markup = renderToStaticMarkup(<DensityAndTypeSection {...baseProps} />);

    expect(markup).toContain('Interface font weight');
    // The info copy lives in a tooltip trigger; its button is the statically
    // renderable part of the hint.
    expect(markup).toContain('aria-label="More information"');
    expect(markup).toContain('data-settings-item="appearance.interface-font-weight"');
  });

  test('offers Regular, Balanced, and Strong with only the current option pressed', () => {
    const markup = renderToStaticMarkup(<DensityAndTypeSection {...baseProps} />);

    expect(markup).toContain('>Regular<');
    expect(markup).toContain('>Balanced<');
    expect(markup).toContain('>Strong<');
    expect(countOccurrences(markup, 'aria-pressed="true"')).toBe(1);
    expect(countOccurrences(markup, 'aria-pressed="false"')).toBe(2);
  });

  test('marks the selected option as pressed', () => {
    const strong = renderToStaticMarkup(
      <DensityAndTypeSection {...baseProps} uiFontWeight="strong" />,
    );

    expect(countOccurrences(strong, 'aria-pressed="true"')).toBe(1);
    const pressedIndex = strong.indexOf('aria-pressed="true"');
    expect(strong.slice(pressedIndex, pressedIndex + 200)).toContain('Strong');
  });

  test('hides the field when the interface font size setting is hidden', () => {
    const markup = renderToStaticMarkup(
      <DensityAndTypeSection {...baseProps} shouldShow={(setting) => setting !== 'fontSize'} />,
    );

    expect(markup).not.toContain('Interface font weight');
  });
});