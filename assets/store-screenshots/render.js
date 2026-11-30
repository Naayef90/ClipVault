// Google Play phone screenshots (1080×1920, 9:16) for Snippy.
//   node assets/store-screenshots/render.js
// Sources in ./src are real app captures made with sample (demo) snippets —
// never capture personal data for the store.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const SRC = path.join(__dirname, 'src');
const W = 1080, H = 1920;

const img = f => 'data:image/png;base64,' + fs.readFileSync(path.join(SRC, f)).toString('base64');

const SHOTS = [
  { out: '1-snippets.png', title: 'All your snippets,<br>one tap to copy', sub: 'Text, links, addresses, replies — ready when you are', phone: 'home.png' },
  { out: '2-organize.png', title: 'Pin, edit and<br>organize in a tap', sub: 'Favorites stay at the top', phone: 'expanded.png' },
  { out: '3-create.png', title: 'Save text, images<br>— or both', sub: 'Colors and categories keep things tidy', phone: 'form.png' },
  { out: '4-widgets.png', title: 'Copy straight from<br>your home screen', sub: '6 widget sizes, from 2×1 to 4×4', widget: 'widget.png' },
];

const CSS = `
*{margin:0;box-sizing:border-box}
body{width:${W}px;height:${H}px;overflow:hidden;font-family:'Segoe UI',Roboto,sans-serif;
  background:linear-gradient(160deg,#F3EDF7 0%,#EADDFF 55%,#D0BCFF 100%)}
.cap{position:absolute;top:110px;left:0;right:0;text-align:center;padding:0 70px}
.t{font-size:76px;line-height:1.12;font-weight:700;color:#21005D;letter-spacing:-1px}
.s{margin-top:26px;font-size:38px;color:#49454F}
.phone{position:absolute;left:50%;top:560px;transform:translateX(-50%);width:760px;
  border-radius:64px;padding:18px;background:#1D1B20;box-shadow:0 40px 90px rgba(33,0,93,.28)}
.phone img{display:block;width:100%;border-radius:48px}
.home{position:absolute;left:50%;top:600px;transform:translateX(-50%);width:880px;height:1180px;border-radius:64px;
  background:linear-gradient(180deg,#6750A4,#4F378B);box-shadow:0 40px 90px rgba(33,0,93,.28);overflow:hidden}
.home .w{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:640px;
  clip-path:inset(20px 30px 26px 24px round 76px)}
.dock{position:absolute;bottom:56px;left:0;right:0;display:flex;justify-content:center;gap:56px}
.dock i{width:104px;height:104px;border-radius:32px;background:rgba(255,255,255,.22)}`;

for (const s of SHOTS) {
  const body = s.phone
    ? `<div class="phone"><img src="${img(s.phone)}"></div>`
    : `<div class="home"><img class="w" src="${img(s.widget)}"><div class="dock"><i></i><i></i><i></i><i></i></div></div>`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>
    <div class="cap"><div class="t">${s.title}</div><div class="s">${s.sub}</div></div>${body}</body></html>`;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'snippy-shot-'));
  const file = path.join(tmp, 's.html');
  fs.writeFileSync(file, html);
  const out = path.join(__dirname, s.out);
  execFileSync(EDGE, ['--headless=new', '--disable-gpu', '--hide-scrollbars',
    `--window-size=${W},${H}`, `--screenshot=${out}`, 'file:///' + file.replace(/\\/g, '/')], { stdio: 'ignore' });
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log('wrote', s.out);
}
