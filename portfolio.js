'use strict';

const root = document.documentElement;
const select = (selector) => document.querySelector(selector);
const language = select('#language');
const motion = select('#motion');
const ribbon = select('.ribbon');
const orbit = select('#orbit');
const traveler = select('#traveler');
const notebook = select('#loops');
const switches = select('.switches');
const buttons = Array.from(switches.querySelectorAll('button'));
const parts = Array.from(notebook.querySelectorAll('article'));
const labels = Array.from(select('.flow').querySelectorAll('span'));
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

const stages = {
  theory: [
    ['理论变换', '检索定理', '推导规则', '核对假设', '补充推导依据'],
    ['Transform', 'Find results', 'Derive rule', 'Verify', 'Resolve missing premises']
  ],
  method: [
    ['计算规则', '选择路线', '编写程序', '检验效果', '改进求解方法'],
    ['Use rule', 'Plan solver', 'Implement', 'Test', 'Improve the solver']
  ],
  main: [
    ['理论推导', '算法设计', '运行反馈', '提出命题', '修订理论，重新推导'],
    ['Derive', 'Design', 'Observe', 'Conjecture', 'Revise the theory']
  ]
};

// 一族连续曲线表示两个局部循环。橙色标记沿贯穿二者的主循环运动。
const { sin, cos, PI } = Math;
function point(t, u) {
  return [
    300 + 222*sin(t) + 44*u*sin(2*t + 1.15) + 5*u*u*cos(5*t),
    199 - 61*sin(t) + 101*sin(2*t) + 48*u*cos(3*t + 1.43) + 4*u*u*cos(3*t)
  ];
}

function drawOrbit() {
  const bundle = document.createDocumentFragment();
  for (let strand = -24; strand <= 24; strand++) {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    const points = [];
    for (let i = 0; i < 336; i++) {
      const [x,y] = point(i*PI/168,strand/24);
      points.push(x.toFixed(2) + ',' + y.toFixed(2));
    }
    path.setAttribute('d','M' + points.join(' ') + 'Z');
    path.setAttribute('stroke-width', Math.abs(strand) === 24 ? '1.25' : '.95');
    path.setAttribute('stroke-opacity', (.91-Math.abs(strand)*.011).toFixed(2));
    bundle.append(path);
  }
  select('#lines').replaceChildren(bundle);
  const leaders = orbit.querySelectorAll('.pointer path');
  const heads = orbit.querySelectorAll('g[fill] circle');
  for (let i=0; i<2; i++) {
    const [x,y] = point(i ? .48 : -.48, i ? -.7 : -.8);
    leaders[i].setAttribute('d',(i ? 'M496 333H432L' : 'M104 65H168L')+x+' '+y);
    heads[i].setAttribute('cx',x);
    heads[i].setAttribute('cy',y);
  }
}

let moving = !reduced.matches;
let visible = false;
let time = .84;
let frame = 0;
let lastTime = null;
let english = new URL(location.href).searchParams.get('lang') === 'en';
function placeMarker() {
  const [x,y] = point(time,0);
  traveler.setAttribute('cx',x);
  traveler.setAttribute('cy',y);
}
function advance(now) {
  const dt = lastTime === null ? 0 : Math.min(now-lastTime,90);
  lastTime = now;
  const speed = Math.hypot(222*cos(time),202*cos(2*time)-61*cos(time));
  time = (time + dt*.083/speed) % (PI*2);
  placeMarker();
  frame = requestAnimationFrame(advance);
}
function syncMotion() {
  cancelAnimationFrame(frame);
  lastTime = null;
  motion.classList.toggle('playing',moving);
  const label = english ? (moving ? 'Pause animation' : 'Play animation') :
    (moving ? '暂停动画' : '播放动画');
  motion.setAttribute('aria-label',label);
  motion.title = label;
  if (visible && moving && !document.hidden) frame = requestAnimationFrame(advance);
}
function renderLoop(key) {
  notebook.dataset.active = key;
  for (const button of buttons) button.setAttribute('aria-pressed',String(key === button.dataset.loop));
  for (const article of parts) article.hidden = article.id !== key+'-loop';
  labels.forEach((label,i) => { label.textContent = stages[key][Number(english)][i]; });
  select('.flow').setAttribute('aria-label',stages[key][Number(english)].join(' → '));
}
function translate() {
  root.lang = english ? 'en' : 'zh-CN';
  document.title = english ? 'Ruilin Wang · 王瑞麟' : '王瑞麟 · Ruilin Wang';
  language.setAttribute('aria-label',english ? '切换到中文' : 'View in English');
  switches.setAttribute('aria-label',english ? 'Research loops' : '研究循环');
  renderLoop(notebook.dataset.active);
  syncMotion();
}
function linkedLoop() {
  return buttons.find(button => '#'+button.getAttribute('aria-controls') === location.hash);
}
function showLinkedLoop() {
  const button = linkedLoop();
  if (button) {
    renderLoop(button.dataset.loop);
    notebook.scrollIntoView({block:'start'});
    button.focus({preventScroll:true});
  }
}

drawOrbit();
placeMarker();
switches.setAttribute('role','group');
notebook.dataset.active = linkedLoop()?.dataset.loop || 'theory';
translate();
for (const el of [language, motion, switches, select('.flow')]) el.hidden = false;
motion.addEventListener('click', () => { moving = !moving; syncMotion(); });
reduced.addEventListener('change',event => { moving = !event.matches; syncMotion(); });
document.addEventListener('visibilitychange',syncMotion);
new IntersectionObserver(entries => {
  visible = entries[0].isIntersecting;
  syncMotion();
}).observe(ribbon);
language.addEventListener('click', () => {
  english = !english;
  const url = new URL(location.href);
  if (english) url.searchParams.set('lang','en');
  else url.searchParams.delete('lang');
  history.replaceState(null,'',url);
  translate();
});
for (const button of buttons) {
  button.addEventListener('click', () => {
    renderLoop(button.dataset.loop);
    history.replaceState(null,'','#'+button.getAttribute('aria-controls'));
  });
}
for (const link of ribbon.querySelectorAll('[data-go]')) {
  link.addEventListener('click',event => {
    if (event.ctrlKey || event.shiftKey || event.altKey || event.metaKey) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null,'',link.hash);
    showLinkedLoop();
  });
}
window.addEventListener('hashchange',showLinkedLoop);
if (linkedLoop()) requestAnimationFrame(showLinkedLoop);
