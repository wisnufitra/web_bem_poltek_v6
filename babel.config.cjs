// Dipakai HANYA oleh Jest (babel-jest). Build aplikasi memakai Vite/esbuild.
module.exports = {
  presets: [
    ['@babel/preset-env', { targets: { node: 'current' } }],
    ['@babel/preset-react', { runtime: 'automatic' }],
    '@babel/preset-typescript',
  ],
};
