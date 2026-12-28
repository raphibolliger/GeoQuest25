declare const jsdom: { window: Window };

Object.defineProperty(globalThis, 'localStorage', { value: jsdom.window.localStorage });
