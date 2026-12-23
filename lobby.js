(() => {
const sheet=document.querySelector('#m'), prints=new Set();
function decorate(){
 if(!sheet.querySelector('.lobby-scroll')||sheet.querySelector('.lobby-corner'))return;
for(let i=0;i<4;i++)sheet.insertAdjacentHTML('beforeend','<svg aria-hidden="true" class="lobby-corner" style="'+(i%2?'right':'left')+':17px;'+(i>1?'bottom':'top')+':17px;transform:scale('+(i%2?-1:1)+','+(i>1?-1:1)+')" viewBox="0 0 50 50"><path d="M5 45Q5 5 45 5M10 35Q15 15 35 10M2 2L24 24" fill="none" stroke="currentColor"/><path d="M21 10L24 20L34 23L24 25L21 35L19 25L10 23L19 20Z" fill="currentColor"/></svg>')
for(let [x,y,s] of [[8,39,23],[19,47,12],[23,9,22],[31,21,11],[75,17,24],[89,49,14],[74,63,19],[20,63,32],[16,60,12],[79,55,11],[69,10,12],[7,42,10]])sheet.insertAdjacentHTML('beforeend','<span aria-hidden="true" class="lobby-star" style="left:'+x+'%;top:'+y+'%;font-size:'+s+'px"></span>')

}
decorate();
new MutationObserver(decorate).observe(sheet,{childList:true});
sheet.addEventListener('animationend',e=>{if(e.animationName==='unfoldPage')sheet.classList.remove('lobby-arrival')});
let last,side=1
function trail(e){
 if(!document.body.classList.contains('gate')||!sheet.contains(e.target)||matchMedia('(prefers-reduced-motion:reduce)').matches||e.target.closest('input,button,a,label,summary')){last=null;return}
 let x=e.clientX,y=e.clientY;if(!last){last=[x,y];return}
 let dx=x-last[0],dy=y-last[1],d=Math.hypot(dx,dy),a=Math.atan2(dy,dx)
 if(d>450){last=[x,y];return}
 while(d>=36){d-=36;side*=-1;last=[x-d*Math.cos(a),y-d*Math.sin(a)]
 let el=document.createElement('div');el.className='lobby-step';el.setAttribute('aria-hidden','true');el.innerHTML='<svg viewBox="0 0 14 32"><path fill="#2b1c14" d="M2 20Q-2 4 4 1C13 -3 16 10 12 20ZM2 22H12V27Q7 35 2 28Z"/></svg>'
 el.style.cssText='left:'+(last[0]-7-side*10*Math.sin(a))+'px;top:'+(last[1]-15+side*10*Math.cos(a))+'px;transform:rotate('+(a+Math.PI/2+side*.1)+'rad) scaleX('+side+')'
 document.body.append(el);prints.add(el);el.onanimationend=el.onanimationcancel=()=>{prints.delete(el);el.remove()};if(prints.size>42){const first=prints.values().next().value;prints.delete(first);first.remove()}
 }}

sheet.addEventListener('pointermove',trail,{passive:true});
sheet.addEventListener('pointerdown',e=>{last=null;trail(e)},{passive:true});
sheet.addEventListener('pointerleave',()=>{last=null});
})();
