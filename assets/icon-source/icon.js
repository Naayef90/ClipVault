// ClipVault launcher icon — single source of truth.
// Renders every icon size with headless Microsoft Edge:
//   node assets/icon-source/icon.js
// Design: Material 3 baseline palette (seed #6750A4) on the 108dp adaptive-icon
// canvas; everything important sits inside the 66dp safe zone.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';

const C = {
  bgTop: '#7F67BE',
  bgBottom: '#5B4397',
  board: '#EADDFF',     // primaryContainer
  ink: '#21005D',       // onPrimaryContainer
  primary: '#6750A4',
};

const defs = `
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${C.bgTop}"/>
      <stop offset="1" stop-color="${C.bgBottom}"/>
    </linearGradient>
    <mask id="mono">
      <rect x="35" y="31" width="38" height="48" rx="7" fill="#fff"/>
      <rect x="44" y="26" width="20" height="10" rx="4" fill="#fff"/>
      <rect x="50" y="28.5" width="8" height="3" rx="1.5" fill="#000"/>
      <rect x="41" y="44" width="26" height="6" rx="3" fill="#000"/>
      <rect x="41" y="54" width="26" height="6" rx="3" fill="#000"/>
      <rect x="41" y="64" width="17" height="6" rx="3" fill="#000"/>
    </mask>
  </defs>`;

const background = `<rect width="108" height="108" fill="url(#bg)"/>`;

const foreground = `
  <rect x="35" y="33" width="38" height="48" rx="7" fill="${C.ink}" opacity="0.22"/>
  <rect x="35" y="31" width="38" height="48" rx="7" fill="${C.board}"/>
  <rect x="44" y="26" width="20" height="10" rx="4" fill="${C.ink}"/>
  <rect x="50" y="28.5" width="8" height="3" rx="1.5" fill="${C.board}"/>
  <rect x="41" y="44" width="26" height="6" rx="3" fill="${C.primary}"/>
  <rect x="41" y="54" width="26" height="6" rx="3" fill="${C.primary}" opacity="0.7"/>
  <rect x="41" y="64" width="17" height="6" rx="3" fill="${C.primary}" opacity="0.45"/>`;

const monochrome = `<rect width="108" height="108" fill="#fff" mask="url(#mono)"/>`;

/** `crop` zooms the 108dp canvas to the 72dp visible area for legacy/full icons. */
function svg(body, { crop = false, round = false } = {}) {
  const vb = crop ? '18 18 72 72' : '0 0 108 108';
  const clip = round
    ? `<clipPath id="r"><circle cx="54" cy="54" r="36"/></clipPath>`
    : '';
  const wrapped = round ? `<g clip-path="url(#r)">${body}</g>` : body;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}">${defs}<defs>${clip}</defs>${wrapped}</svg>`;
}

function render(svgText, size, outFile) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'clipvault-icon-'));
  const html = path.join(tmp, 'icon.html');
  fs.writeFileSync(html, `<!doctype html><html><body style="margin:0;background:transparent">
    <div style="width:${size}px;height:${size}px">${svgText.replace('<svg ', `<svg width="${size}" height="${size}" `)}</div>
  </body></html>`);
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  execFileSync(EDGE, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars',
    '--default-background-color=00000000',
    `--window-size=${size},${size}`,
    `--screenshot=${outFile}`,
    'file:///' + html.replace(/\\/g, '/'),
  ], { stdio: 'ignore' });
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log('wrote', path.relative(ROOT, outFile), `${size}px`);
}

const full = background + foreground;
const RES = path.join(ROOT, 'android', 'app', 'src', 'main', 'res');
const DENSITIES = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };

// Expo / store assets
render(svg(full, { crop: true }), 1024, path.join(ROOT, 'assets', 'icon.png'));
render(svg(foreground), 1024, path.join(ROOT, 'assets', 'adaptive-icon.png'));
render(svg(monochrome), 1024, path.join(ROOT, 'assets', 'adaptive-icon-monochrome.png'));
render(svg(full, { crop: true }), 512, path.join(ROOT, 'assets', 'play-store-icon-512.png'));

// Android launcher mipmaps
for (const [d, scale] of Object.entries(DENSITIES)) {
  const dir = path.join(RES, `mipmap-${d}`);
  render(svg(full, { crop: true }), 48 * scale, path.join(dir, 'ic_launcher.png'));
  render(svg(full, { crop: true, round: true }), 48 * scale, path.join(dir, 'ic_launcher_round.png'));
  render(svg(foreground), 108 * scale, path.join(dir, 'ic_launcher_foreground.png'));
  render(svg(monochrome), 108 * scale, path.join(dir, 'ic_launcher_monochrome.png'));
}
