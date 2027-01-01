// Startup diagnostics: surface synchronous and frame-time failures instead of silently showing a black screen.
function __showFatalError(err) {
  const message = (err && (err.stack || err.message)) ? String(err.stack || err.message) : String(err || 'Unknown error');
  try { console.error('[Sheep Eat Grass] fatal:', message); } catch (_) {}
  try {
    if (typeof wx !== 'undefined' && wx.showModal) {
      wx.showModal({
        title: '小羊啃草启动失败',
        content: message.slice(0, 900),
        showCancel: false
      });
    }
  } catch (_) {}
}
try {
  if (typeof wx !== 'undefined' && wx.onError) wx.onError(__showFatalError);
// Sheep Eat Grass 3D — playable, deterministic WebGL mini-game.
const canvas = wx.createCanvas();
const gl = canvas.getContext('webgl', { antialias: true, alpha: false });
if (!gl) throw new Error('当前设备不支持 WebGL，无法启动小羊啃草。');
const sys = wx.getSystemInfoSync();
const W = sys.windowWidth || 375, H = sys.windowHeight || 667;
const DPR = Math.min(sys.pixelRatio || 1, 2);
canvas.width = Math.floor(W * DPR); canvas.height = Math.floor(H * DPR);
gl.viewport(0, 0, canvas.width, canvas.height);

const VSH = 'attribute vec3 aPos; attribute vec3 aNormal; uniform mat4 uMVP; uniform mat4 uModel; varying vec3 vN; varying vec3 vP; void main(){ vec4 wp=uModel*vec4(aPos,1.0); vP=wp.xyz; vN=normalize(mat3(uModel)*aNormal); gl_Position=uMVP*vec4(aPos,1.0); }';
const FSH = 'precision mediump float; uniform vec4 uColor; varying vec3 vN; varying vec3 vP; void main(){ vec3 L=normalize(vec3(-0.45,0.85,0.55)); float d=max(dot(normalize(vN),L),0.0); float shade=0.68+0.32*d; float fog=smoothstep(15.0,28.0,length(vP)); vec3 c=uColor.rgb*shade; c=mix(c,vec3(0.68,0.84,0.78),fog*0.16); gl_FragColor=vec4(c,uColor.a); }';
function shader(type, src) { const s=gl.createShader(type); gl.shaderSource(s,src); gl.compileShader(s); if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
const program=gl.createProgram(); gl.attachShader(program,shader(gl.VERTEX_SHADER,VSH)); gl.attachShader(program,shader(gl.FRAGMENT_SHADER,FSH)); gl.linkProgram(program);
if(!gl.getProgramParameter(program,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program)); gl.useProgram(program);
const L={p:gl.getAttribLocation(program,'aPos'),n:gl.getAttribLocation(program,'aNormal'),mvp:gl.getUniformLocation(program,'uMVP'),model:gl.getUniformLocation(program,'uModel'),color:gl.getUniformLocation(program,'uColor')};
function mesh(data){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);return {buffer:b,count:data.length/6};}
function sphere(rings=10,segs=14){const d=[];for(let y=0;y<rings;y++)for(let x=0;x<segs;x++){const p=(v,u)=>[Math.sin(v)*Math.cos(u),Math.cos(v),Math.sin(v)*Math.sin(u)];const a=p(y/rings*Math.PI,x/segs*Math.PI*2),b=p((y+1)/rings*Math.PI,x/segs*Math.PI*2),c=p((y+1)/rings*Math.PI,(x+1)/segs*Math.PI*2),e=p(y/rings*Math.PI,(x+1)/segs*Math.PI*2);for(const q of [a,b,c,a,c,e])d.push(...q,...q);}return mesh(d);}
function cube(){const d=[],f=[[[0,0,1],[[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]]],[[0,0,-1],[[.5,-.5,-.5],[-.5,-.5,-.5],[-.5,.5,-.5],[.5,-.5,-.5],[-.5,.5,-.5],[.5,.5,-.5]]],[[1,0,0],[[.5,-.5,.5],[.5,-.5,-.5],[.5,.5,-.5],[.5,-.5,.5],[.5,.5,-.5],[.5,.5,.5]]],[[-1,0,0],[[-.5,-.5,-.5],[-.5,-.5,.5],[-.5,.5,.5],[-.5,-.5,-.5],[-.5,.5,.5],[-.5,.5,-.5]]],[[0,1,0],[[-.5,.5,.5],[.5,.5,.5],[.5,.5,-.5],[-.5,.5,.5],[.5,.5,-.5],[-.5,.5,-.5]]],[[0,-1,0],[[-.5,-.5,-.5],[.5,-.5,-.5],[.5,-.5,.5],[-.5,-.5,-.5],[.5,-.5,.5],[-.5,-.5,.5]]]];for(const face of f)for(const p of face[1])d.push(...p,...face[0]);return mesh(d);}
const SPHERE=sphere(), CUBE=cube();
const I=()=>[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
function mul(a,b){const o=new Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o;}
function tr(x,y,z){const m=I();m[12]=x;m[13]=y;m[14]=z;return m;} function sc(x,y,z){const m=I();m[0]=x;m[5]=y;m[10]=z;return m;}
function ry(a){const m=I(),c=Math.cos(a),s=Math.sin(a);m[0]=c;m[2]=-s;m[8]=s;m[10]=c;return m;}
function ortho(l,r,b,t,n,f){return [2/(r-l),0,0,0,0,2/(t-b),0,0,0,0,-2/(f-n),0,-(r+l)/(r-l),-(t+b)/(t-b),-(f+n)/(f-n),1];}
function lookAt(e,c,u){let z=[e[0]-c[0],e[1]-c[1],e[2]-c[2]],len=Math.hypot(...z);z=z.map(v=>v/len);let x=[u[1]*z[2]-u[2]*z[1],u[2]*z[0]-u[0]*z[2],u[0]*z[1]-u[1]*z[0]];len=Math.hypot(...x);x=x.map(v=>v/len);const y=[z[1]*x[2]-z[2]*x[1],z[2]*x[0]-z[0]*x[2],z[0]*x[1]-z[1]*x[0]];return [x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1];}
function dot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
// Fit the whole board and the three sheep bays in portrait and landscape.
const aspect=W/H, viewH=Math.max(11.5,10.8/aspect), viewW=viewH*aspect;
const VP=mul(ortho(-viewW/2,viewW/2,-viewH/2,viewH/2,.1,60),lookAt([0,13,16],[0,0,0],[0,1,0]));
function draw(m,x,y,z,sx,sy,sz,color,angle=0){const model=mul(tr(x,y,z),mul(ry(angle),sc(sx,sy,sz)));gl.uniformMatrix4fv(L.model,false,new Float32Array(model));gl.uniformMatrix4fv(L.mvp,false,new Float32Array(mul(VP,model)));gl.uniform4fv(L.color,color);gl.bindBuffer(gl.ARRAY_BUFFER,m.buffer);gl.enableVertexAttribArray(L.p);gl.enableVertexAttribArray(L.n);gl.vertexAttribPointer(L.p,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(L.n,3,gl.FLOAT,false,24,12);gl.drawArrays(gl.TRIANGLES,0,m.count);}
const C={soil:[.43,.27,.16,1],grass:[.38,.67,.27,1],grass2:[.49,.76,.34,1],cream:[1,.95,.84,1],pink:[.9,.58,.54,1],dark:[.16,.13,.11,1],wood:[.38,.22,.13,1],gold:[.98,.68,.25,1],blue:[.27,.57,.88,1],coral:[.91,.36,.29,1],sky:[.58,.81,.9,1],white:[1,1,.96,1]};
const COLORS=[C.gold,C.blue,C.coral];
const board={tiles:[]}; const sheep=[]; let selected=0,score=0,won=false,lost=false,tick=0,last=Date.now(),eatClock=0;
function makeLevel(){board.tiles.length=0;for(let z=-3;z<=3;z++)for(let x=-3;x<=3;x++)board.tiles.push({x,z,color:(x+2*z+30)%3,alive:true});sheep.length=0;for(let c=0;c<3;c++){const count=board.tiles.filter(t=>t.color===c).length;sheep.push({x:(c-1)*2.65,z:5,tx:(c-1)*2.65,tz:5,color:c,left:count,total:count,active:true});}selected=0;score=0;won=false;lost=false;eatClock=0;}
makeLevel();
function sheepModel(s,t){const x=s.x,y=.38+Math.sin(t*5+s.color)*.045,z=s.z;draw(SPHERE,x,y,z,.77,.58,.62,C.cream);for(let i=0;i<7;i++){const a=i*Math.PI*2/7;draw(SPHERE,x+Math.cos(a)*.44,y+.12,z+Math.sin(a)*.36,.32,.32,.32,C.cream);}draw(SPHERE,x+.53,y+.03,z,.40,.39,.38,C.pink);draw(SPHERE,x+.69,y+.11,z-.17,.075,.08,.075,C.dark);draw(SPHERE,x+.69,y+.11,z+.17,.075,.08,.075,C.dark);draw(SPHERE,x+.51,y+.4,z-.34,.12,.29,.14,C.pink,-.35);draw(SPHERE,x+.51,y+.4,z+.34,.12,.29,.14,C.pink,.35);for(const lx of [-.38,.34])for(const lz of [-.32,.32])draw(CUBE,x+lx,y-.38,z+lz,.13,.38,.14,C.wood);draw(SPHERE,x-.1,y+.63,z,.22,.20,.22,COLORS[s.color]);}
const DIGITS=[[1,1,1,1,1,1,0],[0,1,1,0,0,0,0],[1,1,0,1,1,0,1],[1,1,1,1,0,0,1],[0,1,1,0,0,1,1],[1,0,1,1,0,1,1],[1,0,1,1,1,1,1],[1,1,1,0,0,0,0],[1,1,1,1,1,1,1],[1,1,1,1,0,1,1]];
function digit(n,x,y,z,color,scale=1){const seg=[[0,.22,.18,.045],[.1,.11,.045,.18],[.1,-.11,.045,.18],[0,-.22,.18,.045],[-.1,-.11,.045,.18],[-.1,.11,.045,.18],[0,0,.18,.045]],bits=DIGITS[Math.max(0,Math.min(9,n|0))];for(let i=0;i<7;i++)if(bits[i])draw(CUBE,x+seg[i][0]*scale,y+seg[i][1]*scale,z,seg[i][2]*scale,seg[i][3]*scale,.055,color);}
function render(){gl.enable(gl.DEPTH_TEST);gl.clearColor(.58,.81,.9,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 draw(SPHERE,-5,1.3,-7,5,2,2,C.grass);draw(SPHERE,5,1.1,-7,5,1.8,2,C.grass2);
 draw(CUBE,0,-.3,0,9,.58,9,C.soil);draw(CUBE,0,.02,0,8.9,.18,8.9,C.grass);
 for(const t of board.tiles)if(t.alive){draw(CUBE,t.x,.17,t.z,.94,.22,.94,COLORS[t.color]);for(let j=0;j<3;j++){const a=(t.x*7+t.z*3+j)*.7;draw(SPHERE,t.x+Math.cos(a)*.23,.34,t.z+Math.sin(a)*.23,.07,.2,.07,C.grass2,a);}}
 for(let i=-4;i<=4;i++){for(const z of [-4.25,4.25]){draw(CUBE,i,.48,z,.12,.9,.12,C.wood);if(i<4)draw(CUBE,i+.5,.64,z,.95,.12,.12,C.gold);}for(const x of [-4.25,4.25]){draw(CUBE,x,.48,i,.12,.9,.12,C.wood);if(i<4)draw(CUBE,x,.64,i+.5,.12,.12,.95,C.gold);}}
 for(let i=0;i<3;i++){const s=sheep[i];draw(CUBE,(i-1)*2.65,.17,5,2.1,.2,1.55,i===selected?C.gold:C.wood);sheepModel(s,tick);digit(Math.floor(s.left/10),s.x-.12,1.35,s.z,C.white,.75);digit(s.left%10,s.x+.12,1.35,s.z,C.white,.75);if(!s.active)draw(SPHERE,s.x,1.05,s.z,.22,.22,.22,C.grass);}
 for(const [x,z] of [[-5,-3],[5,-3],[-5,3],[5,3]]){draw(CUBE,x,.55,z,.2,1.1,.2,C.wood);draw(SPHERE,x,1.5,z,.72,.86,.72,C.grass2);}
 draw(CUBE,0,1,-5.1,5.8,.24,.55,C.wood);for(let i=0;i<Math.min(35,score);i++)draw(CUBE,-2.65+(i%18)*.31,1.17,-5.1+Math.floor(i/18)*.18,.22,.08,.12,C.gold);
 if(won||lost)draw(CUBE,0,1.35,0,5.3,.35,1.2,won?C.grass2:C.coral);
}
function nearestTile(s){let best=null,dist=1e9;for(const t of board.tiles)if(t.alive&&t.color===s.color){const d=Math.hypot(t.x-s.x,t.z-s.z);if(d<dist){best=t;dist=d;}}return best;}
function update(dt){tick+=dt;if(won||lost)return;const s=sheep[selected];if(!s||!s.active)return;const dx=s.tx-s.x,dz=s.tz-s.z,d=Math.hypot(dx,dz);if(d>.06){const step=Math.min(d,dt*2.7);s.x+=dx/d*step;s.z+=dz/d*step;return;}const target=nearestTile(s);if(!target){s.active=false;if(sheep.every(q=>!q.active))won=board.tiles.every(t=>!t.alive);return;}if(Math.hypot(target.x-s.x,target.z-s.z)>.38){s.tx=target.x;s.tz=target.z;return;}eatClock+=dt;if(eatClock>=.42){eatClock=0;target.alive=false;s.left=Math.max(0,s.left-1);score++;if(s.left===0){s.active=false;const next=sheep.findIndex(q=>q.active);if(next>=0)selected=next;}if(board.tiles.every(t=>!t.alive))won=true;}}
function frame(){try{const now=Date.now(),dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;update(dt);render();if(typeof requestAnimationFrame==='function')requestAnimationFrame(frame);else setTimeout(frame,16);}catch(err){__showFatalError(err);}}
function screenToGround(px,py){const nx=(px/W)*2-1,ny=1-(py/H)*2,sx=nx*viewW/2,sy=ny*viewH/2,elev=Math.atan2(13,16);return {x:sx,z:-sy/Math.sin(elev)};}
function touch(x,y){if(won||lost){makeLevel();return;}const nx=x/W,ny=y/H;if(ny>.77){const i=Math.max(0,Math.min(2,Math.floor(nx*3)));if(sheep[i].active){selected=i;eatClock=0;}return;}const p=screenToGround(x,y);if(p.x>=-3.5&&p.x<=3.5&&p.z>=-3.5&&p.z<=3.5){const s=sheep[selected];if(s&&s.active){const t=nearestTile(s);if(t){s.tx=t.x;s.tz=t.z;}}}}
wx.onTouchStart(e=>{if(!e.touches||!e.touches.length)return;const p=e.touches[0];touch(p.clientX,p.clientY);});
if(typeof requestAnimationFrame==='function')requestAnimationFrame(frame);else setTimeout(frame,16);

} catch (err) {
  __showFatalError(err);
}
