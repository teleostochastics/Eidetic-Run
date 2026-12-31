// The end of the arcade, as one sees it from above: the great wave that comes in over beach, road and wall, and the wall as it breaks up. All of it is a matter of the film's own clock (fw.x, in seconds) and place: the coast there is straight, so a point is so far along (a), so far out from the wall (u), so high (y)
import {LIT} from './shaders.js';import {CEL} from './celbase.js';import {clamp,mix} from './gl.js';
// where the front of the wave runs at a time, how high it stands, and how high the water is that follows it. the first comes in at a hundred and thirty metres a second, a little later the farther along
export const RUN={from:640,v:132,slant:.17};
const WAVE=`uniform vec4 fo,fw;   // fo: the film's middle (x,z) and the way along the coast; fw: clock, how late this wave is, how high, its number
float frontAt(float a,float t,float k){return ${RUN.from}.-${RUN.v}.*t+${RUN.slant}*a+(vn(vec2(a/170.,3.+k))-.5)*70.+(vn(vec2(a/61.,9.+k))-.5)*26.;}
float flood_(float a,float t){float f=frontAt(a,t,0.);return 104.*smoothstep(40.,-260.,f)*(1.-.30*smoothstep(9.,15.,t));}
vec2 toWorld(float a,float u){return fo.xy+fo.zw*a+vec2(-fo.w,fo.z)*u;}
vec2 toCoast(vec2 p){p-=fo.xy;return vec2(dot(p,fo.zw),dot(p,vec2(-fo.w,fo.z)));}
`;
// ---------- the wave: a strip along the coast, bent through a drawn profile. aP: along, and the profile's two; aU: the profile before it curls, and how far along the profile
export const TSU={vs:WAVE+`in vec3 aP;in vec2 aU;out vec3 P;out vec4 K;out vec2 J;uniform mat4 uVP;
void main(){float a=aP.x,t=fw.x-fw.y,k=fw.w,q=aU.y,tt=floor(t*12.)/12.,f=frontAt(a,t,k),H=fw.z*(.55+.45*smoothstep(-.3,3.6,t))*(.84+.32*vn(vec2(a/230.,7.+k*3.)));
 float over=smoothstep(20.,-190.,f);H*=mix(1.,.80,over);
 float c=smoothstep(.15,.62,.75*vn(vec2(a/140.-tt*.35,k*5.+2.))+.30*smoothstep(.2,3.,t)-.22)*.80*(1.-.6*over);
 float x=mix(aU.x,aP.y,c),y=aP.z,lip=smoothstep(.505,.60,q)*(1.-smoothstep(.62,.68,q));
 // the lip runs out in claws
 float cl=pow(vn(vec2(a/15.,tt*1.7+k)),1.5)*.6+pow(vn(vec2(a/6.5,tt*2.3+9.)),2.)*.4;x-=lip*c*(cl*.20-.04);y-=lip*c*cl*.09;y+=smoothstep(.40,.5,q)*(1.-smoothstep(.53,.60,q))*(vn(vec2(a/26.,tt*1.3+k))-.4)*.10;
 float far=max(0.,x-6.),X=f+(x-far)*H+far*6000.,Y=y*H+(q<.42?(vn(vec2(a/90.+k,X/70.+t*.8))-.5)*22.*smoothstep(.0,.25,q):0.);
 // foam boils along its foot
 float foot=smoothstep(.90,.95,q);Y+=foot*(1.-smoothstep(.985,1.,q))*(10.+26.*vn(vec2(a/17.,tt*3.+x*9.)));X+=foot*18.*(vn(vec2(a/21.,tt*2.2))-.5);
 Y=max(Y,1.8);if(k>.5)Y=max(Y,flood_(a,fw.x)*(1.-smoothstep(.93,1.,q)*.4)-3.*(1.-smoothstep(.99,1.,q)));
 // behind the wall there is nothing: it goes over the edge
 float o_=max(0.,-X-120.);Y-=o_*o_*.0075;
 vec2 w=toWorld(a,X);P=vec3(w.x,Y,w.y);K=vec4(a,q,y,c);J=vec2(X,H);gl_Position=uVP*vec4(P,1.);}`,
fs:LIT+CEL+WAVE+`uniform vec4 glow;in vec3 P;in vec4 K;in vec2 J;layout(location=0)out vec4 o;
void main(){float d=distance(P,cam.xyz),a_=K.x,q=K.y,t=floor((fw.x-fw.y)*12.)/12.,k=fw.w,l=q*900.;float a=1.;
 // threads that run up the face and out along the lip; long and tapering, never the same twice
 float w1=vn(vec2(a_/95.,l/80.+k*7.))*2.6,fl=a_/21.+w1,s=.62*vn(vec2(fl,l/120.+t*1.5))+.38*vn(vec2(fl*3.1+4.,l/75.+t*2.1));
 float back=1.-smoothstep(.36,.46,q),hollow=smoothstep(.60,.66,q),face=1.-back;
 float v=mix(.40+.24*(q-.5),mix(.66,.36+.20*smoothstep(.70,.92,q),hollow),face)+(s-.5)*mix(.75,1.15,face);
 // on its back a net of foam, torn as it is drawn out
 vec2 g=vec2(a_,J.x*1.5)/38.+vec2(0.,t*.22)+.9*(vec2(vn(vec2(a_,J.x)/90.+t*.1),vn(vec2(a_,J.x)/90.+9.))-.5)+.55*(vec2(vn(vec2(a_,J.x*1.4)/19.),vn(vec2(a_,J.x*1.4)/19.+31.))-.5)+.22*(vec2(vn(vec2(a_,J.x)/7.),vn(vec2(a_,J.x)/7.+17.))-.5);vec2 gi=floor(g);float n1=9.,n2=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 e=gi+vec2(x,y),h=h22(e+k*3.)-.5;float r=length(g-e-.5-h*.8);if(r<n1){n2=n1;n1=r;}else n2=min(n2,r);}
 float net=(n2-n1)-.02-.24*pow(vn(vec2(a_,J.x)/23.+t*.3),1.5)*smoothstep(.0,.35,q),fp=max(fwidth(g.x),fwidth(g.y));float gone=vn(vec2(a_,J.x)/150.+t*.12+5.);float lace=back*clamp(.5-(net+.16*smoothstep(.30,.62,gone))/max(fwidth(net),.02),0.,1.)*(1.-smoothstep(.16,.50,fp))*smoothstep(.02,.16,q);
 // white along the crest, out in fingers; white at the foot
 float e=.7*vn(vec2(a_/13.,t*1.9+k))+.3*vn(vec2(a_/5.,t*2.7)),cr=smoothstep(.46-.05*e,.50,q)*(1.-smoothstep(.500+.09*e,.520+.17*e,q)),foot=smoothstep(.945-.09*e,.985,q),fm=max(cr,foot);
 float puf=vn(vec2(a_/19.,l/9.+t*2.2))*.6+vn(vec2(a_/8.,l/5.-t*2.6))*.4;
 vec3 q0=ink(.060,.105,.300),q1=ink(.105,.235,.585),q2=ink(.250,.440,.860),q3=ink(.560,.740,.990),q4=ink(.93,.97,1.);
 vec3 c=mix(q0,q1,cut(v,.34));c=mix(c,q2,cut(v,.56));c=mix(c,q3,cut(v,.80));c=mix(c,q3,lace);c=mix(c,q4,cut(v,.985));
 vec3 fo_=mix(mix(ink(.42,.58,.92),q3,cut(puf,.34)),q4,cut(puf,.52));c=mix(c,fo_,cut(fm,.5));c=mix(c,q0,(1.-cut(abs(fm-.5),.045))*face*.8);
 if(q>.995&&vn(vec2(a_/9.,t*3.))>.5)a=0.;
 c=unfilm(c)*glow.rgb*1.06;c=mix(c,vec3(.070,.082,.150)+flash*vec3(.05,.06,.09),smoothstep(1300.,6500.,d)*.92);o=vec4(c,d);
#ifdef A2C
 o.a=a;
#endif
 if(a<.5)discard;}`};
// the profile, in heights of the wave, from far out at sea to its foot: how far out, how high; and how far out before it has curled
const PRO=[[16,.02,16],[13,.10,13],[10,.24,10],[7,.38,7],[5,.46,5],[3.6,.52,3.6],[2.5,.60,2.5],[1.6,.70,1.6],[.95,.82,.95],[.45,.92,.45],[.10,.985,.10],[-.12,1.0,-.05],[-.32,.965,-.13],[-.50,.88,-.18],[-.61,.76,-.215],[-.655,.635,-.24],[-.60,.60,-.255],[-.53,.67,-.265],[-.42,.745,-.275],[-.28,.785,-.29],[-.13,.765,-.31],[-.01,.69,-.34],[.055,.57,-.38],[.055,.43,-.44],[-.005,.29,-.52],[-.11,.17,-.62],[-.25,.08,-.74],[-.42,.03,-.88],[-.60,.0,-1.05]];
export function waveNet(E,fine=1){const gl=E.gl,g=gl.g,A=[],Q=[];for(let a=-900;a<70000;a+=(a<300?6:a<1100?9:a<3800?18:a*.07)*fine)A.push(a);const N=PRO.length-1,cr=(p,i,k,f)=>{const v=j=>p[clamp(j,0,N)][k],a=v(i-1),b=v(i),c=v(i+1),d=v(i+2);return b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a)))};
  for(let i=0;i<N;i++){const m=i<6?1:i<10?2:3;for(let j=0;j<m;j++)Q.push([cr(PRO,i,0,j/m),cr(PRO,i,1,j/m),cr(PRO,i,2,j/m),(i+j/m)])}Q.push([...PRO[N],N]);
  // the last number: nought to a half for its back, then crest, lip (at .6), hollow and foot
  const W=i=>i<=10?i/10*.46:i<=15?.46+(i-10)/5*.14:i<=24?.60+(i-15)/9*.28:.88+(i-24)/(N-24)*.12,F=new Float32Array(A.length*Q.length*5),I=[];A.forEach((a,i)=>Q.forEach((q,j)=>F.set([a,q[0],q[1],q[2],W(q[3])],(i*Q.length+j)*5)));for(let i=0;i<A.length-1;i++)for(let j=0;j<Q.length-1;j++){const p=i*Q.length+j,r=p+Q.length;I.push(p,r,p+1,p+1,r,r+1)}
  const vb=gl.buf(F),ib=gl.buf(new Uint32Array(I),g.ELEMENT_ARRAY_BUFFER);return{v:gl.vao([[vb,[[0,3,g.FLOAT,false,20,0],[2,2,g.FLOAT,false,20,12]]]],ib),n:I.length}}
// ---------- the wall in pieces. aC: the middle of the block a corner belongs to. a block stands until the wave has reached it, or lightning; then it is thrown, turns over, falls, and drifts off sinking
export const CRUMB=WAVE+`layout(location=8)in vec3 aC;uniform vec4 hits[14];   // where lightning strikes: along, how high, when, how far it reaches
mat3 turn(vec3 k,float a){float c=cos(a),s=sin(a);vec3 t=(1.-c)*k;return mat3(t.x*k.x+c,t.x*k.y+s*k.z,t.x*k.z-s*k.y,t.y*k.x-s*k.z,t.y*k.y+c,t.y*k.z+s*k.x,t.z*k.x+s*k.y,t.z*k.y-s*k.x,t.z*k.z+c);}
void crumb(inout vec3 P,inout vec3 N,vec3 C){float t=floor(fw.x*15.)/15.;vec2 c=toCoast(C.xz);vec3 h=vec3(h21(C.xz*.731+C.y*.37),h21(C.zx*.417+C.y*.91+3.),h21(C.xz*.913-C.y*.53+7.));float f0=frontAt(c.x,0.,0.);
 // the wave: first the foot, then what stood on it, with a lean before it goes
 float tb=(f0-34.-c.y)/${RUN.v}.+.10+C.y/205.*(.35+.75*h.x)+.45*h.y;vec3 v=vec3(0.,16.+26.*h.z,-(26.+34.*h.x));float w=.5+1.1*h.y,big=0.;
 for(int i=0;i<14;i++){vec4 q=hits[i];if(q.w<=0.)continue;vec2 e=vec2(c.x-q.x,C.y-q.y);float r=length(e);if(r<q.w){float u=q.z+r/520.,p=1.-r/q.w;if(u<tb){tb=u;v=vec3(e.x/max(r,8.)*(30.+80.*p),12.+70.*p*(.4+.6*h.x)+max(0.,e.y)*.5,18.+75.*p*h.y);w=1.6+3.4*h.z;big=p;}}}
 float q=t-tb;if(q<=0.)return;float yw=flood_(c.x,t)-6.,fall=C.y+v.y*q-12.*q*q,sub=max(0.,yw-fall),y=fall>yw?fall:yw-min(70.,2.+sub*.10+3.*max(0.,q-2.)*(.6+h.x));if(yw<8.)y=max(fall,4.);
 float drag=min(q,2.2+.25*q);vec3 k=normalize(h-.5+vec3(.001,.4,.0));mat3 R=turn(k,w*(1.-exp(-q*.75))*2.2*(h.x<.5?-1.:1.));vec2 m=fo.zw*v.x*drag+vec2(-fo.w,fo.z)*(v.z*drag*.8-9.*max(0.,q-1.2));{float in_=dot(vec2(C.xz)+m-fo.xy,vec2(-fo.w,fo.z));y-=pow(max(0.,-in_-92.),1.15)*1.6;}P=R*(P-C)*mix(1.,.93,big)+vec3(C.x+m.x,y,C.z+m.y);N=R*N;}
`;
export const crumbled=p=>({vs:CRUMB+p.vs.replace('gl_Position=uVP*vec4(P,1.);','crumb(P,N,vec3(dot(i0,vec4(aC,1.)),dot(i1,vec4(aC,1.)),dot(i2,vec4(aC,1.))));gl_Position=uVP*vec4(P,1.);'),fs:p.fs.replace('void main(){','void mainC(){')+'void main(){mainC();o.rgb*=vec3(2.25,2.22,2.12);}'});
// cuts a mesh up into blocks, along the edges it already has. V: its corners as bytes, st: bytes to a corner, I: which of them make its triangles; size: of a block, in its own measures
export function blocks(E,V,st,I,size){const gl=E.gl,g=gl.g,src=new Uint8Array(V),f=new Float32Array(V instanceof ArrayBuffer?V:src.buffer),k4=st/4,map=new Map(),pick=[],own=[],J=new Uint32Array(I.length),cell=[];const id=new Map();
  for(let t=0;t<I.length;t+=3){const a=I[t]*k4,b=I[t+1]*k4,c=I[t+2]*k4,x=(f[a]+f[b]+f[c])/3,y=(f[a+1]+f[b+1]+f[c+1])/3,z=(f[a+2]+f[b+2]+f[c+2])/3,j=Math.floor(y/size[1]),i=Math.floor(x/size[0]+(j&1)*.5+.31*Math.sin(j*2.3)),l=Math.floor(z/size[2]),q=(i+512)+(j+512)*1024+(l+128)*1048576;let n=id.get(q);if(n===undefined){n=cell.length;id.set(q,n);cell.push([0,0,0,0])}const s=cell[n];s[0]+=x;s[1]+=y;s[2]+=z;s[3]++;
    for(let e=0;e<3;e++){const v=I[t+e],m=v*8192+n;let o=map.get(m);if(o===undefined){o=pick.length;map.set(m,o);pick.push(v);own.push(n)}J[t+e]=o}}
  const S=st+12,out=new Uint8Array(pick.length*S),of=new Float32Array(out.buffer);pick.forEach((v,i)=>{out.set(src.subarray(v*st,v*st+st),i*S);const c=cell[own[i]],o=i*S/4+k4;of[o]=c[0]/c[3];of[o+1]=c[1]/c[3];of[o+2]=c[2]/c[3]});return{b:out,i:J,st:S,n:J.length,blocks:cell.length}}
