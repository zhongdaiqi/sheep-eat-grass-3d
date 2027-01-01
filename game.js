// Sheep Eat Grass 3D — native WebGL renderer for WeChat Mini Game
const canvas = wx.createCanvas();
const gl = canvas.getContext('webgl', { antialias: true, alpha: false });
if (!gl) throw new Error('WebGL is required for this 3D game.');
const sys = wx.getSystemInfoSync();
const W = sys.windowWidth, H = sys.windowHeight, DPR = Math.min(sys.pixelRatio || 1, 2);
canvas.width = Math.floor(W * DPR); canvas.height = Math.floor(H * DPR); gl.viewport(0,0,canvas.width,canvas.height);

const VSH = 'attribute vec3 aPos; attribute vec3 aNormal; uniform mat4 uMVP; uniform mat4 uModel; varying vec3 vN; varying vec3 vP; void main(){ vec4 wp=uModel*vec4(aPos,1.0); vP=wp.xyz; vN=normalize(mat3(uModel)*aNormal); gl_Position=uMVP*vec4(aPos,1.0); }';
const FSH = 'precision mediump float; uniform vec4 uColor; varying vec3 vN; varying vec3 vP; void main(){ vec3 L=normalize(vec3(-0.45,0.85,0.55)); float d=max(dot(normalize(vN),L),0.0); float shade=0.62+0.38*d; float fog=smoothstep(10.0,22.0,length(vP)); vec3 c=uColor.rgb*shade; c=mix(c,vec3(0.68,0.84,0.78),fog*0.22); gl_FragColor=vec4(c,uColor.a); }';
function shader(type,src){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s;}
const prog=gl.createProgram();gl.attachShader(prog,shader(gl.VERTEX_SHADER,VSH));gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,FSH));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);
const loc={pos:gl.getAttribLocation(prog,'aPos'),normal:gl.getAttribLocation(prog,'aNormal'),mvp:gl.getUniformLocation(prog,'uMVP'),model:gl.getUniformLocation(prog,'uModel'),color:gl.getUniformLocation(prog,'uColor')};
function mesh(data){const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(data),gl.STATIC_DRAW);return {b,count:data.length/6};}
function makeSphere(rings=12,segs=16){const d=[];for(let y=0;y<rings;y++){const v0=y/rings*Math.PI,v1=(y+1)/rings*Math.PI;for(let x=0;x<segs;x++){const u0=x/segs*Math.PI*2,u1=(x+1)/segs*Math.PI*2;const p=(v,u)=>[Math.sin(v)*Math.cos(u),Math.cos(v),Math.sin(v)*Math.sin(u)];const a=p(v0,u0),b=p(v1,u0),c=p(v1,u1),e=p(v0,u1);for(const q of [a,b,c,a,c,e])d.push(...q,...q);}}return mesh(d);}
function makeCube(){const d=[],faces=[[[0,0,1],[[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]]],[[0,0,-1],[[.5,-.5,-.5],[-.5,-.5,-.5],[-.5,.5,-.5],[.5,-.5,-.5],[-.5,.5,-.5],[.5,.5,-.5]]],[[1,0,0],[[.5,-.5,.5],[.5,-.5,-.5],[.5,.5,-.5],[.5,-.5,.5],[.5,.5,-.5],[.5,.5,.5]]],[[-1,0,0],[[-.5,-.5,-.5],[-.5,-.5,.5],[-.5,.5,.5],[-.5,-.5,-.5],[-.5,.5,.5],[-.5,.5,-.5]]],[[0,1,0],[[-.5,.5,.5],[.5,.5,.5],[.5,.5,-.5],[-.5,.5,.5],[.5,.5,-.5],[-.5,.5,-.5]]],[[0,-1,0],[[-.5,-.5,-.5],[.5,-.5,-.5],[.5,-.5,.5],[-.5,-.5,-.5],[.5,-.5,.5],[-.5,-.5,.5]]]];for(const f of faces)for(const p of f[1])d.push(...p,...f[0]);return mesh(d);}
const SPHERE=makeSphere(), CUBE=makeCube();
function ident(){return [1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];}
function mul(a,b){const o=new Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o;}
function translate(x,y,z){const m=ident();m[12]=x;m[13]=y;m[14]=z;return m;}
function scale(x,y,z){const m=ident();m[0]=x;m[5]=y;m[10]=z;return m;}
function rotY(a){const m=ident(),c=Math.cos(a),s=Math.sin(a);m[0]=c;m[2]=-s;m[8]=s;m[10]=c;return m;}
function perspective(fovy,aspect,near,far){const f=1/Math.tan(fovy/2),nf=1/(near-far);return [f/aspect,0,0,0,0,f,0,0,0,0,(far+near)*nf,-1,0,0,2*far*near*nf,0];}
function lookAt(e,c,u){let zx=e[0]-c[0],zy=e[1]-c[1],zz=e[2]-c[2],n=Math.hypot(zx,zy,zz);zx/=n;zy/=n;zz/=n;let xx=u[1]*zz-u[2]*zy,xy=u[2]*zx-u[0]*zz,xz=u[0]*zy-u[1]*zx;n=Math.hypot(xx,xy,xz);xx/=n;xy/=n;xz/=n;const yx=zy*xz-zz*xy,yy=zz*xx-zx*xz,yz=zx*xy-zy*xx;return [xx,yx,zx,0,xy,yy,zy,0,xz,yz,zz,0,-(xx*e[0]+xy*e[1]+xz*e[2]),-(yx*e[0]+yy*e[1]+yz*e[2]),-(zx*e[0]+zy*e[1]+zz*e[2]),1];}
const VP=mul(perspective(Math.PI/4,W/H,.1,60),lookAt([0,10,12],[0,0,0],[0,1,0]));
function draw(m,x,y,z,sx,sy,sz,color,ry=0){const model=mul(translate(x,y,z),mul(rotY(ry),scale(sx,sy,sz)));gl.uniformMatrix4fv(loc.model,false,new Float32Array(model));gl.uniformMatrix4fv(loc.mvp,false,new Float32Array(mul(VP,model)));gl.uniform4fv(loc.color,color);gl.bindBuffer(gl.ARRAY_BUFFER,m.b);gl.enableVertexAttribArray(loc.pos);gl.enableVertexAttribArray(loc.normal);gl.vertexAttribPointer(loc.pos,3,gl.FLOAT,false,24,0);gl.vertexAttribPointer(loc.normal,3,gl.FLOAT,false,24,12);gl.drawArrays(gl.TRIANGLES,0,m.count);}
const C={grass:[.39,.68,.28,1],grass2:[.48,.76,.32,1],soil:[.48,.31,.19,1],wood:[.40,.23,.13,1],cream:[.98,.94,.83,1],pink:[.86,.55,.49,1],dark:[.20,.16,.13,1],sky:[.57,.79,.86,1],gold:[.96,.68,.27,1],blue:[.30,.59,.84,1],coral:[.91,.39,.31,1],lilac:[.64,.49,.79,1]};
const colors=[C.gold,C.blue,C.coral,C.lilac];
const board={n:7,tiles:[],fences:[]};
for(let z=0;z<7;z++)for(let x=0;x<7;x++)board.tiles.push({x:x-3,z:z-3,alive:Math.random()>.13,color:(x+z)%4});
const sheep=[{x:-2.3,z:4.15,tx:-2.3,tz:4.15,c:0,count:5,dir:0},{x:0,z:4.15,tx:0,tz:4.15,c:1,count:5,dir:0},{x:2.3,z:4.15,tx:2.3,tz:4.15,c:2,count:5,dir:0}];
let selected=0,score=0,started=false,ended=false,tick=0,last=Date.now(),cam=0;
function sheepModel(s,t){const bob=Math.sin(t*5+s.x)*.045, x=s.x,y=.38+bob,z=s.z, coat=colors[s.c];draw(SPHERE,x,y,z,.82,.62,.65,C.cream);for(let i=0;i<7;i++){const a=i*Math.PI*2/7;draw(SPHERE,x+Math.cos(a)*.47,y+.12,z+Math.sin(a)*.38,.35,.34,.35,C.cream);}draw(SPHERE,x+.56,y+.03,z-.02,.43,.42,.40,C.pink);draw(SPHERE,x+.72,y+.10,z-.20,.10,.10,.10,C.dark);draw(SPHERE,x+.72,y+.10,z+.15,.10,.10,.10,C.dark);draw(SPHERE,x+.53,y+.42,z-.40,.13,.34,.16,C.pink,-.35);draw(SPHERE,x+.53,y+.42,z+.35,.13,.34,.16,C.pink,.35);for(const lx of [-.42,.38])for(const lz of [-.35,.35])draw(CUBE,x+lx,y-.40,z+lz,.14,.42,.15,C.wood);draw(SPHERE,x-.12,y+.65,z,.24,.22,.24,coat);}
function render(){
  gl.enable(gl.DEPTH_TEST);gl.clearColor(.60,.82,.88,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  // distant rolling hills
  draw(SPHERE,-5,1.2,-6,5,2,2,C.grass);draw(SPHERE,4,1,-7,5,1.7,2,C.grass2);
  // floating farm island and earth edge
  draw(CUBE,0,-.28,0,9,.55,9,C.soil);draw(CUBE,0,.02,0,8.85,.18,8.85,C.grass);
  // checker-like target lawn cells with raised edges
  for(const tile of board.tiles){if(!tile.alive)continue;const col=colors[tile.color];draw(CUBE,tile.x,.17,tile.z,.94,.20,.94,col);for(let k=0;k<3;k++){const a=(tile.x*7+tile.z*3+k)*.7;draw(SPHERE,tile.x+Math.cos(a)*.22,.34,tile.z+Math.sin(a)*.22,.08,.23,.08,C.grass2,a);}}
  // timber fence around board
  for(let i=-4;i<=4;i++){for(const z of [-4.25,4.25]){draw(CUBE,i,.48,z,.12,.9,.12,C.wood);if(i<4)draw(CUBE,i+.5,.63,z,.95,.12,.12,C.gold);}for(const x of [-4.25,4.25]){draw(CUBE,x,.48,i,.12,.9,.12,C.wood);if(i<4)draw(CUBE,x,.63,i+.5,.12,.12,.95,C.gold);}}
  // sheep pens and animals
  for(let i=0;i<sheep.length;i++){const s=sheep[i];draw(CUBE,s.x,.18,s.z,1.75,.22,1.45,i===selected?C.gold:C.wood);sheepModel(s,tick);}
  // small trees at corners
  for(const [x,z] of [[-5,-3],[5,-3],[-5,3],[5,3]]){draw(CUBE,x,.55,z,.22,1.1,.22,C.wood);draw(SPHERE,x,1.55,z, .8,.95,.8,C.grass2);}
}
function update(dt){tick+=dt;for(const s of sheep){const dx=s.tx-s.x,dz=s.tz-s.z,d=Math.hypot(dx,dz);if(d>.05){const step=Math.min(d,dt*2.6);s.x+=dx/d*step;s.z+=dz/d*step;s.dir=Math.atan2(dx,dz);}else if(s.count>0&&started&&!ended){let best=null,bd=999;for(const t of board.tiles)if(t.alive&&t.color===s.c){const dd=Math.hypot(t.x-s.x,t.z-s.z);if(dd<bd){bd=dd;best=t;}}if(best&&bd<1.8){best.alive=false;s.count--;score++;}else if(best){s.tx=best.x;s.tz=best.z;}else{s.count=0;}}}}
function frame(){const now=Date.now(),dt=Math.min(.04,(now-last)/1000);last=now;update(dt);render();requestAnimationFrame(frame);}
function restart(){score=0;for(const t of board.tiles){t.alive=true;}sheep.forEach((s,i)=>{s.x=[-2.3,0,2.3][i];s.z=s.tx===4.15?4.15:4.15;s.tx=s.x;s.tz=4.15;s.count=5;});started=true;ended=false;}
function touch(x,y){const nx=x/W,ny=y/H;if(!started){restart();return;}if(ny>.68){selected=Math.max(0,Math.min(2,Math.floor(nx*3)));const s=sheep[selected];if(s.count>0){const candidates=board.tiles.filter(t=>t.alive&&t.color===s.c);if(candidates.length){candidates.sort((a,b)=>Math.hypot(a.x-s.x,a.z-s.z)-Math.hypot(b.x-s.x,b.z-s.z));s.tx=candidates[0].x;s.tz=candidates[0].z;}}return;}const gx=(nx-.5)*8,gz=(ny-.48)*11;if(Math.abs(gx)<3.8&&Math.abs(gz)<3.8){const s=sheep[selected];s.tx=Math.max(-3,Math.min(3,Math.round(gx)));s.tz=Math.max(-3,Math.min(3,Math.round(gz)));}}
wx.onTouchStart(e=>{const p=e.touches[0];touch(p.clientX,p.clientY);});
if(typeof requestAnimationFrame==='function')requestAnimationFrame(frame);else setInterval(frame,16);
