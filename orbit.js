// Three parametrically swept surfaces in a small reflective studio.
(()=>{
'use strict';
const $=s=>document.getElementById(s), c=$('orbit'),stage=$('stage'),pause=$('freeze'),next=$('switch'),name=$('model'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
let gl;
try {gl=c.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'low-power'})}catch{}
if(!gl){stage.classList.add('poster');return}
const vs=`attribute vec3 p,n,t;
attribute vec2 uv;
uniform vec3 angle;
uniform float scale,ratio;
varying vec3 N,T,P;
varying vec2 v;
void main(){
 vec3 a=cos(angle),b=sin(angle);
 mat3 mx=mat3(1,0,0,0,a.x,b.x,0,-b.x,a.x);
 mat3 my=mat3(a.y,0,-b.y,0,1,0,b.y,0,a.y);
 mat3 mz=mat3(a.z,b.z,0,-b.z,a.z,0,0,0,1);
 mat3 r=mz*my*mx; P=r*p; N=r*n; T=r*t; v=uv;
 float d=1.0-P.z*.058;
 gl_Position=vec4(P.x*scale/ratio, P.y*scale,-P.z*.19,d);
}`;
const fs=`precision highp float;
varying vec3 N,T,P;
varying vec2 v;
uniform float material;
float band(float x,float k){return exp(-abs(x)*k);}
void main(){
 vec3 V=normalize(vec3(0.,0.,17.24)-P),nn=normalize(N),tanX=normalize(T);
 float f=v.x*6.283185*175.;
 float k=.5+.5*cos(f);
 float valley=pow(k,7.);
 vec3 norm=normalize(nn+tanX*(.095*sin(f)+.055*sin(f*2.))*k);
 vec3 R=reflect(-V,norm);
 float edge=1.-clamp(dot(nn,V),0.,1.);
 float y=R.y+.18*R.x+.13*R.z+.1*sin(3.*R.x);
 float x=R.x+.24*R.z+.13*sin(4.*R.y);
 float z=R.z+.12*R.x;
 vec3 ice=vec3(.64,.72,1.),lilac=vec3(.53,.28,1.),indigo=vec3(.14,.11,.46);
 if(material>.5 && material<1.5){ice=vec3(.48,.99,.91);lilac=vec3(.24,.63,1.);indigo=vec3(.02,.24,.37);}
 if(material>1.5){ice=vec3(1.,.82,.59);lilac=vec3(1.,.33,.12);indigo=vec3(.48,.1,.12);}
 vec3 light=vec3(.033,.03,.073)+indigo*(.6+.4*R.x);
 light+=ice*(.16+.2*R.x)*smoothstep(-.33,.7,y);
 light+=ice*(1.14*band(y-.58,6.)+.8*band(y-.74,42.)+.42*band(y-.83,33.));
 light+=vec3(.98,.98,1.)*(.8*band(x+.53,16.)+.43*band(x+.62,60.))*smoothstep(-.4,.45,R.y);
 light+=lilac*(1.45*band(y+.69,7.)+.75*band(y+.56,28.));
 light+=mix(lilac,ice,.58+.42*R.y)*1.25*band(x-.9,7.);
 light+=vec3(.9,.95,1.)*(.8*band(z+.09,18.)+.55*band(z-.69,19.))*smoothstep(.05,.65,-R.x);
 light+=vec3(.82,1.,.36)*band(x+.93,15.)*smoothstep(.02,.58,-R.y);
 light+=.32*lilac*band(z-.3,11.);
 light=mix(light,ice*1.2,pow(edge,3.)*.88);
 float occlusion=clamp(.61+.16*P.z+.139*length(P.xy),.27,1.);
 light*=occlusion*(1.-.48*valley);
 light+=.09*ice*pow(.5+.5*cos(f-1.3),8.);
 light+=vec3(.015)*(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5);
 gl_FragColor=vec4(light,1.);
}`;
function shader(src,type){const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
const program=gl.createProgram();
try{gl.attachShader(program,shader(vs,gl.VERTEX_SHADER));gl.attachShader(program,shader(fs,gl.FRAGMENT_SHADER));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('link')}catch(e){stage.classList.add('poster');return}
gl.useProgram(program);gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0);
const un=s=>gl.getUniformLocation(program,s),ang=un('angle'),size=un('scale'),aspect=un('ratio'),mat=un('material');
const vb=gl.createBuffer(),ib=gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);
for(const [attr,len,off] of [['p',3,0],['n',3,12],['t',3,24],['uv',2,36]]){
 const id=gl.getAttribLocation(program,attr);gl.enableVertexAttribArray(id);gl.vertexAttribPointer(id,len,gl.FLOAT,false,44,off)
}
const {cos,sin,PI}=Math,unit=a=>{let l=Math.hypot(...a);return a.map(x=>x/l)},sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d];
let type=0,count,phase=0,pitch=0,yaw=0,drag=null,run=!reduce.matches,shown=true,request=0,last=0,hover=[0,0],tilt=[0,0];
function curve(u){
 const r=1.29+.31*cos(4*u);
 switch(type){
 case 0:return [(.99*sin(u)+1.96*sin(2*u))*.73,(cos(u)-1.87*cos(2*u))*.73,-.85*sin(3*u)];
 case 1:return [1.93*cos(u),1.25*sin(2*u),1.07*sin(u)];
 default:return [r*cos(u)*1.26,r*sin(u)*1.26,.65*sin(4*u)];
 }}
function mesh(){
 let pts=[],tris=[];const U=480,W=64;
 for(let i=0;i<=U;i++){
  let u=i/U*2*PI,d=curve(u),t=unit(sub(curve(u+.0001),curve(u-.0001))),a=unit(cross(t,[0,0,1])),b=cross(t,a);
  for(let j=0;j<=W;j++){
   let v=j/W*2*PI,twist=type===2?u*2:u*3,r=[.565,.62,.54][type]*(1+.07*sin(3*u)+.04*sin(2*v+twist));
   let n=a.map((x,k)=>cos(v)*x+sin(v)*b[k]);
   pts.push(...d.map((x,k)=>x+n[k]*r),...n,...t,i/U,j/W);
   if(i<U&&j<W){let h=i*(W+1)+j;tris.push(h,h+1,h+W+1,h+1,h+W+2,h+W+1)}
  }
 }
 count=tris.length;
 gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(pts),gl.STATIC_DRAW);
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(tris),gl.STATIC_DRAW);
}
function render(){
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 const a=phase;
 gl.uniform3f(ang,pitch+.23+sin(a*.58)*.37+tilt[1],yaw-.14+cos(a*.76)*.28+tilt[0],.28+a*.29);
 gl.uniform1f(mat,type);
 const ratio=c.width/c.height;gl.uniform1f(aspect,ratio);
 gl.uniform1f(size,[.341,.352,.355][type]*Math.min(1,ratio));
 gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0)
}
function animate(now){
 request=0;if(!shown||document.hidden)return;
 const dt=Math.min(64,now-last);
 if(dt>=1000/32){
  if(run&&!drag)phase+=dt*.000235;
  last=now;tilt=tilt.map((q,i)=>q+(hover[i]-q)*.12);render()
 }
 if(run||drag||tilt.some((q,i)=>Math.abs(q-hover[i])>.001))wake()
}
function wake(){if(!request&&shown&&!document.hidden)request=requestAnimationFrame(animate)}
function fit(){const d=Math.min(devicePixelRatio||1,1.85,1250/Math.max(c.clientWidth,1));c.width=Math.max(1,Math.round(c.clientWidth*d));c.height=Math.max(1,Math.round(c.clientHeight*d));gl.viewport(0,0,c.width,c.height);render()}
function toggle(){pause.setAttribute('aria-label',run?'Pause orbit animation':'Play orbit animation');pause.title=pause.ariaLabel;pause.classList.toggle('stopped',!run);wake()}
pause.onclick=()=>{run=!run;toggle()};
const fallback=next.onclick;next.onclick=()=>{if(stage.classList.contains('poster'))return fallback();type=(type+1)%3;pitch=yaw=phase=0;name.textContent=['Orbit study','Infinity','Bloom'][type];$('take').textContent='0'+(type+1);mesh();render();wake()};
c.onpointerdown=e=>{if(e.button!==0)return;drag=[e.clientX,e.clientY,pitch,yaw];c.setPointerCapture(e.pointerId);wake()};
c.onpointermove=e=>{if(drag){pitch=drag[2]+(e.clientY-drag[1])*.009;yaw=drag[3]+(e.clientX-drag[0])*.011;render()}else if(!reduce.matches){hover=[(e.offsetX/c.clientWidth-.5)*.6,(e.offsetY/c.clientHeight-.5)*.42];wake()}};
c.onpointerleave=()=>{hover=[0,0];wake()};c.onlostpointercapture=()=>{drag=null;wake()};
c.onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();pitch+=e.key==='ArrowUp'?-.19:e.key==='ArrowDown'?.19:0;yaw+=e.key==='ArrowLeft'?-.19:e.key==='ArrowRight'?.19:0;render()}};
c.addEventListener('webglcontextlost',()=>{shown=false;stage.classList.add('poster');$('still').src='./orbit-'+type+'.webp'});
mesh();fit();stage.classList.add('active');toggle();
new ResizeObserver(fit).observe(c);
new IntersectionObserver(([e])=>{shown=e.isIntersecting;if(shown){render();wake()}}).observe(c);
document.addEventListener('visibilitychange',wake);reduce.addEventListener('change',()=>{run=!reduce.matches;tilt=hover=[0,0];toggle();render()})
})();
