import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, test } from 'bun:test';
import { useAppFontEffects } from './useAppFontEffects';
import { useUIStore } from '@/stores/useUIStore';
import type { UiFontWeight } from '@/lib/fontOptions';

const setPropertyCalls: Array<[string, string]> = [];

const installMinimalDom = () => {
  const descriptors = new Map<string, PropertyDescriptor | undefined>();
  const setGlobal = (name: string, value: unknown) => {
    descriptors.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
    Object.defineProperty(globalThis, name, { configurable: true, writable: true, value });
  };
  const documentElement = {
    style: {
      setProperty: (name: string, value: string) => {
        setPropertyCalls.push([name, value]);
      },
      removeProperty: () => undefined,
    },
  };
  class ElementStub {}
  const documentStub: Record<string, unknown> = {
    nodeType: 9,
    defaultView: globalThis,
    activeElement: null,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
    documentElement,
    body: { style: {} },
  };
  const container = {
    nodeType: 1,
    tagName: 'DIV',
    nodeName: 'DIV',
    namespaceURI: 'http://www.w3.org/1999/xhtml',
    ownerDocument: documentStub,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  };
  setGlobal('document', documentStub);
  setGlobal('window', globalThis);
  setGlobal('Element', ElementStub);
  setGlobal('HTMLElement', ElementStub);
  setGlobal('HTMLIFrameElement', ElementStub);
  setGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  return {
    container: container as unknown as Element,
    restore: () => {
      for (const [name, descriptor] of descriptors) {
        if (descriptor) {
          Object.defineProperty(globalThis, name, descriptor);
        } else {
          delete (globalThis as Record<string, unknown>)[name];
        }
      }
    },
  };
};

function Probe() {
  useAppFontEffects();
  return null;
}

const hasWeightCall = (value: string): boolean =>
  setPropertyCalls.some(([name, applied]) =>
    name === '--ui-regular-font-weight' && applied === value,
  );

let root: Root | null = null;
let restoreDom: () => void = () => undefined;

describe('useAppFontEffects interface font weight', () => {
  beforeEach(() => {
    setPropertyCalls.length = 0;
    const dom = installMinimalDom();
    restoreDom = dom.restore;
    root = createRoot(dom.container);
  });

  afterEach(async () => {
    await act(async () => {
      root?.unmount();
    });
    root = null;
    restoreDom();
    useUIStore.setState({ uiFontWeight: 'regular' });
  });

  test('applies the stored weight as the --ui-regular-font-weight variable', async () => {
    useUIStore.setState({ uiFontWeight: 'strong' });

    await act(async () => {
      root?.render(React.createElement(Probe));
    });

    expect(hasWeightCall('500')).toBe(true);
  });

  test('updates the variable immediately when the weight changes', async () => {
    useUIStore.setState({ uiFontWeight: 'regular' });

    await act(async () => {
      root?.render(React.createElement(Probe));
    });
    expect(hasWeightCall('400')).toBe(true);

    await act(async () => {
      useUIStore.setState({ uiFontWeight: 'balanced' });
    });
    expect(hasWeightCall('450')).toBe(true);
  });

  test('falls back to 400 when the persisted weight is not a known option', async () => {
    useUIStore.setState({ uiFontWeight: 'bold' as unknown as UiFontWeight });

    await act(async () => {
      root?.render(React.createElement(Probe));
    });

    expect(hasWeightCall('400')).toBe(true);
  });
});