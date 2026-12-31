// The way through a level: laid out like a drive (so many metres, so many degrees), draped over the land, then built up with jumps
import {clamp,mix,sst} from './gl.js';
const h2=(x,y)=>{let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
export const vn=(x,y)=>{const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);const a=h2(i,j),b=h2(i+1,j),c=h2(i,j+1),d=h2(i+1,j+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v};
export const fbm=(x,y,o=4)=>{let s=0,a=.5,t=0;for(let i=0;i<o;i++){s+=a*vn(x,y);t+=a;x=x*2.03+17.1;y=y*2.03+9.7;a*=.5}return s/t};
export const ridge=(x,y,o=4)=>{let s=0,a=.5,t=0;for(let i=0;i<o;i++){s+=a*(1-Math.abs(vn(x,y)*2-1));t+=a;x=x*2.03+17.1;y=y*2.03+9.7;a*=.5}return s/t};
const Q=.25;   // jumps are kept every quarter metre
export class Track{
  constructor(L){this.L=L;const K=[],W=[],S=[];this.marks={};this.loops=[];this.gaps=[];let at=0;
    if(L.line)this.curve(L);else{for(const seg of L.path){const[n,deg=0,o={}]=seg,k=deg*Math.PI/180/n;if(o.mark)this.marks[o.mark]=at;for(let i=0;i<n;i++){K.push(k);W.push(o.w||L.half||4.2)}at+=n}}
    const soft=(a,r)=>{const o=new Float64Array(a.length);let s=0;const g=i=>a[clamp(i,0,a.length-1)];for(let i=-r;i<=r;i++)s+=g(i);for(let i=0;i<a.length;i++){o[i]=s/(2*r+1);s+=g(i+r+1)-g(i-r)}return o};
    let n;if(L.line){n=this.n=this.X.length;this.K=soft(this.K,5);this.W=soft(this.W,10)}else{const k=soft(soft(K,9),9);n=this.n=k.length;this.K=k;this.W=soft(W,8);this.X=new Float64Array(n);this.Z=new Float64Array(n);this.Y=new Float64Array(n);let[x,z,yaw]=L.start;yaw*=Math.PI/180;for(let i=0;i<n;i++){this.X[i]=x;this.Z[i]=z;this.Y[i]=yaw;yaw+=k[i];x+=Math.sin(yaw);z-=Math.cos(yaw)}}
    L.laid?.(this);   // a level whose land follows the way has it here
    // height: the land's own, smoothed; over a gap the deck runs straight from edge to edge
    this.D=new Float32Array(n);const e=new Float64Array(n);for(let i=0;i<n;i++)e[i]=L.ground(this.X[i],this.Z[i],i);let E=soft(soft(e,L.drape||14),L.drape||14);if(L.elev)E=E.map((v,i)=>L.elev(i,v,this));
    this.decks=(L.decks||[]).map(d=>({...d,a:this.at(d.a),b:this.at(d.b)}));for(const d of this.decks){const a=Math.max(0,d.a),b=Math.min(n-1,d.b),h0=E[a]+(d.h0||0),h1=E[b]+(d.h1||0);for(let i=a;i<=b;i++){const t=(i-a)/Math.max(1,b-a);E[i]=mix(h0,h1,t)+(d.rise||0)*4*t*(1-t);this.D[i]=1}}
    this.E=L.line?this.level(soft(E,2),E):soft(E,4);this.F=new Float32Array(Math.ceil(n/Q)+8);this.jumps=[];for(const f of L.feats||[])this.feature(f);this.len=n-1;
    this.cell=new Map();for(let i=0;i<n;i+=2){const c=Math.floor(this.X[i]/32)+','+Math.floor(this.Z[i]/32);let l=this.cell.get(c);if(!l)this.cell.set(c,l=[]);l.push(i)}
    let r=0;this.min=[1e9,1e9];this.max=[-1e9,-1e9];for(let i=0;i<n;i++){this.min[0]=Math.min(this.min[0],this.X[i]);this.max[0]=Math.max(this.max[0],this.X[i]);this.min[1]=Math.min(this.min[1],this.Z[i]);this.max[1]=Math.max(this.max[1],this.Z[i])}if(L.run)this.carve(soft)}
  // the run: through every bend the way is a trough, its outer side going up like the wall of a toboggan run, the steeper the tighter the bend; and it does not end at the edge, the land goes on up from there, as bare rock or as a hill. on the inside a lower mound. on the straights all of it is level
  carve(soft){const n=this.n,R=this.L.run,k=soft(this.K,10),q=new Float64Array(n),from=this.at(R.from);for(let i=0;i<n;i++){let a=Math.pow(clamp((Math.abs(k[i])-1/R.wide)/(1/R.tight-1/R.wide),0,1),.75)*R.steep*Math.sign(k[i]);for(const l of this.loops)a*=sst(34,84,Math.abs(i-l.s));q[i]=a*sst(from,from+40,i)}
    this.Bk=soft(soft(q,17),12);const rk=new Float64Array(n),ex=new Float64Array(n),hi=new Float64Array(n);let j=-1,on=0;const h=(a,b)=>{const v=Math.sin(a*91.7+b*47.3+3.1)*43758.5453;return v-Math.floor(v)};this.bends=[];
    for(let i=0;i<n;i++){const g=Math.abs(this.Bk[i])>.05?Math.sign(this.Bk[i]):0;if(g!==on){on=g;if(g){j++;this.bends.push({a:i,b:i,g,k:j})}}if(g)this.bends[j].b=i;const b=Math.max(0,j),r=[1,0,1,0,0,1,0][b%7];rk[i]=r;ex[i]=r?9+9*h(b,1):5+6*h(b,2);hi[i]=2.5+5.5*h(b,3)}this.rk=soft(rk,12);this.ex=soft(ex,12);this.hi=soft(hi,12)}
  // what the run adds to the ground at a place beside or on the way
  lane(s,d){if(!this.Bk)return 0;const b=this.val(this.Bk,s),m=Math.abs(b);if(m<.004)return 0;const w=this.val(this.W,s),x=-d*Math.sign(b),W=2*w+1.5,P=u=>W*m*(.06*u+.94*Math.pow(u,2.85)/2.85);
    if(x<=w){if(x>-w-3)return P(clamp((x+w+1.5)/W,0,1));const ix=-x-w-3,hi=this.val(this.hi,s)*Math.min(1,m/.5)*(.75+.5*vn(s*.06,3));return hi*sst(0,hi+2.5,ix)*(1-sst(9,22,ix))}
    const o=x-w,rk=this.val(this.rk,s),e=this.val(this.ex,s)*Math.min(1,m/.5)*(.72+.56*vn(s*.045,8)),up=mix(m*1.05+.35,3.4,rk*sst(.4,2,o)),jag=rk*((vn(s*.21,o*.24)-.5)*4.2+(vn(s*.6,o*.5+4)-.5)*1.4)*sst(1,5,o);return Math.max(0,(P(1)+e*(1-Math.exp(-o*up/Math.max(e,.1)))+jag*Math.min(1,m))*(1-sst(9+5*vn(s*.03,5),31,o)))}
  // how much of that stands beyond the edges, where one is turned back
  guard(s,d){const w=this.val(this.W,s);if(Math.abs(d)<=w)return 0;const b=this.val(this.Bk,s);return -d*Math.sign(b)>0?Math.max(0,this.lane(s,d)-this.lane(s,w*Math.sign(d))):this.lane(s,d)}
  // how bare the ground is beside the run: 1 rock, 0 grass; nothing where there is no run
  bare(s,d){if(!this.Bk)return null;const b=this.val(this.Bk,s),m=Math.abs(b);if(m<.05)return null;const w=this.val(this.W,s),o=-d*Math.sign(b)-w;if(o<0)return o>-2*w-26?0:null;if(o>31)return null;const r=this.val(this.rk,s),e=this.val(this.ex,s);return sst(.35,.65,r)*sst(1.1,2.6,o)*(1-sst(e/3.4+3,e/3.4+6.5,o))*sst(.25,.6,m)}
  // which way one is tilted there: to the right is more
  tilt(s,d){return this.Bk&&Math.abs(this.val(this.Bk,s))>.004?-Math.atan((this.lane(s,d+.5)-this.lane(s,d-.5))):0}
  // a way drawn through points [s, u, options] of the level's own plane, a point for every metre of it
  curve(L){const X=[],Z=[],Y=[],W=[];const runs=[[]];for(const p of L.line){runs[runs.length-1].push(p);if(p[2]?.loop)runs.push([[p[0]+.6,p[1]+(p[2].shift??15),{...(p[2].then||{})}]])}
    runs.forEach((R,q)=>{const P=R.map(p=>L.spot(p[0],p[1])),n=P.length,g=i=>i<0?[2*P[0][0]-P[1][0],2*P[0][1]-P[1][1]]:i>=n?[2*P[n-1][0]-P[n-2][0],2*P[n-1][1]-P[n-2][1]]:P[i];const D=[],T=[];
      for(let i=0;i<n-1;i++){const a=g(i-1),b=g(i),c=g(i+1),d=g(i+2),t=(p,q)=>Math.max(.01,Math.pow(Math.hypot(q[0]-p[0],q[1]-p[1]),.5)),t1=t(a,b),t2=t1+t(b,c),t3=t2+t(c,d),m=Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])*2)+2;for(let k=0;k<m;k++){const u=t1+(t2-t1)*k/m,L2=(p,q,a,b)=>[(p[0]*(b-u)+q[0]*(u-a))/(b-a),(p[1]*(b-u)+q[1]*(u-a))/(b-a)],A1=L2(a,b,0,t1),A2=L2(b,c,t1,t2),A3=L2(c,d,t2,t3),B1=L2(A1,A2,0,t2),B2=L2(A2,A3,t1,t3);D.push(L2(B1,B2,t1,t2));T.push(i)}}D.push(P[n-1]);T.push(n-1);
      // corners eased, then paced out in even metres
      let Q=D;for(let k=0;k<(L.ease??2);k++){const r=16,o=[];for(let i=0;i<Q.length;i++){const e=Math.min(r,i,Q.length-1-i);let x=0,z=0;for(let j=-e;j<=e;j++){x+=Q[i+j][0];z+=Q[i+j][1]}o.push([x/(2*e+1),z/(2*e+1)])}Q=o}
      const s0=X.length;let c=0,next=0,seen=-1;for(let i=0;i<Q.length;i++){const p=Q[i],a=i?Q[i-1]:p,l=Math.hypot(p[0]-a[0],p[1]-a[1]);while(c+l>=next&&(l>0||i===0)){const f=l?(next-c)/l:0;X.push(a[0]+(p[0]-a[0])*f);Z.push(a[1]+(p[1]-a[1])*f);W.push(R[T[i]][2]?.w||L.half||4.2);next+=1;if(i===0)break}if(T[i]>seen){seen=T[i];const o=R[seen][2];if(o?.mark)this.marks[o.mark]=X.length-1}c+=l}
      if(q<runs.length-1){const o=R[n-1][2];this.loops.push({s:X.length-1,r:o.loop,shift:o.shift??15})}});
    const n=X.length,cut=new Set(this.loops.map(l=>l.s));for(let i=0;i<n;i++){const a=i>0&&!cut.has(i-1)?i-1:i,b=i<n-1&&!cut.has(i)?i+1:i;Y.push(Math.atan2(X[b]-X[a],-(Z[b]-Z[a])))}for(let i=1;i<n;i++){while(Y[i]-Y[i-1]>Math.PI)Y[i]-=2*Math.PI;while(Y[i]-Y[i-1]<-Math.PI)Y[i]+=2*Math.PI}
    this.X=Float64Array.from(X);this.Z=Float64Array.from(Z);this.Y=Float64Array.from(Y);this.K=Float64Array.from(Y,(y,i)=>i&&i<n-1?(Y[i+1]-Y[i-1])/2:0);this.W=Float64Array.from(W)}
  // level ground at the foot of a loop, and the edges of a gap as sharp as they were drawn
  level(E,raw){for(const l of this.loops){const h=(raw[l.s]+raw[l.s+1])/2;for(let i=Math.max(0,l.s-60);i<Math.min(this.n,l.s+62);i++)E[i]=mix(h,E[i],sst(18,60,Math.abs(i-l.s)))}for(const g of this.gaps)for(let i=Math.max(0,g.a-3);i<Math.min(this.n,g.b+4);i++)E[i]=raw[i];return E}
  inGap(s){for(const g of this.gaps)if(s>g.a&&s<g.b)return g;return null}
  at(v){if(typeof v==='number')return Math.round(v);const[,m,o]=/^(\w+?)([+-]\d+)?$/.exec(v);if(!(m in this.marks))console.warn('no mark',m);return Math.round((this.marks[m]??0)+(+o||0))}
  // f: [kind, where, size...]  heights in metres, lengths along the way
  feature([kind,s0,...a]){s0=this.at(s0);const F=this.F,put=(s,h)=>{const i=Math.round(s/Q);if(i>=0&&i<F.length)F[i]+=h},ram=(u,p=1.7)=>Math.pow(clamp(u,0,1),p),top=(s,len,fn)=>{for(let x=0;x<=len;x+=Q)put(s+x,fn(x))};const J=(lip,to,h)=>this.jumps.push({s:s0,lip,to,h});
    if(kind==='crest'){const[h=1.6,len=34]=a;top(s0,len,x=>h*.5*(1-Math.cos(x/len*2*Math.PI)));J(s0+len*.42,s0+len*.42+len*.53,h)}   // a rise in the road, round on both sides
    else if(kind==='table'){const[h=1.6,up=9,flat=9,dn=11]=a;top(s0,up+flat+dn,x=>x<up?h*ram(x/up):x<up+flat?h:h*(1-sst(0,1,(x-up-flat)/dn)));J(s0+up,s0+up+flat+dn*.45,h)}
    else if(kind==='double'){const[h=1.8,up=9,gap=12,dn=12]=a;top(s0,up+gap+dn,x=>x<up?h*ram(x/up):x<up+1.6?h*(1-(x-up)/1.6):x<up+gap-4?0:x<up+gap?h*.95*sst(0,1,(x-up-gap+4)/4):h*.95*(1-sst(0,1,(x-up-gap)/dn)));J(s0+up,s0+up+gap+dn*.4,h)}
    else if(kind==='leap'){const[h=6,up=30,gap=140,dn=60]=a;top(s0,up+gap+dn,x=>x<up?h*ram(x/up,1.6):x<up+2.2?h*(1-(x-up)/2.2):x<up+gap-34?0:x<up+gap?h*.72*sst(0,1,(x-up-gap+34)/34):h*.72*(1-sst(0,1,(x-up-gap)/dn)));J(s0+up,s0+up+gap+dn*.25,h)}   // a long way through the air, and a hill to come down on
    else if(kind==='step'){const[h=2,up=8,dn=16]=a;top(s0,up+dn,x=>x<up?h*ram(x/up,1.5):h*(1-sst(0,1,(x-up)/dn)));J(s0+up,s0+up+dn*.8,h)}
    else if(kind==='kick'){const[h=1.1,up=6]=a;top(s0,up+1.2,x=>x<up?h*ram(x/up,1.5):h*(1-(x-up)/1.2));J(s0+up,s0+up+16,h)}
    else if(kind==='ramp'){const[h=2,up=22]=a;top(s0,up+1.6,x=>x<up?h*ram(x/up,1.6):h*(1-(x-up)/1.6));J(s0+up,s0+up+40+h*22,h)}   // up, and nothing after it
    else if(kind==='whoops'){const[c=8,h=.55,p=5.2]=a;top(s0,c*p,x=>h*.5*(1-Math.cos(x/p*2*Math.PI))*sst(0,p*.7,x)*sst(c*p,c*p-p*.7,x))}
    else if(kind==='rollers'){const[c=4,h=1.0,p=13]=a;top(s0,c*p,x=>h*.5*(1-Math.cos(x/p*2*Math.PI)))}}
  i(s){return clamp(s,0,this.n-1.001)}
  val(A,s){s=this.i(s);const i=Math.floor(s);return A[i]+(A[i+1]-A[i])*(s-i)}
  feat(s){const i=clamp(s/Q,0,this.F.length-2),k=Math.floor(i);return this.F[k]+(this.F[k+1]-this.F[k])*(i-k)}
  // where on the ground is s along and d to the right
  pos(s,d=0){const x=this.val(this.X,s),z=this.val(this.Z,s),y=this.val(this.Y,s);return[x+Math.cos(y)*d,this.surf(s,d),z+Math.sin(y)*d]}
  bank(s){return this.val(this.D,s)>.5?0:clamp(this.val(this.K,s)*(this.L.berm??8.5),-.34,.34)}
  surf(s,d,bare){const w=this.val(this.W,s),b=this.Bk?0:this.bank(s),o=Math.abs(b)>.02?Math.max(0,-d*Math.sign(b)-w*.45):0,f=this.feat(s);let h=this.val(this.E,s)-b*clamp(d,-w-2,w+2)+Math.abs(b)*o*o*.09*sst(w+4,w,Math.abs(d));if(f)h+=f*sst(w+3.2,w-.4,Math.abs(d));if(!this.D[Math.round(this.i(s))]){h+=(vn(s*.45,d*.8+7)-.5)*.05*(this.L.rough??1);if(this.L.fall&&d>w+.4)h-=(d-w-.4)*this.L.fall}return bare||!this.Bk?h:h+this.lane(s,d)}
  // nearest point of the way to x,z. near s if given
  near(x,z,s=null,R=28){let b=1e18,k=-1;const X=this.X,Z=this.Z;if(s!==null){const a=Math.max(0,Math.floor(s)-R),e=Math.min(this.n-1,Math.floor(s)+R);for(let i=a;i<=e;i++){const q=(X[i]-x)**2+(Z[i]-z)**2;if(q<b){b=q;k=i}}}
    else{const cx=Math.floor(x/32),cz=Math.floor(z/32),m=R>28?3:2;for(let i=-m;i<=m;i++)for(let j=-m;j<=m;j++){const l=this.cell.get((cx+i)+','+(cz+j));if(l)for(const p of l){const q=(X[p]-x)**2+(Z[p]-z)**2;if(q<b){b=q;k=p}}}if(k<0)return null;for(let i=Math.max(0,k-1);i<=Math.min(this.n-1,k+1);i++){const q=(X[i]-x)**2+(Z[i]-z)**2;if(q<b){b=q;k=i}}}
    const y=this.Y[k],dx=x-X[k],dz=z-Z[k],f=dx*Math.sin(y)-dz*Math.cos(y);return{s:clamp(k+clamp(f,-1,1),0,this.n-1),d:dx*Math.cos(y)+dz*Math.sin(y)}}
  // the land as it is after the way has been cut into it
  land(x,z,q){const b=this.L.ground(x,z);q=q===undefined?this.near(x,z,null,90):q;if(!q)return b;if(this.gaps.length&&this.inGap(q.s))return b;const a=Math.abs(q.d),w=this.val(this.W,q.s);if(a>95)return b;const s=this.surf(q.s,clamp(q.d,-w-3,w+3),true),v=this.L.verge??2.5,sh=clamp(Math.abs(b-s)*(this.L.cut??1.9),this.L.cut0??9,70),t=sst(w+v,w+v+sh,a);const D=this.deckAt(q.s);let h=mix(s,b,t);if(D<=0&&this.Bk)h+=this.lane(q.s,q.d);return D>0?mix(h,Math.min(b,s-1.2),D):h}
  deckAt(s){const i=Math.round(this.i(s));if(!this.D[i])return 0;const w=5;let e=w;for(let k=1;k<w;k++)if(!this.D[Math.max(0,i-k)]||!this.D[Math.min(this.n-1,i+k)]){e=k;break}return i<w||i>this.n-w?1:sst(0,w,e)}
}
