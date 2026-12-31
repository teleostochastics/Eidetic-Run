import {CEL,MEADOW} from './celbase.js';
// Everything that is drawn, and how it is lit. One light, one air, one hand: the parts at the top are shared by all
export const LIB=`precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DArray;precision highp sampler2DShadow;
layout(std140)uniform F{mat4 VP;mat4 S0;mat4 S1;vec4 cam;vec4 sun;vec4 sunC;vec4 ambT;vec4 ambB;vec4 hzN;vec4 hzF;vec4 hzP;vec4 glo;vec4 misc;vec4 view;vec4 wA;vec4 wB;vec4 lm;vec4 ck;vec4 ex;vec4 hlP;vec4 hlD;vec4 hlC;vec4 ex2;};
#define time cam.w
#define cel sun.w
#define litW sunC.w
#define PI 3.14159265
#define storm hlP.w
#define flash hlD.w
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s/.9375;}
// a picture that is already as it should look, turned back through the film to the light that gives it
vec3 unfilm(vec3 y){y=min(y,vec3(.93));vec3 a=2.51-2.43*y,b=.03-.59*y;return(-b+sqrt(b*b+.56*a*y))/(2.*a);}
vec3 skyPic(vec3 c){return ambB.w>.5?unfilm(c):c;}   // on for skies kept as they should look, off for those kept as light
// the day's picture under a storm: only its lights and darks are left, and what the lightning gives it
vec3 gloom(vec3 c){if(storm<.5)return c;float g=clamp(dot(c,vec3(.3,.5,.2)),0.,2.2);return g*vec3(.028,.038,.078)+flash*pow(g,1.25)*vec3(.185,.225,.38);}
vec2 skyUV(vec3 d){return vec2(atan(d.x,-d.z)/6.2831853+.5-ex2.w/6.2831853,clamp((90.-degrees(asin(clamp(d.y,-1.,1.))))/102.,.001,.999));}
`;
// for whatever is lit: shade of the sun, light of the lamps, the air
export const LIT=`uniform sampler2DShadow sh0,sh1;uniform sampler2D sky,lmap;
vec3 skyAt(vec3 d,float l){return gloom(skyPic(textureLod(sky,skyUV(d),l).rgb));}
float cloudShade(vec3 p){if(ck.x<=0.)return 1.;vec2 q=(p.xz-sun.xz/max(sun.y,.12)*p.y)*ck.y+vec2(time*.004,0.);float n=fbm(q);return 1.-ck.x*smoothstep(ck.z,ck.z+ck.w,n);}
float sunAt(vec3 p,vec3 n){vec3 a=(S0*vec4(p+n*.07,1.)).xyz*.5+.5;float e=max(abs(a.x-.5),abs(a.y-.5))*2.,s=1.;float r=h21(gl_FragCoord.xy)*6.283;mat2 R=mat2(cos(r),-sin(r),sin(r),cos(r));
 if(e<.97&&a.z<1.){s=0.;for(int i=0;i<5;i++){float t=(float(i)+.5)/5.,g=float(i)*2.4;vec2 o=R*vec2(cos(g),sin(g))*sqrt(t)*ex2.x;s+=texture(sh0,vec3(a.xy+o,a.z-.0004));}s/=5.;s=mix(s,1.,smoothstep(.85,.97,e));}
 vec3 b=(S1*vec4(p+n*ex2.z,1.)).xyz*.5+.5;float f=1.;if(all(greaterThan(b.xy,vec2(.002)))&&all(lessThan(b.xy,vec2(.998)))&&b.z<1.){f=0.;for(int i=0;i<4;i++){float t=(float(i)+.5)/4.,g=float(i)*2.4;vec2 o=R*vec2(cos(g),sin(g))*sqrt(t)*ex2.y;f+=texture(sh1,vec3(b.xy+o,b.z-.0006));}f*=.25;}return s*f*cloudShade(p);}
vec3 lampsAt(vec3 p,vec3 n){vec3 c=vec3(0);vec2 q=(p.xz-lm.xy)*lm.zw;if(ambT.w>0.&&q.x>0.&&q.y>0.&&q.x<1.&&q.y<1.){vec4 t=texture(lmap,q);float h=p.y-t.a;c=t.rgb*ambT.w*exp(-abs(h-1.2)*(h>1.2?.16:.05))*(.55+.45*clamp(1.-abs(n.y)*.5,0.,1.));}
 if(hlC.w>0.){vec3 v=p-hlP.xyz;float d=length(v);v/=d;float k=dot(v,hlD.xyz);float a=smoothstep(.58,.95,k)*1.25/(1.+d*d*.0007)+smoothstep(.955,.998,k)*2.6/(1.+d*d*.00010);a*=hlC.w*smoothstep(520.,220.,d)*clamp(dot(n,-v)*.75+.42,0.,1.);c+=hlC.rgb*a/(1.+a*.10);}return c;}
// whether a place lies under the storm's flood; the same edge as in tempest.js (brim). fA: s of the rider, radius of the coast, where its curve ends, clock; fB: where he is and which way the coast runs; fC: his u, how far in the flood comes ahead, which way he looks, on or off
uniform vec4 fA,fB,fC;
uniform vec4 fD;bool drowned(vec2 p){if(fC.w<.5)return false;vec2 d=p-fB.xy;float a=dot(d,fB.zw),n=dot(d,vec2(-fB.w,fB.z)),c=min(fA.x+a,fA.z)-min(fA.x,fA.z),u=n-(c*.5+(a-c))*c/fA.y,q=a*fC.z;return u>max(7.,fD.z*smoothstep(fD.x,fD.y,fA.x+a)+fC.x+(q>0.?mix(110.,fC.y,smoothstep(120.,238.,q)):mix(110.,120.,smoothstep(0.,160.,-q)))+3.*sin(fA.w*1.9+a*.05)+2.*sin(fA.w*3.1-a*.13))+1.5;}
// painted light: on the drawn roads the sun falls in two or three flat tones, on the others it only leans that way
float tone(float x){float s=smoothstep(.02,.16,x)*.62+smoothstep(.34,.5,x)*.38;return mix(x,s,cel);}
vec3 light(vec3 alb,vec3 n,vec3 p,float ao,float sh,float back){float d=dot(n,sun.xyz);float w=mix(clamp(d,0.,1.),clamp(d*.5+.5,0.,1.),back)*sh;vec3 am=mix(ambB.rgb,ambT.rgb,n.y*.5+.5)*ao;return alb*(sunC.rgb*tone(w)+am+lampsAt(p,n)*(.4+.6*ao));}
vec3 air(vec3 c,vec3 p){vec3 v=p-cam.xyz;float d=length(v);v/=d;float k=hzF.w,y=v.y*d*k,a=abs(y)<1e-3?1.:(1.-exp(-y))/y;float od=max(d-hzP.x,0.)*hzN.w*exp(-max(cam.y-hzP.w,-60.)*k)*a;float f=1.-exp(-od);vec3 h=mix(hzN.rgb,hzF.rgb,f);h=mix(h,skyAt(normalize(vec3(v.x,max(v.y,0.)+.01,v.z)),4.),hzP.y*f*f);h+=glo.rgb*pow(max(dot(v,sun.xyz),0.),glo.w)*f;return mix(c,h,min(f,hzP.z));}
`;
const TBN=`mat3 tbn(vec3 n){if(abs(n.y)>.98)return mat3(vec3(1,0,0),vec3(0,0,n.y>0.?-1.:1.),n);vec3 t=normalize(cross(vec3(0,1,0),n));return mat3(t,cross(n,t),n);}`;
// ---------------------------------------------------------------- buildings and everything built like them
export const ARCH={vs:`in vec3 aP;in vec4 aN;in vec2 aU;in vec4 aM;in vec4 i0,i1,i2,i3;out vec3 P,N,O;out vec2 U;flat out vec4 T;flat out vec3 M,Ft;out float A,Sb;uniform mat4 uVP;uniform float shadow;
void main(){vec4 q=vec4(aP,1.);P=vec3(dot(i0,q),dot(i1,q),dot(i2,q));N=vec3(dot(i0.xyz,aN.xyz),dot(i1.xyz,aN.xyz),dot(i2.xyz,aN.xyz));O=aP;U=aU;T=i3;Ft=vec3(i0.w,i1.w,i2.w);M=vec3(aM.x*255.,floor(aM.y*255.+.5),h21(vec2(i0.w,i2.w)*.137));A=aN.w;Sb=aM.z;gl_Position=uVP*vec4(P,1.);}`,
fs:LIT+TBN+`in vec3 P,N,O;in vec2 U;flat in vec4 T;flat in vec3 M,Ft;in float A,Sb;layout(location=0)out vec4 o;uniform sampler2DArray alb,nrm,win;uniform vec4 look;uniform float snow,lay[80];uniform vec3 dayL;uniform vec3 asis;uniform float tarL;   // asis: the layers whose painted colours come out as they are. lay: where a picture lies in the stack, as only those in use are loaded
void main(){if(Ft.y>8.6&&drowned(Ft.xz))discard;vec3 n0=normalize(N);if(!gl_FrontFacing)n0=-n0;vec2 u=vec2(U.x,-U.y);float L=M.x,Y=lay[int(L+.5)];vec4 c=texture(alb,vec3(u,Y));if(abs(L-tarL)<.5)c.rgb=mix(c.rgb,vec3(dot(c.rgb,vec3(.5,.5,0.)))*1.55,smoothstep(.10,.22,c.r-c.b));vec4 q=texture(nrm,vec3(u,Y));vec2 dx=dFdx(U),dy=dFdy(U);float fp=max(length(dx),length(dy));
 if(M.y>1.5&&M.y<2.5){o=vec4(wA.rgb*wA.w*2.4,distance(P,cam.xyz));return;}if(M.y>2.5){o=vec4(vec3(1.,.05,.02)*3.,distance(P,cam.xyz));return;}
 vec3 tn=vec3(q.xy*2.-1.,0.);tn.z=sqrt(max(.05,1.-dot(tn.xy,tn.xy)));vec3 n=normalize(tbn(n0)*vec3(tn.xy*look.x,tn.z));float dist=distance(P,cam.xyz);
 float big=fbm(P.xz*.011+P.y*.017),mid=fbm(vec2(dot(P.xz,vec2(.7,.71)),P.y)*.09);vec3 a=c.rgb;a=mix(a,a*T.rgb,mix(1.,q.b,M.y<.5?0.:step(8.,L)*step(L,10.)));if(L>asis.x-.5&&L<asis.y+.5||L>asis.z-.5)a=unfilm(a*(.80+.26*big+.20*mid))*T.rgb/dayL;else a*=.78+.30*big+.22*mid;
 float ao=mix(1.,A,look.y);ao*=ao*.4+.6;float mega=step(1.5,T.a);float sh=mega>0.?clamp(T.a-2.,0.,1.)*cloudShade(P):sunAt(P,n0)*T.a;sh*=1.-Sb;   // Sb: shade worked out beforehand, for the roofs
 if(snow>0.){float s=smoothstep(.35,.75,n.y+(mid-.5)*.5)*snow;a=mix(a,vec3(.62,.70,.86),s*.85);}
 vec3 r=light(a,n,P,ao,sh,0.);if(L>asis.z-.5)r=mix(r,dot(r,vec3(.3,.59,.11))*vec3(1.,1.,1.035),.74*(1.-smoothstep(.04,.14,c.b-c.r)));if(L>asis.z+1.5){float d=clamp(dot(n,sun.xyz),0.,1.)*sh;r=gloom(unfilm(min(c.rgb*vec3(1.03,1.015,.98)*(vec3(1.03,.95,.83)*d*1.02+max(ao,.22)*vec3(.68,.72,.77)*(.55+.45*sh)),vec3(1.))))+c.rgb*lampsAt(P,n)*.6;}   // the roofs: lit as the wall under them is
 else if(L>asis.z-.5&&storm>.5){vec3 t=c.rgb*1.04;float d=clamp(dot(n,sun.xyz),0.,1.)*sh;r=gloom(unfilm(min(t*(.98*d+max(ao,.22)*.72*(.55+.45*sh)),vec3(1.))))+t*lampsAt(P,n)*.6;}   // white marble: its shade is grey, like the wall's, not blue
 // windows: each has a number, a road says how many of them are lit
 float w=texture(win,vec3(u,Y)).r,id=fract(w*13.7+h21(floor(U)+M.z*91.)+M.z),far=smoothstep(.02,.09,fp);
 if(w>.02){float on=step(id,litW)*step(.05,w);vec3 lc=mix(wA.rgb,wB.rgb,fract(id*7.31+w*3.))*(.55+.9*fract(id*23.1));vec3 v=normalize(cam.xyz-P);vec3 re=skyAt(reflect(-v,n0),2.)*(.12+.5*pow(clamp(1.-abs(dot(v,n0)),0.,1.),3.))*look.w;r+=mix(re*step(litW,id)*step(.05,w),vec3(0),far);r+=lc*on*wA.w*(1.-far);}
 // too far to tell one window from the next: sparks of light, their size kept to the screen's
 if(far>0.&&litW>0.){float l=log2(max(fp*24.,1.)),li=floor(l);vec3 s=vec3(0);for(int i=0;i<2;i++){float k=exp2(li+float(i)),g=24./k;vec2 ce=floor(U*g);float h=h21(ce+M.z*37.+L*3.1);vec2 f=fract(U*g)-.5;float d=smoothstep(.42,.1,length(f));s+=mix(wA.rgb,wB.rgb,h21(ce+5.))*step(1.-litW*.30,h)*d*(.5+h21(ce+9.)*1.6)*(i==0?1.-fract(l):fract(l));}r+=s*wA.w*far*step(.004,textureLod(win,vec3(u,Y),6.).r)*min(1.,exp2(l*.35)*.8);}
 r=air(r,P);o=vec4(r,dist);}`};
// ---------------------------------------------------------------- the ground
export const LAND={vs:`in vec3 aP;in vec4 aN;in vec2 aU;in vec4 aM;out vec3 P,N;out vec2 S;out vec4 W;uniform mat4 uVP;void main(){P=aP;N=aN.xyz;S=aU;W=aM;gl_Position=uVP*vec4(aP,1.);}`,
fs:LIT+TBN+CEL+MEADOW+`in vec3 P,N;in vec2 S;in vec4 W;layout(location=0)out vec4 o;uniform float drawn,flat_;uniform sampler2DArray alb,nrm,win;uniform vec4 gl0,gl1,tA,tB,tD,dots,land,shore;uniform float snow,wet,lay[80];uniform vec3 spk[3],dayL;uniform vec4 tar,earth;   // earth: first of its nine layers, half the width of the dirt way, metres to a picture
// base ground, way, rock, sand, far country. gl0: their layers, gl1: far layer, half width, how torn the way's edge is, shine of the way
vec3 al(vec2 u,float l){return texture(alb,vec3(u.x,-u.y,lay[int(l+.5)])).rgb;}vec3 nr(vec2 u,float l){vec3 q=texture(nrm,vec3(u.x,-u.y,lay[int(l+.5)])).rgb;vec3 n=vec3(q.xy*2.-1.,0.);n.z=sqrt(max(.05,1.-dot(n.xy,n.xy)));return n;}
float turf(vec2 g,float y){float u=dot(g,vec2(.9,.7));return(vn(vec2(u*.55,y*.4))-.5)*.75+(vn(vec2(u*2.6,y*.55+7.))-.5)*.75+(vn(vec2(u*7.,y*1.1+3.))-.5)*.35;}   // the ragged hem of the grass on a cut bank
uniform vec4 isle;uniform float isleY;
void main(){if(P.y<-230.||P.y>.4&&drowned(P.xz)||W.x>.0784&&W.x<.19)discard;   // the last: ground with the road on it
 if(P.y<isleY&&dot(P.xz-isle.xy,isle.zw)<0.)discard;   // under the high island there is only its cloud, and then the sea
   // the bottom of the abyss is never seen: only cloud
 vec3 n0=normalize(N);float dist=distance(P,cam.xyz);vec2 g=P.xz;float big=fbm(g*.008),mid=fbm(g*.06+3.),fine=vn(g*1.3);
 // meadow: two sizes of the same strokes laid over one another, so that it never reads as tiles
 vec3 a=mix(al(g/4.,gl0.x),al(g/15.+.37,gl0.x),mix(.45,.9,smoothstep(15.,120.,dist)));vec3 n=nr(g/4.,gl0.x)*vec3(1.,1.,1.);float m=smoothstep(.30,.72,big*.6+mid*.4);a*=mix(tA.rgb,tB.rgb,m)*(.62+.55*mid+.25*fine);
 // flowers too far off to be drawn: specks
 if(dots.x>0.){float k=smoothstep(14.,40.,dist)*smoothstep(1500.,200.,dist);float sc=mix(1.6,.55,smoothstep(40.,260.,dist));vec2 c=floor(g*sc),f=fract(g*sc)-.5,jt=h22(c)-.5;float h=h21(c+7.),pa=smoothstep(.40,.62,fbm(g*.035+9.));float d=smoothstep(.30,.08,length((f-jt*.6)*vec2(1.,1.)));int i=int(h21(c+3.)*2.99);a=mix(a,spk[i],d*step(1.-dots.x*pa,h)*k*dots.y);}
 float ao=W.w;
 // painted meadow: six pictures that fit one another on every side, dealt out by chance. they are lit so that they come out of the film as they were painted
 vec3 L0=vec3(1),cG=vec3(0);if(tar.w>.5){L0=dayL;vec2 mu=vec2(g.x,-g.y-P.y*.5)/3.4;   // laid along the slope, not seen from above, so that it does not stretch on the mountain
  float ml=tar.x+floor(h21(floor(mu)+.5)*5.99);a=al(mu,ml);n=nr(mu,ml);vec3 b2=al(mat2(.8,-.6,.6,.8)*mu*.21+.3,tar.x+2.);a=mix(a,b2,.45*smoothstep(18.,70.,dist));a*=mix(vec3(.90,.95,.86),vec3(1.10,1.06,1.02),smoothstep(.25,.75,big*.55+mid*.45));if(flat_>.5){a=pow(meadow(P,vec2(g.x,-g.y-P.y*.5),n0,dist),vec3(2.2));n=vec3(0.,0.,1.);}cG=a;a=unfilm(a)/L0;}
 if(W.y>.01){vec3 rk=mix(al(vec2(dot(P.xz,vec2(.8,.6)),P.y)/16.,gl0.z),al(vec2(dot(P.xz,vec2(-.6,.8)),P.y)/16.,gl0.z),smoothstep(-.2,.2,abs(n0.x*.6-n0.z*.8)-abs(n0.x*.8+n0.z*.6)));float k=smoothstep(.35,.65,W.y+(mid-.5)*.5);if(earth.x>0.)rk=unfilm(rk*(.86+.24*mid))/L0;if(drawn>.5){k=cut(W.y+(mid-.5)*.5+turf(g,P.y),.5);{vec2 cu=vec2(dot(P.xz,vec2(.8,.6)),P.y);float cf=length(fwidth(P)),cl=clamp(log2(max(cf,1e-4)/.05),0.,7.),ci=floor(cl);rk=unfilm(pow(cliff(mix(al(cu/(16.*exp2(ci))+ci*.3,gl0.z),al(cu/(32.*exp2(ci))+(ci+1.)*.3,gl0.z),smoothstep(.6,.95,cl-ci)),P/exp2(ci),n0),vec3(2.2)));}rk=rk/L0/land.x;}a=mix(a,rk*land.x,k);vec3 nn=nr(vec2(dot(P.xz,vec2(.8,.6)),P.y)/16.,gl0.z);n=drawn>.5?mix(n,vec3(0.,0.,1.),k):mix(n,nn,k);}
 float soak=0.,rock_=drawn>.5?cut(W.y+(mid-.5)*.5+turf(g,P.y),.5):0.;if(W.z>.01){float k=smoothstep(.3,.7,W.z+(mid-.5)*.4);vec3 sa=mix(al(g/8.,gl0.w),al(g/21.+.3,gl0.w),.4)*tD.rgb*shore.y*(.86+.28*mid);soak=k*smoothstep(.75,.18,P.y-shore.x+(mid-.5)*.5);a=mix(a,sa*mix(vec3(1),vec3(.42,.43,.46),soak),k);n=mix(n,nr(g/8.,gl0.w)*vec3(1.-soak*.8,1.-soak*.8,1.),k);}
 if(land.y>0.){float k=smoothstep(land.y,land.y*2.2,dist+(big-.5)*land.y*.8)*(1.-W.y)*(1.-W.z);vec2 q=mat2(.87,-.5,.5,.87)*g;vec3 fa=al(q/2048.,gl1.x)*land.z;a=mix(a,fa,k);if(litW>0.){float li=texture(win,vec3(q.x/2048.,-q.y/2048.,lay[int(gl1.x+.5)])).r;ao+=0.;a+=0.;float s=smoothstep(.04,.3,li)*k;if(s>0.)a+=wA.rgb*s*wA.w*land.w;}}
 mat3 TB=tbn(n0);
 // the way: torn edges, ruts along it, crumbs at the sides
 float way=0.,deck=step(.75,W.x),hw=gl1.y;
 // the road: lengths of tarmac as wide as they are long, each a little differently worn, then line, broken edge, sand and grass in one picture; kerbs where W.x says so
 if(tar.w>.5&&deck<.5&&W.x>.5){float e=abs(S.y),sg=floor(S.x/8.4),sd=S.y<0.?-1.:1.,lw=hw*.5-.45,r=h11(sg*1.7+3.1+sd*5.3);float l=tar.y+(r<.30?0.:1.+floor((r-.30)/.70*6.99));vec2 q=vec2((S.y-sd*lw)/8.4+.5,S.x/8.4);vec3 ta=al(q,l),tn=nr(q,l);   // four lanes: each half of the road has its own lengths of tarmac, their dash between its two lanes, turned white; two yellow lines down the middle
   ta=mix(ta,vec3(dot(ta,vec3(.5,.5,0.)))*1.55,smoothstep(.10,.22,ta.r-ta.b));{float lf=fwidth(S.y)*.7+.004,ld=abs(e-.20);ta=mix(ta,vec3(.67,.39,.065)*(.80+.3*fine),smoothstep(.085+lf,.085-lf,ld)*min(1.,.17/lf)*(.35+.65*smoothstep(.22,.42,vn(vec2(S.x*3.1,S.y*9.))+.18*vn(vec2(S.x*.4,2.)))));}
   float k=S.y>0.?step(.62,W.x)*step(W.x,.675):step(.69,W.x)*step(W.x,.735);vec2 u=vec2((e-(hw-1.40))/4.,S.x/4.+(S.y>0.?0.:.5));float el=tar.z+(k>.5?4.:floor(h21(vec2(floor(u.y),S.y>0.?1.:5.))*3.99));float m1=smoothstep(hw-1.25,hw-.7,e+(fine-.5)*.3),m2=smoothstep(hw+2.05,hw+2.5,e+(mid-.5)*.5);
   vec3 ea=al(u,el),en=nr(u,el);if(drawn>.5){float gr=max(cut(ea.g-max(ea.r,ea.b*1.15)*1.0,.006),smoothstep(hw+.25,hw+.75,e+(fine-.5)*.5));ea=mix(ea,cG,gr);en=mix(en,n,gr);}if(S.y<0.)en.x=-en.x;ta=mix(ta,ea,m1);tn=mix(tn,en,m1);ta*=.90+.16*vn(vec2(S.x*.09,S.y*.22));a=mix(unfilm(ta)/L0,a,m2);n=mix(tn*vec3(.8,.8,1.),n,m2);way=1.-m2;
   vec3 T2=normalize(cross(dFdy(P),n0)*dFdx(S.y)+cross(n0,dFdx(P))*dFdy(S.y)+1e-9),B2=normalize(cross(dFdy(P),n0)*dFdx(S.x)+cross(n0,dFdx(P))*dFdy(S.x)+1e-9);if(way>.5)TB=mat3(T2,B2,n0);}
 else if(earth.x>0.&&deck<.5&&W.x>.2){float hd=earth.y*(.86+.30*vn(vec2(S.x*.045,5.))),e=abs(S.y+.55*(vn(vec2(S.x*.021,2.))-.5))-hd+(vn(vec2(S.x*.8,S.y>0.?3.:9.))-.5)*.62+(vn(vec2(S.x*3.1,S.y*3.1))-.5)*.34;way=smoothstep(.16,-.16,e);
   // lengths of it, each a square of its own, one going over into the next along a ragged line
   if(way>.003){float t=S.x/(earth.z*2.3),k=floor(t),b=smoothstep(.62,.95,fract(t)+.30*(vn(vec2(S.x*.9,S.y*1.4))-.5));vec2 q=vec2(S.y,S.x)/earth.z+.5;float l0=earth.x+floor(h11(k*1.7+2.)*8.99),l1=earth.x+floor(h11(k*1.7+3.7)*8.99);vec3 da=mix(al(q,l0),al(q,l1),b),dn=mix(nr(q,l0),nr(q,l1),b);da*=1.-.16*smoothstep(-.5,0.,e);da*=.93+.16*mid;a=mix(a,unfilm(da)/L0,way);n=mix(n,dn,way);
   vec3 T2=normalize(cross(dFdy(P),n0)*dFdx(S.y)+cross(n0,dFdx(P))*dFdy(S.y)+1e-9),B2=normalize(cross(dFdy(P),n0)*dFdx(S.x)+cross(n0,dFdx(P))*dFdy(S.x)+1e-9);if(way>.5)TB=mat3(T2,B2,n0);}ao*=1.-.22*smoothstep(.45,0.,abs(e));}
 else if(W.x>.2){float e=abs(S.y)-hw+(vn(vec2(S.x*.35,S.y>0.?3.:9.))-.5)*gl1.z*2.2+(vn(vec2(S.x*1.7,S.y*1.7))-.5)*gl1.z;way=deck>.5?1.:smoothstep(.35,-.35,e);vec2 q=vec2(S.y/8.+.5,S.x/8.);float l=deck>.5?gl1.w:gl0.y;if(l!=28.)q=vec2(S.y,S.x)/4.;vec3 da=al(q,l),dn=nr(q,l);if(l==28.){float k=.45*vn(vec2(S.x*.12,S.y*.5));da=mix(da,al(vec2(-S.y,S.x*1.03)/6.+.31,27.),k);}da*=tD.rgb*(.72+.5*vn(vec2(S.x*.21,S.y*.33))+.12*fine);da*=mix(.72,1.,smoothstep(.2,1.4,hw-abs(S.y)));vec3 s2=vec3(0);a=mix(a,da,way);float ya=dot(vec2(1.,0.),vec2(1.));n=mix(n,dn,way);
   vec3 T2=normalize(cross(dFdy(P),n0)*dFdx(S.y)+cross(n0,dFdx(P))*dFdy(S.y)+1e-9),B2=normalize(cross(dFdy(P),n0)*dFdx(S.x)+cross(n0,dFdx(P))*dFdy(S.x)+1e-9);if(way>.5)TB=mat3(T2,B2,n0);ao*=1.-.35*smoothstep(.6,0.,abs(e))*(1.-deck);}
 vec3 nn=normalize(TB*vec3(n.xy*mix(1.1,.35,smoothstep(20.,160.,dist)),n.z));float sh=sunAt(P,n0);if(flat_>.5&&way<.5)sh=mix(sh,cut(sh+(fine-.5)*.3,.5),.85);
 if(snow>0.){float s=smoothstep(.42,.62,fbm(g*.42)+.18*vn(g*2.3)+.10*abs(S.y)/hw)*snow*smoothstep(.5,.8,n0.y);a=mix(a,vec3(.55,.64,.82),s);}
 vec3 r=light(a,drawn>.5&&way<.5?mix(nn,vec3(0.,1.,0.),max(.75*flat_,rock_)):nn,P,ao,max(max(sh,rock_*(storm>.5?0.:.80)),storm>.5?0.:way*.36),(1.-way)*(1.-W.y)*.35);
 if(wet>0.){float pu=smoothstep(.48,.66,fbm(g*.33+1.7))*step(.6,n0.y);vec3 v=normalize(P-cam.xyz);vec3 wn=normalize(mix(nn,n0,.35+.6*pu));vec3 rf=reflect(v,wn);float fr=.04+.96*pow(clamp(1.-dot(-v,wn),0.,1.),5.);vec3 q=skyAt(vec3(rf.x,abs(rf.y)+.05,rf.z),4.5)*ex.z;vec3 le=lampsAt(P+rf*2.5,vec3(0,1,0))*.22;r=mix(r*(1.-.45*wet),q+le,clamp(fr*(.35+1.1*pu),0.,.9)*wet);r+=le*pu*wet*.25;}
 if(soak>.01){vec3 v=normalize(P-cam.xyz),rf=reflect(v,n0);float fr=.03+.75*pow(clamp(1.-dot(-v,n0),0.,1.),4.);r=mix(r,skyAt(vec3(rf.x,abs(rf.y)+.04,rf.z),4.)*.8,soak*fr*.8*(.45+.55*smoothstep(.45,.15,P.y-shore.x)));}
 r=air(r,P);if(fC.w>.5&&P.y<-1.)r*=1.-.985*smoothstep(-1.,-40.,P.y);   // it is black down in the rent
 o=vec4(r,dist);}`};
// ---------------------------------------------------------------- blades, flowers, leaves
export const CARD={vs:`in vec3 aP;in vec2 aU;in vec4 i0,i1,i2;out vec3 P,N;out vec2 U;out float H,B;flat out float C,D;uniform mat4 uVP;uniform float face,fade0,fade1,sway,drawn;
void main(){float c=cos(i1.x),s=sin(i1.x),w=i0.w;vec3 p=aP*vec3(w,w*i1.z,w);C=i1.y;float d=distance(i0.xyz,cam.xyz);float k=1.-smoothstep(fade0,fade1,d*(.8+.4*fract(i1.w*7.7)));p*=face>.5?1.:k;
 if(face>.5){vec3 v=normalize(vec3(cam.x-i0.x,0.,cam.z-i0.z));vec3 r=vec3(-v.z,0.,v.x);r*=fract(i1.w*3.7)>.5?1.:-1.;P=i0.xyz+r*p.x+vec3(0,p.y,0);if(aP.z>5.)P=i0.xyz;}
 else P=i0.xyz+vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c);
 float tt=drawn>.5?floor(time*8.)/8.:time,g=sin(tt*1.7+i0.x*.31+i0.z*.23+i1.w*6.)*.5+sin(tt*3.1+i0.x*.9+i1.w*9.)*.25+.35;if(drawn>.5&&C>3.5&&C<7.5)g*=.3;P.xz+=vec2(.8,.35)*g*sway*aP.y*aP.y*w*misc.z;
 N=normalize(vec3(i2.x,1.,i2.y));U=aU;H=aP.y;B=i2.z;D=i2.w;gl_Position=k<=.01&&face<.5?vec4(2.,2.,2.,1.):uVP*vec4(P,1.);}`,
fs:LIT+`in vec3 P,N;in vec2 U;in float H,B;flat in float C,D;layout(location=0)out vec4 o;uniform sampler2D leaf,leafN;uniform vec4 tA,tB;uniform float face,cut,shadow,asis,drawn;uniform vec3 dayL;uniform highp sampler2DArray tufts;float hard(float v){return clamp((v-.5)/max(fwidth(v),.01)+.5,0.,1.);}
void main(){
 if(drawn>.5&&face<.5&&shadow<.5&&C>3.5&&C<7.5){float k=floor(mod(D*8.+C*3.,8.)),f=mod(floor(time*8.)+floor(D*37.),8.);vec4 m=texture(tufts,vec3(clamp(U.x,.004,.996),clamp(1.-U.y,.004,.99),k*8.+f));float a=hard(m.a);if(a<=.02)discard;vec3 c=mix(vec3(.345,.560,.165),vec3(.170,.385,.140),hard(m.b));c=mix(c,vec3(.520,.735,.215),hard(m.r));c=mix(c,vec3(.700,.860,.320),hard(m.g));float sh=sunAt(P,vec3(0.,1.,0.));sh=hard(sh);vec3 r=light(unfilm(pow(c,vec3(2.2)))/dayL,vec3(0.,1.,0.),P,1.,sh,.35);r=air(r,P);o=vec4(r,distance(P,cam.xyz));
#ifdef A2C
 o.a=clamp(a,0.,1.);
#else
 if(a<.5)discard;
#endif
 return;}
 vec2 u=(vec2(mod(C,4.),floor(C/4.))+clamp(vec2(U.x,1.-U.y),.004,.996))/4.;vec4 t=texture(leaf,u);float a=(t.a-cut)/max(fwidth(t.a),.0001)+.5;if(a<=.02)discard;if(shadow>.5){o=vec4(1);return;}
 vec3 c=t.rgb,n=normalize(N);float ao;
 if(face>.5){vec3 q=texture(leafN,u).rgb*2.-1.;vec3 v=normalize(cam.xyz-P);v.y=0.;v=normalize(v);vec3 r=vec3(v.z,0.,-v.x);n=normalize(r*q.x+vec3(0,1,0)*q.y+v*.75);c*=mix(vec3(1),tA.rgb*1.15,.8)*B;ao=.45+.55*smoothstep(0.,.5,H);}
 else{float gr=step(4.,C)*step(C,7.);vec3 gt=mix(tA.rgb,tB.rgb,D);c*=mix(vec3(1),gt*1.25,.55+.45*gr)*mix(1.,B,.6);if(C<6.5)c=mix(c,vec3(.205,.29,.085)*gt*(.75+.7*H),.45);ao=.60+.40*smoothstep(0.,.6,H);}
 if(asis>.5&&face<.5){if(drawn>.5){vec3 q=pow(t.rgb,vec3(.4545));float v=max(max(q.r,q.g),q.b),l=(v<.34?.24:v<.52?.46:v<.70?.68:.92)/max(v,.05);q=mix(vec3(v),q,1.18)*l;t.rgb=pow(clamp(q,0.,1.),vec3(2.2));n=vec3(0.,1.,0.);}c=unfilm(t.rgb*(drawn>.5?1.:mix(.86,1.12,B*.6+.2*D)))/dayL;ao=.72+.28*smoothstep(0.,.5,H);}
 float sh=sunAt(P+vec3(0,.05,0),vec3(0,.4,0));vec3 r=light(c,n,P,ao,sh,face>.5?.25:.55);r+=c*sunC.rgb*sh*pow(max(dot(normalize(P-cam.xyz),sun.xyz),0.),3.)*.5*H*(face>.5?.3:1.);r=air(r,P);o=vec4(r,distance(P,cam.xyz));
#ifdef A2C
 o.a=clamp(a,0.,1.);
#else
 if(a<.5)discard;
#endif
}`};
// a tree close by: leaves on cards that take their light as if they were the skin of one round crown
export const TREE={vs:`in vec3 aP;in vec4 aN;in vec2 aU;in vec4 aM;in vec4 i0,i1,i2,i3;out vec3 P,N;out vec2 U;flat out float C;out float A,K;flat out vec4 T;flat out vec3 Ft;uniform mat4 uVP;
void main(){vec4 q=vec4(aP,1.);P=vec3(dot(i0,q),dot(i1,q),dot(i2,q));N=vec3(dot(i0.xyz,aN.xyz),dot(i1.xyz,aN.xyz),dot(i2.xyz,aN.xyz));float s=aM.z;float tt=floor(time*8.)/8.;P.xz+=vec2(.8,.35)*(sin(tt*1.3+i0.w+aP.y*.7)+.5*sin(tt*2.9+aP.x*2.+i2.w))*.05*s*misc.z*aP.y*.25;U=aU;C=floor(aM.x*255.+.5);K=aM.y*255.;A=aN.w;T=i3;Ft=vec3(i0.w,i1.w,i2.w);gl_Position=uVP*vec4(P,1.);}`,
fs:LIT+`in vec3 P,N;in vec2 U;flat in float C;in float A,K;flat in vec4 T;flat in vec3 Ft;layout(location=0)out vec4 o;uniform sampler2D leaf;uniform sampler2DArray alb;uniform float shadow,drawn,lay[80];uniform vec3 dayL;float hard(float v,float at){return clamp((v-at)/max(fwidth(v),.02)+.5,0.,1.);}
void main(){if(shadow<.5&&Ft.y>8.6&&drowned(Ft.xz))discard;vec3 n=normalize(N),c;float a=1.;if(K>.5){vec2 u=(vec2(mod(C,4.),floor(C/4.))+clamp(vec2(U.x,1.-U.y),.004,.996))/4.;vec4 t=texture(leaf,u);a=(t.a-.38)/max(fwidth(t.a),.0001)+.5;if(a<=.02)discard;c=t.rgb*T.rgb;}else c=texture(alb,vec3(U,lay[16])).rgb*vec3(.42,.38,.36);
 if(shadow>.5){o=vec4(1);return;}float sh=sunAt(P,n*.5)*.85+.15*A;vec3 r=light(c,n,P,.35+.65*A,sh*(.45+.55*A),.3);r+=c*sunC.rgb*sh*pow(max(dot(normalize(P-cam.xyz),sun.xyz),0.),4.)*.45*step(.5,K);
 if(drawn>.5&&K>.5){float v=pow(dot(c,vec3(.3,.6,.1)),.4545),s=.46*clamp(dot(n,sun.xyz)*.8+.35,0.,1.)*mix(.55,1.,hard(sh,.45))+.30*A+.85*(v-.42);vec3 q=mix(vec3(.140,.275,.170),vec3(.235,.415,.220),hard(s,.24));q=mix(q,vec3(.345,.550,.280),hard(s,.42));q=mix(q,vec3(.500,.680,.365),hard(s,.60));r=light(unfilm(pow(q,vec3(2.2)))/dayL,vec3(0.,1.,0.),P,1.,storm>.5?sh:1.,.3);}
 r=air(r,P);o=vec4(r,distance(P,cam.xyz));
#ifdef A2C
 o.a=clamp(a,0.,1.);
#else
 if(a<.5)discard;
#endif
}`};
// ---------------------------------------------------------------- riders, bikes, gloves: cels laid over the painted world. flat light, hard edges to the shade, ink in the creases, the paint uneven under it
export const SOLID={vs:`in vec3 aP;in vec4 aN;in vec4 aM;out vec3 P,N,O,NO;out vec4 C;flat out int I;out float A;uniform mat4 uVP,uM;uniform float ink,inkPx;
void main(){vec4 w=uM*vec4(aP,1.);NO=aN.xyz;N=normalize(mat3(uM)*aN.xyz);P=w.xyz;O=aP;A=aN.w;C=aM;I=int(aM.a*255.+.5);if(ink>.5){float d=max(.35,distance(P,cam.xyz));P+=N*min(d*inkPx,.028);}gl_Position=uVP*vec4(P,1.);}`,
fs:LIT+`in vec3 P,N,O,NO;in vec4 C;flat in int I;in float A;layout(location=0)out vec4 o;uniform float ink,fp,mud,tsc,dial,alt;uniform mat4 uM;uniform vec3 pal[8],mudC;uniform vec2 mudY;uniform sampler2DArray mat,matN;uniform sampler2D dec;uniform int dcN;uniform vec4 dcC[8],dcU[8],dcV[8],dcR[8];
// pictures without an unwrap: laid on from three sides, blended where the sides meet
void main(){float dist=distance(P,cam.xyz);if(ink>.5){vec3 k=vec3(.012,.010,.020);o=vec4(fp>.5?k:air(k,P),dist);return;}int k=I&15;float L0_=float(I>>4),L=alt>.5?(L0_==8.?13.:L0_==9.?14.:L0_==6.?12.:L0_==0.?11.:L0_):L0_;vec3 no=normalize(NO),bn=pow(abs(no),vec3(5.));bn/=bn.x+bn.y+bn.z;vec3 q=O*tsc;
 vec4 X=texture(matN,vec3(q.zy,L)),Y=texture(matN,vec3(q.xz,L)),Z=texture(matN,vec3(q.xy,L));vec3 tx=texture(mat,vec3(q.zy,L)).rgb*bn.x+texture(mat,vec3(q.xz,L)).rgb*bn.y+texture(mat,vec3(q.xy,L)).rgb*bn.z;float gls=X.b*bn.x+Y.b*bn.y+Z.b*bn.z;
 int s=k==1?0:k==2?1:k==8?2:k==9?3:k==10?4:k==11?5:k==12?6:k==13?7:-1;bool lampy=k>=5&&k<=7||k>=14;vec3 c=C.rgb*C.rgb;float cr=0.;if(alt>.5){if(L0_==8.)c=vec3(.30,.215,.115);if(L0_==9.)c=vec3(.050,.048,.044);}
 if(s>=0){c=pal[s]*(.70+.60*C.g);float a=abs(C.r*2.-1.),aw=fwidth(C.r)*2.5+.02;cr=(1.-smoothstep(.13,.13+aw,a))*smoothstep(.26,.50,C.b);}
 if(!lampy)c*=mix(vec3(1),tx*2.,1.15);
 // numbers, names, the sun on the back
 for(int i=0;i<dcN;i++){vec3 r=O-dcC[i].xyz;vec2 u=vec2(dot(r,dcU[i].xyz),dot(r,dcV[i].xyz));vec3 dn=normalize(cross(dcU[i].xyz,dcV[i].xyz));if(abs(u.x)<.5&&abs(u.y)<.5&&abs(dot(r,dn))<dcC[i].w&&dot(no,dn)>.30){vec4 t=texture(dec,dcR[i].xy+(vec2(u.x,-u.y)+.5)*dcR[i].zw);float w=t.a*(lampy?1.:smoothstep(.10,.40,tx.g+.14));c=mix(c,t.rgb*(lampy?1.:.55+.9*tx.g),w);gls=mix(gls,.5,w*.5);}}
 vec3 nn=no+(vec3(0.,X.y*2.-1.,X.x*2.-1.)*bn.x+vec3(Y.x*2.-1.,0.,Y.y*2.-1.)*bn.y+vec3(Z.x*2.-1.,Z.y*2.-1.,0.)*bn.z)*.55;
 // the earth of the road: a film first, then what the wheels threw, thickest low down
 if(mud>0.&&!lampy){vec3 m=q*.47+.37;float h=(texture(matN,vec3(m.zy,7.)).b*bn.x+texture(matN,vec3(m.xz,7.)).b*bn.y+texture(matN,vec3(m.xy,7.)).b*bn.z)*.62;m=q*1.63+.11;h+=(texture(matN,vec3(m.zy,7.)).b*bn.x+texture(matN,vec3(m.xz,7.)).b*bn.y+texture(matN,vec3(m.xy,7.)).b*bn.z)*.42;float lo=smoothstep(mudY.y,mudY.x,O.y);float fi=mud*(.16+.62*lo)*(.45+.9*C.g)*(1.15-tx.g*.5);c=mix(c,mudC*(1.5+.8*tx.g),clamp(fi*.72,0.,.8));float th=.98-mud*(.20+.56*lo)-.08*max(no.y,0.);float w=smoothstep(th,th+.07,h);c=mix(c,mudC*(.75+.9*h),w*.94);cr*=1.-w*.7;gls=mix(gls,.08,max(w,fi*.6));}
 bool met_=k==3||k==10;vec3 n=normalize(mat3(uM)*normalize(nn)),ng=normalize(N);float ao=.20+.80*A;float sh=smoothstep(.25,.75,sunAt(P,ng));float d=dot(normalize(mix(ng,n,met_?.6:.28)),sun.xyz);float w=(smoothstep(.03,.09,d)*.80+smoothstep(.55,.63,d)*.20)*sh;
 float hy=n.y*.5+.5;vec3 am=mix(ambB.rgb,ambT.rgb,mix(hy,smoothstep(.36,.46,hy)*.55+.30,.65))*mix(ao,smoothstep(.22,.42,ao)*.42+.58,.6)*ex.w;am=mix(am,vec3(dot(am,vec3(.3,.5,.2))),.38)*1.25;vec3 v=normalize(cam.xyz-P);vec3 le=lampsAt(P,n);
 bool met=k==3||k==10;vec3 r=c*(sunC.rgb*w*(met?.62:1.)+am*(met?.55:1.)+le);vec3 rf=reflect(-v,n);float nv=clamp(dot(n,v),0.,1.);
 // metal is painted as the old hands did it: a band of sky, a dark line for the horizon, a little of the ground, one hard light
 if(met){float g=.45+.75*gls;vec3 up=skyAt(normalize(vec3(rf.x,abs(rf.y)*.8+.10,rf.z)),4.5)*ex.z;vec3 dn=mix(ambB.rgb,mudC*1.4,.5)*.55;float hz=smoothstep(-.06,.02,rf.y);vec3 en=mix(dn,up*(.55+.75*smoothstep(.10,.55,rf.y)),hz)*mix(1.,.38,smoothstep(.16,.03,abs(rf.y+.02)));r+=c*en*2.5*g*(.35+.65*ao);r+=sunC.rgb*mix(vec3(.8),c*3.4,.7)*smoothstep(.36,.52,pow(max(dot(rf,sun.xyz),0.),mix(10.,34.,gls)))*sh*g*.95;}
 else{float sp=pow(max(dot(rf,sun.xyz),0.),mix(10.,60.,gls));r+=sunC.rgb*smoothstep(.34,.50,sp)*sh*gls*.55*(k==12?1.3:k==1?.42:.35);r+=skyAt(vec3(rf.x,abs(rf.y)*.9+.05,rf.z),5.)*ex.z*pow(1.-nv,4.)*gls*(k==1||k==12?.8:.3)*ao;}
 // against the light: a rim, cut as sharp as the rest
 float rm=smoothstep(.56,.72,1.-nv)*smoothstep(-.05,.30,dot(ng,sun.xyz)+.12)*smoothstep(-.2,.8,dot(-v,sun.xyz));r+=(sunC.rgb*(c*.9+.03)*sh+le*c)*rm*.9;r+=lampsAt(P,rf)*gls*(met?c*2.:vec3(.10));
 r=mix(r,vec3(.010,.009,.014)+c*.05*am,cr*.95);
 if(k==5)r=c*2.8+vec3(.35,.03,.01);if(k>=14)r=c*(k==14?3.6:3.0)+(k==14?vec3(.10,.30,.70)*pow(nv,2.):vec3(.9,.35,.05)*pow(nv,2.));if(k==6)r=mix(r,wA.rgb*2.5,clamp(dial,0.,1.));if(k==7)r=c*(.10+dial)*1.25+c*(sunC.rgb*w*.35+am*.6);if(fp<.5)r=air(r,P);o=vec4(r,dist);}`};
// ---------------------------------------------------------------- the sea
export const SEA={vs:`in vec3 aP;in vec2 aU;out vec3 P;out float D;uniform mat4 uVP;void main(){P=aP;D=aU.x;gl_Position=uVP*vec4(aP,1.);}`,
fs:LIT+`in vec3 P;in float D;layout(location=0)out vec4 o;uniform vec3 deep,shal,foam;uniform vec4 sp,sl;
// D: how deep. sl: how steeply the bed falls, how far from wave to wave, how fast they come, which way the shore runs
void main(){float dist=distance(P,cam.xyz),t=time;vec2 g=P.xz;float nr=exp(-dist*.0040),md=exp(-dist*.0010);float x=D/sl.x,y=dot(g,vec2(sin(sl.w),-cos(sl.w)));vec2 w=vec2(fbm(g*.02+t*.02)-.5,fbm(g*.02+9.-t*.02)-.5);
 // lines of swell, bent a little, each with its own places where it breaks
 float bend=(vn(vec2(y*.011,3.))-.5)*26.+(vn(vec2(y*.034,x*.01+7.))-.5)*7.;float q=(x+bend+t*sl.z)/sl.y,id=floor(q),f=fract(q);float near=smoothstep(sp.w*1.9,sp.w*.45,x),vis=1.-smoothstep(.12,.45,fwidth(q));   // vis: a crest thinner than a point of the picture is not drawn as a crest
float brk=smoothstep(.42,.62,vn(vec2(y*.021+id*3.7,id*1.31))+.42*smoothstep(sp.w*.9,6.,x)-.12)*smoothstep(sp.w*1.25,sp.w*.7,x);
 float up=smoothstep(.0,.10,f)*exp(-f*3.2);float slope=(smoothstep(.0,.05,f)*smoothstep(.16,.05,f)*1.5-.35*smoothstep(.12,.5,f)*smoothstep(1.,.5,f))*near*vis;
 vec2 s=vec2(vn(g*vec2(.11,.23)+t*.5)-.5,vn(g*vec2(.13,.27)+31.+t*.45)-.5)*md+.55*vec2(vn(g*.7+t)-.5,vn(g*.7+7.-t)-.5)*nr+.4*vec2(vn(g*2.3+t*1.7)-.5,vn(g*2.3+7.-t*1.6)-.5)*nr*nr;vec2 out_=vec2(cos(sl.w),sin(sl.w));vec3 n=normalize(vec3((s.x*.60+w.x*.30*md)*sp.x-out_.x*slope*.30,1.,(s.y*.60+w.y*.30*md)*sp.x-out_.y*slope*.30));vec3 v=normalize(P-cam.xyz);
 // seen flat, a real sea shows the sides of its waves and not their backs: it never turns into a mirror
 float fr=.02+.98*pow(clamp(1.-dot(-v,n),0.,1.),5.);fr=min(fr,.42)*sp.y/(1.+max(0.,cam.y-P.y-60.)*.006);float sh=mix(sunAt(P,vec3(0,1,0)),1.,smoothstep(400.,900.,cam.y-P.y));vec3 c=mix(shal,deep,smoothstep(0.,sp.z,D+w.x*6.));c=mix(c,shal*1.25,smoothstep(.0,.06,f)*smoothstep(.22,.06,f)*near*.55);
 float band=fbm(vec2(dot(g,vec2(.6,.8))*.0016,dot(g,vec2(-.8,.6))*.006)+t*.004);c*=.78+.44*smoothstep(.30,.72,band);float cr=smoothstep(.52,.70,vn(g*vec2(.05,.13)+w*3.+t*.2))*md;c*=1.+.30*cr;c*=(ambT.rgb*.9+sunC.rgb*.55*sh);vec3 rf=reflect(v,n);c=mix(c,skyAt(vec3(rf.x,abs(rf.y)+.05,rf.z),5.5)*ex.z,fr);
 float gl=pow(max(dot(rf,sun.xyz),0.),90.)*sh;c+=sunC.rgb*gl*1.2;float tw=step(.996,h21(floor(g*.5)+floor(t*3.)))*smoothstep(700.,60.,dist);c+=mix(sunC.rgb,vec3(.7,.8,1.),.5)*tw*.3*sh;
 // foam: a hard front, a torn trail behind it, lace on the last of the water
 float n1=vn(g*vec2(.55,.55)+t*.15),n2=vn(g*1.7-t*.2),n3=vn(g*.16+3.);float lace=smoothstep(.30,.62,n1*.55+n2*.45*mix(1.,.6,smoothstep(20.,160.,dist)));float front=smoothstep(.0,.035,f)*smoothstep(.20,.05,f);float trail=smoothstep(.06,.12,f)*smoothstep(.80,.12,f)*lace*.62*smoothstep(.38,.70,n3+.12);float sf=(front+trail)*brk*vis+(1.-vis)*.13*near*smoothstep(.3,.7,vn(vec2(y*.02,x*.05+t*.1)));
 float run=x+1.6*sin(t*.55+y*.045)+2.6*(vn(vec2(y*.09,t*.16))-.5);sf=max(sf*smoothstep(1.,7.,run),smoothstep(2.2,.3,run)*mix(.5,1.,lace)+smoothstep(9.,1.5,run)*smoothstep(.5,.75,lace)*.5);float st=smoothstep(.78,.88,fbm(vec2(g.x*.012+w.x*.6,g.y*.05+w.y+t*.03)+3.))*smoothstep(.62,.80,vn(g*.021+t*.02))*smoothstep(1500.,150.,dist);
 c=mix(c,foam*(ambT.rgb*.95+sunC.rgb*sh*.8)*(.62+.30*n2*nr+.24*n1),clamp(sf+st*.40,0.,1.));c=air(c,P);c=mix(c,skyAt(normalize(P-cam.xyz),0.),smoothstep(3200.,8500.,dist));o=vec4(c,dist);}`};
// ---------------------------------------------------------------- the sky's picture, and what hangs in it
export const SKY={vs:`out vec2 Q;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);Q=p;gl_Position=vec4(p,1.,1.);}`,
fs:`in vec2 Q;layout(location=0)out vec4 o;uniform sampler2D sky,stA,stB;uniform highp sampler2DArray blt;uniform mat3 cb;uniform vec2 fov;uniform vec4 disc,bolt[4];uniform vec3 discC;uniform float dive;
// a stroke of lightning, one of George's six (assets/sea/bolt.webp), the great ones while it is strong. b: heading, seed, strength. gives how far one is inside its white, its pale and its blue, and a glow
vec4 stroke(float az,float el,vec4 b,float lod){float da=az-b.x;da-=6.2831853*floor(da/6.2831853+.5);const float Hh=.84;float jump=floor(time*12.),fl=h11(b.y*3.1)<.5?-1.:1.,w=Hh*.578*(.80+.45*h11(b.y*1.7));if(b.z<=.10||el>Hh-.02||el<-.02)return vec4(0.,0.,0.,b.z>.01?exp(-abs(da)*9.)*.16*smoothstep(.8,.6,el):0.);
 vec2 u=vec2(.5+fl*da*cos(el*.6)/w,1.-(el+.02)/Hh);float g=exp(-abs(da)*9.)*.16;if(u.x<=0.||u.x>=1.)return vec4(0.,0.,0.,g);
 float f=b.z>.62?1.+2.*step(.5,h11(jump+b.y)):b.z>.34?2.:b.z>.20?4.:5.;vec3 m=textureLod(blt,vec3(u,f),max(0.,lod-log2(Hh/1024.))).rgb;return vec4(smoothstep(.35,.65,m),g);}
void main(){vec3 d=normalize(cb*vec3(Q*fov,-1.));float under=0.;
 // where the world is bent down there is no ground under the horizon but more cloud, a floor of it far below
 if(dive>.5&&d.y<0.){under=smoothstep(.02,.40,-d.y);d.y=-d.y;}vec2 u=skyUV(d);vec3 c=skyPic(textureLod(sky,u,0.).rgb);float b=dot(c,vec3(.3,.5,.2));c*=ex.x*(1.+ex.y*smoothstep(.45,1.,b));float k=dot(d,sun.xyz);c+=discC*(smoothstep(disc.x,disc.x+disc.y,k)*disc.z+pow(max(k,0.),disc.w)*.35);
 if(storm>.5){float el=asin(clamp(d.y,-1.,1.)),az=atan(d.x,-d.z);float m=textureLod(stA,u,0.).a;vec2 w=(vec2(vn(u*vec2(26.,9.)+time*.05),vn(u*vec2(26.,9.)+40.-time*.045))-.5)*vec2(.010,.018)*m;float A=pow(textureLod(stA,u+w,0.).r,2.2),B=pow(textureLod(stB,u+w,0.).r,2.);
  // the clouds are lit from where the stroke is: brightest round it, in rags elsewhere
  float px_=max(length(fwidth(d)),1e-6);float near=0.;vec4 s=vec4(0);for(int i=0;i<4;i++){vec4 q=bolt[i];float a=az-q.x;a-=6.2831853*floor(a/6.2831853+.5);near+=q.z*exp(-(a*a*1.6+(el-.42)*(el-.42)*2.2));vec4 r=stroke(az,el,q,log2(px_));s=vec4(max(s.xyz,r.xyz),s.w+r.w*min(q.z*1.6,1.6));}
  float rag=smoothstep(.35,.75,vn(vec2(az*2.1+floor(time*3.)*.0,el*3.)+time*.35));vec3 cl=A*vec3(.105,.120,.285)*1.5+B*(vec3(.50,.56,1.05)*(near*1.05+flash*(.09+.24*rag)));
  cl=mix(cl,cl*1.7+vec3(.012,.016,.034),under);c=mix(gloom(c),cl,m);c+=vec3(.42,.50,.95)*s.w*m;c=mix(c,vec3(.03,.13,1.05),s.z*m);c=mix(c,vec3(.22,.60,1.9),s.y*m);c=mix(c,vec3(2.7,2.9,3.3),s.x*m);}
 o=vec4(c,60000.);}`}
export const PUFF={vs:`in vec3 aP;in vec4 i0,i1,i2;out vec2 U;out vec3 P;flat out vec4 T;flat out vec2 Gr;out float V;uniform mat4 uVP;uniform vec3 cr,cu;void main(){Gr=vec2(i2.w,i0.w*.55);float c=cos(i1.x),s=sin(i1.x);vec2 q=vec2(aP.x*c-aP.y*s,aP.x*s+aP.y*c)*vec2(1.,i1.z);P=i0.xyz+(cr*q.x+cu*q.y)*i0.w;U=aP.xy*.5+.5;T=vec4(i1.y,i1.w,i2.x,i2.y);V=smoothstep(i2.z,i2.z*3.,distance(i0.xyz,cam.xyz));if(i0.y>1000.)V*=smoothstep(500.,1250.,cam.y);   // the clouds of the mountain are not seen from the coast
 gl_Position=uVP*vec4(P,1.);}`,
fs:LIT+`in vec2 U;in vec3 P;flat in vec4 T;flat in vec2 Gr;in float V;layout(location=0)out vec4 o;uniform sampler2D puff;uniform vec3 pA,pD;float cutp(float v,float at){return clamp((v-at)/max(fwidth(v),.006)+.5,0.,1.);}
// cut out of the soft picture in flat colours; redrawn eight times a second, each time a little otherwise
void main(){float t0=floor(time*8.)/8.;vec2 b=U*7.+T.x*3.7,w=.030*vec2(vn(b+vec2(t0*.55,0.))-.5,vn(b+vec2(9.,t0*.5))-.5)+.012*vec2(vn(b*3.1+t0*.9)-.5,vn(b*3.1-t0*.8+5.)-.5);vec2 u=(vec2(mod(T.x,4.),floor(T.x/4.))+clamp(vec2(U.x,1.-U.y)+w,.004,.996))/4.;vec4 t=texture(puff,u);float a=t.b*T.y*V*(Gr.x>0.?smoothstep(0.,.16,U.y):1.);if(Gr.x<=0.){float e=min(min(U.y,1.-U.y),min(U.x,1.-U.x)),z=.17*vn(U*6.+T.x*5.1)+.07*vn(U*19.+T.x);a*=smoothstep(z,z+.10,e);}if(Gr.x>0.)a*=smoothstep(0.,Gr.y,P.y-Gr.x+(vn(P.xz*.35)-.5)*Gr.y*.8);a=cutp(a,.46);if(a<.004)discard;
 float s=t.r*.80+t.g*.34;vec3 c0=vec3(.985,.985,.965),c1=vec3(.760,.855,.965),c2=vec3(.520,.680,.915),c3=vec3(.340,.510,.820);vec3 c=mix(c3,c2,cutp(s,.26));c=mix(c,c1,cutp(s,.42));c=mix(c,c0,cutp(s,.62));c=gloom(unfilm(pow(c,vec3(2.2))));c=air(c,P);o=vec4(c,a);}`};
export const GLOW={vs:`in vec3 aP;in vec4 i0,i1;out vec2 U;flat out vec4 T;out float V;uniform mat4 uVP;uniform vec3 cr,cu;void main(){vec3 p=i0.xyz;float d=distance(p,cam.xyz);vec3 P=p+(cr*aP.x+cu*aP.y)*i0.w*(1.+d*.0028)-normalize(p-cam.xyz)*.4;U=aP.xy;T=i1;V=exp(-d*hzN.w*.7);gl_Position=uVP*vec4(P,1.);}`,
fs:`in vec2 U;flat in vec4 T;in float V;layout(location=0)out vec4 o;void main(){float r=length(U);float a=exp(-r*r*7.)*.55+exp(-r*r*60.)*1.4;a*=smoothstep(1.,.7,r);o=vec4(T.rgb*a*T.a*V,0.);}`};
export const BIT={vs:`in vec3 aP;in vec4 i0,i1,i2;out vec2 U;out vec3 P;flat out vec4 C;flat out float K;uniform mat4 uVP;uniform vec3 cr,cu;void main(){float c=cos(i1.x),s=sin(i1.x);vec2 q=vec2(aP.x*c-aP.y*s,aP.x*s+aP.y*c);P=i0.xyz+(cr*q.x+cu*q.y)*i0.w;U=aP.xy;C=i2;K=i1.y;gl_Position=uVP*vec4(P,1.);}`,
fs:LIT+`in vec2 U;in vec3 P;flat in vec4 C;flat in float K;layout(location=0)out vec4 o;void main(){float r=length(U);float a;vec3 n=vec3(0,1,0);if(K<.5){float e=vn(U*2.3+C.xy*40.)*.55;a=smoothstep(1.,.15,r+e*.7)*C.a;}else{a=step(max(abs(U.x+U.y*.4),abs(U.y)),.7)*C.a;}if(a<.01)discard;float sh=sunAt(P,n);vec3 c=C.rgb*(sunC.rgb*sh*.7+mix(ambB.rgb,ambT.rgb,.7)+lampsAt(P,n));c=air(c,P);o=vec4(c,a);}`};
export const DROP={vs:`in vec3 aP;in vec4 i0;out vec2 U;flat out float K;uniform mat4 uVP;uniform vec4 fall;uniform vec3 mv;void main(){vec3 b=vec3(26.,16.,26.);vec3 p=i0.xyz*b+vec3(fall.x,-1.,fall.y)*fall.z*time*(.8+.4*i0.w);p=mod(p-cam.xyz,b)-b*.5+cam.xyz;vec3 v=vec3(fall.x,-1.,fall.y)*fall.z-mv;vec3 e=normalize(v)*fall.w*(.6+.8*i0.w)*(1.+length(mv)*.03);vec3 s=normalize(cross(e,p-cam.xyz))*.0042*(1.+distance(p,cam.xyz)*.22)*(fall.w<.2?3.2:1.);vec3 P=p+e*(aP.y*.5)+s*aP.x;U=aP.xy;K=i0.w;gl_Position=uVP*vec4(P,1.);}`,
fs:LIT+`in vec2 U;flat in float K;layout(location=0)out vec4 o;uniform vec3 dc;void main(){float a=(1.-abs(U.x))*smoothstep(1.,.2,abs(U.y));o=vec4(dc*(.5+.8*K),a*.34*smoothstep(.6,3.,1.6+K*2.));}`};
export const FLAG={vs:`in vec3 aP;in vec2 aU;in vec4 i0,i1;out vec2 U;out vec3 P;flat out float K;uniform mat4 uVP;void main(){float c=cos(i0.w),s=sin(i0.w);vec3 p=aP;p.z+=sin(aU.x*9.+time*5.+i1.x)*.05*i1.y;P=i0.xyz+vec3(p.x*c*i1.z+p.z*s,p.y*i1.w+(i1.x<-.5?sin(time*.7)*.16+(i1.x<-1.5?sin(time*.43+i1.z)*.10:0.):0.),-p.x*s*i1.z+p.z*c);U=aU;K=i1.x;gl_Position=uVP*vec4(P,1.);}`,
fs:LIT+`in vec2 U;in vec3 P;flat in float K;layout(location=0)out vec4 o;uniform sampler2D plate,board;void main(){vec4 t=K<-.5?texture(board,vec2(U.x,(1.-clamp(U.y,.004,.996)+(K<-1.5?1.:0.))*.5)):texture(plate,vec2(U.x,(1.-U.y+K)/8.));if(t.a<.4)discard;vec3 n=normalize(cross(dFdx(P),dFdy(P)));vec3 r=light(K<-.5?pow(t.rgb,vec3(1.18))*.78:t.rgb*.62,vec3(n.x,.3,n.z),P,1.,sunAt(P,vec3(0)),.7);r=K<-.5?mix(unfilm(t.rgb*.97),r,.06):air(r,P);o=vec4(r,distance(P,cam.xyz));}`};
export const BIRD={vs:`in vec3 aP;in vec4 i0,i1;out float V;out vec3 P;uniform mat4 uVP;void main(){float t=time*i1.x+i1.y;vec3 c=i0.xyz+vec3(cos(t*.13+i1.y)*i1.z,sin(t*.31)*i1.z*.12,sin(t*.13+i1.y)*i1.z);float a=t*.13+i1.y+1.5708;vec3 f=vec3(cos(a),0.,sin(a)),s=vec3(-f.z,0.,f.x);float w=sin(t*2.6+i1.y*3.)*.8;P=c+(s*aP.x+f*aP.z)*i0.w+vec3(0,abs(aP.x)*w,0)*i0.w;V=.6+.4*sign(aP.x)*sign(w);gl_Position=uVP*vec4(P,1.);}`,
fs:LIT+`in float V;in vec3 P;layout(location=0)out vec4 o;uniform vec3 bc;void main(){vec3 c=air(bc*(ambT.rgb*1.2+sunC.rgb*.8)*V,P);o=vec4(c,distance(P,cam.xyz));}`};
// ---------------------------------------------------------------- the finish
const FULL=`out vec2 U;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);U=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
// a brush: eight wedges round every point, the calmest ones win. it lays the picture in flat strokes and keeps its edges
export const BRUSH={vs:FULL,fs:`in vec2 U;layout(location=0)out vec4 o;uniform sampler2D src,dep;uniform vec4 br;uniform float skyB;void main(){vec2 px=view.zw;vec4 c0=texture(src,U);c0.rgb=max(c0.rgb,vec3(0.));float R=br.x*(texture(dep,U).r>4e4?skyB:1.);if(R<.6){o=c0;return;}vec3 m[8];vec3 s[8];float w[8];for(int k=0;k<8;k++){m[k]=vec3(0);s[k]=vec3(0);w[k]=0.;}int n=int(br.y);
 for(int j=0;j<n;j++){float r=sqrt((float(j)+.5)/float(n))*R,a=float(j)*2.39996;vec2 d=vec2(cos(a),sin(a))*r;vec3 c=clamp(texture(src,U+d*px).rgb,vec3(0.),vec3(6.));c=sqrt(c);float t=(atan(d.y,d.x)/6.2831853+.5)*8.;int k=int(t)%8;float g=exp(-r*r/(R*R)*1.6);float f=fract(t);int k2=(f>.5?k+1:k+7)%8;float q=abs(f-.5);m[k]+=c*g;s[k]+=c*c*g;w[k]+=g;m[k2]+=c*g*q;s[k2]+=c*c*g*q;w[k2]+=g*q;}
 vec3 A=vec3(0);float W=0.;for(int k=0;k<8;k++){if(w[k]<=0.)continue;vec3 a=(m[k]+sqrt(min(c0.rgb,vec3(6.)))*.35)/(w[k]+.35),v=abs(s[k]/w[k]-(m[k]/w[k])*(m[k]/w[k]));float e=dot(v,vec3(1.));float q=1./(1e-6+pow(e*br.z,4.));A+=a*q;W+=q;}vec3 r=max(A/W,vec3(0.));r*=r;float hot=smoothstep(1.2,3.,max(c0.r,max(c0.g,c0.b)));o=vec4(mix(c0.rgb,r,br.w*(1.-hot)),c0.a);}`};
export const SPEED={vs:FULL,fs:`in vec2 U;layout(location=0)out vec4 o;uniform sampler2D src;uniform mat4 inv,prev;uniform float amt;uniform vec3 cb0,cb1,cb2;uniform vec2 fov;void main(){vec4 c=texture(src,U);if(amt<=.001||c.a<0.){o=c;return;}vec2 q=(U*2.-1.)*fov;vec3 d=normalize(cb0*q.x+cb1*q.y-cb2);vec3 p=cam.xyz+d*min(c.a,3000.);vec4 h=prev*vec4(p,1.);vec2 u=h.xy/h.w*.5+.5;vec2 v=(U-u)*amt;float l=length(v*view.xy);v*=min(1.,view.y*.045/max(l,.001));if(l<1.){o=c;return;}vec3 a=c.rgb;float w=1.;float j=h21(gl_FragCoord.xy+fract(time)*61.)-.5;for(int i=1;i<8;i++){vec2 s=U+v*((float(i)+j)/7.-.5);vec4 t=texture(src,s);float k=t.a<0.?0.:t.a>c.a*.55-1.?1.:.15;a+=t.rgb*k;w+=k;}o=vec4(a/w,c.a);}`};
export const DOWN={vs:FULL,fs:`in vec2 U;layout(location=0)out vec4 o;uniform sampler2D src;uniform vec2 px;uniform float th;void main(){vec3 c=texture(src,U).rgb*4.;c+=texture(src,U+px*vec2(1,1)).rgb+texture(src,U+px*vec2(-1,1)).rgb+texture(src,U+px*vec2(1,-1)).rgb+texture(src,U+px*vec2(-1,-1)).rgb;c/=8.;if(th>0.){c=min(c,vec3(9.));float l=max(c.r,max(c.g,c.b));c*=smoothstep(th*.55,th*1.5,l);}o=vec4(c,1.);}`};
export const UP={vs:FULL,fs:`in vec2 U;layout(location=0)out vec4 o;uniform sampler2D src;uniform vec2 px;uniform vec3 k;void main(){vec3 c=vec3(0);c+=texture(src,U+px*vec2(-2,0)).rgb+texture(src,U+px*vec2(2,0)).rgb+texture(src,U+px*vec2(0,2)).rgb+texture(src,U+px*vec2(0,-2)).rgb;c+=2.*(texture(src,U+px*vec2(-1,1)).rgb+texture(src,U+px*vec2(1,1)).rgb+texture(src,U+px*vec2(1,-1)).rgb+texture(src,U+px*vec2(-1,-1)).rgb);o=vec4(c/12.*k,1.);}`};
export const FILM={vs:FULL,fs:`in vec2 U;layout(location=0)out vec4 o;uniform sampler2D src,blm;uniform sampler2D lut;uniform vec4 fl,fl2,lift,gain,sat,wash;uniform vec3 vig;   // wash: a light that swells till there is nothing else: its colour, how far
vec3 curve(vec3 x){x*=fl.x;return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
vec3 look(vec3 c){c=clamp(c,0.,1.)*31.;float b=floor(c.b),f=c.b-b;vec2 u=vec2((c.r+.5)/32.,0.);vec2 a=vec2(u.x,(b*32.+c.g+.5)/1024.),d=vec2(u.x,(min(b+1.,31.)*32.+c.g+.5)/1024.);return mix(texture(lut,a).rgb,texture(lut,d).rgb,f);}
void main(){float ft=floor(time*24.);vec2 wv=(vec2(h11(ft),h11(ft+7.))-.5)*fl2.x*view.zw;vec2 u=U+wv;vec2 c=u-.5;float r2=dot(c,c);vec3 a;float ca=fl2.y*r2;if(ca>0.){a.r=texture(src,u+c*ca).r;a.g=texture(src,u).g;a.b=texture(src,u-c*ca).b;}else a=texture(src,u).rgb;
 // the glow of bright things runs red into the film, as it did on the old stock
 vec3 b=texture(blm,u).rgb;a=max(a,vec3(0.))+max(b,vec3(0.))*fl.y*mix(vec3(1),vec3(1.25,.72,.55),fl2.z);a=curve(a);a=pow(a,vec3(1./2.2));a=mix(a,look(a),sat.w);a=mix(vec3(dot(a,vec3(.299,.587,.114))),a,sat.x);a=a*gain.rgb+lift.rgb*(1.-a);a*=1.-vig.x*smoothstep(vig.y,vig.z,length(c*vec2(1.,.82)));
 float g=0.;vec2 gp=gl_FragCoord.xy/fl2.w;for(int i=0;i<2;i++){float k=i==0?1.:2.1;g+=(vn(gp/k+vec2(h11(ft+float(i))*311.,h11(ft+3.)*173.))-.5)*(i==0?.62:.5);}float l=dot(a,vec3(.33));vec3 gc=vec3(g)+.35*vec3(vn(gp+ft*3.1)-.5,vn(gp+ft*5.7+40.)-.5,vn(gp+ft*7.3+80.)-.5);if(wash.w>0.){float r=length(c*vec2(1.25,1.)),q=wash.w;vec3 k=mix(wash.rgb,mix(wash.rgb,vec3(1.,.97,.86),.62),smoothstep(.45,1.15,q*1.4-r*.75));a+=a*wash.rgb*q*2.2;a=mix(a,k,smoothstep(0.,1.,clamp(q*2.1-.35-r*1.15*(1.-q),0.,1.)));}a+=gc*fl.z*(.35+1.1*sqrt(max(l,0.)))*(1.-.55*l);a=mix(a,vec3(fl.w>1.?1.:0.),fract(min(fl.w,1.999)));o=vec4(a,1.);}`};
export const COPY={vs:FULL,fs:`in vec2 U;layout(location=0)out vec4 o;uniform sampler2D src;uniform vec4 crop;void main(){o=texture(src,crop.xy+U*crop.zw);}`};
export const DEPTH={fs:`void main(){}`};
// shade of leaves: nothing but the holes between them
export const HOLES={card:`in vec2 U;flat in float C;uniform sampler2D leaf;uniform float cut;void main(){vec2 u=(vec2(mod(C,4.),floor(C/4.))+clamp(vec2(U.x,1.-U.y),.004,.996))/4.;if(texture(leaf,u).a<cut)discard;}`,tree:`in vec2 U;flat in float C;in float K;uniform sampler2D leaf;void main(){if(K<.5)return;vec2 u=(vec2(mod(C,4.),floor(C/4.))+clamp(vec2(U.x,1.-U.y),.004,.996))/4.;if(texture(leaf,u).a<.4)discard;}`};

// ---------------------------------------------------------------- fire: out of the four pipes, and under the two pads. a drop of flame seen from any side: long from the flank, a round eye of fire from straight behind
export const JET={vs:`in vec3 aP;in vec4 i0,i1,i2;out vec2 U;out vec3 P;out float K;flat out vec4 T;uniform mat4 uVP;uniform vec3 cu;
void main(){vec3 a=i0.xyz,d=i1.xyz-a;float w=i0.w;vec3 tc=normalize(cam.xyz-a);float dc=dot(d,tc);vec3 v=d-tc*dc;float L=length(v);vec3 ax=L>1e-3?v/L:cu;vec3 sd=normalize(cross(ax,tc));float t=mix(-w*1.35,L+w*1.1,aP.y*.5+.5);P=a+ax*t+sd*aP.x*w*1.45+tc*(.03+max(dc,0.)*clamp(t/max(L,w),0.,1.));U=vec2(aP.x*1.45,t/w);K=L/w;T=vec4(i1.w,i2.x,i2.y,length(d)/w);gl_Position=uVP*vec4(P,1.);}`,
fs:`in vec2 U;in vec3 P;in float K;flat in vec4 T;layout(location=0)out vec4 o;
void main(){float h=clamp(U.y/max(K,.001),0.,1.),side=clamp(K/max(T.w,.01),0.,1.);h*=smoothstep(0.,.5,K);float n=vn(vec2(U.x*2.6+T.y*7.,U.y*.9-time*(T.x<.5?11.:7.)+T.y*31.)),n2=vn(vec2(U.x*6.-T.y*5.,U.y*1.7-time*17.));
 float r=mix(.80,.05,pow(h,1.05))*(1.+.22*sin(min(h*7.,3.1416)));float y=U.y-clamp(U.y,0.,K);float f=length(vec2(U.x+(n-.5)*.5*h,y))/max(r,.03);f+=(n2-.5)*(.25+.8*h)+(n-.5)*.35;float a=smoothstep(1.08,.72,f)*smoothstep(1.02,.55,h+(n-.5)*.5)*T.z;if(a<.01)discard;
 float q=(1.-clamp(f,0.,1.))*1.15*(1.-h*.72)+(1.-h)*.16;vec3 c=mix(vec3(.93,.25,.10),vec3(1.,.56,.14),smoothstep(.06,.26,q));c=mix(c,vec3(1.,.82,.34),smoothstep(.24,.48,q));c=mix(c,vec3(1.,.97,.80),smoothstep(.48,.76,q));
 if(T.x>.5){float b=smoothstep(.46,.02,h);c=mix(c,mix(vec3(.16,.50,1.),vec3(.80,.95,1.),smoothstep(.30,.75,q)),b*.92);a*=.85;}
 c=pow(c,vec3(2.2));o=vec4(unfilm(c)*exp(-distance(P,cam.xyz)*hzN.w*.6),a);}`};

// ---------------------------------------------------------------- ink. the bikes are drawn once more as bare shape: which way each spot faces, how far off it is, which part it belongs to
export const SHAPE={vs:SOLID.vs,fs:`in vec3 P,N;in vec4 C;flat in int I;layout(location=0)out vec4 o;void main(){vec3 n=normalize(N);n/=abs(n.x)+abs(n.y)+abs(n.z);vec2 e=n.z>=0.?n.xy:(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);int k=I&15;bool liv=k==1||k==2||(k>=8&&k<=13);o=vec4(e,distance(P,cam.xyz),float(k)+1.+(liv?.5:.02+.9*dot(C.rgb,vec3(.3,.5,.2))));}`};
// then a line goes wherever one part meets another, stands before another, or turns a corner. ip: pixels to a metre one metre off, width of the line there in metres, least and most in pixels. fadeI: where the lines inside the shape thin out
export const INK={vs:`out vec2 U;void main(){U=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.);gl_Position=vec4(U*2.-1.,0.,1.);}`,
fs:`in vec2 U;layout(location=0)out vec4 o;layout(location=1)out vec4 oD;uniform sampler2D gN,gZ;uniform vec4 ip;uniform vec2 fadeI,fov,sz;uniform vec3 cb0,cb1,cb2;uniform float nearZ,lift,premul,fine,inner;
vec3 dec(vec2 e){vec3 n=vec3(e,1.-abs(e.x)-abs(e.y));if(n.z<0.)n.xy=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.);return normalize(n);}
ivec2 lim;vec4 at(vec2 p){return texelFetch(gN,clamp(ivec2(p),ivec2(0),lim),0);}float dz(vec2 p){return texelFetch(gZ,clamp(ivec2(p),ivec2(0),lim),0).r;}
vec3 pos(vec2 p,float d){vec2 q=((floor(p)+.5)/sz*2.-1.)*fov;return normalize(cb0*q.x+cb1*q.y-cb2)*d;}
float wide(float d){return clamp(ip.x*ip.y/d,ip.z,ip.w);}
// two spots belong to different parts: another kind of stuff, or the same in a clearly different colour
float other(float a,float b){float x=floor(a),y=floor(b);if(x!=y)return 1.;float u=fract(a),v=fract(b);return step(1.42,(max(u,v)+.03)/(min(u,v)+.03));}
void main(){lim=ivec2(sz)-1;vec2 c=gl_FragCoord.xy;vec4 g=at(c);float a=0.,z=1.,D=g.z;
 if(g.w<.5){ // beside the shape: the outer half of its outline
  for(int j=1;j<=3;j++)for(int i=0;i<8;i++){float t=float(i)*.7853982+float(j)*.39,l=(ip.w+.5)*float(j)/3.;vec2 p=c+vec2(cos(t),sin(t))*l;vec4 s=at(p);if(s.w>.5){float k=clamp(wide(s.z)+.75-l,0.,1.);if(k>a){a=k;D=s.z;}if(k>0.)z=min(z,dz(p));}}
 }else{z=dz(c);float R=wide(g.z),in_=smoothstep(fadeI.y,fadeI.x,g.z);vec3 n0=dec(g.xy),P0=pos(c,g.z);float kc=floor(g.w)-1.;bool glow=kc>=14.||(kc>=5.&&kc<=7.);bool cloth=kc==2.||kc==8.||kc==9.||kc==11.;float px=g.z/ip.x;
  // the contour bold, what lies within it finer; three rings, so that the line's edge comes out soft
  float Ri=max(R*inner,.8);for(int j=0;j<3;j++){float d_=float(j)-1.,l=max(Ri+d_*.7,.75),L_=max(R+d_*.7,.75),w=j==0?1.:j==1?.72:.36;if(a>=w)break;for(int i=0;i<4;i++){float t=float(i)*.7853982+float(j)*.26;vec2 r_=vec2(cos(t),sin(t)),q=r_*l;vec4 s0=at(c+q),s1=at(c-q);float e=0.;if(inner<.99&&(at(c+r_*L_).w<.5||at(c-r_*L_).w<.5))e=1.;
    if(s0.w<.5||s1.w<.5)e=1.;else if(e<.5){vec3 na=dec(s0.xy),nb=dec(s1.xy),Pa=pos(c+q,s0.z)-P0,Pb=pos(c-q,s1.z)-P0;float th=max(fine,px*l*1.1);float ga=min(abs(dot(Pa,n0)),abs(dot(Pa,na))),gb=min(abs(dot(Pb,n0)),abs(dot(Pb,nb)));
     e=max(smoothstep(th,th*1.6,max(ga,gb)),max(other(g.w,s0.w),other(g.w,s1.w))*(glow?0.:1.));
     e=max(e,smoothstep(cloth?.34:kc==1.?.975:.83,cloth?.10:kc==1.?.94:.61,dot(na,nb))*(glow?0.:1.));e*=in_;}
    a=max(a,e*w);}}
 }
 if(a<.03)discard;gl_FragDepth=clamp(z-lift*(1.-z)*(1.-z)/nearZ,0.,1.);vec3 k=vec3(.010,.009,.014);o=premul>.5?vec4(k*a,a):vec4(k,a);oD=vec4(-D,0.,0.,step(.5,a));}`};

// ---------------------------------------------------------------- the rider's own bars, hands and clocks: painted pictures, one for each angle of the steering. between two of them every point is carried along the way it goes, so that nothing jumps or doubles
export const BARS={vs:FULL,fs:`in vec2 U;layout(location=0)out vec4 o;uniform highp sampler2DArray stk,mov;uniform sampler2D ndl;uniform vec4 pk,spot,rot,dA,dB,nb;uniform vec2 scr,siz;uniform vec3 lit;
vec4 pic(vec2 p,float k){vec4 c=texture(stk,vec3(p/siz,k));return vec4(c.rgb*c.a,c.a);}
// one needle, laid over its dial and turned to where it points
vec4 hand(vec4 c,vec2 p,vec4 d,float row){vec2 q=p-d.xy;float u=q.x*cos(d.z)-q.y*sin(d.z),v=q.x*sin(d.z)+q.y*cos(d.z);if(u<nb.x+.5||u>nb.y-.5||abs(v)>nb.z-.5)return c;vec2 t=vec2((u-nb.x)*nb.w+.5,(v+nb.z)*nb.w+.5+row*(nb.z*2.*nb.w+1.))/vec2(textureSize(ndl,0));vec4 n=texture(ndl,t);return vec4(mix(c.rgb,n.rgb*c.a,n.a),c.a);}
void main(){vec2 s=vec2(U.x,1.-U.y)*scr-spot.xy;s=vec2(s.x*rot.x+s.y*rot.y,-s.x*rot.y+s.y*rot.x)/spot.z;vec2 p=s+vec2(siz.x*.5,siz.y);if(p.y<-2.){o=vec4(0);return;}p=clamp(p,vec2(.5),siz-.5);
 vec2 f=(texture(mov,vec3(p/siz,pk.x)).xy-128./255.)*2.*pk.w;vec4 c=mix(pic(p-pk.z*f,pk.x),pic(p+(1.-pk.z)*f,pk.y),pk.z);c=hand(hand(c,p,dA,0.),p,dB,1.);
 vec3 a=c.rgb/max(c.a,.004);float top=max(a.r,max(a.g,a.b));
 // what shines of itself: figures, marks and needles on the dials, and the lamps between them
 vec2 mid=(dA.xy+dB.xy)*.5,e=normalize(dB.xy-dA.xy),l=vec2(dot(p-mid,e),dot(p-mid,vec2(-e.y,e.x)));float on=max(max(smoothstep(62.,59.,distance(p,dA.xy)),smoothstep(62.,59.,distance(p,dB.xy))),smoothstep(44.,34.,abs(l.x))*smoothstep(-74.,-62.,l.y)*smoothstep(50.,40.,l.y))*smoothstep(.16,.62,top)*smoothstep(1.02,.90,a.b/max(a.r,.01));
 float night=1.-clamp(dot(lit,vec3(.3,.5,.2)),0.,1.);vec3 r=unfilm(pow(a,vec3(2.2)));r*=mix(lit,vec3(1.+.55*night),on);o=vec4(r*c.a,c.a);}`};

// ---------------------------------------------------------------- the white wall. its stone comes from the photographs, laid on by where a point lies in the drawing: x and y in the drawing's pixels, z in metres out
export const WALL={vs:`in vec3 aP;in vec4 aN;in vec4 i0,i1,i2,i3;out vec3 P,N,O,Nl;out float G;flat out vec4 T;uniform mat4 uVP;void main(){vec4 q=vec4(aP,1.);P=vec3(dot(i0,q),dot(i1,q),dot(i2,q));Nl=aN.xyz;G=aN.w;N=vec3(dot(i0.xyz,aN.xyz),dot(i1.xyz,aN.xyz),dot(i2.xyz,aN.xyz));O=aP;T=i3;gl_Position=uVP*vec4(P,1.);}`,
fs:LIT+`in vec3 P,N,O,Nl;in float G;flat in vec4 T;layout(location=0)out vec4 o;uniform sampler2D wf,wr;const float K=.2288;
vec3 ph(vec2 p){return texture(wf,vec2(p.x/1940.,p.y/1900.)).rgb*1.25;}
vec3 rest(vec2 p){return texture(wr,p).rgb*1.25;}
void main(){vec3 n=normalize(N),nl=normalize(Nl);float x=O.x/K+970.,y=1875.-O.y/K,z=O.z,dist=distance(P,cam.xyz);float side=step(.75,abs(nl.x)),front=step(.35,nl.z)*(1.-side),arch=step(118.,y)*step(y,905.),fp=max(length(dFdx(O)),length(dFdy(O)))/K;
 vec3 t=vec3(.93);float ao=1.;
 if(T.x>.5){t=nl.z>.5?ph(vec2(x,y)):vec3(.62);}
 else{
  if(front>.5&&z>=19.)t=ph(vec2(x,y));
  else if(side>.5&&z>=26.4)t=min(ph(vec2(x+sign(-nl.x)*abs(54.-z)/K*.55,y)),vec3(1.02));
  else if(nl.z>.6&&z<3.&&arch>.5){float v=clamp(((2068.+(y-2068.)*.9615)-150.)/755.,0.,1.),xm=mod(x,1940.);if(xm<540.)t=rest(vec2((257.+clamp((xm-295.)/235.,0.,1.)*382.)/1024.,v));else{vec2 b=xm<1000.?vec2(805.,958.):xm<1270.?vec2(1048.,1212.):xm<1520.?vec2(1332.,1468.):xm<1760.?vec2(1578.,1712.):vec2(1812.,1962.);float w=(xm>1270.&&xm<1760.)?2.:3.;float u=clamp((xm-b.x)/(b.y-b.x),0.,1.)*w;t=rest(vec2((1.+fract(u*.5)*254.)/1024.,v));}}
  else if(side>.5&&arch>.5)t=rest(vec2((641.+clamp(z/26.,0.,1.)*370.)/1024.,fract((y-118.)/468.)));
  else if(side<.5&&front<.5&&z<26.4&&y>118.&&y<330.){float r=676./(676.+27.-z);t=ph(vec2(424.+(x-424.)*r,2068.+(y-2068.)*r))*1.25;}
  // glass deep inside the colonnades
  if(G>.5&&z<19.){vec2 m=abs(vec2(mod(x,8.)-4.,mod(y,13.)-6.));t=(m.x<.6||m.y<.6)&&fp<1.2?vec3(.42):vec3(.055,.075,.105);}
  ao=mix(.42,1.,smoothstep(-10.,25.,z))*mix(.62,1.,smoothstep(0.,26.,O.y));if(nl.y<-.5)ao*=.62;}
 t=mix(t,vec3(dot(t,vec3(.333))),.35);
 // the photograph ends above the ground: the lowest storey is laid here, in great rough blocks
 {float hy=O.y,bs=T.x>.5?0.:smoothstep(27.6,27.2,hy)*step(27.,z)*(1.-step(.75,abs(nl.y)));if(bs>0.){float uu=side>.5?z:O.x,cy=hy/3.05,c=floor(cy),fx=uu/6.1+.5*mod(c,2.),b=floor(fx);vec2 q=vec2(fract(fx),fract(cy)),e=min(q,1.-q)*vec2(6.1,3.05);float m=min(e.x,e.y),fw=fp*K;float g=1.-smoothstep(.06-fw*.5,.16+fw*1.2,m),lt=(smoothstep(.45,.12,e.y)*step(.5,q.y)-smoothstep(.45,.12,e.y)*step(q.y,.5))*(1.-g);
  vec3 w=vec3(.90,.89,.87)*(.93+.13*h21(vec2(b,c+7.)))*(1.+.10*(fbm(vec2(uu*1.3,hy*1.5))-.5)*smoothstep(1.4,.3,fp*2.))*(1.+.10*lt*smoothstep(.5,.1,fw))*(1.-.46*g*smoothstep(1.6,.2,fw))*(1.-.18*smoothstep(3.6,0.,hy));t=mix(t,w,bs);ao=mix(ao,.92,bs*.6);}}
 // courses, joints, weather and grain: what the photograph is too small to show from this near
 float u=side>.5?z/K:x,near=smoothstep(2.4,.5,fp),co=floor(y/9.6),fy=fract(y/9.6),jx=u/23.+.5*mod(co,2.),fj=fract(jx),solid=smoothstep(.45,.8,dot(t,vec3(.333)));float li=smoothstep(.16,.03,min(fy,1.-fy)),jo=smoothstep(.05,.01,min(fj,1.-fj));
 t*=1.-.13*max(li,jo)*near*solid;t*=1.+(.12*(vn(vec2(u/5.,y/4.))-.5)+.11*(vn(vec2(u/1.3,y/1.1))-.5)+.13*(h21(vec2(floor(jx),co))-.5))*near*solid;float vn2=smoothstep(.55,.0,fp);t*=1.+.10*(vn(vec2(u*2.6,y*2.4))-.5)*vn2+.08*(vn(vec2(u*9.,y*8.))-.5)*vn2;t*=1.+.15*(fbm(vec2(u/90.+T.y*7.3,y/210.))-.5)-.10*smoothstep(.55,.85,vn(vec2(u/6.5,y/110.+T.y)));
 t=mix(t,pow(max(t,vec3(1e-3)),vec3(.8)),step(dot(t,vec3(.333)),1.));
 float sh=sunAt(P,n),L=clamp(dot(n,sun.xyz),0.,1.)*sh;vec3 c=t*vec3(.90,.885,.85)*(vec3(1.03,.95,.83)*L*1.02+max(ao,.22)*vec3(.68,.72,.77)*(.55+.45*sh));
 c=gloom(unfilm(min(c,vec3(1.))));c+=t*lampsAt(P,n)*.6;c=air(c,P);o=vec4(c,dist);}`};
