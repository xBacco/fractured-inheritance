// Minimal Phaser stub for vitest — character classes extend Phaser GameObjects
// but the registry only stores their constructors; no instantiation happens during tests.
if (typeof globalThis.Phaser === 'undefined') {
  const Noop = class { constructor() {} }
  globalThis.Phaser = {
    GameObjects: {
      Rectangle: class Rectangle { constructor() {} },
      Container: class Container { constructor() {} },
      Ellipse:   class Ellipse { constructor() {} },
      Sprite:    class Sprite { constructor() {} },
      Graphics:  Noop,
    },
    Math: {
      Clamp: (v, min, max) => Math.min(Math.max(v, min), max),
    },
  }
}
