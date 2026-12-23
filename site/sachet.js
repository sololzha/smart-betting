'use strict';
// L'OTB Pack : un sachet holographique en 3D, gonflé et froissé, qu'on déchire du doigt. Les objets gagnés en sortent.
// sachet.exposer(zone) le montre dans la boutique ; sachet.ouvrir(zone, objets) attend qu'on le déchire puis rend la main.
{
const T=window.THREE,A='Anton,Impact,sans-serif',W=1000,H=1500,HAUT=4.7,LARGE=2.95;
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},G=v=>`rgb(${v},${v},${v})`;
const toile=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c},tex=(c,s)=>{const t=new T.CanvasTexture(c);t.anisotropy=8;if(s)t.encoding=T.sRGBEncoding;return t};
const calme=matchMedia('(prefers-reduced-motion: reduce)');

// ---------- impression du sachet : couleur, relief, brillance ----------
function pentas(k,x,y,r,tour){k.beginPath();for(let q=0;q<5;q++){const a=q*1.2566-1.571+tour;k.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}k.closePath()}
function ballon(k,x,y,r,plein){for(let i=0;i<5;i++){const a=i*1.2566-1.571;k.beginPath();k.moveTo(x+Math.cos(a)*r*.30,y+Math.sin(a)*r*.30);k.lineTo(x+Math.cos(a)*r*.60,y+Math.sin(a)*r*.60);k.stroke();for(const s of[-1,1]){const b=a+s*.6283;k.beginPath();k.moveTo(x+Math.cos(a)*r*.60,y+Math.sin(a)*r*.60);k.lineTo(x+Math.cos(b)*r*.72,y+Math.sin(b)*r*.72);k.lineTo(x+Math.cos(b)*r*1,y+Math.sin(b)*r*1);k.stroke()}}pentas(k,x,y,r*.30,0);plein?k.fill():k.stroke();if(plein)for(let i=0;i<5;i++){const a=i*1.2566-1.571+.6283;k.save();pentas(k,x+Math.cos(a)*r*1.02,y+Math.sin(a)*r*1.02,r*.31,.6283*2);k.fill();k.restore()}}
function logo(k,x,y,e,c){k.save();k.translate(x,y);k.scale(e,e);k.strokeStyle=k.fillStyle=c;k.lineCap=k.lineJoin='round';k.lineWidth=40;k.beginPath();k.moveTo(-92,10);k.lineTo(-28,72);k.lineTo(50,-24);k.stroke();k.beginPath();k.arc(96,-76,34,0,7);k.fill();k.restore()}
const mot=(k,t,x,y,p,c,sx=1)=>{k.save();k.translate(x,y);k.scale(sx,1);k.font=`400 ${p}px ${A}`;k.textAlign='center';k.textBaseline='alphabetic';k.fillStyle=c;k.fillText(t,0,0);k.restore()};
function peindre(mode){
const c=toile(W,H),k=c.getContext('2d',{willReadFrequently:mode>0}),m=(a,b,r)=>[a,b,r][mode];
k.fillStyle=m('#d9dce4',G(120),G(38));k.fillRect(0,0,W,H);k.strokeStyle=m('#8d93a3',G(62),G(110));k.lineWidth=11;k.lineJoin='round';k.fillStyle=m('#15161b',G(150),G(70));ballon(k,W*.5,H*.40,640,1);
k.save();k.translate(W/2,H*.625);k.rotate(-.16);k.fillStyle=m('#0d0e12',G(170),G(62));k.fillRect(-900,-190,1800,372);k.fillStyle=m('#ff3d2e',G(190),G(60));k.fillRect(-900,-222,1800,20);k.fillRect(-900,194,1800,20);mot(k,'OTB PACK',0,138,330,m('#ffffff',G(228),G(40)),.80);k.restore();logo(k,W/2-4,1262,.44,m('#ffffff',G(205),G(45)));
for(const y0 of[0,H-108]){k.fillStyle=m('#c3c7d1',G(120),G(80));k.fillRect(0,y0,W,108);for(let y=0;y<108;y+=12){k.fillStyle=m('#8b90a0',G(40),G(100));k.fillRect(0,y0+y,W,5)}}
return c}
function normales(c,f){const w=c.width,h=c.height,k=c.getContext('2d'),d=k.getImageData(0,0,w,h).data,a=new Float32Array(w*h),b=new Float32Array(w*h);for(let i=0;i<a.length;i++)a[i]=d[i*4]/255;for(let q=0;q<3;q++){for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;b[i]=(a[i]*2+a[i-1]+a[i+1]+a[i-w]+a[i+w])/6}a.set(b)}const o=toile(w,h),z=o.getContext('2d'),im=z.createImageData(w,h),n=im.data;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,X=-(a[y*w+Math.min(w-1,x+1)]-a[y*w+Math.max(0,x-1)])*f,Y=(a[Math.min(h-1,y+1)*w+x]-a[Math.max(0,y-1)*w+x])*f,l=Math.hypot(X,Y,1);n[4*i]=(X/l*.5+.5)*255;n[4*i+1]=(Y/l*.5+.5)*255;n[4*i+2]=(1/l*.5+.5)*255;n[4*i+3]=255}z.putImageData(im,0,0);return o}
const canal=c=>{const k=c.getContext('2d'),im=k.getImageData(0,0,W,H),d=im.data;for(let i=0;i<d.length;i+=4){d[i+2]=255;d[i]=0}k.putImageData(im,0,0);return c};

// ---------- forme : gonflée, plissée, soudée en haut et en bas ----------
const YS=1.54,YT=1.33,rnd=(s=>()=>(s=(s*16807)%2147483647)/2147483647)(77),PLIS=Array.from({length:26},(_,i)=>{const h=i%2?1:-1,x=(rnd()*2-1)*1.05,a=(rnd()-.5)*1.5;return[x,h*(1.52-rnd()*.1),x*.72+a*.42,h*(1.5-.35-rnd()*.75),.016+rnd()*.03]}).concat([[-1.1,.5,-.55,.2,.03],[1.12,-.3,.6,-.62,.032],[-1.12,-.7,-.7,-.35,.028],[1.1,.8,.66,.55,.026],[-1.1,1.0,-.5,.72,.03]]);
function pli(x,y){let z=0;for(const[a,b,c,d,p]of PLIS){const ux=c-a,uy=d-b,l=ux*ux+uy*uy,t=((x-a)*ux+(y-b)*uy)/l;if(t<-.05||t>1.05)continue;const e=((x-a)*uy-(y-b)*ux)/Math.sqrt(l);z+=p*(Math.exp(-Math.abs(e)/.045)-.7*Math.exp(-Math.abs(e-.07)/.05))*cl((1-t)*1.6)}return z}
function point(u,y,s){const q=Math.min(1,Math.abs(y)/YS),pr=Math.pow(1-Math.pow(q,3.4),.6),sx=Math.pow(1-Math.pow(Math.abs(u),2.7),.55),x=u*1.2*(1-.05*pr);let z=.37*pr*sx+.006;const b=Math.min(1,(YS-Math.abs(y))*6);if(b>0)z+=(pli(x*(s>0?1:-1)+(s>0?0:.13),y)+.018*Math.sin(x*2.3+y*1.9+s)*Math.sin(y*3.1-x*1.2))*sx*b;return[x,y,z*s]}
const dent=u=>Math.abs(((u*17+40)%1)-.5)*2,dech=u=>YT+.016*Math.sin(u*23)+.012*Math.sin(u*51+1)+.008*Math.sin(u*97);
function feuille(haut){const P=[],U=[],I=[],S=[],nu=170,nv=haut?46:210;for(const s of[1,-1]){const o=P.length/3;for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const u=i/nu*2-1,a=haut?dech(u):-1.8+.04*dent(u),b=haut?1.8-.04*dent(u):dech(u),y=a+(b-a)*j/nv,p=point(u,y,s);P.push(...p);S.push(s);U.push(s>0?u*.5+.5:.5-u*.5,(y+1.8)/3.6)}for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=o+j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;s>0?I.push(a,b,d,a,d,c):I.push(a,d,b,a,c,d)}}
const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U,2));g.setAttribute('cote',new T.Float32BufferAttribute(S,1));g.setIndex(I);g.computeVertexNormals();return g}
const uni={av:{value:-2},ou:{value:0},lum:{value:0},holo:{value:1},halo:{value:new T.Color('#ffe2a0')}};
function matiere(haut){const m=new T.MeshPhysicalMaterial({metalness:1,roughness:1,side:T.DoubleSide,envMapIntensity:1.35,clearcoat:.5,clearcoatRoughness:.18});
m.onBeforeCompile=s=>{Object.assign(s.uniforms,uni);s.vertexShader='attribute float cote;uniform float av,ou;varying vec3 vP;\n'+s.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
${haut?'float sN=max(0.,av-position.x),aN=min(sN/.30,5.2);objectNormal=vec3(objectNormal.x*cos(aN)+objectNormal.z*sin(aN),objectNormal.y,-objectNormal.x*sin(aN)+objectNormal.z*cos(aN));':''}`).replace('#include <begin_vertex>',`vec3 transformed=position;vP=position;
${haut?`float sC=max(0.,av-position.x);if(sC>0.){float R=.30+.03*sC,a=min(sC/R,5.2);transformed.x=av-(R-position.z)*sin(a);transformed.z=R-(R-position.z)*cos(a);transformed.y+=sC*.16;}`:`float k=smoothstep(0.,.55,av-position.x)*ou,mm=smoothstep(.1,1.34,position.y);transformed.z+=cote*k*mm*mm*.34*(1.-pow(abs(position.x)/1.21,2.));transformed.y-=k*mm*mm*.05*(cote>0.?1.6:0.);`}`);
s.fragmentShader='uniform float lum,holo;uniform vec3 halo;varying vec3 vP;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nbool dedans=!gl_FrontFacing;if(dedans)diffuseColor.rgb=vec3(.62,.62,.66);').replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nif(dedans)roughnessFactor=.42;')
.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
if(dedans)totalEmissiveRadiance+=halo*lum*smoothstep(1.4,.5,vP.y)*1.4;
if(holo>0.&&!dedans){float fz=1.-abs(dot(normalize(normal),normalize(vViewPosition)));vec3 ir=.5+.5*cos(6.283*(vec3(0.,.33,.67)+fz*2.1+vP.x*.22+vP.y*.34+normal.x*.6));float cl_=dot(diffuseColor.rgb,vec3(.333));diffuseColor.rgb*=mix(vec3(1.),ir*1.5+.25,.62*smoothstep(.2,.6,cl_));totalEmissiveRadiance+=ir*.07*smoothstep(.2,.6,cl_);}`)};
m.customProgramCacheKey=()=>'otb'+haut;return m}

// ---------- scène ----------
let R=null,S,cam,axe,corps,bande,lueur,mie,mp,mv,mg,mi=0,zone=null,marge=1,vu=true,gain=1;
const NB=70,coupe=new T.Plane(new T.Vector3(0,1,0),9);
let objs=[],part=0,vise=0,auto=false,ouvert=-1,prise=null,dern=0,saut=0,permis=false,pretes=false,finir=null,crans=0,depart=0;
function eclairer(){const st=new T.Scene();st.background=new T.Color(.07,.07,.08);for(const[x,y,z,w,h,i]of[[-4,3,4,1.1,6,10],[-1.4,4.5,5,.5,5,5],[4.6,.5,3,1.2,6,7],[0,6,0,7,2,6],[0,-5,3,7,1,1.5],[2.6,-1,5.5,.3,5,3],[0,0,-6,4,5,1]]){const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(i,i,i),side:T.DoubleSide}));m.position.set(x,y,z);m.lookAt(0,0,0);st.add(m)}S.environment=new T.PMREMGenerator(R).fromScene(st,.01).texture}
function preparer(){if(R)return true;try{R=new T.WebGLRenderer({antialias:true,alpha:true})}catch{return false}
R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.05;R.localClippingEnabled=true;S=new T.Scene();cam=new T.PerspectiveCamera(28,1,.1,60);axe=new T.Group();S.add(axe);eclairer();R.domElement.addEventListener('webglcontextrestored',eclairer);
const l=new T.DirectionalLight('#fff',1.2);l.position.set(-2,3,5);S.add(l);corps=new T.Mesh(feuille(0),matiere(0));bande=new T.Mesh(feuille(1),matiere(1));corps.frustumCulled=bande.frustumCulled=false;axe.add(corps,bande);
const c=toile(256,256),k=c.getContext('2d'),g=k.createRadialGradient(128,128,0,128,128,128);g.addColorStop(0,'rgba(255,236,190,.95)');g.addColorStop(.4,'rgba(255,190,90,.28)');g.addColorStop(1,'rgba(0,0,0,0)');k.fillStyle=g;k.fillRect(0,0,256,256);lueur=new T.Mesh(new T.PlaneGeometry(5.5,4.4),new T.MeshBasicMaterial({map:tex(c,1),blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:0}));lueur.position.set(0,1.5,-.8);axe.add(lueur);
mp=new Float32Array(NB*3).fill(99);mv=Array.from({length:NB},()=>[0,0,0,0]);mg=new T.BufferGeometry();mg.setAttribute('position',new T.BufferAttribute(mp,3));mie=new T.Points(mg,new T.PointsMaterial({color:'#eef0ff',size:.035,transparent:true}));mie.frustumCulled=false;axe.add(mie);
document.fonts.load('80px Anton').catch(()=>{}).finally(()=>{const x={map:tex(peindre(0),1),normalMap:tex(normales(peindre(1),6))},r=tex(canal(peindre(2)));for(const m of[corps.material,bande.material]){Object.assign(m,x,{roughnessMap:r,metalnessMap:r,needsUpdate:true});m.normalScale.set(.9,.9)}pretes=true});
new IntersectionObserver(v=>{vu=v[v.length-1].isIntersecting}).observe(R.domElement);new ResizeObserver(taille).observe(R.domElement);requestAnimationFrame(image);return true}
function taille(){if(!zone||!zone.clientWidth)return;const l=zone.clientWidth,h=zone.clientHeight;R.setPixelRatio(Math.min(devicePixelRatio||1,2));R.setSize(l,h,false);cam.aspect=l/h;const t=Math.tan(.2443),d=Math.max(HAUT*marge/2/t,LARGE*marge/2/t/cam.aspect);gain=Math.min(1.5,2*d*t*cam.aspect/LARGE);cam.position.set(0,marge<1?.1:.45,d);cam.lookAt(0,marge<1?0:.02,0);cam.updateProjectionMatrix()}
function jet(x,n){for(;n--;){const i=mi++%NB;mp.set([x+(Math.random()-.5)*.1,1.36,.1],i*3);mv[i]=[(Math.random()-.3)*2.2,1+Math.random()*2.2,Math.random()*1.8,1]}}
function vider(){for(const m of objs){axe.remove(m);metal.liberer(m)}objs=[]}
function fermer(){part=vise=0;auto=false;ouvert=-1;prise=null;crans=0;vider()}
// place tout pour un instant donné : part = déchirure de 0 à 1, ouvert = secondes depuis l'ouverture
function poser(n,dt){const t=n/1000;if(auto&&objs.length===3)vise=Math.min(1,vise+dt/.75);part+=(vise-part)*(1-Math.exp(-dt*(auto?16:24)));if(ouvert<0&&part>.97&&objs.length===3){ouvert=calme.matches?2.2:0;window.vibrer?.()}if(ouvert>=0)ouvert+=dt;const o=Math.max(0,ouvert);
uni.av.value=-1.25+part*2.55+(ouvert>=0?o*1.5:0);uni.ou.value=ss(0,.5,part)*.55+ss(0,.35,o)*.45*(ouvert>=0);uni.lum.value=part*.8+ss(0,.3,o);
const fuit=ss(0,.7,o);bande.position.set(fuit*2.6,fuit*1.7,fuit*2);bande.rotation.set(0,-fuit*1.2,-fuit*1.3);bande.visible=o<.75;
const desc=o<1.05?0:Math.pow((o-1.05)/.75,2);corps.position.y=-desc*5.4;corps.rotation.x=desc*.35;corps.visible=desc<1.3;lueur.position.y=1.45-desc*5;lueur.material.opacity=(part*.35+ss(0,.3,o)*.35)*(1-ss(1.2,1.9,o));lueur.scale.setScalar(.8+part*.25+ss(0,.5,o)*.2);
// trois objets : deux derrière, le plus rare au milieu
objs.forEach((m,i)=>{const q=o-.12-i*.16;m.visible=ouvert>=0&&q>-.1;const s=ss(0,.75,q),e=ss(.95+i*.05,1.75+i*.05,o),x=[-.96,.96,0][i]*gain,y=[.02,.02,-.18][i],a=m.userData.epais?.5:.62;m.position.set(x*e+[-.22,.22,0][i]*s*(1-e),(-.62+s*[2.2,2.1,1.75][i])*(1-e)+y*e+(e>=1&&!calme.matches?Math.sin(t*1.6+i)*.02:0),((m.userData.epais?-.22:-.1)+i*.1)*(1-e)+[-.35,-.35,.45][i]*e);m.scale.setScalar(a+([.37,.37,.44][i]*gain-a)*e);m.rotation.set(.04*e,(1-e)*(1-s)*.2+e*([.3,-.3,0][i]+(calme.matches?0:Math.sin(t*1.1+i)*.2)),[.1,-.1,0][i]*s*(1-e)+[.04,-.04,0][i]*e)});
for(let i=0;i<NB;i++){const v=mv[i];if(v[3]>0){v[1]-=5*dt;v[3]-=dt*.8;for(let a=0;a<3;a++)mp[i*3+a]+=v[a]*dt;if(v[3]<=0)mp[i*3]=99}}mg.attributes.position.needsUpdate=true;
const cal=calme.matches?0:ouvert>=0?1-ss(0,.6,o):1-.7*part;axe.rotation.set(Math.sin(t*.8)*.05*cal+.10*part*(1-ss(.9,1.5,o)),Math.sin(t*.95)*.34*cal,Math.sin(t*.6)*.015*cal);axe.position.y=ouvert>=0?-.55*ss(0,.5,o)*(1-ss(1,1.7,o)):-.12*part;coupe.constant=desc>1?99:-(corps.position.y+axe.position.y+1.0);
axe.scale.setScalar(permis?1-.12*Math.exp(-(n-depart)/90):1);
if(ouvert>1.75&&finir){finir();finir=null}}
function image(n){requestAnimationFrame(image);if(!vu||!pretes||!zone?.isConnected||document.querySelector('.loupe'))return;const dt=Math.min(.04,(n-dern)/1000||0);dern=n;if(auto&&ouvert<0&&objs.length===3&&(saut+=dt)>.03){saut=0;jet(uni.av.value,2)}poser(n,dt);R.render(S,cam)}
function installer(z,m){zone=z;marge=m;z.prepend(R.domElement);taille()}

window.sachet={
exposer(z){if(!preparer()){z.textContent='OTB Pack';return}permis=false;fermer();installer(z,.80)},
// déchire tout seul : bouton « Ouvrir »
lancer(){auto=true},
async ouvrir(z,objets){
if(!preparer())return;
fermer();permis=true;depart=performance.now();installer(z,1);
const fin=new AbortController(),ecoute=(n,f)=>z.addEventListener(n,f,{signal:fin.signal}),large=()=>Math.min(z.clientWidth,360)*.72;let bx=0;
ecoute('pointerdown',e=>{if(ouvert>=0||auto)return;bx=e.clientX-vise*large();prise=1;z.setPointerCapture(e.pointerId)});
ecoute('pointermove',e=>{if(!prise)return;const v=cl((e.clientX-bx)/large());if(v>vise){if(v-vise>.012)jet(-1.2+v*2.4,2);vise=v;if(v-crans>.12){crans=v;window.vibrer?.()}}if(vise>.86){auto=true;prise=null}});
for(const q of['pointerup','pointercancel'])ecoute(q,()=>{if(prise&&vise>.5)auto=true;prise=null});
const sorti=new Promise(r=>{finir=r}),dialogue=z.closest('dialog');dialogue.addEventListener('close',()=>{finir?.();finir=null},{once:true});
await metal.pret;
// on fabrique les trois objets pendant que le sachet attend le doigt
for(const o of objets){await new Promise(r=>setTimeout(r,60));if(!z.isConnected)break;const g=metal.former(o,.75),m=new T.Group();g.traverse(x=>{if(x.isMesh)x.material.clippingPlanes=[coupe]});m.add(g);m.visible=false;m.userData.epais=o.forme==='ballon'||o.forme==='coupe';axe.add(m);objs.push(m)}
await sorti;fin.abort()}
};
}
