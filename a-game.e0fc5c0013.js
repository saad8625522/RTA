// ---------- renderer, materials and 3D models (Three.js) ----------
const cv=document.getElementById('gl');
let bootFails=0;try{bootFails=+localStorage.getItem('rta-boot')||0;localStorage.setItem('rta-boot',String(bootFails+1))}catch(e){}
const safeMode=(()=>{try{return localStorage.getItem('rta-safe')==='1'}catch(e){return false}})()||bootFails>=2;
let renderer,glInfo={ver:'none',err:''};
{const tries=safeMode?[{antialias:false,powerPreference:'default'}]:[{antialias:true,powerPreference:'high-performance'},{antialias:false,powerPreference:'default'},{antialias:false,powerPreference:'low-power',precision:'mediump',stencil:false}];
 for(const a of tries){try{renderer=new T.WebGLRenderer({canvas:cv,...a});glInfo.ver='WebGL 2';break}catch(e){glInfo.err=String(e&&e.message||e)}}
 if(!renderer){let one=false;try{one=!!document.createElement('canvas').getContext('webgl')}catch(e){}glInfo.ver=one?'WebGL 1 only':'none';window.RTA_NOGL=glInfo}}
window.RTA_GL=glInfo;
if(renderer){renderer.debug.onShaderError=()=>{glInfo.shaderErrors=(glInfo.shaderErrors||0)+1};
 cv.addEventListener('webglcontextlost',e=>{e.preventDefault();window.rtaContext&&window.rtaContext(false)});cv.addEventListener('webglcontextrestored',()=>window.rtaContext&&window.rtaContext(true))}
else renderer=new Proxy({},{get:()=>()=>{}});
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
const scene3=new T.Scene(),camera=new T.PerspectiveCamera(60,2,.3,1500);
scene3.fog=new T.FogExp2(0xbcc8d4,.0028);
const sunL=new T.DirectionalLight(0xffffff,3);sunL.castShadow=true;sunL.shadow.mapSize.set(2048,2048);sunL.shadow.bias=-.0004;sunL.shadow.normalBias=.05;
const sc=sunL.shadow.camera;sc.left=sc.bottom=-55;sc.right=sc.top=55;sc.near=1;sc.far=420;scene3.add(sunL,sunL.target);
const hemi=new T.HemisphereLight(0xbfd6ff,0x6b5d4a,.7);scene3.add(hemi);
const col=h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255];
// ----- canvas textures -----
const tr=(()=>{let s=99;return()=>(s=(s*16807)%2147483647)/2147483647})();
function canvas(w,h,fn){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);return c}
function tex(c,srgb=true){const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t}
function speckle(g,w,h,n,a,s=2){for(let i=0;i<n;i++){const v=tr()<.5?0:255;g.fillStyle=`rgba(${v},${v},${v},${tr()*a})`;g.fillRect(tr()*w,tr()*h,1+tr()*s,1+tr()*s)}}
function stains(g,w,h,n,c){for(let i=0;i<n;i++){const x=tr()*w,y=tr()*h,r=10+tr()*60,gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,c);gr.addColorStop(1,'transparent');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2)}}
function normalFrom(c,k=2){const w=c.width,h=c.height,d=c.getContext('2d').getImageData(0,0,w,h).data;return tex(canvas(w,h,g=>{const o=g.createImageData(w,h),L=(x,y)=>d[(((y+h)%h)*w+(x+w)%w)*4]/255;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const dx=(L(x-1,y)-L(x+1,y))*k,dy=(L(x,y+1)-L(x,y-1))*k,l=Math.hypot(dx,dy,1),i=(y*w+x)*4;o.data[i]=(dx/l*.5+.5)*255;o.data[i+1]=(dy/l*.5+.5)*255;o.data[i+2]=(1/l*.5+.5)*255;o.data[i+3]=255}g.putImageData(o,0,0)}),false)}
const std=o=>new T.MeshStandardMaterial(o);
const MAT={},nightMats=[];
function surface(name,w,h,draw,{rough=.9,metal=0,bump=2,env=1}={}){const c=canvas(w,h,draw);MAT[name]=std({map:tex(c),normalMap:bump?normalFrom(c,bump):null,roughness:rough,metalness:metal,envMapIntensity:env,vertexColors:true});return MAT[name]}
// facade: one texture tile = 4 bays x 4 floors
function facade(name,style){const W=512,H=512,lit=[];
 const alb=canvas(W,H,g=>{g.fillStyle=style==='glass'?'#51697a':'#e9e4da';g.fillRect(0,0,W,H);if(style!=='glass'){speckle(g,W,H,5000,.07);stains(g,W,H,18,'rgba(90,75,55,.16)')}
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){const x=i*128,y=j*128;
   if(style==='glass'){const gr=g.createLinearGradient(x,y,x+128,y+128),b=tr()*26;gr.addColorStop(0,`rgb(${70+b},${104+b},${128+b})`);gr.addColorStop(1,`rgb(${32+b},${52+b},${70+b})`);g.fillStyle=gr;g.fillRect(x+3,y+3,122,96);g.fillStyle='#242c33';g.fillRect(x+3,y+101,122,24);g.fillStyle='#aab4bc';g.fillRect(x,y,3,128);g.fillRect(x+63,y,2,99);g.fillRect(x,y+99,128,3);g.fillRect(x,y,128,3);lit.push([x+3,y+3,122,96]);continue}
   const wx=x+(style==='flat'?22:34),ww=style==='flat'?84:60,wy=y+26,wh=style==='flat'?72:78;
   g.fillStyle='rgba(0,0,0,.28)';g.fillRect(wx-9,wy-14,ww+18,9);g.fillStyle='#cfc8bc';g.fillRect(wx-10,wy-18,ww+20,6);
   g.fillStyle=['#5a3a28','#e8e8e6','#2e5a56','#6a6f75'][(i+j*3+(tr()*2|0))%4];g.fillRect(wx-4,wy-4,ww+8,wh+8);
   const gr=g.createLinearGradient(wx,wy,wx+ww,wy+wh);gr.addColorStop(0,'#6f8797');gr.addColorStop(.45,'#273540');gr.addColorStop(1,'#131b22');g.fillStyle=gr;g.fillRect(wx,wy,ww,wh);
   if(tr()<.45){g.fillStyle=['#a8433a','#d8c9a0','#4d6f94','#8a9a6a'][tr()*4|0];g.fillRect(wx+(tr()<.5?0:ww*.55),wy,ww*.45,wh*(.5+tr()*.5))}
   g.fillStyle='#b9bdbf';g.fillRect(wx+ww/2-2,wy,4,wh);g.fillRect(wx,wy+wh*.3,ww,3);
   if(style==='grill'){g.strokeStyle='rgba(30,30,30,.75)';g.lineWidth=2;for(let k=wx;k<=wx+ww;k+=10){g.beginPath();g.moveTo(k,wy+wh*.45);g.lineTo(k,wy+wh);g.stroke()}g.beginPath();g.moveTo(wx,wy+wh*.45);g.lineTo(wx+ww,wy+wh*.45);g.stroke()}
   g.fillStyle='#d6d0c4';g.fillRect(wx-8,wy+wh+3,ww+16,7);g.fillStyle='rgba(60,45,30,.2)';g.fillRect(wx+4,wy+wh+10,4,18+tr()*24);g.fillRect(wx+ww-8,wy+wh+10,3,10+tr()*20);
   g.fillStyle='rgba(0,0,0,.12)';g.fillRect(x,y+122,128,6);lit.push([wx,wy,ww,wh])}});
 const em=canvas(W,H,g=>{g.fillStyle='#000';g.fillRect(0,0,W,H);for(const[x,y,w,h]of lit)if(tr()<.4){g.fillStyle=tr()<.7?`rgba(255,${180+tr()*50|0},110,${.55+tr()*.45})`:'rgba(190,220,255,.8)';g.fillRect(x,y,w,h)}});
 const rm=canvas(W,H,g=>{g.fillStyle=style==='glass'?'#00b0b0':'#00e600';g.fillRect(0,0,W,H);for(const[x,y,w,h]of lit){g.fillStyle=style==='glass'?'#0012e0':'#001c70';g.fillRect(x,y,w,h)}});
 const orm=tex(rm,false);
 const m=std({map:tex(alb),normalMap:normalFrom(alb,1.6),roughnessMap:orm,metalnessMap:orm,roughness:1,metalness:1,emissive:0xffffff,emissiveMap:tex(em),emissiveIntensity:0,vertexColors:true,envMapIntensity:style==='glass'?1.5:1});nightMats.push([m,1.5]);MAT[name]=m}
function makeMaterials(img){
 facade('flat','flat');facade('grill','grill');facade('glass','glass');
 surface('asphalt',512,512,(g,w,h)=>{g.fillStyle='#4a4a4c';g.fillRect(0,0,w,h);speckle(g,w,h,22000,.16);stains(g,w,h,26,'rgba(0,0,0,.2)');g.strokeStyle='rgba(15,15,15,.5)';for(let i=0;i<7;i++){g.beginPath();let x=tr()*w,y=tr()*h;g.moveTo(x,y);for(let k=0;k<9;k++){x+=tr()*40-20;y+=tr()*40-10;g.lineTo(x,y)}g.stroke()}},{rough:.82,bump:1.5,env:.5});
 surface('paver',256,256,(g,w,h)=>{g.fillStyle='#77736c';g.fillRect(0,0,w,h);for(let y=0;y<8;y++)for(let x=-1;x<8;x++){const v=140+tr()*38;g.fillStyle=y%4<2?`rgb(${v},${v*.95},${v*.88})`:`rgb(${v*1.02},${v*.78},${v*.68})`;g.fillRect(x*32+(y%2)*16+1,y*32+1,30,30)}speckle(g,w,h,4000,.14);stains(g,w,h,10,'rgba(60,45,30,.22)')},{bump:2.5,env:.4});
 surface('concrete',256,256,(g,w,h)=>{g.fillStyle='#d8d4cc';g.fillRect(0,0,w,h);speckle(g,w,h,5000,.12);stains(g,w,h,14,'rgba(80,70,55,.2)')},{bump:1,env:.5});
 surface('paint',64,64,(g,w,h)=>{g.fillStyle='#f4f2ea';g.fillRect(0,0,w,h);speckle(g,w,h,200,.25)},{rough:.6,bump:0});
 surface('dirt',256,256,(g,w,h)=>{g.fillStyle='#9a7a56';g.fillRect(0,0,w,h);speckle(g,w,h,9000,.2,3);stains(g,w,h,20,'rgba(70,50,30,.35)')},{bump:2,env:.3});
 surface('sand',256,256,(g,w,h)=>{g.fillStyle='#e0c795';g.fillRect(0,0,w,h);speckle(g,w,h,9000,.14);stains(g,w,h,14,'rgba(160,120,70,.25)')},{bump:2,env:.3});
 surface('metal',128,128,(g,w,h)=>{g.fillStyle='#c9ccce';g.fillRect(0,0,w,h);for(let x=0;x<w;x+=16){const gr=g.createLinearGradient(x,0,x+16,0);gr.addColorStop(0,'#777');gr.addColorStop(.5,'#eee');gr.addColorStop(1,'#777');g.fillStyle=gr;g.fillRect(x,0,16,h)}stains(g,w,h,14,'rgba(130,70,30,.4)')},{rough:.55,metal:.5,bump:2});
 surface('shutter',128,128,(g,w,h)=>{g.fillStyle='#9fa6aa';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=8){g.fillStyle='#d5dadd';g.fillRect(0,y,w,3);g.fillStyle='#565c60';g.fillRect(0,y+6,w,2)}stains(g,w,h,10,'rgba(90,60,40,.35)')},{rough:.5,metal:.45,bump:3});
 for(let kind=0;kind<4;kind++){surface('shop'+kind,512,256,(g,w,h)=>{const bg=g.createLinearGradient(0,0,0,h);bg.addColorStop(0,['#6a5434','#5a2c24','#26384a','#3c4434'][kind]);bg.addColorStop(1,'#15110d');g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle='#fff2cc';for(let x=40;x<w;x+=130)g.fillRect(x,12,70,6);
 if(kind===1){for(let x=20;x<w;x+=46){const c=`hsl(${tr()*360},55%,${35+tr()*25}%)`;g.fillStyle='#bbb';g.fillRect(x+4,50,26,3);g.fillStyle=c;g.beginPath();g.moveTo(x+8,55);g.lineTo(x+26,55);g.lineTo(x+36,175+tr()*30);g.lineTo(x-2,175+tr()*30);g.fill()}g.fillStyle='#5a3a22';g.fillRect(0,214,w,42)}
 else if(kind===2){for(let r=0;r<2;r++)for(let x=18;x<w-90;x+=122){g.fillStyle='#0a0d10';g.fillRect(x,40+r*80,96,58);const gr=g.createLinearGradient(x,0,x+96,0);gr.addColorStop(0,`hsl(${tr()*360},60%,55%)`);gr.addColorStop(1,`hsl(${tr()*360},60%,30%)`);g.fillStyle=gr;g.fillRect(x+4,44+r*80,88,50)}g.fillStyle='#d8dde2';g.fillRect(0,206,w,50)}
 else if(kind===3){for(let r=0;r<3;r++){g.fillStyle='#8a6c48';g.fillRect(0,64+r*48,w,5);for(let x=8;x<w-20;x+=24+tr()*8){g.fillStyle=`hsl(${25+tr()*30},45%,${40+tr()*30}%)`;g.beginPath();g.ellipse(x+9,50+r*48,9,13,0,0,7);g.fill()}}for(let x=0;x<w;x+=58){g.fillStyle='#b89868';g.beginPath();g.ellipse(x+28,232,27,30,0,0,7);g.fill();g.fillStyle=['#c8401c','#e8b020','#6a7a2a','#e8e0c8'][tr()*4|0];g.beginPath();g.ellipse(x+28,208,23,11,0,0,7);g.fill()}}
 else{g.fillStyle='#c8a878';g.fillRect(0,178,w,78);for(let x=6;x<w;x+=52)for(let y=0;y<3;y++){g.fillStyle=['#e8a830','#f0e0b0','#c86020','#8a4a20','#d8e0a0'][tr()*5|0];for(let k=0;k<14;k++){g.beginPath();g.arc(x+8+tr()*34,70+y*40+tr()*16,6,0,7);g.fill()}g.fillStyle='#d8d0c0';g.fillRect(x,92+y*40,48,4)}}
 g.fillStyle='rgba(180,210,230,.1)';g.beginPath();g.moveTo(60,0);g.lineTo(190,0);g.lineTo(40,256);g.lineTo(0,256);g.lineTo(0,100);g.fill();g.fillStyle='#2b2f33';for(const x of[0,170,340,506])g.fillRect(x,0,6,h)},{rough:.3,bump:0});
 {const m=MAT['shop'+kind];m.emissive.set(0xffffff);m.emissiveMap=m.map;m.userData.base=.06;nightMats.push([m,.9])}}
 const it=(i,srgb=true)=>{const t=new T.Texture(i);t.wrapS=t.wrapT=T.RepeatWrapping;if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;t.needsUpdate=true;return t};
 MAT.brick=std({map:img.brick?it(img.brick):null,bumpMap:img.bump?it(img.bump,false):null,bumpScale:2,roughness:.9,vertexColors:true});
 MAT.grass=std({map:img.grass?it(img.grass):null,roughness:1,vertexColors:true,envMapIntensity:.4});
 MAT.plain=std({roughness:.7,vertexColors:true});MAT.steel=std({roughness:.4,metalness:.8,vertexColors:true});
 MAT.glow=std({vertexColors:true,emissive:0xffe2b0,emissiveIntensity:0});nightMats.push([MAT.glow,3]);
 const wn=normalFrom(canvas(256,256,(g,w,h)=>{g.fillStyle='#808080';g.fillRect(0,0,w,h);stains(g,w,h,150,'rgba(255,255,255,.35)');stains(g,w,h,150,'rgba(0,0,0,.35)')}),3);
 MAT.water=std({color:0x1b5a6e,roughness:.12,metalness:.35,normalMap:wn,vertexColors:true,envMapIntensity:1.4});
 const leaf=tex(canvas(256,256,(g)=>{for(let i=0;i<230;i++){const a=tr()*6.28,r=Math.sqrt(tr())*112,x=128+Math.cos(a)*r,y=128+Math.sin(a)*r;g.save();g.translate(x,y);g.rotate(tr()*6.28);g.fillStyle=`hsl(${80+tr()*35},${38+tr()*22}%,${16+tr()*22}%)`;g.beginPath();g.ellipse(0,0,13,5.5,0,0,7);g.fill();g.strokeStyle='rgba(220,255,180,.35)';g.beginPath();g.moveTo(-12,0);g.lineTo(12,0);g.stroke();g.restore()}}));
 MAT.leaf=std({map:leaf,alphaTest:.45,side:T.DoubleSide,roughness:.8,envMapIntensity:.5});
 const frond=tex(canvas(512,128,g=>{g.strokeStyle='#6d7d2c';g.lineWidth=6;g.beginPath();g.moveTo(0,64);g.lineTo(505,64);g.stroke();for(let x=14;x<500;x+=9){const len=58*Math.sin(Math.min(1,x/420+.18)*2.6);for(const s of[-1,1]){g.strokeStyle=`hsl(${90+tr()*25},55%,${22+tr()*18}%)`;g.lineWidth=5;g.beginPath();g.moveTo(x,64);g.quadraticCurveTo(x+16,64+s*len*.6,x+34,64+s*len);g.stroke()}}}));
 MAT.frond=std({map:frond,alphaTest:.4,side:T.DoubleSide,roughness:.8});
 MAT.bark=std({color:0x6a5038,roughness:1})}
// ----- static world merged per chunk and material -----
const CH=170,buckets=new Map();
function bucket(mat,x,z){const k=mat+'|'+Math.floor(x/CH)+'|'+Math.floor(z/CH);let b=buckets.get(k);if(!b)buckets.set(k,b={mat,p:[],n:[],u:[],c:[]});return b}
const lin=h=>{const c=new T.Color(h);return[c.r,c.g,c.b]};
function quad(b,v,n,uv,c){for(const i of[0,1,2,0,2,3]){b.p.push(...v[i]);b.n.push(...n);b.u.push(...uv[i]);b.c.push(...c)}}
// box with metre-based texture coordinates; tile = [metres per tile across, up]
let NOGEO=false;
function mbox(mat,x,y,z,w,h,d,color=0xffffff,{tile=[4,4],ry=0,top=null,bottom=false}={}){if(NOGEO)return;const b=bucket(mat,x,z),c=lin(color),cs=Math.cos(ry),sn=Math.sin(ry),P=(a,e,f)=>{const lx=a*w/2,lz=f*d/2;return[x+lx*cs+lz*sn,y+e*h/2,z-lx*sn+lz*cs]},N=(a,f)=>[a*cs+f*sn,0,-a*sn+f*cs];
 const y0=(y-h/2)/tile[1],y1=(y+h/2)/tile[1];const side=(a,bb,nx,nz,len)=>{const u=len/tile[0];quad(b,[P(a[0],-1,a[1]),P(bb[0],-1,bb[1]),P(bb[0],1,bb[1]),P(a[0],1,a[1])],N(nx,nz),[[0,y0],[u,y0],[u,y1],[0,y1]],c)};
 side([-1,1],[1,1],0,1,w);side([1,-1],[-1,-1],0,-1,w);side([1,1],[1,-1],1,0,d);side([-1,-1],[-1,1],-1,0,d);
 const tb=top?bucket(top[0],x,z):b,tc=top?lin(top[1]):c,s=top?3:tile[0];quad(tb,[P(-1,1,1),P(1,1,1),P(1,1,-1),P(-1,1,-1)],[0,1,0],[[0,0],[w/s,0],[w/s,d/s],[0,d/s]],tc);
 if(bottom)quad(b,[P(-1,-1,-1),P(1,-1,-1),P(1,-1,1),P(-1,-1,1)],[0,-1,0],[[0,0],[1,0],[1,1],[0,1]],c)}
function ground(mat,x,z,w,d,y,color=0xffffff,tile=6){if(NOGEO)return;const b=bucket(mat,x,z);quad(b,[[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2]],[0,1,0],[[(x-w/2)/tile,-(z+d/2)/tile],[(x+w/2)/tile,-(z+d/2)/tile],[(x+w/2)/tile,-(z-d/2)/tile],[(x-w/2)/tile,-(z-d/2)/tile]],lin(color))}
// any geometry placed into the merged world
function mgeo(mat,geo,x,y,z,color=0xffffff,ry=0,s=[1,1,1]){if(NOGEO)return;const g=geo.index?geo.toNonIndexed():geo,m=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),ry),new T.Vector3(...s)),nm=new T.Matrix3().getNormalMatrix(m),b=bucket(mat,x,z),c=lin(color),p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv,v=new T.Vector3();
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(m);b.p.push(v.x,v.y,v.z);v.fromBufferAttribute(n,i).applyMatrix3(nm).normalize();b.n.push(v.x,v.y,v.z);b.u.push(u?u.getX(i):0,u?u.getY(i):0);b.c.push(...c)}}
const staticMeshes=[];
function bakeWorld(){for(const b of buckets.values()){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(b.u,2));g.setAttribute('color',new T.Float32BufferAttribute(b.c,3));g.computeBoundingSphere();
 const m=new T.Mesh(g,MAT[b.mat]);m.receiveShadow=true;m.castShadow=!['asphalt','paver','paint','sand','dirt','water','grass'].includes(b.mat);m.matrixAutoUpdate=false;scene3.add(m);staticMeshes.push(m)}buckets.clear()}
// instanced props, split into areas so far ones are skipped
const inst=new Map();
function place(name,geo,mat,x,y,z,ry,s){if(NOGEO)return;const k=name+'|'+Math.floor(x/200)+'|'+Math.floor(z/200);let e=inst.get(k);if(!e)inst.set(k,e={geo,mat,list:[]});e.list.push(new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),ry),new T.Vector3(s,s,s)))}
function bakeInstances(){for(const e of inst.values()){const m=new T.InstancedMesh(e.geo,e.mat,e.list.length);e.list.forEach((t,i)=>m.setMatrixAt(i,t));m.castShadow=true;m.receiveShadow=e.mat!==MAT.leaf;m.computeBoundingSphere();scene3.add(m);staticMeshes.push(m)}inst.clear()}
// ----- trees -----
let TREES;
function makeTrees(){const make=seed=>{const g=new T.TreeGenerator(MAT.bark).setSeed(seed).setLevels(1);const mesh=g.build(),geo=mesh.geometry;geo.computeBoundingBox();const bb=geo.boundingBox,k=5.2/(bb.max.y-bb.min.y);geo.translate(0,-bb.min.y,0);geo.scale(k,k,k);geo.computeBoundingBox();
  const p=geo.attributes.position,top=[];for(let i=0;i<p.count;i++)if(p.getY(i)>2.6)top.push([p.getX(i),p.getY(i),p.getZ(i)]);
  const card=new T.PlaneGeometry(1.35,1.35),cards=[];for(let i=0;i<230;i++){let c;if(i<90&&top.length){c=top[tr()*top.length|0]}else{const a=tr()*6.28,e=tr()*2-1,r=Math.sqrt(1-e*e)*(1+tr()*1.5);c=[Math.cos(a)*r,4.5+e*1.6,Math.sin(a)*r]}
   const q=card.clone();q.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(tr()*3-1.5,tr()*6.28,tr()*3)));q.translate(c[0],c[1]+.2,c[2]);const n=q.attributes.normal,v=new T.Vector3(c[0],c[1]-3.2,c[2]).normalize();for(let k2=0;k2<n.count;k2++)n.setXYZ(k2,v.x,v.y+.35,v.z);cards.push(q)}
  return{trunk:geo,leaves:T.BGU.mergeGeometries(cards)}};
 const curve=new T.CatmullRomCurve3([new T.Vector3(0,0,0),new T.Vector3(.15,2,0),new T.Vector3(.5,4.4,0),new T.Vector3(1,6.4,0)]),pt=new T.TubeGeometry(curve,14,.19,9);
 const fr=[];for(let i=0;i<11;i++){const g=new T.PlaneGeometry(3.6,1.1,10,2),p=g.attributes.position;for(let k=0;k<p.count;k++){const x=p.getX(k)+1.8,y=p.getY(k),t=x/3.6;p.setXYZ(k,x,Math.sin(t*2.2)*1.1-t*t*1.5-Math.abs(y)*.25,y)}g.computeVertexNormals();g.rotateY(i*.571+tr()*.2);g.rotateZ(0);g.translate(1,6.4,0);fr.push(g)}
 // rotate fronds around the crown, not the world origin
 fr.forEach((g,i)=>{g.translate(-1,-6.4,0);g.translate(1,6.4,0)});
 TREES={t:[make(3),make(8),make(21)],palm:{trunk:pt,leaves:T.BGU.mergeGeometries(fr)}}}
// ----- glTF models -----
const MODELS={},LOADWARN=[];
const lodGeo=new Map();
// Assets come either from files fetched by the loader page (window.RTA_FILES, real progress) or from the data embedded in RTA.html.
const b64bytes=s=>{const t=atob(s),a=new Uint8Array(t.length);for(let i=0;i<t.length;i++)a[i]=t.charCodeAt(i);return a};
const LOWMEM=(()=>{try{return(navigator.deviceMemory&&navigator.deviceMemory<=2)||(performance.memory&&performance.memory.jsHeapSizeLimit<6.5e8)}catch(e){return false}})();
async function assetBytes(n){const F=window.RTA_FILES;if(F&&F[n])return new Uint8Array(F[n]);if(window.rtaFetchAsset&&window.RTA_URLS&&window.RTA_URLS[n]){const b=await window.rtaFetchAsset(n);return new Uint8Array(b)}return b64bytes(ASSETS[n])}
const gunzip=async b=>{if(typeof DecompressionStream!=='undefined'&&typeof Response!=='undefined'){try{return await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()}catch(e){}}const u=T.gunzipSync(b);return u.buffer.slice(u.byteOffset,u.byteOffset+u.byteLength)};
const loadImage=(n,type)=>new Promise(res=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>{console.warn('texture failed',n);LOADWARN.push(n);res(null)};if(window.RTA_FILES&&window.RTA_FILES[n]){i.src=URL.createObjectURL(new Blob([window.RTA_FILES[n]],{type:'image/'+type}))}else i.src=`data:image/${type};base64,`+ASSETS[n]});
async function loadModel(n,critical){try{const L=loadModel.L||(loadModel.L=new T.GLTFLoader());MODELS[n]=await L.parseAsync(await gunzip(await assetBytes(n)),'');if(window.RTA_FILES)delete window.RTA_FILES[n];
  if(LODS[n])MODELS[n].scene.traverse(o=>{if(!o.isMesh||!LODS[n][o.name])return;const src=o.geometry,low=new T.BufferGeometry();for(const a in src.attributes)low.setAttribute(a,src.attributes[a]);low.morphAttributes=src.morphAttributes;low.morphTargetsRelative=src.morphTargetsRelative;low.setIndex(new T.BufferAttribute(new Uint32Array(b64bytes(LODS[n][o.name]).buffer),1));lodGeo.set(src,low)});
  return true}catch(e){console.warn('model failed',n,e);LOADWARN.push(n);if(critical)throw new Error('The character model could not be loaded');return false}}
// essential: the hero model and the three world textures
async function loadAssets(onStep){onStep('Preparing Rohit',8);await new Promise(r=>setTimeout(r,10));await loadModel('rohit',true);onStep('Preparing textures',30);
 return{brick:await loadImage('brick','jpeg'),bump:await loadImage('bump','jpeg'),grass:await loadImage('grass','jpeg')}}
// optional, loaded in the background while the menu and the game are already usable: pedestrians (women) and the supercar models
let LATE_DONE=false;
async function loadLateAssets(){if(LATE_DONE)return;LATE_DONE=true;for(const n of LOWMEM?['woman']:['woman','concept','conceptlo']){await new Promise(r=>setTimeout(r,120));await loadModel(n,false)}}
// ----- vehicles -----
let VM;const paintCache=new Map();
function paintMat(c){let m=paintCache.get(c);if(!m)paintCache.set(c,m=new T.MeshPhysicalMaterial({color:c,metalness:.55,roughness:.34,clearcoat:1,clearcoatRoughness:.06,envMapIntensity:1.2,side:T.DoubleSide}));return m}
function vehicleMats(){VM={glass:new T.MeshPhysicalMaterial({color:0x223038,metalness:.4,roughness:.04,transparent:true,opacity:.5,envMapIntensity:2,side:T.DoubleSide,depthWrite:false}),
 black:std({color:0x101113,roughness:.65}),rubber:std({color:0x0c0c0d,roughness:.92}),chrome:std({color:0xdfe3e8,metalness:1,roughness:.16}),seat:std({color:0x33261d,roughness:.8}),
 head:std({color:0xf4f6ff,emissive:0xfff1cc,emissiveIntensity:.25,roughness:.1,metalness:.3}),tail:std({color:0x7d0a0a,emissive:0xff1a10,emissiveIntensity:.35,roughness:.25}),brake:std({color:0xff2a18,emissive:0xff1a10,emissiveIntensity:3}),
 red:std({color:0x550000,emissive:0xff1010,emissiveIntensity:0}),blue:std({color:0x000a55,emissive:0x1040ff,emissiveIntensity:0}),yellow:paintMat(0xf0bc12),green:paintMat(0x176b34),wood:std({color:0x9a6b3c,roughness:.85}),tarp:std({color:0xc2491f,roughness:.9}),
 broken:std({color:0x1a1c1e,roughness:.8}),signal:std({color:0xc86a10,emissive:0x803800,emissiveIntensity:.25,roughness:.3}),gloss:std({color:0x0e0f12,metalness:.6,roughness:.28}),
 ao:new T.MeshBasicMaterial({map:tex(canvas(128,256,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.filter='blur(11px)';g.fillStyle='rgba(0,0,0,.72)';g.beginPath();g.roundRect(30,30,68,196,26);g.fill();g.fillStyle='rgba(0,0,0,.55)';for(const x of[24,82])for(const y of[44,170])g.fillRect(x,y,22,42)})),blending:T.MultiplyBlending,toneMapped:false,transparent:true,premultipliedAlpha:true,depthWrite:false}),
 plate:new T.MeshBasicMaterial({map:tex(canvas(256,64,g=>{g.fillStyle='#f4f4ee';g.fillRect(0,0,256,64);g.strokeStyle='#111';g.lineWidth=4;g.strokeRect(3,3,250,58);g.fillStyle='#111';g.font='bold 34px sans-serif';g.textAlign='center';g.fillText('DL 3C RT 4207',128,45)}))})}}
// smooth body: cross sections along the car, each a rounded rectangle
function loft(sec,{seg=22,pw=.34,caps=true}={}){const P=[],I=[];for(const[z,w,y0,y1]of sec){const cy=(y0+y1)/2,hh=(y1-y0)/2;for(let i=0;i<seg;i++){const a=i/seg*6.28318,c=Math.cos(a),s=Math.sin(a);P.push(Math.sign(c)*Math.abs(c)**pw*w/2,cy+Math.sign(s)*Math.abs(s)**pw*hh,z)}}
 for(let j=0;j<sec.length-1;j++)for(let i=0;i<seg;i++){const a=j*seg+i,b=j*seg+(i+1)%seg,c=a+seg,d=b+seg;I.push(a,b,d,a,d,c)}
 if(caps)for(const[j,f]of[[0,1],[sec.length-1,0]]){const z=sec[j][0],n=P.length/3;P.push(0,(sec[j][2]+sec[j][3])/2,z);for(let i=0;i<seg;i++){const a=j*seg+i,b=j*seg+(i+1)%seg;f?I.push(n,b,a):I.push(n,a,b)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);const o=T.BGU.toCreasedNormals(g,.75);o.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(o.attributes.position.count*2),2));return o}
function mesh(g,m,x=0,y=0,z=0,parent){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=!m.transparent;parent&&parent.add(o);return o}
const bx=(w,h,d,r=.04)=>loft([[-d/2,w-r*2,r-h/2,h/2-r],[-d/2+r,w,-h/2,h/2],[d/2-r,w,-h/2,h/2],[d/2,w-r*2,r-h/2,h/2-r]],{pw:.18});
function tube(pts,r,m,parent){return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),Math.max(4,pts.length*5),r,7),m,0,0,0,parent)}
let WG;
function wheelGeo(){const lathe=(pts)=>{const g=new T.LatheGeometry(pts.map(p=>new T.Vector2(p[0],p[1])),24);g.rotateZ(1.5708);return g};
 const tyre=lathe([[.66,-.46],[.9,-.5],[.99,-.38],[1,0],[.99,.38],[.9,.5],[.66,.46]]),rim=[lathe([[.58,-.4],[.68,-.5],[.68,.5],[.58,.4]])];
 for(const s of[-1,1]){const hub=new T.CylinderGeometry(.17,.17,.12,14);hub.rotateZ(1.5708);hub.translate(s*.43,0,0);rim.push(hub);for(let i=0;i<7;i++){const k=new T.BoxGeometry(.07,.54,.11);k.translate(s*.42,.37,0);k.rotateX(i*.8976);rim.push(k)}}
 const disc=new T.CylinderGeometry(.6,.6,.5,20);disc.rotateZ(1.5708);WG={tyre,rim:T.BGU.mergeGeometries(rim),disc}}
function wheel(r,width){if(!WG)wheelGeo();const g=new T.Group();mesh(WG.tyre,VM.rubber,0,0,0,g);mesh(WG.rim,VM.chrome,0,0,0,g);mesh(WG.disc,VM.black,0,0,0,g);g.scale.set(width,r,r);return g}
function addWheel(g,u,x,y,z,r,width,front){const pivot=new T.Group(),spin=new T.Group();spin.add(wheel(r,width));pivot.add(spin);pivot.position.set(x,y,z);g.add(pivot);u.wheels.push(spin);if(front)u.front.push(pivot)}
function conceptBuild(color){const g=new T.Group(),u={wheels:[],front:[],tail:[],seat:[.4,-.72,-.4]},holder=new T.Group();g.add(holder);const sports=color.type==='sports';
 const paint=paintMat(color.c),mats={paint,paint2:sports?paint:VM.gloss,glass:VM.glass,head:VM.head,tail:VM.tail,signal:VM.signal,rubber:VM.rubber,chrome:VM.chrome,seat:VM.seat,black:VM.black};
 const m=MODELS[color.low?'conceptlo':'concept'].scene.clone(true);
 m.traverse(o=>{if(!o.isMesh)return;const k=o.name.split('_').pop().replace(/\d+$/,'');o.material=mats[o.name.endsWith('paint2')?'paint2':k]||VM.black;o.castShadow=!color.low||k==='paint';o.receiveShadow=true;if(k==='glass')o.renderOrder=3});
 const wheels=m.children.filter(c=>c.name.startsWith('wheel_'));for(const w of wheels){const pivot=new T.Group();pivot.position.copy(w.position);w.position.set(0,0,0);m.add(pivot);pivot.add(w);u.wheels.push(w);if(/Front/.test(w.name))u.front.push(pivot)}
 // centre the body on the game's origin
 m.position.z=-.24;if(sports)holder.scale.set(.97,1.09,.97);holder.add(m);
 m.traverse(o=>{if(o.isMesh&&o.material===VM.tail)u.tail.push(o)});
 const sh=mesh(new T.PlaneGeometry(3.1,5.5),VM.ao,0,.025,0,g);sh.rotation.x=-Math.PI/2;sh.castShadow=false;sh.renderOrder=2;
 return[g,u]}
const cProtos=new Map();
function conceptCar(color){const k=color.type+color.c+':'+color.low;let e=cProtos.get(k);if(!e)cProtos.set(k,e=conceptBuild(color));const[p,u]=e,g=p.clone(true),find=o=>{const path=[];while(o!==p){path.unshift(o.parent.children.indexOf(o));o=o.parent}return path.reduce((n,i)=>n.children[i],g)};
 g.userData={wheels:u.wheels.map(find),front:u.front.map(find),tail:u.tail.map(find),seat:u.seat};return g}
function carBody(type,c){const g=new T.Group(),u={wheels:[],front:[],seat:null},P=type==='police'?paintMat(0xeef0f2):paintMat(c),T2=VT[type],w=T2.w,l=T2.l,h=l/2;
 const suv=type==='suv',hatch=type==='hatch',r=suv?.43:.35,base=suv?.42:.3,belt=suv?1.18:.94,roof=suv?1.98:hatch?1.58:1.48,wz=l*.31;
 // body shell with raised underside over the wheels
 const sec=[];const N=40;for(let i=0;i<=N;i++){const z=-h+l*i/N,t=z/h;let y0=base;for(const s of[wz,-wz]){const d=Math.abs(z-s),R=r+.09;if(d<R)y0=Math.max(y0,r+Math.sqrt(R*R-d*d)*.98)}
  const end=Math.max(0,(Math.abs(t)-.82)/.18),top=belt-(t>.4?(t-.4)*(hatch||suv?.34:.28):0)-end*end*.2;sec.push([z,w*(1-.2*end*end-.04*t*t),Math.min(y0+end*end*.16,top-.12),top])}
 mesh(loft(sec,{pw:.3}),P,0,0,0,g);
 mesh(bx(w*.84,.2,l*.9),VM.black,0,base+.06,0,g);
 // cabin
 const rear=hatch||suv?-h*.9:-h*.62,front=hatch?h*.34:suv?h*.38:h*.3,rt=hatch||suv?rear+.18:rear+.62,ft=front-.75;
 mesh(loft([[rear,w*.86,belt-.12,belt+.05],[rt,w*.74,belt-.12,roof-.03],[(rt+ft)/2,w*.76,belt-.12,roof],[ft,w*.73,belt-.12,roof-.04],[front,w*.86,belt-.12,belt+.04]],{pw:.28,caps:false}),VM.glass,0,0,0,g).renderOrder=3;
 mesh(loft([[rt-.04,w*.69,roof-.1,roof],[(rt+ft)/2,w*.77,roof-.08,roof+.035],[ft+.06,w*.68,roof-.1,roof-.02]],{pw:.4}),type==='police'?paintMat(0x1b3a8c):P,0,0,0,g);
 for(const s of[-1,1]){for(const[a,b]of[[[s*w*.43,belt,front],[s*w*.36,roof-.05,ft]],[[s*w*.42,belt,rear],[s*w*.36,roof-.05,rt]],[[s*w*.42,belt,(front+rear)/2],[s*w*.38,roof-.04,(front+rear)/2]]])tube([a,b],.05,P,g);
  mesh(bx(.24,.15,.14),P,s*(w/2+.1),belt+.08,front-.12,g);tube([[s*w*.44,belt+.02,front-.15],[s*(w/2+.06),belt+.06,front-.12]],.025,VM.black,g);
  mesh(bx(.42,.15,.07),VM.head,s*w*.28,belt-.33,h-.025,g);const t=mesh(bx(.34,.2,.07),VM.tail,s*w*.31,belt-.22,-h+.02,g);(u.tail=u.tail||[]).push(t);
  mesh(bx(.02,.04,.2),VM.chrome,s*(w/2-.005),belt-.14,-.15,g);
  mesh(bx(.46,.55,.14),VM.seat,s*w*.2,belt+.02,-.35,g);mesh(bx(.46,.14,.46),VM.seat,s*w*.2,belt-.2,-.1,g);
  for(const z of[wz,-wz])addWheel(g,u,s*(w/2-.15),r,z,r,.27,z>0)}
 mesh(bx(w*.76,.18,.3),VM.black,0,belt-.04,front-.2,g);const sw=mesh(new T.TorusGeometry(.17,.025,8,20),VM.black,w*.2,belt+.1,front-.42,g);sw.rotation.x=-.35;
 mesh(bx(w*.4,.2,.05),VM.black,0,belt-.34,h-.015,g);for(let i=0;i<3;i++)mesh(bx(w*.38,.015,.02),VM.chrome,0,belt-.4+i*.06,h+.012,g);
 for(const s of[1,-1]){mesh(bx(w*.9,.2,.18,.06),VM.black,0,base+.14,s*(h-.07),g);const p=mesh(new T.PlaneGeometry(.52,.13),VM.plate,0,base+(s>0?.15:.34),s*(h+.035),g);if(s<0)p.rotation.y=Math.PI}
 if(suv){for(const s of[-1,1]){tube([[s*w*.3,roof+.09,rt],[s*w*.3,roof+.1,ft]],.03,VM.chrome,g);for(const z of[rt+.15,ft-.15])mesh(bx(.07,.09,.12,.02),VM.gloss,s*w*.3,roof+.05,z,g);
   tube([[s*(w/2+.02),base+.02,-wz+r+.16],[s*(w/2+.02),base+.02,wz-r-.16]],.055,VM.chrome,g);for(const z of[wz,-wz]){const arch=mesh(new T.TorusGeometry(r+.1,.055,8,24,3.1416),VM.gloss,s*(w/2-.055),r,z,g);arch.rotation.y=1.5708}
   tube([[s*w*.431,belt+.02,front-.05],[s*w*.431,belt+.02,rear+.1]],.016,VM.chrome,g);mesh(bx(.36,.035,.05,.012),VM.head,s*w*.29,belt-.2,h-.005,g)}
  mesh(bx(w*.5,.3,.05,.02),VM.gloss,0,belt-.36,h-.005,g);for(let i=0;i<6;i++)mesh(bx(.022,.27,.025,.006),VM.chrome,-w*.2+i*w*.08,belt-.36,h+.028,g);
  const spare=mesh(new T.TorusGeometry(.27,.12,12,28),VM.rubber,0,belt-.12,-h-.1,g);mesh(new T.CylinderGeometry(.2,.2,.14,24),P,0,belt-.12,-h-.1,g).rotation.x=1.5708;
  mesh(bx(w*.5,.07,.16,.03),P,0,roof+.0,rear+.08,g)}
 if(type==='police'){mesh(bx(w*1.005,.13,l*.42),paintMat(0x1b3a8c),0,belt-.26,0,g);u.red=mesh(bx(.42,.15,.28),VM.red,-.24,roof+.12,-.2,g);u.blue=mesh(bx(.42,.15,.28),VM.blue,.24,roof+.12,-.2,g)}
 u.seat=[w*.2,belt-.99+.1,-.22];g.userData=u;return g}
function autoRick(){const g=new T.Group(),u={wheels:[],front:[],seat:[0,.02,.3]};
 mesh(loft([[-1.35,1.45,.42,1.15],[-.9,1.55,.34,1.12],[-.35,1.5,.38,.62],[.75,1.35,.38,.6],[1.05,1,.45,1.12],[1.38,.55,.55,.98]],{pw:.35}),VM.green,0,0,0,g);
 mesh(loft([[-1.34,1.42,1.78,1.98],[-.9,1.56,1.82,2.14],[.3,1.52,1.84,2.15],[.98,1.24,1.8,2],[1.12,1.1,1.76,1.9]],{pw:.4}),VM.yellow,0,0,0,g);
 mesh(bx(1.46,.8,.1),VM.yellow,0,1.45,-1.28,g);mesh(new T.PlaneGeometry(1.04,.68),VM.glass,0,1.46,1.06,g);
 for(const s of[-1,1]){tube([[s*.52,1.05,1.06],[s*.58,1.82,1.02]],.035,VM.black,g);tube([[s*.72,1.1,-.55],[s*.74,1.85,-.55]],.035,VM.black,g);mesh(bx(.2,.2,.06),VM.tail,s*.55,.75,-1.37,g);addWheel(g,u,s*.68,.31,-.86,.31,.19,false)}
 addWheel(g,u,0,.31,1.15,.31,.17,true);mesh(new T.SphereGeometry(.11,12,8),VM.head,0,.9,1.39,g);mesh(bx(1.2,.2,.5),VM.seat,0,.84,-.8,g);tube([[-.3,1.08,.72],[0,1.12,.78],[.3,1.08,.72]],.025,VM.chrome,g);
 const p=mesh(new T.PlaneGeometry(.5,.13),VM.plate,0,.62,-1.4,g);p.rotation.y=Math.PI;g.userData=u;return g}
function bikeBody(c){const g=new T.Group(),u={wheels:[],front:[],seat:[0,.02,-.2]},P=paintMat(c);
 for(const z of[.74,-.74]){const p=new T.Group(),s=new T.Group();p.position.set(0,.34,z);p.add(s);g.add(p);const t=mesh(new T.TorusGeometry(.28,.065,10,28),VM.rubber,0,0,0,s);t.rotation.y=1.5708;const rim=mesh(new T.TorusGeometry(.215,.018,6,24),VM.chrome,0,0,0,s);rim.rotation.y=1.5708;for(let i=0;i<5;i++){const k=mesh(new T.CylinderGeometry(.012,.012,.43,5),VM.chrome,0,0,0,s);k.rotation.x=i*.628}u.wheels.push(s);if(z>0)u.front.push(p)}
 mesh(loft([[-.25,.2,.62,.84],[.05,.34,.66,1.02],[.35,.3,.7,.98],[.52,.16,.7,.88]],{pw:.6}),P,0,0,0,g);mesh(loft([[-.82,.12,.72,.82],[-.55,.26,.68,.86],[-.2,.22,.66,.82]],{pw:.5}),P,0,0,0,g);
 mesh(loft([[-.72,.18,.84,.9],[-.35,.26,.82,.91],[0,.18,.83,.92]],{pw:.6}),VM.black,0,0,0,g);mesh(bx(.28,.3,.46,.08),VM.chrome,0,.44,.02,g);
 for(const s of[-1,1]){tube([[s*.11,.34,.74],[s*.11,.85,.58],[s*.09,1.08,.5]],.028,VM.chrome,g);tube([[s*.1,.34,-.74],[s*.12,.52,-.1]],.03,VM.black,g)}
 tube([[-.36,1.1,.44],[0,1.08,.52],[.36,1.1,.44]],.022,VM.black,g);mesh(new T.SphereGeometry(.12,14,10),VM.head,0,.99,.63,g);tube([[.18,.38,.1],[.2,.34,-.5],[.2,.42,-.95]],.05,VM.chrome,g);mesh(bx(.14,.1,.06),VM.tail,0,.76,-.84,g);g.userData=u;return g}
function sportBike(c){const g=new T.Group(),u={wheels:[],front:[],tail:[],seat:[0,.0,-.26]},P=paintMat(c);
 for(const z of[.73,-.7]){const p=new T.Group(),s=new T.Group();p.position.set(0,.33,z);p.add(s);g.add(p);const rear=z<0;
  const t=mesh(new T.TorusGeometry(.255,rear?.085:.068,14,36),VM.rubber,0,0,0,s);t.rotation.y=1.5708;const rim=mesh(new T.TorusGeometry(.19,.022,8,36),VM.gloss,0,0,0,s);rim.rotation.y=1.5708;for(let i=0;i<10;i++){const k=mesh(new T.BoxGeometry(.03,.19,.026),VM.gloss,0,0,0,s);k.geometry=k.geometry.clone().translate(0,.095,0);k.rotation.x=i*.628}
  for(const e of[-.045,.045]){const d=mesh(new T.RingGeometry(.075,.145,28),VM.chrome,e,0,0,s);d.rotation.y=Math.sign(e)*1.5708}u.wheels.push(s);if(!rear)u.front.push(p)}
 // full fairing, tank and tail unit
 mesh(loft([[-.12,.2,.42,.7],[.12,.4,.36,.9],[.42,.44,.42,.98],[.66,.34,.56,.99],[.84,.12,.66,.86]],{seg:30,pw:.55}),P,0,0,0,g);
 mesh(loft([[-.3,.2,.64,.84],[-.06,.32,.68,1.0],[.2,.34,.74,1.04],[.42,.24,.8,.96]],{seg:30,pw:.7}),P,0,0,0,g);
 mesh(loft([[-.98,.05,.86,.93],[-.72,.2,.76,.95],[-.42,.22,.68,.84],[-.2,.2,.64,.8]],{seg:26,pw:.5}),P,0,0,0,g);
 mesh(loft([[-.22,.2,.2,.42],[.12,.3,.17,.44],[.42,.22,.24,.46]],{seg:22,pw:.5}),VM.gloss,0,0,0,g);
 mesh(loft([[-.62,.17,.9,.94],[-.36,.23,.82,.89],[-.14,.19,.82,.9]],{pw:.6}),VM.black,0,0,0,g);mesh(bx(.24,.28,.42,.08),VM.chrome,0,.47,.02,g);
 mesh(loft([[.52,.3,.96,1.0],[.66,.24,.98,1.15],[.74,.1,1.08,1.17]],{pw:.8,caps:false}),VM.glass,0,0,0,g).renderOrder=3;
 for(const s of[-1,1]){tube([[s*.1,.33,.73],[s*.1,.74,.6],[s*.09,.96,.53]],.03,VM.chrome,g);tube([[s*.09,.34,-.7],[s*.12,.5,-.12]],.035,VM.gloss,g);
  const eye=mesh(bx(.1,.05,.05,.02),VM.head,s*.085,.8,.845,g);eye.rotation.z=s*.25;tube([[s*.08,.97,.52],[s*.3,.99,.45]],.017,VM.black,g);mesh(bx(.12,.06,.04,.015),P,s*.3,1.08,.52,g);tube([[s*.2,1.0,.5],[s*.29,1.07,.52]],.008,VM.black,g)
  mesh(loft([[.28,.012,.52,.7],[.56,.012,.6,.76]],{pw:.5}),VM.gloss,s*.2,0,0,g)}
 tube([[.13,.34,.2],[.17,.3,-.3],[.17,.46,-.86]],.048,VM.chrome,g);tube([[.17,.43,-.68],[.17,.5,-.98]],.072,VM.gloss,g);
 const t=mesh(bx(.1,.045,.04,.012),VM.tail,0,.9,-.985,g);u.tail.push(t);const pl_=mesh(new T.PlaneGeometry(.24,.09),VM.plate,0,.74,-1.0,g);pl_.rotation.y=Math.PI;g.userData=u;return g}
function bigVehicle(type,c){const g=new T.Group(),u={wheels:[],front:[],seat:null},P=paintMat(c);
 if(type==='bus'){mesh(loft([[-5,2.6,.65,1.45],[-4.85,2.8,.55,1.5],[4.7,2.8,.55,1.5],[5,2.6,.65,1.4]],{pw:.2}),P,0,0,0,g);mesh(loft([[-4.95,2.66,1.45,2.65],[4.9,2.66,1.4,2.65]],{pw:.16,caps:true}),VM.glass,0,0,0,g);mesh(loft([[-5,2.7,2.62,2.95],[-4.7,2.8,2.62,3.12],[4.7,2.8,2.62,3.12],[5,2.6,2.62,2.9]],{pw:.25}),P,0,0,0,g);
  for(let z=-4.9;z<5;z+=1.38)for(const s of[-1,1])mesh(bx(.07,1.2,.12),P,s*1.33,2.05,z,g);for(let z=-3.6;z<4;z+=1.2)for(const s of[-.75,.75])mesh(bx(.8,.8,.15),VM.seat,s,1.7,z,g)}
 else{mesh(loft([[1.7,2.5,.85,2.9],[2,2.6,.8,3],[3.55,2.6,.75,2.95],[3.95,2.45,.8,2.2],[4,2.35,.85,1.9]],{pw:.22}),P,0,0,0,g);mesh(new T.PlaneGeometry(2.15,.8),VM.glass,0,2.48,3.9,g).rotation.x=-.45;for(const s of[-1,1])mesh(new T.PlaneGeometry(1.1,.75),VM.glass,s*1.31,2.4,2.8,g).rotation.y=s*1.5708;
  mesh(bx(2,.3,7),VM.black,0,.85,-.2,g);mesh(bx(2.6,.2,5.4),VM.wood,0,1.15,-1.25,g);for(const s of[-1,1])for(let i=0;i<3;i++)mesh(bx(.1,.3,5.4),VM.wood,s*1.27,1.46+i*.36,-1.25,g);mesh(loft([[-3.9,2.4,2.25,2.6],[-1.2,2.5,2.2,3.25],[1.4,2.4,2.25,2.7]],{pw:.5}),VM.tarp,0,0,0,g);mesh(bx(2.6,1.1,.1),VM.wood,0,1.7,-3.95,g)}
 const zf=type==='bus'?5:4;for(const s of[-1,1]){mesh(bx(.34,.2,.07),VM.head,s*.9,1,zf,g);mesh(bx(.25,.25,.07),VM.tail,s*1,.95,type==='bus'?-5:-3.98,g);for(const z of type==='bus'?[3.3,-3.2]:[2.8,-1.5,-2.8])addWheel(g,u,s*1.15,.52,z,.52,.38,z>2)}
 const p=mesh(new T.PlaneGeometry(.6,.15),VM.plate,0,.72,zf+.05,g);g.userData=u;return g}
const protos=new Map();
function vehicleModel(v,low){if((v.type==='super'||v.type==='sports')&&MODELS.concept&&MODELS.conceptlo)return conceptCar({type:v.type,c:v.color,low});
 const k=v.type+v.color;let p=protos.get(k);if(!p){p=v.type==='auto'?autoRick():v.type==='bike'?bikeBody(v.color):v.type==='sbike'?sportBike(v.color):v.type==='bus'||v.type==='truck'?bigVehicle(v.type,v.color):carBody(v.type,v.color);compact(p,protoRefs.get(p));protos.set(k,p)}
 const g=p.clone(true),u=p.userData,find=o=>{const path=[];while(o!==p){path.unshift(o.parent.children.indexOf(o));o=o.parent}return path.reduce((n,i)=>n.children[i],g)};
 // clone() copies userData as JSON, so object references are looked up again
 g.userData={wheels:protoRefs.get(p).wheels.map(find),front:protoRefs.get(p).front.map(find),tail:(protoRefs.get(p).tail||[]).map(find),red:protoRefs.get(p).red&&find(protoRefs.get(p).red),blue:protoRefs.get(p).blue&&find(protoRefs.get(p).blue),seat:protoRefs.get(p).seat};return g}
const protoRefs=new WeakMap();
function mergeInto(root,skip){root.updateMatrixWorld(true);const inv=root.matrixWorld.clone().invert(),by=new Map(),gone=[];
 const walk=o=>{if(skip.has(o))return;if(o.isMesh){let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();for(const k of Object.keys(g.attributes))if(k!=='position'&&k!=='normal'&&k!=='uv')g.deleteAttribute(k);if(!g.attributes.uv)g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2));g.applyMatrix4(inv.clone().multiply(o.matrixWorld));(by.get(o.material)||by.set(o.material,[]).get(o.material)).push(g);gone.push(o)}for(const c of o.children)walk(c)};
 for(const c of root.children)walk(c);for(const o of gone)o.removeFromParent();
 for(const[m,l]of by){const o=mesh(T.BGU.mergeGeometries(l),m,0,0,0,root);if(m===VM.glass)o.renderOrder=3}}
function compact(p,u){for(const w of u.wheels)mergeInto(w,new Set());const skip=new Set([...u.wheels.map(w=>w.parent),...(u.tail||[]),u.red,u.blue].filter(Boolean));mergeInto(p,skip);
 const prune=o=>{for(const c of[...o.children]){if(!skip.has(c))prune(c);if(c.isGroup&&!c.children.length&&!skip.has(c))c.removeFromParent()}};prune(p)}
for(const[n,f]of[['carBody',carBody],['autoRick',autoRick],['bikeBody',bikeBody],['sportBike',sportBike],['bigVehicle',bigVehicle]]){const w=(...a)=>{const g=f(...a);protoRefs.set(g,g.userData);g.userData={};const keep=g.userData;Object.defineProperty(g,'userData',{value:keep,writable:true,configurable:true});return g};if(n==='carBody')carBody=w;if(n==='autoRick')autoRick=w;if(n==='bikeBody')bikeBody=w;if(n==='sportBike')sportBike=w;if(n==='bigVehicle')bigVehicle=w}
// ----- people -----
const tinted=new Map();
function tintMat(m,c){const k=m.uuid+c;let t=tinted.get(k);if(!t){t=m.clone();t.color.set(c);tinted.set(k,t)}return t}
const n0=o=>o.name;
const hairGeo=new Map(),hairMats=new Map();
function dropPerson(o){o.traverse(m=>m.skeleton&&m.skeleton.dispose());scene3.remove(o)}
function personModel(look){const base=MODELS[look.f?'woman':'rohit']||MODELS.rohit,root=T.SkeletonUtils.clone(base.scene),g=new T.Group();g.add(root);
 {const seen=[];root.traverse(m=>{if(!m.isSkinnedMesh)return;const k=m.skeleton,same=seen.find(s=>s.bones.length===k.bones.length&&s.bones.every((b,i)=>b===k.bones[i]&&s.boneInverses[i].equals(k.boneInverses[i])));if(same)m.skeleton=same;else seen.push(k)})}
 root.traverse(o=>{if(!o.isMesh)return;o.castShadow=!!look.shadow&&!/Eye|Teeth|Beard/.test(n0(o));o.frustumCulled=false;const n=o.name;
  if(!look.f){if(/Headwear/.test(n))o.visible=!!look.hat;if(/Teeth/.test(n))o.visible=false;if(/Outfit_Top/.test(n))o.material=tintMat(o.material,look.top);if(/Outfit_Bottom/.test(n))o.material=tintMat(o.material,look.bottom);if(/Beard/.test(n))o.visible=!look.noBeard;if(/Head|Body/.test(n)&&look.skin!==0xffffff)o.material=tintMat(o.material,look.skin)}
  else o.material=tintMat(o.material,look.top)});
 if(!look.f&&!look.hat){const head=root.getObjectByName('Head');if(head){const hc=look.hair??0x0d0a08;if(!hairGeo.has(0))hairGeo.set(0,new T.SphereGeometry(.104,24,16,0,6.2832,0,1.75));if(!hairMats.has(hc))hairMats.set(hc,std({color:hc,roughness:.75}));const h=new T.Mesh(hairGeo.get(0),hairMats.get(hc));h.scale.set(1,1.02,1.14);h.position.set(0,.098,.004);h.rotation.x=-.52;head.add(h)}}
 const mixer=new T.AnimationMixer(root),act={};for(const c of base.animations){if(!['Walk','Run'].includes(c.name))continue;const a=mixer.clipAction(c);a.play();a.setEffectiveWeight(0);act[c.name]=a}
 const bones={};root.traverse(o=>{if(o.isBone)bones[o.name.replace(/^mixamorig:?/,'')]=o});mixer.setTime(Math.random()*3);
 const parts=[];root.traverse(o=>{if(o.isMesh&&lodGeo.has(o.geometry))parts.push({o,hi:o.geometry,low:lodGeo.get(o.geometry),vis:o.visible,small:/Eye|Teeth|Beard|Glasses/.test(o.name),shadow:o.castShadow})});
 g.userData={parts,low:false,acc:0,mixer,act,bones,w:{Walk:0,Run:0},root,f:!!look.f,undo:[],t:Math.random()*9};return g}
const _q=new T.Quaternion(),_p=new T.Quaternion(),_r=new T.Quaternion(),_ax=new T.Vector3();
// swing a bone about the character's side axis (negative = forward)
function swing(b,axis,ang,u){if(!b)return;u&&u.undo.push([b,b.quaternion.clone()]);b.parent.updateWorldMatrix(true,false);b.parent.getWorldQuaternion(_p);_r.setFromAxisAngle(axis,ang);_q.copy(_p).multiply(b.quaternion);_q.premultiply(_r);b.quaternion.copy(_p.invert().multiply(_q))}
const _fw=new T.Vector3();
function setDetail(g,low){const u=g.userData;if(u.low===low)return;u.low=low;for(const p of u.parts){p.o.geometry=low?p.low:p.hi;p.o.visible=p.vis&&!(low&&p.small);p.o.castShadow=p.shadow&&!low}}
function animate(g,dt,speed,pose){const u=g.userData,B=u.bones;const want={Walk:0,Run:0};
 if(pose!=='drive'&&speed>=.3){if(speed<5){const k=clamp((speed-3.6)/1.4,0,1);want.Walk=1-k;want.Run=k}else want.Run=1}
 // undo last frame's hand-made pose before the mixer writes again
 for(let i=u.undo.length-1;i>=0;i--)u.undo[i][0].quaternion.copy(u.undo[i][1]);u.undo.length=0;
 for(const n in u.act){u.w[n]+=(want[n]-u.w[n])*Math.min(1,dt*9);u.act[n].setEffectiveWeight(u.w[n])}
 if(u.act.Walk)u.act.Walk.setEffectiveTimeScale(clamp(speed/1.9,.8,2.1));if(u.act.Run)u.act.Run.setEffectiveTimeScale(clamp(speed/6.5,.8,1.45));
 u.mixer.update(pose==='air'?dt*.15:dt);u.t+=dt;
 const still=clamp(1-u.w.Walk-u.w.Run,0,1);g.updateWorldMatrix(true,true);_ax.set(1,0,0).applyQuaternion(g.quaternion);_fw.set(0,0,1).applyQuaternion(g.quaternion);
 if(still>.01){const drop=(u.f?1.28:.2)*still,br=Math.sin(u.t*1.8)*.018*still;swing(B.LeftArm,_fw,-drop-br,u);swing(B.RightArm,_fw,drop+br,u);swing(B.Spine1,_ax,br,u)}
 if(pose){g.updateWorldMatrix(false,true);
  if(pose==='drive'){for(const s of['Left','Right']){swing(B[s+'UpLeg'],_ax,-1.38,u);g.updateWorldMatrix(false,true);swing(B[s+'Leg'],_ax,1.15,u);swing(B[s+'Arm'],_ax,-.75,u);g.updateWorldMatrix(false,true);swing(B[s+'ForeArm'],_ax,-.65+(s==='Left'?1:-1)*(u.steer||0)*.45,u)}}
  if(pose==='aim1'){swing(B.RightArm,_ax,-1.42,u);g.updateWorldMatrix(false,true);swing(B.RightForeArm,_ax,-.12,u);swing(B.LeftArm,_ax,-.5,u);g.updateWorldMatrix(false,true);swing(B.LeftForeArm,_ax,-.9,u)}
  if(pose==='aim2'){swing(B.RightArm,_ax,-1.2,u);g.updateWorldMatrix(false,true);swing(B.RightForeArm,_ax,-.5,u);swing(B.LeftArm,_ax,-1.25,u);g.updateWorldMatrix(false,true);swing(B.LeftForeArm,_ax,-.35,u)}
  if(pose==='low1'){swing(B.RightArm,_ax,-.62,u);g.updateWorldMatrix(false,true);swing(B.RightForeArm,_ax,-.5,u)}
  if(pose==='low2'){swing(B.RightArm,_ax,-.55,u);g.updateWorldMatrix(false,true);swing(B.RightForeArm,_ax,-.7,u);swing(B.LeftArm,_ax,-.75,u);g.updateWorldMatrix(false,true);swing(B.LeftForeArm,_ax,-.7,u)}
  if(pose==='reload'){swing(B.RightArm,_ax,-.7,u);g.updateWorldMatrix(false,true);swing(B.RightForeArm,_ax,-1.2,u);swing(B.LeftArm,_ax,-.7,u);g.updateWorldMatrix(false,true);swing(B.LeftForeArm,_ax,-1.1,u)}
  if(pose==='hold'){swing(B.RightArm,_ax,-.5,u);g.updateWorldMatrix(false,true);swing(B.RightForeArm,_ax,-1.0,u)}
  if(pose==='throw'){const ph=u.ph||0,k=clamp(1-ph/.5,0,1),a=k<.4?1.2*(k/.4):1.2-3.4*((k-.4)/.6);swing(B.RightArm,_ax,a,u);g.updateWorldMatrix(false,true);swing(B.RightForeArm,_ax,-.4,u)}
  if(pose==='punch'){swing(B.RightArm,_ax,-1.45,u);g.updateWorldMatrix(false,true);swing(B.RightForeArm,_ax,-.2,u)}
  if(pose==='kick'){const p=clamp(u.kp||0,0,1);let up,kn;if(p<.45){const k=p/.45;up=.55*k;kn=1.5*k}else if(p<.62){const k=(p-.45)/.17;up=.55-1.85*k;kn=1.5-1.3*k}else{const k=(p-.62)/.38;up=-1.3+.95*k;kn=.2+.4*k}
   swing(B.RightUpLeg,_ax,up,u);g.updateWorldMatrix(false,true);swing(B.RightLeg,_ax,kn,u);swing(B.LeftArm,_ax,-.55*Math.sin(p*3.14),u);swing(B.RightArm,_ax,.5*Math.sin(p*3.14),u);swing(B.Spine1,_ax,-.12*Math.sin(p*3.14),u)}
  if(pose==='cheer'){const b=Math.sin(u.t*9)*.12;swing(B.LeftArm,_fw,2.55+b,u);swing(B.RightArm,_fw,-2.55-b,u)}
  if(pose==='air'){for(const s of['Left','Right']){swing(B[s+'UpLeg'],_ax,s==='Left'?-.9:-.2,u);g.updateWorldMatrix(false,true);swing(B[s+'Leg'],_ax,.9,u);swing(B[s+'Arm'],_ax,-.5,u)}}}}
// ----- vehicle damage: dent the panels around each recorded impact -----
function applyDamage(v,o){const u=o.userData;if(u.dentVer===v.dentVer)return;u.dentVer=v.dentVer;
 if(u.bent){for(const[m,g]of u.bent){m.geometry.dispose();m.geometry=g}u.bent=null}if(!v.dents.length)return;
 o.updateMatrixWorld(true);const inv=o.matrixWorld.clone().invert(),skip=new Set();for(const w of u.wheels)w.traverse(c=>skip.add(c));u.bent=[];const p=new T.Vector3(),m4=new T.Matrix4(),back=new T.Matrix4();
 o.traverse(m=>{if(!m.isMesh||skip.has(m)||m.material===VM.ao||m.material===VM.plate)return;m4.multiplyMatrices(inv,m.matrixWorld);back.copy(m4).invert();let geo=null;const src=m.geometry.attributes.position;
  for(let i=0;i<src.count;i++){p.fromBufferAttribute(src,i).applyMatrix4(m4);let hit=false;for(const d of v.dents){const dx=p.x-d.x,dz=p.z-d.z,r=Math.hypot(dx,dz*.8);if(r>1.05||p.y<.2)continue;const k=(1-r/1.05)**1.5*d.d,l=Math.hypot(d.x,d.z)||1,crumple=.75+.5*Math.abs(Math.sin(p.x*17+p.y*23+p.z*13));p.x-=d.x/l*k*crumple;p.z-=d.z/l*k*crumple;p.y-=k*.14*Math.sin(p.x*9+p.z*7);hit=true}
   if(hit){if(!geo)geo=m.geometry.clone();p.applyMatrix4(back);geo.attributes.position.setXYZ(i,p.x,p.y,p.z)}}
  if(geo){const n0=m.geometry.attributes.normal;if(n0){geo.computeVertexNormals();const n1=geo.attributes.normal,q=new T.Vector3(),r=new T.Vector3();for(let i=0;i<n1.count;i++){q.fromBufferAttribute(n0,i);r.fromBufferAttribute(n1,i);if(r.dot(q)<0)r.negate();q.lerp(r,.3).normalize();n1.setXYZ(i,q.x,q.y,q.z)}}geo.computeBoundingSphere();u.bent.push([m,m.geometry]);m.geometry=geo}})}
function dropVehicle(o){if(o.userData.bent)for(const[m]of o.userData.bent)m.geometry.dispose();scene3.remove(o)}
// ----- keep the 3D scene in step with the game -----
const vObj=new Map(),pObj=new Map();let hero,heroKey='',airObj=null,frameNo=0,trainObj=null,rainObj=null;
function heroLook(){const o=OUTFITS[S.outfit];return{top:o[2],bottom:o[3],skin:0xf0d2bc,hat:false,shadow:true}}
function npcLook(n){if(n.cop)return{top:0xb8955a,bottom:0x8f7446,skin:0xd9b48f,hat:true};const r=n.seed;if(r<.34)return{f:true,top:[0xffffff,0xffc9d8,0xc8e6ff,0xe8ffd0,0xd0b8ff][r*1000%5|0]};
 return{top:[0x3b5b8c,0x8c3b3b,0xe8e8e8,0x3f6b4a,0x2c2c33,0xd89a46,0x6b4a8c][r*977%7|0],bottom:[0x394050,0x6a5a48,0xb8b0a0,0x222222][r*613%4|0],skin:[0xffffff,0xd2a887,0xb88c6c,0xe8c4a8][r*431%4|0],hat:r>.93,noBeard:r*100%2<1}}
function syncScene(dt){
 const dMax=[55,80,110,140][opts.q],eyeX=camera.position.x,eyeZ=camera.position.z,run=state==='play'||state==='cine'||state==='menu';frameNo++;
 const live=new Set(vehicles);for(const[v,o]of vObj)if(!live.has(v)){dropVehicle(o);vObj.delete(v)}
 for(const v of vehicles){const away=Math.hypot(v.x-eyeX,v.z-eyeZ);let o=vObj.get(v);
  if(away>dMax*2.2){if(o){if(away>dMax*3.5){dropVehicle(o);vObj.delete(v)}else o.visible=false}continue}
  const low=!(v.mine||v.driver||away<[0,13,22,34][opts.q]),sc=v.type==='super'||v.type==='sports',key=v.color+':'+(sc&&low)+(sc&&MODELS.concept&&MODELS.conceptlo?'C':'');
  if(o&&o.userData.key!==key){dropVehicle(o);vObj.delete(v);o=null}if(!o){o=vehicleModel(v,low);o.userData.key=key;o.rotation.order='YXZ';scene3.add(o);vObj.set(v,o)}
  o.visible=true;o.position.set(v.x,v.y,v.z);o.rotation.set(v.pitch||0,v.a,v.roll||0);const u=o.userData;
  for(const w of u.wheels)w.rotation.x=v.spin;for(const w of u.front)w.rotation.y=(v.steer||0)*.45;
  if(u.tail){const br=v.driver?(held.brake||keys.KeyS):v.braking;if(u.br!==br){u.br=br;for(const t of u.tail)t.material=br?VM.brake:VM.tail}}
  if(u.red){const on=v.cop?Math.floor(time*6)%2:v.patrol?Math.floor(time*2)%2:-1;u.red.material.emissiveIntensity=v.cop&&on===0?4:v.patrol&&on===0?1.6:0;u.blue.material.emissiveIntensity=v.cop&&on===1?4:v.patrol&&on===1?1.6:0}
  applyDamage(v,o);
  const shade=away<[0,28,40,60][opts.q];if(u.shade!==shade){u.shade=shade;o.traverse(m=>{if(m.isMesh&&m.material!==VM.ao){if(m.userData.cast===undefined)m.userData.cast=m.castShadow;m.castShadow=shade&&m.userData.cast}})}
  if(v.hp<v.T.hp*.15&&!v.dead&&state==='play'&&Math.random()<dt*14)burst(v.x+Math.sin(v.a)*v.T.l*.36,v.y+1,v.z+Math.cos(v.a)*v.T.l*.36,Math.random()<.5?0xff7a18:0xffc040,1)}
 // Rohit
 const key=S.outfit+'';if(!hero||heroKey!==key){if(hero)dropPerson(hero);hero=personModel(heroLook());heroKey=key;scene3.add(hero)}
 const v=pl.veh;
 if(v){const o=vObj.get(v),seat=o&&o.userData.seat;hero.visible=!!seat;if(seat){o.updateMatrixWorld(true);const p=new T.Vector3(...seat).applyMatrix4(o.matrixWorld);hero.position.copy(p);hero.quaternion.copy(o.quaternion);hero.userData.steer=v.steer;animate(hero,run?dt:0,0,'drive')}}
 else{hero.visible=true;hero.position.set(pl.x,pl.y,pl.z);hero.rotation.set(0,pl.a,0);const air=pl.y>groundH(pl.x,pl.z,pl.y)+.2;animate(hero,state==='play'?dt:dt*.5,state==='play'?pl.spd:0,heroPose(air))}heroGear();
 const alive=new Set(peds);for(const[n,o]of pObj)if(!alive.has(n)){dropPerson(o);pObj.delete(n)}
 const near2=peds.map(n=>[Math.hypot(n.x-eyeX,n.z-eyeZ),n]).sort((a,b)=>a[0]-b[0]);let shown=0,made=0;const cap=[7,14,30,56][opts.q],fine=[8,13,18,26][opts.q];
 for(const[d,n]of near2){let o=pObj.get(n);if(d>dMax||shown>=cap){if(o){if(d>dMax*1.8){dropPerson(o);pObj.delete(n)}else o.visible=false}continue}shown++;if(!o){if(made++>1)continue;if(n.seed===undefined)n.seed=Math.random();o=personModel(npcLook(n));o.userData.W=!!MODELS.woman;scene3.add(o);pObj.set(n,o)}else if(!o.userData.W&&MODELS.woman&&npcLook(n).f&&(o.userData.W=true)){dropPerson(o);pObj.delete(n);o=null;continue}o.visible=true;setDetail(o,d>fine);
  o.position.set(n.x,n.y+(n.down>0?.22:0),n.z);o.rotation.set(n.down>0?-1.5708:0,n.a,0,'YXZ');if(n.down>0)continue;
  // people further away are animated less often
  const u=o.userData,every=d<22?1:d<45?2:4;u.acc+=state==='play'?dt:0;if((frameNo+(u.t*10|0))%every&&u.done)continue;u.done=true;animate(o,u.acc,state==='play'?(n.flee>0?5.5:n.talk>0?0:n.spd):0,n.punch>0?'punch':null);u.acc=0}
 if(airCop){if(!airObj){airObj=new T.Group();mesh(loft([[-1.4,1.2,.9,2],[0,2.2,.6,2.7],[1.6,1.8,.8,2.4],[2.4,.6,1.2,1.8]],{pw:.7}),paintMat(0x16233f),0,0,0,airObj);tube([[0,1.7,-1],[0,2,-5]],.2,paintMat(0x16233f),airObj);airObj.userData.rotor=mesh(bx(9,.06,.34),VM.black,0,3.05,.4,airObj);scene3.add(airObj)}airObj.visible=true;airObj.position.set(airCop.x,airCop.y,airCop.z);airObj.rotation.y=airCop.a;airObj.userData.rotor.rotation.y=airCop.rot}else if(airObj)airObj.visible=false}
function buildTrain(){const g=new T.Group(),blue=paintMat(0x1d4f96),cream=paintMat(0xe8dcc0),red=paintMat(0xa82a22),roof=std({color:0x8c9298,metalness:.6,roughness:.45});
 for(let i=0;i<7;i++){const c=new T.Group(),x=(i-3)*16.4,loco=i===0||i===6,body=loco?red:blue;c.position.x=x;g.add(c);
  const hull=(sec,m,o)=>{const k=mesh(loft(sec,o),m,0,0,0,c);k.rotation.y=1.5708;return k};
  hull([[-7.9,2.7,1.25,2.35],[-7.6,3,1.15,2.4],[7.6,3,1.15,2.4],[7.9,2.7,1.25,2.35]],body,{pw:.18});
  hull([[-7.75,2.92,2.4,3.35],[7.75,2.92,2.4,3.35]],loco?cream:VM.glass,{pw:.12});
  hull([[-7.9,2.7,3.35,3.75],[-7.6,3,3.35,3.95],[7.6,3,3.35,3.95],[7.9,2.7,3.35,3.75]],body,{pw:.2});
  hull([[-7.5,2.4,3.9,4.15],[7.5,2.4,3.9,4.15]],roof,{pw:.8});
  if(!loco)for(let k=-7.2;k<=7.3;k+=1.6)for(const s of[-1.47,1.47])mesh(bx(.28,.98,.08,.02),cream,k,2.87,s,c);
  for(const s of[-1.5,1.5]){mesh(bx(14.8,.12,.04,.01),cream,0,1.95,s,c);for(const k of[-6.6,6.6])mesh(bx(.9,1.95,.05,.02),VM.gloss,k,2.25,s,c)}
  for(const e of[-5.4,5.4]){mesh(bx(3.2,.35,2.2,.08),VM.black,e,.9,0,c);for(const k of[-.95,.95])for(const s of[-.84,.84])mesh(new T.CylinderGeometry(.46,.46,.18,22),VM.gloss,e+k,.8,s,c).rotation.x=1.5708}
  if(loco){const f=i===0?-1:1;mesh(bx(.1,.75,2.3,.03),VM.glass,f*7.93,2.85,0,c);for(const s of[-.85,.85])mesh(new T.SphereGeometry(.17,14,10),VM.head,f*7.9,1.75,s,c)}}
 g.traverse(o=>{if(o.isMesh)o.castShadow=true});mergeInto(g,new Set());return g}
function buildRain(){const N=3200,p=new Float32Array(N*6),e=new Float32Array(N*2);for(let i=0;i<N;i++){const x=Math.random()*56,y=Math.random()*26,z=Math.random()*56;p.set([x,y,z,x,y,z],i*6);e.set([0,1],i*2)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('end',new T.BufferAttribute(e,1));
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0},c:{value:new T.Vector3()},a:{value:0}},
  vertexShader:'attribute float end;uniform float t;uniform vec3 c;varying float k;void main(){vec3 q;q.x=mod(position.x+t*2.-c.x,56.)-28.+c.x;q.z=mod(position.z-c.z,56.)-28.+c.z;q.y=mod(position.y-t*24.,26.)+c.y-11.;q.y+=end*.75;q.x+=end*.06;k=end;gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}',
  fragmentShader:'uniform float a;varying float k;void main(){gl_FragColor=vec4(.74,.8,.88,a*(1.-k*.75));}'});
 const l=new T.LineSegments(g,m);l.frustumCulled=false;l.renderOrder=5;scene3.add(l);return l}
function weatherFX(){if(!rainObj)rainObj=buildRain();const u=rainObj.material.uniforms;rainObj.visible=rain>.04;u.t.value=time;u.c.value.copy(camera.position);u.a.value=rain*.55;rainObj.geometry.setDrawRange(0,[700,1400,2200,3200][opts.q]*2);
 // wet streets: darker, smoother and far more reflective
 const set=(n,r0,r1,e0,e1,dark)=>{const m=MAT[n];m.roughness=r0+(r1-r0)*wet;m.envMapIntensity=e0+(e1-e0)*wet;m.color.setScalar(1-dark*wet)};
 set('asphalt',.82,.2,.5,1.5,.38);set('paver',.9,.42,.4,1,.28);set('concrete',.9,.5,.5,.9,.18);set('paint',.6,.28,1,1.2,.08);set('dirt',.9,.6,.3,.6,.35);
 if(!trainObj){trainObj=buildTrain();scene3.add(trainObj)}trainObj.position.set(train.x,0,RAIL_Z);trainObj.visible=Math.abs(camera.position.z-RAIL_Z)<camera.far}
// ----- sky, light, effects -----
const headL=new T.SpotLight(0xfff2d8,0,55,.55,.6,1.4);
let beam2,envOff=false,sky,pmrem,envSky,envScene,envRT,envKey=-9,lamps=[],partMesh,beam,tracerLines,lights=[],signals;
function initSky(){sky=new T.Sky();sky.scale.setScalar(1200);scene3.add(sky);envScene=new T.Scene();envSky=new T.Sky();envSky.scale.setScalar(500);envScene.add(envSky);
 const gp=new T.Mesh(new T.CircleGeometry(400,24),new T.MeshBasicMaterial({color:0x4a443c}));gp.rotation.x=-Math.PI/2;gp.position.y=-6;envScene.add(gp);
 // a few distant blocks give reflections something to show
 const bm=new T.MeshBasicMaterial({color:0x6d6a66});for(let i=0;i<26;i++){const a=i/26*6.28,h=10+tr()*45,m=new T.Mesh(new T.BoxGeometry(14,h,14),bm);m.position.set(Math.cos(a)*90,h/2-6,Math.sin(a)*90);envScene.add(m)}envSky.userData.gp=gp;envSky.userData.bm=bm;
 pmrem=new T.PMREMGenerator(renderer);
 scene3.add(headL,headL.target);
 for(let i=0;i<5;i++){const p=new T.PointLight(0xffcf8a,0,26,1.6);scene3.add(p);lights.push(p)}
 partMesh=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshBasicMaterial({transparent:true,opacity:.7,depthWrite:false}),160);partMesh.frustumCulled=false;for(let i=0;i<160;i++)partMesh.setColorAt(i,new T.Color(1,1,1));scene3.add(partMesh);
 beam=new T.Mesh(new T.CylinderGeometry(1,1,26,28,1,true),new T.MeshBasicMaterial({color:0xffc020,transparent:true,opacity:.3,side:T.DoubleSide,depthWrite:false,map:tex(canvas(4,128,g=>{const gr=g.createLinearGradient(0,0,0,128);gr.addColorStop(0,'rgba(255,255,255,0)');gr.addColorStop(1,'#fff');g.fillStyle=gr;g.fillRect(0,0,4,128)}))}));scene3.add(beam);beam2=beam.clone();beam2.material=beam.material.clone();beam2.material.color.set(0xff2d95);scene3.add(beam2);
 tracerLines=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({color:0xffe080}));tracerLines.frustumCulled=false;scene3.add(tracerLines);
 const lamp=()=>new T.MeshBasicMaterial({color:0x222222});signals={ns:[lamp(),lamp(),lamp()],ew:[lamp(),lamp(),lamp()]};const sg=new T.SphereGeometry(.13,10,8);
 const posts=NODES.filter(n=>n.signal);for(const[k,ew]of[['ns',0],['ew',1]])for(let i=0;i<3;i++){const m=new T.InstancedMesh(sg,signals[k][i],posts.length);posts.forEach((n,j)=>{const old=Math.abs(n.x)<=400&&Math.abs(n.z)<=400,a=old?8.9:9.6,b=old?8.55:9.25;m.setMatrixAt(j,new T.Matrix4().makeTranslation(n.x+(ew?b:a),5.65-i*.34,n.z+(ew?a:b)))});m.computeBoundingSphere();scene3.add(m)}}
function updateSky(){const a=(tod-6)/12*Math.PI,el=Math.sin(a),day=clamp(el*2.5+.2,0,1),dusk=clamp(1-Math.abs(el)*3,0,1),night=1-day;
 const dir=new T.Vector3(Math.cos(a)*.9,Math.max(el,-.2),.42).normalize();
 for(const s of[sky,envSky]){const u=s.material.uniforms;u.sunPosition.value.copy(dir);u.turbidity.value=5+dusk*5;u.rayleigh.value=1.2+dusk*1.6;u.mieCoefficient.value=.004;u.mieDirectionalG.value=.82;if(u.cloudCoverage){u.cloudCoverage.value=.35;u.cloudDensity.value=.35;u.time.value=time}}
 const gloom=clamp(Math.max(rain,fogK*.9),0,1);sky.visible=night<.92&&gloom<.45;sky.position.copy(camera.position);
 const lightDir=el>-.05?new T.Vector3(Math.cos(a)*.9,Math.max(el,.13),.42).normalize():new T.Vector3(.35,.8,.45).normalize();
 const fx=Math.round(pl.x/2)*2,fz=Math.round(pl.z/2)*2;sunL.position.set(fx+lightDir.x*190,lightDir.y*190,fz+lightDir.z*190);sunL.target.position.set(fx,0,fz);
 sunL.color.set(0xfff1dc).lerp(new T.Color(0xff9448),dusk).lerp(new T.Color(0x6f86c8),clamp(night*1.4-.3,0,1));sunL.intensity=(.75+2.1*day)*(1-.72*gloom);
 hemi.intensity=.7-.2*day+flashSky*3.5+gloom*(.25+.5*night);hemi.color.set(0x6478b8).lerp(new T.Color(0xbfd6ff),day);
 const fog=new T.Color(0x0b1122).lerp(new T.Color(0xaebfd0),day).lerp(new T.Color(0xd89870),dusk*.6);fog.lerp(new T.Color(0x0a0e18).lerp(new T.Color(0x8d959e),day),gloom).lerp(new T.Color(0xdfe6ff),flashSky*.7);scene3.fog.color.copy(fog);scene3.fog.density=[.0052,.0036,.0027,.0022][opts.q]*(1+fogK*2.8+rain*.8);scene3.background=fog;
 renderer.toneMappingExposure=.46+night*.52+gloom*night*.22;
 const lit=clamp(Math.max(night*1.5-.2,gloom*.4),0,1);for(const[m,k]of nightMats)m.emissiveIntensity=(m.userData.base||0)+k*lit;
 VM.head.emissiveIntensity=.25+Math.max(night*2.4,gloom*1.8);VM.tail.emissiveIntensity=.35+night;
 const key=Math.round(tod*2)/2+':'+(gloom>.45);if(key!==envKey){envKey=key;envSky.visible=true;envSky.userData.gp.material.color.set(0x07080c).lerp(new T.Color(0x57504a),day);envSky.userData.bm.color.set(0x151a28).lerp(new T.Color(0x77736c),day);envScene.background=fog.clone();envSky.visible=night<.92&&gloom<.45;let rt=null;try{rt=pmrem.fromScene(envScene,0,1,900)}catch(e){envOff=true}if(rt){if(envRT)envRT.dispose();envRT=rt;scene3.environment=rt.texture}}
 scene3.environmentIntensity=(.8-.2*day)*(1-.2*gloom);
 const on=night>.4;const near3=on?lamps.map(p=>[(p[0]-pl.x)**2+(p[2]-pl.z)**2,p]).sort((x,y)=>x[0]-y[0]):[];lights.forEach((l,i)=>{const e=near3[i];l.intensity=e?70*night:0;if(e)l.position.set(...e[1])})}
function effects(){const d=new T.Object3D(),c=new T.Color();let i=0;for(const p of parts){if(i>=160)break;d.position.set(p.x,p.y,p.z);d.scale.setScalar(p.s*.75);d.updateMatrix();partMesh.setMatrixAt(i,d.matrix);partMesh.setColorAt(i,c.setRGB(...p.c,T.SRGBColorSpace));i++}partMesh.count=i;partMesh.instanceMatrix.needsUpdate=true;partMesh.instanceColor.needsUpdate=true;
 const pts=[];for(const t of tracers)pts.push(...t.a,...t.b);tracerLines.geometry.setAttribute('position',new T.Float32BufferAttribute(pts,3));
 const tg=state==='menu'?null:target();beam.visible=!!tg;if(tg){const race=ms&&MISSIONS[ms.i].steps[ms.step].t==='race';beam.position.set(tg.x,(tg.x===-500?flyH(tg.z):0)+13,tg.z);beam.scale.set(race?5:1.8,1,race?5:1.8);beam.material.color.set(ms?0x30d8ff:0xffc020)}
 beam2.visible=!!NAV.dest&&state!=='menu';if(beam2.visible){beam2.position.set(NAV.dest.x,13,NAV.dest.z);beam2.scale.set(1.4,1.6,1.4)}
 const hv=pl.veh;headL.intensity=hv&&!(hv.hp<hv.T.hp*.35)?260*clamp(Math.max(-Math.sin((tod-6)/12*Math.PI)*3+.4,rain*.6,fogK*.6),0,1):0;if(hv){const fx=Math.sin(hv.a),fz=Math.cos(hv.a);headL.position.set(hv.x+fx*1.6,hv.y+1,hv.z+fz*1.6);headL.target.position.set(hv.x+fx*16,hv.y,hv.z+fz*16)}
 const set=(arr,green)=>{const am=amber&&(green===true);arr[0].color.set(!green?0xff2a20:0x2a0806);arr[1].color.set(am?0xffb000:0x2a2006);arr[2].color.set(green&&!am?0x30ff70:0x06260f)};set(signals.ns,nsGreen);set(signals.ew,!nsGreen)}
let eye=[0,10,0],look=[0,0,0],lastR=0;const size=new T.Vector2();
function render(){const now=performance.now(),dt=Math.min(.05,(now-lastR)/1000);lastR=now;
 const dpr=Math.min(devicePixelRatio||1,[.7,1,1.35,2][opts.q]),w=cv.clientWidth,h=cv.clientHeight;if(renderer.getPixelRatio()!==dpr)renderer.setPixelRatio(dpr);const s=renderer.getSize(size);if(s.x!==w||s.y!==h){renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w<h?72:58}
 camera.position.set(...eye);camera.lookAt(...look);camera.far=[380,520,750,1000][opts.q];camera.updateProjectionMatrix();
 const shadows=opts.q>0;if(sunL.castShadow!==shadows)sunL.castShadow=shadows;const map=opts.q>2?3072:2048;if(sunL.shadow.mapSize.x!==map){sunL.shadow.mapSize.set(map,map);sunL.shadow.map?.dispose();sunL.shadow.map=null}
 streamWorld(eye[0],eye[2]);weatherFX();
 updateSky();syncScene(dt);effects();renderer.render(scene3,camera)}

// ---------- world: same street plan and collisions, rebuilt with textured geometry ----------
let rs=7;const rnd=()=>(rs=(rs*16807)%2147483647)/2147483647,rseed=n=>{rs=n*7919%2147483646+1;rnd();rnd()};
let NOCOL=false,signParent=null;
const R=(a,b)=>a+rnd()*(b-a),pick=a=>a[Math.floor(rnd()*a.length)],clamp=(v,a,b)=>v<a?a:v>b?b:v,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const angDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
const colliders=[],grid=new Map(),mapRects=[];
function solid(x,z,w,d,h,y0=0){if(NOCOL)return;const b={x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,h,y0};colliders.push(b);for(let i=Math.floor(b.x0/20);i<=Math.floor(b.x1/20);i++)for(let j=Math.floor(b.z0/20);j<=Math.floor(b.z1/20);j++){const k=i+','+j;(grid.get(k)||grid.set(k,[]).get(k)).push(b)}return b}
function near(x,z){return grid.get(Math.floor(x/20)+','+Math.floor(z/20))||[]}
// push a circle out of boxes; returns true on hit
function collide(p,r,y){let hit=false;const seen=[];for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const c of near(p.x+a*r,p.z+b*r)){if(seen.includes(c))continue;seen.push(c);if(y>=c.h-.35||y+1.5<c.y0)continue;
 const nx=clamp(p.x,c.x0,c.x1),nz=clamp(p.z,c.z0,c.z1),dx=p.x-nx,dz=p.z-nz,d=Math.hypot(dx,dz);if(d>=r)continue;hit=true;
 if(d>1e-4){p.x=nx+dx/d*r;p.z=nz+dz/d*r}else{const o=[p.x-c.x0+r,c.x1-p.x+r,p.z-c.z0+r,c.z1-p.z+r],m=Math.min(...o);if(m===o[0])p.x=c.x0-r;else if(m===o[1])p.x=c.x1+r;else if(m===o[2])p.z=c.z0-r;else p.z=c.z1+r}}return hit}
// flyovers: v = runs north-south at coordinate c, centred on mid along its length
const FLYS=[{v:true,c:-500,mid:0,flat:150},{v:false,c:-860,mid:-200,flat:420},{v:true,c:1120,mid:-720,flat:420}];
const FLY={x:-500,w:18,h:9};
function deckH(f,s){const a=Math.abs(s-f.mid);return a<f.flat?9:a<f.flat+100?9*(f.flat+100-a)/100:0}
function flyH(z){return deckH(FLYS[0],z)}
function flyAt(x,z){for(const f of FLYS)if(Math.abs((f.v?x:z)-f.c)<11&&Math.abs((f.v?z:x)-f.mid)<f.flat+100)return f;return null}
function groundH(x,z,y){let g=0;const f=flyAt(x,z);if(f&&Math.abs((f.v?x:z)-f.c)<9){const h=deckH(f,f.v?z:x);if(y>=h-1.6)g=h}
 for(const c of near(x,z))if(x>c.x0&&x<c.x1&&z>c.z0&&z<c.z1&&y>=c.h-.4&&c.h>g)g=c.h;return g}
function blocked(a,b){if(smokeBlocks(a,b))return true;const n=Math.ceil(dist(a,b)/3);for(let i=1;i<n;i++){const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n;for(const c of near(x,z))if(c.h>3&&x>c.x0&&x<c.x1&&z>c.z0&&z<c.z1)return true}return false}
const ROADS=[];for(let v=-400;v<=400;v+=80)ROADS.push(v);
const PLACES={
 home:{x:-296,z:-16,n:'Chawl room (home)'},police:{x:-40,z:152,n:'Police Station'},garage:{x:-200,z:152,n:'Sharma Garage'},
 mall:{x:200,z:40,n:'Metro Mall'},pump:{x:40,z:-200,n:'Petrol Pump'},clothes:{x:-200,z:-40,n:'Style Bazaar'},
 gun:{x:-280,z:120,n:'Pappu Armoury'},flat:{x:-120,z:-124,n:'City Flat'},pent:{x:40,z:-24,n:'Sky Penthouse'},villa:{x:280,z:-264,n:'Sea Villa'},
 airport:{x:480,z:60,n:'Airport helipad'},beach:{x:0,z:442,n:'Beach'},farm:{x:-120,z:-500,n:'Countryside farm'},chacha:{x:-232,z:56,n:'Chacha tea stall'}
};

const MAPC=(x,z,w,d,c)=>{if(!NOCOL)mapRects.push([x,z,w,d,c])};
const signCache=new Map();
let CYLG,TANKG;
function sign(x,y,z,w,h,text,bg,fg='#fff',ry=0){if(NOGEO)return;const key=[text,bg,fg,w,h].join('|');let m=signCache.get(key);if(!m){const c=canvas(512,Math.max(48,Math.round(512*h/w)),(g,W,H)=>{g.fillStyle=bg;g.fillRect(0,0,W,H);speckle(g,W,H,300,.1);g.strokeStyle=fg;g.lineWidth=4;g.strokeRect(6,6,W-12,H-12);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';let s=H*.56;g.font=`900 ${s}px sans-serif`;while(g.measureText(text).width>W-36&&s>8)g.font=`900 ${s-=2}px sans-serif`;g.fillText(text,W/2,H/2+3)});const t=tex(c);m=std({map:t,emissive:0xffffff,emissiveMap:t,roughness:.55});nightMats.push([m,.9]);signCache.set(key,m)}
 const o=new T.Mesh(new T.PlaneGeometry(w,h),m);o.position.set(x,y,z);o.rotation.y=ry;(signParent||scene3).add(o);mbox('plain',x-Math.sin(ry)*.09,y,z-Math.cos(ry)*.09,w+.15,h+.15,.14,0x2a2a2c,{ry})}
const SHOPS=[['शर्मा जनरल स्टोर','#b3261e'],['GUPTA SWEETS','#c97a10'],['मोबाइल रिपेयर','#1457a8'],['VERMA CLOTH HOUSE','#6b1f6e'],['चाय पॉइंट','#2f6b32'],['SINGH ELECTRICALS','#0f6d74'],['APNA BAZAAR','#a8174d'],['दिल्ली डेंटल','#27408b']];
let signMats=null;
function shopSign(x,y,z,w,ry){if(!signMats){signMats=SHOPS.map(([t,bg],i)=>{const c=canvas(512,96,(g,W,H)=>{g.fillStyle=bg;g.fillRect(0,0,W,H);speckle(g,W,H,300,.12);g.fillStyle='#ffe9a8';g.fillRect(0,H-12,W,12);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.font='900 46px sans-serif';let s=46;while(g.measureText(t).width>W-24)g.font=`900 ${--s}px sans-serif`;g.fillText(t,W/2,44)});const tx=tex(c);MAT['sign'+i]=std({map:tx,emissive:0xffffff,emissiveMap:tx,vertexColors:true,roughness:.5});nightMats.push([MAT['sign'+i],.7]);return'sign'+i})}
 const p=new T.PlaneGeometry(w,w*.19);mgeo(signMats[Math.floor(rnd()*SHOPS.length)],p,x,y,z,0xffffff,ry);p.dispose()}
// one building: textured walls, floor ledges, parapet, balconies, shopfronts and roof clutter
function building(x,z,w,d,h,o={}){const style=o.style||'flat',color=o.color??0xffffff,fh=3.2,floors=Math.max(1,Math.round(h/fh));h=floors*fh;const shops=!!o.shops,base=shops?3.6:0,body=h-base;
 solid(x,z,w,d,h+base*0);MAPC(x,z,w,d,o.map||'#59606b');
 const mat=style==='brick'?'brick':style,tile=style==='glass'?[8,12.8]:style==='brick'?[3,3]:[11,12.8];
 if(body>0)mbox(mat,x,base+body/2,z,w,body,d,color,{tile,top:['concrete',0x8f8a82]});
 if(shops){mbox('concrete',x,1.8,z,w-.7,3.6,d-.7,0x9a9288,{tile:[3,3]});mbox('concrete',x,3.5,z,w+.2,.3,d+.2,0xd8d2c6);
  for(const[ax,az,len,ry]of[[0,d/2,w,0],[0,-d/2,w,Math.PI],[w/2,0,d,Math.PI/2],[-w/2,0,d,-Math.PI/2]]){const n=Math.max(1,Math.floor(len/5.5)),sw=len/n,nx=Math.sin(ry),nz=Math.cos(ry),tx=Math.cos(ry),tz=-Math.sin(ry);
   for(let i=0;i<n;i++){const t=-len/2+sw*(i+.5),px=x+ax+tx*t,pz=z+az+tz*t,open=rnd()<.78;const g=new T.PlaneGeometry(sw-.5,2.5);mgeo(open?'shop'+Math.floor(rnd()*4):'shutter',g,px-nx*.32,1.4,pz-nz*.32,0xffffff,ry);g.dispose();
    mbox('concrete',px+tx*(sw/2-.12),1.7,pz+tz*(sw/2-.12),.28,3.4,.28,0xcfc6b6);shopSign(px+nx*.14,3.07,pz+nz*.14,sw-.4,ry);
    if(rnd()<.55){const a=new T.BoxGeometry(sw-.5,.06,1.15);a.rotateX(.28);mgeo('plain',a,px+nx*.5,2.55,pz+nz*.5,[0xc0392b,0x2874a6,0xd68910,0x1e8449,0x7d3c98][rnd()*5|0],ry);a.dispose()}}}}
 if(style!=='glass'){for(let f=1;f<floors;f++)mbox('concrete',x,base+f*fh,z,w+.28,.18,d+.28,0xded8cc);
  if(o.balcony!==false&&h<30)for(let f=1;f<floors;f++)for(const s of[-1,1]){if(rnd()<.35)continue;const bw=w*(.3+rnd()*.3),bxx=x+(rnd()-.5)*(w-bw-.6),y=base+f*fh,bz=z+s*(d/2+.55);mbox('concrete',bxx,y+.06,bz,bw,.16,1.1,0xcfc8ba,{bottom:true});
    mbox('steel',bxx,y+1.05,bz+s*.52,bw,.07,.07,0x2f3134);for(let k=-bw/2;k<=bw/2;k+=.42)mbox('steel',bxx+k,y+.58,bz+s*.52,.035,.95,.035,0x2f3134);for(const e of[-1,1])mbox('steel',bxx+e*bw/2,y+1.05,bz,.07,.07,1.1,0x2f3134);
    if(rnd()<.4)for(let k=0;k<3;k++)mbox('plain',bxx-bw/3+k*bw/3,y+.82,bz+s*.58,.55,.6,.03,[0xd35400,0x2980b9,0xecf0f1,0xc0392b,0x27ae60][rnd()*5|0])}
  for(let k=0;k<Math.min(10,floors*2);k++){const s=rnd()<.5?-1:1,y=base+1.2+Math.floor(rnd()*Math.max(1,floors-1))*fh,px=x+s*(w/2+.22),pz=z+(rnd()-.5)*(d-2);mbox('plain',px,y,pz,.42,.6,.95,0xe4e6e4,{bottom:true});mbox('plain',px+s*.22,y,pz,.02,.44,.5,0x3a3e42)}}
 else{for(let k=-w/2;k<=w/2+.1;k+=w/4)for(const s of[-1,1])mbox('steel',x+k,base+body/2,z+s*(d/2+.12),.22,body,.24,0xb9c2ca);for(let f=4;f<floors;f+=4)mbox('steel',x,base+f*fh,z,w+.4,.35,d+.4,0x9aa6ae)}
 const top=base+body;
 for(const[ox,oz,pw,pd]of[[0,d/2,w+.3,.28],[0,-d/2,w+.3,.28],[w/2,0,.28,d],[-w/2,0,.28,d]])mbox('concrete',x+ox,top+.45,z+oz,pw,.9,pd,0xd4cec2);
 mbox('concrete',x-w*.2,top+1.2,z+d*.18,Math.min(4,w*.3),2.4,Math.min(3.5,d*.3),0xc6bfb2);
 for(let k=0;k<(o.tanks??2);k++){const px=x+(rnd()-.2)*w*.6,pz=z+(rnd()-.7)*d*.5;mgeo('plain',TANKG,px,top+1.55,pz,0x17181a);mbox('steel',px,top+.35,pz,1.5,.7,1.5,0x555a5e)}
 if(rnd()<.6){mbox('steel',x+w*.3,top+2.2,z-d*.3,.08,4.4,.08,0x777b80);mbox('steel',x+w*.3,top+4.1,z-d*.3,1.2,.05,.05,0x777b80)}}
function tree(x,z,s=1){const v=Math.floor(rnd()*3),a=rnd()*6.28;place('tt'+v,TREES.t[v].trunk,MAT.bark,x,0,z,a,s);place('tl'+v,TREES.t[v].leaves,MAT.leaf,x,0,z,a,s);solid(x,z,.6,.6,3)}
function palm(x,z){const a=rnd()*6.28,s=.8+rnd()*.35;place('pt',TREES.palm.trunk,MAT.bark,x,0,z,a,s);place('pl',TREES.palm.leaves,MAT.frond,x,0,z,a,s);solid(x,z,.5,.5,6)}
let LAMPG;
function streetlight(x,z,dir){place('lp',LAMPG.pole,MAT.steel,x,0,z,dir>0?0:Math.PI,1);place('lh',LAMPG.head,MAT.glow,x,0,z,dir>0?0:Math.PI,1);if(!NOCOL)lamps.push([x+dir*2.2,6.1,z]);solid(x,z,.3,.3,6)}
function stall(x,z){const c=pick([0xd6453d,0xf0a030,0x2d8fd0,0x3aa564,0xd04a8f]);mbox('brick',x,.55,z,3,1.1,2,0xc9a070,{tile:[2,2]});mbox('concrete',x,1.13,z,3.15,.1,2.15,0x9a7a52);
 const s=new T.SphereGeometry(.13,8,6);for(let i=0;i<5;i++){const cc=pick([0xe8c13a,0xd94a1f,0x6aa832,0x7a2f6e]);for(let k=0;k<14;k++)mgeo('plain',s,x-1.2+i*.6+(rnd()-.5)*.3,1.28+rnd()*.16,z+(rnd()-.5)*1.4,cc)}s.dispose();
 for(const a of[-1.45,1.45])for(const b of[-.9,.9])mbox('steel',x+a,1.6,z+b,.07,3.2,.07,0x666a6e);const r=new T.ConeGeometry(2.5,.8,4,1,true);r.rotateY(.785);mgeo('plain',r,x,3.5,z,c,0,[1,1,.75]);r.dispose();mbox('plain',x,3.1,z,3.6,.06,2.7,c,{bottom:true});solid(x,z,3,2,1.2)}
function buildFlyover(f){const lo=f.mid-f.flat-100,hi=f.mid+f.flat+100,P=(o,s)=>f.v?[f.c+o,s]:[s,f.c+o];
 for(let z=lo;z<hi;z+=5){const a=deckH(f,z),b=deckH(f,z+5),h=(a+b)/2,ang=Math.atan2(a-b,5),L=Math.hypot(5,b-a)+.06;
  const piece=(wid,th,o,y,mat,c)=>{const g=new T.BoxGeometry(wid,th,L);g.rotateX(ang);const[x,zz]=P(o,z+2.5);if(!f.v){g.rotateY(1.5708)}mgeo(mat,g,x,y,zz,c);g.dispose()};
  piece(18,.5,0,h-.23,'asphalt',0xd0d0d0);for(const s of[-1,1])piece(.45,.85,s*9.2,h+.4,'concrete',(Math.round(z/5)&1)?0xe8e4da:0xd8c030);
  if(((z%40)+40)%40===0&&h>3){const[x,zz]=P(0,z);mbox('concrete',x,h/2-.5,zz,2.6,h-.6,2.6,0xbcb6aa);mbox('concrete',x,h-.9,zz,f.v?17:2.4,.8,f.v?2.4:17,0xbcb6aa,{bottom:true});solid(x,zz,3,3,h-1)}}
 if(f===FLYS[0])return;
 const app=(a,b)=>{if(b-a<2)return;const[x,z]=P(0,(a+b)/2);ground('asphalt',x,z,f.v?18:b-a,f.v?b-a:18,.07,0xd8d8d8,9);MAPC(x,z,f.v?18:b-a,f.v?b-a:18,'#9aa0a8')};
 if(f.v){app(-1432,lo);app(hi,72)}else{app(-872,lo);app(hi,392)}
 const[x,z]=P(0,f.mid);MAPC(x,z,f.v?18:hi-lo,f.v?hi-lo:18,'#d8dce4')}
function buildArmoury(){const x=PLACES.gun.x,z=PLACES.gun.z;mbox('concrete',x,.1,z,6.6,.2,4.4,0xbdb7a8);mbox('plain',x,1.2,z-1.4,5.6,2.4,.25,0x2f3a32);mbox('plain',x,.55,z+.3,4.8,1.1,.9,0x4a3a28);mbox('steel',x,1.12,z+.3,5,.08,1.05,0xb9c2ca);
 for(const sx of[-2.7,2.7])for(const sz of[-1.6,1.6])mbox('steel',x+sx,1.7,z+sz,.14,3.2,.14,0x2a2c30);mbox('plain',x,3.35,z,6.4,.22,4.2,0x2f6b3a);
 sign(x,3.9,z+2.15,5.6,.95,'PAPPU ARMOURY · GAME PROPS','#23352a','#ffd24a');sign(x,3.9,z-2.15,5.6,.95,'PAPPU ARMOURY · GAME PROPS','#23352a','#ffd24a',Math.PI);
 for(let k=-2;k<=2;k++)mbox('plain',x+k*.9,1.5,z-1.25,.5,.35,.12,[0x3d4a40,0x7a2f2a,0x2a3a5a][(k+2)%3]);solid(x,z-.35,5,2.8,3.3)}
function buildWorld(){buildArmoury();
 TANKG=new T.CylinderGeometry(.75,.8,1.7,18);
 {const c=new T.CatmullRomCurve3([new T.Vector3(0,0,0),new T.Vector3(0,4.5,0),new T.Vector3(.25,5.9,0),new T.Vector3(1.1,6.35,0),new T.Vector3(2,6.35,0)]);const pole=new T.TubeGeometry(c,24,.09,10),basec=new T.CylinderGeometry(.16,.22,.9,10);basec.translate(0,.45,0);const col0=g=>{g.setAttribute('color',new T.Float32BufferAttribute(new Array(g.attributes.position.count*3).fill(.16),3));return g};
  const head=new T.SphereGeometry(.34,14,8);head.scale(1.5,.45,.85);head.translate(2.2,6.32,0);head.setAttribute('color',new T.Float32BufferAttribute(new Array(head.attributes.position.count*3).fill(.85),3));LAMPG={pole:col0(T.BGU.mergeGeometries([pole,basec])),head}}
 makeTrees();
 ground('grass',0,-710,3800,2260,-.06,0xcfd8c0,5);
 // streets
 ground('asphalt',0,0,832,832,0,0x9c9ca0,9);MAPC(0,0,832,832,'#3a3f46');
 for(const v of ROADS){MAPC(v,0,16,816,'#9aa0a8');MAPC(0,v,816,16,'#9aa0a8')}
 for(const v of ROADS)for(let s=-398;s<400;s+=8){if(ROADS.some(r=>Math.abs(r-s-2)<13))continue;ground('paint',v,s+2,.17,3.2,.02,0xf2eedd);ground('paint',s+2,v,3.2,.17,.021,0xf2eedd)}
 for(const v of ROADS)for(let i=0;i<10;i++){const c=-360+i*80;for(const e of[-7.5,7.5]){ground('paint',v+e,c,.14,62,.018,0xe0b030);ground('paint',c,v+e,62,.14,.019,0xe0b030)}}
 for(const x of ROADS)for(const z of ROADS){for(let k=-6;k<=6;k+=1.5)for(const s of[-1,1]){ground('paint',x+k,z+s*10.2,.65,2.6,.022);ground('paint',x+s*10.2,z+k,2.6,.65,.023)}
  mbox('steel',x+9,2.5,z+9,.18,5,.18,0x2b2d31);mbox('plain',x+9,5.31,z+8.75,.36,1.15,.3,0x15171a,{bottom:true});mbox('plain',x+8.75,5.31,z+9,.3,1.15,.36,0x15171a,{bottom:true});solid(x+9,z+9,.3,.3,5)}
 // blocks
 for(let i=0;i<10;i++)for(let j=0;j<10;j++){const cx=-360+i*80,cz=-360+j*80,key=i+','+j;
  // raised footpath with striped kerb
  const pm=j<2&&i<6?'dirt':'paver';ground(pm,cx,cz,63.4,63.4,.07,0xc9c4bc,4);
  for(let k=-30;k<=30;k+=3)for(const s of[-1,1]){const c=((k/3)&1)?0x222222:0xe8c21c;mbox('plain',cx+k,.07,cz+s*31.85,3,.16,.3,c);mbox('plain',cx+s*31.85,.07,cz+k,.3,.16,3,c)}
  streetlight(cx-30,cz,-1);streetlight(cx+30,cz,1);
  if(!(j<2&&i<6))for(const k of[-18,18]){if(rnd()<.55&&Math.hypot(cx+k+296,cz+30+10)>40)tree(cx+k,cz+30,.72+rnd()*.2);if(rnd()<.4)tree(cx+k,cz-30,.72+rnd()*.2)}
  // overhead cables
  if((i<3&&j>=2&&j<=6)||j<2){for(const s of[-1,1]){mbox('concrete',cx-26,4,cz+s*31,.22,8,.22,0x8a8680);for(let w=0;w<3;w++){const c=new T.QuadraticBezierCurve3(new T.Vector3(-26,7.8-w*.25,31*s),new T.Vector3(14,6.6-w*.4,31*s),new T.Vector3(54,7.8-w*.25,31*s)),g=new T.TubeGeometry(c,12,.018,3);mgeo('plain',g,cx,0,cz,0x111111);g.dispose()}}}
  if(buildCentralFac(key,cx,cz))continue;
  if(key==='4,6'){building(cx,cz-8,34,22,9.6,{color:0xe6d3a8,style:'flat',balcony:false,map:'#3b6fe0'});sign(cx,8,cz+3.2,17,2,'दिल्ली पुलिस  ·  POLICE STATION','#14337a');for(const k of[-1,0,1])mbox('brick',cx+k*13,1.5,cz+3.05,.7,3,.2,0xa83a2a);for(let k=0;k<3;k++){mbox('concrete',cx-14+k*14,.5,cz+22,.5,1,.5,0xe8c21c);solid(cx-14+k*14,cz+22,.5,.5,1)}continue}
  if(key==='2,6'){building(cx,cz-12,34,18,6.4,{color:0xb8c0c8,balcony:false,map:'#f08a24'});sign(cx,5.4,cz-2.7,18,1.7,'SHARMA GARAGE · शर्मा गैरेज','#d86a10');for(let k=-1;k<2;k++){const g=new T.PlaneGeometry(6,3.8);mgeo('shutter',g,cx+k*9,2,cz-2.86,0xffffff);g.dispose()}
    const ty=new T.TorusGeometry(.36,.14,8,18);ty.rotateX(1.5708);for(let k=0;k<7;k++)mgeo('plain',ty,cx+15+(k%2)*.9,.25+Math.floor(k/2)*.28,cz+2,0x111111);ty.dispose();continue}
  if(key==='7,5'){building(cx,cz-6,56,34,16,{style:'glass',color:0xe8dcff,balcony:false,shops:true,map:'#d052c8',tanks:0});sign(cx,13,cz+11.5,26,3,'METRO MALL','#5b1668');mbox('steel',cx,3.7,cz+13.5,18,.3,5,0xdde2e6,{bottom:true});continue}
  if(key==='5,2'){ground('concrete',cx,cz,50,50,.09,0xa8a8a8,5);MAPC(cx,cz,50,50,'#e0c030');mbox('plain',cx,5.2,cz+4,30,.8,18,0xeef0f0,{bottom:true});mbox('plain',cx,5.2,cz+4,30.2,.4,18.2,0x1f9d55);sign(cx,5.25,cz+13.25,24,.85,'BHARAT FUELS · पेट्रोल पंप','#0f7a40','#ffe24a');
    for(const k of[-12,12]){mbox('steel',cx+k,2.5,cz+4,.55,5,.55,0xd8dce0);solid(cx+k,cz+4,.6,.6,5);mbox('plain',cx+k/2,1,cz+4,.9,1.9,.65,0xd8342a);mbox('shop2',cx+k/2,1.4,cz+4,.92,.55,.67);mbox('concrete',cx+k/2,.2,cz+4,1.5,.25,2.4,0xe8c21c);solid(cx+k/2,cz+4,1,.8,2)}building(cx,cz-18,26,10,3.2,{shops:true,tanks:1});continue}
  if(key==='6,7'){ground('grass',cx,cz,60,60,.1,0xffffff,4);MAPC(cx,cz,60,60,'#3f8f4a');for(let k=0;k<20;k++){const a=rnd()*6.28,r=9+rnd()*19;tree(cx+Math.cos(a)*r,cz+Math.sin(a)*r,.8+rnd()*.5)}mbox('concrete',cx,.45,cz,10,.8,10,0xd8d0c0);ground('water',cx,cz,8.6,8.6,.87,0xffffff,5);solid(cx,cz,10,10,.85);continue}
  if(j<2&&i<6){for(let a=0;a<4;a++)for(let b=0;b<4;b++){if(rnd()<.18)continue;const x=cx-22.5+a*15+R(-1,1),z=cz-22.5+b*15+R(-1,1),w=R(7,10),d=R(7,10),tall=rnd()<.4;
     building(x,z,w,d,tall?6.4:3.2,{style:rnd()<.5?'brick':'grill',color:pick([0xe0b8a0,0xa8d0d0,0xffffff,0xd8d0b0,0xd8a8a8,0xa8c0e0]),balcony:false,tanks:rnd()<.5?1:0,map:'#6a5648'});
     const sheet=new T.BoxGeometry(w*.7,.07,2.2);sheet.rotateX(.22);mgeo('metal',sheet,x,2.75,z+d/2+.85,pick([0x6a8cc0,0xc8ccd0,0xc08a68]));sheet.dispose()}continue}
  if(i>=3&&i<=6&&j>=3&&j<=5){const two=rnd()<.6;for(const k of two?[-15,15]:[0]){const w=two?22:36,h=R(30,90),d=two?R(24,40):34,glass=rnd()<.62,zz=cz+(two?R(-4,4):0);
     building(cx+k,zz,w,d,h,{style:glass?'glass':'flat',color:glass?pick([0xffffff,0xcfe4ff,0xd8fff0,0xffe8cc]):pick([0xe8dcc8,0xd8e0e4,0xe0c4b0]),shops:true,balcony:false,tanks:1});if(rnd()<.5)sign(cx+k,5.6,zz+d/2+.35,w*.6,1.5,pick(['INFOTECH TOWER','HOTEL RAJMAHAL','RTA BANK','NAMASTE TELECOM']),pick(['#0d3b66','#7a1030','#12513a']))}continue}
  if(i<3&&j>=3&&j<=5){for(const k of[-19.5,-6.5,6.5,19.5]){for(const s of[-1,1])building(cx+k,cz+s*19,12,14,pick([6.4,9.6,12.8]),{style:pick(['grill','grill','brick','flat']),color:pick([0xffd9a8,0xf0a898,0xb8e0d0,0xffe8a8,0xcfc0f0,0xf8c0d0,0xffffff]),shops:true,map:'#a8703f'});if(rnd()<.8)stall(cx+k,cz+R(-3,3))}continue}
  if(i>=7&&j<=3){for(const k of[-16,16])for(const m of[-16,16]){building(cx+k-3,cz+m,15,16,pick([6.4,9.6]),{color:pick([0xffffff,0xfff0d8,0xe8f0ff]),tanks:1,map:'#c9bd9a'});mbox('concrete',cx+k+8.8,.2,cz+m,6.6,.3,10.6,0xe8e4da);ground('water',cx+k+8.8,cz+m,5.8,9.8,.37,0x88e8ff,4);palm(cx+k+9,cz+m+8.5);
      mbox('brick',cx+k,.65,cz+m-13.5,26,1.3,.35,0xffffff,{tile:[2.5,2.5]});for(let q=-12;q<=12;q+=1.5){const s=new T.IcosahedronGeometry(.55,1);mgeo('grass',s,cx+k+q,.45,cz+m-12.6,0xa8c890);s.dispose()}}continue}
  for(const k of[-16,16])for(const m of[-16,16]){if(rnd()<.1){tree(cx+k,cz+m,1.3);continue}const h=R(9,22),w=R(18,23);building(cx+k,cz+m,w,R(16,22),h,{style:pick(['flat','grill','grill','brick']),color:pick([0xf0dcc0,0xe8b8a0,0xcfe0c4,0xf4e8d4,0xc4d4ec,0xf0cc90,0xffffff]),shops:rnd()<.3})}
  if(rnd()<.4)tree(cx,cz,1.1)}
 buildFlyover(FLYS[0]);
 ground('asphalt',FLY.x,-340,18,190,.03,0xd8d8d8,9);ground('asphalt',FLY.x,340,18,190,.03,0xd8d8d8,9);ground('asphalt',-454,400,92,16,.035,0xffffff,9);ground('asphalt',-454,-400,92,16,.035,0xffffff,9);MAPC(-454,400,92,16,'#9aa0a8');MAPC(-454,-400,92,16,'#9aa0a8');MAPC(FLY.x,0,18,860,'#c8ccd4');
 // airport
 ground('concrete',520,0,200,470,.03,0x9a9a9c,8);MAPC(520,0,200,470,'#50545c');ground('asphalt',412,0,16,200,.04,0xffffff,9);ground('asphalt',560,0,34,430,.05,0xb0b0b0,12);MAPC(560,0,34,430,'#25272b');for(let z=-200;z<200;z+=22)ground('paint',560,z,.8,11,.07);
 building(470,-90,44,100,12.8,{style:'glass',color:0xe8f4ff,balcony:false,tanks:0,map:'#8fb8d8'});sign(492.4,9,-90,30,3,'INDIRA NAGAR AIRPORT','#123a6b','#fff',Math.PI/2);
 mbox('concrete',450,17,-175,6,34,6,0xd8d4cc);mbox('glass',450,36,-175,13,4,13,0xffffff,{top:['concrete',0xcccccc],bottom:true,tile:[6,8]});solid(450,-175,9,9,34);ground('paint',480,60,14,1.5,.08,0xf0c020);for(const k of[-5,5])ground('paint',480+k,60,1.5,14,.082,0xf0c020);MAPC(480,60,22,22,'#e8c030');
 {const f=loft([[-17,1,4.2,5.2],[-12,3.6,2.6,6.2],[10,4.2,2.4,6.4],[16,3,2.9,5.9],[19,.6,3.8,4.6]],{pw:.9,seg:28});mgeo('steel',f,560,0,150,0xf0f2f4);f.dispose();const wg=loft([[-2,36,3.5,3.9],[2.5,30,3.5,3.85],[5,8,3.5,3.8]],{pw:.3});mgeo('steel',wg,560,0,148,0xd8dde2);wg.dispose();mbox('plain',560,8,134,.4,5,4,0xc82828,{bottom:true});mbox('steel',560,5.2,134.5,13,.25,3,0xd8dde2,{bottom:true});for(const k of[-8,8]){mbox('steel',560+k,2.6,151,1.5,1.5,3.2,0x888d92,{bottom:true})}for(const k of[-2,2])mbox('plain',560+k,1.3,148,.35,2.6,.35,0x222222);solid(560,150,6,36,7)}
 // beach and sea
 ground('sand',0,452,3800,72,.02,0xffffff,6);MAPC(0,452,3600,72,'#d9c07a');ground('water',0,730,4200,484,.05,0xffffff,14);MAPC(0,560,3600,140,'#2a79a8');for(let k=0;k<3;k++)ground('paint',0,488.6+k*1.9,3800,.28-k*.07,.1,0xe8f4f4);solid(0,490,3600,3,1.2);
 for(let x=-1620;x<1620;x+=34){palm(x+R(-8,8),R(425,470));if(rnd()<.45){const c=pick([0xe84a5f,0xffb400,0x2a9df4]),ux=x+14,uz=R(445,478);mbox('steel',ux,1.2,uz,.1,2.4,.1,0xeeeeee);const u=new T.ConeGeometry(2,.8,12,1,true);mgeo('plain',u,ux,2.65,uz,c);mgeo('plain',u,ux,2.62,uz,c,0,[.98,.9,.98]);u.dispose();mbox('plain',ux+1,.35,uz+1,.8,.12,1.9,0xf4f4f0)}}
 // countryside
 for(let i=0;i<22;i++){const x=-420+(i%11)*80,z=i<11?-480:-560;if(Math.abs(x+120)<40&&z===-480)continue;const w=R(42,62),d=R(42,60),c=pick([0xd8e890,0xf0d878,0xa8d078,0xc89868]);ground(c===0xc89868?'dirt':'grass',x,z,w,d,-.02,c,4);MAPC(x,z,w,d,'#7d9a45')}
 for(let i=0;i<130;i++){const x=R(-610,610),z=R(-550,-418);if(Math.abs(x+120)<20||Math.abs(x-FLY.x)<16||onRoad(x,z))continue;tree(x,z,R(.9,1.5))}
 ground('dirt',-120,-470,10,128,.04,0xffffff,5);MAPC(-120,-470,10,128,'#a08055');building(-142,-505,14,11,3.2,{style:'brick',balcony:false,tanks:1,map:'#b5653f'});
 for(let i=0;i<30;i++){const x=rnd()<.5?R(-600,-530):R(-475,-428),z=R(-390,390);if(!onRoad(x,z))tree(x,z,R(.9,1.4))}
 // climbable crates
 for(const[x,z]of[[-285,-8],[-282,-8],[-283.5,-10.9],[-40,136],[250,-200]]){mbox('brick',x,.65,z,2.3,1.3,2.3,0xc8a070,{tile:[1.6,1.6],top:['dirt',0xc8a070]});for(const a of[-1.15,1.15])for(const b of[-1.15,1.15])mbox('plain',x+a,.65,z+b,.14,1.36,.14,0x6a4a28);solid(x,z,2.4,2.4,1.3)}
 stall(-232,60);sign(-232,4.4,61.2,3.6,.8,'चाचा टी स्टॉल','#2f6b32');
 {const p=PLACES.home;mbox('plain',p.x,1.5,p.z-1.42,1.6,3,.2,0x4a2a18);sign(p.x,3.55,p.z-1.28,3,.65,'ROHIT · ROOM 12','#146b45')}
 bakeWorld();bakeInstances();
 buildOuter();bakeWorld();bakeInstances();
 for(const k in PLACES){const p=PLACES[k];for(let i=0;i<4;i++)collide(p,1.4,0)}
}

// ---------- road network, outer districts, railway and progressive loading ----------
const BOUNDS={x0:-1650,x1:1650,z0:-1536,z1:488};
const LINES=[]; // {v:true -> runs north-south at x=c, false -> runs east-west at z=c, a, b, hw: highway}
const line=(v,c,a,b,hw=false)=>LINES.push({v,c,a,b,hw});
for(const c of ROADS){if(c!==-400&&c!==400)line(true,c,-400,400);if(c!==-400&&c!==400)line(false,c,-400,400)}
line(true,-400,-1440,400);line(true,400,-1440,400);line(false,-400,-1520,1520);line(false,400,-1520,1520);
for(const c of[-1520,-1360,-1200,-1040,-880,-640,640,880,1040,1200,1360,1520])line(true,c,-1440,400,Math.abs(c)===1520);
for(const c of[-240,-80,80,240])line(true,c,-1440,-680);
line(false,-1440,-1520,1520,true);line(false,-1240,-1520,1520);line(false,-1040,-1520,1520);line(false,-680,-1520,1520,true);
for(const c of[-160,80]){line(false,c,-1520,-400);line(false,c,640,1520)}
line(false,240,-1520,-640);line(false,240,640,1520);
const NODES=[],nodeMap=new Map();
function nodeAt(x,z){return nodeMap.get(x+','+z)}
(()=>{for(const l of LINES){const pts=[];for(const m of LINES){if(m.v===l.v)continue;if(m.c>=l.a&&m.c<=l.b&&l.c>=m.a&&l.c<=m.b)pts.push(m.c)}pts.sort((a,b)=>a-b);let prev=null;
 for(const p of pts){const x=l.v?l.c:p,z=l.v?p:l.c;let n=nodeAt(x,z);if(!n){n={x,z,to:[]};nodeMap.set(x+','+z,n);NODES.push(n)}if(prev&&!prev.to.includes(n)){prev.to.push(n);n.to.push(prev)}prev=n}}})();
for(const n of NODES)n.signal=n.to.length>2||(Math.abs(n.x)<=400&&Math.abs(n.z)<=400);
function nearestNode(x,z){let b=null,bd=1e12;for(const n of NODES){const d=(n.x-x)**2+(n.z-z)**2;if(d<bd){bd=d;b=n}}return b}
const EDGES=[];for(const n of NODES)for(const m of n.to)if(m.x>n.x||m.z>n.z)EDGES.push([n,m]);
function onRoad(x,z,m=11){for(const l of LINES){const across=l.v?x-l.c:z-l.c,along=l.v?z:x;if(Math.abs(across)<m&&along>l.a-m&&along<l.b+m)return true}return false}
// footpath loops that people walk
const BLOCKS=[];for(let i=0;i<10;i++)for(let j=0;j<10;j++)BLOCKS.push({x:-360+i*80,z:-360+j*80,hx:30.5,hz:30.5});
// ----- outer cells -----
const XS=[-1520,-1360,-1200,-1040,-880,-640,-400,-240,-80,80,240,400,640,880,1040,1120,1200,1360,1520];
const ZS=[-1440,-1240,-1040,-860,-680,-400,-160,80,240,400];
const CELLS=[];
function cellKind(x,z){const at=(a,b)=>Math.abs(x-a)<1&&Math.abs(z-b)<1;
 if(at(-760,-280))return'stadium';if(at(-760,-540))return'hospital';if(at(160,-770))return'restaurant';if(at(1280,-40))return'dealer';if(at(760,-40))return'mall';if(at(960,-40))return'parking';
 if(at(-160,-1140)||at(1440,-540)||at(-1280,-1340)||at(960,320))return'park';
 if(at(-960,160)||at(160,-1340)||at(1280,160)||at(-1440,-540))return'pump';
 if(at(-760,320)||at(320,-1140)||at(1280,-280))return'garage';
 if(at(-320,-1340))return'police';
 if(z<-680&&x>-640&&x<640)return(Math.abs(x)<240&&z>-1240)?'cbd':z<-1240?'market':'apart';
 if(x<-880&&z>-1040)return'industrial';
 if(x<-640)return z<-1040?'houses':'apart';
 if(z<-680)return'luxury';
 if(x<1040)return z>=80?'market':z<-400?'houses':'cbd';
 return z>-400?'apart':'houses'}
function makeCells(){for(let i=0;i<XS.length-1;i++)for(let j=0;j<ZS.length-1;j++){let x0=XS[i],x1=XS[i+1],z0=ZS[j],z1=ZS[j+1];const mx=(x0+x1)/2,mz=(z0+z1)/2;
 // the central city, airport and countryside are built elsewhere
 if(mx>-640&&mx<640&&mz>-680)continue;
 const ins=(e,v)=>(v?e===1120:e===-860)?14:11;x0+=ins(x0,true);x1-=ins(x1,true);z0+=ins(z0,false);z1-=ins(z1,false);
 const c={x:(x0+x1)/2,z:(z0+z1)/2,w:x1-x0,d:z1-z0,x0,x1,z0,z1,seed:1000+i*97+j*13,boxes:[],near:null,far:null};c.kind=cellKind(Math.round((XS[i]+XS[i+1])/2),Math.round((ZS[j]+ZS[j+1])/2));CELLS.push(c);
 if(c.w>30&&c.d>30)BLOCKS.push({x:c.x,z:c.z,hx:c.w/2-1,hz:c.d/2-1})}}
const PUMPS=[{x:40,z:-196}],GARAGES=[PLACES.garage],STALLS=[PLACES.chacha];
const NAMES=['RAJDHANI HEIGHTS','SKYLINE PARK','OMAXE RESIDENCY','CYBER HUB','TECH PARK ONE','GANGA APARTMENTS','LOTUS TOWERS','METRO PLAZA'];
function lots(c,size,fn){const nx=Math.max(1,Math.floor(c.w/size)),nz=Math.max(1,Math.floor(c.d/size)),sx=c.w/nx,sz=c.d/nz;for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const edge=i===0||j===0||i===nx-1||j===nz-1;fn(c.x0+sx*(i+.5),c.z0+sz*(j+.5),sx,sz,edge,i,j)}}
function chimney(x,z,h){const g=new T.CylinderGeometry(.9,1.4,h,16);mgeo('brick',g,x,h/2,z,0xc87858);g.dispose();const r=new T.CylinderGeometry(1.05,1.05,1.2,16);for(const k of[.78,.96])mgeo('plain',r,x,h*k,z,0xd8302a);r.dispose();solid(x,z,2.6,2.6,h)}
function silo(x,z,r,h){const g=new T.CylinderGeometry(r,r,h,24);mgeo('metal',g,x,h/2,z,0xe0e4e6);g.dispose();const t=new T.SphereGeometry(r,24,8,0,6.2832,0,1.5708);mgeo('steel',t,x,h,z,0xb8bec2,0,[1,.45,1]);t.dispose();for(let k=0;k<h;k+=.6)mbox('steel',x+r+.12,k,z,.06,.05,.6,0x555555);solid(x,z,r*1.8,r*1.8,h)}
function container(x,z,y,ry){const c=pick([0xb8402a,0x2a5e9a,0x2f7a4a,0xc89020,0x7a7e84]);mbox('metal',x,y+1.3,z,6.1,2.6,2.45,c,{tile:[1.3,2.6],ry,top:['metal',c]});for(const e of[-3,3])for(const f of[-1.2,1.2]){const cs=Math.cos(ry),sn=Math.sin(ry);mbox('steel',x+e*cs+f*sn,y+1.3,z-e*sn+f*cs,.16,2.66,.16,0x33363a)}}
function hedge(x,z,w,d){mbox('concrete',x,.3,z,w,.6,d,0xd8d2c4);const s=new T.IcosahedronGeometry(.55,1),n=Math.ceil(Math.max(w,d)/1.3);for(let i=0;i<n;i++){const t=(i+.5)/n-.5;mgeo('grass',s,x+(w>d?t*w:0),.85,z+(w>d?0:t*d),0x88b070)}s.dispose()}
function bench(x,z,ry){mbox('brick',x,.5,z,1.9,.1,.55,0x9a6a40,{ry,tile:[1,1]});mbox('brick',x-Math.sin(ry)*.28,.85,z-Math.cos(ry)*.28,1.9,.45,.08,0x9a6a40,{ry,tile:[1,1]});for(const e of[-.8,.8])mbox('steel',x+Math.cos(ry)*e,.25,z-Math.sin(ry)*e,.08,.5,.5,0x2a2c30,{ry})}
function pumpStation(x,z){ground('concrete',x,z,46,40,.09,0xa8a8a8,5);mbox('plain',x,5.2,z+2,30,.8,16,0xeef0f0,{bottom:true});mbox('plain',x,5.2,z+2,30.2,.4,16.2,0x1f9d55);sign(x,5.25,z+10.25,24,.85,'BHARAT FUELS · पेट्रोल पंप','#0f7a40','#ffe24a');
 for(const k of[-12,12]){mbox('steel',x+k,2.5,z+2,.55,5,.55,0xd8dce0);solid(x+k,z+2,.6,.6,5);mbox('plain',x+k/2,1,z+2,.9,1.9,.65,0xd8342a);mbox('shop2',x+k/2,1.4,z+2,.92,.55,.67);mbox('concrete',x+k/2,.2,z+2,1.5,.25,2.4,0xe8c21c);solid(x+k/2,z+2,1,.8,2)}building(x,z-17,26,9,3.2,{shops:true,tanks:1})}
const BUILD={
 apart(c){ground('paver',c.x,c.z,c.w,c.d,.07,0xc9c4bc,4);lots(c,36,(x,z,sx,sz,edge)=>{if(!edge){if(rnd()<.7){ground('grass',x,z,sx-4,sz-4,.1,0xc8e0b0,4);for(let k=0;k<3;k++)tree(x+R(-sx,sx)*.3,z+R(-sz,sz)*.3,R(.7,1.1))}return}
   const w=Math.min(sx-9,R(18,25)),d=Math.min(sz-9,R(15,21)),h=R(16,38);building(x,z,w,d,h,{style:pick(['flat','grill','grill','brick']),color:pick([0xf0dcc0,0xe8b8a0,0xcfe0c4,0xf4e8d4,0xc4d4ec,0xf0cc90,0xffffff]),shops:rnd()<.28,balcony:rnd()<.45,tanks:1});if(rnd()<.18)sign(x,5.4,z+d/2+.35,w*.7,1.3,pick(NAMES),pick(['#0d3b66','#7a1030','#12513a']));if(rnd()<.5)tree(x+sx/2-3,z+sz/2-3,.75)})},
 cbd(c){ground('paver',c.x,c.z,c.w,c.d,.07,0xb8bcc2,4);lots(c,46,(x,z,sx,sz,edge,i,j)=>{if(!edge||rnd()<.12){ground('grass',x,z,sx-8,sz-8,.1,0xc8e0b0,4);hedge(x,z-sz/2+5,sx-12,.9);for(let k=0;k<4;k++)palm(x+R(-sx,sx)*.3,z+R(-sz,sz)*.3);bench(x,z,rnd()*6.28);return}
   const w=Math.min(sx-12,R(22,32)),d=Math.min(sz-12,R(20,30)),h=R(36,110),glass=rnd()<.72;building(x,z,w,d,h,{style:glass?'glass':'flat',color:glass?pick([0xffffff,0xcfe4ff,0xd8fff0,0xffe8cc,0xe0d8ff]):pick([0xe8dcc8,0xd8e0e4]),shops:true,balcony:false,tanks:1});if(rnd()<.45)sign(x,5.6,z+d/2+.35,w*.65,1.5,pick(NAMES),pick(['#0d3b66','#41206b','#12513a']))})},
 market(c){ground('paver',c.x,c.z,c.w,c.d,.07,0xc0b4a4,4);lots(c,24,(x,z,sx,sz,edge,i,j)=>{if(edge){if(rnd()<.1)return stall(x,z);building(x,z,Math.min(sx-7,14),Math.min(sz-8,14),pick([6.4,9.6,12.8]),{style:pick(['grill','grill','brick','flat']),color:pick([0xffd9a8,0xf0a898,0xb8e0d0,0xffe8a8,0xcfc0f0,0xf8c0d0,0xffffff]),shops:rnd()<.7,balcony:rnd()<.3,tanks:rnd()<.6?1:0})}else if(rnd()<.45)stall(x,z+R(-3,3));else if(rnd()<.2)tree(x,z,1)})},
 houses(c){ground('grass',c.x,c.z,c.w,c.d,.07,0xd0dcc0,5);lots(c,27,(x,z,sx,sz,edge)=>{if(!edge){if(rnd()<.6)tree(x+R(-6,6),z+R(-6,6),R(.9,1.4));return}if(rnd()<.14)return tree(x,z,1.35);
   const w=R(10,14),d=R(9,12);building(x,z,w,d,pick([3.2,6.4,6.4]),{style:rnd()<.35?'brick':'grill',color:pick([0xfff0d8,0xf0c8b0,0xd0e8d8,0xe8e0ff,0xffffff]),balcony:rnd()<.4,tanks:1});
   const roof=new T.ConeGeometry(.72,1,4);roof.rotateY(.785);if(rnd()<.45)mgeo('brick',roof,x,(rnd()<.5?7.8:7.8),z,0xb8503a,0,[0,0,0]);roof.dispose();
   ground('concrete',x,z+sz/2-2,3,5,.11,0xc8c0b0,3);for(const e of[-1,1]){mbox('brick',x+e*(w/2+2),.5,z+d/2+2.4,2.6,1,.3,0xd8a888,{tile:[2,2]})}if(rnd()<.45)tree(x-w/2-2.5,z+d/2+1,.65)})},
 luxury(c){ground('grass',c.x,c.z,c.w,c.d,.07,0xb8d8a0,5);lots(c,38,(x,z,sx,sz,edge)=>{if(!edge){for(let k=0;k<3;k++)palm(x+R(-12,12),z+R(-12,12));return}
   building(x-3,z,Math.min(sx-14,17),Math.min(sz-12,15),pick([6.4,9.6]),{style:rnd()<.4?'glass':'flat',color:pick([0xffffff,0xfff0d8,0xe8f0ff]),tanks:0,balcony:true});
   const px=x+Math.min(sx-14,17)/2+.2;mbox('concrete',px,.2,z,6.2,.3,10.4,0xe8e4da);ground('water',px,z,5.4,9.6,.37,0x88e8ff,4);palm(px+1,z+8);
   hedge(x-1,z+sz/2-3,sx-14,.8);mbox('steel',x+sx/2-5,1.1,z+sz/2-3,3.4,2.2,.12,0x2a2c30);mbox('concrete',x+sx/2-3,1.4,z+sz/2-3,.5,2.8,.5,0xd8d0c0)})},
 industrial(c){ground('concrete',c.x,c.z,c.w,c.d,.07,0x9a958c,7);lots(c,62,(x,z,sx,sz)=>{const t=rnd();
   if(t<.55){const w=Math.min(sx-16,40),d=Math.min(sz-18,30),h=R(7,11);solid(x,z,w,d,h);MAPC(x,z,w,d,'#7a6a5a');mbox('metal',x,h/2,z,w,h,d,pick([0xc8ccd0,0x8aa0bc,0xc09870,0xa0b098]),{tile:[3,h],top:['metal',0x9a9ea2]});
     const roof=new T.CylinderGeometry(d/2,d/2,w,20,1,false,0,3.1416);roof.rotateZ(1.5708);mgeo('metal',roof,x,h-.05,z,0xb0b4b8,0,[1,.28,1]);roof.dispose();for(let k=-1;k<=1;k++){const g=new T.PlaneGeometry(5.5,4.6);mgeo('shutter',g,x+k*w/3.4,2.3,z+d/2+.06,0xffffff);g.dispose()}
     mbox('brick',x,.6,z+d/2+.1,w+.1,1.2,.2,0x9a7a68,{tile:[2,2]});if(rnd()<.35)sign(x,h-1.3,z+d/2+.12,w*.55,1.5,pick(['BHARAT STEEL WORKS','GUPTA TEXTILES','RTA LOGISTICS','SINGH AUTO PARTS']),'#26384a')}
   else if(t<.72){silo(x-7,z-4,R(3.5,5),R(10,17));silo(x+6,z+3,R(3,4.5),R(9,14));for(let k=0;k<2;k++){mbox('steel',x,6+k,z-1+k*1.6,16,.35,.35,0xb8a030)}chimney(x+13,z-11,R(20,32))}
   else{for(let k=0;k<4;k++)for(let l=0;l<3;l++){if(rnd()<.25)continue;const px=x-11+l*8,pz=z-9+k*5,n=1+(rnd()*2|0);for(let y=0;y<n;y++)container(px,pz,y*2.62,0);solid(px,pz,6.2,2.6,n*2.62)}}})},
 park(c){ground('grass',c.x,c.z,c.w,c.d,.08,0xffffff,4);ground('paver',c.x,c.z,c.w,4,.1,0xd8ccb8,4);ground('paver',c.x,c.z,4,c.d,.11,0xd8ccb8,4);
  for(let k=0;k<c.w*c.d/420;k++){const x=R(c.x0+4,c.x1-4),z=R(c.z0+4,c.z1-4);if(Math.abs(x-c.x)<5||Math.abs(z-c.z)<5||Math.hypot(x-c.x,z-c.z)<14)continue;rnd()<.8?tree(x,z,R(.8,1.5)):palm(x,z)}
  const ring=new T.TorusGeometry(8,.55,10,40);ring.rotateX(1.5708);mgeo('concrete',ring,c.x,.55,c.z,0xd8d0c0);ring.dispose();const pool=new T.CircleGeometry(7.8,40);pool.rotateX(-1.5708);mgeo('water',pool,c.x,.45,c.z,0x88d8f0);pool.dispose();
  const jet=new T.CylinderGeometry(.35,1.1,2.4,16);mgeo('concrete',jet,c.x,1.2,c.z,0xe8e0d0);jet.dispose();solid(c.x,c.z,12,12,.8);
  for(let k=0;k<8;k++){const a=k/8*6.28+.4;bench(c.x+Math.cos(a)*12,c.z+Math.sin(a)*12,-a-1.5708)}
  for(let x=c.x0+3;x<c.x1-2;x+=3){if(Math.abs(x-c.x)<4)continue;hedge(x,c.z0+1.2,2.6,.7);hedge(x,c.z1-1.2,2.6,.7)}sign(c.x+8,2.2,c.z1-2,7,1.1,'नेहरू पार्क  ·  CITY PARK','#1f5c34');for(const e of[4.6,11.4])mbox('steel',c.x+e,1,c.z1-2.1,.14,2,.14,0x3a3c40)},
 mall(c){ground('paver',c.x,c.z,c.w,c.d,.07,0xd8d0c4,4);const x=c.x,z=c.z-18,w=c.w-30,d=c.d-96;
  building(x,z,w,d,19.2,{style:'glass',color:0xfff0dc,shops:true,balcony:false,tanks:0,map:'#e060c8'});for(const e of[-1,1])building(x+e*(w/2-22),z+d/2+8,36,15,9.6,{style:'flat',color:0xf4e4d0,shops:true,balcony:false,tanks:0,map:'#e060c8'});
  const dome=new T.SphereGeometry(15,32,10,0,6.2832,0,1.5708);mgeo('glass',dome,x,22.7,z,0xcfe8ff,0,[1,.55,1]);dome.dispose();
  sign(x,17.5,z+d/2+.4,46,4,'RTA GRAND MALL','#4a1260','#ffe9a8');for(const[k,t,b]of[[-30,'FOOD COURT','#a83a10'],[30,'PVR CINEMA','#10316b']])sign(x+k,10.4,z+d/2+.4,22,2.2,t,b);
  mbox('steel',x,5.2,z+d/2+5,26,.4,10,0xe4e8ec,{bottom:true});for(const k of[-12,-4,4,12]){mbox('steel',x+k,2.6,z+d/2+9.6,.4,5.2,.4,0xc8ced4);solid(x+k,z+d/2+9.6,.5,.5,5)}
  for(let k=-c.w/2+8;k<c.w/2-6;k+=11){if(Math.abs(k)<18)continue;palm(x+k,c.z1-24);ground('paint',x+k,c.z1-11,.14,9,.1,0xf0f0f0)}
  ground('water',x,c.z1-18,18,7,.35,0x88e8ff,4);mbox('concrete',x,.2,c.z1-18,19,.3,8,0xd8d0c0);solid(x,c.z1-18,19,8,.35)},
 parking(c){ground('asphalt',c.x,c.z,c.w,c.d,.08,0xb8b8bc,8);for(let z=c.z0+12;z<c.z1-8;z+=22){for(let x=c.x0+5;x<c.x1-4;x+=5.2){ground('paint',x,z,.14,8,.1,0xf0f0f0)}ground('paint',c.x,z-4,c.w-10,.14,.1,0xf0f0f0)}
  for(let z=c.z0+23;z<c.z1-10;z+=22)for(const x of[c.x0+8,c.x,c.x1-8])streetlight(x,z,1);building(c.x,c.z0+6,30,8,3.2,{shops:true,balcony:false,tanks:0});sign(c.x,4.6,c.z0+10.4,18,1.2,'P  ·  मॉल पार्किंग','#123a6b')},
 pump(c){ground('paver',c.x,c.z,c.w,c.d,.07,0xc9c4bc,4);pumpStation(c.x,c.z1-30);lots({x0:c.x0,z0:c.z0,w:c.w,d:c.d-62},34,(x,z,sx,sz)=>building(x,z,sx-12,Math.min(sz-8,16),pick([9.6,12.8,16]),{style:pick(['grill','flat']),color:pick([0xf0dcc0,0xc4d4ec,0xffffff]),shops:rnd()<.5,balcony:false,tanks:1}))},
 garage(c){ground('concrete',c.x,c.z,c.w,c.d,.07,0xb0aca4,6);const x=c.x,z=c.z1-34;building(x,z,32,16,6.4,{color:0xb8c0c8,balcony:false,map:'#f08a24'});sign(x,5.4,z+8.35,18,1.7,'APNA GARAGE · अपना गैरेज','#d86a10');for(let k=-1;k<2;k++){const g=new T.PlaneGeometry(6,3.8);mgeo('shutter',g,x+k*9,2,z+8.16,0xffffff);g.dispose()}
  const ty=new T.TorusGeometry(.36,.14,8,18);ty.rotateX(1.5708);for(let k=0;k<12;k++)mgeo('plain',ty,x+18+(k%2)*.9,.25+Math.floor(k/2)*.28,z+12,0x111111);ty.dispose();
  lots({x0:c.x0,z0:c.z0,w:c.w,d:c.d-58},34,(x,z,sx,sz)=>building(x,z,sx-12,Math.min(sz-8,16),pick([6.4,9.6]),{style:'brick',balcony:false,tanks:1}))},
 police(c){ground('paver',c.x,c.z,c.w,c.d,.07,0xc9c4bc,4);const x=c.x,z=c.z+8;building(x,z,36,22,9.6,{color:0xe6d3a8,style:'flat',balcony:false,map:'#3b6fe0'});sign(x,8,z+11.4,19,2,'उत्तर थाना  ·  NORTH POLICE STATION','#14337a');for(let k=-3;k<4;k++){mbox('concrete',x+k*7,.5,z+22,.5,1,.5,0xe8c21c);solid(x+k*7,z+22,.5,.5,1)}
  lots({x0:c.x0,z0:c.z0,w:c.w,d:c.d/2-20},32,(x,z,sx,sz)=>building(x,z,sx-12,Math.min(sz-8,16),9.6,{style:'grill',color:0xe0d0b0,balcony:false,tanks:1}))}
};
// PLACES and services that exist inside outer cells
function registerPlaces(){let g=0,p=0;for(const c of CELLS){if(c.kind==='pump'){PUMPS.push({x:c.x,z:c.z1-26});PLACES['pump'+(++p)]={x:c.x,z:c.z1-26,n:'Petrol Pump'}}
 if(c.kind==='garage'){const q={x:c.x,z:c.z1-18,n:'Apna Garage'};GARAGES.push(q);PLACES['garage'+(++g)]=q}
 if(c.kind==='stadium')PLACES.stadium={x:c.x,z:c.z,n:'DAKSH FOOTBALL STADIUM'};if(c.kind==='mall')PLACES.grandmall={x:c.x,z:c.z1-34,n:'RTA Grand Mall'};
 if(c.kind==='police')PLACES.police2={x:c.x,z:c.z1-12,n:'North Police Station'};
 if(c.kind==='hospital'||c.kind==='restaurant'||c.kind==='dealer'){const nm={hospital:'North-West Civil Hospital',restaurant:'Rajdhani Thali Restaurant',dealer:'East Motors Showroom'}[c.kind];PLACES[c.kind+'2']={x:c.x,z:c.z1-20,n:nm,t:c.kind}}}
 PLACES.station={x:0,z:-1465,n:'New RTA Junction'};PLACES.station2={x:-1120,z:-1465,n:'Industrial Halt'};PLACES.industry={x:-1280,z:-40,n:'Industrial Zone'};PLACES.luxe={x:1280,z:-860,n:'Golf Links (luxury)'}}
function cellRun(c,fn){const keep=[...mapRects];rseed(c.seed);fn(c);return keep}
let CELLQ=[],loadedCells=0;
function groupFromBuckets(){const g=new T.Group(),n=staticMeshes.length;bakeWorld();bakeInstances();for(const m of staticMeshes.splice(n))g.add(m);return g}
function buildCellNear(c){cellPass(c);const g=new T.Group();signParent=g;NOCOL=true;rseed(c.seed);BUILD[c.kind](c);NOCOL=false;signParent=scene3;const h=groupFromBuckets();while(h.children.length)g.add(h.children[0]);g.updateMatrixWorld(true);scene3.add(g);c.near=g;loadedCells++}
function dropCell(c){if(c.kind==='stadium')stadiumDrop();scene3.remove(c.near);c.near.traverse(o=>{if(o.isInstancedMesh)o.dispose();else if(o.isMesh)o.geometry.dispose()});c.near=null;loadedCells--}
function streamWorld(x,z,all){const r=[230,320,420,540][opts.q];let best=null,bd=1e9;
 for(const c of CELLS){const d=Math.hypot(Math.max(c.x0-x,0,x-c.x1),Math.max(c.z0-z,0,z-c.z1));
  if(c.near&&d>r+110)dropCell(c);if(!c.near&&d<r){if(all)buildCellNear(c);else if(d<bd){bd=d;best=c}}
  if(c.far)c.far.visible=!c.near&&d<[600,800,1000,1300][opts.q]}
 if(best){buildCellNear(best);best.far&&(best.far.visible=false)}}
// Per-cell collision data, far silhouette and map footprint. Built lazily: nearest cells first, the rest in the background.
function cellPass(c){if(c.passed)return;c.passed=true;NOGEO=true;const n=colliders.length;rseed(c.seed);BUILD[c.kind](c);c.boxes=colliders.slice(n).filter(b=>b.h>3&&b.x1-b.x0>4&&b.z1-b.z0>4);NOGEO=false;
 if(c.boxes.length||c.kind==='stadium'){rseed(c.seed+5);if(c.kind==='stadium')mbox('concrete',c.x,3.4,c.z,2*(STD.HX+STD.DE),6.8,2*(STD.HZ+STD.DL),0xcfcac0,{tile:[24,2],top:['grass',0x88b070]});
  for(const b of c.boxes){const w=b.x1-b.x0,d=b.z1-b.z0;mbox(b.h>34?'glass':c.kind==='industrial'?'metal':'flat',(b.x0+b.x1)/2,b.h/2,(b.z0+b.z1)/2,w,b.h,d,pick([0xe8dcc8,0xd8e0e4,0xe0c4b0,0xffffff,0xcfe0c4]),{tile:[11,12.8],top:['concrete',0x8a8680]})}
  const g=groupFromBuckets();g.traverse(o=>{if(o.isMesh)o.castShadow=false});g.visible=false;scene3.add(g);c.far=g}
 for(const b of c.boxes)MAPC((b.x0+b.x1)/2,(b.z0+b.z1)/2,b.x1-b.x0,b.z1-b.z0,'#767d88');CELLPASS.n++;CELLPASS.dirty=true}
const CELLPASS={n:0,dirty:false,timer:0};
// background worker: a few cells per frame, nearest to (x,z) first; re-bakes the map as details arrive
function startCellPasses(x,z,perFrame){const q=CELLS.filter(c=>!c.passed).sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z));
 const step=()=>{const t0=performance.now();let k=0;while(q.length&&k<(perFrame||2)&&performance.now()-t0<12){const c=q.shift();if(!c.passed){cellPass(c);k++}}
  if(CELLPASS.dirty&&(!q.length||performance.now()-CELLPASS.timer>1500)){CELLPASS.dirty=false;CELLPASS.timer=performance.now();try{bakeMap()}catch(e){}}
  if(q.length)requestAnimationFrame(step);else{CELLPASS.done=true}};requestAnimationFrame(step)}
// roads, rails and cell collision data: built once and kept
function buildOuter(){makeCells();
 // collision and map pass: run every cell builder once without creating meshes
 registerPlaces();
 rseed(4321);
 for(const c of CELLS){const park=c.kind==='park'||c.kind==='houses'||c.kind==='luxury'||c.kind==='stadium';ground(park?'grass':'paver',c.x,c.z,c.w+3,c.d+3,.04,park?0xc4d8b0:0xb0aba2,5);MAPC(c.x,c.z,c.w+3,c.d+3,park?'#4f8a48':c.kind==='industrial'?'#6e675c':c.kind==='mall'?'#8a6a88':'#4a505a')}
 // paint the map: roads on top of the blocks, then the buildings
 for(const l of LINES){const central=Math.abs(l.c)<=400&&l.a>=-400&&l.b<=400;if(central)continue;const w=l.hw?20:16,len=l.b-l.a+16;MAPC(l.v?l.c:(l.a+l.b)/2,l.v?(l.a+l.b)/2:l.c,l.v?w:len,l.v?len:w,l.hw?'#e0c880':'#9aa0a8');
  // asphalt in pieces, skipping the central city which has its own
  for(let s=l.a-8;s<l.b+8;s+=80){const e=Math.min(l.b+8,s+80),m=(s+e)/2,x=l.v?l.c:m,z=l.v?m:l.c;if(Math.abs(x)<408&&Math.abs(z)<408)continue;
   ground('asphalt',x,z,l.v?w:e-s,l.v?e-s:w,l.v?.052:.058,l.hw?0x8c8c92:0x9c9ca0,9);
   for(const k of[-w/2+.7,w/2-.7])ground('paint',l.v?x+k:x,l.v?z:z+k,l.v?.16:e-s,l.v?e-s:.16,.064,0xe0b030);
   for(let t=s+2;t<e;t+=8){const px=l.v?l.c:t,pz=l.v?t:l.c;if(onCross(l,t,13))continue;ground('paint',px,pz,l.v?.17:3.2,l.v?3.2:.17,.066,0xf2eedd);if(l.hw)for(const k of[-7,7])0}
   if(l.hw&&l.c!==-1440){for(let t=s+4;t<e;t+=4){if(onCross(l,t,12))continue;for(const k of[-w/2-.5,w/2+.5]){mbox('steel',l.v?l.c+k:t,.62,l.v?t:l.c+k,l.v?.1:4,.28,l.v?4:.1,0xc8ced4);mbox('steel',l.v?l.c+k:t,.32,l.v?t:l.c+k,.12,.64,.12,0x70767c)}}}}
  for(let t=l.a+30;t<l.b;t+=56){if(onCross(l,t,16))continue;const side=((t/56)|0)%2?1:-1,x=l.v?l.c+side*(w/2+1.6):t,z=l.v?t:l.c+side*(w/2+1.6);if(Math.abs(x)<408&&Math.abs(z)<408)continue;
   if(l.v)streetlight(x,z,-side);else{place('lp',LAMPG.pole,MAT.steel,x,0,z,side>0?1.5708:-1.5708,1);place('lh',LAMPG.head,MAT.glow,x,0,z,side>0?1.5708:-1.5708,1);lamps.push([x,6.1,z-side*2.2]);solid(x,z,.3,.3,6)}}}
 // zebra crossings and signal posts at outer junctions
 for(const n of NODES){if(Math.abs(n.x)<=400&&Math.abs(n.z)<=400)continue;if(!n.signal)continue;for(const m of n.to){const dx=Math.sign(m.x-n.x),dz=Math.sign(m.z-n.z);for(let k=-6;k<=6;k+=1.5)ground('paint',n.x+dx*11+(dz?k:0),n.z+dz*11+(dx?k:0),dz?.65:2.6,dz?2.6:.65,.068)}
  mbox('steel',n.x+9.6,2.8,n.z+9.6,.18,5.6,.18,0x2b2d31);mbox('plain',n.x+9.6,5.31,n.z+9.35,.36,1.15,.3,0x15171a,{bottom:true});mbox('plain',n.x+9.35,5.31,n.z+9.6,.3,1.15,.36,0x15171a,{bottom:true});solid(n.x+9.6,n.z+9.6,.3,.3,5)}
 // highway gantries
 for(const[x,z,v,t]of[[-980,-680,false,'AIRPORT ↑  ·  INDUSTRIAL ZONE ←'],[780,-680,false,'LUXURY AREA ↑  ·  GRAND MALL ↓'],[0,-1440,false,'रेलवे स्टेशन  ·  RAILWAY STATION'],[-1520,-600,true,'NH-48  ·  INDUSTRIAL ZONE'],[1520,-600,true,'NH-48  ·  GOLF LINKS'],[640,160,true,'AIRPORT ←  ·  SEA ROAD ↓']]){
  for(const k of[-11,11]){const px=v?x+k:x,pz=v?z:z+k;mbox('steel',px,3.5,pz,.45,7,.45,0xb8bec4);solid(px,pz,.5,.5,7)}mbox('steel',x,6.9,z,v?22.4:.35,.35,v?.35:22.4,0xb8bec4);sign(x,6,z,15,1.5,t,'#0f6b3a','#fff',v?0:1.5708)}
 // countryside belt trees and roadside greenery
 for(let i=0;i<420;i++){const x=R(BOUNDS.x0,BOUNDS.x1),z=R(BOUNDS.z0+60,380);if((x>-650&&x<650&&z>-670)||onRoad(x,z,13)||CELLS.some(c=>x>c.x0-2&&x<c.x1+2&&z>c.z0-2&&z<c.z1+2))continue;tree(x,z,R(.9,1.5))}
 for(const s of[-1,1])for(let z=-1500;z<390;z+=17){tree(s*R(1545,1640),z+R(-6,6),R(1,1.6))}
 // far skyline beyond the edges
 for(let i=0;i<110;i++){const s=rnd()<.5,x=s?(rnd()<.5?-1:1)*R(1700,1850):R(-1800,1800),z=s?R(-1650,380):R(-1760,-1640),h=R(18,65);mbox(rnd()<.5?'glass':'flat',x,h/2,z,R(20,40),h,R(20,40),0xc8d0dc,{tile:[11,12.8],top:['concrete',0x888888]})}
 buildRail();
 ground('concrete',-200,-860,1040,25,.046,0x8f8c86,6);ground('concrete',1120,-720,25,1040,.047,0x8f8c86,6);
 for(const f of FLYS.slice(1))buildFlyover(f)}
function onCross(l,t,m){const x=l.v?l.c:t,z=l.v?t:l.c;for(const o of LINES){if(o.v===l.v)continue;if(Math.abs(o.c-t)<m&&l.c>=o.a-1&&l.c<=o.b+1)return true}return false}
// ----- railway -----
const RAIL_Z=-1506,STATIONS=[-1120,0,1000];
function buildRail(){for(let x=-1800;x<1800;x+=100){ground('dirt',x+50,RAIL_Z,100,9,.05,0x8a8078,4);for(const k of[-.84,.84])mbox('steel',x+50,.27,RAIL_Z+k,100,.14,.09,0xa8a8a8)}
 const s=new T.BoxGeometry(.28,.13,2.7);for(let x=-1700;x<1700;x+=.9)mgeo('brick',s,x,.14,RAIL_Z,0x5a4030);s.dispose();MAPC(0,RAIL_Z,3600,8,'#2a2620');
 solid(0,-1541,3600,2,9);
 STATIONS.forEach((x,i)=>{const nm=['INDUSTRIAL HALT · औद्योगिक हॉल्ट','NEW RTA JUNCTION · नई आरटीए जंक्शन','GOLF LINKS · गोल्फ लिंक्स'][i];
  mbox('concrete',x,.45,-1497,110,.9,10,0xc8c2b8,{tile:[3,3],top:['paver',0xd0c8bc]});solid(x,-1497,110,10,.9);ground('paint',x,-1501.6,110,.35,.92,0xf0c020);
  for(let k=-48;k<=48;k+=12){mbox('steel',x+k,3,-1496,.24,4.2,.24,0x8a2a20);solid(x+k,-1496,.3,.3,5,.9);bench(x+k+5,-1494,Math.PI)}
  const roof=new T.BoxGeometry(104,.12,5);roof.rotateX(.14);mgeo('metal',roof,x,5.3,-1498.4,0xa8402c);const roof2=new T.BoxGeometry(104,.12,5);roof2.rotateX(-.14);mgeo('metal',roof2,x,5.3,-1493.7,0xa8402c);roof.dispose();roof2.dispose();
  for(const[k,w]of[[-24,22],[0,24],[24,22]])building(x+k,-1472,w,13,k?6.4:9.6,{style:'grill',color:0xd89078,balcony:false,tanks:k?1:0,map:'#b8503a'});
  sign(x,8.2,-1465.1,22,1.6,nm,'#f0c020','#14213a');for(const k of[-36,36])sign(x+k,3.8,-1492.9,9,.9,nm.split(' · ')[1],'#f0c020','#14213a');
  for(const e of[-1,1]){mbox('concrete',x+e*42,.25,-1490.5,6,.5,3,0xb8b2a8);solid(x+e*42,-1490.5,6,3,.5)}ground('paver',x,-1458,96,12,.07,0xc0b8ac,4)})}

// ---------- state ----------
const $=id=>document.getElementById(id);
const OUTFITS=[['Street jacket',0,0x59647e,0x4a5878],['Black suit',0,0x2c2c32,0x303038],['Kurta cream',0,0xfff6e0,0xe8dcc8],['Maroon blazer',0,0x9a3a48,0x40404a],['Khaki casual',0,0xc8b080,0x8a7a60]];
const HAIR=[0x141010,0x5a3418,0xb08030,0x802828],SKIN=[0xc68e62,0xa86f48,0xe0ac7e,0x8a5a3a];
const fresh=()=>({money:2000,done:[],outfit:0,hair:0,skin:0,tune:0,x:-296,z:-10,hp:100,time:9,sel:'fist',inv:{pistol:0,rifle:0,grenade:0,smoke:0,mag:{pistol:0,rifle:0},ammo:{pistol:0,rifle:0}},score:[0,0]});
let S=fresh();
let opts={q:2,sound:true,sens:1,weather:'auto',v:2};
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}}};
{const o=store.get('rta-opts')||{};if(o.v!==2)delete o.q;Object.assign(opts,o);opts.v=2}
const QNAME=['Low','Medium','High','Ultra'],QDESC=['Fastest. No shadows, shorter view distance, fewer people and cars. Best for older phones.','Balanced. Shadows on, a good choice for most mid-range phones.','Sharp picture, long view distance, busy streets. The default.','Best looking: highest resolution and shadow detail. Needs a strong phone.'];
let qualityLocked=safeMode;if(safeMode)opts.q=0;
function save(show){S.x=pl.x;S.z=pl.z;S.hp=pl.hp;S.time=tod;const ok=store.set('rta-save',S);if(show)toast(ok?'Game saved':'This browser is blocking saves')}
// ---------- spring smoothing, ported from Sketchbook (MIT, (c) 2020 swift502) ----------
class Spring{constructor(fps,mass,damping,start=0){this.step=1/fps;this.mass=mass;this.damping=damping;this.off=0;this.target=this.position=start;this.v=0;this.a=[start,start]}
 simulate(dt){const total=this.off+dt,n=Math.floor(total/this.step);this.off=total%this.step;for(let i=0;i<n;i++){this.v=(this.v+(this.target-this.a[1])/this.mass)*this.damping;this.a=[this.a[1],this.a[1]+this.v]}return this.position=this.a[0]+(this.a[1]-this.a[0])*this.off/this.step}}
// ---------- sound ----------
let ac,eng,eng2,engF,engG;
function initAudio(){if(ac)return;try{ac=new(window.AudioContext||window.webkitAudioContext)();eng=ac.createOscillator();eng.type='sawtooth';engG=ac.createGain();engG.gain.value=0;const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=420;eng.connect(f);engF=f;eng2=ac.createOscillator();eng2.type='triangle';eng2.connect(f);f.Q.value=2.2;f.connect(engG);engG.connect(ac.destination);eng.start();eng2.start()}catch(e){ac=null}}
function beep(f,d=.12,type='square',v=.08,slide=0){if(!ac||!opts.sound)return;const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=f;if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,f+slide),ac.currentTime+d);g.gain.value=v;g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+d);o.connect(g);g.connect(ac.destination);o.start();o.stop(ac.currentTime+d)}
// ---------- vehicles ----------
const VT={
 hatch:{n:'City hatchback',w:1.9,l:3.8,max:30,acc:13,turn:2.2,grip:7,hp:100},
 sports:{n:'Sports car',w:2.1,l:4.4,max:46,acc:22,turn:2.4,grip:8,hp:100},
 sbike:{n:'Sports bike',w:.85,l:2.15,max:56,acc:31,turn:2.9,grip:10,hp:60},
 super:{n:'Supercar',w:2.2,l:4.5,max:58,acc:30,turn:2.5,grip:10,hp:90},
 suv:{n:'Luxury SUV',w:2.3,l:4.8,max:36,acc:15,turn:2,grip:7,hp:150},
 bike:{n:'Motorcycle',w:.8,l:2.2,max:42,acc:24,turn:2.8,grip:9,hp:60},
 auto:{n:'Auto-rickshaw',w:1.6,l:2.8,max:19,acc:9,turn:2.7,grip:6,hp:70},
 bus:{n:'City bus',w:2.8,l:10,max:22,acc:7,turn:1.3,grip:6,hp:260},
 truck:{n:'Goods truck',w:2.7,l:8,max:24,acc:7.5,turn:1.4,grip:6,hp:240},
 police:{n:'Police car',w:2.1,l:4.4,max:40,acc:19,turn:2.4,grip:8,hp:130},
 heli:{n:'Helicopter',w:2.4,l:6,max:36,acc:14,turn:1.7,grip:2,hp:160}};
const vehicles=[];
function mkV(type,x,z,a=0,c){const T=VT[type];const color=c??(type==='police'?0xf2f2f2:type==='bus'?pick([0xc8302a,0x2468b8,0x1f8a50]):type==='truck'?0xd8601c:type==='heli'?0x30475e:pick([0xd7263d,0x1b6fd1,0xf4f4f4,0x222428,0xf2a900,0x7a2fbf,0x0f9d76,0xaab2bd]));
 const v={type,T,x,z,y:0,a,dents:[],dentVer:0,gear:1,rpm:.18,shift:0,vx:0,vz:0,vy:0,spd:0,steer:0,hp:T.hp,fuel:100,color,ai:null,driver:false,spin:0,rot:0,roll:0,pitch:0,keep:false,dead:false};v.y=groundH(x,z,0);vehicles.push(v);return v}
function paint(v,c){v.color=c}
// ---------- people ----------
const pl={x:-296,z:-10,y:0,vy:0,a:0,hp:100,anim:0,spd:0,veh:null,parts:null,punch:0,cool:0,weapon:0};
function dressPlayer(){}
const peds=[];
function mkPed(x,z,o={}){const n={x,z,y:0,a:0,anim:0,spd:1.3+Math.random()*.6,hp:o.hp||30,down:0,flee:0,punch:0,cool:1,talk:0,enemy:!!o.enemy,cop:!!o.cop,patrol:!!o.patrol,block:null,wp:0,keep:!!o.keep,seed:Math.random()};peds.push(n);return n}
const blockDist=(b,x,z)=>Math.hypot(Math.max(Math.abs(x-b.x)-b.hx,0),Math.max(Math.abs(z-b.z)-b.hz,0));
const loopOf=b=>[[b.x-b.hx,b.z-b.hz],[b.x+b.hx,b.z-b.hz],[b.x+b.hx,b.z+b.hz],[b.x-b.hx,b.z+b.hz]];
function pedBlock(n,x,z){let b=null,bd=1e9;for(const c of BLOCKS){const d=blockDist(c,x,z);if(d<bd){bd=d;b=c}}n.block=loopOf(b);n.wp=Math.floor(Math.random()*4);n.dir=Math.random()<.5?1:3}
// put a walker on a footpath near the player (far = not right next to them)
function spawnPed(far,o){const close=BLOCKS.filter(b=>blockDist(b,pl.x,pl.z)<75),list=close.length?close:BLOCKS;let x,z,loop,i,t=0;
 do{loop=loopOf(list[Math.floor(Math.random()*list.length)]);i=Math.floor(Math.random()*4);const f=Math.random(),p=loop[i],q=loop[(i+1)%4];x=p[0]+(q[0]-p[0])*f;z=p[1]+(q[1]-p[1])*f;t++}while(t<30&&(Math.hypot(x-pl.x,z-pl.z)>115||(far&&Math.hypot(x-pl.x,z-pl.z)<45)));
 const n=mkPed(x,z,o);n.block=loop;if(Math.random()<.5){n.dir=1;n.wp=(i+1)%4}else{n.dir=3;n.wp=i}return n}
// ---------- traffic ----------
let lightT=0,nsGreen=true,amber=false;
function trafficSpawn(v){let x,z,d,A,B,t=0;
 let pool=EDGES.filter(([a,b])=>Math.hypot(clamp(pl.x,Math.min(a.x,b.x),Math.max(a.x,b.x))-pl.x,clamp(pl.z,Math.min(a.z,b.z),Math.max(a.z,b.z))-pl.z)<190);if(!pool.length)pool=EDGES;
 do{[A,B]=pool[Math.floor(Math.random()*pool.length)];if(Math.random()<.5)[A,B]=[B,A];d=[Math.sign(B.x-A.x),Math.sign(B.z-A.z)];const len=Math.abs(B.x-A.x)+Math.abs(B.z-A.z),s=14+Math.random()*Math.max(1,len-34);x=A.x+d[0]*s+d[1]*4;z=A.z+d[1]*s-d[0]*4;t++}
 while(t<40&&(Math.hypot(x-pl.x,z-pl.z)<55||Math.hypot(x-pl.x,z-pl.z)>210||vehicles.some(o=>o!==v&&Math.abs(o.x-x)<9&&Math.abs(o.z-z)<9)));
 v.x=x;v.z=z;v.y=0;v.a=Math.atan2(d[0],d[1]);v.spd=6;v.hp=v.T.hp;v.dents.length=0;v.dentVer++;
 const highway=LINES.some(l=>l.hw&&Math.abs((l.v?x:z)-l.c)<8);
 v.ai={d,node:[B.x,B.z],cruise:v.type==='bus'||v.type==='truck'?(highway?12:8):v.type==='auto'?8:(highway?17:10)+Math.random()*5,stuck:0}}
function nextNode(v){const a=v.ai,n=nodeAt(a.node[0],a.node[1])||nearestNode(a.node[0],a.node[1]),list=n.to.map(m=>({m,d:[Math.sign(m.x-n.x),Math.sign(m.z-n.z)]}));
 const ahead=list.find(o=>o.d[0]===a.d[0]&&o.d[1]===a.d[1]);let fwd=list.filter(o=>o.d[0]!==-a.d[0]||o.d[1]!==-a.d[1]);if(!fwd.length)fwd=list;
 const o=ahead&&Math.random()<.6?ahead:fwd[Math.floor(Math.random()*fwd.length)];a.d=o.d;a.node=[o.m.x,o.m.z]}
function driveAI(v,dt){const a=v.ai;let d=a.d,[nx,nz]=a.node,along=(nx-v.x)*d[0]+(nz-v.z)*d[1];
 if(along<9){nextNode(v);d=a.d;[nx,nz]=a.node;along=(nx-v.x)*d[0]+(nz-v.z)*d[1]}
 // aim at a point ahead in the left lane
 const lx=d[1]*4,lz=-d[0]*4,px=d[0]?v.x+d[0]*9:nx+lx,pz=d[1]?v.z+d[1]*9:nz+lz;
 const da=angDiff(Math.atan2(px-v.x,pz-v.z),v.a);v.a+=clamp(da,-3*dt,3*dt);v.steer=clamp(da*1.6,-1,1);
 let target=a.cruise*(1-wet*.2);if(Math.abs(da)>.6)target=Math.min(target,6);const node=nodeAt(nx,nz),toStop=along-12-v.T.l/2,green=(d[1]!==0)===nsGreen&&!amber;
 if(node&&node.signal&&!green&&toStop>-2&&toStop<14)target=Math.max(0,toStop*.9);
 const fx=Math.sin(v.a),fz=Math.cos(v.a);const check=(o,r)=>{const dx=o.x-v.x,dz=o.z-v.z,f=dx*fx+dz*fz,s=Math.abs(dx*fz-dz*fx);if(f>0&&f<v.T.l/2+r+7&&s<1.9&&Math.abs((o.y||0)-v.y)<3)target=Math.min(target,Math.max(0,(f-v.T.l/2-r-1.5)*1.6))};
 for(const o of vehicles)if(o!==v&&o.type!=='heli'&&Math.abs(o.x-v.x)<22&&Math.abs(o.z-v.z)<22)check(o,o.T.l/2);if(!pl.veh)check(pl,.5);for(const n of peds)if(Math.abs(n.x-v.x)<20&&Math.abs(n.z-v.z)<20)check(n,.4);
 v.braking=target<v.spd-1.5||(target<.5&&v.spd<1);v.spd+=clamp(target-v.spd,-22*dt,7*dt);v.x+=Math.sin(v.a)*v.spd*dt;v.z+=Math.cos(v.a)*v.spd*dt;v.y=0;v.vx=Math.sin(v.a)*v.spd;v.vz=Math.cos(v.a)*v.spd;v.spin+=v.spd*dt*2.4;
 a.stuck=v.spd<.4?a.stuck+dt:0;if(a.stuck>14&&dist(v,pl)>40)trafficSpawn(v)}
// ---------- police ----------
let heat=0,wanted=0,unseen=0,bust=0;
function crime(h,msg){
 // a patrol or constable who sees it joins the chase
 let witness=false;for(const v of vehicles)if(v.patrol&&!v.driver&&!v.dead&&dist(v,pl)<45){witness=true;v.patrol=false;v.traffic=false;v.ai=null;v.cop={route:0,out:false}}for(const n of peds)if(n.patrol&&!n.down&&dist(n,pl)<35){witness=true;n.patrol=false;n.cop=true;n.keep=false;n.hp=60}if(witness)h*=1.4;
 const was=wanted;heat=Math.min(100,heat+h);wanted=heat<8?0:heat<25?1:heat<45?2:heat<65?3:heat<85?4:5;unseen=0;if(wanted>was){toast((msg||'Police alerted')+' · wanted level '+wanted);beep(700,.4,'square',.06,300)}}
function setWanted(n){heat=[0,10,28,48,68,90][n];wanted=n;unseen=0;if(!n){bust=0;for(let i=vehicles.length-1;i>=0;i--){const v=vehicles[i];if(v.cop&&!v.driver)vehicles.splice(i,1)}for(let i=peds.length-1;i>=0;i--)if(peds[i].cop)peds.splice(i,1)}}
let copTimer=0,airCop=null;
function updatePolice(dt){if(!wanted){airCop=null;return}
 const cops=vehicles.filter(v=>v.cop&&!v.driver),need=Math.min(5,wanted+(wanted>2?1:0));copTimer-=dt;
 if(cops.length<need&&copTimer<=0){copTimer=2.2;let x,z,t=0;do{const a=Math.random()*6.28,px=pl.x+Math.sin(a)*100,pz=pl.z+Math.cos(a)*100;let bd=1e12;for(const[A,B]of EDGES){const cx=clamp(px,Math.min(A.x,B.x),Math.max(A.x,B.x)),cz=clamp(pz,Math.min(A.z,B.z),Math.max(A.z,B.z)),d=(cx-px)**2+(cz-pz)**2;if(d<bd){bd=d;x=cx;z=cz}}t++}while(t<12&&Math.hypot(x-pl.x,z-pl.z)<60);
  const v=mkV(wanted>=4&&Math.random()<.35?'suv':'police',x,z,0,wanted>=4?0x20242c:undefined);v.cop={route:0,out:false};v.a=Math.atan2(pl.x-v.x,pl.z-v.z)}
 let seen=false;
 for(const v of cops){const d=dist(v,pl),los=d<90&&!blocked(v,pl)&&Math.abs(v.y-pl.y)<14;if(los){seen=true;v.cop.last={x:pl.x,z:pl.z}}
  let tx=pl.x,tz=pl.z;
  if(!los){ // follow the road network toward the last known position
   const goal=v.cop.last||pl;if(!v.cop.wp)v.cop.wp=nearestNode(v.x,v.z);else if(Math.hypot(v.cop.wp.x-v.x,v.cop.wp.z-v.z)<8){let best=null;for(const m of v.cop.wp.to){const s=Math.hypot(m.x-goal.x,m.z-goal.z)+Math.random()*30;if(!best||s<best.s)best={m,s}}v.cop.wp=best.m}
   tx=v.cop.wp.x;tz=v.cop.wp.z;if(Math.hypot(goal.x-v.x,goal.z-v.z)<40){tx=goal.x;tz=goal.z}}else v.cop.wp=null;
  const da=angDiff(Math.atan2(tx-v.x,tz-v.z),v.a);let thr=1,brk=0;if(los&&!pl.veh&&d<14){thr=0;brk=1}if(Math.abs(da)>1.2&&v.spd>14){thr=0;brk=1}
  v.cop.stuck=Math.abs(v.spd)<1&&thr?(v.cop.stuck||0)+dt:Math.max(0,(v.cop.stuck||0)-dt);if(v.cop.stuck>1.2){v.cop.rev=1.1;v.cop.stuck=0}
  let st=clamp(da*2,-1,1);if(v.cop.rev>0){v.cop.rev-=dt;thr=-1;st=-st;brk=0}
  physics(v,dt,thr*(.7+wanted*.07),st,brk,false);
  if(los&&!pl.veh&&d<18&&!v.cop.out){v.cop.out=true;const n=mkPed(v.x+Math.cos(v.a)*2,v.z-Math.sin(v.a)*2,{cop:true,hp:60})}
  if(d>260){vehicles.splice(vehicles.indexOf(v),1)}}
 for(const n of peds)if(n.cop&&!n.down&&dist(n,pl)<60&&!blocked(n,pl))seen=true;
 if(wanted>=5){if(!airCop)airCop={x:pl.x+80,z:pl.z+80,y:30,a:0,rot:0};const dx=pl.x-airCop.x,dz=pl.z-airCop.z,d=Math.hypot(dx,dz);if(d>14){airCop.x+=dx/d*24*dt;airCop.z+=dz/d*24*dt}airCop.a=Math.atan2(dx,dz);airCop.y+=(pl.y+28-airCop.y)*dt;airCop.rot+=dt*25;if(d<70)seen=true}else airCop=null;
 // shooting from level 3
 if(wanted>=3&&seen&&Math.random()<dt*(wanted-2)*.55){const src=[...cops,...peds.filter(n=>n.cop&&!n.down)].find(o=>dist(o,pl)<34&&!blocked(o,pl));if(src){tracer(src,pl);beep(180,.08,'sawtooth',.1,-100);if(Math.random()<(pl.veh?.4:.55)){if(pl.veh)pl.veh.hp-=5;else damage(7)}}}
 if(seen)unseen=0;else unseen+=dt;
 if(unseen>14+wanted*3){setWanted(0);toast('You lost the police')}
 const close=cops.some(v=>dist(v,pl)<9)||peds.some(n=>n.cop&&!n.down&&dist(n,pl)<2.5);
 bust=close&&(pl.veh?Math.abs(pl.veh.spd)<2.5:pl.spd<2.5)?bust+dt:Math.max(0,bust-dt*2);if(bust>3)busted()}
// ---------- physics ----------
// automatic gearbox: each gear covers a slice of the speed range; revs climb inside it and drop on every upshift
const GEARS=[0,.17,.31,.47,.64,.82,1.02];
function gearbox(v,dt,frac,thr){const bus=v.type==='bus'||v.type==='truck';v.shift=Math.max(0,v.shift-dt);
 if(!v.shift){if(v.gear<6&&frac>GEARS[v.gear]*.97){v.gear++;v.shift=bus?.28:.14}else if(v.gear>1&&frac<GEARS[v.gear-1]*.82){v.gear--;v.shift=.1}}
 const lo=GEARS[v.gear-1],hi=GEARS[v.gear],r=clamp(.28+.72*(frac-lo*.8)/(hi-lo*.8),.18,1);v.rpm+=((v.gear===1&&thr>0?Math.max(r,.35):r)-v.rpm)*Math.min(1,dt*(v.shift?18:9));
 return v.shift?.45:1.14-.04*v.gear}

function physics(v,dt,thr,steer,hand,nitro){const T=v.T,fx=Math.sin(v.a),fz=Math.cos(v.a);let f=v.vx*fx+v.vz*fz,s=v.vx*fz-v.vz*fx;
 const own=v.driver,max=T.max*(own?1+S.tune*.15:1)*(nitro?1.35:1),acc=T.acc*(own?1+S.tune*.25:1)*(nitro?1.9:1)*(v.hp<T.hp*.3?.6:1);
 const air=v.y>groundH(v.x,v.z,v.y)+.25;
 const pull=own?gearbox(v,dt,Math.abs(f)/max,thr):1;
 if(!air){if(thr>0)f+=acc*pull*thr*dt*(1-clamp(f/max,0,1)**2);else if(thr<0)f+=(f>0.5?-28:-acc*.6)*dt*-thr;
  if(f<-11)f=-11;if(f>max)f-=acc*dt*1.5;
  f*=1-dt*(thr?0.05:.5);if(hand)f-=Math.sign(f)*Math.min(Math.abs(f),(v.driver?13:30)*dt);
  s*=Math.exp(-dt*(hand&&v.driver?1.4:T.grip*(1-wet*.55)));
  v.steer+=(steer-v.steer)*Math.min(1,dt*9);
  const sp=Math.abs(f);v.a+=v.steer*T.turn*clamp(sp/9,0,1)*(1-clamp((sp-18)/90,0,.5))*Math.sign(f)*dt*(hand?1.35:1)}
 v.vx=fx*f+fz*s;v.vz=fz*f-fx*s;v.spd=f;v.x+=v.vx*dt;v.z+=v.vz*dt;v.spin+=f*dt*2.4;
 v.roll+=(clamp(v.steer*f*(T.w<1?.016:-.0022),-.45,.45)-v.roll)*Math.min(1,dt*6);
 const g=groundH(v.x,v.z,v.y);v.vy-=22*dt;v.y+=v.vy*dt;if(v.y<=g){v.pitch=(g-v.y>.001&&v.vy<0)?v.pitch:0;v.y=g;v.vy=0}
 if(flyAt(v.x,v.z)&&v.y>.2){const dh=groundH(v.x+Math.sin(v.a)*2,v.z+Math.cos(v.a)*2,v.y+1)-v.y;v.pitch=-Math.atan2(dh,2)}else v.pitch*=.8;
 // walls: front and rear circles
 const r=T.w/2+.1,off=Math.max(0,T.l/2-r);let hit=false;for(const k of off?[off,-off]:[0]){const p={x:v.x+Math.sin(v.a)*k,z:v.z+Math.cos(v.a)*k},ox=p.x,oz=p.z;if(collide(p,r,v.y+.4)){const dx=p.x-ox,dz=p.z-oz,l=Math.hypot(dx,dz)||1,nx=dx/l,nz=dz/l,into=v.vx*nx+v.vz*nz;v.x+=dx;v.z+=dz;if(into<0){v.vx-=nx*into*1.25;v.vz-=nz*into*1.25;if(into<-8){hit=true;hurtV(v,(-into-8)*1.4,v.x-nx*v.T.l*.45,v.z-nz*v.T.l*.45)}}}}
 const fo=flyAt(v.x,v.z);if(fo&&v.y>1){const k=fo.v?'x':'z',off=v[k]-fo.c;if(Math.abs(off)>8.2){v[k]=fo.c+Math.sign(off)*8.2;v[fo.v?'vx':'vz']*=-.3}}
 v.x=clamp(v.x,BOUNDS.x0,BOUNDS.x1);v.z=clamp(v.z,BOUNDS.z0,BOUNDS.z1);
 if(hit&&v.driver){shake=.5;beep(90,.2,'sawtooth',.15,-50)}}
// remember where the body was struck, in the car's own frame, so the panel there gets dented
function dent(v,n,x,z){if(x===undefined||n<2)return;const dx=x-v.x,dz=z-v.z,s=Math.sin(v.a),c=Math.cos(v.a),lx=clamp(dx*c-dz*s,-v.T.w/2,v.T.w/2),lz=clamp(dx*s+dz*c,-v.T.l/2,v.T.l/2);if(v.dents.length>=8)v.dents.shift();v.dents.push({x:lx,z:lz,d:clamp(n/70,.09,.28)});v.dentVer++}
function repairV(v){v.hp=v.T.hp;v.dents.length=0;v.dentVer++}
function hurtV(v,n,x,z){v.hp-=n;dent(v,n,x,z);if(v.hp<=0&&!v.dead){v.dead=true;v.hp=0;paint(v,0x1c1a18);burst(v.x,v.y+1,v.z,0xff8020,40);beep(60,.8,'sawtooth',.25,-30);if(pl.veh===v){exitV(true);damage(45)}v.ai=null;v.cop=null;v.wreck=20}}
function vehicleContacts(){for(let i=0;i<vehicles.length;i++){const a=vehicles[i];for(let j=i+1;j<vehicles.length;j++){const b=vehicles[j];const dx=b.x-a.x,dz=b.z-a.z;if(Math.abs(dx)>12||Math.abs(dz)>12||Math.abs(a.y-b.y)>2.5)continue;
 const pts=v=>{const r=v.T.w/2+.1,o=Math.max(0,v.T.l/2-r);return(o?[o,0,-o]:[0]).map(k=>[v.x+Math.sin(v.a)*k,v.z+Math.cos(v.a)*k,r])};
 let best=null;for(const p of pts(a))for(const q of pts(b)){const ex=q[0]-p[0],ez=q[1]-p[1],d=Math.hypot(ex,ez),o=p[2]+q[2]-d;if(o>0&&(!best||o>best.o))best={o,nx:ex/(d||1),nz:ez/(d||1)}}
 if(!best)continue;const{o,nx,nz}=best,ma=a.T.hp,mb=b.T.hp,wa=mb/(ma+mb),wb=1-wa;a.x-=nx*o*wa;a.z-=nz*o*wa;b.x+=nx*o*wb;b.z+=nz*o*wb;
 const rel=(a.vx-b.vx)*nx+(a.vz-b.vz)*nz;if(rel<=0)continue;a.vx-=nx*rel*wa*1.3;a.vz-=nz*rel*wa*1.3;b.vx+=nx*rel*wb*1.3;b.vz+=nz*rel*wb*1.3;a.spd=a.vx*Math.sin(a.a)+a.vz*Math.cos(a.a);b.spd=b.vx*Math.sin(b.a)+b.vz*Math.cos(b.a);
 if(rel>7){const d=(rel-7)*1.2;const cx=(a.x+b.x)/2,cz=(a.z+b.z)/2;hurtV(a,d*wa,cx,cz);hurtV(b,d*wb,cx,cz);const mine=a.driver?b:b.driver?a:null;if(mine){shake=.4;beep(100,.2,'sawtooth',.12,-60);if(mine.cop)crime(7,'You rammed the police');else crime(2,'Reckless driving');if(mine.ai){mine.ai=null;mine.bumped=4}if(mine.target)mine.hit=(mine.hit||0)+d+8}}}}}
// ---------- particles ----------
let parts=[],tracers=[];
function burst(x,y,z,c,n){for(let i=0;i<n;i++)parts.push({x,y,z,vx:(Math.random()-.5)*9,vy:Math.random()*8,vz:(Math.random()-.5)*9,t:.6+Math.random()*.7,c:col(c),s:.12+Math.random()*.3})}
function tracer(a,b){tracers.push({a:[a.x,(a.y||0)+1.4,a.z],b:[b.x,(b.y||0)+1.3,b.z],t:.08})}
// ---------- player actions ----------
function damage(n){if(state!=='play')return;pl.hp-=n;flash=.35;if(pl.hp<=0){pl.hp=0;wasted()}}
const TALK=[['Metro Mall ke paas aaj bahut traffic hai.','Chacha ki chai sabse best hai.'],['Naya Grand Mall dekha? East side mein hai.','Railway station north highway ke upar hai.'],['Police aajkal har chauraahe pe hai, dhyan se.','Industrial zone west highway ke paas hai.'],['Luxury area north-east mein hai. Badi badi villas!','Garage wale achhi repair karte hain.'],['Baarish mein gaadi aaram se chalana.','Flyover pe race dekhi kabhi?']];
function talkTo(n){n.talk=4;n.a=Math.atan2(pl.x-n.x,pl.z-n.z);const t=TALK[Math.floor(n.seed*97)%TALK.length],line=t[(n.said=(n.said||0)+1)%t.length];toast(n.patrol?'Constable: "Sab theek hai? Helmet pehno aur signal mat todo."':'Local: "'+line+'"');beep(420,.07,'sine',.06)}
function enterNearest(){let best=null,bd=4.5;for(const v of vehicles){if(v.dead||v.locked)continue;const d=dist(v,pl)-v.T.l*.3;if(d<bd&&Math.abs(v.y-pl.y)<2.5){bd=d;best=v}}if(!best)return false;
 const v=best;if(v.ai){mkPed(v.x+Math.cos(v.a)*2.5,v.z-Math.sin(v.a)*2.5).flee=8;crime(v.type==='police'?30:12,'Vehicle stolen')}if(v.cop){crime(30,'Police vehicle stolen')}if(v.parkedCop){crime(30,'Police vehicle stolen');v.parkedCop=false}
 v.ai=null;v.cop=null;v.patrol=false;v.driver=true;v.keep=true;v.gear=1;v.rpm=.2;pl.steer=new Spring(60,10,.6);pl.veh=v;beep(220,.1);camYaw=v.a;toast(v.T.n);return true}
function exitV(force){const v=pl.veh;if(!v)return; if(!force&&Math.abs(v.spd)>14){toast('Slow down to get out');return}
 const p={x:v.x+Math.cos(v.a)*(v.T.w/2+1),z:v.z-Math.sin(v.a)*(v.T.w/2+1)};collide(p,.5,v.y+.2);pl.x=p.x;pl.z=p.z;pl.y=v.y;pl.vy=0;v.driver=false;pl.veh=null;beep(160,.1)}
function attack(){if(!pl.veh&&fbCanKick()&&(!S.sel||S.sel==='fist'||!owned(S.sel))){fbKickPlayer();return}if(pl.veh){beep(330,.5,'square',.1);for(const n of peds)if(dist(n,pl)<18)n.flee=Math.max(n.flee,2);return}
 if(S.sel&&S.sel!=='fist'&&weaponAction())return;if(pl.cool>0)return;pl.cool=.4;pl.punch=.3;beep(140,.06,'triangle',.1);for(const n of peds){if(n.down)continue;if(dist(n,pl)<2.2&&Math.abs(angDiff(Math.atan2(n.x-pl.x,n.z-pl.z),pl.a))<1.2){hitPed(n,12);break}}}
function hitPed(n,d){n.hp-=d;burst(n.x,n.y+1.4,n.z,0xffe0a0,6);beep(100,.07,'square',.1);if(!n.enemy){crime(n.cop?20:7,n.cop?'You attacked a police officer':'Assault reported');n.flee=n.cop?0:7}if(n.hp<=0){n.down=n.keep||n.enemy?999:14;if(!n.enemy&&!n.cop){const m=20+Math.floor(Math.random()*90);S.money+=m;toast('Picked up ₹'+m);crime(6)}}}

// ---------- weapons and equipment (fictional game props) ----------
const WEAP={pistol:{n:'Pistol',mag:12,dmg:34,rate:.3,range:60,spread:.02,price:1500,ammoPack:24,ammoPrice:150,ammoN:'Pistol ammo (24)'},
 rifle:{n:'Rifle',mag:30,dmg:24,rate:.1,range:95,spread:.045,price:6000,ammoPack:60,ammoPrice:300,ammoN:'Rifle ammo (60)',auto:true},
 grenade:{n:'Grenade',price:400,max:6},smoke:{n:'Smoke bomb',price:250,max:6}};
const WICON={fist:'<path d="M13 24c0-4 2-6 5-6h13c4 0 7 3 7 7v7c0 4-3 7-7 7H20c-4 0-7-3-7-7z"/><path d="M17 18v-4a2 2 0 014 0v4M23 18v-6a2 2 0 014 0v6M29 18v-4a2 2 0 014 0v5" fill="none" stroke="#fff" stroke-width="2"/>',
 pistol:'<path d="M5 15h31l4 3v7H27l-2 13h-8l2-13H5z"/><rect x="27" y="25" width="6" height="4" fill="#0006"/>',
 rifle:'<path d="M2 22h14l3-4h12l3 3h11l3 3v4H33l-4 3h-5l-1 8h-6l1-8h-6l-2 3H9l-1-4H2z"/><rect x="22" y="12" width="9" height="4"/>',
 grenade:'<ellipse cx="22" cy="29" rx="11" ry="13"/><rect x="18" y="10" width="9" height="7" rx="2"/><path d="M27 11h10v3H27z"/><circle cx="38" cy="22" r="5" fill="none" stroke="#fff" stroke-width="2.5"/><path d="M13 24h18M12 31h20M14 38h16" stroke="#0007" stroke-width="1.6"/>',
 smoke:'<rect x="15" y="15" width="16" height="25" rx="3"/><rect x="19" y="9" width="8" height="6" rx="1"/><rect x="15" y="24" width="16" height="4" fill="#0007"/><circle cx="11" cy="9" r="5" opacity=".7"/><circle cx="19" cy="4" r="4" opacity=".6"/><circle cx="34" cy="6" r="5" opacity=".6"/>'};
const icon=(k,s=40)=>`<svg viewBox="0 0 48 48" width="${s}" height="${s}" fill="#fff">${WICON[k]}</svg>`;
const wsel=()=>S.sel||'fist';
const owned=k=>k==='fist'||(S.inv&&(k==='grenade'||k==='smoke'?S.inv[k]>0:S.inv[k]>0));
const ownedList=()=>['fist','pistol','rifle','grenade','smoke'].filter(owned);
let wCool=0,wReload=0,wAim=0,wThrow=0,wRecoil=0,wCrimeT=0,wSig='';
const projs=[],boomFx=[],smokes=[],flashes=[];
let gunMesh={},grenMesh=null,smokeCan=null,muzzle=null,noiseBuf=null,wReady=false;
const gm=(c,m=.6,r=.45)=>new T.MeshStandardMaterial({color:c,metalness:m,roughness:r});
function buildGunMeshes(){if(wReady)return;wReady=true;const dark=gm(0x1d1f23,.75,.35),poly=gm(0x2a2b2f,.1,.7),wood=gm(0x4a3220,.05,.8),tan=gm(0x3a3d32,.2,.6);
 const add=(g,geo,mat,x,y,z,rx=0)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.x=rx;g.add(m);return m},B=(w,h,d)=>new T.BoxGeometry(w,h,d),C=(r,l,s=10)=>{const c=new T.CylinderGeometry(r,r,l,s);c.rotateX(1.5708);return c};
 let g=new T.Group();add(g,B(.034,.038,.19),dark,0,.055,.07);add(g,C(.009,.06),dark,0,.055,.19);add(g,B(.03,.095,.045),poly,0,-.003,-.012,.2);add(g,B(.026,.012,.05),dark,0,.02,.04);add(g,B(.008,.018,.012),dark,0,.083,-.015);add(g,B(.006,.01,.01),dark,0,.078,.155);g.userData.muzzle=[0,.055,.225];gunMesh.pistol=g;
 g=new T.Group();add(g,B(.05,.075,.32),dark,0,.07,.12);add(g,B(.042,.05,.2),tan,0,.065,.36);add(g,C(.011,.24),dark,0,.075,.55);add(g,C(.016,.045),dark,0,.075,.69);add(g,B(.036,.1,.045),poly,0,-.005,.0,.25);add(g,B(.038,.13,.05),dark,0,-.005,.17,-.18);add(g,B(.045,.075,.24),wood,0,.04,-.2,.06);add(g,B(.012,.03,.02),dark,0,.125,.52);add(g,B(.02,.022,.1),dark,0,.118,.1);g.userData.muzzle=[0,.075,.715];gunMesh.rifle=g;
 grenMesh=new T.Group();add(grenMesh,new T.SphereGeometry(.045,14,10),gm(0x4d5a2a,.3,.6),0,0,0).scale.set(1,1.2,1);add(grenMesh,new T.CylinderGeometry(.015,.018,.03,8),dark,0,.062,0);add(grenMesh,B(.012,.012,.05),dark,0,.08,.02);
 smokeCan=new T.Group();add(smokeCan,new T.CylinderGeometry(.034,.034,.13,14),gm(0x8e949a,.5,.4),0,0,0);add(smokeCan,new T.CylinderGeometry(.0345,.0345,.025,14),gm(0xc0392b,.2,.6),0,.02,0);add(smokeCan,new T.CylinderGeometry(.02,.02,.03,10),dark,0,.08,0);
 for(const o of[...Object.values(gunMesh),grenMesh,smokeCan])o.traverse(m=>{if(m.isMesh){m.castShadow=false;m.frustumCulled=false}});
 const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),gr=x.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'#fff');gr.addColorStop(.25,'#ffe28a');gr.addColorStop(.6,'rgba(255,150,40,.5)');gr.addColorStop(1,'rgba(255,120,0,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);
 muzzle=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),blending:T.AdditiveBlending,depthWrite:false,transparent:true,fog:false}));muzzle.visible=false;scene3.add(muzzle);muzzle.userData.t=0;
 // pooled projectile / fx meshes
 for(let i=0;i<8;i++){const m=new T.Mesh(new T.SphereGeometry(.05,10,8),gm(0x4d5a2a));m.visible=false;scene3.add(m);projs.push({m,on:false})}
 const soft=document.createElement('canvas');soft.width=soft.height=64;const sx=soft.getContext('2d'),sg=sx.createRadialGradient(32,32,2,32,32,32);sg.addColorStop(0,'rgba(255,255,255,.95)');sg.addColorStop(.55,'rgba(235,238,240,.55)');sg.addColorStop(1,'rgba(230,232,235,0)');sx.fillStyle=sg;sx.fillRect(0,0,64,64);const st=new T.CanvasTexture(soft);
 for(let i=0;i<3;i++){const mat=new T.MeshBasicMaterial({map:st,transparent:true,depthWrite:false,opacity:0,color:0xdfe3e6}),im=new T.InstancedMesh(new T.PlaneGeometry(1,1),mat,26);im.frustumCulled=false;im.visible=false;im.count=26;scene3.add(im);smokes.push({im,on:false,t:0,x:0,z:0,puffs:[]})}
 for(let i=0;i<4;i++){const m=new T.Mesh(new T.SphereGeometry(1,16,12),new T.MeshBasicMaterial({color:0xffa030,transparent:true,blending:T.AdditiveBlending,depthWrite:false,fog:false}));m.visible=false;scene3.add(m);const r=new T.Mesh(new T.RingGeometry(.85,1,36),new T.MeshBasicMaterial({color:0xfff0c0,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false}));r.rotation.x=-1.5708;r.visible=false;scene3.add(r);boomFx.push({m,r,t:0,on:false})}}
// ----- sound (synthesised) -----
function noise(dur,f,v,type='lowpass',q=.7){if(!ac||!opts.sound)return;if(!noiseBuf){noiseBuf=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}const s=ac.createBufferSource();s.buffer=noiseBuf;const fl=ac.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=ac.createGain();g.gain.setValueAtTime(v,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+dur);s.connect(fl);fl.connect(g);g.connect(ac.destination);s.start(0,Math.random()*.5);s.stop(ac.currentTime+dur)}
function gunSnd(k){if(k==='pistol'){noise(.16,2600,.5);beep(170,.12,'triangle',.18,-110)}else{noise(.1,3400,.42);beep(210,.08,'sawtooth',.1,-130)}}
function boomSnd(){noise(1.3,420,.9);beep(70,.9,'sawtooth',.28,-45);beep(40,1.2,'sine',.3,-15)}
// ----- selection, ammo, shop -----
function selectWeapon(k){if(state!=='play'||pl.veh)return;if(!owned(k))return;S.sel=k;wReload=0;wCool=.25;beep(520,.05,'square',.04);drawWBar()}
function cycleWeapon(){const l=ownedList(),i=l.indexOf(wsel());selectWeapon(l[(i+1)%l.length])}
function ammoText(){const k=wsel();if(k==='pistol'||k==='rifle')return S.inv.mag[k]+' / '+S.inv.ammo[k];if(k==='grenade'||k==='smoke')return '×'+S.inv[k];return''}
function drawWBar(){const bar=$('wbar');if(!bar)return;if(!owned(wsel()))S.sel='fist';const sig=ownedList().join()+'|'+wsel()+'|'+ammoText()+'|'+(pl.veh?1:0);if(sig===wSig)return;wSig=sig;bar.hidden=!!pl.veh;
 bar.innerHTML=ownedList().map((k,i)=>`<button data-w="${k}" class="${k===wsel()?'on':''}" aria-label="${(WEAP[k]||{n:'Fists'}).n}">${icon(k,30)}<i>${i+1}</i>${k==='grenade'||k==='smoke'?`<b>${S.inv[k]}</b>`:''}</button>`).join('')+`<span id="ammo">${ammoText()}</span>`;
 const fire=document.querySelector('#padFoot [data-k="punch"]'),rl=document.querySelector('#padFoot [data-k="reload"]'),k=wsel();if(fire)fire.textContent=k==='pistol'||k==='rifle'?'FIRE':k==='grenade'||k==='smoke'?'THROW':'PUNCH';if(rl)rl.style.visibility=k==='pistol'||k==='rifle'?'visible':'hidden'}
function openShop(){state='pause';clearInput();$('shop').hidden=false;drawShop()}
function closeShop(){$('shop').hidden=true;if(state==='pause')state='play'}
function drawShop(){const rows=[['pistol','Pistol',WEAP.pistol.price,S.inv.pistol?'Owned':'',()=>{S.inv.pistol=1;S.inv.mag.pistol=12;S.inv.ammo.pistol+=24}],['rifle','Rifle',WEAP.rifle.price,S.inv.rifle?'Owned':'',()=>{S.inv.rifle=1;S.inv.mag.rifle=30;S.inv.ammo.rifle+=60}],
 ['pistol','Pistol ammo (24)',150,'Reserve '+S.inv.ammo.pistol,()=>{if(!S.inv.pistol)return 'Buy the pistol first';S.inv.ammo.pistol+=24}],['rifle','Rifle ammo (60)',300,'Reserve '+S.inv.ammo.rifle,()=>{if(!S.inv.rifle)return 'Buy the rifle first';S.inv.ammo.rifle+=60}],
 ['grenade','Grenade',400,'Carrying '+S.inv.grenade,()=>{if(S.inv.grenade>=6)return 'You carry the maximum';S.inv.grenade++}],['smoke','Smoke bomb',250,'Carrying '+S.inv.smoke,()=>{if(S.inv.smoke>=6)return 'You carry the maximum';S.inv.smoke++}]];
 $('shopMoney').textContent='₹'+S.money.toLocaleString('en-IN');const L=$('shopList');L.innerHTML='';
 rows.forEach(([k,n,p,note,fn],i)=>{const r=document.createElement('div');r.className='shoprow';r.innerHTML=`<span class="ic">${icon(k,34)}</span><span class="nm">${n}<small>${note}</small></span><button>₹${p.toLocaleString('en-IN')}</button>`;r.querySelector('button').onclick=()=>{if(i<2&&note==='Owned'){$('shopMsg').textContent='You already own this';return}if(S.money<p){$('shopMsg').textContent='Not enough money';return}const m=fn();if(m){$('shopMsg').textContent=m;return}S.money-=p;beep(560,.15);$('shopMsg').textContent=n+' bought';if(i<2&&!S.sel||i<2)S.sel=k;wSig='';drawWBar();drawShop()};L.appendChild(r)})}
// ----- firing -----
const _aimV={x:0,z:0};
function aimTarget(range,cone){let best=null,bs=1e9;for(const n of peds){if(n.down||n.hide)continue;const d=dist(n,pl);if(d>range||d<1)continue;const da=Math.abs(angDiff(Math.atan2(n.x-pl.x,n.z-pl.z),camYaw));if(da>cone)continue;const sc=da*d*.6+d*.05;if(sc<bs&&!blocked(n,pl)){bs=sc;best=n}}return best}
function muzzlePos(k){const o=new T.Vector3(),g=gunMesh[k];if(g&&g.parent){g.updateWorldMatrix(true,false);o.set(...g.userData.muzzle).applyMatrix4(g.matrixWorld)}else o.set(pl.x+Math.sin(pl.a)*.7,pl.y+1.3,pl.z+Math.cos(pl.a)*.7);return o}
function weaponAction(){const k=wsel();if(k==='fist'||pl.veh||!owned(k))return false;if(k==='pistol'||k==='rifle')fireGun(k);else throwItem(k);return true}
function reloadGun(){const k=wsel();if(k!=='pistol'&&k!=='rifle'||wReload>0)return;const W=WEAP[k];if(S.inv.mag[k]>=W.mag){toast('Magazine is full');return}if(S.inv.ammo[k]<=0){toast('No spare ammo');return}wReload=k==='pistol'?1.1:1.5;noise(.08,1800,.2,'bandpass');setTimeout(()=>noise(.07,1400,.25,'bandpass'),wReload*500)}
function fireGun(k){const W=WEAP[k];if(wCool>0||wReload>0)return;if(S.inv.mag[k]<=0){if(S.inv.ammo[k]>0)reloadGun();else{toast('Out of ammo');beep(900,.04,'square',.05);wCool=.3}return}
 S.inv.mag[k]--;wCool=W.rate;wAim=1.6;wRecoil=.14;
 const tg=aimTarget(W.range,.3);let ang=camYaw;if(tg)ang=Math.atan2(tg.x-pl.x,tg.z-pl.z);ang+=(Math.random()-.5)*W.spread*2;pl.a=ang;
 const mp=muzzlePos(k),dx=Math.sin(ang),dz=Math.cos(ang);let dy=0;if(tg)dy=clamp((tg.y+1.3-mp.y)/Math.max(2,dist(tg,pl)),-.3,.3);else dy=clamp(-(camPitch-.25)*.12,-.1,.1);const dl=Math.hypot(1,dy);
 const hit=castRay(mp.x,mp.y,mp.z,dx/dl,dy/dl,dz/dl,W.range);const end=hit?hit.t:W.range;
 tracers.push({a:[mp.x,mp.y,mp.z],b:[mp.x+dx/dl*end,mp.y+dy/dl*end,mp.z+dz/dl*end],t:.07});
 muzzle.position.copy(mp);muzzle.scale.setScalar(k==='rifle'?.55:.42);muzzle.material.rotation=Math.random()*6;muzzle.visible=true;muzzle.userData.t=.05;
 gunSnd(k);shake=Math.max(shake,k==='rifle'?.16:.24);
 for(const n of peds)if(!n.cop&&dist(n,pl)<28)n.flee=Math.max(n.flee,6);
 if(hit){const px=mp.x+dx/dl*hit.t,py=mp.y+dy/dl*hit.t,pz=mp.z+dz/dl*hit.t;
  if(hit.kind==='ped'){const n=hit.o,head=py>n.y+1.55;hitPed(n,W.dmg*(head?1.8:1));burst(px,py,pz,0xffd0a0,5)}
  else if(hit.kind==='veh'){hurtV(hit.o,W.dmg*.35,px,pz);burst(px,py,pz,0xffe9a0,6);beep(900,.04,'square',.05)}
  else{burst(px,py,pz,0xcfc8b8,6)}}
 wCrimeT-=0;if(performance.now()-wCrimeT>900){wCrimeT=performance.now();crime(9,'Shots fired')}
 drawWBar()}
function castRay(ox,oy,oz,dx,dy,dz,range){const cand=peds.filter(n=>!n.down&&Math.hypot(n.x-ox,n.z-oz)<range+3),vc=vehicles.filter(v=>!v.dead&&!v.driver&&Math.hypot(v.x-ox,v.z-oz)<range+8);
 for(let t=.9;t<=range;t+=.5){const x=ox+dx*t,y=oy+dy*t,z=oz+dz*t;
  for(const n of cand)if(Math.abs(n.x-x)<.5&&Math.abs(n.z-z)<.5&&y>n.y&&y<n.y+1.85&&Math.hypot(n.x-x,n.z-z)<.45)return{kind:'ped',o:n,t};
  for(const v of vc){if(Math.abs(v.x-x)>4||Math.abs(v.z-z)>4)continue;const ex=x-v.x,ez=z-v.z,s=Math.sin(v.a),c=Math.cos(v.a),f=ex*s+ez*c,r=ex*c-ez*s;if(Math.abs(f)<v.T.l/2&&Math.abs(r)<v.T.w/2&&y>v.y&&y<v.y+1.7)return{kind:'veh',o:v,t}}
  const g=groundH(x,z,y);if(y<=g+.02)return{kind:'ground',t};
  for(const c of near(x,z))if(c.h>y&&y>=(c.y0||0)&&x>c.x0&&x<c.x1&&z>c.z0&&z<c.z1)return{kind:'wall',t}}return null}
// ----- throwables -----
function throwItem(k){if(wCool>0||wThrow>0)return;if(S.inv[k]<=0){toast('None left');return}S.inv[k]--;wCool=.7;wThrow=.5;wAim=1;pl.a=camYaw;wPending=k;drawWBar();if(S.inv[k]<=0&&!owned(k))S.sel='fist'}
let wPending=null;
function releaseThrow(){const k=wPending;wPending=null;if(!k)return;const p=projs.find(q=>!q.on);if(!p)return;const sp=15,pit=clamp(.5-(camPitch-.25)*.7,.15,.9);p.on=true;p.k=k;p.t=k==='grenade'?2.1:1.3;p.x=pl.x+Math.sin(camYaw)*.5;p.z=pl.z+Math.cos(camYaw)*.5;p.y=pl.y+1.5;p.vx=Math.sin(camYaw)*sp*Math.cos(pit)+(pl.spd?Math.sin(pl.a)*pl.spd*.3:0);p.vz=Math.cos(camYaw)*sp*Math.cos(pit);p.vy=sp*Math.sin(pit)+2;p.m.visible=true;p.m.material.color.set(k==='grenade'?0x4d5a2a:0x8e949a);p.m.scale.set(1,k==='grenade'?1.2:1.7,1);beep(300,.1,'triangle',.06,200)}
function boom(x,y,z){const b=boomFx.find(f=>!f.on);if(b){b.on=true;b.t=0;b.m.position.set(x,y+.8,z);b.r.position.set(x,y+.2,z);b.m.visible=b.r.visible=true}
 boomSnd();burst(x,y+.8,z,0xff8a20,46);burst(x,y+.8,z,0xffd060,22);burst(x,y+.8,z,0x555555,24);flashSky=Math.max(flashSky,.6);const dp=Math.hypot(x-pl.x,z-pl.z);shake=Math.max(shake,1.3*clamp(1-dp/70,0,1));
 const R=9;for(const n of peds){if(n.down)continue;const d=Math.hypot(n.x-x,n.z-z);if(d<R){hitPed(n,150*(1-d/R)+10)}else if(d<30&&!n.cop)n.flee=Math.max(n.flee,6)}
 for(const v of vehicles){if(v.dead)continue;const d=Math.hypot(v.x-x,v.z-z);if(d<R+3){const f=1-d/(R+3);hurtV(v,180*f,x+(v.x-x)*.5,z+(v.z-z)*.5);v.vx+=(v.x-x)/(d||1)*9*f;v.vz+=(v.z-z)/(d||1)*9*f}}
 if(!pl.veh&&dp<R&&!blocked({x,z,y},pl)){damage(Math.round(70*(1-dp/R)));pl.vy=Math.max(pl.vy,4)}
 crime(26,'Explosion')}
function startSmoke(x,z){const s=smokes.find(q=>!q.on)||smokes[0];s.on=true;s.t=0;s.x=x;s.z=z;s.puffs=[];for(let i=0;i<26;i++){const a=Math.random()*6.28,r=Math.random()*3;s.puffs.push({ox:Math.cos(a)*r,oz:Math.sin(a)*r,oy:Math.random()*1.5,sz:3+Math.random()*3,vy:.5+Math.random()*.7,ph:Math.random()*6})}s.im.visible=true;noise(.9,1500,.3,'highpass');for(const n of peds)if(!n.cop&&Math.hypot(n.x-x,n.z-z)<14)n.flee=Math.max(n.flee,4);toast('Smoke bomb: police lose sight of you inside the cloud')}
const SMOKE_T=16,SMOKE_R=8.5;
function inSmoke(x,z){for(const s of smokes)if(s.on&&s.t<SMOKE_T-1.5&&s.t>.6&&Math.hypot(s.x-x,s.z-z)<SMOKE_R)return true;return false}
function smokeBlocks(a,b){if(!smokes.some(s=>s.on))return false;const n=Math.max(2,Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/4));for(let i=0;i<=n;i++){if(inSmoke(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n))return true}return false}
// ----- per-frame -----
const _m4=new T.Matrix4(),_xq=new T.Quaternion(),_xs=new T.Vector3(1,1,1),_xp=new T.Vector3();
function updateWeapons(dt){if(!wReady)return;wCool-=dt;wAim-=dt;wRecoil=Math.max(0,wRecoil-dt);
 if(wReload>0){wReload-=dt;if(wReload<=0){const k=wsel(),W=WEAP[k];if(W){const need=W.mag-S.inv.mag[k],take=Math.min(need,S.inv.ammo[k]);S.inv.mag[k]+=take;S.inv.ammo[k]-=take;wSig='';drawWBar()}}}
 if(wThrow>0){wThrow-=dt;if(wPending&&wThrow<.3)releaseThrow()}
 if(state==='play'&&!pl.veh){const k=wsel();if(WEAP[k]&&WEAP[k].auto&&(held.punch||keys.KeyJ))fireGun(k);if(!owned(k)){S.sel='fist';wSig=''}}
 if(muzzle.userData.t>0){muzzle.userData.t-=dt;if(muzzle.userData.t<=0)muzzle.visible=false}
 for(const p of projs){if(!p.on)continue;p.t-=dt;p.vy-=18*dt;let nx=p.x+p.vx*dt,ny=p.y+p.vy*dt,nz=p.z+p.vz*dt;
  for(const c of near(nx,nz))if(c.h>ny&&ny>=(c.y0||0)&&nx>c.x0&&nx<c.x1&&nz>c.z0&&nz<c.z1){if(p.x<=c.x0||p.x>=c.x1)p.vx*=-.35;else p.vz*=-.35;nx=p.x;nz=p.z;break}
  const g=groundH(nx,nz,ny);let landed=false;if(ny<g+.05){ny=g+.05;if(Math.abs(p.vy)>2){p.vy*=-.38;p.vx*=.6;p.vz*=.6;beep(260,.04,'triangle',.04)}else{p.vy=0;p.vx*=.85;p.vz*=.85}landed=true}
  p.x=nx;p.y=ny;p.z=nz;p.m.position.set(p.x,p.y,p.z);p.m.rotation.x+=dt*9;
  if(p.k==='smoke'&&(landed&&p.t<1.1||p.t<=0)){p.on=false;p.m.visible=false;startSmoke(p.x,p.z)}
  else if(p.k==='grenade'&&p.t<=0){p.on=false;p.m.visible=false;boom(p.x,p.y,p.z)}}
 for(const b of boomFx){if(!b.on)continue;b.t+=dt;const k=b.t/.7;if(k>=1){b.on=false;b.m.visible=b.r.visible=false;continue}b.m.scale.setScalar(.6+k*5.5);b.m.material.opacity=(1-k)*(1-k)*.8;b.r.scale.setScalar(1+k*13);b.r.material.opacity=(1-k)*.7}
 for(const s of smokes){if(!s.on)continue;s.t+=dt;if(s.t>SMOKE_T){s.on=false;s.im.visible=false;continue}const grow=Math.min(1,s.t/2.5),fade=s.t>SMOKE_T-4?(SMOKE_T-s.t)/4:1;s.im.material.opacity=.62*fade*Math.min(1,s.t/.6);
  s.puffs.forEach((q,i)=>{const sz=q.sz*(.4+grow*.9)*(1+Math.sin(s.t*.6+q.ph)*.06);_xp.set(s.x+q.ox*(.4+grow),q.oy+Math.min(s.t,6)*q.vy*.5+sz*.25,s.z+q.oz*(.4+grow));_xs.set(sz,sz,1);_m4.compose(_xp,camera.quaternion,_xs);s.im.setMatrixAt(i,_m4)});s.im.instanceMatrix.needsUpdate=true}
 // inside smoke the player is hard to find: heat falls faster
 if(wanted&&!pl.veh&&inSmoke(pl.x,pl.z))heat=Math.max(0,heat-dt*6)}
// ----- Rohit's hand: gun / grenade follows the hand bone but points where Rohit faces -----
const _hq=new T.Quaternion(),_hw=new T.Vector3(),_off=new T.Vector3(),_vs=new T.Vector3(),_hp=new T.Vector3(),_gq=new T.Quaternion();
function heroPose(air){const k=wsel();hero.userData.ph=wThrow;if(FB.kickT>0&&!pl.veh){hero.userData.kp=1-FB.kickT/.55;return'kick'}if(pl.punch>0)return'punch';if(air)return'air';if(pl.veh)return null;
 if(wThrow>0)return'throw';if(wReload>0)return'reload';if(k==='pistol')return wAim>0?'aim1':'low1';if(k==='rifle')return wAim>0?'aim2':'low2';if((k==='grenade'||k==='smoke')&&wAim>0)return'hold';return null}
function heroGear(){if(!hero)return;buildGunMeshes();const k=wsel(),hand=hero.userData.bones&&hero.userData.bones.RightHand;const want=!pl.veh&&hero.visible&&hand?(gunMesh[k]||((k==='grenade')?grenMesh:(k==='smoke')?smokeCan:null)):null;
 for(const o of[gunMesh.pistol,gunMesh.rifle,grenMesh,smokeCan])if(o&&o!==want&&o.parent){o.parent.remove(o)}
 if(!want)return;if(want.parent!==hand)hand.add(want);
 if(wThrow>0&&wPending===null&&(k==='grenade'||k==='smoke')&&wThrow<.3){want.visible=false}else want.visible=true;
 hero.updateWorldMatrix(true,true);hand.getWorldQuaternion(_hq);hand.getWorldScale(_vs);const sc=1/(_vs.x||1);want.scale.setScalar(sc);
 const recoil=wRecoil*.35;_gq.copy(hero.quaternion);if(k==='pistol'||k==='rifle'){const pit=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-recoil*1.4);_gq.multiply(pit)}
 want.quaternion.copy(_hq.invert().multiply(_gq));
 hand.getWorldPosition(_hw);const fw=new T.Vector3(0,0,k==='rifle'?.02:.0).applyQuaternion(hero.quaternion);_off.set(0,k==='pistol'||k==='rifle'?-.02:.0,0).add(fw);_off.y+=0;hand.worldToLocal(_hp.copy(_hw).add(_off));want.position.copy(_hp)}

// ---------- RTA football stadium, the match ball and DAKSH ----------
// The stadium is one city cell. The pitch runs east-west. The players' tunnel and changing rooms are at the south end (+z).
const STD={x:-760,z:-280,PX:52.5,PZ:34,HX:58.5,HZ:40,NL:22,NE:14,RD:.85,RS:.3,R0:.3,TW:4.5,RW:21.5,HC:3.2,HR:11};
STD.DL=STD.NL*STD.RD;STD.DE=STD.NE*STD.RD;
const stdRow=i=>STD.R0+i*STD.RS;
let crowd=null;const CR={};
const SB={cv:null,tx:null,mat:null,key:''};

function stadiumMats(){if(MAT.net)return;
 const t=new T.CanvasTexture(canvas(64,64,(g,w,h)=>{g.strokeStyle='rgba(255,255,255,.95)';g.lineWidth=4;g.strokeRect(0,0,w,h)}));t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;
 MAT.net=std({map:t,transparent:true,alphaTest:.3,side:T.DoubleSide,roughness:1,vertexColors:true})}

function sbInit(){if(SB.cv)return;SB.cv=document.createElement('canvas');SB.cv.width=1024;SB.cv.height=384;SB.tx=new T.CanvasTexture(SB.cv);SB.tx.colorSpace=T.SRGBColorSpace;SB.mat=new T.MeshBasicMaterial({map:SB.tx,toneMapped:false,fog:false});sbDraw(true)}
function sbDraw(force){const m=Math.floor(FB.clock/60),s=Math.floor(FB.clock%60),key=FB.score+'|'+m+':'+s;if(!force&&key===SB.key)return;SB.key=key;
 const g=SB.cv.getContext('2d'),W=1024,H=384;g.fillStyle='#07090c';g.fillRect(0,0,W,H);g.fillStyle='#16202c';g.fillRect(0,0,W,70);
 g.textAlign='center';g.textBaseline='middle';g.fillStyle='#ffb52e';g.font='900 46px sans-serif';g.fillText('DAKSH FOOTBALL STADIUM',W/2,36);
 g.fillStyle='#e8eef5';g.font='800 44px sans-serif';g.fillText('ROHIT XI',200,130);g.fillText('DAKSH FC',824,130);
 g.fillStyle='#ffd23a';g.font='900 170px sans-serif';g.fillText(String(FB.score[0]),300,250);g.fillText(String(FB.score[1]),724,250);g.fillStyle='#ffffff';g.font='900 120px sans-serif';g.fillText(':',W/2,240);
 g.fillStyle='#6fe08a';g.font='800 56px monospace';g.fillText(String(m).padStart(2,'0')+':'+String(s).padStart(2,'0'),W/2,340);SB.tx.needsUpdate=true}

function stadiumGoal(cx,cz,gx,dir){const W=3.66,H=2.44,D=2.4;
 for(const s of[-1,1]){mbox('paint',gx,H/2,cz+s*W,.12,H,.12,0xffffff);mbox('paint',gx+dir*D,H/2-.2,cz+s*W,.07,H-.4,.07,0xdddddd)}
 mbox('paint',gx,H,cz,.12,.12,2*W+.12,0xffffff);mbox('paint',gx+dir*D,H-.4,cz,.07,.07,2*W,0xdddddd);
 const net=(w,h)=>{const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/.22,uv.getY(i)*h/.22);return g};
 {const g=net(2*W,H-.4);g.rotateY(Math.PI/2);mgeo('net',g,gx+dir*D,(H-.4)/2,cz,0xffffff);g.dispose()}
 for(const s of[-1,1]){const g=net(D,H-.2);mgeo('net',g,gx+dir*D/2,(H-.2)/2,cz+s*W,0xffffff);g.dispose()}
 {const g=net(D,2*W);g.rotateX(-Math.PI/2);mgeo('net',g,gx+dir*D/2,H-.15,cz,0xffffff);g.dispose()}}

BUILD.stadium=function(c){const{PX,PZ,HX,HZ,NL,NE,RD,DL,DE,TW,RW,HC,HR}=STD,cx=c.x,cz=c.z;stadiumMats();
 // lawn and paved plaza around the bowl
 ground('grass',cx,cz,c.w,c.d,.07,0xc8dcb4,5);ground('paver',cx,cz,2*(HX+DE)+14,2*(HZ+DL)+14,.08,0xc0b8aa,4);
 ground('paver',cx,cz+HZ+DL+16,16,22,.09,0xcfc6b2,4);
 // pitch: mown stripes, lines, goals
 const ns=15,sw=2*HX/ns;for(let k=0;k<ns;k++)ground('grass',cx-HX+sw*(k+.5),cz,sw,2*HZ,.1,k%2?0xb2e29a:0xd6ffbc,4);
 const L=(x,z,w,d)=>ground('paint',cx+x,cz+z,w,d,.13,0xffffff,4),lw=.14;
 L(0,-PZ,2*PX+lw,lw);L(0,PZ,2*PX+lw,lw);L(-PX,0,lw,2*PZ);L(PX,0,lw,2*PZ);L(0,0,lw,2*PZ);
 const disc=(x,z,r)=>{const g=new T.CircleGeometry(r,14);g.rotateX(-Math.PI/2);mgeo('paint',g,cx+x,.135,cz+z,0xffffff);g.dispose()};
 const arc=(x,z,r,a0,len)=>{const g=new T.RingGeometry(r-.07,r+.07,44,1,a0,len);g.rotateX(-Math.PI/2);mgeo('paint',g,cx+x,.135,cz+z,0xffffff);g.dispose()};
 arc(0,0,9.15,0,Math.PI*2);disc(0,0,.25);
 for(const s of[-1,1]){L(s*(PX-8.25),-20.16,16.5,lw);L(s*(PX-8.25),20.16,16.5,lw);L(s*(PX-16.5),0,lw,40.32);L(s*(PX-2.75),-9.16,5.5,lw);L(s*(PX-2.75),9.16,5.5,lw);L(s*(PX-5.5),0,lw,18.32);disc(s*(PX-11),0,.25);arc(s*(PX-11),0,9.15,(s>0?Math.PI:0)-.93,1.86);stadiumGoal(cx,cz,cx+s*PX,s)}
 MAPC(cx,cz,2*HX,2*HZ,'#58a050');
 // ----- stands -----
 const wr=(side,a,b,v0,v1)=>side==='N'?{x:cx+(a+b)/2,z:cz-HZ-(v0+v1)/2,w:b-a,d:v1-v0}:side==='S'?{x:cx+(a+b)/2,z:cz+HZ+(v0+v1)/2,w:b-a,d:v1-v0}:side==='W'?{x:cx-HX-(v0+v1)/2,z:cz+(a+b)/2,w:v1-v0,d:b-a}:{x:cx+HX+(v0+v1)/2,z:cz+(a+b)/2,w:v1-v0,d:b-a};
 const spec=[];const seatCol=(bi,i)=>((((bi+(i>>2))%5)+5)%5===0)?0xf1f1f1:(bi%7===3?0xc4262e:0x1d3f8a);
 const stand=(side,u0,u1,rows)=>{const ry=side==='N'?0:side==='S'?Math.PI:side==='W'?Math.PI/2:-Math.PI/2;
  for(let i=0;i<rows;i++){const v0=i*RD,v1=v0+RD,h=stdRow(i);let segs=[[u0,u1,0]];
   if(side==='S')segs=i<HR?[[u0,-TW,0],[TW,u1,0]]:[[u0,-RW,0],[-RW,RW,HC],[RW,u1,0]];
   for(const[a,b,y0]of segs){if(b-a<.01)continue;const r=wr(side,a,b,v0,v1);solid(r.x,r.z,r.w,r.d,h,y0);mbox('concrete',r.x,(y0+h)/2,r.z,r.w,h-y0,r.d,0xcfcac0,{tile:[r.w/5,(h-y0)/2],bottom:y0>0});
    for(let u=Math.floor(a/6)*6;u<b;u+=6){const ua=Math.max(a,u),ub=Math.min(b,u+6);if(ub-ua<.5)continue;const bi=Math.round(u/6),q=wr(side,ua,ub,v0+RD*.3,v1);ground('plain',q.x,q.z,q.w,q.d,h+.012,seatCol(bi,i),3);
     // seated spectators on some of the blocks
     if(i>0&&(Math.abs(bi*7+i*3+(side==='N'?1:side==='S'?2:3))%5<3)){const n=Math.floor((ub-ua)/.62);for(let k=0;k<n;k++){if(rnd()<.2)continue;const uu=ua+(k+.5)*.62,p=wr(side,uu,uu,v0+RD*.55,v0+RD*.55);spec.push([p.x,h+.012,p.z,ry,rnd()])}}}}}};
 stand('N',-HX-DE,HX+DE,NL);stand('S',-HX-DE,HX+DE,NL);stand('W',-HZ,HZ,NE);stand('E',-HZ,HZ,NE);
 // roofs over the long stands and the columns behind them
 for(const s of[-1,1]){const len=DL-DL*.25+1,ym=10.6,g=new T.BoxGeometry(2*HX,.32,len/Math.cos(.17));g.rotateX(s>0?-.17:.17);mgeo('concrete',g,cx,ym,cz+s*(HZ+DL*.25+len/2),0xf2f2ee);g.dispose();
  for(let u=-56;u<=56;u+=14){if(s>0&&u===0)continue;mbox('steel',cx+u,6.4,cz+s*(HZ+DL+.5),.7,12.8,.7,0xb8bec4);solid(cx+u,cz+s*(HZ+DL+.5),.8,.8,12.8)}}
 // players' tunnel, changing rooms
 const zA=HZ+HR*RD,zB=HZ+DL;       // hollow zone
 const wall=(x,z,w,d)=>{solid(x,z,w,d,HC);mbox('concrete',x,HC/2,z,w,HC,d,0xe8e4da,{tile:[Math.max(w,d)/3,1]})};
 wall(cx-(RW+TW)/2,zB-.25,RW-TW,.5);wall(cx+(RW+TW)/2,zB-.25,RW-TW,.5);
 for(const s of[-1,1]){const x=cx+s*(TW+.25),za=zA,zb=zB-.5,dz0=zA+(zb-zA)/2-.9,dz1=dz0+1.8;wall(x,(za+dz0)/2,.5,dz0-za);wall(x,(dz1+zb)/2,.5,zb-dz1)}
 ground('concrete',cx,(zA+zB)/2,2*TW,zB-HZ,.12,0xb4b0a8,3);
 for(const s of[-1,1]){const x0=cx+s*(TW+.5),xc=cx+s*(TW+.5+(RW-TW-.5)/2),w=RW-TW-.5,zc=(zA+zB-.5)/2;ground('plain',xc,zc,w,zB-.5-zA,.12,0x9aa4a8,3);
  for(let k=0;k<8;k++){mbox('steel',cx+s*(TW+1.5+k*1.6),1.05,zB-1.1,1.25,2.1,.6,[0x3a5a8a,0x6a7a8a,0x2a4a6a][k%3]);}
  solid(xc,zB-1.1,w-.4,.6,2.1);for(const zz of[zA+1.6,zA+5.6]){mbox('plain',xc,.22,zz,w*.55,.45,.5,0x8a6a44);solid(xc,zz,w*.55,.5,.45)}
  mbox('glow',xc,HC-.06,zc,w*.7,.05,.5,0xffffff);mbox('glow',xc,HC-.06,zc-2.6,w*.7,.05,.5,0xffffff);
  sign(cx+s*(TW-.12),2.7,(zA+zB-.5)/2,3.0,.7,s<0?'HOME CHANGING ROOM':'AWAY CHANGING ROOM',s<0?'#7a1a1a':'#1a3a7a','#fff',s<0?Math.PI/2:-Math.PI/2);
  sign(cx+s*(RW-.3),1.9,zc,5,1.2,s<0?'HOME · TACTICS':'AWAY · TACTICS','#16402a','#ffe28a',s<0?Math.PI/2:-Math.PI/2)}
 sign(cx,4.9,cz+HZ+DL+.08,12,1.8,'DAKSH FOOTBALL STADIUM','#102a5a','#fff');
 for(const s of[-1,1]){sign(cx+s*30,4.4,cz+HZ+DL+.08,14,1.6,'ROHIT THEFT AUTO · LIVE','#7a1a1a','#fff');sign(cx+s*30,4.4,cz-HZ-DL-.08,14,1.6,'DELHI FOOTBALL ARENA','#0f5a34','#fff',Math.PI);sign(cx+s*(HX+DE+.08),2.4,cz,12,1.3,'RTA STADIUM','#102a5a','#fff',s*Math.PI/2)}
 // advertising boards (solid, with gaps for the tunnel and to walk from the pitch to the stands)
 const ads=['RTA SPORTS','KISMAT COLA','NAMASTE TELECOM','DELHI ELECTRICALS','LOTUS TEA','SHARMA GARAGE'],adc=['#0d3b66','#b3261e','#41206b','#12513a','#7a4a10','#1b4a8a'];let ai=0;
 for(let x=-48;x<=48;x+=12){for(const s of[-1,1]){if(s>0&&Math.abs(x)<9)continue;if(s<0&&Math.abs(x)<1)continue;const k=ai++%6;sign(cx+x,.6,cz+s*(HZ-.6),11.2,1,ads[k],adc[k],'#fff',s>0?Math.PI:0);solid(cx+x,cz+s*(HZ-.6),11.2,.3,1)}}
 for(let z=-30;z<=30;z+=12){for(const s of[-1,1]){if(Math.abs(z)<7)continue;const k=ai++%6;sign(cx+s*(HX-.6),.6,cz+z,11.2,1,ads[k],adc[k],'#fff',s>0?-Math.PI/2:Math.PI/2);solid(cx+s*(HX-.6),cz+z,.3,11.2,1)}}
 // floodlight masts at the four corners
 for(const sx of[-1,1])for(const sz of[-1,1]){const mx=cx+sx*(HX+DE+5),mz=cz+sz*(HZ+DL+5);mbox('steel',mx,17,mz,.9,34,.9,0xb4bac0);solid(mx,mz,1.2,1.2,34);
  const ry=Math.atan2(-sx,-sz);mbox('steel',mx-Math.sin(ry)*.5,34,mz-Math.cos(ry)*.5,9.4,6.4,.5,0x5a6066,{ry});
  for(let a=-1;a<=1;a++)for(let b=0;b<3;b++){const cs=Math.cos(ry),sn=Math.sin(ry);mbox('glow',mx+a*3*cs+Math.sin(ry)*.05,32.2+b*2.1,mz-a*3*sn+Math.cos(ry)*.05,2.5,1.7,.12,0xfff4d8,{ry})}
  if(!NOCOL)lamps.push([cx+sx*34,17,cz+sz*17])}
 // scoreboards over the two end stands
 if(!NOGEO){sbInit();for(const s of[-1,1]){const bx=cx+s*(HX+DE-1.2),by=stdRow(NE-1)+6.2;const m=new T.Mesh(new T.PlaneGeometry(16,6),SB.mat);m.position.set(bx,by,cz);m.rotation.y=-s*Math.PI/2;signParent.add(m);
  mbox('steel',bx+s*.35,by,cz,.5,6.5,16.5,0x22262c);const hh=by-3-stdRow(NE-1);for(const z of[-6,6])mbox('steel',bx+s*.35,stdRow(NE-1)+hh/2,cz+z,.6,hh,.6,0x7a8088)}}
 // trees and hedges on the plaza
 for(let k=0;k<26;k++){const a=k/26*Math.PI*2,x=cx+Math.cos(a)*(HX+DE+12),z=cz+Math.sin(a)*(HZ+DL+9);if(Math.abs(x-cx)<12&&z>cz)continue;rnd()<.7?tree(x,z,R(.9,1.3)):palm(x,z)}
 // spectators: two instanced meshes (bodies and heads), thinned by graphics quality
 if(!NOGEO&&spec.length)buildCrowd(spec)};

function buildCrowd(spec){const n=spec.length;spec.sort((a,b)=>a[4]-b[4]);
 if(!CR.tg){const tg=new T.CylinderGeometry(.19,.16,.5,6);tg.translate(0,.3,0);tg.scale(1,1,.72);CR.tg=tg;const hg=new T.IcosahedronGeometry(.115,0);hg.translate(0,.74,0);CR.hg=hg;CR.tm=std({color:0xffffff,roughness:.85});CR.hm=std({color:0xffffff,roughness:.7})}
 const tm=new T.InstancedMesh(CR.tg,CR.tm,n),hm=new T.InstancedMesh(CR.hg,CR.hm,n),M=new T.Matrix4(),C=new T.Color(),sh=[0x1d3f8a,0xf1f1f1,0xc4262e,0x1d3f8a,0xe8c02a,0x2a8a4a,0xf1f1f1,0x1d3f8a],sk=[0xf0d2bc,0xd9a888,0xb88c6c,0x8a6446,0xe8c4a8];
 for(let i=0;i<n;i++){const s=spec[i];const a=Math.cos(s[3]),b=Math.sin(s[3]);M.set(a,0,b,s[0],0,1,0,s[1],-b,0,a,s[2],0,0,0,1);tm.setMatrixAt(i,M);hm.setMatrixAt(i,M);C.set(sh[(s[4]*977|0)%sh.length]);tm.setColorAt(i,C);C.set(sk[(s[4]*431|0)%sk.length]);hm.setColorAt(i,C)}
 tm.castShadow=hm.castShadow=false;tm.frustumCulled=hm.frustumCulled=false;signParent.add(tm);signParent.add(hm);crowd={tm,hm,spec,n,M,cheerDone:true,cnt:-1}}
function stadiumDrop(){crowd=null}
function updateCrowd(dt){if(!crowd||!crowd.tm.parent)return;const cnt=Math.floor(crowd.n*[.22,.4,.65,1][opts.q]);if(cnt!==crowd.cnt){crowd.cnt=cnt;crowd.tm.count=crowd.hm.count=cnt}
 const{M,spec}=crowd;if(FB.cheer>0){crowd.cheerDone=false;const t=time*7,amp=Math.min(1,FB.cheer)*.28;for(let i=frameNo&1;i<cnt;i+=2){const s=spec[i],a=Math.cos(s[3]),b=Math.sin(s[3]),y=s[1]+Math.abs(Math.sin(t+s[4]*40))*amp;M.set(a,0,b,s[0],0,1,0,y,-b,0,a,s[2],0,0,0,1);crowd.tm.setMatrixAt(i,M);crowd.hm.setMatrixAt(i,M)}crowd.tm.instanceMatrix.needsUpdate=crowd.hm.instanceMatrix.needsUpdate=true}
 else if(!crowd.cheerDone){crowd.cheerDone=true;for(let i=0;i<crowd.n;i++){const s=spec[i],a=Math.cos(s[3]),b=Math.sin(s[3]);M.set(a,0,b,s[0],0,1,0,s[1],-b,0,a,s[2],0,0,0,1);crowd.tm.setMatrixAt(i,M);crowd.hm.setMatrixAt(i,M)}crowd.tm.instanceMatrix.needsUpdate=crowd.hm.instanceMatrix.needsUpdate=true}}

// ================= football: ball, DAKSH, match =================
const FB={R:.15,x:STD.x,y:.25,z:STD.z,vx:0,vy:0,vz:0,mesh:null,score:[0,0],clock:0,started:false,goalT:0,cheer:0,mode:'pass',pend:[],near:false,kickT:0,lastTouch:'',talkI:0};
const DK={g:null,label:null,x:STD.x-10,z:STD.z+9,a:0,st:'idle',t:0,kp:0,cool:0,sp:0,launched:false,talking:false};
const DK_LINES=['I train on this pitch every morning, Rohit. Red number 7. You know the style.','Pressure is a privilege. The city has its racing and its robberies. I have this.','Try a pass. Walk up to the ball and tap Kick, aim at my feet.','Want to see a proper shot? Ask me for shooting practice.','Left foot, right foot, head, it does not matter. Just keep your eyes on the ball.','Goals are scored in the mind first. Then in the net.'];
const dkHome=()=>({x:STD.x-8,z:STD.z+6});
function fbReset(){FB.score=[0,0];FB.clock=0;FB.started=false;FB.goalT=0;FB.cheer=0;FB.mode='pass';FB.pend.length=0;FB.vx=FB.vy=FB.vz=0;FB.x=STD.x;FB.z=STD.z;FB.y=.25;FB.kickT=0;const h=dkHome();DK.x=h.x;DK.z=h.z;DK.a=Math.PI/2;DK.st='idle';DK.talking=false;DK.cool=0;DK.sp=0;if(SB.cv)sbDraw(true);if(FB.mesh)FB.mesh.position.set(FB.x,FB.y,FB.z)}
function ballInit(){if(FB.mesh)return;const c=canvas(256,128,(g,w,h)=>{g.fillStyle='#f6f6f2';g.fillRect(0,0,w,h);g.fillStyle='#16181c';for(let i=0;i<8;i++)for(let j=0;j<3;j++){const x=(i+(j%2)*.5)*32+16,y=j*44+22;g.beginPath();for(let k=0;k<6;k++){const a=k/6*6.2832;g.lineTo(x+Math.cos(a)*11,y+Math.sin(a)*11)}g.closePath();g.fill()}});
 const t=tex(c);FB.mesh=new T.Mesh(new T.SphereGeometry(FB.R,22,16),std({map:t,roughness:.45}));FB.mesh.castShadow=true;scene3.add(FB.mesh);FB.mesh.position.set(FB.x,FB.y,FB.z)}

// ----- DAKSH: the Rohit character rig, re-dressed in a red number-7 football kit -----
function boneScore(m,re){const sk=m.skeleton,gi=m.geometry.attributes.skinIndex,gw=m.geometry.attributes.skinWeight,ok=sk.bones.map(b=>re.test(b.name)),out=new Float32Array(gi.count);for(let i=0;i<gi.count;i++){let s=0;for(let k=0;k<4;k++)if(ok[gi.getComponent(i,k)])s+=gw.getComponent(i,k);out[i]=s}return out}
function subGeo(src,list){const g=new T.BufferGeometry();for(const k in src.attributes)g.setAttribute(k,src.attributes[k]);g.setIndex(list);return g}
function splitTris(geo,sc,thr,extra){const ix=geo.index.array,keep=[],cut=[];for(let i=0;i<ix.length;i+=3){const a=ix[i],b=ix[i+1],c=ix[i+2],s=(sc[a]+sc[b]+sc[c])/3;(s>thr&&(!extra||extra(a,b,c))?cut:keep).push(a,b,c)}return[keep,cut]}
function dakDecal(txt,w,h,y,zBack,bone,mesh,flip){const c=canvas(txt==='7'?256:512,txt==='7'?256:128,(g,W,H)=>{g.textAlign='center';g.textBaseline='middle';g.font=(txt==='7'?'900 236px':'900 96px')+' Impact, "Arial Black", sans-serif';g.lineJoin='round';g.lineWidth=txt==='7'?16:12;g.strokeStyle='#0b4a2a';g.strokeText(txt,W/2,H/2+6);g.fillStyle='#f6cf45';g.fillText(txt,W/2,H/2+6)});
 const m=new T.Mesh(new T.PlaneGeometry(w,h),std({map:tex(c),transparent:true,alphaTest:.15,roughness:.6,polygonOffset:true,polygonOffsetFactor:-3,side:T.DoubleSide}));
 const want=new T.Matrix4().compose(new T.Vector3(0,y,zBack),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),flip?Math.PI:0),new T.Vector3(1,1,1));
 const idx=mesh.skeleton.bones.indexOf(bone),loc=mesh.skeleton.boneInverses[idx].clone().multiply(mesh.bindMatrix).multiply(want);loc.decompose(m.position,m.quaternion,m.scale);m.matrixAutoUpdate=true;m.castShadow=false;bone.add(m);return m}
function makeDaksh(){const look={top:0xc41230,bottom:0x0e5a34,skin:0xdcae8a,hat:false,noBeard:true,hair:0x120d0a,shadow:true},g=personModel(look),root=g.userData.root,meshes=[];root.traverse(o=>{if(o.isSkinnedMesh)meshes.push(o)});
 g.userData.parts=[];let bodyMat=null;for(const o of meshes)if(/Body/.test(o.name))bodyMat=o.material;
 const kit=std({color:0xc41230,roughness:.62}),shorts=std({color:0x0e5a34,roughness:.6}),boots=std({color:0x15171b,roughness:.4,metalness:.2}),sock=std({color:0xc41230,roughness:.85});
 for(const o of meshes){const n=o.name,geo=o.geometry,add=(geom,mat)=>{const m=new T.SkinnedMesh(geom,mat);m.bind(o.skeleton,o.bindMatrix);m.frustumCulled=false;m.castShadow=true;o.parent.add(m);return m};
  if(/Outfit_Top/.test(n)){const[k0,cut]=splitTris(geo,boneScore(o,/ForeArm|Hand/),.5),pp=geo.attributes.position,keep=[];for(let i=0;i<k0.length;i+=3){const y=(pp.getY(k0[i])+pp.getY(k0[i+1])+pp.getY(k0[i+2]))/3;if(y>.93)keep.push(k0[i],k0[i+1],k0[i+2])}
   const tg=subGeo(geo,keep);tg.deleteAttribute('tangent');tg.setAttribute('normal',geo.attributes.normal.clone());tg.computeVertexNormals();o.geometry=tg;o.material=kit;if(cut.length)add(subGeo(geo,cut),bodyMat||o.material);
   // number and name on the back of the shirt
   const pos=geo.attributes.position;let zb=1e9;for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i);if(Math.abs(x)<.1&&y>1.1&&y<1.3)zb=Math.min(zb,pos.getZ(i))}if(zb>1e8)zb=-.13;
   const bone=o.skeleton.bones.find(b=>b.name==='Spine2')||o.skeleton.bones.find(b=>b.name==='Spine1');if(bone){dakDecal('7',.32,.32,1.15,zb-.006,bone,o,true);dakDecal('DAKSH',.34,.085,1.38,zb-.006,bone,o,true)}}
  else if(/Outfit_Bottom/.test(n)){const ix=geo.index.array,pb=geo.attributes.position,keep=[];for(let i=0;i<ix.length;i+=3){const y=(pb.getY(ix[i])+pb.getY(ix[i+1])+pb.getY(ix[i+2]))/3;if(y>.55)keep.push(ix[i],ix[i+1],ix[i+2])}o.geometry=subGeo(geo,keep);o.material=shorts}
  else if(/Footwear/.test(n))o.material=boots;
  else if(/Body/.test(n)){const sc=boneScore(o,/^(Left|Right)(Leg|Foot|ToeBase|Toe_End)$/),pos=geo.attributes.position,nor=geo.attributes.normal,[,cut]=splitTris(geo,sc,.55,(a,b,c)=>{const y=(pos.getY(a)+pos.getY(b)+pos.getY(c))/3;return y>.1&&y<.4});
   if(cut.length){const pa=pos.clone();for(let i=0;i<pa.count;i++)pa.setXYZ(i,pos.getX(i)+nor.getX(i)*.007,pos.getY(i)+nor.getY(i)*.007,pos.getZ(i)+nor.getZ(i)*.007);const sg=subGeo(geo,cut);sg.setAttribute('position',pa);add(sg,sock)}}}
 // name above the head
 const lc=canvas(256,72,(c,W,H)=>{c.textAlign='center';c.textBaseline='middle';c.font='900 52px sans-serif';c.lineWidth=9;c.strokeStyle='rgba(0,0,0,.85)';c.strokeText('DAKSH',W/2,H/2+2);c.fillStyle='#ffe066';c.fillText('DAKSH',W/2,H/2+2)});
 const sp=new T.Sprite(new T.SpriteMaterial({map:tex(lc),transparent:true,fog:false,depthWrite:false}));sp.scale.set(1.25,.35,1);sp.position.set(0,2.2,0);g.add(sp);DK.label=sp;
 g.userData.kp=0;return g}
function dakInit(){if(DK.g||!MODELS.rohit)return;try{DK.g=makeDaksh();scene3.add(DK.g);DK.g.position.set(DK.x,.1,DK.z)}catch(e){DK.g=null;DK.failed=true;console.error('Daksh failed',e)}}

// ----- ball physics -----
function fbPost(px,pz,ph){const dx=FB.x-px,dz=FB.z-pz,d=Math.hypot(dx,dz),r=FB.R+.07;if(d<r&&FB.y<ph+FB.R&&d>.001){const nx=dx/d,nz=dz/d,vn=FB.vx*nx+FB.vz*nz;if(vn<0){FB.vx-=1.7*vn*nx;FB.vz-=1.7*vn*nz}FB.x=px+nx*r;FB.z=pz+nz*r;beep(520,.05,'triangle',.12)}}
function ballStep(dt){const B=FB,R=B.R,gy=.1+R,C=STD;
 B.vy-=9.8*dt;B.x+=B.vx*dt;B.y+=B.vy*dt;B.z+=B.vz*dt;
 if(B.y<gy){B.y=gy;if(B.vy<-1.4){B.vy=-B.vy*.58;B.vx*=.93;B.vz*=.93}else B.vy=0}
 const h=Math.hypot(B.vx,B.vz);if(h>0){const on=B.y<=gy+.01,nh=Math.max(0,h-(on?2.1+.3*h:.05*h)*dt);B.vx*=nh/h;B.vz*=nh/h}
 let lx=B.x-C.x,lz=B.z-C.z;const gs=Math.sign(lx||1),inMouth=Math.abs(lz)<3.66+.1&&B.y<2.6;
 // crossbar and posts
 for(const s of[-1,1]){const gx=C.x+s*C.PX;for(const p of[-1,1])fbPost(gx,C.z+p*3.66,2.44);if(Math.abs(B.x-gx)<R+.07&&Math.abs(lz)<3.66&&Math.abs(B.y-2.44)<R+.07){if(B.y>2.44)B.vy=Math.abs(B.vy)*.6+.5;else B.vy=-Math.abs(B.vy)*.6;B.vx*=-.6;B.x=gx+(B.x>gx?1:-1)*(R+.08);beep(480,.06,'triangle',.14)}}
 if(Math.abs(lx)>C.PX&&inMouth){if(Math.abs(lx)>C.PX+2.4-R){B.x=C.x+gs*(C.PX+2.4-R);B.vx*=-.2;B.vz*=.5}if(Math.abs(lz)>3.66-R&&Math.abs(lx)>C.PX+.2){B.z=C.z+Math.sign(lz)*(3.66-R);B.vz*=-.2}if(B.y>2.44-R&&Math.abs(lx)>C.PX+.2){B.y=2.44-R;B.vy=-Math.abs(B.vy)*.2}}
 else{const lim=C.HX-.8;if(Math.abs(lx)>lim){B.x=C.x+gs*lim;B.vx*=-.5}}
 if(Math.abs(lz)>C.HZ-.8){B.z=C.z+Math.sign(lz)*(C.HZ-.8);B.vz*=-.5}
 if(B.y>9){B.y=9;B.vy=-Math.abs(B.vy)}
 // goal
 if(!B.goalT&&Math.abs(lx)>C.PX+R*.6&&Math.abs(lz)<3.66-.05&&B.y<2.44-.05){const east=lx>0;B.score[east?0:1]++;B.goalT=4;B.cheer=4.5;toast('GOAL! '+(east?'Rohit XI':'Daksh FC')+'  '+B.score[0]+' - '+B.score[1]);noise(2.2,700,.5,'bandpass',.8);beep(660,.3,'triangle',.14,300);DK.st=east?'idle':'cheer';DK.t=0;sbDraw(true)}
 // spin the ball along its travel
 const sp=Math.hypot(B.vx,B.vz);if(sp>.05&&B.mesh){const ax=new T.Vector3(B.vz,0,-B.vx).normalize(),q=new T.Quaternion().setFromAxisAngle(ax,sp*dt/R);B.mesh.quaternion.premultiply(q)}
 if(B.mesh)B.mesh.position.set(B.x,B.y,B.z)}
function fbLaunch(by,dirx,dirz,speed,lift){const d=Math.hypot(dirx,dirz)||1;FB.vx=dirx/d*speed;FB.vz=dirz/d*speed;FB.vy=lift;FB.lastTouch=by;FB.started=true;beep(150,.07,'sine',.22,-80);noise(.07,500,.3)}
// a pass that arrives at walking pace
function fbPass(by,fx,fz,tx,tz){const dx=tx-fx,dz=tz-fz,d=Math.hypot(dx,dz);fbLaunch(by,dx,dz,Math.min(25,Math.sqrt(2*2.3*d+10)),d>26?Math.min(4.5,d*.12):0)}
function fbShoot(by,fx,fz,goalSide){const gx=STD.x+goalSide*STD.PX,tz=STD.z+(Math.random()-.5)*5.4;fbLaunch(by,gx-fx,tz-fz,24,1.2+Math.random()*2.6)}

// ----- the player's kick -----
const fbDist=()=>Math.hypot(FB.x-pl.x,FB.z-pl.z);
function fbCanKick(){return FB.mesh&&FB.near&&!pl.veh&&state==='play'&&fbDist()<2.3&&FB.y<1.2&&!FB.goalT}
function fbKickPlayer(){if(!fbCanKick()||FB.kickT>0)return false;FB.kickT=.55;pl.punch=0;FB.pend.push({t:.26,fn:()=>{
  let ang=pl.a;const bx=FB.x,bz=FB.z;
  const dd=DK.g&&Math.hypot(DK.x-bx,DK.z-bz),da=DK.g?Math.abs(angDiff(Math.atan2(DK.x-bx,DK.z-bz),pl.a)):9;
  if(DK.g&&da<.7&&dd>4&&dd<75){fbPass('rohit',bx,bz,DK.x,DK.z);return}
  // aim assist toward the nearer goal mouth in front of the player
  let best=null;for(const s of[-1,1]){const gx=STD.x+s*STD.PX,b=Math.atan2(gx-bx,STD.z-bz),da2=Math.abs(angDiff(b,ang)),dg=Math.hypot(gx-bx,STD.z-bz);if(da2<.55&&dg<62&&(!best||da2<best[0]))best=[da2,s]}
  if(best)fbShoot('rohit',bx,bz,best[1]);else fbLaunch('rohit',Math.sin(ang),Math.cos(ang),17,2.2)}});return true}
function fbNearAction(){if(!fbCanKick())return null;const bx=FB.x,bz=FB.z,dd=DK.g?Math.hypot(DK.x-bx,DK.z-bz):0,da=DK.g?Math.abs(angDiff(Math.atan2(DK.x-bx,DK.z-bz),pl.a)):9;
 return{label:DK.g&&da<.7&&dd>4&&dd<75?'Pass to Daksh':'Kick the ball',go:fbKickPlayer}}

// ----- dialog with Daksh -----
function openDak(){state='pause';clearInput();DK.talking=true;DK.st='talk';$('dak').hidden=false;dakSay(DK_LINES[FB.talkI++%DK_LINES.length]);drawDakBtns()}
function closeDak(){$('dak').hidden=true;DK.talking=false;if(DK.st==='talk')DK.st='idle';if(state==='pause'&&$('pause').hidden)state='play'}
function dakSay(t){$('dakText').textContent=t}
function drawDakBtns(){const L=$('dakList');L.innerHTML='';const mk=(t,fn)=>{const b=document.createElement('button');b.textContent=t;b.onclick=fn;L.appendChild(b)};
 mk('Talk',()=>dakSay(DK_LINES[FB.talkI++%DK_LINES.length]));
 mk(FB.mode==='pass'?'Playing: pass to Rohit (selected)':'Play football: pass to me',()=>{FB.mode='pass';dakSay('Good. I will pass to you. Kick it back with the Kick button.');drawDakBtns()});
 mk(FB.mode==='shoot'?'Shooting practice (selected)':'Shooting practice',()=>{FB.mode='shoot';dakSay('Watch this. I will keep shooting at the west goal.');drawDakBtns()});
 mk('Reset the ball and score',()=>{FB.score=[0,0];FB.clock=0;FB.started=false;FB.vx=FB.vy=FB.vz=0;FB.x=STD.x;FB.z=STD.z;FB.y=.25;FB.goalT=0;sbDraw(true);dakSay('Kick-off again.');})
 const m=document.createElement('p');m.className='small';m.textContent='Score: Rohit XI '+FB.score[0]+' - '+FB.score[1]+' Daksh FC';L.appendChild(m)}
function dakAction(){if(!DK.g||!DK.g.visible||pl.veh||DK.talking)return null;if(Math.hypot(DK.x-pl.x,DK.z-pl.z)<3.4)return{label:'Talk to Daksh',go:openDak};return null}
function footballAction(){return fbNearAction()||dakAction()}

// ----- Daksh behaviour -----
function dakStep(dt){const d=DK,B=FB,toB=Math.hypot(B.x-d.x,B.z-d.z),bs=Math.hypot(B.vx,B.vz);d.t+=dt;d.cool-=dt;let tx=d.x,tz=d.z,sp=0,face=null,pose=null;
 const h=dkHome();
 if(d.st==='talk'){face=Math.atan2(pl.x-d.x,pl.z-d.z)}
 else if(d.st==='cheer'){pose='cheer';face=Math.atan2(pl.x-d.x,pl.z-d.z);if(d.t>2.6){d.st='idle'}}
 else if(d.st==='idle'){const free=bs<3.2&&Math.hypot(B.x-pl.x,B.z-pl.z)>2.8&&!B.goalT&&toB<70;
  if(free&&d.cool<=0&&(Math.hypot(pl.x-STD.x,pl.z-STD.z)<80)){d.st='chase';d.t=0}
  else{const hd=Math.hypot(h.x-d.x,h.z-d.z);if(hd>2){tx=h.x;tz=h.z;sp=hd>12?5.4:1.9}else face=Math.atan2(B.x-d.x,B.z-d.z)}}
 if(d.st==='chase'){if(bs>9||B.goalT||Math.hypot(B.x-pl.x,B.z-pl.z)<1.8){d.st='idle'}
  else{const lead=Math.min(.6,toB/12);tx=B.x+B.vx*lead;tz=B.z+B.vz*lead;sp=toB>6?5.6:3.2;if(toB<1.05){d.st='kick';d.kp=0;d.launched=false;d.t=0;face=Math.atan2(B.x-d.x,B.z-d.z)}}}
 if(d.st==='kick'){sp=0;d.kp=Math.min(1,d.t/.55);pose='kick';if(!d.launched&&d.kp>=.5){d.launched=true;
   const px=pl.x+Math.sin(pl.a)*pl.spd*.5,pz=pl.z+Math.cos(pl.a)*pl.spd*.5,far=Math.hypot(pl.x-B.x,pl.z-B.z);
   if(FB.mode==='shoot'||far>70||pl.veh&&far>40)fbShoot('daksh',B.x,B.z,-1);else fbPass('daksh',B.x,B.z,px,pz)}
  if(d.t>.55+.7){d.st='idle';d.cool=1.2;d.kp=0}}
 // walk
 const dx=tx-d.x,dz=tz-d.z,dd=Math.hypot(dx,dz);
 if(sp>0&&dd>.05){const mv=Math.min(dd,sp*dt);d.x+=dx/dd*mv;d.z+=dz/dd*mv;face=Math.atan2(dx,dz)}else sp=0;
 d.x=clamp(d.x,STD.x-STD.HX+1.5,STD.x+STD.HX-1.5);d.z=clamp(d.z,STD.z-STD.HZ+1.5,STD.z+STD.HZ-1.5);
 if(face!==null)d.a+=angDiff(face,d.a)*Math.min(1,dt*9);d.sp+=(sp-d.sp)*Math.min(1,dt*8);
 if(!DK.g)return;DK.g.position.set(d.x,.1,d.z);DK.g.rotation.set(0,d.a,0);DK.g.userData.kp=d.kp;animate(DK.g,dt,d.sp,pose)}

// ----- per-frame update, called from update() -----
function updateStadium(dt){const C=STD,dc=Math.hypot(pl.x-C.x,pl.z-C.z);FB.near=dc<230;
 if(!FB.near){if(FB.mesh)FB.mesh.visible=false;if(DK.g)DK.g.visible=false;return}
 if(state!=='play')return;
 ballInit();dakInit();if(FB.mesh)FB.mesh.visible=true;if(DK.g)DK.g.visible=true;
 dt=Math.min(dt,.05);
 for(let i=FB.pend.length-1;i>=0;i--){const p=FB.pend[i];p.t-=dt;if(p.t<=0){FB.pend.splice(i,1);p.fn()}}
 if(FB.kickT>0)FB.kickT-=dt;
 // Rohit pushes the ball by walking or driving into it
 if(!pl.veh){const dx=FB.x-pl.x,dz=FB.z-pl.z,d=Math.hypot(dx,dz);if(d<.65&&FB.y<.8){const nx=dx/(d||1),nz=dz/(d||1),s=Math.max(.5,pl.spd);if(pl.spd>.3){const vx=Math.sin(pl.a)*s*1.2+nx*.8,vz=Math.cos(pl.a)*s*1.2+nz*.8;if(Math.hypot(vx,vz)>Math.hypot(FB.vx,FB.vz)){FB.vx=vx;FB.vz=vz;FB.started=true;FB.lastTouch='rohit'}}FB.x=pl.x+nx*.65;FB.z=pl.z+nz*.65}}
 else{const v=pl.veh,dx=FB.x-v.x,dz=FB.z-v.z,d=Math.hypot(dx,dz),r=v.T.l/2+.4;if(d<r&&FB.y<1.5&&Math.abs(v.spd)>.5){const nx=dx/(d||1),nz=dz/(d||1);FB.vx=v.vx*1.15+nx*3;FB.vz=v.vz*1.15+nz*3;FB.vy=Math.min(4,Math.abs(v.spd)*.15);FB.x=v.x+nx*r;FB.z=v.z+nz*r;FB.started=true}}
 if(FB.started&&!FB.goalT)FB.clock+=dt;
 if(FB.goalT>0){FB.goalT-=dt;if(FB.goalT<=0){FB.goalT=0;FB.vx=FB.vy=FB.vz=0;FB.x=C.x;FB.z=C.z;FB.y=.25;FB.started=false;if(DK.st==='cheer')DK.st='idle'}}
 if(FB.cheer>0)FB.cheer-=dt;
 const sub=2;for(let i=0;i<sub;i++)ballStep(dt/sub);
 dakStep(dt);updateCrowd(dt);if(SB.cv&&dc<160)sbDraw(false)}

// ---------- hospitals, restaurants, car showrooms, safe houses and the city centre ----------
// Every one of these is a real building with a real door point (PLACES entry). The map pins use those entries,
// and the on-foot prompts in contextAction() use them for the services.
const FACT={hospital:{w:34,d:20,h:12.8},restaurant:{w:24,d:14,h:6.4},dealer:{w:32,d:16,h:6.4},safe:{w:16,d:12,h:6.4}};
// (x,z) is the door point; the building stands behind it, towards -z
function facility(type,x,z,name,o={}){const F=FACT[type],w=o.w||F.w,d=o.d||F.d,h=o.h||F.h,bz=z-2.4-d/2,fz=z-2.4;
 if(type==='hospital'){building(x,bz,w,d,h,{style:'flat',color:0xf1f3f5,balcony:false,map:'#e9eef3'});sign(x,7.2,fz+.2,22,2.2,name,'#b3202a');
  for(const s of[-1,1]){mbox('plain',x+s*13,h-3,fz+.12,.9,3.6,.2,0xd8232a);mbox('plain',x+s*13,h-3,fz+.12,3.6,.9,.2,0xd8232a)}
  mbox('glass',x,1.6,fz+.06,4.6,3.2,.14,0xbfe8ff);mbox('plain',x,4.3,fz+2.2,11,.35,4.4,0xdfe4e8,{bottom:true});
  for(const s of[-1,1]){mbox('steel',x+s*5,2.15,fz+4.1,.3,4.3,.3,0xcfd4d8);solid(x+s*5,fz+4.1,.4,.4,4.3)}
  mbox('concrete',x,.06,fz+3,14,.12,6,0xd8d4cc);sign(x,3.55,fz+4.5,3.2,.7,'EMERGENCY','#b3202a','#fff')}
 else if(type==='restaurant'){building(x,bz,w,d,h,{style:'brick',color:0xf0c987,balcony:false,map:'#c98a50'});sign(x,5.2,fz+.2,14,1.5,name,'#8a1c1c','#ffe9a8');
  mbox('plain',x,1.3,fz+.06,2.4,2.6,.14,0x4a2a18);for(let k=0;k<7;k++)mbox('plain',x-6+k*2,3.4,fz+1.25,2,.12,2.5,k%2?0xffffff:0xc8302a);
  for(const s of[-8,8]){mbox('plain',x+s,.78,z+1.6,1.3,.08,1.3,0xe8e0d0);mbox('steel',x+s,.38,z+1.6,.12,.76,.12,0x333333);for(const q of[-1,1])mbox('plain',x+s+q*1.1,.28,z+1.6,.5,.5,.5,0xc8302a);solid(x+s,z+1.6,1.4,1.4,.8)}
  mbox('concrete',x,.06,fz+2.5,20,.12,5,0xcfcac0)}
 else if(type==='dealer'){building(x,bz,w,d,h,{style:'glass',color:0xdfe8f0,balcony:false,map:'#9fb8d0'});sign(x,h-.9,fz+.2,22,2,name,'#1b2a6b');
  mbox('glass',x,1.6,fz+.06,5,3.2,.14,0xbfe8ff);mbox('concrete',x,.06,fz+9,w+8,.12,19,0xcfcbc2)}
 else{building(x,bz,w,d,h,{style:'flat',color:o.color??0xe6d3a8,balcony:false,map:'#c9bd9a'});sign(x,Math.min(5.2,h-1.2),fz+.2,Math.min(12,w-1),1.1,name,'#146b45');
  mbox('plain',x,1.4,fz+.06,1.8,2.8,.14,0x4a2a18);mbox('concrete',x,.06,fz+1.8,6,.12,3.6,0xd8d0c0);mbox('plain',x+2.3,3.1,fz+.12,.7,.7,.1,0x40e080)}}
// city centre: a clock-tower chowk with a fountain; (x,z) is the walkable point on the south side
function cityCentre(cx,cz){ground('paver',cx,cz,58,58,.09,0xe6dfd0,4);MAPC(cx,cz,58,58,'#c9bd9a');
 mbox('brick',cx,9.5,cz,4.6,19,4.6,0xc9a070,{tile:[2,6],top:['concrete',0x8f8a82]});mbox('concrete',cx,.6,cz,7,1.2,7,0xd8d0c0);solid(cx,cz,7,7,19);
 for(const[ry,dx,dz]of[[0,0,2.34],[Math.PI,0,-2.34],[Math.PI/2,2.34,0],[-Math.PI/2,-2.34,0]])sign(cx+dx,16.2,cz+dz,3.6,3.6,'RTA','#f4efdd','#1a1a1a',ry);
 mbox('plain',cx,19.6,cz,5.6,1.2,5.6,0x8a1c1c,{bottom:true});
 sign(cx,2.4,cz+3.62,9,1.1,'RTA CITY CENTRE · चौक','#14337a');
 for(const s of[-1,1]){const fx=cx+s*14;mbox('concrete',fx,.45,cz,8,.9,8,0xd8d0c0);ground('water',fx,cz,6.6,6.6,.86,0xffffff,5);mbox('concrete',fx,1.4,cz,1,1.9,1,0xd8d0c0);solid(fx,cz,8,8,.9)}
 for(const[bx,bz,r]of[[-20,12,0],[20,12,0],[-20,-12,Math.PI],[20,-12,Math.PI]])bench(cx+bx,cz+bz,r);
 for(const[tx,tz]of[[-24,-24],[24,-24],[-24,24],[24,24],[-8,-24],[8,-24]])tree(cx+tx,cz+tz,1.05)}
// central blocks (block centre = -360 + 80*i, -360 + 80*j) and the PLACES entries they provide
const CFAC=[
 {id:'hospital',t:'hospital',key:'6,3',n:'RTA City Hospital',sign:'RTA CITY HOSPITAL · अस्पताल'},
 {id:'restaurant',t:'restaurant',key:'1,3',n:'Dilli Darbar Restaurant',sign:'DILLI DARBAR · रेस्टोरेंट'},
 {id:'dealer',t:'dealer',key:'3,2',n:'RTA Motors Showroom',sign:'RTA MOTORS · कार शोरूम'},
 {id:'flat',t:'safe',key:'2,2',n:'City Flat Safe House',sign:'SAFE HOUSE · CITY FLAT',w:18,h:12.8},
 {id:'pent',t:'safe',key:'5,4',n:'Sky Penthouse Safe House',sign:'SKY PENTHOUSE · SAFE HOUSE',w:20,d:14,h:41.6,color:0xcfe4ff},
 {id:'villa',t:'safe',key:'8,2',n:'Sea Villa Safe House',sign:'SEA VILLA · SAFE HOUSE',w:22,d:14,h:6.4,color:0xffffff},
 {id:'citycentre',t:'centre',key:'4,4',n:'RTA City Centre'}];
const CFAC_KEY={};for(const f of CFAC){const[i,j]=f.key.split(',').map(Number);f.cx=-360+i*80;f.cz=-360+j*80;f.dz=f.t==='centre'?20:14;CFAC_KEY[f.key]=f;PLACES[f.id]={x:f.cx,z:f.cz+f.dz,n:f.n,t:f.t}}
function buildCentralFac(key,cx,cz){const f=CFAC_KEY[key];if(!f)return false;
 if(f.t==='centre')cityCentre(cx,cz);else facility(f.t,cx,cz+f.dz,f.sign,f);
 if(f.t==='dealer')ground('paint',cx,cz+f.dz+10,24,.3,.1,0xf0c020);
 if(f.id==='villa'){mbox('concrete',cx+16,.2,cz-1,9,.3,12,0xe8e4da);ground('water',cx+16,cz-1,7.6,10.6,.37,0x88e8ff,4);palm(cx-14,cz+6);palm(cx+16,cz+7)}
 return true}
// outer-district versions: the service building near the south end of its cell, other buildings behind it
function outerFac(c,type,name){ground('paver',c.x,c.z,c.w,c.d,.07,0xc9c4bc,4);facility(type,c.x,c.z1-20,name);
 lots({x0:c.x0,z0:c.z0,w:c.w,d:c.d-60},34,(x,z,sx,sz)=>building(x,z,sx-12,Math.min(sz-8,16),pick([6.4,9.6]),{style:'grill',color:0xe0d0b0,balcony:false,tanks:1}))}
BUILD.hospital=c=>outerFac(c,'hospital','NORTH-WEST CIVIL HOSPITAL · अस्पताल');
BUILD.restaurant=c=>outerFac(c,'restaurant','RAJDHANI THALI · रेस्टोरेंट');
BUILD.dealer=c=>{outerFac(c,'dealer','EAST MOTORS · कार शोरूम')};
// what each place offers on foot (used by contextAction and the map card)
const PLACE_INFO={hospital:'Treatment ₹300 restores full health',restaurant:'A full meal ₹150 restores full health',dealer:'Showroom with cars parked out front',safe:'Rest until morning, heal and save',centre:'The clock-tower chowk in the middle of the city'};
function placeAction(){if(wanted)return null;
 for(const k in PLACES){const p=PLACES[k],t=p.t;if(!t||!PLACE_INFO[t]||dist(pl,p)>6)continue;
  if(t==='hospital')return{label:'Hospital treatment ₹300',go(){if(pl.hp>=99){toast('You are already healthy');return}if(pay(300,'Treated. Full health'))pl.hp=100}};
  if(t==='restaurant')return{label:'Order a thali ₹150',go(){if(pl.hp>=99){toast('Rohit is not hungry');return}if(pay(150,'Delicious thali. Full health'))pl.hp=100}};
  if(t==='safe')return{label:'Rest at safe house',go(){pl.hp=100;tod=8;save(false);toast('Rohit rested until 08:00. Health restored and game saved')}}}
 if(dist(pl,PLACES.home)<2.4)return{label:'Rest at safe house',go(){pl.hp=100;tod=8;save(false);toast('Rohit rested until 08:00. Health restored and game saved')}};
 return null}
PLACES.park0={x:120,z:214,n:'Central Park'};

// ---------- map: pins, icons, navigation route, full map screen ----------
// Every pin is built from a real in-world object (PLACES, GARAGES, PUMPS, MISSIONS, the stadium cell). Nothing is decorative.
const PIN={
 stadium:{c:'#0b7a3a',l:'Football stadium',p:['M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19zM12 7.4l3.5 2.5-1.3 4.2H9.8L8.5 9.9z']},
 police:{c:'#2f5fd0',l:'Police station',p:['M12 2.5l7.5 3v5.6c0 5-3.2 8.6-7.5 10.4-4.300-1.800-7.500-5.400-7.500-10.400V5.500zM12 7.600l1.300 2.600 2.800.4-2 2 .5 2.800L12 14l-2.600 1.400.5-2.800-2-2 2.800-.4z']},
 hospital:{c:'#d8232a',l:'Hospital',p:['M9 4h6v5h5v6h-5v5H9v-5H4V9h5z']},
 airport:{c:'#1b8fc4',l:'Airport',p:['M21 15.500v-2l-8-5V3.500a1.500 1.500 0 0 0-3 0V8.500l-8 5v2l8-2.500V18l-2 1.500V21l3.500-1 3.500 1v-1.500L13 18v-5z']},
 helipad:{c:'#11a0a0',l:'Helipad',p:['M12 2.500a9.500 9.500 0 1 0 0 19 9.500 9.500 0 0 0 0-19zm0 1.800a7.700 7.700 0 1 1 0 15.400 7.700 7.700 0 0 1 0-15.400z','M8.500 7h2v3.500h3V7h2v10h-2v-4.500h-3V17h-2z']},
 mall:{c:'#a83cc0',l:'Shopping mall',p:['M5.500 8h13l1 13h-15z','M9 10V6.800a3 3 0 0 1 6 0V10h-1.600V6.800a1.400 1.400 0 0 0-2.800 0V10z']},
 garage:{c:'#ee8a1f',l:'Garage',p:['M20.500 6.500a5 5 0 0 1-6.600 6.200L7 19.600a2 2 0 0 1-2.800-2.800l6.900-6.900A5 5 0 0 1 17.300 3.500L14 6.800l.5 2.700 2.700.5z']},
 pump:{c:'#7a8f1a',l:'Petrol pump',p:['M5 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v7h1.500a1.500 1.500 0 0 1 1.500 1.500V17a1 1 0 0 0 2 0V9.500l-2-2 1-1 3 3V17a3 3 0 0 1-6 0v-3.500H15V21zM7 5v5h6V5z']},
 weapon:{c:'#8a1f1f',l:'Weapon shop',p:['M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zm0 2a6 6 0 1 1 0 12 6 6 0 0 1 0-12z','M11 1h2v7h-2zM11 16h2v7h-2zM1 11h7v2H1zM16 11h7v2h-7z','M12 10.500a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3z']},
 mission:{c:'#e0a800',l:'Mission',p:['M12 2.500l2.900 6 6.600.9-4.800 4.600 1.200 6.500L12 17.400l-5.900 3.100 1.200-6.500L2.500 9.400l6.600-.9z']},
 objective:{c:'#18b8d8',l:'Current objective',p:['M6 3h2v18H6z','M8.500 4h10l-2.500 4 2.500 4h-10z']},
 safe:{c:'#2a9d8f',l:'Safe house',p:['M12 3l9 8h-2.500v9h-5v-6h-3v6h-5v-9H3z']},
 restaurant:{c:'#e0578a',l:'Restaurant',p:['M7 3v6a2 2 0 0 0 1.500 1.900V21h2V10.900A2 2 0 0 0 12 9V3h-1.500v5h-.8V3H8.200v5h-.7V3z','M17 3c-2 1.500-3 4-3 7v4h2.500v7h2V3z']},
 dealer:{c:'#4a4ad0',l:'Car dealership',p:['M5.500 10l1.600-4.200A2 2 0 0 1 9 4.500h6a2 2 0 0 1 1.900 1.300L18.500 10H20a1 1 0 0 1 1 1v6h-2v1.500a1.500 1.500 0 0 1-3 0V17H8v1.500a1.500 1.500 0 0 1-3 0V17H3v-6a1 1 0 0 1 1-1zM8.600 6.500L7.700 10h8.600l-.9-3.500z']},
 park:{c:'#4aa63c',l:'Park',p:['M12 2.500c3.500 0 6 2.600 6 5.800 0 1.400-.5 2.600-1.300 3.500 1.500.8 2.300 2.200 2.300 3.700 0 2.400-2.200 4.200-4.600 4.200H13v3.300h-2v-3.300H9.600C7.200 19.700 5 17.900 5 15.500c0-1.500.8-2.900 2.300-3.700A5.500 5.500 0 0 1 6 8.300c0-3.200 2.500-5.800 6-5.800z']},
 centre:{c:'#556678',l:'City centre',p:['M4 21v-9h5v9z','M10 21V4l2-2 2 2v17z','M15 21v-7h5v7z']},
 station:{c:'#8a4a2a',l:'Railway station',p:['M7 3h10a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3l2 3h-2l-1.500-2.500h-7L7 21H5l2-3a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zm0 3v4h10V6zm2 8.500a1.300 1.300 0 1 0 0 2.600 1.300 1.300 0 0 0 0-2.600zm6 0a1.300 1.300 0 1 0 0 2.600 1.300 1.300 0 0 0 0-2.600z']},
 tea:{c:'#a0703c',l:'Tea stall',p:['M4 9h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z','M17 10h1.500a2.500 2.500 0 0 1 0 5H17v-1.800h1.500a.7.7 0 0 0 0-1.400H17z','M8 2h1.600v4H8zM11.400 3H13v3h-1.600z']}
};
const PIN_ORDER=['stadium','police','hospital','airport','helipad','mall','garage','pump','weapon','mission','safe','restaurant','dealer','park','centre','station','tea'];
const ICP={};
function drawPin(g,x,y,r,t,sel){const P=PIN[t];if(!P)return;g.save();g.translate(x,y);g.scale(r/12,r/12);g.beginPath();g.arc(0,0,12,0,7);g.fillStyle=P.c;g.fill();g.lineWidth=2.2;g.strokeStyle=sel?'#fff':'#0b0c12';g.stroke();
 g.translate(-9,-9);g.scale(.75,.75);g.fillStyle='#fff';const ps=ICP[t]||(ICP[t]=P.p.map(d=>new Path2D(d)));for(const p of ps)g.fill(p,'evenodd');g.restore()}
// ---- the list of pins ----
const areaOf=(x,z)=>{const a=z<-450?'North':z>250?'South':'',b=x<-450?'West':x>450?'East':'';return(a+(a&&b?'-':'')+b)||'Central'};
let LOCS=null;
function freeSpot(x,z){if(!collide({x,z},.7,0))return{x,z};for(let r=2;r<=60;r+=2)for(let k=0;k<12;k++){const a=k*Math.PI/6,px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r;if(!collide({x,z:pz},.7,0)&&!collide({x:px,z:pz},.7,0))return{x:px,z:pz}}return{x,z}}
function buildLocs(){const L=[],add=(type,name,p,info,id)=>{for(const c of CELLS)if(!c.passed&&p.x>=c.x0-30&&p.x<=c.x1+30&&p.z>=c.z0-30&&p.z<=c.z1+30)cellPass(c);const q=freeSpot(p.x,p.z);L.push({id:id||type+L.length,type,name,x:q.x,z:q.z,info})};
 {const S=PLACES.stadium;if(S)add('stadium','DAKSH FOOTBALL STADIUM',{x:S.x,z:S.z+STD.HZ+STD.DL+5},()=>'Main gate. Inside: talk to Daksh, kick and pass the ball.','stadium')}
 for(const k of['police','police2'])if(PLACES[k])add('police',k==='police'?'Delhi Police Station':'North Police Station',PLACES[k],()=>'Constables patrol here. If you are Busted you wake up at the first station.',k);
 for(const k of['hospital','hospital2'])if(PLACES[k])add('hospital',PLACES[k].n,PLACES[k],()=>PLACE_INFO.hospital,k);
 add('airport','Indira Nagar Airport',{x:498,z:-90},()=>'Terminal and runway on the east side of the city.','airport');
 if(PLACES.airport)add('helipad','Airport helipad',PLACES.airport,()=>'Yellow helipad beside the terminal.','helipad');
 for(const k of['mall','grandmall'])if(PLACES[k])add('mall',PLACES[k].n,PLACES[k],()=>k==='mall'?'Mission 1 delivery point.':'Food court: a meal restores full health.',k);
 GARAGES.forEach((p,i)=>add('garage',i===0?'Sharma Garage':'Apna Garage · '+areaOf(p.x,p.z),p,()=>'Repair, engine upgrade and paint (drive in).','garage'+i));
 PUMPS.forEach((p,i)=>add('pump','Petrol Pump · '+areaOf(p.x,p.z),p,()=>'Fill the tank for ₹300 (in a car).','pump'+i));
 add('weapon','Pappu Armoury',PLACES.gun,()=>'Buy pistol, rifle, grenades and smoke bombs.','gun');
 MISSIONS.forEach((m,i)=>add('mission','Mission '+(i+1)+' · '+m.name,m.start,()=>'Reward ₹'+m.reward.toLocaleString('en-IN')+(S.done.includes(i)?' · completed':' · start here'),'mission'+i));
 for(const k of['home','flat','pent','villa'])if(PLACES[k])add('safe',k==='home'?'Safe house · Chawl Room 12':PLACES[k].n,PLACES[k],()=>PLACE_INFO.safe,k);
 for(const k of['restaurant','restaurant2'])if(PLACES[k])add('restaurant',PLACES[k].n,PLACES[k],()=>PLACE_INFO.restaurant,k);
 add('tea','Chacha Tea Stall',PLACES.chacha,()=>'Chai ₹20 restores a little health.','chacha');
 for(const k of['dealer','dealer2'])if(PLACES[k])add('dealer',PLACES[k].n,PLACES[k],()=>PLACE_INFO.dealer,k);
 add('park','Central Park',PLACES.park0,()=>'Lawn, trees and a fountain in the middle of the city.','park0');
 const pk=CELLS.filter(c=>c.kind==='park'),pn=['Nehru Garden','Lakeview Park','Shanti Van','Rose Garden'];
 pk.forEach((c,i)=>add('park',pn[i%pn.length]+' · '+areaOf(c.x,c.z),c,()=>'Open park with trees and paths.','park'+(i+1)));
 if(PLACES.citycentre)add('centre','RTA City Centre',PLACES.citycentre,()=>PLACE_INFO.centre,'citycentre');
 for(const k of['station','station2'])if(PLACES[k])add('station',PLACES[k].n,PLACES[k],()=>'Railway platform.',k);
 const seen={};for(const l of L){seen[l.name]=(seen[l.name]||0)+1}const idx={};for(const l of L)if(seen[l.name]>1){idx[l.name]=(idx[l.name]||0)+1;l.name+=' #'+idx[l.name]}
 return L}
function getLocs(){if(!LOCS)LOCS=buildLocs();return LOCS}
// current mission objective as an extra, live pin
function objectiveLoc(){if(!ms)return null;const t=target();if(!t)return null;const s=MISSIONS[ms.i].steps[ms.step];return{id:'objective',type:'objective',name:'Objective: '+s.text,x:t.x,z:t.z,info:()=>MISSIONS[ms.i].name}}
function allLocs(){const o=objectiveLoc();return o?[...getLocs(),o]:getLocs()}
// ---- navigation ----
const NAV={dest:null,pts:[],len:0,t:0};
function snapRoad(x,z){let best=null,bd=1e18;for(const e of EDGES){const a=e[0],b=e[1],dx=b.x-a.x,dz=b.z-a.z,l2=dx*dx+dz*dz;let t=l2?((x-a.x)*dx+(z-a.z)*dz)/l2:0;t=t<0?0:t>1?1:t;const px=a.x+dx*t,pz=a.z+dz*t,d=(px-x)**2+(pz-z)**2;if(d<bd){bd=d;best={e,x:px,z:pz}}}return best}
// polyline along the real road network (the same one the traffic drives on)
function routeTo(from,to){const S=snapRoad(from.x,from.z),D=snapRoad(to.x,to.z),A={x:from.x,z:from.z},B={x:to.x,z:to.z};
 if(!S||!D||S.e===D.e)return[A,...(S&&D?[{x:S.x,z:S.z},{x:D.x,z:D.z}]:[]),B];
 const dm=new Map(),prev=new Map(),done=new Set(),q=[],goal=new Map();
 for(const n of S.e){dm.set(n,Math.hypot(n.x-S.x,n.z-S.z));q.push(n)}for(const n of D.e)goal.set(n,Math.hypot(n.x-D.x,n.z-D.z));
 let end=null,bc=1e18;
 while(q.length){let mi=0;for(let i=1;i<q.length;i++)if(dm.get(q[i])<dm.get(q[mi]))mi=i;const n=q.splice(mi,1)[0];if(done.has(n))continue;done.add(n);const dn=dm.get(n);if(dn>=bc)break;
  if(goal.has(n)&&dn+goal.get(n)<bc){bc=dn+goal.get(n);end=n}
  for(const m of n.to){const nd=dn+Math.hypot(m.x-n.x,m.z-n.z);if(!dm.has(m)||nd<dm.get(m)){dm.set(m,nd);prev.set(m,n);q.push(m)}}}
 if(!end)return[A,B];const chain=[];for(let n=end;n;n=prev.get(n))chain.unshift(n);
 return[A,{x:S.x,z:S.z},...chain.map(n=>({x:n.x,z:n.z})),{x:D.x,z:D.z},B]}
const routeLen=p=>{let s=0;for(let i=1;i<p.length;i++)s+=Math.hypot(p[i].x-p[i-1].x,p[i].z-p[i-1].z);return s};
const fmtD=m=>m>=1000?(m/1000).toFixed(1)+' km':Math.round(m/10)*10+' m';
function navRecalc(){if(!NAV.dest){NAV.pts=[];NAV.len=0;return}NAV.pts=routeTo(pl,NAV.dest);NAV.len=routeLen(NAV.pts)}
function setDest(l){NAV.dest={id:l.id,type:l.type,name:l.name,x:l.x,z:l.z};NAV.t=1;navRecalc();toast('Destination set: '+l.name+' · '+fmtD(NAV.len));syncNavUi()}
function clearDest(quiet){NAV.dest=null;NAV.pts=[];NAV.len=0;if(!quiet)toast('Navigation cancelled');syncNavUi()}
function updateNav(dt){if(!NAV.dest)return;NAV.t-=dt;if(dist(pl,NAV.dest)<(pl.veh?24:9)){toast('You have arrived: '+NAV.dest.name);clearDest(true);return}if(NAV.t<=0){NAV.t=.8;navRecalc()}}
function syncNavUi(){const b=$('navInfo');if(!b)return;b.hidden=!NAV.dest||state==='menu';if(NAV.dest){const k=PIN[NAV.dest.type]||PIN.mission;b.style.borderColor=k.c;b.textContent='➤ '+NAV.dest.name+' · '+fmtD(Math.max(NAV.len,dist(pl,NAV.dest)))+'  ✕'}if($('mcGo'))syncCard()}
// drawn in the units of the current transform; lw is the line width in those units
function drawRoute(g,lw){if(!NAV.dest||NAV.pts.length<2)return;g.lineJoin=g.lineCap='round';g.beginPath();NAV.pts.forEach((p,i)=>i?g.lineTo(p.x,p.z):g.moveTo(p.x,p.z));g.strokeStyle='#0b0c12';g.lineWidth=lw*1.7;g.stroke();g.strokeStyle='#ff2d95';g.lineWidth=lw;g.stroke()}
// ---- minimap zoom ----
const MZL=[.4,.65,.9,1.4,2.2];let mzi=2;try{const s0=localStorage.getItem('rta-mapz'),v=+s0;if(s0!==null&&v>=0&&v<MZL.length)mzi=v|0}catch(e){}
function miniZoom(d){mzi=clamp(mzi+d,0,MZL.length-1);try{localStorage.setItem('rta-mapz',mzi)}catch(e){}}
// ---- full map screen ----
const MV={k:.3,cx:0,cz:-400,sel:null,filter:null,on:false,ptr:new Map(),moved:0,raf:0,dpr:1,W:0,H:0,pinch:0};
const MAPLAB=[['OLD CITY',0,90],['INDUSTRIAL ZONE',-1230,-100],['RESIDENCY',-760,-540],['BUSINESS DISTRICT',0,-950],['GOLF LINKS',1200,-860],['GRAND MALL',900,-120],['EAST ENCLAVE',1280,100],['AIRPORT',520,-60],['SEA ROAD',0,540],['RAILWAY LINE',520,-1600]];
const mapFit=()=>Math.min(MV.W/MW,MV.H/MH);
function mapResize(){const c=$('mapView');MV.dpr=Math.min(2,devicePixelRatio||1);MV.W=c.clientWidth;MV.H=c.clientHeight;c.width=Math.round(MV.W*MV.dpr);c.height=Math.round(MV.H*MV.dpr)}
const mapClamp=()=>{MV.k=clamp(MV.k,mapFit()*.9,2.6);MV.cx=clamp(MV.cx,-MX,MW-MX);MV.cz=clamp(MV.cz,-MZ,MH-MZ)};
const toScr=(x,z)=>[(x-MV.cx)*MV.k+MV.W/2,(z-MV.cz)*MV.k+MV.H/2];
function mapZoom(f,sx,sz){const w=[(sx??MV.W/2)-MV.W/2,(sz??MV.H/2)-MV.H/2],ox=MV.cx+w[0]/MV.k,oz=MV.cz+w[1]/MV.k;MV.k*=f;MV.k=clamp(MV.k,mapFit()*.9,2.6);MV.cx=ox-w[0]/MV.k;MV.cz=oz-w[1]/MV.k;mapClamp()}
function openMap(){MV.on=true;$('map').hidden=false;mapResize();if(!MV.init){MV.k=Math.max(mapFit(),.2);MV.init=1}MV.cx=pl.x;MV.cz=pl.z;MV.k=Math.max(MV.k,mapFit()*2.2);MV.sel=null;buildLegend();syncCard();mapClamp();cancelAnimationFrame(MV.raf);const loop=()=>{if(!MV.on)return;mapDraw();MV.raf=requestAnimationFrame(loop)};loop()}
function closeMap(){MV.on=false;cancelAnimationFrame(MV.raf);$('map').hidden=true}
function mapDraw(){const c=$('mapView'),g=c.getContext('2d'),{W,H,k,dpr}=MV;g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle='#2a79a8';g.fillRect(0,0,W,H);
 g.save();g.translate(W/2,H/2);g.scale(k,k);g.translate(-MV.cx,-MV.cz);g.imageSmoothingEnabled=true;g.drawImage(mapCv,-MX,-MZ,MW,MH);
 if(k<.7){g.textAlign='center';g.textBaseline='middle';g.font=`900 ${Math.min(62,15/k)}px sans-serif`;g.lineWidth=Math.min(14,4/k);g.strokeStyle='#000';g.fillStyle='#fff';g.globalAlpha=.85;for(const[t,x,z]of MAPLAB){g.strokeText(t,x,z);g.fillText(t,x,z)}g.globalAlpha=1}
 drawRoute(g,5/k);g.restore();
 const t=time,locs=allLocs(),vis=locs.filter(l=>!MV.filter||l.type===MV.filter||l===MV.sel);
 g.textAlign='left';g.textBaseline='middle';
 for(const l of vis){const[sx,sy]=toScr(l.x,l.z);if(sx<-30||sy<-30||sx>W+30||sy>H+30)continue;const sel=MV.sel&&MV.sel.id===l.id,r=l.type==='stadium'?19:14;
  if(sel){g.beginPath();g.arc(sx,sy,r+5+Math.sin(t*6)*2,0,7);g.strokeStyle='#fff';g.lineWidth=3;g.stroke()}
  drawPin(g,sx,sy,r,l.type,sel);
  if(l.type==='stadium'||sel||k>.55){const s=l.name;g.font=`bold ${l.type==='stadium'?13:11}px sans-serif`;const w=g.measureText(s).width+12,x0=sx+r+4,big=l.type==='stadium';
   g.fillStyle=big?'#0b7a3a':'rgba(10,12,20,.82)';g.strokeStyle=big?'#fff':'transparent';g.lineWidth=2;g.beginPath();g.roundRect?g.roundRect(x0,sy-10,w,20,6):g.rect(x0,sy-10,w,20);g.fill();g.stroke();g.fillStyle='#fff';g.fillText(s,x0+6,sy+1)}}
 // police, train and destination
 for(const v of vehicles)if(v.cop||v.patrol){const[sx,sy]=toScr(v.x,v.z);g.fillStyle=v.cop&&Math.floor(t*4)%2?'#f33':'#36f';g.beginPath();g.arc(sx,sy,v.cop?4:3,0,7);g.fill()}
 {const[sx,sy]=toScr(train.x,RAIL_Z);g.fillStyle='#e8c040';g.fillRect(sx-Math.max(6,55*k/2),sy-3,Math.max(12,55*k),6)}
 if(NAV.dest){const[sx,sy]=toScr(NAV.dest.x,NAV.dest.z);g.beginPath();g.arc(sx,sy,22+Math.sin(t*5)*3,0,7);g.strokeStyle='#ff2d95';g.lineWidth=3;g.stroke()}
 {const[sx,sy]=toScr(pl.x,pl.z);g.save();g.translate(sx,sy);g.rotate(Math.PI-pl.a);g.fillStyle='#fff';g.strokeStyle='#000';g.lineWidth=2;g.beginPath();g.moveTo(0,-13);g.lineTo(9,10);g.lineTo(0,5);g.lineTo(-9,10);g.closePath();g.fill();g.stroke();g.restore()}
 const sc=$('mapScale');if(sc){const m=[50,100,200,500,1000,2000].find(v=>v*k>=70)||2000;sc.style.width=Math.round(m*k)+'px';sc.dataset.t=fmtD(m)}}
function mapHit(sx,sy){let b=null,bd=26*26;for(const l of allLocs()){if(MV.filter&&l.type!==MV.filter)continue;const[x,y]=toScr(l.x,l.z),d=(x-sx)**2+(y-sy)**2;if(d<bd){bd=d;b=l}}return b}
function mapSelect(l){MV.sel=l;syncCard();if(l&&!NAV.dest)l._r=null}
function syncCard(){const card=$('mapCard');if(!card)return;const l=MV.sel;card.hidden=!l||!$('mapLegend').hidden;if(!l)return;const k=PIN[l.type];$('mcName').textContent=l.name;$('mcType').textContent=k.l;$('mcType').style.background=k.c;
 const d=dist(pl,l),isDest=NAV.dest&&NAV.dest.id===l.id;let rt='';if(!l._r||l._rt!==Math.floor(pl.x/40)+','+Math.floor(pl.z/40)){l._r=routeLen(routeTo(pl,l));l._rt=Math.floor(pl.x/40)+','+Math.floor(pl.z/40)}
 $('mcInfo').textContent=l.info()+' · '+fmtD(d)+' away · route '+fmtD(l._r)+' (≈'+Math.max(1,Math.round(l._r/(pl.veh?14:5)/60))+' min)';$('mcGo').textContent=isDest?'Cancel navigation':'Set destination';$('mcGo').classList.toggle('main',!isDest)}
function buildLegend(){const box=$('mapLegendList');if(box.dataset.done)return;box.dataset.done=1;const cnt={};for(const l of getLocs())cnt[l.type]=(cnt[l.type]||0)+1;
 const svg=(t)=>{const P=PIN[t];return`<svg viewBox="0 0 24 24" width="26" height="26"><circle cx="12" cy="12" r="11.2" fill="${P.c}" stroke="#0b0c12" stroke-width="1.6"/><g transform="translate(3 3) scale(.75)" fill="#fff" fill-rule="evenodd">${P.p.map(d=>`<path d="${d}"/>`).join('')}</g></svg>`};
 box.innerHTML=PIN_ORDER.map(t=>`<button class="lg" data-t="${t}">${svg(t)}<span>${PIN[t].l}</span><em>${cnt[t]||0}</em></button>`).join('')+`<button class="lg" data-t="objective">${svg('objective')}<span>${PIN.objective.l}</span><em>live</em></button>
 <div class="lgx"><i style="background:#fff;border:2px solid #000;clip-path:polygon(50% 0,100% 100%,50% 70%,0 100%)"></i><span>You (arrow shows facing)</span></div>
 <div class="lgx"><i style="background:#ff2d95;height:5px;border-radius:3px"></i><span>Route to your destination, along real roads</span></div>
 <div class="lgx"><i style="background:none;border:3px solid #ff2d95;border-radius:50%"></i><span>Destination ring</span></div>
 <div class="lgx"><i style="background:#f33;border-radius:50%"></i><span>Police car (flashing)</span></div>
 <div class="lgx"><i style="background:#e8c040"></i><span>Train on the railway line</span></div>`;
 box.onclick=e=>{const b=e.target.closest('button.lg');if(!b)return;const t=b.dataset.t;MV.filter=MV.filter===t?null:t;for(const x of box.querySelectorAll('button.lg'))x.classList.toggle('on',x.dataset.t===MV.filter);$('mapFilterNote').textContent=MV.filter?'Showing only: '+PIN[MV.filter].l+' (tap again to show all)':'Showing all pins · tap a row to show only that kind';
  if(MV.filter){const m=allLocs().filter(l=>l.type===MV.filter);if(m.length){let a=1e9,b2=1e9,c=0,d=0;for(const l of m){a=Math.min(a,l.x);b2=Math.max(b2,l.x);c=Math.min(c,l.z);d=Math.max(d,l.z)}if(!isFinite(a)||b2<=-1e9){}else{const w=Math.max(200,b2-a+300),h=Math.max(200,d-c+300);MV.cx=(a+b2)/2;MV.cz=(c+d)/2;MV.k=Math.min(MV.W/w,MV.H/h,1.2);mapClamp()}}}}}
function mapInit(){const c=$('mapView');
 c.addEventListener('pointerdown',e=>{c.setPointerCapture(e.pointerId);MV.ptr.set(e.pointerId,{x:e.offsetX,y:e.offsetY});MV.moved=0;if(MV.ptr.size===2){const[a,b]=[...MV.ptr.values()];MV.pinch=Math.hypot(a.x-b.x,a.y-b.y)}});
 c.addEventListener('pointermove',e=>{const p=MV.ptr.get(e.pointerId);if(!p)return;const dx=e.offsetX-p.x,dy=e.offsetY-p.y;p.x=e.offsetX;p.y=e.offsetY;MV.moved+=Math.abs(dx)+Math.abs(dy);
  if(MV.ptr.size===2){const[a,b]=[...MV.ptr.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(MV.pinch>0)mapZoom(d/MV.pinch,(a.x+b.x)/2,(a.y+b.y)/2);MV.pinch=d}else if(MV.moved>6){MV.cx-=dx/MV.k;MV.cz-=dy/MV.k;mapClamp()}});
 const up=e=>{const p=MV.ptr.get(e.pointerId);MV.ptr.delete(e.pointerId);MV.pinch=0;if(p&&MV.moved<=6&&MV.ptr.size===0&&e.type==='pointerup')mapSelect(mapHit(e.offsetX,e.offsetY))};
 c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);
 c.addEventListener('wheel',e=>{e.preventDefault();mapZoom(e.deltaY<0?1.25:.8,e.offsetX,e.offsetY)},{passive:false});
 $('mzIn2').onclick=()=>mapZoom(1.5);$('mzOut2').onclick=()=>mapZoom(1/1.5);
 $('mzMe').onclick=()=>{MV.cx=pl.x;MV.cz=pl.z;MV.k=Math.max(MV.k,.6);mapClamp()};
 $('mzLeg').onclick=()=>{const p=$('mapLegend');p.hidden=!p.hidden;syncCard()};$('lgClose').onclick=()=>{$('mapLegend').hidden=true;syncCard()};
 $('mcGo').onclick=()=>{const l=MV.sel;if(!l)return;if(NAV.dest&&NAV.dest.id===l.id)clearDest();else setDest(l);syncCard()};
 $('mapClose').onclick=closeMap;$('mapBtn2').onclick=()=>{if(state==='pause')openMap()};
 addEventListener('resize',()=>{if(MV.on){mapResize();mapClamp()}})}

// ---------- missions, input, camera, render, UI ----------
let state='loading',tod=9,wet=0,rain=0,fogK=0,flashSky=0,weather='clear',weatherT=70,camSm=null,camYaw=Math.PI,camPitch=.28,camDrag=0,camMode=0,shake=0,flash=0,toastT=0,time=0,saveT=0,nearAct=null;
function toast(t){const e=$('toast');e.textContent=t;e.hidden=false;toastT=3}
const MISSIONS=[
 {name:'Pehli Delivery',reward:3000,start:{x:-280,z:0},intro:['Rohit has ₹2,000 in his pocket and rent is due.','Chacha: "Collect my parcel from the corner near my tea stall. Take any car and drop it at Metro Mall. Be quick."'],
  steps:[{t:'goto',p:{x:-240,z:50},text:'Collect the parcel near the tea stall'},{t:'goto',p:{x:240,z:40},car:true,limit:90,text:'Drive the parcel to Metro Mall'}]},
 {name:'Supercar Wapsi',reward:8000,start:{x:-200,z:160},intro:['Sharma ji of Sharma Garage never got paid for a red supercar.','Sharma: "It is parked in the rich colony in the north-east. Bring it here. The owner has friends in the police."'],
  steps:[{t:'steal',p:{x:244,z:-250},text:'Get into the red supercar'},{t:'lose',text:'Lose the police: stay out of their sight'},{t:'goto',p:{x:-200,z:156},target:true,stop:true,text:'Park the supercar at Sharma Garage'}]},
 {name:'Flyover King',reward:12000,start:{x:-400,z:240},intro:['The night racers meet near the western flyover.','Vikki: "Six checkpoints, over the flyover and back. 150 seconds. Win and the money is yours."'],
  steps:[{t:'race',limit:150,text:'Drive through every checkpoint',pts:[{x:-400,z:400},{x:-500,z:340},{x:-500,z:0},{x:-500,z:-340},{x:-400,z:-400},{x:-400,z:0}]}]}];
let ms=null,cine=null;
const nextM=()=>MISSIONS.findIndex((m,i)=>!S.done.includes(i));
function startMission(i){const m=MISSIONS[i];state='cine';cine={i,line:0,t:0};$('cine').hidden=false;$('hud').hidden=true;$('cineTitle').textContent=m.name;$('cineText').textContent=m.intro[0];$('cineBtn').textContent='Next';clearInput()}
function cineNext(){const m=MISSIONS[cine.i];if(++cine.line<m.intro.length){$('cineText').textContent=m.intro[cine.line];$('cineBtn').textContent='Start';return}
 $('cine').hidden=true;$('hud').hidden=false;state='play';ms={i:cine.i,step:-1};cine=null;advance()}
function clearTarget(){if(ms&&ms.target){ms.target.keep=ms.target.driver;ms.target.mine=false;if(!ms.target.driver){const k=vehicles.indexOf(ms.target);if(k>=0)vehicles.splice(k,1)}ms.target=null}}
function advance(){const m=MISSIONS[ms.i];ms.step++;if(ms.step>=m.steps.length)return win();const s=m.steps[ms.step];ms.left=s.limit||0;ms.cp=0;
 if(s.t==='steal'){ms.target=mkV('super',s.p.x,s.p.z,0,0xe01020);ms.target.keep=ms.target.mine=true}
 if(s.t==='lose'&&wanted<2)setWanted(2);
 toast(s.text);beep(660,.15,'triangle',.1)}
function win(){const m=MISSIONS[ms.i];S.money+=m.reward;if(!S.done.includes(ms.i))S.done.push(ms.i);clearTarget();ms=null;save();endScreen('Mission passed',m.name+' complete. Reward: ₹'+m.reward.toLocaleString('en-IN')+(S.done.length===MISSIONS.length?'. All 3 missions are done. The city is yours to roam.':''));[523,659,784,1047].forEach((f,i)=>setTimeout(()=>beep(f,.25,'triangle',.12),i*130))}
function fail(why){clearTarget();ms=null;endScreen('Mission failed',why+' Return to the yellow marker to try again.')}
function endScreen(t,x){state='end';$('endTitle').textContent=t;$('endText').textContent=x;$('end').hidden=false;clearInput()}
function respawn(x,z){if(pl.veh){pl.veh.driver=false;pl.veh=null}pl.x=x;pl.z=z;pl.y=0;pl.vy=0;pl.hp=100;setWanted(0);camYaw=Math.PI}
function wasted(){const fee=Math.min(S.money,500);S.money-=fee;if(ms){clearTarget();ms=null}respawn(-296,-10);save();endScreen('Wasted','Rohit woke up near home. Hospital bill: ₹'+fee+'.')}
function busted(){const fee=Math.min(S.money,1000);S.money-=fee;if(ms){clearTarget();ms=null}respawn(-40,153);save();endScreen('Busted','Rohit paid a fine of ₹'+fee+' at the police station.')}
function target(){if(ms){const s=MISSIONS[ms.i].steps[ms.step];return s.t==='race'?s.pts[ms.cp]:s.t==='steal'?ms.target:s.p}const i=nextM();return i<0?null:MISSIONS[i].start}
function updateMission(dt){if(!ms)return;const s=MISSIONS[ms.i].steps[ms.step];
 if(ms.target&&ms.target.dead)return fail('The supercar was destroyed.');
 if(ms.left){ms.left-=dt;if(ms.left<=0)return fail('You ran out of time.')}
 if(s.t==='goto'){if(dist(pl,s.p)<7&&pl.y<3&&(!s.car||pl.veh)&&(!s.target||pl.veh===ms.target)&&(!s.stop||Math.abs(pl.veh.spd)<4))advance()}
 else if(s.t==='steal'){if(pl.veh===ms.target)advance()}
 else if(s.t==='lose'){if(!wanted)advance()}
 else if(s.t==='race'){if(pl.veh&&dist(pl,s.pts[ms.cp])<12){ms.cp++;beep(880,.12,'triangle',.12);if(ms.cp>=s.pts.length)advance()}}}
// ---------- input ----------
const keys={},touch={x:0,y:0},held={};let runLock=false;
function clearInput(){for(const k in keys)keys[k]=0;for(const k in held)held[k]=0;touch.x=touch.y=0;$('knob').style.transform=''}
function press(k){if(state!=='play')return;if(k==='enter'){pl.veh?exitV():enterNearest()||toast('Walk closer to a vehicle')}if(k==='jump'&&!pl.veh&&pl.y<=groundH(pl.x,pl.z,pl.y)+.05){pl.vy=7.8;beep(300,.08,'sine',.05,200)}if(k==='punch'||k==='horn')attack();if(k==='reload')reloadGun();if(k==='cam')camMode=(camMode+1)%3}
addEventListener('keydown',e=>{if(e.code==='KeyM'&&(state==='play'||(state==='pause'&&!MV.on))){if(state==='play')openPause();openMap();return}if(e.code==='Escape'&&MV.on){closeMap();return}if(e.code==='Escape'||e.code==='KeyP'){state==='play'?openPause():state==='pause'&&closePause();return}if(state!=='play')return;if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault();if(!keys[e.code]){if(e.code==='KeyF'||e.code==='KeyE')nearAct&&e.code==='KeyE'?nearAct.go():press('enter');if(e.code==='Space')press('jump');if(e.code==='KeyJ')press(pl.veh?'horn':'punch');if(e.code==='KeyC')press('cam');if(/^Digit[1-5]$/.test(e.code)){const l=ownedList(),k=l[+e.code[5]-1];k&&selectWeapon(k)}if(e.code==='KeyR')reloadGun();if(e.code==='KeyQ')cycleWeapon()}keys[e.code]=1});
addEventListener('keyup',e=>keys[e.code]=0);addEventListener('blur',clearInput);
document.querySelectorAll('.pad button').forEach(b=>{const k=b.dataset.k;b.addEventListener('pointerdown',e=>{e.preventDefault();initAudio();b.setPointerCapture(e.pointerId);if(k==='run'){runLock=!runLock;b.classList.toggle('on',runLock);return}held[k]=1;b.classList.add('held');press(k)});for(const ev of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>{held[k]=0;b.classList.remove('held')});b.addEventListener('contextmenu',e=>e.preventDefault())});
(()=>{const st=$('stick');let id=null;const mv=e=>{if(e.pointerId!==id)return;const r=st.getBoundingClientRect();let x=(e.clientX-r.left-r.width/2)/45,y=(e.clientY-r.top-r.height/2)/45;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}touch.x=x;touch.y=-y;$('knob').style.transform=`translate(${x*37}px,${y*37}px)`};
 st.addEventListener('pointerdown',e=>{id=e.pointerId;st.setPointerCapture(id);mv(e)});st.addEventListener('pointermove',mv);for(const ev of['pointerup','pointercancel'])st.addEventListener(ev,e=>{if(e.pointerId===id){id=null;touch.x=touch.y=0;$('knob').style.transform=''}})})();
(()=>{let id=null,lx=0,ly=0;cv.addEventListener('pointerdown',e=>{id=e.pointerId;lx=e.clientX;ly=e.clientY;cv.setPointerCapture(id)});cv.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;camYaw-=(e.clientX-lx)*.007*opts.sens;camPitch=clamp(camPitch+(e.clientY-ly)*.004*opts.sens,-.05,1.2);lx=e.clientX;ly=e.clientY;camDrag=2});for(const ev of['pointerup','pointercancel'])cv.addEventListener(ev,()=>id=null)})();
// ---------- update ----------
const pick_=a=>a[Math.floor(Math.random()*a.length)];
const WEATHER={clear:[0,0,0],fog:[0,1,.15],rain:[.75,.2,1],storm:[1,.3,1]};
function updateWeather(dt){if(opts.weather==='auto'){weatherT-=dt;if(weatherT<=0){const was=weather;weather=pick_(weather==='clear'?['rain','fog','clear','storm','rain']:['clear','clear','rain','fog']);weatherT=weather==='clear'?90+Math.random()*80:45+Math.random()*50;if(was!==weather)toast({clear:'The sky is clearing',fog:'Fog is rolling in',rain:'It has started to rain',storm:'A storm is coming'}[weather])}}else weather=opts.weather;
 const[r,f,w]=WEATHER[weather],k=Math.min(1,dt*.35);rain+=(r-rain)*k;fogK+=(f-fogK)*k;wet+=(w-wet)*k*(w>wet?1:.35);
 flashSky=Math.max(0,flashSky-dt*3);if(weather==='storm'&&rain>.6&&Math.random()<dt*.09){flashSky=1;setTimeout(()=>beep(55,1.6,'sawtooth',.16,-25),300+Math.random()*900)}rainSound()}
let rainG=null;function rainSound(){if(!ac)return;if(!rainG){const b=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const s=ac.createBufferSource();s.buffer=b;s.loop=true;const f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=2400;f.Q.value=.4;rainG=ac.createGain();rainG.gain.value=0;s.connect(f);f.connect(rainG);rainG.connect(ac.destination);s.start()}rainG.gain.value=opts.sound&&state==='play'?rain*.06:0}
// the train runs the length of the northern line and waits at each station
const train={x:-600,dir:1,wait:0,v:0};
function updateTrain(dt){if(train.wait>0){train.wait-=dt;return}const next=STATIONS.map(s=>(s-train.x)*train.dir).filter(d=>d>.5).sort((a,b)=>a-b)[0],end=1520-train.x*train.dir,gap=Math.max(0,Math.min(next??1e9,end));
 train.v+=(Math.min(24,Math.max(2,gap*.28))-train.v)*Math.min(1,dt*2);const step=train.v*dt;if(step>=gap){train.x+=gap*train.dir;if(next!==undefined&&next<=end)train.wait=10;else{train.dir*=-1;train.wait=4}train.v=0}else train.x+=step*train.dir;
 if(train.v<3)return;const hit=o=>Math.abs(o.z-RAIL_Z)<2.2&&Math.abs(o.x-train.x)<58&&(o.y||0)<3;if(!pl.veh&&hit(pl)){damage(60);pl.z=RAIL_Z+4}for(const v of vehicles)if(!v.dead&&hit(v)){v.z=RAIL_Z+(v.z>RAIL_Z?4.5:-4.5);hurtV(v,80,v.x,RAIL_Z);v.vx+=train.dir*train.v*.6}}
function update(dt){time+=dt;updateNav(dt);updateWeapons(dt);updateStadium(dt);updateWeather(dt);updateTrain(dt);tod=(tod+dt/30)%24;lightT=(lightT+dt)%20;nsGreen=lightT<10;amber=lightT%10>8.4;
 pl.cool-=dt;pl.punch-=dt;shake=Math.max(0,shake-dt);
 const kx=((keys.KeyD||keys.ArrowRight)?1:0)-((keys.KeyA||keys.ArrowLeft)?1:0),ky=((keys.KeyW||keys.ArrowUp)?1:0)-((keys.KeyS||keys.ArrowDown)?1:0);
 const mx=clamp(kx+touch.x,-1,1),my=clamp(ky+touch.y,-1,1);
 if(pl.veh){const v=pl.veh;let thr=(held.gas||ky>0?1:0)-(held.brake||ky<0?1:0);if(v.fuel<=0)thr=Math.min(thr,.25);v.fuel=Math.max(0,v.fuel-Math.abs(thr)*dt*.35);
  const sp_=pl.steer||(pl.steer=new Spring(60,10,.6));sp_.target=-mx;physics(v,dt,thr,clamp(sp_.simulate(dt),-1,1),keys.Space||held.hand,false);pl.x=v.x;pl.z=v.z;pl.y=v.y;pl.a=v.a;pl.spd=Math.abs(v.spd);
  if(camDrag<=0&&pl.spd>2)camYaw+=angDiff(v.spd<-2?v.a+Math.PI:v.a,camYaw)*Math.min(1,dt*3)}
 else{const m=Math.min(1,Math.hypot(mx,my)),run=runLock||keys.ShiftLeft||keys.ShiftRight,sp=m*(run?9:4.2);
  if(m>.08){const s=Math.sin(camYaw),c=Math.cos(camYaw),dx=s*my-c*mx,dz=c*my+s*mx;pl.a+=angDiff(Math.atan2(dx,dz),pl.a)*Math.min(1,dt*12);const l=Math.hypot(dx,dz);pl.x+=dx/l*sp*dt;pl.z+=dz/l*sp*dt}
  pl.spd=m>.08?sp:0;pl.anim+=pl.spd*dt*1.7;collide(pl,.45,pl.y);for(const v of vehicles){if(Math.abs(v.y-pl.y)>2)continue;const dx=pl.x-v.x,dz=pl.z-v.z,s=Math.sin(v.a),c=Math.cos(v.a),f=dx*s+dz*c,r=dx*c-dz*s,hw=v.T.w/2+.4,hl=v.T.l/2+.4;
   if(Math.abs(f)<hl&&Math.abs(r)<hw){const vs=Math.hypot(v.vx,v.vz);if(vs>7){damage(vs*1.5);beep(80,.2,'sawtooth',.15)}const pr=hw-Math.abs(r),pf=hl-Math.abs(f);if(pr<pf){const k=Math.sign(r||1)*pr;pl.x+=c*k;pl.z-=s*k}else{const k=Math.sign(f||1)*pf;pl.x+=s*k;pl.z+=c*k}}}
  pl.x=clamp(pl.x,BOUNDS.x0,BOUNDS.x1);pl.z=clamp(pl.z,BOUNDS.z0,BOUNDS.z1);
  const g=groundH(pl.x,pl.z,pl.y);pl.vy-=20*dt;pl.y+=pl.vy*dt;if(pl.y<=g){pl.y=g;pl.vy=0}}
 camDrag-=dt;
 for(let i=vehicles.length-1;i>=0;i--){const v=vehicles[i];if(v.driver)continue;
  if(v.wreck!==undefined){v.wreck-=dt;if(Math.random()<dt*8)burst(v.x,v.y+1.6,v.z,0x555555,1);if(v.wreck<0&&dist(v,pl)>25){vehicles.splice(i,1);if(v.traffic)newTraffic();continue}}
  if(v.cop)continue;
  if(v.ai){if(dist(v,pl)>260)trafficSpawn(v);else driveAI(v,dt)}
  else if(Math.abs(v.vx)+Math.abs(v.vz)>.05||v.vy||v.bumped){physics(v,dt,0,0,true,false);if(v.bumped){v.bumped=Math.max(0,v.bumped-dt);if(!v.bumped&&v.traffic&&!v.dead&&dist(v,pl)>45){trafficSpawn(v)}else if(!v.bumped)v.bumped=1}}
  if(v.traffic&&!v.ai&&!v.keep&&!v.dead&&dist(v,pl)>200){v.bumped=0;trafficSpawn(v)}}
 updatePolice(dt);vehicleContacts();updatePeds(dt);updateMission(dt);
 if(state!=='play')return;
 if(pl.hp<100&&!wanted)pl.hp=Math.min(100,pl.hp+dt*.8);
 if(pl.veh&&pl.veh.hp<pl.veh.T.hp*.3&&Math.random()<dt*10)burst(pl.veh.x,pl.veh.y+1.4,pl.veh.z,0x777777,1);
 for(const p of parts){p.t-=dt;p.x+=p.vx*dt;p.y=Math.max(.1,p.y+p.vy*dt);p.z+=p.vz*dt;p.vy-=14*dt}parts=parts.filter(p=>p.t>0);for(const t of tracers)t.t-=dt;tracers=tracers.filter(t=>t.t>0);
 nearAct=contextAction();
 saveT+=dt;if(saveT>15&&!ms&&!wanted){saveT=0;save()}}
const pay=(n,ok)=>{if(S.money<n){toast('Not enough money');return false}S.money-=n;beep(500,.2);if(ok)toast(ok);return true};
const closest=(list,r)=>list.find(p=>dist(pl,p)<r);
function contextAction(){const i=nextM(),v=pl.veh;
 if(!ms&&i>=0&&dist(pl,MISSIONS[i].start)<7&&pl.y<3){if(wanted)return{label:'Lose the police first',go(){toast('Lose the police first')}};return{label:'Start mission: '+MISSIONS[i].name,go:()=>startMission(i)}}
 if(v){if(Math.abs(v.spd)>=4)return null;
  if(closest(GARAGES,13)){if(v.hp<v.T.hp-1||v.dents.length)return{label:'Repair vehicle ₹500',go(){if(pay(500,'Vehicle repaired'))repairV(v)}};if((S.tune||0)<2)return{label:'Engine upgrade ₹'+(S.tune?'9,000':'4,000'),go(){if(pay(S.tune?9000:4000,'Engine upgraded'))S.tune=(S.tune||0)+1}};return{label:'New paint ₹800',go(){if(pay(800,'Fresh paint'))paint(v,pick_([0xd7263d,0x1b6fd1,0xf4f4f4,0x222428,0xf2a900,0x7a2fbf,0x0f9d76]))}}}
  if(closest(PUMPS,22))return{label:'Fill petrol ₹300',go(){if(pay(300,'Tank full'))v.fuel=100}};return null}
 if(pl.y>3)return null;
 {const fa=footballAction();if(fa)return fa}
 if(!wanted&&dist(pl,PLACES.gun)<5)return{label:'Pappu Armoury: buy equipment',go:openShop};
 {const pa=placeAction();if(pa)return pa}
 if(closest(STALLS,6))return{label:'Drink chai ₹20',go(){if(pay(20,'Kadak chai. Health restored a little'))pl.hp=Math.min(100,pl.hp+25)}};
 if(dist(pl,PLACES.clothes)<8)return{label:'Buy a new look ₹400',go(){if(pay(400)){S.outfit=(S.outfit+1)%OUTFITS.length;toast('New outfit: '+OUTFITS[S.outfit][0])}}};
 if(PLACES.grandmall&&dist(pl,PLACES.grandmall)<12)return{label:'Food court meal ₹150',go(){if(pay(150,'Chole bhature! Full health'))pl.hp=100}};
 if(wanted)return null;let best=null,bd=2.6;for(const n of peds){if(n.down||n.cop||n.flee>0||n.talk>0)continue;const d=dist(n,pl);if(d<bd){bd=d;best=n}}
 return best?{label:best.patrol?'Talk to constable':'Talk',go:()=>talkTo(best)}:null}
function updatePeds(dt){for(let i=peds.length-1;i>=0;i--){const n=peds[i];
 if(n.down){n.down-=dt;if(n.down<=0||dist(n,pl)>120){peds.splice(i,1);if(!n.cop)spawnPed(true,n.patrol?{patrol:true}:undefined)}continue}
 if(!n.cop&&!n.keep&&dist(n,pl)>150){peds.splice(i,1);spawnPed(true,n.patrol?{patrol:true}:undefined);continue}
 for(const v of vehicles){if(Math.abs(v.x-n.x)>8||Math.abs(v.z-n.z)>8||Math.abs(v.y-n.y)>2)continue;const sp=Math.hypot(v.vx,v.vz);if(sp>5&&dist(v,n)<v.T.w/2+1){n.down=14;burst(n.x,1,n.z,0xffe0a0,8);if(v.driver)crime(n.cop?30:14,'Pedestrian hit');break}}
 if(n.down)continue;let sp=n.spd,tx,tz;
 if(n.cop){const d=dist(n,pl);tx=pl.x;tz=pl.z;sp=d>1.6?5.6:0;n.cool-=dt;if(d<1.9&&wanted>1&&n.cool<=0){n.cool=1.2;n.punch=.3;if(!pl.veh)damage(6)}if(d>110){peds.splice(i,1);continue}}
 else if(n.flee>0){n.flee-=dt;sp=5.5;tx=n.x*2-pl.x;tz=n.z*2-pl.z;if(n.flee<=0)pedBlock(n,n.x,n.z)}
 else if(n.talk>0){n.talk-=dt;sp=0;tx=n.x;tz=n.z}
 else{const w=n.block[n.wp];tx=w[0];tz=w[1];if(Math.hypot(tx-n.x,tz-n.z)<1){n.wp=(n.wp+n.dir)%4}}
 const d=Math.hypot(tx-n.x,tz-n.z)||1;if(sp){n.a+=angDiff(Math.atan2(tx-n.x,tz-n.z),n.a)*Math.min(1,dt*8);n.x+=(tx-n.x)/d*sp*dt;n.z+=(tz-n.z)/d*sp*dt;collide(n,.4,n.y)}
 n.y=groundH(n.x,n.z,n.y);n.anim+=sp*dt*1.7;n.punch-=dt}}
// ---------- camera ----------
// follow point and angles are smoothed; the boom pulls in at once for walls and eases back out
// (that wall behaviour follows the third-person rig in iwolski99/ThreeJS-Game-Template, MIT)
function updateCamera(dt){if(state==='menu'){const a=time*.05-1.2;eye=[-262+Math.sin(a)*13,3.2,0+Math.cos(a)*5];look=[-280,1.4,-5];camSm=null;return}
 if(state==='cine'){cine.t+=dt;const p=MISSIONS[cine.i].start,a=cine.t*.16+.6;eye=[p.x+Math.sin(a)*13,4.5,p.z+Math.cos(a)*6];look=[p.x,1.6,p.z];camSm=null;return}
 const v=pl.veh,want=v?[v.T.l*1.05+2.6,v.T.l*1.7+5,v.T.l*.8+1.5][camMode]:[3.9,6.8,2.4][camMode],side=v?0:.55,rx=-Math.cos(camYaw)*side,rz=Math.sin(camYaw)*side;
 const goal=[pl.x+rx,pl.y+(v?(v.T.l>6?2.8:1.35):1.55),pl.z+rz];
 if(!camSm||Math.hypot(camSm.x-goal[0],camSm.z-goal[2])>12)camSm={x:goal[0],y:goal[1],z:goal[2],d:want,yaw:camYaw,p:camPitch};
 const f=k=>1-Math.exp(-k*dt);camSm.x+=(goal[0]-camSm.x)*f(v?26:18);camSm.z+=(goal[2]-camSm.z)*f(v?26:18);camSm.y+=(goal[1]-camSm.y)*f(10);camSm.yaw+=angDiff(camYaw,camSm.yaw)*f(20);camSm.p+=(camPitch-camSm.p)*f(20);
 look=[camSm.x,camSm.y,camSm.z];const yaw=camSm.yaw;
 let d=0;const pitch=camSm.p*(v?.75:.65),cp=Math.cos(pitch),sp=Math.sin(pitch);while(d<want){const t=d+.3,x=look[0]-Math.sin(yaw)*cp*t,z=look[2]-Math.cos(yaw)*cp*t,y=look[1]+sp*t;if(near(x,z).some(c=>c.h>2.5&&c.x1-c.x0>1&&y<c.h+.3&&x>c.x0-.35&&x<c.x1+.35&&z>c.z0-.35&&z<c.z1+.35))break;d=t}
 camSm.d=d<camSm.d?d:camSm.d+(d-camSm.d)*f(5);d=camSm.d;
 const s=shake*.35;eye=[look[0]-Math.sin(yaw)*cp*d+(Math.random()-.5)*s,Math.max(look[1]+sp*d+(v?.35:.1),.45)+(Math.random()-.5)*s,look[2]-Math.cos(yaw)*cp*d]}
// ---------- HUD ----------
const MS=.5,MW=3500,MH=2300,MX=1750,MZ=1700;
const mapCv=document.createElement('canvas');mapCv.width=MW*MS;mapCv.height=MH*MS;
function bakeMap(){const g=mapCv.getContext('2d');g.fillStyle='#567040';g.fillRect(0,0,mapCv.width,mapCv.height);g.setTransform(MS,0,0,MS,MX*MS,MZ*MS);for(const[x,z,w,d,c]of mapRects){g.fillStyle=c;g.fillRect(x-w/2,z-d/2,w,d)}g.setTransform(1,0,0,1,0,0)}
function icons(g,s){drawRoute(g,5*s);for(const l of allLocs())drawPin(g,l.x,l.z,(l.type==='stadium'?14:11)*s,l.type,NAV.dest&&NAV.dest.id===l.id);
 for(const v of vehicles)if(v.cop||v.patrol){g.fillStyle=v.cop&&Math.floor(time*4)%2?'#f33':'#36f';g.beginPath();g.arc(v.x,v.z,(v.cop?6:4)*s,0,7);g.fill()}
 g.fillStyle='#e8c040';g.fillRect(train.x-55,RAIL_Z-4,110,8);
 g.save();g.translate(pl.x,pl.z);g.rotate(Math.PI-pl.a);g.fillStyle='#fff';g.strokeStyle='#000';g.lineWidth=2*s;g.beginPath();g.moveTo(0,-13*s);g.lineTo(8*s,9*s);g.lineTo(-8*s,9*s);g.closePath();g.fill();g.stroke();g.restore()}
function drawMini(){const g=$('mini').getContext('2d'),z=MZL[mzi];g.fillStyle='#2a79a8';g.fillRect(0,0,200,200);g.save();g.translate(100,100);g.scale(z,z);g.translate(-pl.x,-pl.z);g.drawImage(mapCv,-MX,-MZ,MW,MH);icons(g,.9/z);g.restore();
 if(NAV.dest){let dx=(NAV.dest.x-pl.x)*z,dy=(NAV.dest.z-pl.z)*z;const d=Math.hypot(dx,dy);if(d>86){dx*=86/d;dy*=86/d;g.fillStyle='#ff2d95';g.strokeStyle='#000';g.lineWidth=2;g.beginPath();g.arc(100+dx,100+dy,8,0,7);g.fill();g.stroke()}}
 const t=target();if(t){let dx=(t.x-pl.x)*z,dy=(t.z-pl.z)*z;const d=Math.hypot(dx,dy);if(d>88){dx*=88/d;dy*=88/d}g.fillStyle=ms?'#30e0ff':'#ffc020';g.strokeStyle='#000';g.lineWidth=2;g.beginPath();g.arc(100+dx,100+dy,8,0,7);g.fill();g.stroke()}}
function drawBig(){const c=$('bigmap'),g=c.getContext('2d'),k=c.width/MW;g.setTransform(1,0,0,1,0,0);g.drawImage(mapCv,0,0,c.width,c.height);g.setTransform(k,0,0,k,MX*k,MZ*k);icons(g,3.4);
 g.fillStyle='#fff';g.strokeStyle='#000';g.lineWidth=14;g.font='900 62px sans-serif';for(const[t,x,z]of[['OLD CITY',0,90],['INDUSTRIAL ZONE',-1230,-100],['RESIDENCY',-760,-540],['BUSINESS DISTRICT',0,-950],['GOLF LINKS',1200,-860],['GRAND MALL',900,-120],['EAST ENCLAVE',1280,100],['AIRPORT',520,-60],['SEA ROAD',0,540],['RAILWAY LINE',520,-1600]]){g.strokeText(t,x,z);g.fillText(t,x,z)}
 const t=target();if(t){g.fillStyle=ms?'#30e0ff':'#ffc020';g.beginPath();g.arc(t.x,t.z,34,0,7);g.fill()}g.setTransform(1,0,0,1,0,0)}
let hudT=0;
function hud(dt){drawWBar();hudT-=dt;toastT-=dt;if(toastT<=0)$('toast').hidden=true;flash=Math.max(0,flash-dt);$('flash').style.opacity=flash;
 const v=pl.veh;if(engG){const on=v&&state==='play'&&opts.sound;engG.gain.value=on?.028+(held.gas||keys.KeyW?.016:0):0;if(v){const f=34+v.rpm*(v.type==='bus'||v.type==='truck'?70:v.type==='sbike'||v.type==='bike'?190:135);eng.frequency.value=f;eng2.frequency.value=f*1.505;engF.frequency.value=240+v.rpm*900}}
 if(hudT>0)return;hudT=.08;
 $('money').textContent='₹'+S.money.toLocaleString('en-IN');$('clock').textContent=String(Math.floor(tod)).padStart(2,'0')+':'+String(Math.floor(tod%1*60)).padStart(2,'0')+(weather!=='clear'?' · '+weather:'');$('hp').style.width=pl.hp+'%';
 $('stars').textContent=wanted?'★'.repeat(wanted)+'☆'.repeat(5-wanted):'';$('stars').className=wanted&&unseen>1&&Math.floor(time*3)%2?'hide':'';
 $('padFoot').hidden=!!v;$('padCar').hidden=!v;$('speedo').hidden=!v;if(v){$('kmh').textContent=Math.round(Math.abs(v.spd)*3.6)+' km/h';$('gear').textContent=v.spd<-.5?'R':v.gear;$('rpm').style.width=Math.round(v.rpm*100)+'%';$('vname').textContent=v.T.n+' · body '+Math.round(v.hp/v.T.hp*100)+'% · petrol '+Math.round(v.fuel)+'%'}
 const t=target(),d=t?Math.round(dist(pl,t))+' m':'';let h='';
 if(ms){const m=MISSIONS[ms.i],s=m.steps[ms.step];h=`<b>${m.name}</b>${s.text}${s.t==='race'?' ('+ms.cp+'/'+s.pts.length+')':''}${t&&s.t!=='lose'?' · '+d:''}${ms.left?' · '+Math.ceil(ms.left)+' s left':''}`}else if(t)h=`<b>Next: ${MISSIONS[nextM()].name}</b>Go to the yellow marker · ${d}`;else h='<b>Free roam</b>All missions complete';
 if(bust>.3)h+='<b>Police are arresting you. Move!</b>';$('mission').innerHTML=h;
 $('prompt').hidden=!nearAct;if(nearAct)$('prompt').textContent=nearAct.label;if(NAV.dest)syncNavUi();drawMini()}
// ---------- menus ----------
const TRAFFIC=()=>[10,16,23,30][opts.q],WALKERS=()=>[18,32,56,80][opts.q];
function newTraffic(){const v=mkV(pick_(['hatch','hatch','hatch','sports','super','suv','suv','auto','auto','auto','bike','bike','sbike','bus','truck','truck']),0,0);v.traffic=true;trafficSpawn(v)}
function newPatrol(){const v=mkV('police',0,0);v.traffic=true;v.patrol=true;trafficSpawn(v)}
// add or remove traffic and walkers until the numbers match the graphics setting
function fillCity(){let t=vehicles.filter(v=>v.traffic&&!v.patrol).length;while(t<TRAFFIC()){newTraffic();t++}
 for(let i=vehicles.length-1;i>=0&&t>TRAFFIC();i--){const v=vehicles[i];if(v.traffic&&!v.patrol&&!v.keep&&dist(v,pl)>30){vehicles.splice(i,1);t--}}
 let n=peds.filter(p=>!p.cop&&!p.keep).length;while(n<WALKERS()){spawnPed(n>10);n++}for(let i=peds.length-1;i>=0&&n>WALKERS();i--){const p=peds[i];if(!p.cop&&!p.keep&&!p.patrol&&dist(p,pl)>20){peds.splice(i,1);n--}}}
function streamSome(x,z,n){for(let i=0;i<n;i++)streamWorld(x,z)}
function populate(){vehicles.length=0;peds.length=0;parts=[];tracers=[];setWanted(0);
 [['hatch',-288,-6.6,0x1b6fd1],['sports',-280,-6.6,0xf2a900],['suv',-272,-6.6,0x222428],['super',-264,-6.6,0x7a2fbf],['auto',-305,-6.6],['bike',-311,-6.6,0xd7263d],['sbike',-316,-6.6,0x1fbf55]].forEach(([t,x,z,c])=>mkV(t,x,z,Math.PI/2,c).keep=true);
 const p=mkV('police',-26,153,Math.PI/2);p.keep=true;p.parkedCop=true;
 const park=(P,list)=>{if(!P)return;for(const[t,dx,dz]of list){const v=mkV(t,P.x+dx,P.z+dz,Math.PI/2);v.keep=true;if(t==='police')v.parkedCop=true}};
 park(PLACES.grandmall,[['suv',-24,15],['super',-14,15],['hatch',22,15],['sports',32,15]]);park(PLACES.dealer,[['sports',-11,7],['super',-3.5,7],['suv',4,7],['hatch',11.5,7]]);park(PLACES.dealer2,[['super',-11,7],['sports',-3.5,7],['hatch',4,7],['suv',11.5,7]]);park(PLACES.police2,[['police',-16,2],['police',16,2]]);park(PLACES.station,[['auto',-20,6],['auto',-14,6],['auto',-8,6],['bus',20,6]]);park(PLACES.industry,[['truck',0,0],['truck',14,0]]);
 for(let i=0;i<3;i++)newPatrol();
 for(const P of[PLACES.police,PLACES.police2])if(P)for(let i=0;i<2;i++){const n=mkPed(P.x+i*7-3,P.z+3,{patrol:true,keep:true});pedBlock(n,P.x,P.z)}
 fillCity()}
function goFullscreen(){if(!matchMedia('(pointer:coarse)').matches)return;const e=document.documentElement;try{const p=e.requestFullscreen?.({navigationUI:'hide'});p?.then(()=>screen.orientation?.lock?.('landscape').catch(()=>{})).catch(()=>{})}catch(x){}}
function begin(isNew){initAudio();goFullscreen();S=fresh();if(!isNew)Object.assign(S,store.get('rta-save')||{});ms=null;clearDest(true);pl.veh=null;pl.x=S.x;pl.z=S.z;rain=wet=fogK=0;weather=opts.weather==='auto'?'clear':opts.weather;weatherT=70;streamSome(pl.x,pl.z,3);pl.y=0;pl.vy=0;pl.hp=S.hp>0?S.hp:100;tod=S.time;camYaw=Math.PI/2;camPitch=.24;dressPlayer();populate();fbReset();
 $('menu').hidden=true;$('hud').hidden=false;state='play';if(isNew){save();toast('Walk to a car and tap Enter car. Yellow marker starts a mission.')}}
function setQuality(q,auto){q=clamp(q|0,0,3);const was=opts.q;opts.q=q;if(!auto){try{localStorage.removeItem('rta-safe')}catch(e){}qualityLocked=false;userQ=true;tuneGood=0}store.set('rta-opts',opts);syncOptions();if(state!=='menu'&&state!=='loading'&&q!==was)fillCity();if(!auto)toast('Graphics: '+QNAME[q]+' (saved)')}
let userQ=false,tuneGood=0;
function syncOptions(){for(const b of document.querySelectorAll('.gfxseg button'))b.classList.toggle('on',+b.dataset.q===opts.q);for(const e of document.querySelectorAll('.gfxnow'))e.textContent=e.tagName==='B'&&e.closest('#bGfx')?QNAME[opts.q].toUpperCase():QNAME[opts.q];for(const e of document.querySelectorAll('.gfxdesc'))e.textContent=QDESC[opts.q];for(const s of document.querySelectorAll('[data-opt]')){const k=s.dataset.opt;s.value=k==='sound'?(opts.sound?1:0):opts[k]}for(const o of document.querySelectorAll('.sensv'))o.textContent=(+opts.sens).toFixed(1)+'×'}
function openPause(){state='pause';clearInput();$('pause').hidden=false;$('bAbort').hidden=!ms;syncOptions();drawBig();if(engG)engG.gain.value=0;if(rainG)rainG.gain.value=0}
function closePause(){closeMap();$('dak').hidden=true;DK.talking=false;if(DK.st==='talk')DK.st='idle';$('pause').hidden=true;$('shop').hidden=true;state='play'}
function showMenu(){$('bNew').hidden=false;state='menu';$('pause').hidden=true;$('hud').hidden=true;$('menu').hidden=false;$('mMain').hidden=false;$('mSettings').hidden=$('mHelp').hidden=$('mGfx').hidden=true;syncOptions();$('bCont').hidden=!store.get('rta-save');$('bNew').textContent='New game';confirmNew=false}
let confirmNew=false;
$('bNew').onclick=()=>{if(store.get('rta-save')&&!confirmNew){confirmNew=true;$('bNew').textContent='Tap again to erase your save';return}begin(true)};
$('bCont').onclick=()=>begin(false);$('pauseBtn').onclick=openPause;$('bResume').onclick=closePause;$('bSave').onclick=()=>{if(ms||wanted){$('bSave').textContent='Finish the mission or chase first';setTimeout(()=>$('bSave').textContent='Save game',1800);return}save(true);$('bSave').textContent='Saved';setTimeout(()=>$('bSave').textContent='Save game',1200)};
for(const sg of document.querySelectorAll('.gfxseg')){sg.innerHTML=QNAME.map((n,i)=>`<button data-q="${i}">${n}</button>`).join('');sg.addEventListener('click',e=>{const b=e.target.closest('button');if(b)setQuality(+b.dataset.q)})}
for(const s of document.querySelectorAll('[data-opt]')){const k=s.dataset.opt;s.addEventListener(s.type==='range'?'input':'change',()=>{opts[k]=k==='weather'?s.value:k==='sound'?s.value==='1':+s.value;store.set('rta-opts',opts);syncOptions();if(k==='q'&&state!=='menu'&&state!=='loading')fillCity();if(k==='weather'&&s.value!=='auto'){weather=s.value;const[r,f,w]=WEATHER[weather];rain=r;fogK=f;wet=w}})}
const panel=id=>{for(const p of['mMain','mSettings','mHelp','mGfx'])$(p).hidden=p!==id};$('bSettings').onclick=()=>{syncOptions();panel('mSettings')};$('bGfx').onclick=()=>{syncOptions();panel('mGfx')};$('bHelp').onclick=()=>panel('mHelp');for(const b of document.querySelectorAll('.back'))b.onclick=()=>panel('mMain');$('bFull').onclick=goFullscreen;$('rotateOk').onclick=()=>$('rotate').classList.add('off');
$('bOutfit').onclick=()=>{S.outfit=(S.outfit+1)%OUTFITS.length;dressPlayer();$('bOutfit').textContent='Outfit: '+OUTFITS[S.outfit][0]+' (tap to change)'};
$('bSkip').onclick=()=>{tod=(tod+4)%24;$('bSkip').textContent='Time is now '+Math.floor(tod)+':00 (skip 4 hours)'};
$('bAbort').onclick=()=>{closePause();fail('You quit the mission.')};$('bMenu').onclick=()=>{if(!ms&&!wanted)save();clearTarget();ms=null;showMenu()};
$('mzIn').onclick=()=>miniZoom(1);$('mzOut').onclick=()=>miniZoom(-1);$('mapBtn').onclick=()=>{if(state==='play'){openPause();openMap()}};$('navInfo').onclick=()=>clearDest();mapInit();$('bigmap').onclick=()=>openMap();
$('shopClose').onclick=closeShop;$('dakClose').onclick=closeDak;$('wbar').addEventListener('pointerdown',e=>{const b=e.target.closest('button[data-w]');if(b){e.preventDefault();selectWeapon(b.dataset.w)}});$('endBtn').onclick=()=>{$('end').hidden=true;state='play'};$('cineBtn').onclick=cineNext;$('prompt').onclick=()=>nearAct&&nearAct.go();
document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play')openPause()});
// ---------- boot ----------
const TIPS=['Tip: stop beside a garage to repair, upgrade or repaint your vehicle.','Tip: wet roads mean less grip. Brake early.','Tip: patrol cars that see a crime join the chase at once.','Tip: the Pause screen has a map of the whole city.','Tip: walk up to people to talk to them.','Tip: the RTA Stadium (S on the map) has Daksh, a football and a live scoreboard.','Tip: buy a pistol, rifle, grenade or smoke bomb at Pappu Armoury. They are fictional game props.'];
async function boot(){const say=(t,p)=>{$('loading').textContent=t;{const B=window.RTA_BASE||0;p=B+p*(100-B)/100}$('loadbar').style.width=p+'%';$('loadpct').textContent=Math.round(p)+'%';window.RTA_LAST=Date.now();(window.RTA_T=window.RTA_T||[]).push([t,Math.round(performance.now())]);window.rtaHideWait&&window.rtaHideWait()};const wait=()=>new Promise(r=>requestAnimationFrame(()=>setTimeout(r,20)));$('tip').textContent=TIPS[Math.floor(Math.random()*TIPS.length)];
 if(window.RTA_NOGL){const w=window.RTA_NOGL;$('loader').hidden=true;return rtaFatal('This phone cannot show the 3D game',w.ver==='WebGL 1 only'?'Your browser only offers the older WebGL 1. This game uses a newer Three.js that needs WebGL 2 (Chrome 80 or newer on a phone from about 2017 or later). Please update Chrome, or try a newer phone.':'Your browser has 3D graphics (WebGL) turned off or unavailable. In Chrome, open Settings, then turn on Use hardware acceleration, update Chrome and restart it. Private or battery-saver modes can also switch it off.')}
 try{const gl=renderer.getContext(),ex=gl.getExtension('WEBGL_debug_renderer_info');if(ex)glInfo.name=gl.getParameter(ex.UNMASKED_RENDERER_WEBGL);glInfo.maxTex=gl.getParameter(gl.MAX_TEXTURE_SIZE)}catch(e){}
 try{const img=await loadAssets(say);say('Painting textures',55);await wait();makeMaterials(img);vehicleMats();say('Building the city and its districts',66);await wait();buildWorld();say('Drawing the map',86);await wait();bakeMap();say('Lighting the sky',90);await wait();initSky();say('Filling the streets',94);await wait();streamSome(pl.x,pl.z,2);populate();tod=10;say('Ready',100);$('loader').hidden=true;showMenu();window.RTA_READY=true;setTimeout(()=>{startCellPasses(pl.x,pl.z,2);loadLateAssets()},400);try{localStorage.setItem('rta-boot','0')}catch(e){}
  if(safeMode)setTimeout(()=>toast('Low-power mode is on. Pick a higher level in Graphics Settings if your phone is fast.'),600);else if(LOADWARN.length)setTimeout(()=>toast('Some assets failed to load, using simple replacements'),600);
  let last=performance.now(),slowT=0,slowN=0,fc=0,errRun=0,blackTries=0;
  const isBlack=()=>{const g=renderer.getContext(),w=g.drawingBufferWidth,h=g.drawingBufferHeight,px=new Uint8Array(4);let lit=0;for(const[fx,fy]of[[.2,.85],[.5,.85],[.8,.85],[.5,.55],[.2,.55],[.8,.55],[.35,.3],[.65,.3]]){g.readPixels(fx*w|0,fy*h|0,1,1,g.RGBA,g.UNSIGNED_BYTE,px);if(px[0]+px[1]+px[2]>12)lit++}return lit===0};
  window.rtaIsBlack=isBlack;
  window.rtaContext=ok=>{if(!ok){rtaFatal('Graphics were interrupted','The phone paused 3D graphics, usually because of low memory or switching apps. The game is trying to restore the picture.',true)}else{rtaHideWait();toast('Graphics restored')}};
  const frame=now=>{const raw=(now-last)/1000,dt=Math.min(.05,raw);last=now;
   try{
    if(state==='play'&&tuneGood<3){if(raw>(userQ?.07:.04))slowT++;if(++slowN>=90){if(slowT/slowN>.6&&opts.q>0){setQuality(opts.q-1,true);toast('The game was running slowly, so graphics were lowered to '+QNAME[opts.q]+'. You can change this in Graphics Settings.');tuneGood=0}else tuneGood++;slowN=0;slowT=0}}
    if(state==='play')update(dt);else if(state==='menu'||state==='cine')time+=dt;updateCamera(dt);render();
    if(++fc===45||fc===200){if((state==='menu'||(tod>7&&tod<17))&&isBlack()){blackTries++;if(blackTries===1){setQuality(0,true);scene3.environment=null;envOff=true;toast('The picture looked blank, so graphics were reduced')}else rtaFatal('The screen is staying blank','Your phone is not drawing the 3D scene. Try the low-power mode, update Chrome, or close other apps and tabs.')}}
    if(state==='play')hud(dt);else{flash=0;$('flash').style.opacity=0}errRun=0}
   catch(e){console.error(e);if(++errRun===3&&opts.q>0)setQuality(opts.q-1,true);if(errRun>=40){errRun=0;rtaFatal('The game hit a problem','Something went wrong while drawing the game ('+(e&&e.message)+'). Your saved game is safe. Try again, or use low-power mode.')}}
   requestAnimationFrame(frame)};requestAnimationFrame(frame)}
 catch(e){console.error(e);$('loader').hidden=true;rtaFatal('The game could not load',(e&&e.message||'Unknown error')+'. This can happen on phones that are low on memory. Close other apps and tabs, then try again, or use low-power mode.')}}
boot();

