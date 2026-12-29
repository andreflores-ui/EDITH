// Original block animation, perspective camera, procedural sets and word captions.
const {sin,cos,PI}=Math;
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
export function storyboard(text){
 const words=text.replace(/[*#_`]/g,'').trim().split(/\s+/).filter(Boolean);
 const scenes=[];
 let line='',place='vale',night=false;
 for(const [wi,word] of words.entries()){
  line+=(line?' ':'')+word;
  if(line.length<88&&wi<words.length-1&&!(line.length>=32&&/[.!?…]$/.test(word)))continue;
  const q=norm(line);
  if(/noite|lua|escuro|estrel/.test(q))night=true;
  if(/amanhec|sol nasceu|de dia|manha/.test(q))night=false;
  if(/floresta|bosque|arvore|mata\b/.test(q))place='bosque';
  else if(/cidade|vila|casa|rua|aldeia/.test(q))place='vila';
  else if(/mar\b|oceano|praia|rio\b|lago/.test(q))place='ilha';
  else if(/montanha|alto|pedra|vale/.test(q))place='vale';
  const action=/pul|salt|voou|voar|mergulh/.test(q)?'jump':/corr|fug|dispar|rapido/.test(q)?'run':/mag|poder|brilh|luz|energia|feitic/.test(q)?'spark':/olh|viu|ouv|pens|parou/.test(q)?'look':'walk';
  scenes.push({line,place,night,action,friend:/amig|irma|juntos|dupla|companheir|os dois/.test(q)});
  line='';
 }
 return scenes;
}
export function makeFilm(canvas){
 const c=canvas.getContext('2d',{alpha:false}),w=540,h=960;
 const shades=new Map();
 function shade(color,k){
  const key=color+k;
  if(!shades.has(key)){
   const n=parseInt(color.slice(1),16);
   shades.set(key,'rgb('+[n>>16,n>>8&255,n&255].map(x=>Math.min(255,Math.round(x*k))).join(',')+')');
  }
  return shades.get(key);
 }
 const rect=(x,y,a,b,color)=>{c.fillStyle=color;c.fillRect(x,y,a,b)};
 function gradient(y,b,...cols){
  const g=c.createLinearGradient(0,y,0,b);cols.forEach((v,i)=>g.addColorStop(i/(cols.length-1),v));return g;
 }
 return function draw(scene,time,duration,shot,elapsed){
  const {night,place,action,line}=scene;
  const f=Math.min(.999,time/duration),u=elapsed;
  const cam=shot%5;
  const angle=[.28,-.65,.65,2.65,-.22][cam]+(f-.5)*[.48,.7,-.8,.47,.38][cam];
  const tilt=[-.075,.115,.32,.05,-.12][cam]+.04*sin(f*PI);
  const distance=[4.5,7.4,10.2,6.2,5.3][cam]*(1.05-.13*f);
  const aim=[2.54,1.92,1.5,2,2.24][cam];
  const ca=cos(angle),sa=sin(angle),cp=cos(tilt),sp=sin(tilt);
  const horizon=453-755*sp/cp;
  c.save();c.scale(canvas.width/w,canvas.height/h);
  rect(0,0,w,h,night?gradient(0,horizon,'#10143f','#41366d','#c289b3'):gradient(0,horizon,'#4099f6','#91dafa','#fbfff5'));
  const rand=i=>{let v=sin(i*63.42+29)*43657;return v-Math.floor(v)};
  if(night)for(let i=0;i<80;i++)rect(rand(i)*w,rand(i+90)*horizon,3,3,'#fff8');
  for(let i=0;i<14;i++){
   const x=((i*233+angle*460+u*5+4000)%900)-210,y=horizon-90-rand(i)*420;
   rect(x,y,138,18,night?'#979ac322':'#ffffffbb');rect(x+30,y-17,65,17,night?'#979ac322':'#ffffffbb');
  }
  const grass=place==='ilha'?'#34a5c9':night?'#365470':'#72ba85';
  rect(0,horizon,w,h-horizon,gradient(horizon,960,night?'#59477f':'#abd7d2',grass,grass));
  for(let i=-1;i<13;i++){
   const x=i*56-(angle*130%56),height=rand(i+10)*76;
   rect(x,horizon-height,57,height+28,night?'#4d5379':'#8abac6');
  }
  let faces=[];
  function point(x,y,z){
   const a=ca*x-sa*z,b=sa*x+ca*z,d=distance-b*cp-(y-aim)*sp;
   return [270+755*a/d,453-755*((y-aim)*cp-b*sp)/d,d];
  }
  const indices=[[0,1,3,2],[4,5,7,6],[0,2,6,4],[1,3,7,5],[0,1,5,4],[2,3,7,6]];
  function box(x,y,z,a,b,d,col,rx=0,rz=0){
   const p=[],sx=sin(rx),cx=cos(rx),sz=sin(rz),cz=cos(rz);
   for(let i=0;i<8;i++){
    let X=i&1?a/2:-a/2,Y=i&2?b/2:-b/2,Z=i&4?d/2:-d/2;
    const yy=Y*cx-Z*sx;
    p.push(point(x+X*cz-yy*sz,y+X*sz+yy*cz,z+Y*sx+Z*cx));
   }
   if(p.some(t=>t[2]<.2)||p.every(t=>t[0]<0)||p.every(t=>t[0]>w)||p.every(t=>t[1]<0)||p.every(t=>t[1]>h))return;
   const ex=distance*sa*cp-x,ey=aim+distance*sp-y,ez=distance*ca*cp-z;
   const ly=ey*cz-ex*sz;
   const look=[ex*cz+ey*sz,ly*cx+ez*sx,ez*cx-ly*sx];
   for(let j=0;j<3;j++){
    if(Math.abs(look[j])<=[a,b,d][j]/2)continue;
    const side=[2,4,0][j]+Number(look[j]>0),points=indices[side].map(i=>p[i]);
    faces.push([points.reduce((s,t)=>s+t[2],0)/4,points,shade(col,[.66,1,.76,.9,.56,1.18][side]*(night?.82:1))]);
   }
  }
  function paint(){
   faces.sort((a,b)=>b[0]-a[0]);c.lineWidth=.8;c.lineJoin='round';
   for(const [,points,color] of faces){
    c.fillStyle=c.strokeStyle=color;c.beginPath();
    for(const p of points)c.lineTo(p[0],p[1]);
    c.closePath();c.fill();c.stroke();
   }
   faces=[];
  }
  const speed=action==='run'?3.2:action==='look'||action==='spark'?0:1.12;
  for(let i=0;i<42;i++){
   const x=(rand(i)-.5)*38,z=(ca<0?1:-1)*(5+((rand(i+45)*26+speed*u)%26));
   const y=place==='vale'?-3:-.24;
   if(place==='ilha'){box(x,y,z,2,.08,.32,'#9bf7f5');continue}
   if(place==='vila'||place==='vale'&&i%3===0){
    box(x,y+.8,z,2,1.7,1.8,'#ffe1b2');box(x,y+1.8,z,2.4,.42,2.2,'#b4624c');
    box(x,y+2.2,z,1.7,.4,1.55,'#d57b50');box(x,y+.65,z+.93,.5,1.3,.06,'#573e45');
    box(x+.62,y+1,z+.94,.4,.45,.08,night?'#ffe6a2':'#59aaca');
   }else{
    const size=1+rand(i+3)*1.1;
    box(x,y+1,z,.46,2,.46,'#704432');box(x,y+2.5,z,size*1.6,1.8,size*1.6,'#297667');box(x,y+3.8,z,size,1.15,size,'#55a458');
   }
  }
  paint();
  const floor=place==='ilha'?['#dda977','#f4cc91']:place==='bosque'?['#639c42','#75b44c']:['#414f69','#52617a'];
  for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){
   const z=j*1.45-(u*speed%1.45);
   box(i*1.45,-.37,z,1.445,.72,1.445,floor[rand(i*18+j+Math.floor(u*speed/1.45))>.46?1:0]);
  }
  paint();
  const shadow=point(0,.03,0);c.fillStyle='#07132e66';c.beginPath();c.ellipse(shadow[0],shadow[1],620/distance,130/distance,0,0,2*PI);c.fill();
  function actor(x,z,other){
   const phase=u*(speed>2?12:7)+(other?PI:0),walk=speed?sin(phase)*.57:0;
   const lift=action==='jump'?1.1*sin(PI*f):0;
   const y=lift+Math.abs(walk)*.16+.022*sin(u*4);
   const skin=other?'#a8684a':'#f0b38b',hair=other?'#3c2030':'#222138',coat=other?'#a6455b':'#087f8d',edge=other?'#ffc756':'#53e1d2';
   const part=(a,b,d,...args)=>box(x+a,y+b,z+d,...args);
   for(const side of [-1,1]){
    const step=walk*side;
    part(side*.255,.61,-sin(step)*.46,.48,1.1,.57,'#223152',step);
    part(side*.255,.18,-sin(step)*.92+.06,.49,.32,.68,'#182039',step);
    const arm=action==='spark'||action==='jump'?-1.55+sin(phase)*.16:-step;
    const reach=arm<-1?.28:0;
    part(side*.78,1.68+reach,-sin(arm)*.45,.48,.96,.56,coat,arm);
    part(side*.78,1.19+reach*2,-sin(arm)*.92,.44,.38,.49,skin,arm);
    part(side*.78,1.39+reach*1.6,-sin(arm)*.76,.49,.16,.56,edge,arm);
   }
   part(0,1.64,0,1.04,1.13,.63,coat);
   part(0,1.24,0,1.1,.18,.68,'#4a3346');part(0,1.25,.36,.24,.19,.05,'#ffbf44');
   part(0,1.72,.325,.13,.73,.04,edge);
   part(0,2.17,0,1.21,.28,.82,'#f28534');
   part(-.38,1.93,-.61,.42,.9,.12,'#db552e',.32+sin(u*5)*.16);
   const nod=action==='look'?.12*sin(u*3):0;
   const head=(a,b,d,...args)=>part(a+nod,b+2.91,d,...args);
   head(0,0,0,1.37,1.26,1.18,skin);
   head(0,.54,-.05,1.53,.44,1.38,hair);head(0,.06,-.54,1.51,.96,.35,hair);
   for(let i=0;i<7;i++){
    const l=[.53,.27,.39,.21,.11,.18,.46][i];
    head((i-3)*.21,.46-l/2,.61,.215,l,.15,i%3?hair:'#39304a');
   }
   for(const side of [-1,1]){
    head(side*.68,.15,0,.17,.72,1.23,hair);
    head(side*.73,-.12,.1,.18,.27,.32,skin);
   }
   paint();
   if(ca>0){
    for(const side of [-1,1]){
     const blink=u%3.1<.13?.035:.18;
     head(side*.3,-.075,.607,.27,blink,.03,'#fff7ee');
     head(side*.265,-.075,.631,.135,blink,.02,'#222036');
     head(side*.3,.095,.62,.3,.055,.04,hair,0,side*.12);
     head(side*.43,-.24,.604,.15,.055,.03,'#d78169');
    }
    head(0,-.35,.612,.19,.045+.075*Math.abs(sin(u*13)),.04,'#733d40');
    paint();
   }
  }
  if(scene.friend&&ca>0)actor(-1.95,-1.4,true);
  actor(0,0,false);
  if(scene.friend&&ca<=0)actor(-1.95,-1.4,true);
  for(let i=0;i<26;i++){
   const r=rand(i+4),a=u*(.6+r)+i*2.4;
   const p=point((1.2+r)*cos(a),((u*(.55+r)+r*6)%5),sin(a)*1.6);
   const size=(action==='spark'?85:27)/distance;
   rect(p[0],p[1],size,size,i%2?'#fff3badd':'#baffffac');
  }
  rect(0,630,w,330,gradient(630,960,'#06113100','#06113173'));
  const words=line.split(/\s+/),weights=words.map(v=>3+v.length+(/[.,!?]$/.test(v)?3:0));
  let remain=Math.min(.999,Math.max(0,(time-.1)/Math.max(.1,duration-.35)))*weights.reduce((a,b)=>a+b,0);
  let i=0;while(i<words.length-1&&remain>=weights[i])remain-=weights[i++];
  const pop=1+.095*Math.max(0,1-remain/weights[i]*4);
  c.translate(270,749);c.scale(pop,pop);c.font='bold 66px Arial, DejaVu Sans, sans-serif';c.textAlign='center';c.lineJoin='round';
  c.strokeStyle='#070813';c.lineWidth=15;c.strokeText(words[i],0,0,474);
  c.fillStyle=(i===words.length-1||i%5===3)?'#ff5547':'#fff';c.fillText(words[i],0,0,474);c.restore();
 };
}
