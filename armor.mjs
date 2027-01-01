// Geometria e rasterizador recuperados do projeto JARVIS.
class V{
 constructor(x=0,y=0,z=0){Object.assign(this,{x,y,z})}
 clone(){return new V(this.x,this.y,this.z)}
 length(){return Math.hypot(this.x,this.y,this.z)}
 addScaledVector(q,k){this.x+=k*q.x;this.y+=k*q.y;this.z+=k*q.z;return this}
 sub(q){return this.addScaledVector(q,-1)}
 cross(q){const {x,y,z}=this;return Object.assign(this,{x:y*q.z-z*q.y,y:z*q.x-x*q.z,z:x*q.y-y*q.x})}
 normalize(){const n=this.length()||1;this.x/=n;this.y/=n;this.z/=n;return this}
 applyMatrix4({elements:m}){
  const {x,y,z}=this;
  this.x=m[0]*x+m[4]*y+m[8]*z;this.y=m[1]*x+m[5]*y+m[9]*z;this.z=m[2]*x+m[6]*y+m[10]*z;return this
 }
}
export function workshop(C){
const ctx=C.getContext('2d'),tau=Math.PI*2,cos=Math.cos,sin=Math.sin
let parts=[],p,chosen,mode=0,spread=0,W,H,model=0
const blue='#28bcff',light='#8ffaff',dark='#1267b3',gold='#ffba56'
function part(name,desc,x,y,z,dx,dy,dz,inside=false){
 p={name,desc,o:new V(x,y,z),move:new V(dx,dy,dz),inside,polys:[],size:0};parts.push(p)
}
function poly(points,col){
 let a=points.map(v=>new V(...v));for(let v of a)p.size=Math.max(p.size,v.length())
 let n=a[1].clone().sub(a[0]).cross(a[2].clone().sub(a[0])).normalize()
 p.polys.push({a,col,n})
}
function shape(path,z,d,col=blue,k=.84){
 let x=0,y=0;for(let v of path){x+=v[0]/path.length;y+=v[1]/path.length}
 let r=[path.map(([u,v])=>[u,v,z-d/2]),path.map(([u,v])=>[u,v,z+d*.2]),path.map(([u,v])=>[x+(u-x)*k,y+(v-y)*k,z+d/2])]
 poly(r[0],col);poly(r[2],col)
 for(let j=0;j<2;j++)for(let i=0;i<path.length;i++){let l=(i+1)%path.length;poly([r[j][i],r[j][l],r[j+1][l],r[j+1][i]],col)}
}
function box(x,y,z,w,h,d,c=blue,a=0,b=.16){
 let m=w/2,n=h/2,t=Math.min(m,n)*b
 shape([[-m+t,-n],[m-t,-n],[m,-n+t],[m,n-t],[m-t,n],[-m+t,n],[-m,n-t],[-m,-n+t]].map(([u,v])=>[x+u*cos(a)-v*sin(a),y+v*cos(a)+u*sin(a)]),z,d,c)
}
function disc(x,y,z,r,d,c=blue,N=16){shape(Array.from({length:N},(_,i)=>[x+r*cos(tau*i/N),y+r*sin(tau*i/N)]),z,d,c,.92)}
let metallic=true
const silver='#dce4f1',titan='#a1aab4',carbon='#222c3c',trim='#ffe2a1',copper='#db5838',ice='#95faff'
function shell(rows,color,n=28){
 let rings=rows.map(([y,w,d,x=0,z=0])=>Array.from({length:n},(_,i)=>[x+w*sin(tau*i/n),y,z+d*cos(tau*i/n)]))
 poly(rings[0],color);poly(rings.at(-1),color)
 for(let j=1;j<rings.length;j++)for(let i=0;i<n;i++){let a=rings[j-1],b=rings[j],k=(i+1)%n;poly([a[i],a[k],b[k],b[i]],color)}
}
function strut(x,y,u,v,w,col,z=0){
 let dx=u-x,dy=v-y,l=Math.hypot(dx,dy),a=w*dy/l,b=-w*dx/l
 shape([[x+a,y+b],[u+.54*a,v+.54*b],[u-.54*a,v-.54*b],[x-a,y-b]],z,w*1.45,col)
}
function rivet(x,y,z,r=.16){
 disc(x,y,z,r,.12,carbon,8)
 disc(x,y,z+.09,r*.65,.1,silver,8)
}
function armor(){
 const H=silver,T=silver,B=silver,G=titan,L=titan,F=silver
 part('Capacete','Casco segmentado com proteção nas têmporas.',0,-43,0,0,-15,0)
 shell([[-7,2,3],[-6.4,3.9,4],[-4,4.7,5],[1,4.6,5],[5,3.6,4,0,1],[6.4,2.6,3,0,1]],titan)
 shape([[-3,-6.2],[3,-6.2],[4,-4],[3.6,1],[2,4.6],[1.4,5.6],[-1.4,5.6],[-2,4.6],[-3.6,1],[-4,-4]],4.5,2,H,.79)
 shape([[-2,-6],[2,-6],[1,-4.1],[-1,-4.1]],5.65,.3,titan)
 cable([[-2,4],[-1.5,3.6],[1.5,3.6],[2,4]],carbon,5.9,.32)
 for(let s of [-1,1]){
 shape([[.5*s,.72],[3.48*s,.39],[2.95*s,1.34],[1.7*s,3.05],[.65*s,2.5]],5.52,.23,silver,.76)
 cable([[3.46*s,.25],[2.9*s,1.4],[1.79*s,2.85],[1.76*s,3.6]],carbon,5.78,.105)
 for(let j=0;j<3;j++)rivet(s*(2.25+j*.36),-4.5+j*1.5,5.8,.12)
 box(4.28*s,.4,.4,1,4,4,H);strut(3.7*s,1,2*s,5,.43,titan,5.1)
 disc(2.95*s,-4.8,5.8,.22,.3,carbon,6)}
 part('Visor','A proteção óptica abriga câmeras e um sensor de luminosidade.',0,-43,6,13,-9,7)
 for(let s of [-1,1]){
 shape([[.23*s,-.21],[3.52*s,-.9],[3.24*s,.12],[.48*s,.45]],0,.4,carbon)
 shape([[.54*s,-.065],[3.26*s,-.55],[2.94*s,-.07],[.74*s,.26]],.32,.18,ice)}
 part('Estrutura','Coluna de suporte com linhas de alimentação e conexão cervical.',0,-16,-2,0,0,-14,true)
 shell([[-23,3,4],[-19,4,5],[-15,12,6],[-6,9,6],[14,6,4]],carbon)
 for(let i=0;i<8;i++)box(0,-18+4*i,0,8,2.1,12,titan)
 for(let i=0;i<5;i++)shell([[-21+i*.8,3.8,4.6],[-20.48+i*.8,3.95,4.8]],i%2?titan:carbon)
 for(let s of [-1,1])cable([[s*3,-17],[s*7,-11],[s*4,11]],trim,6,.55)
 part('Peitoral','Duas placas curvas protegem o conjunto de energia.',0,-25,0,-8,-7,14)
 shell([[-10,5,5],[-8,10,6],[-5,14,8],[0,14,9],[5,12,8],[9,10,7]],titan,20)
 for(let s of [-1,1]){
 shape([[0,-4],[s*8,-8],[s*13,-5],[s*13,1],[s*5,6],[0,3]],7,4,T,.78)
 strut(s*1.2,-5,s*9,-8,.6,carbon,8.5)
 for(let i=0;i<3;i++)strut(s*3,4+i*1.7,s*12,1+i*1.5,1.2,i===0?T:titan,7.4-i*.35)
 for(let i=0;i<7;i++)rivet(s*(5+i),4-i*.54,9.1)
 for(let i=0;i<5;i++)rivet(s*(3.4+i*1.47),-3.8-i*.4,9.06,.13)
 strut(3.9*s,2.58,11.94*s,-.68,.14,carbon,9.15)
 strut(4.2*s,2.23,11.94*s,-1,.11,silver,9.19)
 shape([[s*3.1,-3.3],[s*10,-5.15],[s*11.7,-1.35],[s*4.2,1.84]],9,.33,silver,.83)
 shape([[s*2,-6],[s*9,-8.6],[s*12,-6],[s*9,-6.7],[s*3,-4.6]],6,2,titan)
 shape([[s*1,-6],[s*11,-6],[s*12,-1],[s*8,5],[s*4,4]],-6.9,3,titan)
 for(let j=0;j<5;j++)strut(s*3,-4+j*1.4,s*9,-5+j*1.4,.22,carbon,-8.6)
 }
 part('Núcleo','A tampa revela oito bobinas, uma placa e a fiação.',0,-24,9,9,-5,19,true)
 for(let [rad,z,col] of [[3.8,0,carbon],[3.45,1,silver],[3.1,2,carbon],[2.8,3,ice],[2.25,4,'#ffffff']])disc(0,0,z,rad,1.2,col,36)
 for(let i=0;i<16;i++){
  const a=i*tau/16
  box(3.15*cos(a),3.15*sin(a),2.75,.48,.16,.23,i%2?titan:silver,a)
  disc(3.54*cos(a),3.54*sin(a),1.5,.105,.28,carbon,6)
 }
 for(let i=0;i<8;i++){
  const a=i*tau/8
  box(2.46*cos(a),2.46*sin(a),3.65,.45,.22,.28,carbon,a)
  box(2.5*cos(a),2.5*sin(a),-1,.9,1.25,1.7,copper,a)
 }
 part('Abdômen','Placas móveis acompanham a flexão do tronco.',0,-10,0,0,0,14)
 for(let i=0;i<4;i++){let y=i*3.1-7,w=10-i*.6;shell([[y,w,7],[y+2,w-.1,7.6],[y+3.5,w-.6,7]],i%2?titan:silver)}
 for(let i=0;i<4;i++){
  const y=-7.3+3.1*i,w=8-i*.69
  shape([[-w,y-.8],[0,y+.7],[w,y-.8],[w-.5,y+1.4],[0,y+3.5],[-w+.5,y+1.4]],6.48,2.9,silver,.79)
  for(let sign of [-1,1]){
   strut(0,y+3.33,sign*(w-.8),y+1.43,.12,carbon,7.9)
   rivet(sign*(w-1.8),y+1.02,8,.14)
  }
 }
 part('Cintura','Suporte das articulações do quadril.',0,-1,0,0,3,-7)
 shell([[-4,8,6],[-2,10,7],[2,11,7],[6,6,5]],carbon)
 for(let s of [-1,1])strut(9*s,-2,1*s,3,2,T,6)
 shape([[-4,0],[4,0],[2,6],[-2,6]],7,2,T)
 for(let s of [-1,1]){
 let side=s>0?' esquerdo':' direito',sf=s>0?' esquerda':' direita'
 part('Ombro'+side,'A cúpula desliza sobre o eixo do braço.',15*s,-26,0,17*s,-11,0)
 shell([[-6,1.6,3,-s],[-4.5,4,5],[-1,5.1,6,s],[2.8,5.4,6,1.4*s],[3.4,5,5.4,1.4*s]],B)
 disc(-1*s,1.7,5,2.1,1,carbon);disc(-s,1.7,6,1.4,1,titan)
 for(let i=-2;i<4;i++)rivet(s*i,2.66,5.88,.15)
 shape([[-2*s,-4],[2*s,-3.4],[5*s,0],[4.6*s,2.3],[-.3*s,.7]],4.5,2.3,silver)
 part('Braço'+side,'Proteção do atuador do bíceps.',17*s,-17,0,14*s,-5,0)
 shell([[-7,4,4,-s],[-2,4.6,5],[5,3.5,4,1.2*s],[7,3,4,s]],titan)
 for(let j=0;j<3;j++)box(0,j*2.6-2,4.5,6,.32,.5,carbon,-s*.24)
 for(let d of [-1,1])strut(3*d,-5,3.15*d,4,.65,titan,3.9)
 part('Servo'+side,'Aciona o cotovelo.',19*s,-10,0,10*s,2,-5,true)
 disc(0,0,0,3.2,8,carbon);disc(0,0,4,2.2,1,titan);disc(0,0,5,1,1,trim,8)
 part('Antebraço'+side,'Proteção externa e dissipador.',20*s,-3,1,18*s,5,2)
 shell([[-9,2.52,3,-s],[-6,3.3,3.6,-s],[-4,3.3,4]],carbon)
 shell([[-6,3,4,-s],[-4,4.3,5],[1,3.7,4,.6*s],[6,2.6,3,s]],B)
 strut(1*s,-4,1*s,5,1.85,titan,4)
 for(let j=0;j<4;j++)box(s,j-3,5.4,2,.24,.3,carbon)
 for(let i=0;i<3;i++)rivet(-s*1.5,-3+i*2,5)
 for(let i=0;i<2;i++)box(.6*s,4.35+i*.68,.5,5.95,.46,7.6,i?carbon:titan)
 part('Luva'+sf,'Dedos articulados e emissor de palma.',21*s,7,2,19*s,13,4)
 shell([[-6,2.45,2.7,-s,-1],[-3,2.35,2.5,0,-.5]],carbon)
 shell([[-5,2.5,2],[-2,3,3],[1,2.8,2.5]],G,10)
 disc(0,-1.5,3,1.45,1,carbon);disc(0,-1.5,3.6,1,.5,ice)
 for(let j=0;j<4;j++)for(let m=0;m<3;m++)box(-2+j*1.32,1.6+m*1.3,1+m*.42,1.15,1.25,1.7,m===1?titan:G)
 box(-3*s,.6,1,1.7,4,2,G,s*.38)
 part('Coxa'+sf,'Blindagem em torno do fêmur mecânico.',7*s,12,0,8*s,5,0)
 shell([[-14,3.4,4,-s],[-10,4.4,5.3,-s],[-7,4.8,5]],carbon)
 shell([[-11,4,5,-s],[-8,5.9,6.5],[-3,5.8,7],[6,4.9,5,1*s],[10,4,4,1.3*s]],L)
 strut(0,-6,1.3*s,7,3,silver,5.6)
 for(let j=0;j<6;j++)disc(3*s,j*1.6-4,6,.16,.26,carbon,6)
 shape([[-3*s,-8],[2*s,-7],[3.4*s,4],[1.2*s,7],[-2.4*s,4]],6,2.7,silver,.73)
 for(let d of [-1,1])strut(3.36*d,-5,3*d,5,.16,carbon,6.25)
 for(let j=0;j<6;j++)rivet(-2.85*s,j*1.45-5.2,6.6,.17)
 part('Joelho'+side,'Pivô protegido por uma rótula.',8.5*s,22,0,14*s,10,7,true)
 disc(0,0,0,4.3,9,carbon);shape([[-4,-3],[0,-5],[4,-3],[2,5],[-2,5]],5,3,L)
 shape([[-3,-2],[0,-4],[3,-2],[1.7,2],[0,3.5],[-1.7,2]],6.3,1.35,silver)
 for(let d of [-1,1])rivet(2.22*d,-1.4,7.1)
 part('Perna'+sf,'Caneleira frontal e apoios laterais.',9.3*s,34,0,8*s,15,0)
 shell([[-10,4,5],[-6,5,6],[1,4,5],[8,3,3.6,s],[10,3.5,4,s]],L)
 strut(0,-8,s,8,2.8,silver,4.3)
 for(let d of [-1,1]){
  strut(d*3.25,-6,d*2+s,7,.25,carbon,4.52)
  for(let j=0;j<4;j++)rivet(d*2.2+s*.45,1+j*1.8,5,.16)
 }
 part('Bota'+sf,'Estabilizador e sola segmentada.',10*s,46,2,11*s,21,4)
 shell([[-5,3,4,0,-2],[-1,4,6],[2,4.4,9,0,2],[3,4.6,9,0,2]],F)
 box(0,3,2,9,1.5,18,carbon);box(0,1,9,7,3,5,F,0,.66)
 for(let i=0;i<3;i++)box(0,-1.2+i*.55,4+i*1.52,7.4,.75,3,i%2?titan:silver)
 }
}
function cable(points,col=gold,z=2,w=1){
 for(let j=1;j<points.length;j++){
 let [x,y]=points[j-1],[u,v]=points[j]
 box((x+u)/2,(y+v)/2,z,Math.hypot(u-x,v-y)+.35,w,w,col,Math.atan2(v-y,u-x))
 }}
let bitmap,depth,rgba,fastCanvas=document.createElement('canvas'),fastContext=fastCanvas.getContext('2d'),quality=1
const px=new Float32Array(128),py=new Float32Array(128),pz=new Float32Array(128)
function paintTriangle(a,b,c,w,h,color){
 if(py[a]>py[b]){let t=a;a=b;b=t}
 if(py[b]>py[c]){let t=c;c=b;b=t}
 if(py[a]>py[b]){let t=a;a=b;b=t}
 let x=px[a],y=py[a],z=pz[a],dx=px[c]-x,dy=py[c]-y,dz=pz[c]-z
 let det=(px[b]-x)*dy-(py[b]-y)*dx
 if(Math.abs(det)<.01)return
 let zx=((pz[b]-z)*dy-(py[b]-y)*dz)/det,zy=(dz-zx*dx)/dy
 let end=Math.min(h,Math.ceil(py[c])),mid=Math.ceil(py[b])
 let slope=dx/dy,upper=(px[b]-x)/(py[b]-y),lower=(px[c]-px[b])/(py[c]-py[b])
 for(let j=Math.max(0,Math.ceil(y));j<end;j++){
 let u=x+(j-y)*slope,v=j<mid?x+(j-y)*upper:px[b]+(j-py[b])*lower
 let left=Math.max(0,Math.ceil(Math.min(u,v))),right=Math.min(w,Math.ceil(Math.max(u,v)))
 let zz=z+(left-x)*zx+(j-y)*zy,offset=j*w
 for(let i=offset+left,e=offset+right;i<e;i++,zz+=zx)if(zz>=depth[i]){depth[i]=zz;rgba[i]=color}
 }
}
function fastRender(rot,origin,cx,cy,scale){
 let q=Math.min(quality,720/Math.min(W,H),Math.sqrt(780000/(W*H)))
 let w=Math.ceil(W*q),h=Math.ceil(H*q)
 if(!bitmap||w!==bitmap.width||h!==bitmap.height){
 fastCanvas.width=w;fastCanvas.height=h;bitmap=fastContext.createImageData(w,h)
 rgba=new Uint32Array(bitmap.data.buffer);depth=new Float32Array(w*h)
 }
 rgba.fill(0);depth.fill(-Infinity)
 let m=rot.elements,s=scale*q,metal=model===0&&metallic
 let lx=.48*m[0]-.76*m[1]+.41*m[2],ly=.48*m[4]-.76*m[5]+.41*m[6],lz=.48*m[8]-.76*m[9]+.41*m[10]
 for(let part of parts){
 if((chosen&&part!==chosen)||(!chosen&&mode===2&&!part.inside))continue
 let o=part.o.clone().addScaledVector(part.move,spread).sub(origin).applyMatrix4(rot)
 let xx=cx*q+o.x*s,yy=cy*q+o.y*s
 if(xx+part.size*s<0||xx-part.size*s>w||yy+part.size*s<0||yy-part.size*s>h)continue
 for(let face of part.polys){
 const verts=face.a,n=face.n
 let l=Math.abs(n.x*lx+n.y*ly+n.z*lz)
 let tint=part.tint||(model===0&&!metallic&&face.col!==ice?blue:face.col)
 if(face.cacheColor!==tint){face.cacheColor=tint;face.rgb=parseInt(tint.slice(1),16)}
 const rgb=face.rgb,bright=tint===ice||tint==='#ffffff'||tint===light||(!metal&&tint===gold)
 const nz=Math.abs(m[2]*n.x+m[6]*n.y+m[10]*n.z)
 const reflection=2*(m[1]*n.x+m[5]*n.y+m[9]*n.z)*nz
 const rim=(1-nz)**4
 let k=bright?1:metal?.41+.61*l+.25*l**7+.28*rim:.41+.54*l*l
 let spec=bright?0:metal?99*l**13+54*Math.exp(-((Math.abs(reflection)-.42)**2)*92):9
 let color=0xff000000|(Math.min(255,(rgb&255)*k+spec)<<16)|(Math.min(255,((rgb>>8)&255)*k+spec)<<8)|Math.min(255,(rgb>>16)*k+spec)
 for(let i=0;i<verts.length;i++){
 const v=verts[i]
 px[i]=xx+s*(v.x*m[0]+v.y*m[4]+v.z*m[8])
 py[i]=yy+s*(v.x*m[1]+v.y*m[5]+v.z*m[9])
 pz[i]=o.z+v.x*m[2]+v.y*m[6]+v.z*m[10]
 }
 for(let i=2;i<verts.length;i++)paintTriangle(0,i-1,i,w,h,color)
 }}
 if(metal){
  // Broad studio reflections follow the surface depth across each panel.
  const row=new Float32Array(w)
  for(let x=0;x<w;x++){const band=sin((x-w*.5)*.63/s+m[8]*2);row[x]=.18*band+.18*band**8}
  for(let j=0;j<h;j++)for(let i=j*w,x=0;x<w;x++,i++){
   if(!rgba[i])continue
   const v=rgba[i],red=v&255,green=(v>>>8)&255,blue=(v>>>16)&255
   if(red<50||green>240&&blue>245)continue
   const shine=(row[x]+.046*cos(depth[i]*1.6)+.035*cos(j*.92))*red
   rgba[i]=0xff000000|(Math.min(255,blue+shine)<<16)|(Math.min(255,green+shine)<<8)|Math.min(255,red+shine)
  }
 }
 fastContext.putImageData(bitmap,0,0);ctx.drawImage(fastCanvas,0,0,W,H)
}

let yaw=-.23,pitch=-.07,zoom=1,spin=false,raf=0,last=0,dirty=true
const api={
 get pieces(){return parts.map(p=>p.name)},
 get name(){return 'Mark II'},
 get spinning(){return spin},
 get surface(){return metallic},
 get mode(){return mode},
 get selected(){return chosen},
 pick(i){chosen=parts[i];mode=0;zoom=1;yaw=-.23;pitch=-.07;dirty=true},
 reset(){chosen=null;pitch=-.07;yaw=-.23;zoom=1;mode=0;spin=false;dirty=true},
 setMode(i){chosen=null;mode=mode===i?0:i;zoom=1;dirty=true},
 surfaceToggle(){metallic=!metallic;dirty=true},
 toggle(){spin=!spin;dirty=true},
 zoom(n){zoom=Math.min(4,Math.max(.5,zoom*n));dirty=true},
 turn(x,y){spin=false;yaw+=x*.012;pitch=Math.max(-1.48,Math.min(1.48,pitch-y*.012));dirty=true},
 draw(time=0){
  const w=C.clientWidth,h=C.clientHeight
  if(!w||!h)return
  if(w!==W||h!==H){
   W=w;H=h;quality=Math.min(2,globalThis.devicePixelRatio||1.5)
   C.width=Math.round(W*quality);C.height=Math.round(H*quality)
   ctx.setTransform(quality,0,0,quality,0,0);dirty=true
  }
  if(!dirty&&!spin)return
  const dt=Math.max(0,Math.min(.08,(time-last)/1000));last=time
  if(spin)yaw+=dt*.63
  const target=mode===1?1:0
  spread+=(target-spread)*Math.min(1,dt*10)
  if(Math.abs(spread-target)<.005)spread=target
  dirty=spread!==target
  const a=cos(yaw),b=sin(yaw),d=cos(pitch),e=sin(pitch)
  const rot={elements:[a,e*b,-d*b,0,0,d,e,0,b,-e*a,d*a]}
  const origin=chosen?chosen.o.clone().addScaledVector(chosen.move,spread):new V()
  const scale=zoom*(chosen?Math.min(W,H)*.41/chosen.size:Math.min(H/(112+spread*44),W/(64+spread*42)))
  ctx.clearRect(0,0,W,H)
  fastRender(rot,origin,W/2,H/2,scale)
  if(!metallic){
   ctx.save();ctx.globalCompositeOperation='source-atop'
   ctx.fillStyle='rgba(0,17,55,.26)'
   for(let j=0;j<H;j+=3)ctx.fillRect(0,j,W,.8)
   ctx.restore()
  }
 },
 start(){if(raf)return;last=0;dirty=true
  function loop(t){raf=requestAnimationFrame(loop);if(t-last>32)api.draw(t)}
  raf=requestAnimationFrame(loop)
 },
 stop(){cancelAnimationFrame(raf);raf=0;spin=false;fingers.clear()}
}
const fingers=new Map()
function distance(){let [a,b]=fingers.values();return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
C.onpointerdown=e=>{C.setPointerCapture(e.pointerId);fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})}
C.onpointermove=e=>{
 const prev=fingers.get(e.pointerId);if(!prev)return
 const before=fingers.size===2?distance():0
 fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
 if(before)api.zoom(distance()/before)
 else api.turn(e.clientX-prev.x,e.clientY-prev.y)
}
C.onlostpointercapture=C.onpointercancel=C.onpointerup=e=>fingers.delete(e.pointerId)
C.onwheel=e=>{e.preventDefault();api.zoom(Math.exp(-e.deltaY*.001))}
armor()
return api
}
