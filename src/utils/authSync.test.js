// Regresi: dulu `new BroadcastChannel()` dijalankan saat import -> di Safari < 15.4 seluruh app gagal dimuat.
describe('authSync tanpa BroadcastChannel', () => {
  const original = global.BroadcastChannel;
  afterEach(() => { global.BroadcastChannel = original; jest.resetModules(); });

  test('import tidak melempar error dan semua fungsi aman dipanggil', () => {
    delete global.BroadcastChannel;
    jest.isolateModules(() => {
      let mod;
      expect(() => { mod = require('./authSync'); }).not.toThrow();
      expect(() => mod.broadcastAuthChange('login')).not.toThrow();
      const cleanup = mod.listenForAuthChange();
      expect(typeof cleanup).toBe('function');
      expect(() => cleanup()).not.toThrow();
    });
  });

  test('dengan BroadcastChannel: pesan dikirim & listener bisa dilepas', () => {
    const instances = [];
    global.BroadcastChannel = class {
      constructor(name) { this.name = name; this.listeners = []; this.posted = []; instances.push(this); }
      postMessage(m) { this.posted.push(m); }
      addEventListener(_t, fn) { this.listeners.push(fn); }
      removeEventListener(_t, fn) { this.listeners = this.listeners.filter(l => l !== fn); }
    };
    jest.isolateModules(() => {
      const mod = require('./authSync');
      mod.broadcastAuthChange('logout');
      expect(instances).toHaveLength(1);
      expect(instances[0].posted).toEqual(['logout']);
      const cleanup = mod.listenForAuthChange();
      expect(instances[0].listeners).toHaveLength(1);
      cleanup();
      expect(instances[0].listeners).toHaveLength(0);
    });
  });
});
