import { describe, expect, test } from 'bun:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CustomProviderForm } from './CustomProviderForm';
import { createEmptyCustomProviderForm } from './custom-provider-form';

const render = (initialValues?: ReturnType<typeof createEmptyCustomProviderForm>) =>
  renderToStaticMarkup(
    <CustomProviderForm
      existingProviderIDs={new Set()}
      onSubmit={() => undefined}
      initialValues={initialValues}
    />,
  );

describe('CustomProviderForm Find models button', () => {
  test('renders the Find models button next to the Base URL field', () => {
    const markup = render();
    expect(markup).toContain('aria-label="Find models"');
  });

  test('is disabled without a base URL', () => {
    const markup = render();
    const match = markup.match(/<button[^>]*aria-label="Find models"[^>]*>/);
    expect(match).toBeTruthy();
    expect(match![0]).toContain('disabled=""');
  });

  test('is enabled once a base URL is entered', () => {
    const markup = render({
      ...createEmptyCustomProviderForm(),
      baseURL: 'http://localhost:9931/v1',
    });
    const match = markup.match(/<button[^>]*aria-label="Find models"[^>]*>/);
    expect(match).toBeTruthy();
    expect(match![0]).not.toContain('disabled=""');
  });

  test('is disabled while busy', () => {
    const markup = render({
      ...createEmptyCustomProviderForm(),
      baseURL: 'http://localhost:9931/v1',
    });
    // The busy prop is passed through the props object; render a busy form directly.
    const busyMarkup = renderToStaticMarkup(
      <CustomProviderForm
        existingProviderIDs={new Set()}
        onSubmit={() => undefined}
        busy
        initialValues={{ ...createEmptyCustomProviderForm(), baseURL: 'http://localhost:9931/v1' }}
      />,
    );
    expect(busyMarkup).toContain('Find models');
    const match = busyMarkup.match(/<button[^>]*aria-label="Find models"[^>]*>/);
    expect(match).toBeTruthy();
    expect(match![0]).toContain('disabled=""');
    expect(markup).toContain('Find models');
  });
});
