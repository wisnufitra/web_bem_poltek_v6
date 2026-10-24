// Uji putaran-penuh (encode -> JSON -> decode) untuk codec cadangan, tanpa kredensial/jaringan:  node scripts/codec.test.js
const assert = require('assert');
const { makeCodec } = require('./lib/codec');

class Timestamp { constructor(s, n) { this.seconds = s; this.nanoseconds = n; } }
class GeoPoint { constructor(la, ln) { this.latitude = la; this.longitude = ln; } }
const fakeFs = { Timestamp, GeoPoint };
const fakeDb = { doc: (p) => ({ path: p, firestore: {} }) };
const { encode, decode } = makeCodec(fakeFs, fakeDb);

const original = {
  nama: 'Budi', umur: 21, aktif: true, kosong: null,
  waktu: new Timestamp(1700000000, 123000000),
  lokasi: new GeoPoint(-6.2, 106.8),
  tag: ['a', 'b', { dalam: new Timestamp(1, 2) }],
  ref: { path: 'users/abc', firestore: {} },
  biner: Buffer.from([1, 2, 3, 255]),
  bersarang: { a: { b: { c: 1 } } },
  nan: NaN,
};
const json = JSON.stringify(encode(original));
const back = decode(JSON.parse(json));

assert.strictEqual(back.nama, 'Budi');
assert.strictEqual(back.umur, 21);
assert.strictEqual(back.kosong, null);
assert.ok(back.waktu instanceof Timestamp && back.waktu.seconds === 1700000000 && back.waktu.nanoseconds === 123000000);
assert.ok(back.lokasi instanceof GeoPoint && back.lokasi.latitude === -6.2);
assert.ok(back.tag[2].dalam instanceof Timestamp);
assert.strictEqual(back.ref.path, 'users/abc');
assert.deepStrictEqual([...back.biner], [1, 2, 3, 255]);
assert.strictEqual(back.bersarang.a.b.c, 1);
assert.ok(Number.isNaN(back.nan));
console.log('codec cadangan: semua pemeriksaan lulus');
