// ==========================================================
// Ryoya Terada Portfolio - main.js
//  1. ヘッダー：下スクロールで隠し、上スクロールで表示
//  2. 注釈付きの画像：点から解説へ引き出し線を描く（769px以上）
//  3. 作品の一覧（トップ・作品一覧）：劇場の暗転とカメラのパン（ホバーできる端末だけ）
//  4. トップの入場演出：ファインダー → 砂嵐の残る画面がフェードインして鮮明になる
// ==========================================================

document.documentElement.classList.add('js');

// ----------------------------------------------------------
// 1. ヘッダー
// ----------------------------------------------------------
const header = document.querySelector('.site-header');
let lastY = window.scrollY;

function updateHeader() {
  const y = window.scrollY;
  header.classList.toggle('is-hidden', y > lastY && y > 240);
  lastY = y;
}
updateHeader();
window.addEventListener('scroll', updateHeader, { passive: true });

// キーボード操作でヘッダー内にフォーカスが来たら必ず表示する
header.addEventListener('focusin', () => header.classList.remove('is-hidden'));

// ----------------------------------------------------------
// 2. 注釈付きの画像
// ----------------------------------------------------------
const SVG_NS = 'http://www.w3.org/2000/svg';
const wideScreen = window.matchMedia('(min-width: 769px)');

function drawLines(figure) {
  const svg = figure.querySelector('.annot__lines');
  svg.replaceChildren();

  if (!wideScreen.matches) {
    figure.classList.remove('has-lines');
    return;
  }
  figure.classList.add('has-lines');

  const box = figure.getBoundingClientRect();
  const flip = figure.classList.contains('annot--flip');
  const halo = figure.dataset.halo !== 'false'; // 暗い画像では白いふちを付けない

  figure.querySelectorAll('.annot__pt').forEach((pt, i) => {
    const key = pt.dataset.k;
    const card = figure.querySelector(`.annot__note[data-k="${key}"]`);
    const heading = card?.querySelector('h4');
    if (!heading) return;

    const a = pt.getBoundingClientRect();
    const c = card.getBoundingClientRect();
    const h = heading.getBoundingClientRect();
    const x1 = a.left + a.width / 2 - box.left;
    const y1 = a.top + a.height / 2 - box.top;
    // 解説カードの端（見出しの高さ）に向かう
    const x2 = (flip ? c.right : c.left) - box.left;
    const y2 = h.top + h.height / 2 - box.top;
    // 水平 → 垂直 → 水平と直角に折る。縦の線が重ならないよう、線ごとに折る位置を少しずらす
    const bend = 20 + i * 12;
    const xm = flip ? x2 + bend : x2 - bend;
    const points = `${x1},${y1} ${xm},${y1} ${xm},${y2} ${x2},${y2}`;

    const g = document.createElementNS(SVG_NS, 'g');
    g.dataset.k = key;
    if (halo) {
      const back = document.createElementNS(SVG_NS, 'polyline');
      back.setAttribute('points', points);
      back.setAttribute('class', 'halo');
      g.append(back);
    }
    const line = document.createElementNS(SVG_NS, 'polyline');
    line.setAttribute('points', points);
    line.setAttribute('class', 'line');
    g.append(line);
    svg.append(g);
  });
}

// 点か解説にマウスを乗せると、その線と解説だけを濃くする
function linkHover(figure) {
  const targets = figure.querySelectorAll('.annot__pt, .annot__note');
  targets.forEach((el) => {
    el.addEventListener('mouseenter', () => {
      figure.classList.add('is-focus');
      figure.querySelectorAll(`[data-k="${el.dataset.k}"]`).forEach((x) => x.classList.add('is-on'));
    });
    el.addEventListener('mouseleave', () => {
      figure.classList.remove('is-focus');
      figure.querySelectorAll('.is-on').forEach((x) => x.classList.remove('is-on'));
    });
  });
}

document.querySelectorAll('.annot').forEach((figure) => {
  linkHover(figure);
  const img = figure.querySelector('img');
  const redraw = () => drawLines(figure);
  if (img.complete) redraw(); else img.addEventListener('load', redraw);
  new ResizeObserver(redraw).observe(figure);
});
// 書体の読み込みで解説の位置が変わるため、読み込み後にも引き直す
document.fonts?.ready.then(() => document.querySelectorAll('.annot').forEach(drawLines));

// ----------------------------------------------------------
// 3. 作品の一覧：劇場の暗転とカメラのパン
// ----------------------------------------------------------
const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const PAN_SPEED = 150; // 1秒あたりに流れる距離（px）。ゆっくり全体を見渡せる速さ
const PAN_MIN = 8;     // 短いページでも、せかせかしないよう最低8秒かける
const PAN_MAX = 14;    // 長いページでも、最大14秒で下まで着く
const PAN_DELAY = 300; // 通り過ぎただけで動き出さないよう、少し待つ（ms）
// ほぼ一定の速さで流し、最初と最後の4%だけやわらかく動き出して止まる
// （始まりと終わりを大きくゆるめると、そのぶん途中で加速して見にくくなるため）
const PAN_EASE = CSS.supports('transition-timing-function', 'linear(0, 1)')
  ? 'linear(0, 0.01 4%, 0.99 96%, 1)'
  : 'cubic-bezier(.3, .1, .7, .9)';

document.querySelectorAll('[data-pan-list]').forEach((workList) => {
  if (!canHover) return;
  workList.querySelectorAll('[data-pan-item]').forEach((row) => {
    const frame = row.querySelector('[data-pan]');
    const img = frame?.querySelector('img:not(.pan-cover)');

    const start = () => {
      workList.classList.add('is-dimmed');
      row.classList.add('is-active');
      if (!img || reduceMotion) return;
      const distance = img.offsetHeight - frame.clientHeight;
      if (distance <= 0) return;
      frame.classList.add('is-panning');
      const duration = Math.min(PAN_MAX, Math.max(PAN_MIN, distance / PAN_SPEED));
      img.style.transition = `transform ${duration}s ${PAN_EASE} ${PAN_DELAY}ms`;
      img.style.transform = `translateY(${-distance}px)`;
    };
    const stop = () => {
      workList.classList.remove('is-dimmed');
      row.classList.remove('is-active');
      if (!img) return;
      frame.classList.remove('is-panning');
      img.style.transition = 'transform .7s cubic-bezier(.22, .61, .36, 1)';
      img.style.transform = 'translateY(0)';
    };

    row.addEventListener('mouseenter', start);
    row.addEventListener('mouseleave', stop);
    // キーボードで作品を選んだときも同じ動きにする
    row.addEventListener('focusin', start);
    row.addEventListener('focusout', (e) => { if (!row.contains(e.relatedTarget)) stop(); });
  });
});

// ----------------------------------------------------------
// 4. トップの入場演出
//  ・このタブで初めてトップを開いたときだけ（index.html の <head> で判定し、html に is-intro を付ける）
//  ・動きの時間はCSS（12. Intro）が持ち、ここでは砂嵐とタイムコードを描いて、終わったら片付ける
//  ・クリック、キー操作、スクロールでいつでも飛ばせる
// ----------------------------------------------------------
const INTRO_END = 2600; // 砂嵐が消えきるまで（ms）
const INTRO_FPS = 24;   // タイムコードと砂嵐を更新する速さ

function playIntro() {
  const root = document.documentElement;
  try { sessionStorage.setItem('introSeen', '1'); } catch (e) { /* 記録できなくても再生はする */ }

  const intro = document.createElement('div');
  intro.className = 'intro';
  intro.setAttribute('aria-hidden', 'true');
  intro.innerHTML = `
    <div class="intro__black"></div>
    <canvas class="intro__noise"></canvas>
    <div class="intro__hud">
      <span class="intro__corner intro__corner--tl"></span><span class="intro__corner intro__corner--tr"></span>
      <span class="intro__corner intro__corner--bl"></span><span class="intro__corner intro__corner--br"></span>
      <p class="intro__rec"><i></i>REC</p>
      <p class="intro__tc"><span>00:00:00:00</span><small>24 FPS</small></p>
      <div class="intro__slate"><p><span>SCENE 00</span><span>TAKE 1</span></p><p>PORTFOLIO — RYOYA TERADA</p></div>
      <p class="intro__hint">CLICK TO SKIP</p>
    </div>`;
  document.body.append(intro);
  // 黒い画面を演出側に引き継ぎ、ページのピント合わせを始める
  root.classList.add('is-intro-play');
  root.classList.remove('is-intro');

  // 砂嵐：画面の半分の解像度で数コマ分を先に作り、順番に映す（毎回作るより軽い）
  const canvas = intro.querySelector('.intro__noise');
  const ctx = canvas.getContext('2d');
  canvas.width = Math.ceil(window.innerWidth / 2);
  canvas.height = Math.ceil(window.innerHeight / 2);
  const frames = Array.from({ length: 6 }, () => {
    const img = ctx.createImageData(canvas.width, canvas.height);
    const px = new Uint32Array(img.data.buffer);
    for (let i = 0; i < px.length; i++) {
      const v = (Math.random() * 256) | 0;
      px[i] = 0xff000000 | (v << 16) | (v << 8) | v; // 灰色の粒（不透明）
    }
    return img;
  });

  const tc = intro.querySelector('.intro__tc span');
  const pad = (n) => String(n).padStart(2, '0');
  const start = performance.now();
  let lastFrame = -1;
  let raf = 0;
  let done = false;

  const tick = (now) => {
    const f = Math.floor(((now - start) / 1000) * INTRO_FPS);
    if (f !== lastFrame) {
      lastFrame = f;
      ctx.putImageData(frames[f % frames.length], 0, 0);
      tc.textContent = `00:00:${pad(Math.floor(f / INTRO_FPS))}:${pad(f % INTRO_FPS)}`;
    }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);

  const cleanup = () => {
    cancelAnimationFrame(raf);
    intro.remove();
    root.classList.remove('is-intro-play');
    removeEventListener('keydown', skip);
    removeEventListener('wheel', skip);
    removeEventListener('touchstart', skip);
  };
  const finish = () => {
    if (done) return;
    done = true;
    cleanup();
  };
  function skip() {
    if (done) return;
    done = true;
    clearTimeout(timer);
    root.classList.remove('is-intro-play'); // ぼかしをすぐ外す
    intro.classList.add('is-skipping');
    setTimeout(cleanup, 350);
  }

  const timer = setTimeout(finish, INTRO_END);
  intro.addEventListener('pointerdown', skip);
  addEventListener('keydown', skip);
  addEventListener('wheel', skip, { passive: true });
  addEventListener('touchstart', skip, { passive: true });
}

if (document.documentElement.classList.contains('is-intro')) playIntro();
