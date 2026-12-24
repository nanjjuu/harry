(() => {
 const page = document.getElementById('m');
 const reduced = matchMedia('(prefers-reduced-motion: reduce)');
 let layer, last, untilNext, side, activePointer;
 const reset = () => { last = null; untilNext = 0; side = -1; activePointer = null };
 const compact = () => layer.clientWidth < 640;
 function stamp(parent, x, y, angle, foot, size) {
   const ink = document.createElement('i');
   ink.className = 'lobby-step';
   const offset = foot * size * .34;
   ink.style.left = (x - offset * Math.sin(angle)) + 'px';
   ink.style.top = (y + offset * Math.cos(angle)) + 'px';
   ink.style.height = size + 'px';
   ink.style.transform = 'translate(-50%,-50%) rotate(' + (angle + Math.PI/2 + foot*.08) + 'rad) scaleX(' + foot + ')';
   parent.append(ink);
   return ink;
 }
 // Two old tracks on the open map hint at the interaction before the first move.
 function examples() {
   if (!layer) return;
   const w = layer.clientWidth, h = layer.clientHeight;
   page.classList.toggle('ink-fits', page.scrollHeight <= window.innerHeight + 1);
   const ghost = layer.querySelector('.ink-example');
   if (!ghost) return;
   ghost.replaceChildren();
   const size = compact() ? 12 : 17;
   const lines = compact() ?
     ['M 0 57 C 14 51 7 43 14 38', 'M 82 3 C 97 7 87 20 100 24'] :
     ['M -1 53 C 13 60 9 45 19 43 S 26 32 21 28', 'M 101 66 C 89 68 94 56 83 55 S 80 42 73 40'];
   const path = document.createElementNS('http://www.w3.org/2000/svg','path');
   for (const line of lines) {
     let axis=0, foot=1;
     path.setAttribute('d',line.replace(/-?\d+/g,n=>String(n*(axis++%2 ? h : w)/100)));
     const length=path.getTotalLength();
     for(let i=6;i<length;i+=size*1.22){
       const a=path.getPointAtLength(i), b=path.getPointAtLength(i+1);
       const print=stamp(ghost,a.x,a.y,Math.atan2(b.y-a.y,b.x-a.x),foot,size);
       print.style.opacity=.47+.40*i/length;
       foot*=-1;
     }
   }
 }
 const observeSize = new ResizeObserver(() => { reset(); examples() });
 function bind() {
   const next = page.querySelector('.ink-trail');
   if (layer === next) return;
   reset();
   observeSize.disconnect();
   layer = next;
   page.classList.remove('ink-fits');
   if (!layer) return;
   const ghost = document.createElement('div');
   ghost.className='ink-example';
   layer.append(ghost);
   observeSize.observe(layer);
 }
 bind();
 new MutationObserver(bind).observe(page,{childList:true});
 page.addEventListener('animationend',e=>{
   if(e.animationName==='unfoldPage') page.classList.remove('lobby-arrival');
 });
 function walk(event) {
   if (!layer || !event.isPrimary) return;
   if(event.target.closest('button,input,a,summary,details,.lobby-panel')){
     reset();
     return;
   }
   const touch = event.pointerType==='touch';
   const rect = layer.getBoundingClientRect();
   const x = event.clientX-rect.left, y = event.clientY-rect.top;
   const size=compact()?18:25, stride=size*1.22;
   if (event.type==='pointerdown' || activePointer !== event.pointerId) reset();
   activePointer=event.pointerId;
   if(!last) {
     last={x,y};
     if(!touch && event.type==="pointerdown") return;
   }
   const dx=x-last.x, dy=y-last.y, distance=Math.hypot(dx,dy);
   if(!distance && untilNext) return;
   const angle=distance ? Math.atan2(dy,dx) : (event.movementX || event.movementY) ? Math.atan2(event.movementY,event.movementX) : -Math.PI/2;
   // Carry leftover distance across samples, even when the mouse moves very fast.
   while(untilNext<=distance){
     const px=last.x+untilNext*Math.cos(angle), py=last.y+untilNext*Math.sin(angle);
     layer.classList.add('walking');
     const ink=stamp(layer,px,py,angle,side,size);
     side*=-1;
     untilNext+=stride;
     ink.dataset.x=px;ink.dataset.y=py;
     ink.onanimationend=ink.onanimationcancel=()=>ink.remove();
     setTimeout(()=>ink.remove(),reduced.matches?1400:3000);
   }
   untilNext-=distance;
   last={x,y};
   fade(x,y);
 }
 // 커서에서 멀어진 발자국은 옅어지다가 사라져요. 가까운 몇 걸음만 또렷하게 남아요.
 function fade(x,y) {
   const near=compact()?54:86, far=compact()?150:235;
   for(const ink of [...layer.children]){
     if(!ink.dataset.x) continue;
     const d=Math.hypot(x-ink.dataset.x,y-ink.dataset.y);
     if(d>=far) ink.remove();
     else ink.style.setProperty('--near',d<=near?1:(1-(d-near)/(far-near)).toFixed(3));
   }
 }
 page.addEventListener('pointermove', walk, {passive:true});
 page.addEventListener('pointerdown', walk, {passive:true});
 for(const ev of ['pointerleave','pointercancel','pointerup']) page.addEventListener(ev,reset);
 window.addEventListener('blur',reset);
 window.addEventListener('scroll',reset,{passive:true});
})();
