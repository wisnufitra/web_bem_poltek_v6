import React, { useMemo } from 'react';
import { Vote, BookOpen, Briefcase } from 'lucide-react';
import { useI18n } from '../../i18n/I18nProvider';
import InlineCss from '../common/InlineCss';

// Hiasan latar halaman masuk untuk layar lebar (disembunyikan di bawah 1100 px lewat CSS): kartu layanan berbahan kaca yang
// melayang pelan di kiri, dan cincin orbit atom yang tipis di kanan. Murni dekoratif (aria-hidden, tidak menangkap klik, tanpa
// gambar yang diunduh). Pengguna yang memilih "kurangi gerakan" mendapat gambar diam.

const ORBITS = [
  { angle: 0, dur: 16, color: '#2563eb', begin: 0 },
  { angle: 60, dur: 20, color: '#f59e0b', begin: -7 },
  { angle: 120, dur: 24, color: '#0ea5e9', begin: -13 },
];
const PATH = 'M 40 250 a 210 74 0 1 0 420 0 a 210 74 0 1 0 -420 0';
// Butir inti (proton/neutron): posisi relatif terhadap pusat (250,250)
const NUCLEONS = [[-9, -8, '#1d4ed8'], [9, -6, '#f59e0b'], [0, 9, '#3b82f6'], [-12, 7, '#f59e0b'], [12, 8, '#1d4ed8'], [0, -2, '#60a5fa']];

export const SCENE_CSS = `
    .has-scene { position: relative; overflow: hidden; }
    .has-scene > *:not(.login-backdrop) { position: relative; z-index: 1; }
    /* Hiasan latar untuk layar lebar (laptop/desktop); disembunyikan di layar sempit agar form tetap lega */
    .login-backdrop { display: none; position: absolute; top: 0; left: 0; right: 0; height: min(100%, 100vh); pointer-events: none; z-index: 0; }
    /* kartu Daftar lebih lebar (550 px): hiasan baru muat mulai 1280 px */
    @media (min-width: 1100px) and (max-width: 1279px) { .register-page .login-backdrop { display: none; } }
    @media (min-width: 1100px) { .login-backdrop { display: block; } }
    .login-orb { position: absolute; border-radius: 50%; filter: blur(60px); opacity: 0.55; animation: loginDrift 18s ease-in-out infinite alternate; }
    .orb-a { width: 380px; height: 380px; left: -80px; top: -60px; background: radial-gradient(circle, #bfdbfe, transparent 70%); }
    .orb-b { width: 420px; height: 420px; right: -100px; bottom: -80px; background: radial-gradient(circle, #fde68a, transparent 70%); animation-delay: -9s; }
    .scene-orbits { position: absolute; right: clamp(8px, 3vw, 80px); top: 50%; width: clamp(320px, 31vw, 500px); height: auto; transform: translateY(-50%); opacity: 0.95; }
    .orbit-spin { transform-origin: 250px 250px; animation: sceneSpin 90s linear infinite; }
    .orbit-core { transform-origin: 250px 250px; animation: scenePulse 5s ease-in-out infinite; }
    .scene-cards { position: absolute; left: clamp(24px, 5vw, 110px); top: 0; bottom: 0; width: clamp(220px, 19vw, 290px); display: flex; flex-direction: column; justify-content: center; gap: 20px; }
    .scene-card { display: flex; align-items: center; gap: 12px; padding: 14px 16px; border-radius: 16px; background: rgba(255,255,255,0.72); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); border: 1px solid rgba(226,232,240,0.9); box-shadow: 0 10px 30px -12px rgba(15,23,42,0.18); animation: sceneFloat 8s ease-in-out infinite alternate; }
    .scene-card.sc-2 { margin-left: 34px; animation-delay: -3s; }
    .scene-card.sc-3 { animation-delay: -6s; }
    .scene-card-icon { width: 40px; height: 40px; border-radius: 12px; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; }
    .scene-card-text { display: flex; flex-direction: column; min-width: 0; }
    .scene-card-text strong { font-size: 0.92rem; color: #0f172a; font-weight: 700; line-height: 1.25; }
    .scene-card-text small { font-size: 0.78rem; color: #64748b; line-height: 1.35; margin-top: 2px; }
    @keyframes loginDrift { from { transform: translate(0, 0) scale(1); } to { transform: translate(40px, 30px) scale(1.12); } }
    @keyframes sceneSpin { to { transform: rotate(360deg); } }
    @keyframes scenePulse { 0%, 100% { transform: scale(1); opacity: 0.8; } 50% { transform: scale(1.18); opacity: 1; } }
    @keyframes sceneFloat { from { transform: translateY(-7px); } to { transform: translateY(9px); } }
    @media (prefers-reduced-motion: reduce) { .login-orb, .orbit-spin, .orbit-core, .scene-card { animation: none; } }
`;

const CARDS = [
  { key: 'vote', icon: Vote, color: '#f59e0b' },
  { key: 'karya', icon: BookOpen, color: '#2563eb' },
  { key: 'layanan', icon: Briefcase, color: '#059669' },
];

const Orbits = ({ animate }) => (
  <svg className="scene-orbits" viewBox="0 0 500 500" role="presentation" focusable="false">
    <defs>
      <linearGradient id="orbitStroke" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#2563eb" stopOpacity="0.5" />
        <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0.18" />
      </linearGradient>
      <radialGradient id="orbitGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.45" />
        <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
      </radialGradient>
    </defs>
    <circle cx="250" cy="250" r="236" fill="none" stroke="#94a3b8" strokeOpacity="0.25" strokeWidth="1" strokeDasharray="2 7" />
    <circle cx="250" cy="250" r="150" fill="none" stroke="#94a3b8" strokeOpacity="0.2" strokeWidth="1" strokeDasharray="2 7" />
    <circle cx="250" cy="250" r="90" fill="url(#orbitGlow)" className="orbit-core" />
    <g className="orbit-spin">
      {ORBITS.map((o) => (
        <g key={o.angle} transform={`rotate(${o.angle} 250 250)`}>
          <path id={`so-${o.angle}`} d={PATH} fill="none" stroke="url(#orbitStroke)" strokeWidth="1.8" />
          <g transform={animate ? undefined : 'translate(40 250)'}>
            <circle r="13" fill={o.color} opacity="0.16" />
            <circle r="6.5" fill={o.color} />
            {animate ? <animateMotion dur={`${o.dur}s`} begin={`${o.begin}s`} repeatCount="indefinite"><mpath href={`#so-${o.angle}`} /></animateMotion> : null}
          </g>
        </g>
      ))}
    </g>
    <g transform="translate(250 250)">
      {NUCLEONS.map(([x, y, c], i) => <circle key={i} cx={x} cy={y} r="9" fill={c} stroke="#fff" strokeOpacity="0.55" strokeWidth="1.2" />)}
    </g>
  </svg>
);

const LoginScene = () => {
  const { t } = useI18n();
  const animate = useMemo(
    () => !(typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches),
    []
  );
  return (
    <div className="login-backdrop" aria-hidden="true">
      <InlineCss css={SCENE_CSS} />
      <span className="login-orb orb-a" />
      <span className="login-orb orb-b" />
      <Orbits animate={animate} />
      <div className="scene-cards">
        {CARDS.map((c, i) => {
          const Icon = c.icon;
          return (
            <div key={c.key} className={`scene-card sc-${i + 1}`}>
              <span className="scene-card-icon" style={{ background: `${c.color}1a`, color: c.color }}><Icon size={20} /></span>
              <span className="scene-card-text">
                <strong>{t(`auth.login.scene.${c.key}.title`)}</strong>
                <small>{t(`auth.login.scene.${c.key}.desc`)}</small>
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default LoginScene;
