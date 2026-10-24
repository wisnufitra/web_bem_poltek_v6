// Regresi: dulu `new BroadcastChannel()` dijalankan saat import -> di Safari < 15.4 seluruh app gagal dimuat.
describe('authSync tanpa BroadcastChannel', () => {
  const original = global.BroadcastChannel;
  afterEach(() => { global.BroadcastChannel = original; jest.resetModules(); });

  test('import tidak melempar error dan semua fungsi aman dipanggil', () => {
    delete global.BroadcastChannel;
    jest.isolateModules(() => {
      let mod;
      expect(() => { mod = require('./authSync'); }).not.toThrow();
      expect(() => mod.broadcastAuthChange('logout')).not.toThrow();
      const cleanup = mod.listenForAuthChange(() => {});
      expect(typeof cleanup).toBe('function');
      expect(() => cleanup()).not.toThrow();
    });
  });
});

describe('authSync dengan BroadcastChannel', () => {
  const original = global.BroadcastChannel;
  let instances;
  beforeEach(() => {
    instances = [];
    global.BroadcastChannel = class {
      constructor(name) { this.name = name; this.listeners = []; this.posted = []; instances.push(this); }
      postMessage(m) { this.posted.push(m); }
      addEventListener(_t, fn) { this.listeners.push(fn); }
      removeEventListener(_t, fn) { this.listeners = this.listeners.filter((l) => l !== fn); }
    };
  });
  afterEach(() => { global.BroadcastChannel = original; jest.resetModules(); });

  test('hanya logout yang disiarkan; login diabaikan (sesi login per-tab)', () => {
    jest.isolateModules(() => {
      const mod = require('./authSync');
      mod.broadcastAuthChange('login');
      expect(instances).toHaveLength(0);                 // tidak membuat kanal untuk login
      mod.broadcastAuthChange('logout');
      expect(instances).toHaveLength(1);
      expect(instances[0].posted).toEqual(['logout']);
    });
  });

  test('pesan logout dari tab lain memanggil callback (tanpa reload paksa); pesan lain diabaikan; listener bisa dilepas', () => {
    jest.isolateModules(() => {
      const mod = require('./authSync');
      const onLogout = jest.fn();
      const cleanup = mod.listenForAuthChange(onLogout);
      expect(instances[0].listeners).toHaveLength(1);
      instances[0].listeners[0]({ data: 'login' });
      instances[0].listeners[0]({ data: 'apa-saja' });
      expect(onLogout).not.toHaveBeenCalled();
      instances[0].listeners[0]({ data: 'logout' });
      expect(onLogout).toHaveBeenCalledTimes(1);
      cleanup();
      expect(instances[0].listeners).toHaveLength(0);
    });
  });

  test('tanpa callback, tidak memasang listener', () => {
    jest.isolateModules(() => {
      const mod = require('./authSync');
      const cleanup = mod.listenForAuthChange();
      expect(typeof cleanup).toBe('function');
      expect(instances.length === 0 || instances[0].listeners.length === 0).toBe(true);
    });
  });
});
