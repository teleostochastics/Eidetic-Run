// The end of the level. The ship comes in over the rider's head and goes before him, lets down its ramp; he goes down through the torn land, over the broken edge of the road and in, and slides down the hold; and then one sees, from high above, what becomes of the place, and the ship go
import {add,mul,sub,nrm,cross,dot,clamp,mix,sst,damp,rotX,rotY,rotZ,m3,m3v,trs,mmul,dirOf,rng} from './gl.js';
import {Ship,SIZE} from './ship.js';import {RUN,waveNet,blocks} from './deluge.js';import {Title} from './title.js';
const COME=20,REL=96,HIGH=50,FLOOR=-2.66,TALL=16*Math.PI/180;    // not before this second of the song: for the rest it comes as soon as the rider is on the last straight, where the finish used to be; how far before the rider its middle flies, and how high; the hold's floor in the ship's measures; how steeply the road goes up where it breaks off
const keys=(K,t)=>{let i=0;while(i<K.length-2&&t>K[i+1][0])i++;const a=K[Math.max(0,i-1)],b=K[i],c=K[i+1],d=K[Math.min(K.length-1,i+2)],h=c[0]-b[0],f=clamp((t-b[0])/h,0,1),f2=f*f,f3=f2*f;return b.slice(1).map((x,k)=>{const j=k+1,m0=(c[j]-a[j])/(c[0]-a[0])*h,m1=(d[j]-b[j])/(d[0]-b[0])*h;return(2*f3-3*f2+1)*b[j]+(f3-2*f2+f)*m0+(3*f2-2*f3)*c[j]+(f3-f2)*m1})};
// ---------- the film. where it is seen from: along, out, up; every place in it is given so
const EYE=[-430,190,560],A0=8200,END=16.9;      // when it is quite dark, and the name of the game comes (title.js)
// along, how high, when, how far round it everything flies apart
const BOLTS=[[330,214,.75,86],[760,200,1.5,80],[60,216,2.1,84],[520,190,2.75,82],[1150,210,3.3,90],[900,150,3.95,84],[-150,200,3.2,80],[1540,205,4.6,95],[1260,120,5.5,90],[1960,190,6.3,100],[2350,190,7.3,110],[700,90,7.9,70],[2800,190,8.6,120],[1700,110,9.4,90]];
//           time, along, out, up: the way the ship goes
const WAY=[[-1,-250,92,110],[0,-175,94,122],[2,0,98,226],[4,165,118,346],[5.6,300,166,394],[7,412,216,402],[8,470,176,392],[8.9,450,72,376],[9.8,362,-20,354],[10.9,205,-86,340],[12.0,20,2,392],[12.8,-122,86,452],[13.4,-222,140,512],[13.8,-306,176,553],[14.3,-480,150,620],[16,-1300,60,760]],PASS=13.8;
export async function filmArt(E,L){if(E.filmA||!E.kitRaw||!E.wallRaw)return;const gl=E.gl,g=gl.g,mk=(V,st,I,size,sets)=>{const B=blocks(E,V,st,I,size),vb=gl.buf(B.b),ib=gl.buf(B.i,g.ELEMENT_ARRAY_BUFFER);return{v:s=>gl.vao([[vb,[...sets.map(x=>[x[0],x[1],x[2],x[3],B.st,x[4]]),[8,3,g.FLOAT,false,B.st,st]]],[s,[0,1,2,3].map(i=>[4+i,4,g.FLOAT,false,64,i*16,1])]],ib),n:B.n,blocks:B.blocks}};
  const W=E.wallRaw,K=E.kitRaw,wall=mk(W.v,16,new Uint32Array(W.i,0,W.near),[50,44,1e4],[[0,3,g.FLOAT,false,0],[1,4,g.BYTE,true,12]]),rf={};
  for(const n of['rf0_far','rf1_far','rf2_far']){const p=K.list[n],I=new Uint32Array(K.i,p[0]*4,p[1]);let a=1e9,b=0;for(const x of I){if(x<a)a=x;if(x>b)b=x}const J=I.map(x=>x-a);rf[n]=mk(K.v.slice(a*28,(b+1)*28),28,J,[27,24,26],[[0,3,g.FLOAT,false,0],[1,4,g.BYTE,true,12],[2,2,g.FLOAT,false,16],[3,4,g.UNSIGNED_BYTE,true,24]])}
  E.kitRaw=E.wallRaw=null;E.filmA={wall,rf,wave:waveNet(E,E.q.tex<1024?1.5:1)}}
export class Finale{
  // o: what the game does when he is aboard, and when it is over
  constructor(E,R,S,o={}){this.E=E;this.R=R;this.S=S;this.o=o;this.L=E.world.L;this.Z=this.L.coast;this.st='wait';this.t=0;this.r=rng(5);this.ship=new Ship(E);this.ship.ramp=0;this.q=0;this.slab=null;this.ask=0;const w=this.L.storm;this.along=(x,z)=>[w.along(x,z),w.across(x,z)]}
  get on(){return this.st!=='wait'}
  get film(){return this.st==='film'}
  yaw(s){const a=this.Z.place(s,0),b=this.Z.place(s+1,0);return Math.atan2(b[0]-a[0],-(b[1]-a[1]))}
  lie(s,u,y,pitch,roll,yaw=0){const p=this.Z.place(s,u);this.ship.p=[p[0],y,p[1]];this.ship.m=m3(m3(rotY(-(this.yaw(s)+yaw)),rotX(pitch)),rotZ(-roll))}
  // ---------- each step, after the race's own. lt: the song's clock
  step(dt,lt){const R=this.R,m=R.me,S=this.S,ship=this.ship;if(this.st==='film'){this.run(dt);return}
    const[ps,pu]=this.along(m.p[0],m.p[2]);
    if(this.st==='wait'){ship.drive=1;if(m.last==null||R.t-m.last<.25||m.crash>0||lt<COME-1.0)return;this.st='come';this.t=0;this.s=ps-190;this.v=0;this.y0=m.p[1];R.ship=this;R.placed=R.place();S.after?.('storm',.3,.5,.7)}
    this.t+=dt;const T=this.t;S.roar?.(this.st==='skid'?.30:this.st==='fly'?.34:Math.exp(-(((T-1.02)/(T<1.02?.55:.8))**2))+.30*sst(1.4,3,T),mix(1.25,.82,sst(.8,1.5,T))+.2*sst(2,3.5,T));
    if(this.st==='come'||this.st==='lead'){this.y0=damp(this.y0,this.L.last?.road(Math.max(this.s,ps+20))??m.gy,2.4,dt);const rel=keys([[0,-190],[1.0,-6],[1.9,112],[2.7,136],[3.7,112],[5.0,REL],[9e9,REL]].map(x=>x),Math.min(T,5)),dp=this.L.dip?.(Math.max(ps,Math.min(this.s,this.L.last.edge-150)))||0,k_=this.k_=damp(this.k_||0,dp/1.28,3,dt),want=ps+rel[0]*(1-.34*k_),was=this.s;
      if(T<5){const k=sst(3.6,5,T);this.s=mix(want,this.s+this.v*dt+(want-this.s-this.v*dt)*Math.min(1,dt*3),k)}else this.s+=((m.sp||0)*(m.crash>0?0:1)+(want-this.s)*1.6)*dt;this.v=damp(this.v,(this.s-was)/dt,9,dt);
      const h=keys([[0,74],[1.0,33],[1.9,34],[2.9,45],[4.2,HIGH],[6,HIGH]],Math.min(T,6))[0],swing=Math.sin(T*.9)*1.1,ru=this.slab?this.slab.u:this.Z.mid?106:106;this.u=damp(this.u??ru,ru,1.2,dt);const u=this.u+26*(1-sst(0,1.9,T))+swing,acc=(this.v-(this.va??this.v))/dt;this.va=damp(this.va??this.v,this.v,2.2,dt);
      this.lie(this.s,u,this.y0+h+k_*26+Math.sin(T*1.3)*.7,clamp(.20*sst(2.0,3.2,T)*sst(5.4,3.6,T)-.10*sst(1.2,.2,T),-.3,.3)+Math.sin(T*1.1)*.012,-.42*sst(1.7,.4,T)*sst(0,.4,T)+.16*Math.sin(clamp((T-1.4)/1.8,0,1)*Math.PI)+Math.sin(T*.8)*.02);
      ship.tilt=1-.72*sst(2.2,3.4,T);ship.drive=T<2.1?1.25:damp(ship.drive,.42,2.2,dt);ship.fire=mix(1,.75,sst(3,4,T));
      const k=clamp((T-3.7)/1.85,0,1);if(k>0&&!this.op){this.op=1;S.hit?.('drag',.7,.45);S.after?.('stone',1.75,.8,.6)}ship.ramp=k;
      if(T<1.9){m.jolt=Math.max(m.jolt,.55*Math.exp(-(((T-1.05)/.45)**2)));if(T>.75&&!this.ov){this.ov=1;S.after?.('breaker_b',0,.9,.55);S.whoosh?.();this.o.shake?.(.9,.8,700)}}
      // the wash of its engines on the road
      if(T>1&&R.bits.length<300&&this.r()<dt*50){const q=this.Z.place(this.s+12+(this.r()-.5)*30,this.u+(this.r()<.5?-1:1)*(18+this.r()*8)),y=this.E.world.h(q[0],q[1])+.4,a=this.r()*6.28;R.dust([q[0],y,q[1]],[Math.cos(a)*14,1.5,Math.sin(a)*14],1.2+this.r()*1.4,.22,2)}
      if(T>5.0||ps>this.L.last.edge-40)this.st='lead';if(this.st==='lead')this.road(dt,ps,pu);return}
    // aboard, or on the way there
    if(this.st==='fly'){this.f+=dt;const f=this.f,v2=this.v2;this.s+=v2*dt;this.lie(this.s,this.u,this.ys,.02,0);ship.ramp=1;ship.tilt=.3;ship.drive=.5;let P,vy,vh;if(f<this.t1){const k=f/this.t1;P=add(this.p0,mul(sub(this.p1,this.p0),k));vy=Math.sin(TALL)*this.v1;vh=this.v1*Math.cos(TALL)}
      else{const D=this.te-this.t1,k=clamp((f-this.t1)/D,0,1),k2=k*k,k3=k2*k,a=this.p1,b=ship.at([0,FLOOR,8.7]),fw=this.fw,V0=add(mul(fw,this.v1*Math.cos(TALL)),[0,Math.sin(TALL)*this.v1*1.05,0]),V1=add(mul(fw,v2+17),[0,-7.5,0]);const be=add(b,mul(fw,v2*(this.te-f)));P=[0,1,2].map(i=>(2*k3-3*k2+1)*a[i]+(k3-2*k2+k)*V0[i]*D+(3*k2-2*k3)*be[i]+(k3-k2)*V1[i]*D);if(f<this.te-.0001&&this.lp){vy=(P[1]-this.lp[1])/dt;vh=Math.hypot(P[0]-this.lp[0],P[2]-this.lp[2])/dt}else{vy=2;vh=this.v1}}
      this.lp=P;m.p=P;m.vy=vy;m.air=f<this.t1?0:1;m.airT=Math.max(0,f-this.t1);m.gy=P[1]-4;m.sp=vh;m.v=mul(this.fw,vh);m.yaw=damp(m.yaw,this.yw,8,dt);m.pitch=damp(m.pitch,Math.atan2(vy,vh)*(f<this.t1?1:.62)*(1-.8*sst(this.te-.5,this.te,f))-.62*sst(0,.3,f)*sst(1.45,.75,f),f<this.t1?16:7,dt);m.lean=damp(m.lean,0,5,dt);m.st=damp(m.st,0,6,dt);m.thr=1;m.bk=damp(m.bk,f>this.t1?1:.4,4,dt);m.comp=damp(m.comp,f<this.t1?.06:-.05,8,dt);m.rpm=damp(m.rpm,.97,4,dt);R.now+=dt;R.stuff(dt);R.others(dt);
      if(!this.up&&f>=this.t1){this.up=1;S.whoosh?.();this.o.shake?.(.7,.5,260)}
      if(!this.rung&&this.te-f<.22){this.rung=1;S.ending?.(this.te-f)}
      if(f>=this.te){this.st='skid';this.k=0;S.thud?.(1);S.hit?.('fall_a',.8,.8);S.hit?.('drag',1,.8);S.after?.('slide',.02,1,.9);this.o.shake?.(1,1,420);m.jolt=1;m.cv=-3;m.air=0;m.T=null;m.fl=null;R.bits.length=0}return}
    if(this.st==='skid'){this.k+=dt;const k=this.k,D=1.32,z=8.7-2.62*(1-Math.pow(1-clamp(k/D,0,1),1.75)),x=.10*Math.sin(k*4.5);this.s+=this.v2*dt;this.lie(this.s,this.u,this.ys+Math.sin(k*9)*.12*Math.exp(-k*2),.02-.05*Math.exp(-k*3),0);ship.ramp=1-.25*sst(.5,1.3,k);const P=ship.at([x,FLOOR+.02,z]);ship.surge=Math.pow(sst(.02,1.0,k),1.3);m.p=P;m.gy=P[1];m.air=0;m.airT=0;m.vy=0;const rs=14*Math.pow(1-clamp(k/D,0,1),.75);m.sp=rs*2.2;m.v=mul(this.fw,this.v2+rs);m.yaw=this.yw+.62*sst(.05,.85,k)-.10*Math.sin(k*11)*Math.exp(-k*2);m.pitch=damp(m.pitch,-.02,12,dt);m.lean=damp(m.lean,-.34*sst(.05,.5,k),8,dt);m.st=damp(m.st,-.95,7,dt);m.thr=0;m.brk=1;m.bk=damp(m.bk,0,6,dt);m.jolt=Math.max(m.jolt-dt*1.2,.34);m.comp=damp(m.comp,.05,9,dt);m.rpm=damp(m.rpm,.35,3,dt);R.now+=dt;R.stuff(dt);
      if(k>=1.24){this.cut()}return}}
  // down the far side of the ridge, up the last rise, and over the broken edge
  road(dt,ps,pu){const R=this.R,m=R.me,S=this.S,L=this.L.last;if(!this.slab){const p=this.Z.place(L.edge,pu);this.slab={s:L.edge,u:pu,p:[p[0],L.top,p[1]],yaw:this.yaw(L.edge)}}const b=this.slab;b.u=clamp(pu,106-15,106+15);
    // the ground gives way as he comes down: it shakes, and clods fly up
    if(ps>L.from-20&&ps<L.edge){if((this.crk=(this.crk||0)-dt)<0){this.crk=.5+this.r()*.9;const e=this.r();S.after?.(e<.4?'stone':e<.7?'rock':'thunder_b',0,.35+this.r()*.4,.5+this.r()*.3,this.r()*1.4-.7);this.o.shake?.(.35,.3,220);m.jolt=Math.max(m.jolt,.22);if(R.bits.length<480){const q=this.Z.place(ps+45+this.r()*70,pu+(this.r()-.5)*34),y=this.E.world.h(q[0],q[1]);for(let i=0;i<9;i++){R.clod([q[0],y+.3,q[1]],[(this.r()-.5)*9,5+this.r()*9,(this.r()-.5)*9]);if(i<4)R.dust([q[0]+(this.r()-.5)*3,y+.3,q[1]+(this.r()-.5)*3],[(this.r()-.5)*5,2+this.r()*4,(this.r()-.5)*5],.8+this.r(),.32,true)}}}}
    if(ps>=L.edge-1.6&&!(m.crash>0)&&m.p[1]>L.top-12){const p=this.Z.place(Math.min(ps,L.edge+.4),pu);b.p=[p[0],L.top,p[1]];m.p=[p[0],Math.max(m.p[1],L.top),p[1]];this.board(ps)}}
  board(ps){const R=this.R,m=R.me,S=this.S,b=this.slab;this.st='fly';this.f=0;R.held=true;m.crash=0;m.lp=null;m.safe=0;this.fw=dirOf(b.yaw);this.yw=b.yaw;m.yaw+=0;const v=this.v1=Math.max(46,Math.min(92,m.sp||0));this.v2=v*.80;this.ys=this.ship.p[1];this.u=b.u;this.p0=[...m.p];this.p1=add(m.p,mul(this.fw,.6));this.t1=.6/v;
    // he comes down on the beat
    const D=2.3;this.te=Math.max(this.t1+1.9,S.beat?.(this.t1+D)??this.t1+D);
    // where the ship is by then: near enough for him to reach it
    const gap=this.s-SIZE*8-ps,need=gap+this.v2*this.te-v*this.t1;this.v2+=0;m.time=m.last;R.done=true;this.lp=null;S.thud?.(.6);this.o.aboard?.()}
  // ---------- out of his eyes and up into the air
  cut(){const E=this.E,S=this.S,Z=this.Z;S.room?.(24,45);this.st='film';this.c=0;this.R.held=true;this.slab=null;const a=Z.place(A0,0),b=Z.place(A0+1,0);this.o_=a;this.T=nrm([b[0]-a[0],0,b[1]-a[1]]);this.N=[-this.T[2],0,this.T[0]];this.ship.ramp=.8;this.ship.tilt=.25;this.ship.size=SIZE*1.4;this.ship.surge=0;this.seen_=0;if(E.storm)E.storm.film=this;S.hush?.();S.gale?.(true);S.after?.('breaker_a',0,1,.5,.4);S.after?.('breaker_b',1.6,1,.45,.3);S.after?.('storm',0,.8,.6);this.o.film?.()}
  at(a,u,y){return[this.o_[0]+this.T[0]*a+this.N[0]*u,y,this.o_[1]+this.T[2]*a+this.N[2]*u]}
  run(dt){if(this.title){this.title.step(dt);if(this.title.over&&!this.told){this.told=1;this.o.over?.()}return}const was=this.c,c=this.c+=dt,S=this.S,ship=this.ship,on=t=>was<t&&c>=t;
    const p=keys(WAY,c),q=keys(WAY,c+.12),b0=keys(WAY,c-.35),b1=keys(WAY,c+.35),P=this.at(...p),d=sub(this.at(...q),P),h=Math.atan2(d[0],-d[2]),h0=Math.atan2(...(x=>[x[0],-x[2]])(sub(P,this.at(...b0)))),h1=Math.atan2(...(x=>[x[0],-x[2]])(sub(this.at(...b1),P)));let tu=h1-h0;tu=Math.atan2(Math.sin(tu),Math.cos(tu));this.bank=damp(this.bank||0,clamp(tu*1.9,-1.25,1.25),4,dt);
    // it goes round, lifts its nose to the one who looks, and rolls once right over as it passes
    const e=clamp((c-10.55)/1.75,0,1),roll=this.bank*(1-sst(9.9,10.9,c))+2*Math.PI*(e*e*(3-2*e))-.30*sst(11.6,12.5,c)-.55*sst(12.9,PASS,c);ship.p=P;ship.m=m3(m3(rotY(-h),rotX(Math.atan2(d[1],Math.hypot(d[0],d[2]))+.22*sst(10.2,12.4,c))),rotZ(-roll));ship.ramp=.8*sst(1.7,.2,c);ship.tilt=mix(.25,1,sst(.8,2.2,c));ship.drive=.7+.7*sst(1,3,c)+.3*sst(10,11,c);ship.fire=1;
    for(const[a,y,t]of BOLTS){if(on(t)){this.fl=1;this.jo=Math.max(this.jo||0,.8);const g=clamp(900/(900+Math.hypot(a-EYE[0],300)),.3,.8);S.after?.('thundercrack',.02,g*1.2,.85+this.r()*.3,-.3);S.after?.('stone',.12,g,.45+this.r()*.2,-.2);S.after?.('fall_b',.3,g,.5,-.2);this.o.shake?.(.8,.5,240)}}
    if(on(4.1)){S.after?.('breaker_b',0,1.2,.42,-.3);S.after?.('breaker_a',.5,1,.5,0);S.after?.('stone',.4,1,.35,-.3);S.after?.('fall_a',.9,.9,.4,-.3);this.jo=1;this.o.shake?.(1,1,1400)}
    if(on(6.2)){S.after?.('stone',0,.9,.32,-.2);S.after?.('breaker_a',.6,.9,.42,.2)}if(on(9)){S.after?.('breaker_b',0,.8,.5,.3)}
    if(on(PASS-.18)){S.whoosh?.();S.after?.('breaker_b',0,1.1,.7,0);this.jo=1.4;this.o.shake?.(1,1,600)}
    {const l=Math.hypot(...sub(P,this.at(...EYE))),w=((this.ol??l)-l)/Math.max(dt,.001);this.ol=l;S.roar?.(clamp(110/l,.12,1.2),1+clamp(w/700,-.3,.35))}this.fl=(this.fl||0)*Math.exp(-dt/.14);this.jo=damp(this.jo||0,sst(4,5.5,c)*sst(12,8,c)*.35,2.2,dt);if(on(END)){S.roar?.(0);S.gale?.(false);this.title=new Title(this.E,S,this.E.storm?.soft);this.title.o=this.o;this.o.title?.()}}
  // where one looks from. in the ride: the rider's own eyes, but drawn a little towards what is going on
  eye(dt,cam){if(this.film){const c=this.c,E0=[EYE[0]+c*9,EYE[1]-c*1.2,EYE[2]+c*1.6],j=(this.jo||0)*.0032,n=k=>Math.sin(c*k)*Math.sin(c*k*1.71+k),p=this.at(...E0),look=this.at(560+c*6,72-c*2,120),sp=this.ship.p,k=.16*sst(8.4,10.6,c)*sst(13.0,12.2,c);let f=nrm(sub(look,p));f=nrm(add(mul(f,1-k),mul(nrm(sub(sp,p)),k)));f=nrm(add(f,[n(31)*j,n(37)*j,n(29)*j]));const r=.012*Math.sin(c*.5),R=nrm(cross(f,[0,1,0])),U=cross(R,f),u=add(U,mul(R,r));return this.cam_={p,f,u,fov:61,R:nrm(cross(f,u)),U:u,near:1}}
    if(this.st==='fly'||this.st==='skid'){const goal=nrm(sub(this.ship.at([0,FLOOR+.55,4.4]),cam.p)),k=this.st==='skid'?.80-.18*sst(.2,1,this.k):sst(this.t1,this.t1+.6,this.f)*.62;const f=nrm(add(mul(cam.f,1-k),mul(goal,k))),R=nrm(cross(f,cam.u));return{...cam,f,R,U:cross(R,f),fov:this.st==='skid'?mix(cam.fov,80,sst(0,.3,this.k)):cam.fov+6*sst(this.t1,this.te,this.f)}}
    // it is worth looking up at
    if(this.on){const k=(.07+.125*sst(2.6,4.2,this.t))*sst(.9,1.8,this.t);this.lift=damp(this.lift||0,k*(this.R.me.crash>0?0:1),3,dt);const f=nrm(add(cam.f,mul(cam.u,this.lift)));return{...cam,f,R:nrm(cross(f,cam.u)),U:cross(nrm(cross(f,cam.u)),f)}}return cam}
  get side(){return[this.N[0],this.N[2],this.o_[0]*this.N[0]+this.o_[1]*this.N[2]-66,1]}
  // the lights of the hold swell up till they are all one sees; and out of them comes the film
  get wash(){const k=this.st==='skid'?Math.pow(sst(.22,1.16,this.k),1.5):this.film?1-sst(.06,1.0,this.c):0;return[1,.56,.15,k]}
  get inside(){return this.st==='skid'||this.st==='fly'&&this.f>this.te-.12}
  get fade(){return this.film?(this.c<.0?1:Math.min(.9995,sst(14.35,16.7,this.c))):0}
  // ---------- drawn with the solid things
  solid(E,VP,lit,cb,a2c){const g=E.gl.g;if(!this.on)return;this.ship.draw(E,VP,lit,cb);if(this.film)this.scene(E,VP,lit,a2c)}
  late(E,VP,lit){if(this.on)this.ship.late(E,VP,lit)}
  glows(){this.ship.world=this.film?null:this.L.bend;const o=this.on?this.ship.glows():[];
    // as it goes by, its engines burn blue; what they leave behind them in the air, and at the end their light alone
    if(this.film){const c=this.c,k=sst(10.6,12.6,c)*(1-sst(PASS+.5,PASS+1.1,c)),S=this.ship.size,back=[this.ship.m[6],this.ship.m[7],this.ship.m[8]];if(k>0)for(const x of[-6.35,6.35,0])for(let i=0;i<7;i++){const p=add(this.ship.at([x,x?-.5:1.,x?3.2:11]),mul(back,i*S*1.5));o.push([...p,S*(x?2.6:3.4)*(1-i*.09),.04,.24,1.,k*(x?1.15:.8)*Math.exp(-i*.42)])}
      const w=Math.exp(-(((c-PASS-.03)/(c<PASS+.03?.16:.34))**2));if(w>.01&&this.cam_){const q=this.cam_;o.push([...add(q.p,mul(q.f,9)),46,.0,.085,.50,1.05*w],[...add(q.p,add(mul(q.f,9),add(mul(q.R,-7),mul(q.U,-3)))),17,.0,.22,.95,.8*w])}}if(this.st==='skid'){const m=this.R.me,k=this.k;for(let i=0;i<16;i++){const a=this.r(),q=add(m.p,add(mul(this.fw,1.2-a*2.6),add([0,.05+this.r()*.5*(1-a),0],mul([-this.fw[2],0,this.fw[0]],(this.r()-.5)*2.2))));o.push([...q,.05+this.r()*.10,1.,.62,.12,2.2*(1-k/1.6)])}}return o}
  scene(E,VP,lit,a2c){const g=E.gl.g,gl=E.gl,F=E.filmA,W=E.world,c=this.c,D=E.storm,f=Math.min(1,(D?.flash||0)*.8+(this.fl||0)*.7),glow=[.80+.40*f,.84+.40*f,.90+.40*f,f],fo=[this.o_[0],this.o_[1],this.T[0],this.T[2]];if(!F)return;
    const H=new Float32Array(56);BOLTS.forEach((b,i)=>H.set(b,i*4));const u={uVP:VP,...lit,fo,fw:[c,0,0,0],hits:H};
    // the wall, stretch by stretch, and its roofs
    if(!W.filmV){const n=W.roofs.length,B=new Float32Array(n*16);W.roofs.forEach((r,i)=>B.set(r.m,i*16));const rb=gl.buf(B);W.trash.push(rb);E.walls([],null);W.filmV={rb,wall:F.wall.v(W.wallB),rf:Object.fromEntries(Object.entries(F.rf).map(([k,m])=>[k,m.v(rb)]))}}const V=W.filmV,far=E.q.tex<1024?1500:2900;g.disable(g.CULL_FACE);
    const inst=(b,at)=>{g.bindBuffer(g.ARRAY_BUFFER,b);for(let k=0;k<4;k++)g.vertexAttribPointer(4+k,4,g.FLOAT,false,64,at+k*16)},rel=(x,z)=>(x-fo[0])*fo[2]+(z-fo[1])*fo[3];
    gl.use(E.P.wallC,{...u,wf:E.wallG.wf,wr:E.wallG.wr});g.bindVertexArray(V.wall);W.walls.forEach((w,i)=>{const a=rel(w.x,w.z);if(a<-620||a>far)return;inst(W.wallB,i*2*64);g.drawElementsInstanced(g.TRIANGLES,F.wall.n,g.UNSIGNED_INT,0,1);E.st.tri+=F.wall.n/3;E.st.calls++});
    gl.use(E.P.wall,{uVP:VP,...lit,wf:E.wallG.wf,wr:E.wallG.wr});g.bindVertexArray(W.wallV);W.walls.forEach((w,i)=>{const a=rel(w.x,w.z);if(a<=far)return;inst(W.wallB,(i*2+1)*64);g.drawElementsInstanced(g.TRIANGLES,E.wallG.far[1],g.UNSIGNED_INT,E.wallG.far[0]*4,1)});
    const CR=E.kit.layers.indexOf('crag1');gl.use(E.P.archC,{...u,dayL:E.dayL||[1,1,1],tarL:-9,asis:CR<0?[-9,-9,999]:[CR,CR+11,E.kit.layers.indexOf('ruin1')<0?999:E.kit.layers.indexOf('ruin1')],lay:E.lay,alb:E.alb,nrm:E.nrm,win:E.win,look:[1,1,1,1],snow:0});W.roofs.forEach((r,i)=>{const a=rel(r.m[3],r.m[11]);if(a<-620||a>far)return;const m=F.rf[r.n];g.bindVertexArray(V.rf[r.n]);inst(V.rb,i*64);g.drawElementsInstanced(g.TRIANGLES,m.n,g.UNSIGNED_INT,0,1);E.st.tri+=m.n/3;E.st.calls++});
    // the sea: a first wave, and others over it
    if(a2c)g.enable(g.SAMPLE_ALPHA_TO_COVERAGE);gl.use(E.P.tsu,{uVP:VP,...lit,fo,glow});g.bindVertexArray(F.wave.v);for(const[k,late,h]of[[0,0,222],[1,4.6,196],[2,8.4,184]]){if(c<late-1)continue;gl.set({fw:[c,late,h,k]});g.drawElements(g.TRIANGLES,F.wave.n,g.UNSIGNED_INT,0);E.st.tri+=F.wave.n/3;E.st.calls++}
    // what bursts: spray where the wave strikes the wall, stone where the lightning does
    const A=E.seaA;if(A?.blt){g.bindVertexArray(E.quadV2||(E.quadV2=gl.vao([[E.quadV,[[0,3,g.FLOAT,false,12,0]]]],E.quadI)));const L=[],y01=x=>{const s=Math.sin(x*127.1)*43758.5;return s-Math.floor(s)};
      for(let i=0;i<44;i++)for(let k=0;k<2;k++){const a=-420+i*74+y01(i+k*50)*40,t=(RUN.from+RUN.slant*a-14)/RUN.v+.05+(y01(i*3.3+k)-.5)*.3+k*(4.4+y01(i*1.9)*.8),e=c-t,n=Math.floor(e*9);if(e<0||n>=20)continue;L.push([a,k?40:14,k?70:30+y01(i*7.7)*30,(k?190:250)*(.75+y01(i*5.1+k)*.6),(i&1)*20+n,i%3?1:0,3])}
      for(const[i,[a,y,t]]of BOLTS.entries()){const e=c-t;if(e<0||e>2.2)continue;const n=Math.floor(e*10),B=[.06,.15,.21,.32,.42,.55].findIndex(v=>e<v);if(n<20)L.push([a,20,y-46,215+y01(i)*50,(i&1)*20+n,i&1,2],[a+34,4,y-86,150,((i+1)&1)*20+Math.min(19,n+1),1-(i&1),2]);if(B>=0)L.push([a,12,y-14,1150,B,i&1,0])}
      L.sort((p,q)=>q[0]-p[0]);for(const[a,u_,y,h,n,fl,mode]of L){const p=this.at(a,u_,y);gl.use(E.P.zap,{uVP:VP,...lit,art:mode?A.bst:A.blt,glow,at:[...p,h],pc:[n,fl,mode,mode?1:.578]});g.drawElements(g.TRIANGLES,6,g.UNSIGNED_SHORT,0)}}
    if(a2c)g.disable(g.SAMPLE_ALPHA_TO_COVERAGE)}
}
