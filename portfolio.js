'use strict';
const root = document.documentElement;
const select = selector => document.querySelector(selector);
const language = select('#language');
const notebook = select('#loops');
const switches = select('.switches');
const buttons = Array.from(switches.querySelectorAll('button'));
const parts = Array.from(notebook.querySelectorAll('article'));
const diagram = select('#diagram');
let english = new URL(location.href).searchParams.get('lang') === 'en';

function renderLoop(key) {
  notebook.dataset.active = key;
  for (const button of buttons) button.setAttribute('aria-pressed',String(key === button.dataset.loop));
  for (const article of parts) article.hidden = article.id !== key+'-loop';
}
function translate() {
  root.lang = english ? 'en' : 'zh-CN';
  document.title = english ? 'Ruilin Wang · 王瑞麟' : '王瑞麟 · Ruilin Wang';
  language.setAttribute('aria-label',english ? '切换到中文' : 'View in English');
  switches.setAttribute('aria-label',english ? 'Research loops' : '研究循环');
  diagram.title=english ? 'Theory2Method interactive architecture (Chinese)' : 'Theory2Method 动态架构图';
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

// 按博客原图的实际高度展示，公式与推导说明共用主页的滚动区域。
const localFile=location.protocol==='file:';
window.addEventListener('message',event=>{
  if(event.source!==diagram.contentWindow || (event.origin!==location.origin && !(localFile && event.origin==='null')))return;
  const {kind,height}=event.data;
  if(kind==='t2m-size' && Number.isFinite(height) && height>200 && height<3600) {
    diagram.height=String(height);
  }
  if(kind==='t2m-dialog') diagram.scrollIntoView({block:'center',behavior:'instant'});
});
function measure(){
  diagram.contentWindow.postMessage({kind:'t2m-measure',available:innerHeight},localFile?'*':location.origin);
}
diagram.addEventListener('load',measure);
window.addEventListener('resize',measure);
measure();
switches.setAttribute('role','group');
renderLoop(linkedLoop()?.dataset.loop || 'theory');
translate();
language.hidden = switches.hidden = false;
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
window.addEventListener('hashchange',showLinkedLoop);
if (linkedLoop()) requestAnimationFrame(showLinkedLoop);
