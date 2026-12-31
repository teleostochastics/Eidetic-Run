// The ship that comes for one at the end (assets/ship*, made from the supplied model by bake/ship.py): its parts and how they move, its enamel, its ink lines, the fire under its engines. The finish is that of the package it came in, brought over from there, and set in the storm's light
import {mmul,trs,m3,m3v,add,mix,clamp,bend} from './gl.js';
const GRAIN=`float hash3(vec3 v){v=fract(v*vec3(.1031,.11369,.13787));v+=dot(v,v.yzx+19.19);return fract((v.x+v.y)*v.z);}
float grain(vec3 p){vec3 g=floor(p),f=fract(p);f=f*f*(3.-2.*f);const vec3 X=vec3(1,0,0),Y=vec3(0,1,0),Z=vec3(0,0,1);return mix(mix(mix(hash3(g),hash3(g+X),f.x),mix(hash3(g+Y),hash3(g+X+Y),f.x),f.y),mix(mix(hash3(g+Z),hash3(g+X+Z),f.x),mix(hash3(g+Y+Z),hash3(g+X+Y+Z),f.x),f.y),f.z);}
float sat(float x){return clamp(x,0.,1.);}
`;
// aM: pigment, and which material (1 enamel, 2 glass, 3 8 9 10 lamps, 4 dull, 5 11 the lit hold, 12 what is by its door). aU: r shade in the corners, g how much sky it sees, b which plate, a how near a lamp. inn: it is a part of the hold
export const SHIP={vs:`in vec3 aP;in vec4 aN,aM,aU;out vec3 P,N,O;out vec4 M,L;uniform mat4 uVP,uM,uB;void main(){vec4 q=uM*vec4(aP,1.);P=q.xyz;N=mat3(uM)*aN.xyz;O=aP;M=aM;L=aU;gl_Position=uVP*(uB*q);}`,
fs:GRAIN+`in vec3 P,N,O;in vec4 M,L;layout(location=0)out vec4 o;uniform mat3 cb;uniform vec3 upS;uniform vec4 inn;
void main(){vec3 V=normalize((cam.xyz-P)*cb),n=normalize(N*cb);n*=dot(n,V)<0.?-1.:1.;vec3 up=normalize(upS*cb),base=M.rgb*255.;int layer=int(M.a*255.+.5);float dist=distance(P,cam.xyz);
 vec3 c;bool lamp=layer==3||layer==8||layer==9||layer==10;
 if(lamp)c=base*(layer==8?vec3(1.32):vec3(1.09,1.19,1.19))+vec3(16,11,6);
 else{vec3 key=normalize(vec3(-.91,.82,.64)+.52*up);float sky=L.y,ao=L.x,dotUp=dot(n,up),facing=sat(dot(n,V)),nl=sat(dot(n,key)),edge=pow(1.-facing,3.);
  float ambient=.691+.139*dotUp+.059*n.y-.036*n.x+.096*facing,light=.25+.75*sky,sunlight=nl*(.12+.23*light)+.063*light*smoothstep(.05,.38,nl),variation=(L.z-.5)*.0625;
  float wear=(grain(1.73*O)-.5)*.061+(grain(O*vec3(9.,7.,2.8))-.5)*.069+(grain(O*vec3(53.,49.,17.))-.5)*.038*smoothstep(260.,60.,dist),tone=ambient+sunlight+variation+wear;
  c=base*tone*mix(vec3(.90,.883,1.),vec3(.988,.995,.957),sat(.134+.213*dotUp+nl*light));vec3 R=reflect(-V,n);float ry=dot(R,up)+dot(vec3(.011,.048,-.011),O);
  float plate=smoothstep(-.03,.1,ry)*(.75+.25*R.x)*23.+smoothstep(.54,.74,ry)*(1.-smoothstep(.84,.91,ry))*29.+smoothstep(-.52,-.34,ry)*(1.-smoothstep(-.12,-.03,ry))*15.;
  vec3 h=vec3(.79,.89,1.)*(plate*(layer==1?1.:layer==4?.36:.235));float glint=pow(sat(dot(R,key)),24.)*71.*light,rim=pow(sat(dot(n,normalize(vec3(1.,.66,-.34)))),7.)*41.;
  h+=vec3(1.,.94,.84)*(glint+rim+edge*(20.+42.*sat(dotUp+.35)));h+=vec3(.8,.85,1.)*pow(sat(-.59*n.y+.7*n.x+.1*facing),6.)*18.;c+=h*(layer==4?.30:1.);
  if(layer==2){vec3 e=normalize(cam.xyz-P);float g=O.x+.71*O.y-.31*O.z+1.45*e.x+.46*e.z,k=abs(fract(g*.417)-.44),streak=(1.-smoothstep(.053,.063,k))*.53+(1.-smoothstep(.01,.019,abs(k-.103)))*.34,v=sat(.48+.45*dotUp+.18*n.y+.244*(O.y-.862)-.148*n.x);c=mix(vec3(11,21,35),vec3(69,103,134),v*v)+vec3(.79,.93,1.)*((16.+69.*streak)*v+19.*streak+glint*.48+38.*edge+9.*smoothstep(-.03,.1,ry));}
  c*=1.-vec3(.53,.54,.49)*ao;
  if(layer==5||layer==11){float nearLamp=layer==11?L.w:1.,ceiling=sat(1.4-abs(O.y+.88))*(.4+min(abs(O.x)*.38,.6)),k=(.65+ceiling*.63+.13*cos(O.z*4.))*nearLamp;c=mix(c,base*vec3(1.15,.93,.65)*(1.-.58*ao)+vec3(58,31,9)*(1.-.72*ao),min(1.,k));c+=vec3(30,19,4)*(k*k)+vec3(21,12,5)*nearLamp;if(layer==5)c+=vec3(19,13,2);}
  if(layer==12)c=c*vec3(1.,.81,.64)+vec3(93,43,9)*(1.-ao);
  c=mix(c,vec3(17.,17.,23.),(1.-smoothstep(.015,.123,facing))*.64);}
 if(storm>.5&&!lamp)c+=(1.-c/255.)*vec3(26,31,46)*(.35+.65*sat(-dot(n,up)*.6+.5))*(1.-inn.x);vec3 y=unfilm(pow(clamp(c/255.,0.,1.),vec3(2.2)));
 // the storm: cold and low, all of it lit up by a stroke; its own lamps and its lit hold stay as they are
 float own=lamp?1.:max(inn.x,layer==5||layer==11||layer==12?.9:0.);if(storm>.5)y*=mix(vec3(.92,1.02,1.22)+flash*vec3(.42,.47,.55),vec3(1.),own);if(lamp)y*=1.9;y*=1.+inn.y*(lamp?7.:2.4);o=vec4(y,dist);}`};
// a line keeps its breadth on the screen, but for far off, where there would be too many of them
export const SHIPINK={vs:`in vec3 aP;in vec4 i0,i1,i2;out vec3 C;out float Z;uniform mat4 uVP,uM,uB;uniform vec4 pxw;void main(){vec4 a=uB*(uM*vec4(i0.xyz,1.)),b=uB*(uM*vec4(i1.xyz,1.));vec4 p=uVP*a,q=uVP*b;float e=.06;if(p.w<e&&q.w<e){gl_Position=vec4(2.,2.,2.,1.);return;}if(p.w<e)p=mix(p,q,(e-p.w)/(q.w-p.w));else if(q.w<e)q=mix(q,p,(e-q.w)/(p.w-q.w));
 vec2 s=(q.xy/q.w-p.xy/p.w)*pxw.xy;float l=length(s);s=l>1e-4?s/l:vec2(1.,0.);vec4 r=aP.x>0.?q:p;float w=pxw.z*clamp(130./max(r.w,1.),.34,1.25);r.xy+=(s*aP.x*.5+vec2(-s.y,s.x)*aP.y)*w/pxw.xy*r.w;r.z-=.00045*r.w*min(1.,20./r.w)+.00002*r.w;C=i2.rgb;Z=r.w;gl_Position=r;}`,
fs:`in vec3 C;in float Z;layout(location=0)out vec4 o;uniform vec4 inn;void main(){vec3 y=unfilm(pow(C,vec3(2.2)));if(storm>.5)y*=mix(vec3(.80,.90,1.10)+flash*vec3(.42,.47,.55),vec3(1.),inn.x);o=vec4(y,Z);}`};
// the fire: a box one looks through; how thick it burns along every line of sight. kind.x: 0 the pods' blue and yellow, 1 the great drive
export const SHIPJET={vs:`in vec3 aP;out vec3 P,W;uniform mat4 uVP,uM,uB;void main(){P=vec3(aP.x*.61,aP.y*1.19-1.19,aP.z*.61);vec4 q=uM*vec4(P,1.);W=q.xyz;gl_Position=uVP*(uB*q);}`,
fs:GRAIN+`in vec3 P,W;layout(location=0)out vec4 o;uniform mat3 iM;uniform vec4 kind;
void main(){vec3 ray=normalize(iM*(W-cam.xyz)),ex=(mix(vec3(-.61,-2.38,-.61),vec3(.61,.0,.61),step(vec3(0),ray))-P)/mix(ray,vec3(1e-6),lessThan(abs(ray),vec3(1e-6)));ex=mix(ex,vec3(1.e6),lessThan(abs(ray),vec3(1e-5)));float D=max(0.,min(ex.x,min(ex.y,ex.z))),E=0.,t=floor(time*24.)/24.;vec3 rgb=vec3(0);
 for(int i=0;i<14;i++){vec3 p=P+ray*D*((float(i)+.5)/14.);float h=-p.y/2.38,r=length(p.xz)/.50,w=(grain(vec3(p.xz*7.,2.1*h-2.9*t))-.5)+.53*(grain(vec3(p.xz*18.,3.1*h-5.1*t))-.5),q=r/(.105+(1.-h)*(.91+w*.89+.062*sin(h*20.+w-21.*t))),d=(1.-smoothstep(.14,1.16,q))*(1.-smoothstep(.02,1.,h+w*.32))*(1.-smoothstep(.91,1.02,r-.22*h)),hot=1.-smoothstep(.02,.82,q*.52+h*.7+w*.2);
  vec3 l=mix(vec3(255,88,28),vec3(255,245,182),hot);l=mix(l,vec3(82,181,255),(1.-smoothstep(.006,.3+kind.x*.5,h))*.96);l=mix(l,vec3(255),1.-smoothstep(.08,.51,h+q*.45));rgb+=l*d;E+=d;}
 float a=1.-exp(-E*D*.44);if(a<.004)discard;vec3 c=rgb/max(E,1e-4)/255.;o=vec4(unfilm(pow(c,vec3(2.2)))*1.8,a*kind.y);}`};
export async function shipArt(E){if(E.shipA)return;const gl=E.gl,g=gl.g,B='ship',[J,v,i,l]=await Promise.all([E.file(B+'.json').then(r=>r.json()),...['_v','_i','_l'].map(n=>E.file(B+n+'.bin').then(r=>r.arrayBuffer()))]);
  const vb=gl.buf(new Uint8Array(v)),ib=gl.buf(new Uint32Array(i),g.ELEMENT_ARRAY_BUFFER),lb=gl.buf(new Uint8Array(l)),box=[],bi=[];for(const[a,b,c]of[[0,1,2],[1,2,0],[2,0,1]])for(const s of[-1,1]){const k=box.length/3;for(const[p,q]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const w=[0,0,0];w[a]=s;w[b]=p*s;w[c]=q;box.push(...w)}bi.push(k,k+1,k+2,k,k+2,k+3)}
  E.shipA={J,v:gl.vao([[vb,[[0,3,g.FLOAT,false,24,0],[1,4,g.BYTE,true,24,12],[3,4,g.UNSIGNED_BYTE,true,24,16],[2,4,g.UNSIGNED_BYTE,true,24,20]]]],ib),lb,lv:gl.vao([[E.quadV,[[0,3,g.FLOAT,false,12,0]]],[lb,[[4,3,g.FLOAT,false,28,0,1],[5,3,g.FLOAT,false,28,12,1],[6,4,g.UNSIGNED_BYTE,true,28,24,1]]]],E.quadI),jv:gl.vao([[gl.buf(new Float32Array(box)),[[0,3,g.FLOAT,false,12,0]]]],gl.buf(new Uint16Array(bi),g.ELEMENT_ARRAY_BUFFER)),jn:bi.length}}
const quat=([x,y,z,w])=>[1-2*(y*y+z*z),2*(x*y+z*w),2*(x*z-y*w),2*(x*y-z*w),1-2*(x*x+z*z),2*(y*z+x*w),2*(x*z+y*w),2*(y*z-x*w),1-2*(x*x+y*y)];
export const SIZE=3.4;      // metres to one of the model's own
export class Ship{
  constructor(E){this.E=E;this.p=[0,0,0];this.m=[1,0,0,0,1,0,0,0,1];this.ramp=0;this.tilt=0;this.fire=1;this.drive=1;this.size=SIZE}
  // a place on the ship, in its own measures, out in the world
  at(v){return add(this.p,m3v(this.m,v.map(x=>x*this.size)))}
  parts(){const J=this.E.shipA.J,loc=J.parts.map(p=>({t:p.t,q:p.q}));for(const[n,u]of[['CargoRamp',this.ramp],['VTOLTilt',this.tilt]])for(const k of J.clips[n].tracks){const x=clamp(u,0,1)*32,i=Math.min(31,Math.floor(x)),f=x-i,a=k.v[i],b=k.v[i+1];let v=a.map((q,j)=>mix(q,b[j],f));if(k.what==='r'){const l=Math.hypot(...v);v=v.map(q=>q/l);loc[k.part].q=v}else loc[k.part].t=v}
    const root=trs(this.p,this.m,this.size),W=[];J.parts.forEach((p,i)=>{W[i]=mmul(p.up<0?root:W[p.up],trs(loc[i].t,quat(loc[i].q)))});return this.W=W}
  // where the world is bent it goes down with it, all of a piece
  tipped(D=bend.now){const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];if(!D)return I;const p=this.p,x=bend.x(D,p[0],p[2]);if(x<=0)return I;const q=Math.min(x,D.cap),a=-Math.atan(x<D.cap?bend.slope(D,q):0)*.85,c=Math.cos(a),n=Math.sin(a),[tx,tz]=D.t,R=[1+(c-1)*tx*tx,n*tx,(c-1)*tx*tz,-n*tx,c,-n*tz,(c-1)*tx*tz,n*tz,1+(c-1)*tz*tz],v=m3v(R,p),y=p[1]-bend.down(D,q);return[R[0],R[1],R[2],0,R[3],R[4],R[5],0,R[6],R[7],R[8],0,p[0]-v[0],y-v[1],p[2]-v[2],1]}
  draw(E,VP,lit,cb){const A=E.shipA;if(!A)return;const g=E.gl.g,W=this.parts(),J=A.J,inn=n=>[/^Cargo/.test(n)?.96:/^(Ramp|DoorF)/.test(n)?.55:0,/^(Cargo|DoorF)/.test(n)?this.surge||0:0,0,0];g.disable(g.CULL_FACE);const uB=this.tipped();E.gl.use(E.P.ship,{uVP:VP,uB,cb,upS:[this.m[3],this.m[4],this.m[5]]});g.bindVertexArray(A.v);J.parts.forEach((p,i)=>{if(!p.tri)return;E.gl.set({uM:W[i],inn:inn(p.name)});g.drawElements(g.TRIANGLES,p.tri[1],g.UNSIGNED_INT,p.tri[0]*4);E.st.tri+=p.tri[1]/3;E.st.calls++});
    E.gl.use(E.P.shipInk,{uVP:VP,uB,pxw:[E.iw/2,E.ih/2,1.35*Math.max(1,E.ih/900),0]});g.bindVertexArray(A.lv);g.bindBuffer(g.ARRAY_BUFFER,A.lb);J.parts.forEach((p,i)=>{if(!p.ink)return;E.gl.set({uM:W[i],inn:inn(p.name)});const o=p.ink[0]*28;g.vertexAttribPointer(4,3,g.FLOAT,false,28,o);g.vertexAttribPointer(5,3,g.FLOAT,false,28,o+12);g.vertexAttribPointer(6,4,g.UNSIGNED_BYTE,true,28,o+24);g.drawElementsInstanced(g.TRIANGLES,6,g.UNSIGNED_SHORT,0,p.ink[1]);E.st.calls++})}
  late(E,VP){const A=E.shipA;if(!A||!this.W)return;const g=E.gl.g,W=this.W,J=A.J,n=k=>J.parts.findIndex(p=>p.name===k),L=[];if(this.fire>.02)for(const k of['Plume_Port','Plume_Starboard'])L.push([mmul(W[n(k)],trs([0,0,0],[1,0,0,0,1,0,0,0,1],[1.15,1.5*(.35+.65*this.fire),1.15])),0]);
    // the great drive's flame, straight back
    if(this.drive>.02)L.push([mmul(W[n('Drive')],trs([0,1.03,11.05],[1,0,0,0,0,-1,0,1,0],[2.5,3.6*this.drive,2.5])),1]);
    g.enable(g.CULL_FACE);g.cullFace(g.BACK);g.blendFuncSeparate(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA,g.ZERO,g.ONE);E.gl.use(E.P.shipJet,{uVP:VP,uB:this.tipped()});g.bindVertexArray(A.jv);for(const[m,k]of L){const d=[0,4,8].map(i=>m[i]**2+m[i+1]**2+m[i+2]**2),iM=[];for(let r=0;r<3;r++)for(let c=0;c<3;c++)iM[r*3+c]=m[c*4+r]/d[c];E.gl.set({uM:m,iM,kind:[k,1,0,0]});g.drawElements(g.TRIANGLES,A.jn,g.UNSIGNED_SHORT,0)}g.disable(g.CULL_FACE)}
  glows(){if(!this.W)return[];const J=this.E.shipA.J,g=(k,v)=>{const m=this.W[J.parts.findIndex(p=>p.name===k)];return[0,1,2].map(i=>m[i]*v[0]+m[4+i]*v[1]+m[8+i]*v[2]+m[12+i])},S=this.size,o=[[...g('Drive',[0,1.03,11.05]),2.3*S*(.5+.6*this.drive),.16,.40,1.,.8*this.drive]];for(const s of[-1,1])for(const y of[.68,1.312])o.push([...g('Drive',[s*1.636,y,10.56]),.8*S,1.,.32,.05,.5]);for(const k of['Nacelle_Port','Nacelle_Starboard'])o.push([...g(k,[0,-1.7,0]),1.5*S,.17,.55,1.,.6*this.fire]);if(this.ramp>.15)o.push([...g('CargoHold',[0,-1.23,8.49]),3.2*S,1.,.34,.06,.28*this.ramp]);
    // these are bent once more as they are drawn: so much is taken off beforehand
    const D=this.world;if(D){const B=this.tipped(D);for(const v of o){const[a,b,c]=v;for(let i=0;i<3;i++)v[i]=B[i]*a+B[4+i]*b+B[8+i]*c+B[12+i];const x=bend.x(D,v[0],v[2]);if(x>0)v[1]+=bend.down(D,Math.min(x,D.cap))}}return o}
}
