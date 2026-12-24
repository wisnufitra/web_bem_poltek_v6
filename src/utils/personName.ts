// Merapikan TAMPILAN nama orang (data tersimpan tidak diubah): "INDAH RAMADANI" / "ayu ghani utami" -> "Indah Ramadani" / "Ayu Ghani Utami".
// Nama campuran huruf besar-kecil dianggap sudah benar. Kata bertitik (gelar: "S.T.", "M.Si.") dibiarkan apa adanya.
export function tidyName(name: unknown): string {
  const s = String(name == null ? '' : name).replace(/\s+/g, ' ').trim();
  if (!s) return '';
  const allUpper = s === s.toUpperCase() && s !== s.toLowerCase();
  const allLower = s === s.toLowerCase() && s !== s.toUpperCase();
  if (!allUpper && !allLower) return s;
  return s.split(' ').map((w) => (w.includes('.') ? w : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .replace(/(['-])([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase())).join(' ');
}
