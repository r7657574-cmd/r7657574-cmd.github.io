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

// 图中的理论图谱节点与正文矩阵共用一个入口。
const localFile=location.protocol==='file:';
window.addEventListener('message',event=>{
  if(event.source!==diagram.contentWindow || (event.origin!==location.origin && !(localFile && event.origin==='null')))return;
  const {kind,height}=event.data;
  if(kind==='t2m-size' && Number.isFinite(height) && height>200 && height<3600) {
    diagram.height=String(height);
  }
  if(kind==='t2m-matrix') {
    if(location.hash!=='#matrix')history.pushState(null,'','#matrix');
    select('#atlas-title').focus({preventScroll:true});
    select('#matrix').scrollIntoView({block:'start'});
  }
});
function measure(){
  diagram.contentWindow.postMessage({kind:'t2m-measure'},localFile?'*':location.origin);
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

function setupAtlas(data) {
  const figure=select('#matrix'), grid=select('#atlas-grid'), ctx=grid.getContext('2d');
  const tabs=Array.from(figure.querySelectorAll('[data-matrix]'));
  const layer=select('#atlas-layer'), row=select('#atlas-row'), col=select('#atlas-col');
  const desc=select('#atlas-description'), value=select('#atlas-value'), path=select('#atlas-path');
  const loc=(zh,en)=>english?en:zh;
  const fmt=x=>x.toLocaleString('en-US');
  const palette=['#f1f2f4','#dce8f9','#c4d7f4','#a7c0eb','#80a2de','#6486cd','#4d70bd','#415fb0','#2d4993','#152e70'];
  const chosen={paths:[6,4],fields:[13,19],math:[4,12]};
  let mode='paths', relation=0, route=0, matrix, names, n, max, offset, step;
  const list=(el,labels,index)=>{
    el.replaceChildren(...labels.map((s,k)=>new Option(s,String(k))));
    el.selectedIndex=index;
  };
  function configure(){
    const current=data[mode];
    const [r,c]=chosen[mode];
    const math=mode==='math', paths=mode==='paths';
    names=current.names.map(pair=>math?pair:pair[Number(english)]);
    n=names.length;
    matrix=new Uint32Array(n*n);
    for(const tab of tabs)tab.setAttribute('aria-pressed',String(tab.dataset.matrix===mode));
    select('#atlas-filter').hidden=!math;
    let axes;
    if(paths) {
      for(const [cell,records] of Object.entries(current.routes))matrix[cell]=records.length;
      const total=matrix.reduce((a,b)=>a+b,0);
      desc.textContent=loc('图谱记录了 '+fmt(total)+' 条跨领域检索路径。每条路径从一个领域的问题出发，经由通用原理，找到另一个领域中可借鉴的求法。应用时仍需核对定理的假设。',
        'The graph records '+fmt(total)+' search paths. Each links a problem to a method in another field through a general principle. Applying the method requires checking the assumptions. Path labels are in Chinese.');
      axes=loc(['行 · 出发领域','列 · 目标领域'],['Row · From','Column · To']);
    }else if(math) {
      list(layer,current.layers.map(x=>x.label[Number(english)]),relation);
      const pairs=current.layers[relation].pairs;
      for(let i=0;i<pairs.length;i+=2)matrix[pairs[i]]=pairs[i+1];
      desc.textContent=loc('矩阵按 '+n+' 个数学主题整理。每格只统计所选关系下两个主题之间的记录，同一条推导可能涉及多个主题。',
        'Each cell counts records of the selected relation between two of '+n+' topics. One derivation may involve several topics. Topic names are in Chinese.');
      axes=loc(['行 · 主题','列 · 关联主题'],['Row · Topic','Column · Related topic']);
    }else{
      for(const [i,j,x] of current.cells)matrix[i*n+j]=x;
      desc.textContent=loc('OpenAlex 样本中有 '+fmt(current.assigned)+' 篇文献标有主学科。每格统计其中同时带有列学科其他主题的篇数，对角线表示同一学科内的主题交叉。',
        'The OpenAlex sample includes '+fmt(current.assigned)+' works with a primary field. Columns show fields attached to additional topics. Diagonal entries count other topics in the same field.');
      axes=loc(['行 · 主学科','列 · 其他分类'],['Row · Primary field','Column · Other field']);
    }
    max=matrix.reduce((a,b)=>Math.max(a,b),0);
    select('#atlas-order').textContent=n+' × '+n;
    select('#atlas-max').textContent=fmt(max);
    select('#atlas-row-name').textContent=axes[0];
    select('#atlas-col-name').textContent=axes[1];
    grid.setAttribute('aria-describedby',english?'atlas-use-en':'atlas-use');
    const options=names.map((s,k)=>String(k+1).padStart(2,'0')+'  '+s);
    list(row,options,r);
    list(col,options,c);
    show();
  }
  function paint(){
    const w=grid.clientWidth;
    if(!w)return;
    const [r,c]=chosen[mode], dpr=Math.max(2,window.devicePixelRatio);
    const labelled=mode==='paths';
    grid.width=grid.height=Math.round(w*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    offset=labelled?Math.min(90,.223*w):Math.min(.105*w,42);
    step=(w-offset-4)/n;
    const gap=n>100?0:n===26?1:Math.min(3,step/11);
    const shade=x=>x?Math.max(1,Math.round(9*Math.log1p(x)/Math.log1p(max))):0;
    const at=i=>Math.round((offset+i*step)*dpr)/dpr;
    for(let i=0;i<n;i++)for(let j=0;j<n;j++){
      ctx.fillStyle=palette[shade(matrix[i*n+j])];
      ctx.fillRect(at(j)+gap/2,at(i)+gap/2,at(j+1)-at(j)-gap,at(i+1)-at(i)-gap);
    }
    const label=(i,vertical)=>{
      const picked=i===(vertical?c:r);
      const skip=mode==='math'?32:mode==='fields'?(w>395?2:5):1;
      if(!picked && (i%skip!==0||Math.abs(i-(vertical?c:r))*step<19))return;
      const str=labelled?data.paths.names[i][english?3:2]:String(i+1).padStart(2,'0');
      ctx.save();
      ctx.fillStyle=picked?'#a9431c':'#505b70';
      ctx.textBaseline='middle';
      ctx.font=(picked?'600 ':'400 ')+(labelled?Math.min(13.5,Math.max(10,w*.032)):11)+'px Arial,"Microsoft YaHei",sans-serif';
      if(vertical){
        ctx.translate(at(i+.5),offset-7);
        ctx.rotate(labelled?-Math.PI/2:0);
        ctx.textAlign=labelled?'left':'center';
        ctx.fillText(str,0,0,offset-9);
      }else{
        ctx.textAlign='right';
        ctx.fillText(str,offset-7,at(i+.5),offset-9);
      }
      ctx.restore();
    };
    for(let i=0;i<n;i++){label(i,false);label(i,true);}
    const x=at(c+.5),y=at(r+.5);
    ctx.strokeStyle='#bf5023';ctx.lineWidth=1;
    ctx.beginPath();ctx.moveTo(x,offset-3);ctx.lineTo(x,at(r));ctx.moveTo(offset-3,y);ctx.lineTo(at(c),y);ctx.stroke();
    const side=Math.max(6,step-gap+1);
    ctx.strokeStyle='#fff';ctx.lineWidth=4;ctx.strokeRect(x-side/2,y-side/2,side,side);
    ctx.strokeStyle='#bf5023';ctx.lineWidth=2;ctx.strokeRect(x-side/2,y-side/2,side,side);
  }
  function show(){
    const [r,c]=chosen[mode],key=r*n+c,count=matrix[key];
    row.selectedIndex=r;col.selectedIndex=c;
    const unit=loc({paths:'条路径',fields:'篇文献',math:'条记录'},{paths:'paths',fields:'works',math:'records'})[mode];
    const fact=names[r]+(mode==='math'&&relation===2?' ↔ ':' → ')+names[c]+'　'+fmt(count)+' '+(english&&count===1?unit.slice(0,-1):unit);
    value.textContent=fact;
    grid.setAttribute('aria-label',fact);
    path.replaceChildren();
    if(mode==='paths'&&count){
      const records=data.paths.routes[key],trace=document.createElement('span');
      const next=document.createElement('button');
      next.type='button';
      function describe(){
        trace.textContent=records[route].map(id=>data.paths.titles[id]).join('　→　');
        next.textContent=loc('下一条路径','Next path')+'　'+(route+1)+' / '+records.length+'　→';
      }
      describe();
      path.append(trace);
      if(count>1){
        next.addEventListener('click',()=>{route=(route+1)%count;describe();});
        path.append(next);
      }
    }
    paint();
  }
  function pick(r,c){
    if(r<0||c<0||r>=n||c>=n)return;
    chosen[mode]=[r,c];route=0;show();
  }
  for(const tab of tabs)tab.addEventListener('click',()=>{
    mode=tab.dataset.matrix;route=0;configure();
  });
  layer.addEventListener('change',()=>{relation=layer.selectedIndex;configure();});
  for(const el of [row,col])el.addEventListener('change',()=>pick(row.selectedIndex,col.selectedIndex));
  grid.addEventListener('click',e=>{
    const rect=grid.getBoundingClientRect();
    pick(Math.floor((e.clientY-rect.top-offset)/step),Math.floor((e.clientX-rect.left-offset)/step));
  });
  grid.addEventListener('keydown',e=>{
    const delta={ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowDown:[1,0],ArrowUp:[-1,0]}[e.key];
    if(!delta)return;
    e.preventDefault();pick(chosen[mode][0]+delta[0],chosen[mode][1]+delta[1]);
  });
  figure.hidden=false;
  configure();
  new ResizeObserver(paint).observe(grid);
  language.addEventListener('click',configure);
  if(location.hash==='#matrix')requestAnimationFrame(()=>figure.scrollIntoView({block:'start'}));
}
if(typeof atlasData!=='undefined')setupAtlas(atlasData);
