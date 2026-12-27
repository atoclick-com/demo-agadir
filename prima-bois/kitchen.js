// A kitchen made of CSS 3D boxes. 1 cm = 2 px, origin at the centre, y points down.
const PANEL = ['front', 'top', 'left', 'right'];
const CARCASS = ['back', 'top', 'bottom', 'left', 'right'];

const FINISHES = {
  pearl: { front: '#D9D5DE', upper: '#CDA876', grain: false },
  beech: { front: '#D79F61', upper: '#EFEBE6', grain: true },
  oak: { front: '#B88B55', upper: '#D9D5DE', grain: true },
  walnut: { front: '#6A4635', upper: '#CDA876', grain: true },
};

function box(mat, w, h, d, pos, away, faces = PANEL) {
  const el = document.createElement('div');
  el.className = `part m-${mat}`;
  const size = { front: [w, h], back: [w, h], left: [d, h], right: [d, h], top: [w, d], bottom: [w, d] };
  const turn = {
    front: `translateZ(${d / 2}px)`, back: `translateZ(${-d / 2}px)`,
    left: `rotateY(-90deg) translateZ(${w / 2}px)`, right: `rotateY(90deg) translateZ(${w / 2}px)`,
    top: `rotateX(90deg) translateZ(${h / 2}px)`, bottom: `rotateX(-90deg) translateZ(${h / 2}px)`,
  };
  el.append(...faces.map(f => {
    const face = document.createElement('div');
    const [fw, fh] = size[f];
    face.className = `face f-${f}`;
    face.style.cssText = `width:${fw}px;height:${fh}px;left:${-fw / 2}px;top:${-fh / 2}px;transform:${turn[f]}`;
    return face;
  }));
  return { el, pos, away };
}

function kitchenParts(widthCm, uppers) {
  const count = widthCm / 60, W = widthCm * 2;
  const parts = [
    box('plinth', W, 16, 100, [0, 205, 0], [0, 45, 0]),
    box('splash', W, 102, 4, [0, -22, -58], [0, -10, -130]),
    box('top', W + 6, 8, 126, [0, 33, 4], [0, -62, 40]),
  ];
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) / 2) * 120, dx = x * 0.32;
    parts.push(box('carcass', 118, 160, 112, [x, 117, 0], [dx, 10, 0], CARCASS));
    if (i % 3 === 0) {
      parts.push({ ...box('carcass', 104, 34, 96, [x, 64, 6], [dx, 0, 130], ['back', 'bottom', 'left', 'right']), drawer: i === 0 });
      [0, 1, 2].forEach(k => parts.push({
        ...box('front', 116, 50, 4, [x, 64 + k * 53.3, 58], [dx, k * 10 - 10, 200 + k * 25]), drawer: i === 0 && k === 0 }));
    } else {
      parts.push(box('front', 116, 157, 4, [x, 117, 58], [dx, 0, 170 + i * 25]));
    }
    if (uppers) {
      parts.push(box('carcass', 118, 140, 68, [x, -143, -22], [dx, -45, 0], CARCASS));
      parts.push(box('wood', 116, 138, 4, [x, -143, 14], [dx, -45, 150 + i * 20]));
    }
  }
  return parts;
}

function createKitchen(view, { widthCm = 240, uppers = true, finish = 'pearl', drop = false } = {}) {
  const scene = document.createElement('div');
  scene.className = 'scene';
  const { front, upper, grain } = FINISHES[finish];
  scene.style.setProperty('--front', front);
  scene.style.setProperty('--front-tex', grain ? 'var(--grain)' : 'none');
  scene.style.setProperty('--upper', upper);

  const parts = kitchenParts(widthCm, uppers);
  parts.forEach((p, i) => {
    if (drop) { p.el.classList.add('drop'); p.el.style.animationDelay = `${i * 18}ms`; }
    scene.append(p.el);
  });

  const W = widthCm * 2;
  scene.insertAdjacentHTML('beforeend',
    `<div class="dim dim-w" style="width:${W}px;left:${-W / 2}px;top:0;transform:translate3d(0,228px,60px)"><span>${widthCm} cm</span></div>
     <div class="dim dim-h" style="height:426px;top:-213px;left:0;transform:translate3d(${W / 2 + 18}px,0,60px)"><span>213 cm</span></div>`);
  view.replaceChildren(scene);

  // explode 0..1, drawer 0..1, yaw in degrees
  function pose({ explode = 0, drawer = 0, yaw = -30, pitch = -14, zoom = 1 }) {
    const fit = Math.min(view.clientWidth / (W * 1.35), view.clientHeight / 620, 1.5) * zoom;
    scene.style.transform = `scale(${fit}) rotateX(${pitch}deg) rotateY(${yaw}deg)`;
    parts.forEach((p, i) => {
      // later parts travel later, so the unit assembles piece by piece
      const lag = i / parts.length * 0.45;
      const t = Math.min(1, Math.max(0, (explode - (0.45 - lag)) / 0.55));
      const e = t * t * (3 - 2 * t);
      const [x, y, z] = p.pos.map((v, a) => v + p.away[a] * e);
      p.el.style.transform = `translate3d(${x}px,${y}px,${z + (p.drawer ? drawer * 70 : 0)}px)`;
    });
  }
  return { scene, pose };
}

// Wood grain drawn once, then reused as a CSS background over any wood colour.
function makeGrain(horizontal) {
  const c = document.createElement('canvas');
  c.width = horizontal ? 900 : 300;
  c.height = 300;
  const g = c.getContext('2d');
  const len = horizontal ? 900 : 300;
  for (let i = 0; i < 110; i++) {
    const at = i / 110 * 300, wave = 2 + (i * 7) % 5, phase = Math.sin(i * 0.21) * 2;
    g.beginPath();
    for (let s = 0; s <= len; s += 10) {
      // whole number of periods, so the tile repeats without a seam
      const o = at + Math.sin(s / len * Math.PI * 2 + phase) * wave;
      horizontal ? g.lineTo(s, o) : g.lineTo(o, s);
    }
    g.strokeStyle = `rgba(60,28,8,${0.04 + (i * 37 % 11) / 75})`;
    g.lineWidth = 0.6 + (i * 13 % 7) / 4;
    g.stroke();
  }
  return `url(${c.toDataURL()})`;
}
