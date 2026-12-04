// Widget-picker preview images for every Snippy widget size.
//   node assets/widget-previews/render.js
// Writes assets/widget-previews/*.png and copies them into
// android/app/src/main/res/drawable-nodpi/ (what the provider XML references).
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const CELL = 180; // px per home-screen cell in the preview

const WIDGETS = [
  { name: 'minisnippetwidget',   w: 2, h: 1, variant: 'strip' },
  { name: 'slimsnippetwidget',   w: 3, h: 1, variant: 'strip' },
  { name: 'squaresnippetwidget', w: 2, h: 2, variant: 'list'  },
  { name: 'snippetwidget',       w: 3, h: 2, variant: 'list'  },
  { name: 'widesnippetwidget',   w: 4, h: 2, variant: 'list'  },
  { name: 'largesnippetwidget',  w: 4, h: 4, variant: 'list'  },
];

const SAMPLES = [
  { title: 'Email signature', sub: 'Best regards, Alex', color: '#7C6FF7', pinned: true },
  { title: 'Home address',    sub: '12 Garden Street, Apt 4', color: '#3DB88B' },
  { title: 'Wi-Fi name',      sub: 'Home-Network-5G', color: '#5B8DEF' },
  { title: 'Meeting link',    sub: 'meet.example.com/team', color: '#F5A623' },
  { title: 'Order reply',     sub: 'Thanks for your order!', color: '#E87DBF' },
  { title: 'Bank reference',  sub: 'Invoice #2045', color: '#59C4A8' },
  { title: 'Support hours',   sub: 'Sun–Thu, 9am–5pm', color: '#F07C3E' },
  { title: 'Gate code',       sub: 'Ask reception', color: '#B688F5' },
];

const ico = (d, color, s) =>
  `<svg width="${s}" height="${s}" viewBox="0 0 24 24"><path fill="${color}" d="${d}"/></svg>`;
const COPY = 'M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z';
const PIN = 'M16 9V4h1c.55 0 1-.45 1-1s-.45-1-1-1H7c-.55 0-1 .45-1 1s.45 1 1 1h1v5c0 1.66-1.34 3-3 3v2h5.97v7l1 1 1-1v-7H19v-2c-1.66 0-3-1.34-3-3z';
const OPEN = 'M19 19H5V5h7V3H5c-1.11 0-2 .9-2 2v14c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2v-7h-2v7zM14 3v2h3.59l-9.83 9.83 1.41 1.41L19 6.41V10h2V3h-7z';
const CLIP = 'M19 3h-4.18C14.4 1.84 13.3 1 12 1s-2.4.84-2.82 2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 0c.55 0 1 .45 1 1s-.45 1-1 1-1-.45-1-1 .45-1 1-1zm7 16H5V5h2v3h10V5h2v14z';

function row(s, dense) {
  return `<div class="row ${dense ? 'dense' : ''}">
    <span class="dot" style="background:${s.color}"></span>
    <div class="txt"><div class="t"><span class="tt">${s.title}</span>${s.pinned ? ico(PIN, '#6750A4', 22) : ''}</div>
    ${dense ? '' : `<div class="s">${s.sub}</div>`}</div>
    <span class="copy">${ico(COPY, '#1D192B', 28)}</span></div>`;
}

function body(wd) {
  const W = wd.w * CELL, H = wd.h * CELL;
  if (wd.variant === 'strip') {
    const rows = SAMPLES.map(s => row(s, true)).join('');
    return { W, H, html: `<div class="w strip" style="width:${W}px;height:${H}px"><div class="list">${rows}</div><span class="open">${ico(OPEN, '#49454F', 30)}</span></div>` };
  }
  const header = wd.variant === 'list'
    ? `<div class="hd">${ico(CLIP, '#6750A4', 32)}<span>Snippy</span>${ico(OPEN, '#49454F', 30)}</div>` : '';
  const rows = SAMPLES.map(s => row(s, wd.variant !== 'list')).join('');
  return { W, H, html: `<div class="w" style="width:${W}px;height:${H}px">${header}<div class="list ${header ? '' : 'pt'}">${rows}</div></div>` };
}

const CSS = `
  *{box-sizing:border-box;margin:0}
  body{background:transparent;font-family:Roboto,'Segoe UI',sans-serif}
  .w{background:#F3EDF7;border-radius:44px;overflow:hidden;display:flex;flex-direction:column;padding-bottom:14px}
  .w.strip{flex-direction:row;align-items:stretch;padding:12px 8px 12px 14px}
  .w.strip .list{padding:0}
  .open{width:58px;display:flex;align-items:center;justify-content:center;flex-shrink:0}
  .hd{display:flex;align-items:center;gap:14px;padding:22px 22px 14px 28px;font-size:30px;font-weight:500;color:#1D1B20}
  .hd span{flex:1}
  .list{padding:0 14px;display:flex;flex-direction:column;gap:8px;overflow:hidden;flex:1}
  .list.pt{padding-top:14px}
  .row{display:flex;align-items:center;background:#FEF7FF;border-radius:30px;padding:18px 22px;gap:22px;flex-shrink:0}
  .row.dense{padding:12px 22px}
  .dot{width:18px;height:18px;border-radius:50%;flex-shrink:0}
  .txt{flex:1;min-width:0}
  .t{font-size:26px;font-weight:500;color:#1D1B20;display:flex;align-items:center;gap:6px;white-space:nowrap;overflow:hidden}
  .tt{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
  .s{font-size:22px;color:#49454F;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .copy{width:58px;height:58px;border-radius:50%;background:#E8DEF8;display:flex;align-items:center;justify-content:center;flex-shrink:0}`;

const outDir = __dirname;
const resDir = path.join(ROOT, 'android', 'app', 'src', 'main', 'res', 'drawable-nodpi');
fs.mkdirSync(resDir, { recursive: true });

for (const wd of WIDGETS) {
  const { W, H, html } = body(wd);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'clipvault-widget-'));
  const file = path.join(tmp, 'w.html');
  fs.writeFileSync(file, `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${html}</body></html>`);
  const out = path.join(outDir, `${wd.name}_preview.png`);
  execFileSync(EDGE, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars',
    '--default-background-color=00000000', `--window-size=${W},${H}`,
    `--screenshot=${out}`, 'file:///' + file.replace(/\\/g, '/'),
  ], { stdio: 'ignore' });
  fs.rmSync(tmp, { recursive: true, force: true });
  fs.copyFileSync(out, path.join(resDir, `${wd.name}_preview.png`));
  console.log('wrote', `${wd.name}_preview.png`, `${W}x${H}`);
}
