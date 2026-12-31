// The last picture: the name of the game out of the dark, in the letters of the menu, but filled with lightning. EIDETIC lights up on the announcer's three syllables, RUN comes flying at one and lands on his last word; then lightning dances all over the dark round them, never on them, for as long as one likes: only the start button brings the flash that ends it
import {clamp,sst,mix,rng} from './gl.js';import {CEL} from './celbase.js';
// on the clock of the voice, in seconds: its three syllables, when RUN sets out and when it lands, when he has done, when the lightning is at its wildest, and when one is told what to press. flash: how long after the button it comes; dark: how long after the flash all is over
export const AT={ei:.10,de:.52,tic:.71,go:.60,run:.89,end:2.05,full:5.35,ask:12,flash:.30,dark:1.35};
const PAD=110;
// a word as a picture of distances: how far every point is from the edge of the letters, inside more than nought. g: which letter it belongs to
function word(E,text,size){const gl=E.gl,g=gl.g,cv=document.createElement('canvas'),x=cv.getContext('2d',{willReadFrequently:true}),F=`700 ${size}px "Eidetic Run",serif`;x.font=F;const gap=size*.045,w=[...text].map(c=>x.measureText(c).width),W=Math.ceil(w.reduce((a,b)=>a+b,0)+gap*(text.length-1))+2*PAD,H=Math.ceil(size*.78)+2*PAD;cv.width=W;cv.height=H;x.font=F;x.fillStyle='#fff';x.textBaseline='alphabetic';let at=PAD;const cut=[];[...text].forEach((c,i)=>{x.fillText(c,at,H-PAD);at+=w[i]+gap;cut.push(at-gap/2)});
  const px=x.getImageData(0,0,W,H).data,A=new Float32Array(W*H),INF=1e12,run=inside=>{const f=new Float64Array(W*H);for(let i=0;i<W*H;i++){const a=px[i*4+3]/255,v=inside?a:1-a;f[i]=v>=.999?INF:v<=.001?0:Math.max(0,v-.5)**2}      // the distance to the nearest point that is out (or in), by rows and then by columns
    const n=Math.max(W,H),v=new Int32Array(n),z=new Float64Array(n+1),q=new Float64Array(n),one=(o,s,m)=>{let k=0;v[0]=0;z[0]=-INF;z[1]=INF;for(let i=0;i<m;i++)q[i]=f[o+i*s];for(let i=1;i<m;i++){let t;do{const r=v[k];t=(q[i]-q[r]+i*i-r*r)/(2*i-2*r)}while(t<=z[k]&&--k>-1);k++;v[k]=i;z[k]=t;z[k+1]=INF}k=0;for(let i=0;i<m;i++){while(z[k+1]<i)k++;f[o+i*s]=(i-v[k])**2+q[v[k]]}};for(let i=0;i<W;i++)one(i,W,H);for(let j=0;j<H;j++)one(j*W,1,W);return f};
  const a=run(true),b=run(false),D=new Float32Array(W*H*2);let c=0;for(let j=0;j<H;j++){c=0;for(let i=0;i<W;i++){while(c<cut.length-1&&i>cut[c])c++;const o=(j*W+i);D[o*2]=Math.sqrt(a[o])-Math.sqrt(b[o]);D[o*2+1]=c}}
  const t={t:g.createTexture(),tt:g.TEXTURE_2D,w:W,h:H,size,cut};g.bindTexture(t.tt,t.t);g.pixelStorei(g.UNPACK_ALIGNMENT,4);g.texImage2D(t.tt,0,g.RG16F,W,H,0,g.RG,g.FLOAT,D);for(const[k,v]of[[g.TEXTURE_MIN_FILTER,g.LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(t.tt,k,v);return t}
export async function titleArt(E){if(E.titleA)return;try{await document.fonts.load('700 80px "Eidetic Run"')}catch(e){}const s=E.q.tex<1024?190:300;E.titleA={e:word(E,'EIDETIC',s),r:word(E,'RUN',s)}}
// ---------- all of it but the forks that fly off. everything in points of the screen. we, wr: a word's middle, its size, how bright it burns; q: clock, how wild, flash, the length one may call one
export const NAME={vs:`void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}`,
fs:CEL+`layout(location=0)out vec4 o;uniform sampler2D te,tr;uniform highp sampler2DArray blt;uniform vec4 we,wr,q,lit3;uniform vec4 se,vp;uniform vec2 cuts;   // lit3: how far each syllable is lit, and the thin line round the whole word before it is
vec2 dist(sampler2D s,vec2 sz,vec4 w,vec2 p){vec2 u=(p-w.xy)/w.z/sz+.5,c=clamp(u,.002,.998);vec2 t=texture(s,c).rg;return vec2((t.x-length((u-c)*sz))*w.z,t.y);}
// broken lines instead of soft ones: noise with corners
float jag(vec2 p){vec2 i=floor(p),f=fract(p);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
// lightning as a stuff: threads of it that cross, white in the middle, blue to the sides, and never the same for long
vec3 volt(vec2 p,float t,float sd){float k=floor(t*12.),h=floor(t*5.+sd);vec2 w=vec2(jag(p/38.+h*7.1),jag(p/38.+h*3.3+40.))-.5;w+=.45*(vec2(jag(p/13.+k*5.7),jag(p/13.+k*9.1+20.))-.5);float n=9.;for(int i=0;i<3;i++){float f=float(i);vec2 g=p/(74.-f*17.)+w*(1.1+f*.2)+f*11.3+sd+vec2(k*.013,h*.37);n=min(n,abs(jag(g)-.5)*(1.+f*.5)*(74.-f*17.)/62.);}
 float a=fwidth(n)+.004,fl=.75+.25*h11(k+sd);vec3 c=mix(vec3(.030,.075,.30),vec3(.060,.17,.62),vn(p/52.+t*.7+sd));c=mix(c,vec3(.12,.38,.98),clamp((.115*fl-n)/a+.5,0.,1.));c=mix(c,vec3(.46,.76,1.),clamp((.062*fl-n)/a+.5,0.,1.));return mix(c,vec3(1.),clamp((.026*fl-n)/a+.5,0.,1.));}
// one of George's bolts, laid through the letters
vec3 fork(vec2 p,float sd){float a=h11(sd)*6.283,s=h11(sd+3.);mat2 R=mat2(cos(a),-sin(a),sin(a),cos(a));vec2 u=R*p/(vp.y*(.34+.25*s));u.x/=.578;u+=.5;if(any(lessThan(u,vec2(0)))||any(greaterThan(u,vec2(1))))return vec3(0);return textureLod(blt,vec3(u,floor(h11(sd+7.)*5.)+1.),1.).rgb;}
// stars that flash up and go
float stars(vec2 p,float g,float t,float sd){vec2 i=floor(p/g);float s=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 c=i+vec2(x,y);vec2 h=h22(c+sd);float ph=fract(t*(.55+.8*h.x)+h.y),e=floor(t*(.55+.8*h.x)+h.y);vec2 j=h22(c+sd+e*3.7);vec2 d=abs(p-(c+.15+.7*j)*g);float R=(6.+20.*pow(h11(j.x*91.),2.5))*min(1.,g/58.)*sin(ph*3.1416)*step(.52,j.y);if(R>1.){float k=pow(d.x/R,.42)+pow(d.y/R,.42);s=max(s,clamp((1.-k)*R*.35,0.,1.));}}return s;}
void main(){float U=q.w;vec2 p=vec2(gl_FragCoord.x,vp.y-gl_FragCoord.y)+vp.zw;float t=q.x,wild=q.y,k=floor(t*12.);vec2 E=dist(te,se.xy,we,p),R=dist(tr,se.zw,wr,p);
 float sy=E.y<1.5?lit3.x:E.y<4.5?lit3.y:lit3.z,fe=min(1.,sy),fr=min(1.,wr.w),hot=max(max(0.,sy-1.)*step(-6.,E.x),max(0.,wr.w-1.)*step(-6.,R.x));vec2 lp=p/U;
 vec3 c=vec3(0);float oe=max(lit3.w,fe);
 // the air glows round what burns
 float gx=(p.x-we.x)/(we.z*se.x)+.5,fg=min(1.,mix(mix(lit3.x,lit3.y,smoothstep(-.09,.03,gx-cuts.x)),lit3.z,smoothstep(-.09,.03,gx-cuts.y)));float ge=exp(min(E.x,0.)/(30.*U))*fg,gr=exp(min(R.x,0.)/(30.*U))*fr;c+=vec3(.03,.13,.52)*(ge*(.62+.5*hot)+gr*(.62+.5*hot))*(.85+.15*h11(k));c+=vec3(.008,.03,.13)*(exp(min(E.x,0.)/(150.*U))*fg+exp(min(R.x,0.)/(150.*U))*fr);
 // a word: its dark edge, its rim of light, the lightning in it
 for(int w=0;w<2;w++){float D=(w==0?E.x:R.x),on=w==0?fe:fr,ln=w==0?oe:fr,sc=w==0?1.:wr.z/we.z;if(ln<.01||D<-6.*U*sc)continue;vec2 v=w==0?lp:(p-wr.xy)/(U*sc)+900.;float A=clamp(D+.5,0.,1.),e=D/(U*sc);
  vec3 m=volt(v,t,float(w)*5.);float kf=floor(t*7.+float(w)*.5);for(int i=0;i<5;i++){float f=float(i);vec3 b=fork(p-(w==0?we.xy:wr.xy)-(vec2(h11(kf*3.1+f*7.+float(w)*50.),h11(kf*1.7+f*5.+9.))-.5)*vec2(w==0?.62*vp.x:.26*vp.x,.10*vp.y),kf*.71+f*3.3+float(w)*20.);m=mix(m,vec3(.10,.30,.92),smoothstep(.4,.6,b.b));m=mix(m,vec3(.42,.72,1.),smoothstep(.4,.6,b.g));m=mix(m,vec3(1.),smoothstep(.4,.6,b.r));}
  m+=stars(v,58.,t,float(w)*13.)*vec3(1.);m=mix(m,vec3(.88,.96,1.),clamp(hot,0.,1.)*.92);
  // cut like the letters of the menu: light on the upper left bevel, shade on the lower right
  vec2 gn=vec2(dFdx(D),-dFdy(D));float bv=dot(normalize(gn+1e-5),normalize(vec2(.55,.83)));m*=mix(1.,.62+.55*bv,smoothstep(9.,2.,e)*.8);
  float rim=smoothstep(4.4,2.6,e);vec3 rc=mix(vec3(.55,.82,1.),vec3(1.),smoothstep(-.3,.7,bv));m=mix(m,rc,rim);
  c=mix(c,vec3(.010,.022,.095),clamp(D+4.*U*sc+.5,0.,1.)*on*(1.-A)*.9);vec3 dark=mix(vec3(.02,.05,.17),vec3(.30,.62,1.),rim);c=mix(c,mix(dark,m,on),A*max(on,lit3.w*(.35+.65*rim)*step(.35,h11(k+3.))));}
 // over all of it: stars in the dark as it grows wild, and the flash
 c+=(stars(lp+400.,46.,t*2.1,77.)*.8+stars(lp+90.,104.,t*1.5,31.))*vec3(.62,.84,1.)*wild*.85;
 vec3 F=mix(vec3(.40,.68,1.),vec3(.94,.985,1.),smoothstep(.25,.95,q.z));c=mix(c,F,clamp(q.z*1.35,0.,1.));
 float ft=floor(t*24.);c+=(h21(gl_FragCoord.xy+ft*vec2(17.3,9.1))-.5)*.028*(1.-q.z);o=vec4(max(c,0.),1.);}`};
// a fork that flies off: one of George's bolts, from a to b
export const FORK={vs:`in vec3 aP;out vec2 U;uniform vec4 ab,vp,pc;void main(){vec2 d=ab.zw-ab.xy;float l=length(d);vec2 n=vec2(-d.y,d.x)/l;vec2 p=ab.xy+d*(aP.y*.5+.5)+n*aP.x*.5*l*.578*pc.y-vp.zw;U=vec2(aP.x*.5+.5,1.-(aP.y*.5+.5));gl_Position=vec4(p.x/vp.x*2.-1.,1.-p.y/vp.y*2.,0.,1.);}`,
fs:`in vec2 U;layout(location=0)out vec4 o;uniform highp sampler2DArray blt;uniform vec4 pc;void main(){vec3 m=smoothstep(.36,.64,texture(blt,vec3(U,pc.x)).rgb);if(m.b<.01)discard;vec3 c=mix(mix(vec3(.08,.27,.92),vec3(.40,.70,1.),m.g),vec3(1.),m.r);o=vec4(c,m.b*pc.z);}`};
export class Title{
  constructor(E,S,soft){this.E=E;this.S=S;this.soft=soft;this.t=-.55;this.r=rng(12);this.F=[];this.next=-.4;this.heard=null;this.did={};this.fl=Infinity}
  // the button. before the announcer has done it does nothing
  start(){if(this.t<AT.end+.1||this.fl<Infinity)return false;this.fl=this.t+AT.flash;return true}
  get asks(){return this.t>AT.ask&&this.fl===Infinity}
  get over(){return this.t>=this.fl+AT.dark}
  // the clock is the sound's own, so that the letters keep to the voice whatever the picture does; without sound it runs by itself
  step(dt){const S=this.S,was=this.t;if(S.on&&S.c?.state==='running'){const n=S.c.currentTime;if(this.heard==null)this.heard=n-this.t;let a=n-this.heard;if(Math.abs(a-this.t-dt)>.5){this.heard+=a-this.t-dt;a=this.t+dt}this.t=Math.max(was,a)}else this.t+=dt;const t=this.t,on=(k,at)=>{if(!this.did[k]&&t>=at){this.did[k]=1;return true}return false},r=this.r;
    if(on('voice',-.30)){S.voice?.('eidetic-run',-t);S.duck?.(.42,-t+AT.end+.25)}
    if(on('a',AT.ei)){S.zap?.(.5,.30);this.o?.shake?.(.4,.6,160)}if(on('b',AT.de))S.zap?.(.4,.2);if(on('c',AT.tic))S.zap?.(.4,.2);
    if(on('d',AT.run)){S.thud?.(1);S.after?.('thundercrack',0,.38,1.1);S.zap?.(.7,.5);this.o?.shake?.(1,1,380)}
    if(on('e',this.fl-.04)){S.after?.('thundercrack',0,1.1,1.05);S.after?.('thunder_a',.15,.8,.8);S.zap?.(1,.7);this.o?.shake?.(1,1,600)}
    const w=this.wild,B=this.box;this.F=this.F.filter(f=>t<f.t+f.l);if(t>this.next&&B&&t<this.fl+.1){const many=t<AT.ei?0:t<AT.end?1+(t>AT.run?1:0)+(t>AT.run&&t<AT.run+.2?5:0):2+Math.floor(1+w*4*r());for(let i=0;i<many;i++){const f=this.fly(t,w);if(f)this.F.length<9&&this.F.push(f)}this.next=t+(this.soft?.22:.05)+r()*mix(.20,.06,w);if(t>AT.end&&r()<.65)S.zap?.((.10+.22*w*r())*mix(1,.45,sst(AT.full,AT.full+7,t)),.05+r()*.12,r()*1.6-.8)}
    return t}
  // it rises to its height, and from then on it swells and sinks like weather; the button whips it up once more
  get wild(){const t=this.t,w=clamp(.16*sst(AT.ei,AT.run,t)+.30*sst(AT.run,AT.end,t)+.54*sst(AT.end+.4,AT.full,t),0,1)*(1-.42*sst(AT.full,AT.full+4,t)*(.6+.4*Math.sin(t*.55)));return this.fl<Infinity?mix(w,1,sst(this.fl-AT.flash,this.fl,t)):w}
  // the forks have the dark to themselves: some go round the words like dancers, each on its own way, others cut across the corners or come in from the side. none is let near the letters
  clear(a,b,y){const B=this.box,dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy),nx=-dy/l,ny=dx/l,m=B.h*.045,H=l*.578*y*.46;for(let i=0;i<=10;i++)for(const s of[-1,-.5,0,.5,1]){const u=i/10,x=a[0]+dx*u+nx*H*s,z=a[1]+dy*u+ny*H*s;for(const r of[B.e,B.r,B.p])if(x>r[0]-m&&x<r[2]+m&&z>r[1]-m&&z<r[3]+m)return false}return true}
  fly(t,w){const r=this.r,B=this.box,W=B.w,H=B.h;for(let k=0;k<14;k++){const q=r(),y=(.55+r()*.75);let a,b,big=0,l=.13+r()*.17;
      if(q<.62){const d=Math.floor(r()*3),A=d*2.1+t*(d%2?-1.15:.95)*(1+.25*d)+Math.sin(t*1.7+d*2)*.5,p=[W/2+Math.cos(A)*W*(.40+.05*Math.sin(t*2.3+d)),H/2+Math.sin(A)*H*(.38+.06*Math.cos(t*1.9+d*3))],g=A+(r()<.7?Math.PI/2:0)*(d%2?-1:1)+(r()-.5)*1.5,L=H*(.19+r()*.22+.16*w*r());a=[p[0]-Math.cos(g)*L/2,p[1]-Math.sin(g)*L/2];b=[p[0]+Math.cos(g)*L/2,p[1]+Math.sin(g)*L/2]}
      else if(q<.84){const X=r()<.5,Y=r()<.5,u=.10+r()*.40,v=.16+r()*.45;big=2;l=.12+r()*.15;a=[X?W*u:W*(1-u),Y?-H*.03:H*1.03];b=[X?-W*.02:W*1.02,Y?H*v:H*(1-v)]}
      else{const s=Math.floor(r()*4),u=.05+r()*.9,A=[Math.PI/2,0,-Math.PI/2,Math.PI][s]+(r()-.5)*1.3,L=H*(.26+r()*.36),e=[[W*u,-H*.03],[-W*.02,H*u],[W*u,H*1.03],[W*1.02,H*u]][s];big=1;l=.09+r()*.12;b=e;a=[e[0]+Math.cos(A)*L,e[1]+Math.sin(A)*L]}
      if(this.clear(a,b,y))return{t,l,a,b,y,s:r()*99,big}}return null}
  draw(){const E=this.E,gl=E.gl,g=gl.g,A=E.titleA,t=this.t;E.size(E.cv.clientWidth*(E.dpr||1)||E.cv.width,E.cv.clientHeight*(E.dpr||1)||E.cv.height);const w=E.cv.width,h=E.cv.height;g.bindFramebuffer(g.FRAMEBUFFER,null);g.viewport(0,0,w,h);g.disable(g.DEPTH_TEST);g.disable(g.CULL_FACE);g.disable(g.BLEND);if(!A||!E.seaA){g.clearColor(0,0,0,1);g.clear(g.COLOR_BUFFER_BIT);g.enable(g.DEPTH_TEST);return}
    // where they stand: RUN a line below and to the right
    const te=A.e,tr=A.r,s=Math.min(w*.60/(te.w-2*PAD),h*.27/(te.size*.70)),cw=(te.w-2*PAD)*s,rw=(tr.w-2*PAD)*s,cap=te.size*.70*s,line=cap*1.34,x0=(w-cw-rw*.24)/2,y0=h*.5-(cap+line)/2,ex=x0+cw/2,off=(te.h/2-PAD-te.size*.35)*s,ey=y0+cap/2-off,rx=x0+cw+rw*.24-rw/2,ry=y0+line+cap/2-off,U=h/1080;this.box={w,h,e:[x0,y0,x0+cw,y0+cap],r:[rx-rw/2,y0+line,rx+rw/2,y0+line+cap],p:[w*.5-h*.26,h*.875,w*.5+h*.26,h*.935]};
    const on=(a,d=.09)=>t<a?0:1+1.15*Math.exp(-(t-a)/.13),k=clamp((t-AT.go)/(AT.run-AT.go),0,1),z=t<AT.go?0:k<1?1+9*Math.pow(1-k,1.35):1-.055*Math.sin(Math.min(1,(t-AT.run)/.30)*Math.PI)*Math.exp(-(t-AT.run)*6),m=Math.pow(k,2.2),hit=t>AT.run?Math.exp(-(t-AT.run)/.15):0,wild=this.wild,sh=(hit*15+wild*2.2+(t>AT.ei?Math.exp(-(t-AT.ei)/.10)*6:0))*h/1080,n=Math.floor(t*30),sx=(Math.sin(n*12.9)*43.7%1)*sh,sy=(Math.sin(n*78.2)*51.3%1)*sh;
    // the flash: a flicker beforehand, then all of it; and out of it the dark
    const f0=t-this.fl,flash=f0<-.5?0:f0<0?(this.soft?.5*sst(-.5,0,f0):.16*sst(-.5,0,f0)*(1+Math.sin(t*61))+sst(-.09,0,f0)*.6):f0<.16?1:1-sst(.16,.95,f0),gone=f0>.10,rl=k<=0||t<AT.go?0:k<1?.35+.65*sst(0,.35,k):1+1.3*Math.exp(-(t-AT.run)/.16),end=gone?0:1;
    if(gone){const v=this.soft?Math.min(.7,flash):flash,c=[mix(.40,.94,sst(.25,.95,v))*v,mix(.68,.985,sst(.25,.95,v))*v,v];g.clearColor(...c,1);g.clear(g.COLOR_BUFFER_BIT);g.clearColor(0,0,0,0);g.enable(g.DEPTH_TEST);return}
    const vp=[w,h,sx,sy],zs=s*Math.max(z,.001);gl.use(E.P.name,{te,tr,blt:E.seaA.blt,we:[ex,ey,s*(1+.10*Math.exp(-Math.max(0,t-AT.ei)/.10)*(t>AT.ei?1:0)),1],wr:[mix(w/2,rx,m),mix(h/2,ry,m),zs,rl],se:[te.w,te.h,tr.w,tr.h],vp,cuts:[te.cut[1]/te.w,te.cut[4]/te.w],lit3:[on(AT.ei),on(AT.de),on(AT.tic),t<AT.ei?.55*sst(-.42,-.05,t)*(Math.sin(t*90)>.2?1:.25):.8],q:[t%180+20,wild,this.soft?Math.min(.75,flash):flash,U]});gl.tri();
    g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);gl.use(E.P.fork,{blt:E.seaA.blt,vp});g.bindVertexArray(E.quadV2||(E.quadV2=gl.vao([[E.quadV,[[0,3,g.FLOAT,false,12,0]]]],E.quadI)));for(const f of this.F){const fr=f.big>1?[3,2,1,2][Math.floor(t*16+f.s)%4]:f.big?[2,4,2,2][Math.floor(t*16+f.s)%4]:[4,5,0,4][Math.floor(t*16+f.s)%4];if(f.big&&Math.floor(t*22+f.s)%5===4)continue;gl.set({ab:[...f.a,...f.b],pc:[fr,f.y*(Math.floor(f.s)%2?1:-1),1,0]});g.drawElements(g.TRIANGLES,6,g.UNSIGNED_SHORT,0)}g.disable(g.BLEND);g.enable(g.DEPTH_TEST)}
}
