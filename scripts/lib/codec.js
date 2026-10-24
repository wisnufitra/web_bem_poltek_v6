// Serialisasi nilai Firestore <-> JSON untuk cadangan/pemulihan. Dipisah dari skrip utama agar bisa diuji tanpa kredensial.
// `fs` = namespace admin.firestore (butuh Timestamp, GeoPoint, Bytes via Buffer, dan referensi dokumen).
const makeCodec = (fs, db) => {
  const encode = (v) => {
    if (v === null || v === undefined) return v === undefined ? { __t: 'undefined' } : null;
    if (Array.isArray(v)) return v.map(encode);
    if (typeof v === 'number') return Number.isFinite(v) ? v : { __t: 'number', v: String(v) };   // NaN / Infinity
    if (typeof v !== 'object') return v;
    if (v instanceof fs.Timestamp) return { __t: 'timestamp', s: v.seconds, n: v.nanoseconds };
    if (v instanceof fs.GeoPoint) return { __t: 'geopoint', lat: v.latitude, lng: v.longitude };
    if (Buffer.isBuffer(v) || v instanceof Uint8Array) return { __t: 'bytes', b64: Buffer.from(v).toString('base64') };
    if (v.path && v.firestore) return { __t: 'ref', path: v.path };
    const out = {};
    Object.keys(v).forEach((k) => { out[k] = encode(v[k]); });
    return out;
  };
  const decode = (v) => {
    if (v === null || typeof v !== 'object') return v;
    if (Array.isArray(v)) return v.map(decode);
    switch (v.__t) {
      case 'timestamp': return new fs.Timestamp(v.s, v.n);
      case 'geopoint': return new fs.GeoPoint(v.lat, v.lng);
      case 'bytes': return Buffer.from(v.b64, 'base64');
      case 'ref': return db.doc(v.path);
      case 'number': return Number(v.v);
      case 'undefined': return undefined;
      default: {
        const out = {};
        Object.keys(v).forEach((k) => { out[k] = decode(v[k]); });
        return out;
      }
    }
  };
  return { encode, decode };
};

module.exports = { makeCodec };
