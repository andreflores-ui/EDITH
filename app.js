const $=s=>document.querySelector(s),C=$('canvas'),ctx=C.getContext('2d'),V=THREE.Vector3,pi=Math.PI,tau=pi*2,cos=Math.cos,sin=Math.sin
let parts=[],p,model,chosen,solo,mode,zoom,rx,ry,spin=false,spread,aim,view,voice=true,dirty=true,faces=[],last=0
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
function gear(x,y,z,r,n){
 disc(x,y,z,r,2,blue,24)
 for(let i=0;i<n;i++){let a=tau*i/n;box(x+r*cos(a),y+r*sin(a),z,2.2,r*3/n,1.8,light,a)}
 disc(x,y,z+1,r*.73,.6,dark);disc(x,y,z+1.6,r*.27,1,gold,8)
}
const slots=['Capacete','Peitoral','Núcleo','Braços','Luvas','Pernas','Botas','Hastes dorsais']
let kit=Array(8).fill(0),metallic=true
try{let saved=JSON.parse(localStorage.getItem('edith.kit'));if(saved?.length===8)kit=saved.map(Number)}catch{}
const silver='#dce4f1',titan='#8091af',carbon='#303e58',trim='#ffe2a1',copper='#db5838',purple='#5145a2',ice='#95faff'
function shell(rows,color,n=16){
 let rings=rows.map(([y,w,d,x=0,z=0])=>Array.from({length:n},(_,i)=>[x+w*sin(tau*i/n),y,z+d*cos(tau*i/n)]))
 poly(rings[0],color);poly(rings.at(-1),color)
 for(let j=1;j<rings.length;j++)for(let i=0;i<n;i++){let a=rings[j-1],b=rings[j],k=(i+1)%n;poly([a[i],a[k],b[k],b[i]],color)}
}
function strut(x,y,u,v,w,col,z=0){
 let dx=u-x,dy=v-y,l=Math.hypot(dx,dy),a=w*dy/l,b=-w*dx/l
 shape([[x+a,y+b],[u+.54*a,v+.54*b],[u-.54*a,v-.54*b],[x-a,y-b]],z,w*1.45,col)
}
function armor(){
 let [h,t,r,b,g,l,f,k]=kit
 let H=h?purple:silver,T=t?purple:silver,B=b?copper:silver,G=g?trim:titan,L=l?purple:titan,F=f?copper:silver
 part('Capacete','Casco segmentado com proteção nas têmporas.',0,-43,0,0,-15,0)
 shell([[-7,2,3],[-6.4,3.9,4],[-4,4.7,5],[1,4.6,5],[5,3.6,4,0,1],[6.4,2.6,3,0,1]],h?carbon:titan)
 shape([[-3,-6.2],[3,-6.2],[4,-4],[3.6,1],[2,4.6],[1.4,5.6],[-1.4,5.6],[-2,4.6],[-3.6,1],[-4,-4]],4.5,2,H,.79)
 shape([[-2,-6],[2,-6],[1,-4.1],[-1,-4.1]],5.65,.3,h?trim:titan)
 cable([[-2,4],[-1.5,3.6],[1.5,3.6],[2,4]],carbon,5.9,.32)
 for(let s of [-1,1]){
 box(4.28*s,.4,.4,1,4,4,H);strut(3.7*s,1,2*s,5,.43,titan,5.1)
 disc(2.95*s,-4.8,5.8,.22,.3,carbon,6)}
 part('Visor','A proteção óptica abriga câmeras e um sensor de luminosidade.',0,-43,6,13,-9,7)
 for(let s of [-1,1]){
 if(h){shape([[.5*s,.4],[3.4*s,-3],[3.5*s,.7],[2*s,2]],0,.6,trim);strut(2.8*s,-1.5,1.4*s,1,.55,ice,1)}
 else{box(1.88*s,0,0,3.8,1,.45,carbon,-s*.13);box(2.06*s,0,.36,2.65,.38,.22,ice,-s*.13)}}
 part('Estrutura','Coluna de suporte com linhas de alimentação e conexão cervical.',0,-16,-2,0,0,-14,true)
 shell([[-23,3,4],[-19,4,5],[-15,12,6],[-6,9,6],[14,6,4]],carbon)
 for(let i=0;i<8;i++)box(0,-18+4*i,0,8,2.1,12,titan)
 for(let s of [-1,1])cable([[s*3,-17],[s*7,-11],[s*4,11]],trim,6,.55)
 part('Peitoral','Duas placas curvas protegem o conjunto de energia.',0,-25,0,-8,-7,14)
 shell([[-10,5,5],[-8,10,6],[-5,14,8],[0,14,9],[5,12,8],[9,10,7]],t?carbon:titan,20)
 for(let s of [-1,1]){
 shape([[0,-4],[s*8,-8],[s*13,-5],[s*13,1],[s*5,6],[0,3]],7,4,T,.78)
 strut(s*1.2,-5,s*9,-8,.6,t?trim:carbon,8.5)
 for(let i=0;i<3;i++)strut(s*3,4+i*1.7,s*12,1+i*1.5,1.2,i===0?T:titan,7.4-i*.35)
 for(let i=0;i<7;i++)disc(s*(5+i),4-i*.54,9.1,.13,.25,carbon,6)
 if(t)for(let i=0;i<3;i++)cable([[s*2,0],[s*7,-3+i*2],[s*12,-3+i*3]],trim,9.7,.45)}
 part('Núcleo','A tampa revela oito bobinas, uma placa e a fiação.',0,-24,9,9,-5,19,true)
 for(let [rad,z,col] of [[3.8,0,carbon],[3.45,1,silver],[3.1,2,carbon],[2.8,3,r?trim:ice],[2.25,4,'#ffffff']])disc(0,0,z,rad,1.2,col,r?6:28)
 part('Abdômen','Placas móveis acompanham a flexão do tronco.',0,-10,0,0,0,14)
 for(let i=0;i<4;i++){let y=i*3.1-7,w=10-i*.6;shell([[y,w,7],[y+2,w-.1,7.6],[y+3.5,w-.6,7]],t?purple:i%2?titan:silver)}
 part('Cintura','Suporte das articulações do quadril.',0,-1,0,0,3,-7)
 shell([[-4,8,6],[-2,10,7],[2,11,7],[6,6,5]],carbon)
 for(let s of [-1,1])strut(9*s,-2,1*s,3,2,T,6)
 shape([[-4,0],[4,0],[2,6],[-2,6]],7,2,T)
 for(let s of [-1,1]){
 let side=s>0?' esquerdo':' direito',sf=s>0?' esquerda':' direita'
 part('Ombro'+side,'A cúpula desliza sobre o eixo do braço.',15*s,-26,0,17*s,-11,0)
 shell([[-6,1.6,3,-s],[-4.5,4,5],[-1,5.1,6,s],[2.8,5.4,6,1.4*s],[3.4,5,5.4,1.4*s]],B)
 disc(-1*s,1.7,5,2.1,1,carbon);disc(-s,1.7,6,1.4,1,titan)
 part('Braço'+side,'Proteção do atuador do bíceps.',17*s,-17,0,14*s,-5,0)
 shell([[-7,4,4,-s],[-2,4.6,5],[5,3.5,4,1.2*s],[7,3,4,s]],b?purple:titan)
 for(let j=0;j<3;j++)box(0,j*2.6-2,4.5,6,.32,.5,b?trim:carbon,-s*.24)
 part('Servo'+side,'Aciona o cotovelo.',19*s,-10,0,10*s,2,-5,true)
 disc(0,0,0,3.2,8,carbon);disc(0,0,4,2.2,1,titan);disc(0,0,5,1,1,trim,8)
 part('Antebraço'+side,'Proteção externa e dissipador.',20*s,-3,1,18*s,5,2)
 shell([[-6,3,4,-s],[-4,4.3,5],[1,3.7,4,.6*s],[6,2.6,3,s]],B)
 strut(1*s,-4,1*s,5,1.85,b?trim:titan,4)
 for(let j=0;j<4;j++)box(s,j-3,5.4,2,.24,.3,carbon)
 part('Luva'+sf,'Dedos articulados e emissor de palma.',21*s,7,2,19*s,13,4)
 shell([[-5,2.5,2],[-2,3,3],[1,2.8,2.5]],G,10)
 disc(0,-1.5,3,1.45,1,carbon);disc(0,-1.5,3.6,1,.5,ice)
 for(let j=0;j<4;j++)for(let m=0;m<3;m++)box(-2+j*1.32,1.6+m*1.3,1+m*.42,1.15,1.25,1.7,m===1?titan:G)
 box(-3*s,.6,1,1.7,4,2,G,s*.38)
 part('Coxa'+sf,'Blindagem em torno do fêmur mecânico.',7*s,12,0,8*s,5,0)
 shell([[-11,4,5,-s],[-8,5.9,6.5],[-3,5.8,7],[6,4.9,5,1*s],[10,4,4,1.3*s]],L)
 strut(0,-6,1.3*s,7,3,l?copper:silver,5.6)
 for(let j=0;j<6;j++)disc(3*s,j*1.6-4,6,.16,.26,carbon,6)
 part('Joelho'+side,'Pivô protegido por uma rótula.',8.5*s,22,0,14*s,10,7,true)
 disc(0,0,0,4.3,9,carbon);shape([[-4,-3],[0,-5],[4,-3],[2,5],[-2,5]],5,3,L)
 part('Perna'+sf,'Caneleira frontal e apoios laterais.',9.3*s,34,0,8*s,15,0)
 shell([[-10,4,5],[-6,5,6],[1,4,5],[8,3,3.6,s],[10,3.5,4,s]],L)
 strut(0,-8,s,8,2.8,l?trim:silver,4.3)
 part('Bota'+sf,'Estabilizador e sola segmentada.',10*s,46,2,11*s,21,4)
 shell([[-5,3,4,0,-2],[-1,4,6],[2,4.4,9,0,2],[3,4.6,9,0,2]],F)
 box(0,3,2,9,1.5,18,carbon);box(0,1,9,7,3,5,F,0,.66)
 if(k)for(let j of [-1,1]){
 part('Haste '+(j<0?'superior':'inferior')+sf,'Apêndice dorsal com duas juntas e ponta retrátil.',s*6,-22,-8,s*9,j*5,-8)
 let xy=j<0?[[0,0],[18,-20],[34,-12],[40,6]]:[[0,0],[22,7],[32,27],[24,48]]
 for(let i=0;i<3;i++){let [x,y]=xy[i],[u,v]=xy[i+1]
 strut(s*x,y,s*u,v,2.1,trim);strut(s*x,y,s*u,v,.88,carbon,1.6)
 disc(s*x,y,0,2.4,4,copper,10);disc(s*x,y,2,1.2,1,ice,8)}
 }}
}
function kitName(){return kit.every(Boolean)?'Aracne':kit.some(Boolean)?'Híbrida':'Mark II'}
function fit(i,quiet=false){
 if(i!==null)kit.fill(i)
 try{localStorage.setItem('edith.kit',JSON.stringify(kit))}catch{}
 if(stage!==2)enter(2)
 load(0,true);if(!quiet)say('Armadura '+kitName()+' pronta.')
}
function mixer(){
 if(model!==0)fit(null,true);setMode(0,true)
 spin=false;dirty=true;let d=modal('<h2>Combinar peças</h2><div id="preset"></div><div id="slots"></div><button id="finishMix">Concluir</button>')
 d.id='mixing'
 function update(){
 $('#slots').innerHTML=''
 slots.forEach((n,i)=>{
 let row=document.createElement('div');row.innerHTML='<span>'+n+'</span>'
 ;[i===7?'Sem hastes':'Mark II',i===7?'4 hastes':'Aracne'].forEach((name,v)=>{
 let button=document.createElement('button');button.textContent=name;button.classList.toggle('on',kit[i]===v);button.setAttribute('aria-pressed',kit[i]===v)
 button.onclick=()=>{kit[i]=v;fit(null,true);update()};row.append(button)})
 $('#slots').append(row)})
 }
 ;['Mark II','Aracne','Holograma'].forEach((n,i)=>{let b=document.createElement('button');b.textContent=n;b.onclick=()=>{if(i===2){metallic=!metallic;dirty=true;b.classList.toggle('on',!metallic)}else{fit(i,true);update()}};$('#preset').append(b)})
 $('#finishMix').onclick=()=>{d.close();say('Configuração salva.')}
 d.addEventListener('close',()=>d.removeAttribute('id'),{once:true});update()
}
function watch(){
 part('Caixa','Protege o movimento mecânico.',0,0,-5,0,0,-26);disc(0,0,0,41,9,dark,48);disc(0,0,5,37,1,blue,48)
 for(let s of [-1,1])for(let j of [-1,1])box(j*16,s*39,0,7,13,11)
 part('Coroa','Permite ajustar a hora.',43,0,0,15,0,0);box(0,0,0,8,12,10);for(let i=-4;i<=4;i+=2)box(0,i,5,7,.6,1,light)
 part('Engrenagem central','Transmite a rotação aos ponteiros.',0,0,2,0,0,-10,true);gear(0,0,0,12,20)
 part('Engrenagem lateral','Transmite movimento entre os eixos.',-20,7,2,-16,7,-9,true);gear(0,0,0,8,14)
 part('Tambor','Contém a mola que armazena energia.',17,-15,2,12,-14,-8,true);gear(0,0,0,9,16)
 part('Balanço','Regula o ritmo do relógio.',11,20,2,8,14,-8,true);disc(0,0,0,10,2,gold);disc(0,0,2,8,1,dark);box(0,0,3,18,2,1,light)
 part('Mostrador','As marcas indicam horas e minutos.',0,0,7,0,0,15);disc(0,0,0,37,2,dark,60)
 for(let i=0;i<60;i++){let a=tau*i/60;box(33*cos(a),33*sin(a),2,i%5?2:6,i%5?.45:1.6,1,light,a)}
 part('Ponteiro dos minutos','Completa uma volta por hora.',0,0,11,0,0,30);box(12,-9,0,33,2.2,1,light,-.64);disc(0,0,0,3,2)
 part('Ponteiro das horas','Completa uma volta em doze horas.',0,0,13,0,0,44);box(-9,-6,0,23,3,1,blue,.59)
 part('Ponteiro dos segundos','Completa uma volta por minuto.',0,0,15,0,0,58);box(6,11,0,38,.8,1,gold,1.07);disc(0,0,1,2,1,gold)
}
function motor(){
 part('Bloco','Sustenta os cilindros e os eixos do motor.',0,0,-12,0,0,-30)
 box(0,0,0,83,59,12,dark);for(let j=-3;j<=3;j++)box(j*13,0,6,3,56,3)
 part('Cabeçote','Fecha a parte superior dos cilindros.',0,-33,0,0,-20,0)
 box(0,0,0,87,11,36);for(let i=-3;i<=3;i++)disc(i*12,0,19,2,2,light,6)
 part('Cárter','Reservatório inferior de óleo.',0,34,0,0,19,0);box(0,0,0,75,13,31,dark)
 part('Virabrequim','Transforma o movimento alternado em rotação.',0,19,2,0,16,14,true)
 box(0,0,0,89,5,6);for(let i=-1;i<=1;i++)disc(24*i,0,3,9,7,dark)
 for(let i=-1;i<=1;i++){
 let t=[' esquerdo',' central',' direito'][i+1],y=i?-14:-5
 part('Pistão'+t,'Desliza no cilindro e transmite força à biela.',24*i,y,2,i*14,-10,8,true)
 box(0,0,0,19,14,17);for(let j=-5;j<0;j+=2)box(0,j,9,19,1,1,light);disc(0,3,9,2,2,dark)
 part('Biela'+[' esquerda',' central',' direita'][i+1],'Liga o pistão ao virabrequim.',24*i,10,8,i*14,4,18,true)
 box(0,y/2,0,5,21-y,4,light);disc(0,9,0,6,5);disc(0,9,4,3,3,gold,8)
 }
 part('Tampa','Protege o conjunto mecânico.',0,0,17,0,0,39)
 box(0,0,0,82,54,6,dark);for(let j=-2;j<=2;j++)box(0,j*6,4,69,3,3)
 part('Polia','Transfere rotação para acessórios.',-22,12,24,-20,18,38);gear(0,0,0,13,22)
}
function robot(){
 part('Cabeça','Abriga a câmera e o visor.',0,-29,0,0,-19,0);box(0,0,0,49,31,29,blue,0,.55);box(0,1,15,42,19,4,dark,0,.65)
 part('Câmera','Captura imagens para orientar o robô.',0,-28,18,0,-9,22,true);for(let s of [-1,1]){disc(s*10,0,0,6,3);disc(s*10,0,2,4,2,light);disc(s*10,0,4,2,1,dark)}
 part('Antena','Recebe sinais de rádio.',16,-49,0,19,-19,0);box(0,0,0,2,12,2);disc(0,-6,0,3,4,light)
 part('Chassi','Liga a cabeça, o corpo e a base.',0,6,-8,0,0,-16);box(0,0,0,42,39,13,dark);box(0,-21,0,15,7,10)
 part('Processador','Interpreta os sinais e coordena os motores.',0,0,2,0,0,7,true);box(0,0,0,29,18,4);box(0,0,3,13,12,2,dark);for(let i=-4;i<=4;i++)box(0,i*1.6,2,22,.55,1,gold)
 part('Bateria','Fornece energia aos circuitos.',0,16,3,0,9,8,true);for(let i=-2;i<=2;i++)box(i*6,0,0,5,11,7,light)
 part('Carcaça','Protege a eletrônica do corpo.',0,6,12,0,0,35);box(0,0,0,42,37,10);for(let j=0;j<4;j++)box(0,2+j*3,6,23,1.5,1,dark);box(0,-8,6,18,4,1,light)
 for(let s of [-1,1]){
 part('Braço'+(s<0?' direito':' esquerdo'),'Posiciona a garra.',s*30,2,0,s*17,0,0);box(0,0,0,13,32,14,dark,s*-.12);disc(0,-9,7,6,4)
 part('Garra'+(s<0?' direita':' esquerda'),'Segura e solta objetos.',s*32,22,0,s*17,8,0);disc(0,-4,0,6,9);for(let j of [-1,1])box(j*5,3,0,4,21,5,light,j*.25)
 part('Roda'+(s<0?' direita':' esquerda'),'Permite deslocamento sobre o piso.',s*13,36,0,s*9,18,0);box(0,0,0,19,23,25,dark);for(let j=-3;j<=3;j++)box(0,j*3,13,18,1.6,2)
 }}
function cable(points,col=gold,z=2,w=1){
 for(let j=1;j<points.length;j++){
 let [x,y]=points[j-1],[u,v]=points[j]
 box((x+u)/2,(y+v)/2,z,Math.hypot(u-x,v-y)+.35,w,w,col,Math.atan2(v-y,u-x))
 }}
function chip(){
 box(0,0,0,33,29,4,dark)
 for(let i=-5;i<=5;i++)for(let s of [-1,1]){
 box(14*s,i*2.2,3,9,.7,.5,gold);box(i*2.2,13*s,3,.7,7,.5,gold)}
 box(0,0,4,21,20,3);box(0,0,6,15,14,1,dark)
 for(let j=-2;j<=2;j++)box(0,j*2,7,10,.5,.5,light)
}
function reactor(){
 part('Blindagem','Protege as bobinas e a placa de controle.',0,0,-10,0,0,-28)
 disc(0,0,0,43,6,dark,48);disc(0,0,4,39,2,blue,48);disc(0,0,6,36,1,dark,48)
 for(let j=0;j<12;j++)disc(39*cos(j*pi/6),39*sin(j*pi/6),6,1.6,2,light,6)
 part('Placa de controle','Coordena os circuitos do núcleo.',0,0,0,0,0,-13,true);chip()
 for(let j=0;j<8;j++){
 let a=j*pi/4,c=cos(a),s=sin(a)
 part('Bobina '+(j+1),'Enrolamento condutor do módulo de energia.',28*c,28*s,2,c*20,s*20,6,true)
 box(0,0,0,13,15,10,blue,a)
 for(let k=-3;k<=3;k++)box(-s*k*2,c*k*2,5,14,1,2,gold,a)
 }
 part('Fios','Conectam as bobinas ao circuito central.',0,0,10,0,0,25,true)
 for(let j=0;j<8;j++){let a=j*pi/4;cable([[36*cos(a),36*sin(a)],[31*cos(a+.26),31*sin(a+.26)],[20*cos(a+.28),20*sin(a+.28)],[10*cos(a),10*sin(a)]],j%2?light:gold,0,1.2)}
 part('Emissor','Centro luminoso do protótipo.',0,0,12,0,0,43)
 disc(0,0,0,16,5,blue,12);disc(0,0,4,13,2,dark,12);disc(0,0,6,10,2,light,12)
}
function visor(){
 part('Armação','Suporte das lentes e dos sensores.',0,0,-8,0,0,-28)
 box(0,0,0,96,36,10,dark,0,.7)
 for(let s of [-1,1]){
 let t=s<0?' direita':' esquerda'
 part('Lente'+t,'Superfície óptica do visor.',s*23,0,8,s*15,4,22)
 box(0,0,0,41,24,3,blue,-s*.13,.68)
 for(let j=-3;j<=3;j++)box(0,j*2,2,28,.35,.4,light,-s*.13)
 part('Microcâmera'+t,'Conjunto óptico e sensor de imagem.',s*24,0,0,s*16,-12,0,true)
 disc(0,0,0,11,6);disc(0,0,4,8,3,dark);disc(0,0,6,5,1,light)
 }
 part('Fios','Levam os sinais ao processador.',0,0,1,0,18,9,true)
 for(let s of [-1,1])for(let j=0;j<3;j++)cable([[s*35,0],[s*30,12+j*2],[s*8,12+j*2],[0,0]],j?gold:blue)
 part('Sensor','Ajusta o brilho conforme a luz ambiente.',0,-12,7,0,-18,14,true);disc(0,0,0,4,3,light)
}
function quartz(){
 watch();parts=parts.filter(a=>!['Tambor','Balanço','Engrenagem lateral'].includes(a.name))
 part('Bateria','Pilha tipo botão que alimenta o relógio a quartzo.',-18,10,3,-18,12,-4,true)
 disc(0,0,0,12,3,gold,28);disc(0,0,2,10,1,blue,28);box(0,0,3,8,1,1,light);box(0,0,3,1,8,1,light)
 part('Cristal de quartzo','Fornece uma referência estável de frequência.',17,-14,3,12,-15,-8,true);box(0,0,0,8,17,4,light,.5)
 part('Circuito','Conta as oscilações e controla o motor de passo.',14,16,2,11,16,0,true);box(0,0,0,17,13,3,dark);for(let i=-3;i<=3;i++)box(i*2,0,2,1,10,1,gold)
 part('Fios','Ligam a pilha ao circuito.',0,0,4,0,14,10,true);cable([[-15,12],[-9,23],[5,23],[9,16]])
}
function drone(){
 part('Chassi','Sustenta os quatro braços.',0,0,-6,0,0,-20);box(0,0,0,36,41,9)
 for(let i of [-1,1])for(let j of [-1,1]){
 let n=(i+1)+(j+1)/2+1
 part('Braço '+n,'Conecta o motor ao chassi.',16*i,16*j,-3,10*i,10*j,0);box(0,0,0,44,7,6,dark,i*j*pi/4)
 part('Motor '+n,'Aciona uma hélice.',32*i,32*j,1,14*i,14*j,0,true);disc(0,0,0,7,7);disc(0,0,4,5,2,gold)
 part('Hélice '+n,'Produz sustentação ao girar.',32*i,32*j,8,17*i,17*j,20);box(0,0,0,36,5,2,light,i*j*.6,.9);disc(0,0,2,3,2)}
 part('Controlador','Estabiliza o voo.',0,0,1,0,-14,8,true);chip()
 part('Bateria','Fornece energia aos motores.',0,0,11,0,14,24);box(0,0,0,21,34,6,dark);for(let i=-2;i<=2;i++)box(0,i*5,4,15,3,1,light)
}
function phone(){
 part('Carcaça','Protege a placa e a bateria.',0,0,-5,0,0,-24);box(0,0,0,51,96,6,blue,0,.35)
 part('Placa','Interliga os circuitos.',0,-27,0,0,-15,0,true);chip()
 part('Bateria','Armazena energia para o aparelho.',0,17,1,-12,8,0,true);box(0,0,0,42,50,5,dark);for(let j=-2;j<=2;j++)box(0,j*7,3,22,4,1,light)
 part('Câmera','Capta a imagem através da lente.',-16,-35,7,-15,-14,10,true);disc(0,0,0,7,3);disc(0,0,2,5,2,light)
 part('Cabo flexível','Conduz dados da tela.',0,0,8,14,0,12,true);cable([[12,-35],[19,-26],[19,30],[0,41]],gold,0,3)
 part('Tela','Painel frontal sensível ao toque.',0,0,14,0,0,35);box(0,0,0,50,95,2,dark,0,.37);box(0,-43,2,14,3,1,blue);box(0,43,2,16,1,1,light)
}
const names=['Armadura','Relógio','Motor','Robô','Relógio a quartzo','Drone','Celular'],titles=['Armadura','Relógio mecânico','Motor de 3 cilindros','Robô Orion','Relógio a quartzo','Drone','Celular','Interior do núcleo','Interior do visor']
function icon(d){return '<svg viewBox="0 0 24 24"><path d="'+d+'"/></svg>'}
const paths=['M4 13V7L8 3H16L20 7V13L17 20L12 22L7 20ZM4 9L12 12L20 9M9 16H15M8 3L10 7H14L16 3','M12 4A8 8 0 1 0 12 20A8 8 0 1 0 12 4M7 5L8 1H16L17 5M7 19L8 23H16L17 19M12 8V12L15 14','M3 8H7L9 5H16V8H19V17H16L14 20H8L5 17H3ZM1 10V16M22 9V16M8 2H16M12 2V5M10 12H14','M3 7H21V20H3ZM12 7V3M10 2H14M7 12H9M15 12H17M9 16H15M1 11V16M23 11V16','M2 7L12 2L22 7L12 12ZM2 12L12 17L22 12M2 17L12 22L22 17','M2 12Q12 -3 22 12Q12 27 2 12ZM15 12A3 3 0 1 0 9 12A3 3 0 1 0 15 12','M3 5H5M9 5H21M3 12H5M9 12H21M3 19H5M9 19H21','M2 10A10 6 0 1 1 6 17M2 5V11H8M12 9V15','M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15M9 12H15M12 9V15']
function btn(parent,name,i,fn){let b=document.createElement('button');b.innerHTML=icon(paths[i])+name;b.onclick=fn;$(parent).append(b);return b}
let projects=names.slice(0,4).map((n,i)=>btn('nav',n,i,()=>load(i))),tools=['Desmontar','Interior','Peças','Girar','Restaurar'].map((n,i)=>btn('aside',n,i+4,[()=>setMode(mode===1?0:1),()=>setMode(mode===2?0:2),list,rotate,()=>setMode(0)][i]))
let meshCache=new Map()
function load(i,first=false){
 $('#mixButton').hidden=i!==0;titles[0]=kitName()

 model=i;document.body.classList.toggle("detail",i>=7);$("#back").hidden=i<7;let key=i===0?'a'+kit.join(''):i
 if(meshCache.has(key)){parts=meshCache.get(key);for(let a of parts)a.tint=null}
 else{parts=[];[armor,watch,motor,robot,quartz,drone,phone,reactor,visor][i]();for(let a of parts){
 let pts=a.polys.flatMap(f=>f.a);a.center=new THREE.Box3().setFromPoints(pts).getCenter(new V());a.size=Math.max(...pts.map(v=>v.distanceTo(a.center)))
 }
 if(meshCache.size>=4)meshCache.delete(meshCache.keys().next().value)
 meshCache.set(key,parts)}
 projects.forEach((b,j)=>b.classList.toggle('on',i===j))
 $('h1').textContent=titles[i];$('#info').textContent=parts.length+' COMPONENTES';spread=first?0:1;view=1;setMode(0,true)
 if(!first)say(titles[i]+' • '+parts.length+' componentes')
}
function setMode(i,silent=false){
 mode=i;chosen=solo=null;spin=false;zoom=1;rx=-.09;ry=i===1?[-.42,-.95,-.65,-.55,-.95,-.52,-.8,-.8,-.74][model]:[-.32,-.23,-.41,-.29,-.23,-.25,-.35,-.25,-.3][model];$('article').hidden=true;dirty=true
 tools[0].innerHTML=icon(paths[4])+(i===1?'Montar':'Desmontar')
 tools.forEach((b,j)=>b.classList.toggle('on',i===j+1&&j<2))
 if(!silent)say(['Modelo montado','Peças separadas • Arraste para girar','Interior • Toque para inspecionar'][i])
}
function rotate(){dirty=true;spin=!spin;tools[3].classList.toggle('on',spin)}
function modal(html){let d=$('dialog');d.innerHTML='<button class="close" aria-label="Fechar" onclick="this.parentNode.close()">✕</button>'+html;d.showModal();return d}
function list(){let d=modal('<h2>'+titles[model]+'</h2>');parts.forEach(a=>{let b=document.createElement('button');b.textContent=a.name;b.onclick=()=>{d.close();select(a)};d.append(b)})}
function select(a,isolate=false){
 chosen=a;solo=isolate;zoom=1;dirty=true;spin=false;tools[3].classList.remove('on')
 let el=$('article');el.hidden=false;el.innerHTML='<button class="close" aria-label="Voltar" onclick="setMode(mode)">✕</button><h2>'+a.name+'</h2><p>'+a.desc+'</p><div class="colors"></div><button onclick="select(chosen,!solo)">'+(solo?'Ver conjunto':'Isolar')+'</button> <button onclick="setMode(mode)">Voltar</button>'
 ;[blue,gold,'#ff5161','#63ffbc'].forEach((c,i)=>{let b=document.createElement('button');b.style.background=c;b.title=['Azul','Ouro','Vermelho','Verde'][i];b.onclick=()=>{a.tint=c===blue?null:c;dirty=true};$('.colors').append(b)})
 if(deep(a)>=0){let b=document.createElement('button');b.textContent='Abrir peça';b.className='on';b.onclick=()=>openPart(a);el.append(b)}
 say(a.name+' • '+a.desc)
}
// Reuse a compact depth buffer during gestures. Idle frames keep the full vector finish.
let bitmap,depth,rgba,fastCanvas=document.createElement('canvas'),fastContext=fastCanvas.getContext('2d'),quality=1,needFine=false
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
 let k=bright?1:metal?.46+.49*l+.22*l**7:.38+.59*l*l
 let spec=metal?65*l**13:8
 let color=0xff000000|(Math.min(255,(rgb&255)*k+spec)<<16)|(Math.min(255,((rgb>>8)&255)*k+spec)<<8)|Math.min(255,(rgb>>16)*k+spec)
 for(let i=0;i<verts.length;i++){
 const v=verts[i]
 px[i]=xx+s*(v.x*m[0]+v.y*m[4]+v.z*m[8])
 py[i]=yy+s*(v.x*m[1]+v.y*m[5]+v.z*m[9])
 pz[i]=o.z+v.x*m[2]+v.y*m[6]+v.z*m[10]
 }
 for(let i=2;i<verts.length;i++)paintTriangle(0,i-1,i,w,h,color)
 }}
 fastContext.putImageData(bitmap,0,0);ctx.drawImage(fastCanvas,0,0,W,H)
}

let W,H,dpr
function resize(){W=C.clientWidth;H=C.clientHeight;dpr=Math.min(1.65,devicePixelRatio,Math.sqrt(2300000/(W*H)));C.width=W*dpr;C.height=H*dpr;dirty=true}
onresize=resize;resize()
function frame(time,sync=false){
 if(!sync)requestAnimationFrame(frame)
 let dt=Math.min(.08,(time-last)/1000);last=time
 if(spin){ry+=dt*.72;dirty=true}
 if(stage!==2||(!dirty&&!needFine))return
 if(!dirty&&touches.size&&!sync)return
 const start=performance.now()
 let small=W<=720&&H>W,space=H-(small?290:H<450?80:140),cx=W/2-(chosen&&!small?W*.115:0),cy=small?(H-56)/2:(H-(H<450?48:92))/2
 space=Math.max(140,space)
 let base=Math.min(space/110,(W-(small?22:235))/(model===0?90:115)),goal=mode===1?1:0
 if(chosen&&small){cy*=.73;base*=.72}
 spread+=(goal-spread)*Math.min(1,dt*8)
 aim=zoom*(chosen?Math.min(11,39/chosen.size):1)/(1+spread*[.47,.45,.48,.49,.55,.58,.54,.58,.62][model])
 view+=(aim-view)*Math.min(1,dt*12);dirty=Math.abs(aim-view)>.002||Math.abs(goal-spread)>.001
 let scale=base*view;if($('#scale').textContent!==zoom.toFixed(1)+'×')$('#scale').textContent=zoom.toFixed(1)+'×'
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H)

 let r=base*45
 const moving=!sync&&(spin||dirty||(touches.size&&travel>6))
 ctx.save();ctx.translate(cx,cy)
 ctx.strokeStyle='#37bfff35';ctx.lineWidth=1
 function arc(r,a=0,b=tau){ctx.beginPath();ctx.arc(0,0,r,a,b);ctx.stroke()}
 arc(r);arc(r*1.04)
 for(let i=0;i<120;i++){let a=i*tau/120;ctx.beginPath();ctx.moveTo(r*1.06,0);ctx.lineTo(r*(i%5?1.07:1.095),0);ctx.stroke();ctx.rotate(tau/120)}
 ctx.translate(0,base*50);ctx.scale(1,.17)
 let g=ctx.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,'#2aeaff64');g.addColorStop(1,'#07aaff00');ctx.fillStyle=g;ctx.fillRect(-r,-r,2*r,2*r)
 ctx.strokeStyle='#24ceff99';ctx.lineWidth=2;arc(r*.84);arc(r*.69);arc(r*.98);ctx.lineWidth=7;ctx.strokeStyle='#46efff';ctx.shadowColor='#00cdff';ctx.shadowBlur=moving?0:8;for(let j=0;j<6;j++)arc(.9*r,j*pi/3,j*pi/3+.67)
 ctx.restore()
 let rot=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx,ry,0)),origin=chosen?chosen.o.clone().add(chosen.center).addScaledVector(chosen.move,spread):new V()
 if(moving){
 fastRender(rot,origin,cx,cy,scale)
 needFine=true
 const cost=performance.now()-start
 if(cost>20&&quality>.58)quality=Math.max(.55,quality-.12)
 else if(cost<8&&quality<1)quality=Math.min(1,quality+.03)
 return
 }
 needFine=false
 faces=[]
 for(let a of parts){
 if(solo&&a!==chosen)continue
 let o=a.o.clone().addScaledVector(a.move,spread).sub(origin).applyMatrix4(rot)
 let ghost=chosen?a!==chosen:mode===2&&!a.inside;if(chosen&&a.inside&&ghost&&!solo)ghost=2
 for(let f of a.polys){
 let n=f.n.clone().applyMatrix4(rot)
 
 let z=0,path=new Path2D()
 f.a.forEach((v,i)=>{let u=v.clone().applyMatrix4(rot).add(o);z+=u.z;path[i?'lineTo':'moveTo'](cx+u.x*scale,cy+u.y*scale)})
 path.closePath()
 let col=a.tint||(model===0&&!metallic&&f.col!==ice?blue:f.col)
 faces.push({a,z:z/f.a.length,path,col,ghost,l:Math.abs(n.x*.48-n.y*.76+n.z*.41)})
 }}
 faces.sort((a,b)=>a.z-b.z)
 ctx.lineJoin="round";let gradients=new Map()
 for(let f of faces){
 let {path,col,ghost,l}=f
 if(model===0&&metallic&&!ghost){
 let glow=col===ice||col==='#ffffff'
 let m=.46+.49*l+.22*Math.pow(l,7),v=parseInt(col.slice(1),16),spec=65*Math.pow(l,13)
 ctx.globalAlpha=1
 ctx.fillStyle=glow?col:'rgb('+((v>>16)*m+spec)+','+((v>>8&255)*m+spec)+','+((v&255)*m+spec)+')'
 if(!glow&&f.a.polys.length&&[silver,titan,trim,copper,purple].includes(col)&&l<.86){
 const x=cx+(f.a.o.x-origin.x)*scale*.94, w=Math.max(4,scale*f.a.size*.7)
 const baseColor=ctx.fillStyle,key=x+"-"+w+"-"+baseColor;if(gradients.has(key))ctx.fillStyle=gradients.get(key);else{const grad=ctx.createLinearGradient(x-w,0,x+w,0)
 grad.addColorStop(0,baseColor);grad.addColorStop(.28,baseColor);grad.addColorStop(.43,'rgb('+((v>>16)*m+55)+','+((v>>8&255)*m+55)+','+((v&255)*m+55)+')');grad.addColorStop(.64,baseColor);grad.addColorStop(1,baseColor);ctx.fillStyle=grad;gradients.set(key,grad)}
 }
 if(glow){ctx.shadowColor=ice;ctx.shadowBlur=10}
 ctx.fill(path);ctx.shadowBlur=0;ctx.lineWidth=.58;ctx.strokeStyle=ctx.fillStyle;ctx.stroke(path);continue
 }
 if(!ghost){
 ctx.fillStyle='#04162c';ctx.fill(path)
 ctx.globalAlpha=col===light||col===gold?.92:.14+.63*l*l
 ctx.fillStyle=col;ctx.fill(path)
 }
 ctx.globalAlpha=ghost===2?.21:ghost?.065:col===dark?.48:.8;ctx.strokeStyle=col===blue?'#72efff':col===dark?'#2199f5':col;ctx.lineWidth=ghost?.65:.95;ctx.stroke(path)
 }
 ctx.globalAlpha=1
 if(!small&&!chosen&&W>810&&H>480&&mode===0&&!spin&&Math.abs(ry+.32)<.15&&Math.abs(rx+.09)<.1&&zoom===1&&spread<.01){
 let labels=[[0,4,17],[0,5,7],[1,3,11],[0,7,12],[0,2,6],[1,4,9],[2,1,3],[2,6,11],[0,1,4]][model]
 labels.forEach((i,j)=>{let a=model===0&&j===2?parts.find(q=>q.name==='Luva esquerda'):parts[i],v=a.o.clone().applyMatrix4(rot),s=j===1?-1:1,x=cx+v.x*scale,y=cy+v.y*scale,tx=cx+s*Math.min(W*.215,r*1.12),ty=y+(j===0?-12:32)
 ctx.strokeStyle='#48caddaa';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(tx-s*25,ty);ctx.lineTo(tx,ty);ctx.stroke();ctx.fillStyle='#a1faff';ctx.beginPath();ctx.arc(x,y,3,0,tau);ctx.fill();ctx.font='13px monospace';ctx.textAlign=s>0?'left':'right';ctx.fillText(a.name.toUpperCase(),tx+s*7,ty+4)})
 }
}
let touches=new Map(),travel=0
function distance(){let [a,b]=touches.values();return Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)}
function magnify(k){zoom=Math.max(.38,Math.min(5,zoom*k));dirty=true}
C.onpointerdown=e=>{C.setPointerCapture(e.pointerId);touches.set(e.pointerId,e);travel=touches.size>1?10:0;if(spin)rotate()}
C.onpointermove=e=>{let old=touches.get(e.pointerId);if(!old)return
 let d=touches.size>1?distance():0;touches.set(e.pointerId,e)
 if(d){magnify(distance()/d);return}
 let x=e.clientX-old.clientX,y=e.clientY-old.clientY;travel+=Math.hypot(x,y);ry+=x*.009;rx-=y*.009;dirty=true}
C.onpointercancel=e=>{touches.delete(e.pointerId);dirty=true}
C.onpointerup=e=>{touches.delete(e.pointerId);if(travel>6){dirty=true;return}
 if(needFine){spin=false;dirty=true;frame(performance.now(),true)}
 for(let i=faces.length-1;i>=0;i--){let f=faces[i];if((!chosen||f.a===chosen)&&!f.ghost&&ctx.isPointInPath(f.path,e.offsetX*dpr,e.offsetY*dpr)){select(f.a);return}}
 if(chosen)setMode(mode)}
C.onwheel=e=>{e.preventDefault();magnify(Math.exp(-e.deltaY*.001))}
$('#plus').onclick=()=>magnify(1.25);$('#minus').onclick=()=>magnify(.8)
const clean=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
$('form').onsubmit=e=>{e.preventDefault();let f=$('input');let s=f.value;f.value='';f.blur();if(s.trim())run(s)}
$('#mixButton').onclick=mixer;$('#help').onclick=help;$('#choose').onclick=catalog
$('#mic').innerHTML=icon('M9 5A3 3 0 0 1 15 5V12A3 3 0 0 1 9 12ZM5 11A7 7 0 0 0 19 11M12 18V22M9 22H15')
$('#send').innerHTML=icon('M2 3L22 12L2 21L6 12ZM6 12H15')
$('#full').innerHTML=icon('M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15')
$('#full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{say('Tela cheia indisponível neste navegador.')}}
function speaker(){$('#sound').innerHTML=icon('M2 9H6L12 4V20L6 15H2Z'+(voice?'M16 8Q20 12 16 16M19 5Q26 12 19 19':'M16 9L22 15M22 9L16 15'))}
speaker()
let stage=0,listening=null,handsFree=false,talking=false,sequence=0,timer,failures=0
const synth=window.speechSynthesis,Rec=window.SpeechRecognition||window.webkitSpeechRecognition
function status(t){$('output').textContent=t;if($('dialog').open&&$('#hint'))$('#hint').textContent=t}
function stopMic(){
 handsFree=false;clearTimeout(timer);$('#mic').classList.remove('active','heard')
 if(listening){let r=listening;listening=null;r.abort()}
}
function schedule(){clearTimeout(timer);if(handsFree&&!talking&&!listening)timer=setTimeout(hear,180)}
function hear(){
 if(!handsFree||talking||listening)return
 if(!Rec){stopMic();return status('Voz indisponível aqui. Use o ditado do teclado ou digite.')}
 let r=listening=new Rec();r.lang='pt-BR';r.maxAlternatives=3;r.continuous=false;r.interimResults=false
 r.onstart=()=>{if(r===listening){$('#mic').classList.add('heard');status('Ouvindo… Toque no microfone para parar.')}}
 r.onresult=e=>{if(r!==listening||talking)return;failures=0;let alts=Array.from(e.results[0],x=>x.transcript)
 let t=alts.find(x=>/papai cheg|fabric|armadura|nucleo|visor|isol|aranha|aracne|haste|mistur|montar|zoom|capacete|girar/.test(clean(x)))||alts[0];run(t)}
 r.onerror=e=>{if(r!==listening||e.error==='aborted')return
 if(e.error==='no-speech'&&++failures<3)return
 stopMic();status(/not-allowed/.test(e.error)?'Permita o microfone no navegador ou digite.':'Escuta pausada. Toque para tentar de novo ou digite.')}
 r.onend=()=>{if(listening!==r)return;listening=null;$('#mic').classList.remove('heard');schedule()}
 try{r.start()}catch{stopMic();status('Não foi possível iniciar a escuta. Use o teclado.')}
}
let speechDelay=0
function say(t){
 status(t);clearTimeout(speechDelay)
 if(!voice||!synth){schedule();return}
 clearTimeout(timer)
 if(!handsFree&&!synth.speaking&&!synth.pending)speakOnce(t)
 else speechDelay=setTimeout(()=>speakOnce(t),80)
}
function speakOnce(t){
 let token=++sequence
 if(!voice||!synth){talking=false;schedule();return}
 talking=true;clearTimeout(timer)
 if(listening){let r=listening;listening=null;r.abort();$('#mic').classList.remove('heard')}
 if(synth.speaking||synth.pending)synth.cancel()
 let spoken=t.includes(' • ')?(/componentes$/.test(t)?t.split(' • ')[0]+'. Tudo pronto.':t.split(' • ')[0]+'.'):t
 if(/expli|funcao|serve/.test(lastCommand))spoken=t.replace(' • ','. ')
 let u=new SpeechSynthesisUtterance(spoken);configure(u)
 const done=()=>{if(sequence!==token||!talking)return;talking=false;schedule()}
 u.onend=done;u.onerror=done;
 try{if(synth.paused)synth.resume();synth.speak(u)}catch{done()}
 setTimeout(()=>{if(talking&&token===sequence){if(synth.speaking)synth.cancel();done()}},Math.max(4600,spoken.length*125))
}
$('#mic').onclick=()=>{
 clearTimeout(speechDelay)
 if(handsFree&&!talking){stopMic();return status('Microfone desligado.')}
 failures=0;handsFree=true;$('#mic').classList.add('active');sequence++;talking=false;synth?.cancel();hear()
}
let profile={id:'',pitch:1,rate:1}
try{Object.assign(profile,JSON.parse(localStorage.getItem('edith.speaker.v2')||'{}'))}catch{}
function track(v){return v.voiceURI||v.name}
function voiceRank(v){
 const name=clean(v.name),br=/^pt[-_]br/i.test(v.lang)
 const low=/\b(felipe|fabio|antonio|daniel|ricardo|thiago|tiago|jorge|raphael|rafael|luciano|humberto|joao|duarte|masculino|male)\b/.test(name)
 return (br?200:0)+(low?35:0)+(/premium|natural|aprimorada|neural|enhanced/.test(name)?90:0)+(v.localService?2:0)
}
function voices(){return (synth?.getVoices()||[]).filter(v=>/^pt([-_]|$)/i.test(v.lang)).sort((a,b)=>voiceRank(b)-voiceRank(a))}
function configure(u){
 const options=voices(),v=options.find(v=>track(v)===profile.id)||options[0]
 if(v)u.voice=v
 u.lang=v?.lang||'pt-BR';u.pitch=profile.pitch;u.rate=profile.rate
}
function voiceMenu(){
 let d=modal('<h2>Voz da EDITH</h2><p>Perfil grave em português</p><label>Voz do dispositivo<select id="speakerList"></select></label><label>Tom <span id="pitchValue"></span><input type="range" min="0.55" max="1.25" step="0.01" id="pitch"></label><label>Velocidade <span id="rateValue"></span><input type="range" min="0.7" max="1.25" step="0.01" id="rate"></label><button id="go">Testar voz</button><button id="mute"></button><button id="resetProfile">Restaurar perfil EDITH</button><button id="finish">Concluir</button>')
 const menu=$('#speakerList')
 function save(){try{localStorage.setItem('edith.speaker.v2',JSON.stringify(profile))}catch{}}
 function refresh(){
 let list=voices();menu.replaceChildren(new Option('Automática · '+(list[0]?.name||'Padrão do sistema'),''))
 for(let v of list)menu.add(new Option(v.name+' · '+v.lang,track(v)))
 menu.value=list.some(v=>track(v)===profile.id)?profile.id:''
 for(let k of ['rate','pitch']){
 const input=$('#'+k),label=$('#'+k+'Value')
 input.value=profile[k];label.textContent=Number(profile[k]).toFixed(2).replace('.',',')
 input.oninput=()=>{profile[k]=Number(input.value);label.textContent=profile[k].toFixed(2).replace('.',',');save()}
 }
 $('#mute').textContent=voice?'Silenciar respostas':'Ativar respostas'
 }
 menu.onchange=()=>{profile.id=menu.value;save()}
 $('#go').onclick=()=>{voice=true;speaker();refresh();say('Às suas ordens, senhor. Todos os sistemas estão operacionais.')}
 $('#mute').onclick=()=>{sequence++;synth.cancel();talking=false;voice=!voice;speaker();refresh();say(voice?'Às suas ordens, senhor.':'Voz desligada')}
 $('#resetProfile').onclick=()=>{profile={id:'',pitch:1,rate:1};save();refresh()}
 $('#finish').onclick=()=>d.close()
 synth.addEventListener?.('voiceschanged',refresh)
 d.addEventListener('close',()=>synth.removeEventListener?.('voiceschanged',refresh),{once:true})
 refresh()
}
$('#sound').onclick=()=>synth?voiceMenu():status('Voz indisponível neste navegador.')
voices()
function enter(n){
 stage=n;document.body.classList.toggle('sleep',n!==2)
 if(n!==2){spin=false;$('#state').textContent=n?'SISTEMAS ATIVOS':'SISTEMA EM ESPERA';$('#enter').textContent=n?'Oficina':'Ativar por toque';$('input').placeholder=''
 if(!n){stopMic();say('Entrando em modo de espera, senhor.')}else say('Bem-vindo de volta, senhor. Sistemas operacionais.')}
 else{$('input').placeholder='Dê um comando à EDITH…';resize()}
}
$('#enter').onclick=()=>stage?catalog():enter(1)
$('#home').onclick=()=>enter(1)
function build(i){enter(2);load(i)}
function catalog(){
 enter(2);let d=modal('<h2>Escolher protótipo</h2><p>Digite ou diga o nome de um dos modelos disponíveis.</p><input id="proto" placeholder="Ex. relógio a quartzo" aria-label="Protótipo"><button id="go">Fabricar</button><p id="hint" role="status"></p><div id="catalog"></div><button id="listen">Microfone</button>')
 ;['Mark II',...names.slice(1),'Aracne','Combinar peças'].forEach((n,i)=>{let b=document.createElement('button');b.textContent=n;b.onclick=()=>{d.close();if(i===8)mixer();else if(i===7||i===0)fit(i===7?1:0);else build(i)};$('#catalog').append(b)})
 $('#go').onclick=()=>run($('#proto').value);$('#proto').onkeydown=e=>{if(e.key==='Enter')$('#go').click()}
 $('#listen').onclick=()=>$('#mic').click()
 say('Que protótipo deseja fabricar, senhor?')
}
function deep(a){return model===0&&a?(a.name==='Núcleo'?7:a.name==='Visor'?8:-1):-1}
function openPart(a){let k=deep(a);if(k>=0){load(k,true);setMode(1,true);say(titles[k]+' • '+parts.length+' componentes')}else setMode(2)}
$('#back').onclick=()=>load(0)
let lastCommand=""
function run(raw){
 lastCommand=clean(raw)
 let s=clean(raw).trim().replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').replace(/fabrique|fabrica\b|fabricacao|crie|projetar|construir/g,'fabricar').replace(/mark ii\b|mark dois|marque dois|marc 2|mark 2/g,'prateada'),d=$('dialog')
 if(/desligar sistemas|repouso/.test(s)){d.close();return enter(0)}
 if(!stage){if(!/papai cheg|papai ja cheg|pai chegou/.test(s))return say('Sistema em espera.');if(!s.includes('fabricar'))return enter(1);stage=1}
 if(stage===1&&!s.includes('fabricar')&&!/oficina|prototipo/.test(s))return say('Aguardando instruções, senhor.')
 if((/mistur|combinar|combine|mesclar|personaliz/.test(s)&&!/capacete|braco|luva|peitoral|perna|bota|haste|nucleo/.test(s))||/hibrid/.test(s)){d.close();enter(2);return mixer()}
 let kind=/aracne|aranha|aracni/.test(s)?1:/prateada|homem de ferro/.test(s)?0:null
 let modules=[/capacete|mascara/,/peitoral|torax/,/nucleo|reator/,/braco/,/luva/,/perna/,/bota/,/haste|tentaculo|patas/]
 let chunks=s.split(/ +(?:e|com) +/)
 if(chunks.length>1&&chunks.some(c=>/aracne|aranha/.test(c))&&chunks.some(c=>/prateada|homem de ferro/.test(c))){
 d.close()
 for(let chunk of chunks){
 let id=/aracne|aranha/.test(chunk)?1:0
 let subset=modules.map((re,j)=>re.test(chunk)?j:-1).filter(j=>j>=0)
 if(!subset.length)kit.fill(id);else for(let j of subset)kit[j]=id
 }
 return fit(null)}
 let indexes=modules.map((re,i)=>re.test(s)?i:-1).filter(i=>i>=0)
 if(indexes.length&&(kind!==null||indexes.includes(7)&&/adicione|coloque|tire|remov|sem |ative/.test(s))&&!/isol|zoom|detalh|abra/.test(s)){
 d.close();for(let j of indexes)kit[j]=/tire|remov|sem /.test(s)?0:kind??1
 return fit(null)}
 if(kind!==null&&!/isol|zoom|abra/.test(s)){d.close();return fit(kind)}
 if(/holograma|metalico/.test(s)&&model===0&&stage===2){metallic=!s.includes('metalico');dirty=true;return say(metallic?'Acabamento metálico.':'Holograma ativado.')}
 if(/oficina/.test(s)&&!s.includes('fabricar')){d.close();return catalog()}
 s=s.replace(/reator/g,'nucleo').replace(/mascara/g,'capacete').replace(/fiacao|cabos/g,'fios').replace(/viseira/g,'visor').replace(/pilha/g,'bateria')
 let i=/quartzo|relogio digital|relogio a pilha/.test(s)?4:/celular|telefone|smartphone/.test(s)?6:/drone/.test(s)?5:/armadura/.test(s)?0:/relogio/.test(s)?1:/robo/.test(s)?3:/motor/.test(s)&&!(model===5&&/motor [1234]/.test(s))?2:-1
 if(d.open&&d.querySelector('#proto')&&i<0){
 if(/cancel|fech|voltar/.test(s)){d.close();return}
 $('#hint').textContent='Modelo indisponível. Escolha uma opção abaixo.';say($('#hint').textContent);return}
 if(d.open)d.close()
 if(i<0&&/fabricar|prototipo/.test(s))return catalog()
 if(i>=0&&(stage!==2||i!==model||/fabricar/.test(s))){enter(2);load(i,true)}
 if(/desligue o microfone|parar de ouvir/.test(s)){stopMic();return say('Microfone desligado.')}
 if(/voltar|volte|camada anterior/.test(s))return chosen?setMode(mode):model>=7?load(0):setMode(0)
 if(/desmont|separ|explod/.test(s))return setMode(1)
 if(/mont|restaur|reinici|recompo/.test(s))return setMode(0)
 if(/parar|pare|gir|rotac/.test(s)){if(spin===/parar|pare/.test(s))rotate();return say(spin?'Girando':'Rotação pausada')}
 if(/pecas|componentes/.test(s))return list()
 let a=parts.filter(q=>s.includes(clean(q.name))).sort((a,b)=>b.name.length-a.name.length)[0]||parts.find(q=>s.split(/\W+/).some(w=>w.length>3&&clean(q.name).startsWith(w.replace(/s$/,''))))
 if(/interior|dentro|raio|detalhes|abrir|abra/.test(s)&&!(i>=0&&!a&&/abrir|abra/.test(s)))return openPart(a||chosen)
 if(a||chosen&&/isol|expli|ouro|dourad|vermelh|verde|azul/.test(s)){
 a=a||chosen
 if(/ouro|dourad|vermelh|verde|azul/.test(s))a.tint=/ouro|dourad/.test(s)?gold:/verde/.test(s)?'#63ffbc':/vermelh/.test(s)?'#ff5161':null
 return select(a,/isol/.test(s)||solo&&chosen===a)}
 if(/afast|diminu|menos|reduz/.test(s))return magnify(.7)
 if(/zoom|aproxim|ampli/.test(s))return magnify(1.5)
 if(i>=0)return say(titles[i]+' pronto para inspeção.')
 if(/ajuda|comando/.test(s))return help()
 say('Não reconheci o comando, senhor. Toque em ajuda para ver exemplos.')
}
function help(){
 let d=modal('<h2>Controle por voz</h2><p>Toque no microfone e permita o acesso. Toque novamente para encerrar a escuta. O navegador pode pausar o microfone.</p><p>Na oficina, arraste para girar, use dois dedos para ampliar ou toque em uma peça. Para ver outra camada, selecione o núcleo ou o visor da armadura e toque em Abrir peça.</p><p>Comandos disponíveis</p>')
 for(let s of ['Fabricar Mark II','Fabricar Aracne','Combinar peças','Coloque as luvas da Aracne','Adicione as hastes','Isole o núcleo','Abra essa peça','Mostre os fios','Volte uma camada','Fabricar relógio a quartzo','Isole a bateria','Mostre o interior','Separe as peças','Monte novamente','Desligar sistemas']){
 let b=document.createElement('button');b.textContent=s;b.onclick=()=>{d.close();run(s)};d.append(b)}
}
function orb(){
 let html='<svg viewBox="-200 -200 400 400" aria-hidden="true"><defs><radialGradient id="shine"><stop stop-color="white"/><stop offset=".22" stop-color="#70ffff"/><stop offset=".55" stop-color="#00bfff" stop-opacity=".42"/><stop offset="1" stop-color="#006cff" stop-opacity="0"/></radialGradient></defs><circle r="82" fill="url(#shine)" stroke="none"/>'
 for(let j=0;j<3;j++){html+='<g stroke="'+['#229bdb','#2ee9ff','#9fffff'][j]+'">'
 for(let k=0;k<9;k++){let r=182-j*48-k*5;html+='<circle r="'+r+'" opacity="'+(.32+k*.065)+'" stroke-width="'+[.55,1,3,.6,6,1,.5,2,.6][k]+'" stroke-dasharray="'+['1 5','110 43 3 9','2 6','0','45 102 7 5','3 2','0','86 6 5 16','1 3'][k]+'"/>'}
 for(let k=0;k<120;k++){let a=k*2.4,r=36+((k*71+j*41)%160);html+='<circle cx="'+r*cos(a)+'" cy="'+r*sin(a)+'" r="'+(k%5===0?1:.4)+'" fill="#8effff" stroke="none"/>'}
 html+='</g>'}
 $('#orb').innerHTML=html+'</svg>'
}
orb();load(0,true);$('input').placeholder='';requestAnimationFrame(frame)
