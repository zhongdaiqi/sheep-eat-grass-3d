// 小羊啃草：原生微信小游戏入口（无需外部素材）
const canvas = wx.createCanvas();
const ctx = canvas.getContext('2d');
const sys = wx.getSystemInfoSync();
let W = sys.windowWidth, H = sys.windowHeight, dpr = sys.pixelRatio || 1;
canvas.width = W * dpr; canvas.height = H * dpr;
ctx.scale(dpr, dpr);

const state = { score: 0, time: 60, started: false, ended: false, sheep: {x: W*0.5, y:H*0.56, tx:W*0.5, ty:H*0.56, dir:1, chew:0}, grass: [], particles: [], last: Date.now(), tick:0 };
const rand=(a,b)=>a+Math.random()*(b-a);
function makeGrass(){
  state.grass=[];
  for(let i=0;i<34;i++) state.grass.push({x:rand(W*.12,W*.88),y:rand(H*.34,H*.78),r:rand(8,15),alive:true,phase:rand(0,6.28)});
}
makeGrass();
function roundedRect(x,y,w,h,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();}
function drawBackground(){
  const sky=ctx.createLinearGradient(0,0,0,H); sky.addColorStop(0,'#9bdcf5'); sky.addColorStop(.48,'#d8f4d4'); sky.addColorStop(1,'#8bc96e'); ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
  ctx.fillStyle='#83bd72';ctx.beginPath();ctx.moveTo(0,H*.35);ctx.quadraticCurveTo(W*.18,H*.19,W*.38,H*.34);ctx.quadraticCurveTo(W*.68,H*.17,W,H*.33);ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.fill();
  ctx.fillStyle='#6eae62';ctx.beginPath();ctx.moveTo(0,H*.52);ctx.quadraticCurveTo(W*.3,H*.37,W*.56,H*.52);ctx.quadraticCurveTo(W*.8,H*.39,W,H*.5);ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.fill();
  // 等距田地边缘
  ctx.fillStyle='#5d9e51';ctx.beginPath();ctx.moveTo(W*.5,H*.29);ctx.lineTo(W*.96,H*.48);ctx.lineTo(W*.5,H*.91);ctx.lineTo(W*.04,H*.48);ctx.closePath();ctx.fill();
  ctx.fillStyle='#8fc96c';ctx.beginPath();ctx.moveTo(W*.5,H*.32);ctx.lineTo(W*.92,H*.49);ctx.lineTo(W*.5,H*.87);ctx.lineTo(W*.08,H*.49);ctx.closePath();ctx.fill();
  for(let i=0;i<14;i++){let x=(i*83+31)%W,y=H*.42+(i%5)*H*.085;ctx.fillStyle='rgba(255,255,255,.10)';ctx.beginPath();ctx.ellipse(x,y,rand(10,25),4,0,0,Math.PI*2);ctx.fill();}
}
function drawGrass(g){
  if(!g.alive)return;
  ctx.save();ctx.translate(g.x,g.y);ctx.fillStyle='rgba(54,104,43,.18)';ctx.beginPath();ctx.ellipse(0,5,g.r*1.2,4,0,0,Math.PI*2);ctx.fill();
  for(let i=0;i<5;i++){let a=-1.2+i*.48;ctx.strokeStyle=i%2?'#4f9d42':'#67b84e';ctx.lineWidth=3;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(0,3);ctx.quadraticCurveTo(Math.cos(a)*g.r*.5,-g.r*.6,Math.cos(a)*g.r,Math.sin(a)*g.r);ctx.stroke();}
  ctx.fillStyle='#b6df65';ctx.beginPath();ctx.arc(-3,-3,2.2,0,Math.PI*2);ctx.fill();ctx.restore();
}
function drawSheep(){
  const s=state.sheep, bob=Math.sin(state.tick*.012)*2, chew=Math.sin(s.chew)*1.5;
  ctx.save();ctx.translate(s.x,s.y+bob);ctx.scale(s.dir,1);
  ctx.fillStyle='rgba(45,76,35,.22)';ctx.beginPath();ctx.ellipse(0,17,27,8,0,0,Math.PI*2);ctx.fill();
  // legs
  ctx.strokeStyle='#765b49';ctx.lineWidth=5;ctx.lineCap='round';for(let x of [-13,12]){ctx.beginPath();ctx.moveTo(x,7);ctx.lineTo(x+(Math.sin(state.tick*.02)*2),18);ctx.stroke();}
  // fluffy body
  ctx.fillStyle='#fffaf0';for(let i=0;i<9;i++){let a=i*Math.PI*2/9;ctx.beginPath();ctx.arc(Math.cos(a)*13,Math.sin(a)*8-2,10,0,Math.PI*2);ctx.fill();}ctx.beginPath();ctx.ellipse(0,0,19,14,0,0,Math.PI*2);ctx.fill();
  // head and ears
  ctx.fillStyle='#f0c5a8';ctx.beginPath();ctx.ellipse(20,1+chew,10,9,0,0,Math.PI*2);ctx.fill();
  ctx.beginPath();ctx.ellipse(18,-9,4,8,-.6,0,Math.PI*2);ctx.ellipse(28,-8,4,8,.6,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#342d2a';ctx.beginPath();ctx.arc(23,-1+chew,1.5,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#e99d88';ctx.beginPath();ctx.arc(28,5+chew,2,0,Math.PI*2);ctx.fill();
  // wool curls
  ctx.fillStyle='#fff';for(let i=0;i<6;i++){ctx.beginPath();ctx.arc(-12+(i%3)*9,-8+Math.floor(i/3)*8,5,0,Math.PI*2);ctx.fill();}
  ctx.restore();
}
function drawHud(){
  roundedRect(14,16,W-28,54,18,'rgba(255,255,255,.88)');
  ctx.fillStyle='#527a3e';ctx.font='bold 18px sans-serif';ctx.textAlign='left';ctx.fillText('🐑 小羊啃草',28,39);
  ctx.font='bold 15px sans-serif';ctx.fillText('🌿 '+state.score,28,59);
  ctx.textAlign='right';ctx.fillStyle='#b46c36';ctx.fillText('⏱ '+Math.max(0,Math.ceil(state.time))+'s',W-28,49);
}
function drawStart(){
  ctx.fillStyle='rgba(28,61,37,.38)';ctx.fillRect(0,0,W,H);
  roundedRect(W*.12,H*.34,W*.76,H*.29,24,'#fff9e9');
  ctx.textAlign='center';ctx.fillStyle='#547b42';ctx.font='bold 27px sans-serif';ctx.fillText('小羊啃草',W/2,H*.42);
  ctx.font='16px sans-serif';ctx.fillStyle='#7d765d';ctx.fillText('点击草丛，让小羊跑过去吃草！',W/2,H*.48);
  roundedRect(W*.32,H*.52,W*.36,48,24,'#f3a94e');ctx.fillStyle='#fff';ctx.font='bold 18px sans-serif';ctx.fillText('开始游戏',W/2,H*.52+30);
}
function drawEnd(){
  ctx.fillStyle='rgba(28,61,37,.42)';ctx.fillRect(0,0,W,H);
  roundedRect(W*.14,H*.34,W*.72,H*.27,22,'#fff9e9');
  ctx.textAlign='center';ctx.fillStyle='#547b42';ctx.font='bold 25px sans-serif';ctx.fillText('吃饱啦！',W/2,H*.42);
  ctx.font='18px sans-serif';ctx.fillStyle='#7d765d';ctx.fillText('本次吃掉 '+state.score+' 丛青草',W/2,H*.49);
  roundedRect(W*.32,H*.52,W*.36,46,23,'#f3a94e');ctx.fillStyle='#fff';ctx.font='bold 17px sans-serif';ctx.fillText('再玩一次',W/2,H*.52+29);
}
function update(dt){
  if(!state.started||state.ended)return;
  state.time-=dt;if(state.time<=0){state.time=0;state.ended=true;return;}
  const s=state.sheep,dx=s.tx-s.x,dy=s.ty-s.y,dist=Math.hypot(dx,dy);
  if(dist>2){const step=Math.min(dist,dt*145);s.x+=dx/dist*step;s.y+=dy/dist*step;s.dir=dx>=0?1:-1;s.chew=0;}
  else{s.chew+=dt*13;}
  for(const g of state.grass){if(g.alive&&Math.hypot(g.x-s.x,g.y-s.y)<27){g.alive=false;state.score++;for(let i=0;i<5;i++)state.particles.push({x:g.x,y:g.y,vx:rand(-35,35),vy:rand(-65,-15),life:.7});}}
  state.particles=state.particles.filter(p=>p.life>0);for(const p of state.particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt;}
  if(state.grass.every(g=>!g.alive))makeGrass();
}
function frame(){
  const now=Date.now(),dt=Math.min(.04,(now-state.last)/1000);state.last=now;state.tick+=dt*1000;update(dt);
  drawBackground();state.grass.sort((a,b)=>a.y-b.y).forEach(drawGrass);drawSheep();
  for(const p of state.particles){ctx.globalAlpha=Math.max(0,p.life);ctx.fillStyle='#d8f27a';ctx.beginPath();ctx.arc(p.x,p.y,3,0,Math.PI*2);ctx.fill();}ctx.globalAlpha=1;
  drawHud();if(!state.started)drawStart();if(state.ended)drawEnd();
  requestAnimationFrame(frame);
}
function start(){state.score=0;state.time=60;state.started=true;state.ended=false;state.sheep.x=W*.5;state.sheep.y=H*.56;state.sheep.tx=W*.5;state.sheep.ty=H*.56;makeGrass();}
function touch(x,y){
  if(!state.started||state.ended){if(y>H*.48&&y<H*.72)start();return;}
  state.sheep.tx=Math.max(W*.08,Math.min(W*.92,x));state.sheep.ty=Math.max(H*.32,Math.min(H*.86,y));
}
wx.onTouchStart(e=>{const t=e.touches[0];touch(t.clientX,t.clientY);});
wx.onTouchMove(e=>{if(state.started&&!state.ended){const t=e.touches[0];touch(t.clientX,t.clientY);}});
if(typeof requestAnimationFrame==='function')requestAnimationFrame(frame);else setInterval(frame,16);
