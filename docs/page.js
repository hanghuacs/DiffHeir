'use strict';
const $ = id => document.getElementById(id);
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const names = [...$('model').options].map(option => option.text);
const signed = x => (x > 0 ? '+' : '') + x.toFixed(2).replace('-', '−');
const pct = x => x.toFixed(1) + '%';

// 固定导航和折叠菜单。锚点本身也可在禁用脚本时跳转。
const menu = $('menu'), nav = $('nav');
function expand(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
}
menu.onclick = () => expand(!nav.classList.contains('open'));
document.addEventListener('click', e => { if (!menu.contains(e.target)) expand(false); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('open')) { expand(false); menu.focus(); }
});
const anchors = [...nav.querySelectorAll('a')];
const sections = anchors.map(a => document.querySelector(a.hash));
function current() {
  const cutoff = innerHeight * .35;
  const active = sections.findLastIndex(section => section.getBoundingClientRect().top < cutoff);
  anchors.forEach((a,i) => {
    if (i === active) a.setAttribute('aria-current', 'location');
    else a.removeAttribute('aria-current');
  });
}
addEventListener('scroll', current, {passive:true});
current();

// 复用粒子图的投影与倾角。轨迹背向观众时由球面遮挡，前景保留短尾迹。
function animateOrbit() {
  const art = document.querySelector('.art'), sky = $('sky'), ctx = sky.getContext('2d');
  if (!ctx) { $('motion').hidden = true; return; }
  const stage = document.querySelector('.stage'), toggle = $('motion');
  const tau = 2*Math.PI, rand = Math.random;
  const colors = ['#a0edff','#84b2ff','#dec4ff','#ffffff'];
  const motes = Array.from({length:590}, (_,i) => ({
    phase:rand()*tau, r:1.45+(rand()-.5)*(i%7===0 ? 1.04 : .33),
    speed:.15+rand()*.29, inclination:.252+(rand()-.5)*.16,
    size:.001+rand()**4*.006, color:colors[i%4], a:.24+rand()*.65,
    tilt:.48+(rand()-.5)*(i%7===0 ? .68 : .16)
  }));
  const dust = Array.from({length:280}, () => ({x:rand()*4.4-2.2, y:rand()*2.8-1.4, phase:rand()*tau}));
  let playing = !motion.matches, visible = false, frame = 0, last = 0, time = 0, tx=0, ty=0, x=0, y=0;
  function draw() {
    const unit = sky.width/5;
    ctx.setTransform(unit,0,0,unit,sky.width/2,sky.height/2);
    ctx.clearRect(-2.51,-1.71,5.02,3.42);
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = colors[0];
    for (const d of dust) {
      const blink = .5+.5*Math.sin(d.phase + time*1.5);
      ctx.globalAlpha = blink*.68;
      const r = .002+blink*.003;
      ctx.fillRect(d.x + .06*x, d.y + .06*y + .035*Math.sin(time*.3 + d.phase),r,r);
    }
    for (const p of motes) {
      const t = p.phase + time*p.speed;
      const a = Math.cos(t)*p.r, z = Math.sin(t)*p.r, b = z*p.inclination+.045*Math.sin(3*t);
      if (z < 0 && a*a+b*b < 1.06) continue;
      const c=Math.cos(p.tilt), s=Math.sin(p.tilt);
      const px=a*c+b*s+x*z*.026, py=-a*s+b*c+y*z*.022;
      ctx.globalAlpha = p.a*(.72+.28*Math.cos(time*2+p.phase));
      if (p.size>.004) {
        ctx.strokeStyle = p.color; ctx.lineWidth=.002;
        ctx.beginPath(); ctx.moveTo(px,py);
        ctx.lineTo(px+(z*c-a*s*p.inclination)*.035,py-(z*s+a*c*p.inclination)*.035); ctx.stroke();
      }
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(px,py,p.size,0,tau); ctx.fill();
    }
    // 沿原图主束流动的光斑，模拟公开更新汇入同一转换基座。
    for(let i=0;i<5;i++) {
      const t = (time*.285+i*.6)%3-1.5;
      const v = .22-.265*Math.sin(t*2.4+.13)+.08*t, a=t*.929+v*.371, b=-t*.371+v*.929;
      const g=ctx.createRadialGradient(a,b,0,a,b,.19);
      g.addColorStop(0,colors[3]);g.addColorStop(.06,colors[i%2?0:2]);g.addColorStop(1,'rgba(87,147,255,0)');
      ctx.globalAlpha=.32*Math.cos(t*Math.PI/3)**2; ctx.fillStyle=g;ctx.fillRect(a-.19,b-.19,.38,.38);
    }
  }
  function tick(now) {
    frame=requestAnimationFrame(tick);
    if (now-last<32) return;
    time+=Math.min((now-last)/1000,.065); last=now;
    x+=(tx-x)*.075; y+=(ty-y)*.075;
    art.style.translate=`${x*9}px ${y*7+Math.sin(time*.64)*3}px`;
    draw();
  }
  function sync() {
    cancelAnimationFrame(frame);
    if (playing && visible && !document.hidden) frame=requestAnimationFrame(tick);
    toggle.classList.toggle('paused',!playing);
    toggle.title=playing?'Pause animation':'Play animation';
    toggle.setAttribute('aria-label',toggle.title);
  }
  stage.addEventListener('pointermove',e=>{
    if (e.pointerType!=='mouse' || !playing) return;
    const box=stage.getBoundingClientRect();
    tx=2*(e.clientX-box.left)/box.width-1; ty=2*(e.clientY-box.top)/box.height-1;
  },{passive:true});
  stage.onpointerleave=()=>{tx=0;ty=0;};
  new ResizeObserver(()=>{
    sky.width=Math.min(2100,Math.round(art.getBoundingClientRect().width*(devicePixelRatio||1)));
    sky.height=Math.round(sky.width*.68); draw();
  }).observe(art);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();}).observe(stage);
  document.addEventListener('visibilitychange',sync);
  toggle.onclick=()=>{playing=!playing;sync();};
  motion.addEventListener('change',()=>{playing=!motion.matches;sync();});
  sync();
}

// 表 1 与表 20 的 AF 得分，列依次为 P、A、B、G。MiMo 的 B 来自附录 C。
const models = [
  [26.5,40,18.3,32.8,'JustRL-DeepSeek · ProRL v2 · DeepScaleR Preview'],
  [69.1,78.9,62.6,74.2,'Polaris Preview · TFPI · Qwen3-4B-Thinking-2507'],
  [46.8,62.9,42.2,52.5,'AceReason-Nemotron · Skywork-OR1 · Polaris Preview · VerIF'],
  [50.5,71.1,46.9,65.9,'MiMo-7B-RL · MiMo-7B-RL-0530'],
  [71.5,79,67.9,75.1,'Logics-STEM-8B-RL · Light-IF-8B'],
  [59.3,72.1,54.2,66.8,'AceReason-Nemotron · Light-R1-14B-DS · DeepCoder Preview']
];
function pair() {
  const index=$('model').selectedIndex, values=models[index];
  ['P','A','B','G'].forEach((key,i)=>$(key).textContent=pct(values[i]));
  $('donors').textContent=values[4];
  $('flag').textContent=index===0?' The 1.5B diffusion base had elevated formatting failures.':index===3?' MiMo uses a 27,648-token cap before forcing.':'';
}
$('model').onchange=pair;
pair();

function append(parent,tag,text,cls) {
  const node=document.createElement(tag);
  if (text!=null) node.textContent=text;
  if (cls) node.className=cls;
  parent.append(node);
  return node;
}
function row(parent,values) {
  const tr=append(parent,'tr');
  for (const value of values) append(tr,'td',value);
}
function choice(group,index) {
  [...group.children].forEach((button,i)=>button.setAttribute('aria-pressed',String(index===i)));
}
function readout(parent,details) {
  const label=append(parent,'span',details,'hint');
  label.setAttribute('aria-hidden','true');
  parent.setAttribute('aria-label',details);
  parent.onclick=()=>parent.classList.toggle('show');
  parent.onblur=parent.onpointerleave=()=>parent.classList.remove('show');
  parent.onkeydown=e=>{if(e.key==='Escape'){parent.classList.remove('show');parent.blur();}};
}

// 同一协议中仅更换区间校正，不改点估计。精确上下界与展示舍入分开处理。
let protocol=0;
const ticks=[-5,0,5,10,15,20];
const axis=v=>(v+6)/29*100+'%';
for (const tick of ticks) {
  const line=append($('ticks'),'i'); line.style.left=axis(tick);
  const label=append($('ticks'),'span',tick>0?'+'+tick:tick); label.style.left=axis(tick);
}
const lines=names.map(name=>{
  const button=append($('lines'),'button',null,'ci-row');button.type='button';
  append(button,'span',name);
  const track=append(button,'span',null,'track');
  for (const t of ticks) append(track,'i',null,t===0?'zero':null).style.left=axis(t);
  return {button,bar:append(track,'span',null,'range'),point:append(track,'span',null,'estimate'),value:append(button,'b')};
});
function intervalChart() {
  const correction=$('correction').selectedIndex;
  choice($('protocol'),protocol);
  const data=intervals[protocol].map(group=>group[correction]);
  $('wins').textContent=`${data.filter(d=>d[1]>0).length} of 6 significant wins`;
  $('ci-table').replaceChildren();
  data.forEach(([value,lo,hi],i)=>{
    const {button,bar,point,value:label}=lines[i];
    button.classList.toggle('inconclusive',lo<=0);
    bar.style.left=axis(lo); bar.style.width=(hi-lo)/29*100+'%'; point.style.left=axis(value);
    label.textContent=signed(value);
    button.querySelector('.hint')?.remove();
    readout(button,`${names[i]} · ${signed(value)} pts · 95% CI [${signed(lo)}, ${signed(hi)}]`);
    row($('ci-table'),[names[i],...data[i].map(signed)]);
  });
  $('protocol-note').textContent=(protocol===0?'Unfinished reasoning is closed at the cap, with 4,096 extra tokens for the answer.':'An unfinished answer at the cap counts as wrong.')+' The cap is 32,768 tokens (27,648 for MiMo).';
}
[...$('protocol').children].forEach((b,i)=>b.onclick=()=>{protocol=i;intervalChart();});
$('correction').onchange=intervalChart;
intervalChart();

// 图 3 只在五个真实测量时限间切换，不在相邻点之间插值。
const arms=['DiffHeir','AR merge','AR parent','Best donor'];
const runners=arms.map(name=>{
  const button=append($('race'),'button',null,'scoreline');button.type='button';
  append(button,'span',name);
  const score=append(button,'b'), grid=append(button,'span',null,'cells');
  grid.setAttribute('aria-hidden','true');
  const cells=Array.from({length:120},()=>append(grid,'i'));
  return {button,score,cells};
});
function race(index) {
  const [seconds,...counts]=timing[index];
  choice($('times'),index);
  runners.forEach(({button,score,cells},i)=>{
    score.textContent=counts[i]+' / 120';
    cells.forEach((cell,j)=>cell.classList.toggle('on',j<counts[i]));
    button.querySelector('.hint')?.remove();
    readout(button,`${arms[i]} · ${counts[i]} of 120 correct (${pct(counts[i]/1.2)}) by ${seconds}s`);
  });
  const delta=counts[0]-counts[1];
  $('race-note').textContent=`At ${seconds}s, DiffHeir solves ${Math.abs(delta)} ${delta>0?'more':'fewer'} than the AR merge.`;
}
timing.forEach((values,i)=>{
  const b=append($('times'),'button',values[0]+'s'); b.type='button'; b.onclick=()=>race(i);
  row($('time-table'),[values[0]+'s',...values.slice(1)]);
});
race(1);

// 按实际像素排布散点。用最近点而非小圆本身做命中目标；键盘依次检查所有点。
const plot=$('plot'), canvas=$('scatter'), tip=$('tip');
let points=[], active=-1;
function shape(type,attrs,text) {
  const el=document.createElementNS('http://www.w3.org/2000/svg',type);
  for (const [key,val] of Object.entries(attrs)) el.setAttribute(key,val);
  if (text!=null) el.textContent=text;
  canvas.append(el);return el;
}
function hide() {
  points[active]?.mark.classList.remove('picked'); active=-1;
  tip.hidden=true;
}
function inspect(i) {
  if(i===active || !points[i]) return;
  hide(); active=i;
  const {x,y,mark,data}=points[i], [model,recipe,pred,actual]=data;
  canvas.append(mark); mark.classList.add('picked');
  tip.replaceChildren();
  append(tip,'strong',names[model]+' · '+(pred*actual>0?'Correct sign':'Wrong sign'));
  append(tip,'span',recipe.replaceAll(';',' + '));
  append(tip,'div',`Forecast ${signed(pred)} pts`);
  append(tip,'div',`Observed ${signed(actual)} pts`);
  tip.hidden=false;
  const w=plot.clientWidth,h=plot.clientHeight,tw=tip.offsetWidth,th=tip.offsetHeight;
  tip.style.left=Math.max(0,Math.min(w-tw,x-tw/2))+'px';
  tip.style.top=Math.max(0,Math.min(h-th,y>th+16?y-th-14:y+14))+'px';
}
function scatter() {
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if (!w || !h) return;
  hide(); canvas.replaceChildren();
  const x=v=>47+(w-65)*(v+21.5)/33, y=v=>h-45-(h-61)*(v+35)/46;
  const base=Number($('base').value);
  const data=trials.filter(t=>base===-1 || t[0]===base).sort((a,b)=>a[2]-b[2]);
  const hit=([,,pred,actual])=>Math.sign(pred)===Math.sign(actual);
  $('hits').textContent=`${data.filter(hit).length} / ${data.length} correct`;
  for (const t of [-20,-10,0,10]) {
    shape('line',{x1:x(t),x2:x(t),y1:y(11),y2:y(-35),stroke:t?'var(--line)':'var(--bright)'});
    shape('text',{x:x(t),y:h-25,'text-anchor':'middle'},t);
  }
  for (const t of [-30,-20,-10,0,10]) {
    shape('line',{x1:x(-21.5),x2:x(11.5),y1:y(t),y2:y(t),stroke:t?'var(--line)':'var(--bright)'});
    shape('text',{x:39,y:y(t)+4,'text-anchor':'end'},t);
  }
  shape('line',{x1:x(-21.5),y1:y(-21.5),x2:x(11),y2:y(11),stroke:'var(--mist)','stroke-dasharray':'5 5'});
  shape('text',{x:(w+29)/2,y:h-4,'text-anchor':'middle',class:'axis-name'},'Predicted margin (pts)');
  shape('text',{transform:`translate(10 ${(h-29)/2}) rotate(-90)`,'text-anchor':'middle',class:'axis-name'},'Observed margin (pts)');
  $('trial-table').replaceChildren();
  points=data.map(d=>{
    const [model,recipe,pred,actual]=d;
    const px=x(pred),py=y(actual);
    const mark=hit(d)?shape('circle',{cx:px,cy:py,r:4.6,class:'point'}):shape('rect',{x:px-4.4,y:py-4.4,width:8.8,height:8.8,transform:`rotate(45 ${px} ${py})`,class:'point wrong'});
    row($('trial-table'),[names[model],recipe.replaceAll(';',' + '),signed(pred),signed(actual)]);
    return {x:px,y:py,mark,data:d};
  });
  for(const p of points) if(!hit(p.data)) canvas.append(p.mark);
}
function nearest(e) {
  const rect=canvas.getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;
  let best=Infinity,index=0;
  points.forEach((p,i)=>{
    const distance=(x-p.x)**2+(y-p.y)**2;
    if(distance<best){best=distance;index=i;}
  });
  inspect(index);
}
plot.onpointermove=e=>{if(e.pointerType!=='touch') nearest(e);};
plot.onclick=nearest;
plot.onpointerleave=e=>{if(e.pointerType!=='touch') hide();};
plot.onfocus=()=>{if(plot.matches(':focus-visible'))inspect(0);};
plot.onblur=hide;
plot.onkeydown=e=>{
  if(e.key==='Escape') hide();
  if(e.key==='ArrowRight' || e.key==='ArrowLeft') {
    e.preventDefault();
    inspect((points.length+Math.max(active,0)+(e.key==='ArrowRight'?1:-1))%points.length);
  }
};
$('base').onchange=scatter;
new ResizeObserver(scatter).observe(canvas);

animateOrbit();
