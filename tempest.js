// The tempest: what happens to a level when its storm breaks. The hour on the clock, the white flashes, the lightning, a sea of moving hills, and the breakers that come down on the road ahead of the rider, always the same way ahead
import {clamp,mix,sst,damp,rgb,add,mul,nrm} from './gl.js';import {LIT} from './shaders.js';
const h1=x=>{const v=Math.sin(x*127.1+3.3)*43758.5453;return v-Math.floor(v)};
// the shore as the graphics card needs it: a place a metres on along the coast from the rider and u metres out from the wall. lnd: the height of the ground, every 8 m along and across; its last row: where the beach begins
const GS=-400,GN=1900,GU=-64,GM=64,COAST=`uniform vec4 cst;uniform vec2 cO,cT;uniform vec4 sg,dry;uniform highp sampler2D lnd;   // cst: s of the frame, radius of the coast, where its curve ends (as s), clock
float midAt(float a){float i=clamp((cst.x+a+400.)/8.,0.,958.9);int k=int(i);return mix(texelFetch(lnd,ivec2(k,64),0).r,texelFetch(lnd,ivec2(k+1,64),0).r,fract(i));}
float gnd(float a,float u){vec2 i=clamp(vec2((cst.x+a+400.)/8.,(u+64.)/8.),vec2(0.),vec2(958.9,62.9));ivec2 k=ivec2(i);vec2 f=fract(i);return mix(mix(texelFetch(lnd,k,0).r,texelFetch(lnd,k+ivec2(1,0),0).r,f.x),mix(texelFetch(lnd,k+ivec2(0,1),0).r,texelFetch(lnd,k+ivec2(1,1),0).r,f.x),f.y);}
float brim(float a,float m){float q=a*sg.z;return clamp(dry.z*smoothstep(dry.x,dry.y,cst.x+a)+sg.x+(q>0.?mix(110.,sg.y,smoothstep(120.,238.,q)):mix(110.,120.,smoothstep(0.,160.,-q)))+3.*sin(cst.w*1.9+a*.05)+2.*sin(cst.w*3.1-a*.13),7.,m);}   // where the flood ends, towards the wall
float level(float g){return min(g,7.4);}   // it lies level: what stands higher than this is under it, and not drawn (drowned, in shaders.js)
vec2 coast(float a,float u){float S=cst.x,e=cst.z,b0=min(S,e),b1=min(S+a,e),x=(b1-b0)/cst.y,r=max(S+a-e,0.)-max(S-e,0.);float x2=x*x,sn=x*(1.-x2/6.*(1.-x2/20.)),cm=x2/2.*(1.-x2/12.),cs=1.-cm;vec2 N=vec2(-cT.y,cT.x);return cO+cT*(cst.y*sn+cs*r-sn*u)+N*(cst.y*cm+sn*r+cs*u);}
`;
// ---------- the sea is drawn beforehand (bake/celsea.py): rounds of flat pictures in four blues. here they are only cut out, lit and set in place
export const INKS=`uniform highp sampler2DArray art;uniform vec4 glow;
float cut(float v){return clamp((v-.5)/max(fwidth(v),.012)+.5,0.,1.);}
// r light foam, g its shade, b dark folds: four colours and nothing between them
vec3 inks(vec4 m){vec3 c=mix(vec3(.043,.235,.545),vec3(.010,.040,.205),cut(m.b));c=mix(c,mix(vec3(.335,.560,.855),vec3(.205,.350,.675),cut(m.g)),cut(m.r));return unfilm(pow(c,vec3(2.2)))*glow.rgb;}
`;
// the skin of the water: over the land as far as the storm drives it, which is always to where the rider looks, and out to the end of sight. aP.z>0: rows that lie on the land. sg: the rider's u, how far beyond him the flood comes in before him, which way he looks along the coast
export const SKIN={vs:COAST+`in vec3 aP;out vec3 P;out vec2 G;out float E;uniform mat4 uVP;void main(){float a=aP.x,m=midAt(a)+27.,e=brim(a,m);float u=aP.z>0.?mix(e,m,aP.y*aP.y*.7+aP.y*.3):m+aP.y;vec2 g=coast(a,u);float gy=min(gnd(a,u),9.);P=vec3(g.x,aP.z>0.?max(.10,mix(gy,level(gy),smoothstep(4.,46.,u-e))+.42*smoothstep(-1.,5.,u-e)-(aP.y<.0001?4.:0.)):.10,g.y);G=vec2(cst.x+a,u-m);E=u-e;gl_Position=uVP*vec4(P,1.);}`,
fs:LIT+INKS+`in vec3 P;in vec2 G;in float E;layout(location=0)out vec4 o;void main(){float d=distance(P,cam.xyz);float f=mod(floor(time*9.),16.);vec2 u=vec2((G.y+time*9.)/62.,G.x/62.);vec4 m=texture(art,vec3(u,f));float t=vn(vec2(G.x*.16,time*.7))*9.+vn(vec2(G.x*.7,time*1.3))*3.;m.r=max(m.r,smoothstep(8.+t,7.+t,E));vec3 c=mix(inks(m),unfilm(pow(vec3(.050,.215,.500),vec3(2.2)))*glow.rgb,smoothstep(300.,1100.,d));o=vec4(air(c,P),d);}`};
// flats: pictures stood up on the ground, across the way the rider looks. i0: foot (x,z) and the way to the right of it, a metre long; i1: from where to where along it, height, picture; i2: u of the foot, its change a metre along, offset sideways, light; i3: the same for s (from the frame's), how much of it is there, how far it is sunk. kind 0 swells, 1 breakers
export const FLAT={vs:COAST+`in vec3 aP;in vec4 i0,i1,i2,i3;out vec3 P;out vec3 T;out float B;flat out float Pc,Fd;uniform mat4 uVP;uniform float kind;
void main(){float x=mix(i1.x,i1.y,aP.x),u=i2.x+i2.y*x,a=i3.x+i3.y*x,h,gr;Pc=i1.w;B=i2.w;Fd=i3.z;float w=u-midAt(a);
 if(kind>.5){gr=mix(max(level(gnd(a,u))-.5,-.7),-.7,smoothstep(30.,60.,w));h=i1.z*mix(-.03,1.17,aP.y)+i3.w;T=vec3(i2.z>.5?1.-aP.x:aP.x,1.-aP.y,1.);}
 else{float k=smoothstep(30.,175.,w);gr=-.7;h=i1.z*(1.2*aP.y-.06-(1.-k)*1.02);T=vec3((x+i2.z)/256.,1.-aP.y,k);}
 vec2 q=i0.xy+i0.zw*x;P=vec3(q.x,gr+h,q.y);gl_Position=uVP*vec4(P,1.);}`,
fs:LIT+INKS+`in vec3 P,T;in float B;flat in float Pc,Fd;layout(location=0)out vec4 o;uniform float kind;void main(){float d=distance(P,cam.xyz);vec4 m=texture(art,vec3(T.xy,Pc));float a=cut(m.a);if(a<=.02||kind<.5&&T.z<.02)discard;if(Fd<.99&&Fd<h21(floor(gl_FragCoord.xy/2.)))discard;vec3 c=inks(m)*B;c=air(c,P);o=vec4(c,d);
#ifdef A2C
 o.a=clamp(a,0.,1.);
#else
 if(a<.5)discard;
#endif
}`};
// lightning that comes down beside the way, and the ground it throws up (bake/celbolt.py). a picture stood up where it strikes, turned to the rider. at: its foot and its height; pc: which picture, turned over or not, bolt or burst, how wide for its height
export const ZAP={vs:`in vec3 aP;out vec3 P;out vec2 U;uniform mat4 uVP;uniform vec4 at,pc;void main(){vec2 d=normalize(cam.xz-at.xz),r=vec2(d.y,-d.x);U=vec2(pc.y>.5?.5-aP.x*.5:.5+aP.x*.5,.5-aP.y*.5);P=at.xyz+vec3(r.x,0.,r.y)*aP.x*.5*at.w*pc.w+vec3(0.,(aP.y*.5+.5)*at.w,0.);if(pc.z>.5)P.y-=at.w*.066;P.xz+=d*(pc.z>.5?1.5:0.);gl_Position=uVP*vec4(P,1.);}`,
fs:LIT+INKS+`in vec3 P;in vec2 U;layout(location=0)out vec4 o;uniform vec4 pc;void main(){float d=distance(P,cam.xyz);vec4 m=texture(art,vec3(U,pc.x));float a;vec3 c;
 if(pc.z<.5){a=cut(m.b);if(a<=.02)discard;c=mix(vec3(.100,.300,.860),vec3(.360,.640,1.),cut(m.g));c=mix(c,vec3(1.),cut(m.r));c=unfilm(pow(c,vec3(2.2)))*mix(1.05,1.7,cut(m.r));}
 else{a=cut(m.a);if(a<=.02)discard;float t=m.r;vec4 k=vec4(t-.15,t-.375,t-.625,t-.86);k=clamp(k/max(fwidth(t),.02)+.5,0.,1.);
  vec3 s=mix(mix(mix(vec3(.110,.100,.170),vec3(.250,.235,.320),k.x),vec3(.420,.405,.490),k.y),vec3(.700,.690,.760),k.z);
  vec3 e=mix(mix(mix(vec3(.070,.060,.100),vec3(.240,.165,.145),k.x),vec3(.430,.315,.225),k.y),vec3(.660,.530,.370),k.z);
  vec3 g=mix(mix(mix(vec3(.070,.060,.100),vec3(.140,.270,.130),k.x),vec3(.270,.430,.170),k.y),vec3(.460,.620,.240),k.z);
  if(pc.z>2.5){s=mix(mix(mix(vec3(.42,.58,.92),vec3(.56,.74,.99),k.x),vec3(.86,.94,1.),k.y),vec3(1.),k.z);e=mix(mix(mix(vec3(.060,.105,.300),vec3(.105,.235,.585),k.x),vec3(.250,.440,.860),k.y),vec3(.80,.91,1.),k.z);g=e;}
  else if(pc.z>1.5){s=mix(mix(mix(vec3(.180,.170,.240),vec3(.360,.350,.430),k.x),vec3(.560,.550,.620),k.y),vec3(.820,.815,.860),k.z);e=mix(mix(mix(vec3(.110,.105,.160),vec3(.420,.420,.490),k.x),vec3(.700,.700,.730),k.y),vec3(.940,.935,.920),k.z);g=e;}
  // fire: neither earth nor smoke, and lit by nothing but itself
  vec3 y=mix(mix(mix(vec3(1.,.60,.02),vec3(1.,.77,.03),k.x),vec3(1.,.92,.12),k.y),vec3(1.,.98,.52),k.z);float fi=cut(m.b)*(1.-cut(m.g));if(pc.z>2.5){y=mix(vec3(.56,.74,.99),vec3(1.),k.y)*.9;}
  c=mix(s,mix(e,g,cut(m.b)),cut(m.g));c=mix(unfilm(pow(c,vec3(2.2)))*glow.rgb,unfilm(pow(y,vec3(2.2)))*(1.25+.55*k.z),fi);c=mix(c,vec3(2.4,2.5,2.7),k.w);c=air(c,P);}
 o=vec4(c,d);
#ifdef A2C
 o.a=clamp(a,0.,1.);
#else
 if(a<.5)discard;
#endif
}`};
// the pictures, unpacked once onto the card
export async function seaArt(E){if(E.seaA)return;const gl=E.gl,g=gl.g,half=E.q.tex<1024?.5:1,ST=E.st;const set=async(names,w,h,per,rep)=>{const W=w*half,H=h*half,n=names.length*per,t={t:g.createTexture(),tt:g.TEXTURE_2D_ARRAY};g.bindTexture(t.tt,t.t);g.texStorage3D(t.tt,Math.floor(Math.log2(Math.max(W,H)))+1,g.RGBA4,W,H,n);for(const[k,v]of[[g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR],[g.TEXTURE_MAG_FILTER,g.LINEAR],[g.TEXTURE_WRAP_S,rep?g.REPEAT:g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,rep>1?g.REPEAT:g.CLAMP_TO_EDGE]])g.texParameteri(t.tt,k,v);if(gl.an)g.texParameterf(t.tt,gl.an.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(4,gl.anMax));
    await Promise.all(names.map(async(nm,q)=>{const b=await E.pic(`sea/${nm}.webp`,half<1?{resizeWidth:W,resizeHeight:H*per,resizeQuality:'high'}:{});for(let i=0;i<per;i++){const c=await createImageBitmap(b,0,i*H,W,H,{colorSpaceConversion:'none',premultiplyAlpha:'none'});g.bindTexture(t.tt,t.t);g.pixelStorei(g.UNPACK_ALIGNMENT,1);g.texSubImage3D(t.tt,0,0,0,q*per+i,W,H,1,g.RGBA,g.UNSIGNED_BYTE,c);c.close?.()}b.close?.()}));g.bindTexture(t.tt,t.t);g.generateMipmap(t.tt);return t};
  const six=n=>[0,1,2,3,4,5].map(i=>n+i),[brk,b1,b2,b3,swl,skn]=await Promise.all([set(six('a').concat(six('b')),896,416,8,0),set(six('q'),896,416,8,0),set(six('h'),896,416,8,0),set(six('f'),896,416,8,0),set(['swell0','swell1','swell2'],1024,320,8,1),set(['skin0','skin1'],512,512,8,2)]),[blt,bst]=await Promise.all([set(['bolt'],592,1024,6,0),set(['burst0','burst1'],640,640,20,0)]);E.seaA={brk:[brk,b1,b2,b3],swl,skn,blt,bst}}
const T_=4.2,FR=48,HIT=.60;   // seconds from one breaker to the same one again; pictures in a round; when in the round it strikes the road
// where they stand before the rider: metres ahead, height, share of the round they are ahead by, which drawing. the first two come down a hundred and thirty metres off, by turns
const NEAR=260,SET=[[260,115,.0,0],[260,119,.5,1],[345,115,.31,1],[345,118,.81,0],[460,120,.13,0],[460,118,.63,1],[610,122,.42,1],[610,122,.92,0],[820,128,.22,0],[820,125,.72,1],[1110,132,.55,0],[1110,132,.05,1],[-300,112,.4,1]];
// the same for the other three rounds of pictures, a third, two thirds and all the way round from the coast to the sea: metres ahead, how far to the side (in heights), height, share of the round, whether the picture is turned over (only what one sees full in the face can be)
const FAN=[[260,-.12,115,0,0],[267,.62,119,.5,1],[272,-1.05,112,.26,0],[335,1.35,118,.31,1],[340,-1.35,118,.80,0],[346,.1,122,.62,0],[450,.75,120,.13,1],[460,-.85,120,.66,0],[466,2.3,118,.40,0],[472,-2.4,118,.92,1],[610,0,125,.25,0],[620,1.7,122,.75,1],[625,-1.75,122,.50,0],[840,.9,130,.05,1],[850,-1.0,130,.58,0],[865,2.9,128,.33,0],[870,-3,128,.85,1]];
// how far round each set stands (degrees), the left and right edge of its pictures, and where in them the water strikes
const TURN=[[0,-1,1.6,-.43],[30,-.98,1.62,-.38],[60,-1.12,1.48,-.22],[90,-1.3,1.3,0]];
const NF=128,ON=48;   // places for flats: the first for swells, the others for breakers
export class Storm{
  constructor(E,S,L,o={}){this.E=E;this.S=S;this.L=L;this.at=L.storm.at;this.soft=!!o.soft;this.k=0;this.flash=0;this.white=0;this.t=0;this.st=[];this.next=0;this.bolts=new Float32Array(16);this.set=0;this.sg=1;this.old=null;this.fd=1;this.was=FAN.map(()=>0);this.make();E.storm=this;this.off()}
  // ---------- what the card needs, once
  make(){const E=this.E;if(E.tp)return;const gl=E.gl,g=gl.g,A=[],U=[];{const h=[0];let a=0;while(a<3100){a+=a<320?6:Math.min(110,6+(a-320)*.055);h.push(a)}for(let i=h.length-1;i>0;i--)A.push([-h[i],1]);for(const x of h)A.push([x,1])}for(let i=0;i<22;i++)U.push([i/21,1]);const LR=U.length;let u=0;while(u<2600){U.push([u,0]);const q=u<260?5:Math.min(120,5+(u-260)*.075);U[U.length-1][1]=q;u+=q}const V=new Float32Array(A.length*U.length*3),I=[];A.forEach((x,i)=>U.forEach((y,j)=>V.set([x[0],y[0],j<LR?1:0],(i*U.length+j)*3)));for(let i=0;i<A.length-1;i++)for(let j=0;j<U.length-1;j++){if(j===LR-1)continue;const p=i*U.length+j,q=p+U.length;I.push(p,q,p+1,p+1,q,q+1)}
    const grid=(V,I,inst)=>{const vb=gl.buf(V),ib=gl.buf(new Uint32Array(I),g.ELEMENT_ARRAY_BUFFER),s=[[vb,[[0,3,g.FLOAT,false,12,0]]]];if(inst)s.push([inst,[[4,4,g.FLOAT,false,32,0,1],[5,4,g.FLOAT,false,32,16,1]]]);return{v:gl.vao(s,ib),n:I.length}};
    // a flat is a strip of a few pieces, so that it can follow the ground
    const Q=25,B=new Float32Array(Q*6),J=[];for(let i=0;i<Q;i++){B.set([i/(Q-1),0,0,i/(Q-1),1,0],i*6);if(i<Q-1){const p=i*2;J.push(p,p+2,p+1,p+1,p+2,p+3)}}const F=new Float32Array(NF*16),b=gl.buf(F,g.ARRAY_BUFFER,g.DYNAMIC_DRAW),vb=gl.buf(B),ib=gl.buf(new Uint32Array(J),g.ELEMENT_ARRAY_BUFFER),v=gl.vao([[vb,[[0,3,g.FLOAT,false,12,0]]],[b,[[4,4,g.FLOAT,false,64,0,1],[5,4,g.FLOAT,false,64,16,1],[6,4,g.FLOAT,false,64,32,1],[7,4,g.FLOAT,false,64,48,1]]]],ib);
    E.tp={sea:grid(V,I),flat:{v,n:J.length},F,b}}
  off(){this.k=0;this.film=null;this.zaps=[];this.zn=undefined;this.zf=null;this.flash=0;this.E.L=this.L;this.E.dayL=null}
  // the level's own look, gone dark
  dark(){const L=this.L,k=L.look;this.look={...k,haze:{...k.haze,d:.00055,sky:.55,max:.94},ground:{...k.ground},sea:{...k.sea,deep:[.008,.020,.028],shal:[.030,.095,.095],foamK:1,chop:2.4,shine:.8},film:{...k.film,bloom:.12,th:1.3,sat:.92,vig:.34,grain:.07},clouds:[0,620,.5,.1],wet:.85,wind:3.2,beam:5.2,skyBrush:.30,brush:k.brush};this.sun={az:60,el:30,c:[.55,.68,1],k:.3};this.E.L={...L,look:this.look,sun:this.sun}}
  // ---------- lightning. each stroke has its place, its age and its shape
  strike(t,big){const r=Math.random,ahead=r()<.62;this.st.push({t,az:ahead?-.12+r()*1.15:.6+r()*2.2,seed:r()*90,p:big||(.55+r()*.55),f:[0,.075+r()*.05,.17+r()*.09],d:.10+r()*.09});if(this.st.length>4)this.st.shift();if(!big){const v=.25+r()*.65;this.S.after?.(['thunder_a','thunder_b','thunder_c'][Math.floor(r()*3)],v>.7?.12+r()*.2:.3+r()*1.1,v*.8,.86+r()*.25,r()*1.4-.4)}}
  // t: seconds on the level's clock
  update(t,dt,R,cam){const S=this.S,at=this.at,u=t-at;this.t=t;this.white=0;
    // the crack is laid down on the sound clock itself, a moment beforehand, so that it falls on the very instant
    if(u>-.12&&u<1&&!this.cracked){this.cracked=true;S.after?.('thundercrack',Math.max(0,-u),1.25,1,0)}
    if(u<-.2)this.cracked=false;
    // four white flashes, and the last one, under which the day is taken away
    const G=[0,.21,.42,.63,.90];if(u>=0&&u<3){if(this.soft)this.white=u<.9?.55*sst(0,.9,u):.55*Math.exp(-(u-.9)/.6);else for(const q of G){const a=u-q;if(a>=0)this.white=Math.max(this.white,q===.9?(a<.14?1:Math.exp(-(a-.14)/.34)):Math.exp(-((a/.085)**2)))}}
    if(u>=.95&&!this.k){this.k=1;this.dark();this.next=t+.5;this.t0=t;if(!this.soft)this.strike(t,1.1);S.gale?.(true)}
    if(u<0&&this.k){this.off();S.gale?.(false)}
    if(!this.k)return;const q=this.soft?.42:1;
    if(t>=this.next){this.strike(t);if(Math.random()<.28)this.strike(t+.04);this.next=t+.32+Math.random()*.85}
    let f=0,best=null,bv=0;for(let i=0;i<4;i++){const s=this.st[i];let v=0;if(s){const a=t-s.t;for(let j=0;j<3;j++){const b=a-s.f[j];if(b>=0&&(!this.soft||!j))v=Math.max(v,[1,.72,.5][j]*Math.exp(-b/(this.soft?.35:s.d)))}v*=s.p;if(v>bv){bv=v;best=s}f+=v}this.bolts.set(s?[s.az,s.seed,v*(t-s.t<.42?1:0),.9]:[0,0,0,0],i*4)}
    // sheets of it inside the clouds never quite stop
    const sheet=.10+.13*(.5+.5*Math.sin(t*2.3+Math.sin(t*5.1)*1.4))*(.5+.5*Math.sin(t*.83));if(this.zf){const a=t-this.zf.t;if(a>=0&&a<.7){f+=this.zf.p*Math.exp(-a/.16)/q}}this.flash=f=Math.min(1.5,f*q+sheet*q);const L=this.look,s=this.sun;if(best){s.az=best.az*180/Math.PI;s.el=24}
    const c=(d,l,a)=>[0,1,2].map(i=>d[i]+l[i]*a);s.k=1;s.c=c([.10,.14,.20],[1.15,1.32,1.62],f);L.top=[c([.115,.155,.235],[.30,.37,.52],f),1];L.low=[c([.050,.066,.092],[.12,.15,.20],f),1];L.haze.near=c([.026,.037,.052],[.085,.108,.155],f);L.haze.far=c([.030,.042,.060],[.11,.138,.195],f);L.puff=[c([.150,.185,.300],[.33,.37,.50],Math.min(1,f)),c([.040,.054,.110],[.09,.115,.23],Math.min(1,f))];L.glow=['#000',0,8];L.fall={x:.42,z:.16,v:27,len:.75,n:1,c:c([.10,.13,.17],[.22,.25,.31],f)};L.skyHot=0;
    // the film has a sea of its own
    if(this.film){this.O=null;this.zaps=[];L.haze.d=.00010;L.fall.n=.6;this.flash=f=Math.max(f,.62);L.top=[c([.30,.36,.50],[.30,.37,.52],f),1];L.low=[c([.16,.19,.26],[.12,.15,.20],f),1];s.c=c([.95,1.05,1.30],[.8,.9,1.1],f);s.az=74;s.el=34;L.haze.near=c([.045,.055,.085],[.05,.06,.09],f);L.haze.far=c([.075,.085,.135],[.05,.06,.09],f);return}
    this.waves(t,dt,R,cam);this.hurl(t,R)}
  // ---------- lightning beside the way: now on the one side, now on the other, well ahead and never on the road, and only where the rider can see it
  hurl(t,R){const m=R.me,cam={p:[m.p[0],m.p[1]+1.5,m.p[2]],f:[Math.sin(m.yaw),0,-Math.cos(m.yaw)]},T=R.T,W=this.E.world;this.zaps=(this.zaps||[]).filter(z=>t>=z.t&&t-z.t<1.75);if(t<(this.zn??(this.t0+1.1))||m.lp||R.done)return;const sp=Math.max(30,m.sp||0),r=Math.random,sd=this.zs=-(this.zs||1),e=cam.p;
    for(let k=0;k<26;k++){const side=k<18?sd:-sd,s=m.s+clamp(sp*(1.05+r()*.8),75,205);if(s>T.n-8)break;const w=T.val(T.W,s),p=T.pos(s,side*(w+5+r()*22)),y=W.h(p[0],p[2]);if(y<(W.water??-1e9)+.8)continue;const q=T.near(p[0],p[2],null,90);if(q&&Math.abs(q.d)<T.val(T.W,q.s)+4)continue;
      const Z=this.L.storm,u=Z.across(p[0],p[2]);if(u<12)continue;
      // where he looks, it has to stand a little to the side of the middle, and not out of the picture; and no hill may hide its foot
      const dx=p[0]-e[0],dz=p[2]-e[2],l=Math.hypot(dx,dz),a=Math.atan2(dx,-dz)-Math.atan2(cam.f[0],-cam.f[2]),an=Math.abs(Math.atan2(Math.sin(a),Math.cos(a)));if(l<60||an<.075||an>.50)continue;let hid=false;for(let i=1;i<12&&!hid;i++){const f=i/12;hid=W.h(e[0]+dx*f,e[2]+dz*f)>mix(e[1],y+3.5,f)}if(hid)continue;
      this.zaps.push({t,x:p[0],y:y-.2,z:p[2],v:Math.floor(r()*3),b:Math.floor(r()*2),f:r()<.5?1:0,g:r()<.5?1:0,h:34+r()*16});const n=clamp(1-l/330,.25,.8),pan=clamp(Math.sin(a)*2.2,-.8,.8),S=this.S;S.after?.('thundercrack',l/900,n*.95,.92+r()*.3,pan);S.after?.('breaker_b',l/900+.05,n*.55,1.25+r()*.2,pan);S.after?.('stone',l/900+.42,n*.6,.75+r()*.3,pan);S.after?.('dig',l/900+.62,n*.6,.7+r()*.2,pan);
      m.jolt=Math.max(m.jolt,.25+n*.45);this.hit=1;this.zf={t,p:this.soft?.25:.75};this.zn=t+1.25+r()*1.35;return}
    this.zn=t+.12}
  // the ground, as the water needs to know it: once for every world
  chart(){const E=this.E,W=E.world;if(W.chart)return W.chart;const g=E.gl.g,Z=this.L.storm,D=new Float32Array(GN*(GM+1));for(let i=0;i<GN;i++){const s=GS+i*8;for(let j=0;j<GM;j++){const p=Z.place(s,GU+j*8);D[j*GN+i]=W.h(p[0],p[1])}D[GM*GN+i]=Z.mid(s)}
    const t={t:g.createTexture(),tt:g.TEXTURE_2D};g.bindTexture(t.tt,t.t);g.pixelStorei(g.UNPACK_ALIGNMENT,4);g.texImage2D(t.tt,0,g.R32F,GN,GM+1,0,g.RED,g.FLOAT,D);for(const[k,v]of[[g.TEXTURE_MIN_FILTER,g.NEAREST],[g.TEXTURE_MAG_FILTER,g.NEAREST],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(t.tt,k,v);W.trash.push(t);return W.chart=t}
  // ---------- where every picture stands at this moment
  waves(t,dt,R,cam){const m=R.me,S=this.S,F=this.E.tp.F,Z=this.L.storm,s0=Z.along(m.p[0],m.p[2]),u0=Z.across(m.p[0],m.p[2]),mid=Z.mid(s0);this.S0=s0;const grow=sst(0,.8,t-this.t0+.35);
    const o=this.O=Z.place(s0,0),b=Z.place(s0+1,0),l=Math.hypot(b[0]-o[0],b[1]-o[1]),A=this.T=[(b[0]-o[0])/l,(b[1]-o[1])/l],N=[-A[1],A[0]];
    // which way he looks: along the coast (one way or the other), out to sea, or between the two. the set changes a little after the half way, so that it does not flicker to and fro
    const f=[Math.sin(m.yaw),-Math.cos(m.yaw)],fa=f[0]*A[0]+f[1]*A[1],fu=f[0]*N[0]+f[1]*N[1],psi=Math.atan2(fu,Math.abs(fa))*180/Math.PI;let sg=Math.abs(fa)>.12?Math.sign(fa):this.sg,k=this.set;while(k<3&&psi>k*30+19)k++;while(k>0&&psi<k*30-19)k--;
    if(!this.seen){this.seen=1;this.set=k;this.sg=sg;this.uR=u0;this.lo=-30}else if(k!==this.set||sg!==this.sg&&k<3){if(this.fd>=1){this.old=[this.set,this.sg];this.set=k;this.sg=sg;this.fd=0}}else this.sg=sg;
    this.fd=Math.min(1,this.fd+dt/.34);if(this.fd>=1)this.old=null;this.uR=Math.abs(this.uR-u0)>40?u0:damp(this.uR,u0,14,dt);this.lo=damp(this.lo,clamp(NEAR*fu,-6,NEAR*1.1)-30,5,dt);this.sm=damp(this.sm??sg,sg,6,dt);
    const L1=[],L2=[],uR=Math.min(this.uR,mid+20),fr=Math.floor(t*10);
    // a flat: its foot a metres along the coast and u out from the wall, r its way to the right (along, out)
    const Dy=this.L.storm.dry,at=(a,u,r,x0,x1,h,pic,off,li,fd,sink)=>{if(Dy&&off<2)u+=Dy[3]*sst(Dy[0],Dy[1],s0+a);const p=Z.place(s0+a,u),q=Z.place(s0+a+r[0]*50,u+r[1]*50);return[p[0],p[1],(q[0]-p[0])/50,(q[1]-p[1])/50,x0,x1,h,pic,u,r[1],off,li,a,r[0],fd,sink]};
    const lay=([k,sg],fd)=>{const[deg,X0,X1,hx]=TURN[k],c=Math.cos(deg*Math.PI/180),n=Math.sin(deg*Math.PI/180),d=[sg*c,n],r=[-sg*n,c],w0=s0*d[0]+u0*d[1],l0=s0*r[0]+u0*r[1];
      // the swells stay where they are and are ridden past: close together near by, wider apart far off. looked at along the coast they begin at the beach; looked at from the land they lie one behind the other
      for(let q=Math.floor((w0-130)/60);;q++){const z=q*60+30,a=z-w0;if(a>2700)break;if(a>420&&q%2)continue;if(a>1000&&q%4)continue;const v=h1(q*7.13+k*3.1),far=clamp(a/900,0,1),wd=mix(620,2400,far),A0=a*d[0],U0=uR+a*d[1],from=k?-wd:mid+38-U0;
        if(k===3&&U0<Z.mid(s0)+36)continue;L1.push([a,at(A0,U0,r,from,k?wd:from+wd,(52+v*22)*grow*(k?.86:1),(fr+Math.floor(v*24))%24,l0+h1(q*3.7+k)*256+t*(9+v*7),.90+.18*h1(q*1.9),fd,0)])}
      const go=(w,side,H,ph,pic,flip,li,i,back)=>{const x=side-hx,a=w*d[0]+r[0]*x*H*(k?1:0),u=k?uR+w*d[1]+r[1]*x*H:uR-hx*H;L2.push([Math.hypot(w,side*H*.6),at(a+back*d[0],u+back*d[1],r,X0*H,X1*H,H,pic,flip,li,fd,-H*.20*sst(.90,1,ph))])},T0=(t-this.t0)/T_+.20;
      if(!k)SET.forEach((w,i)=>{const ph=(T0+w[2])%1,H=w[1]*grow,back=(1-sst(.46,.58,ph))*2.4;go(w[0],0,H,ph,(ph*FR|0)+w[3]*FR,0,1,i,back);      // of two in one place the rising one stands behind the breaking one; the spent one goes under
        if(i<8){const z=(ph-.055+1)%1;go(w[0]+26,0,H*1.03,z,(z*FR|0)+(1-w[3])*FR,0,.80,i,back)}});      // and a second one behind it, a little later: what one sees through the curl
      else FAN.forEach((w,i)=>{const ph=(T0+w[3])%1,H=w[2]*grow;go(w[0],w[1],H,ph,ph*FR|0,k>2&&w[4]?1:0,1,i,(1-sst(.46,.58,ph))*2.4)})};
    lay([this.set,this.sg],this.fd>=1?1:this.fd*1.02);this.nA=null;const put=(l,o,max)=>{l.sort((a,b)=>Math.abs(a[0])-Math.abs(b[0]));l.length=Math.min(l.length,max);l.forEach((x,i)=>F.set(x[1],(o+i)*16));return l.length};
    const G=this.G=[];const room=this.old?(NF-ON)/2:NF-ON,ra=this.old?ON/2:ON;G.push([this.set,put(L2,ON,room),ON],[-1,put(L1,0,ra),0]);if(this.old){L1.length=L2.length=0;const e=this.old;lay(e,1-this.fd);G.push([e[0],put(L2,ON+room,room),ON+room],[-1,put(L1,ra,ra),ra])}
    // what one hears of them, and feels
    (this.set?FAN:SET).forEach((w,i)=>{const ph=((t-this.t0)/T_+.20+(this.set?w[3]:w[2]))%1;if(this.was[i]<HIT&&ph>=HIT&&ph<HIT+.12){const near=i<2,d=Math.max(30,Math.abs(w[0]));if(near){S.after?.(Math.random()<.5?'breaker_a':'breaker_b',0,.95,.9+Math.random()*.15,.15);m.jolt=Math.max(m.jolt,.45);this.hit=1}else if(i<8)S.after?.(Math.random()<.5?'breaker_a':'breaker_b',0,Math.min(.5,22/d),.7+Math.random()*.2,.3)}this.was[i]=ph})}
  uniforms(){const O=this.O,T=this.T;return{cst:[this.S0,this.L.storm.R,this.L.storm.R*this.L.storm.A,this.t],cO:O,cT:T,sg:[this.uR,this.lo,this.sm,0],lnd:this.chart(),dry:this.L.storm.dry||[1e9,2e9,0,0]}}
  // for the land, which has to know what of it is under water
  flood(){const O=this.O,T=this.T,Z=this.L.storm;return this.k&&O?{fA:[this.S0,Z.R,Z.R*Z.A,this.t],fB:[O[0],O[1],T[0],T[1]],fC:[this.uR,this.lo,this.sm,1],fD:this.L.storm.dry||[1e9,2e9,0,0]}:{fC:[0,0,0,0]}}
  // ---------- drawn with the solid things: the skin of the water, the swells, the breakers
  draw(E,VP,lit,a2c){if(!this.k||!this.O||!E.seaA)return;const gl=E.gl,g=gl.g,q=E.tp,A=E.seaA,f=Math.min(1,this.flash),glow=[.66+.42*f,.70+.42*f,.78+.42*f,f],un=this.uniforms();g.disable(g.CULL_FACE);gl.use(E.P.skin,{uVP:VP,...lit,...un,art:A.skn,glow});g.bindVertexArray(q.sea.v);g.drawElements(g.TRIANGLES,q.sea.n,g.UNSIGNED_INT,0);
    g.bindBuffer(g.ARRAY_BUFFER,q.b);g.bufferSubData(g.ARRAY_BUFFER,0,q.F);if(a2c)g.enable(g.SAMPLE_ALPHA_TO_COVERAGE);let nn=0;for(const[set,n,from]of this.G){if(!n)continue;gl.use(E.P.flat,{uVP:VP,...lit,...un,art:set<0?A.swl:A.brk[set],glow,kind:set<0?0:1});g.bindVertexArray(q.flat.v);g.bindBuffer(g.ARRAY_BUFFER,q.b);for(let i=0;i<4;i++)g.vertexAttribPointer(4+i,4,g.FLOAT,false,64,from*64+i*16);g.drawElementsInstanced(g.TRIANGLES,q.flat.n,g.UNSIGNED_INT,0,n);nn+=n}
    if(this.zaps?.length&&A.blt){g.bindVertexArray(E.quadV2||(E.quadV2=gl.vao([[E.quadV,[[0,3,g.FLOAT,false,12,0]]]],E.quadI)));for(const z of this.zaps){const a=this.t-z.t;const B=[.05,.14,.19,.29,.37,.47].findIndex(v=>a<v),f=Math.floor(a*12);
      if(f<20){gl.use(E.P.zap,{uVP:VP,...lit,art:A.bst,glow,at:[z.x,z.y,z.z,z.h],pc:[z.b*20+f,z.g,1,1]});g.drawElements(g.TRIANGLES,6,g.UNSIGNED_SHORT,0)}
      if(B>=0){const s=this.soft?Math.max(1,Math.min(B,4)):B;gl.use(E.P.zap,{uVP:VP,...lit,art:A.blt,glow,at:[z.x,z.y,z.z,255],pc:[s,z.f,0,.578*(.82+z.v*.19)]});g.drawElements(g.TRIANGLES,6,g.UNSIGNED_SHORT,0)}}}
    if(a2c)g.disable(g.SAMPLE_ALPHA_TO_COVERAGE);E.st.tri+=q.sea.n/3+48*nn;E.st.calls+=5}
}
