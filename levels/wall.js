// Apeiron Arcade. Off a mountain, over a gorge and down to the coast; there between a white wall without an end and the sea, now along the one, now straight at the other
import {fbm,vn,ridge} from '../track.js';import {sst,mix,clamp,rng} from '../gl.js';
// the coast and the wall lie on one curve: round to the right by 21 degrees, then straight on. s runs along it, u out from the wall's face towards the sea
const R=14000,A=21*Math.PI/180;
const along=(x,z)=>{const a=Math.atan2(-z,R-x);if(Math.abs(a)<=A)return[a*R,R-Math.hypot(R-x,z)];const g=Math.sign(a),X=x-(R-R*Math.cos(A)),Z=z+g*R*Math.sin(A);return[g*R*A+X*g*Math.sin(A)-Z*Math.cos(A),X*Math.cos(A)+Z*g*Math.sin(A)]};
const place=(s,u)=>{const a=clamp(s/R,-A,A),k=s-a*R,c=Math.cos(a),q=Math.sin(a);return[R-(R-u)*c+q*k,-(R-u)*q-c*k]};
// how far out the shore is. broad at first, a good deal nearer where the storm finds one
const SHORE=s=>300+30*Math.sin(s*.0031+1)+(fbm(s*.012,3)-.5)*34-86*sst(2250,2900,s)+34*Math.exp(-(((s-1332)/75)**2))+28*Math.exp(-(((s-3236)/70)**2))+36*Math.exp(-(((s-3664)/60)**2));   // and three headlands, where the road turns at the water
const MID=172;                                   // the line the mountain road comes down on
// ---------- the way down, in degrees of slope by the metre: a shelf, the plunge, the lip; the far side of the gorge, and out on to the level
const table=(q,h0,up)=>{const a=q[0][0],b=q[q.length-1][0],H=new Float32Array(b-a+2);H[0]=h0;let k=0;for(let i=1;i<H.length;i++){while(k<q.length-2&&q[k+1][0]<a+i)k++;const t=clamp((a+i-q[k][0])/(q[k+1][0]-q[k][0]),0,1);H[i]=H[i-1]+Math.tan(mix(q[k][1],q[k+1][1],t)*Math.PI/180)}if(up!==undefined){const d=up-H[H.length-1];for(let i=0;i<H.length;i++)H[i]+=d}return s=>{const x=clamp(s-a,0,H.length-1.01),i=Math.floor(x);return H[i]+(H[i+1]-H[i])*(x-i)}};
// the lower slope begins at the foot of the drop and runs out on to the level. the upper one has steps in it, each behind a brow that looks like the last; the last has nothing behind it
// two islands: the high one ends at the lip, a sheer cliff over the sea; the other begins GAP metres on, a blade of green standing up out of the sea, sheer on the side towards the rider. just behind its edge the slope falls away as steeply as the rider falls, and sweeps out on to the level: he comes down along it, not on it
const OUT=-190,GAP=701,LIP=-1528,FAR=LIP+GAP,TOPS=LIP-1250,HEAD=3203,STEPS=[[TOPS+205,7],[TOPS+405,10],[TOPS+610,8],[TOPS+815,12],[TOPS+1020,9]];
const lower=table([[FAR,-75],[FAR+75,-74],[FAR+120,-69],[FAR+170,-60],[FAR+230,-48],[FAR+310,-34],[FAR+410,-20],[FAR+510,-9],[OUT,0]],0,7);
const brow=l=>[[l-70,-52],[l-34,-46],[l-12,-42],[l,-42]],upper0=table([[TOPS-130,0],[TOPS,0],[TOPS+20,-6],[TOPS+38,-20],[TOPS+66,-52],...STEPS.flatMap(([l])=>[...brow(l),[l+1,-52]]),...brow(LIP)],0,0),FALLS=STEPS.reduce((a,b)=>a+b[1],0);
// s0: where the edge of a step runs at this distance from the way
const TOP=HEAD,upper=(s,w=0)=>{let h=upper0(s)+TOP+FALLS;for(const[l,d]of STEPS)h-=d*sst(l+w,l+w+3,s);return h};
const HIGH=upper(TOPS-60);
// ---------- hills on the strip: where, how far they reach along and across, how high; flat: the share of it that is level on top
const HILLS=[[1890,190,170,90,5,.25],[2405,146,235,96,42,.36],[3206,190,110,60,5,.2],[3760,120,150,70,7,.3],[4250,120,160,86,30,.45],[5060,128,250,100,24,.42],[905,150,120,70,13,.2],[5460,190,120,70,7,.2]];
const hill=(s,u)=>{let h=0;for(const[a,b,ra,rb,H,f]of HILLS){const d=Math.hypot((s-a)/ra,(u-b)/rb);if(d<1)h+=H*sst(1,f,d)}return h};
const strip=(s,u)=>{const w=SHORE(s)-u;let h=6.6+(fbm(s*.006+3,u*.006,3)-.42)*13*sst(10,60,u)+(fbm(s*.045,u*.045,3)-.5)*1.7*sst(14,40,u)+hill(s,u);h=mix(6.4,h,sst(9,34,u));const b=w>0?w*.095:-(-w)*(w>-130?.085:.05)-(w>-130?0:4.6);return Math.max(mix(b,h,sst(12,52,w)),-18)};
// ---------- the mountain: a green valley that runs steeply down, breaks off, and goes on far below. sides: how the valley's flanks rise, and how the mountain falls away outside them
const edge=(u,a,k)=>(vn(u*.07,4+k)-.5)*13*sst(7,17,a)+(vn(u*.21,9+k)-.5)*5*sst(7,13,a);
const sides=(s,a,d,n,x,z)=>{const W1=1+.34*(vn(s*.007,d>0?3:8)-.5);return 11*sst(17,54,a)*(1+n)+44*sst(40*W1,124*W1,a+n*30)+54*sst(98*W1,205*W1,a+n*46)+(fbm(x*.021+4,z*.021,3)-.5)*15*sst(17,46,a)+(fbm(x*.085,z*.085,2)-.5)*2.6*sst(12,26,a)-Math.max(0,a-225-70*n)*.93};
const PER=221.936,FIRST=44-4*PER;             // the wall is made of stretches of this length; its first one stands at the very tip of the main island
// how the ground rises under the wall towards the tip; and on what level each stretch of it stands: the ground's at its lower end, so that it goes up in steps, let into the slope
const climb=s=>.40*Math.max(0,-140-s)*sst(-120,-260,s),base=k=>Math.max(0,climb(FIRST+(k+1)*PER));
// the main island begins like Ellidaey: a green top tilted up to a point at the tip, a hollow running down from it, a high rim out to sea, and all round it cliffs that go straight down into the water
const line=(q,x)=>{if(x<=q[0][0])return q[0][1];for(let i=1;i<q.length;i++)if(x<q[i][0]){const t=(x-q[i-1][0])/(q[i][0]-q[i-1][0]);return mix(q[i-1][1],q[i][1],t*t*(3-2*t))}return q[q.length-1][1]};
const RIM=[[-840,285],[-770,350],[-690,425],[-590,470],[-470,460],[-350,415],[-240,372],[-150,330]],RISE=[[-840,-60],[-770,10],[-690,70],[-590,84],[-480,52],[-380,24],[-250,4],[-180,0]];
const tipAt=u=>FIRST-7+34*sst(14,120,u)+230*Math.pow(clamp((u-205)/240,0,1),1.5);      // how near the rider the island comes, at this distance from the wall
const buttress=(a,k)=>(fbm(a*.011+k,k*3.1,3)-.5)*46+(vn(a*.052,k+2)-.5)*15+(vn(a*.17,k+5)-.5)*5;
const main_=(s,u,x,z)=>{const n=fbm(x*.013,z*.013,3)-.5,d=u-MID;
  // inside: how many metres one is from the edge, whichever is nearest
  const free=sst(20,60,u),inT=s-tipAt(u)-buttress(u,1)*free,inR=line(RIM,s)+buttress(s,2)*sst(-170,-300,s)-u,inL=u+189+(vn(s*.05,7)-.5)*7,ins=Math.min(inT,inR,inL);
  if(ins<-75)return Math.max(-18,-1.5+.11*(ins+75))+(vn(x*.03,z*.03)-.5)*2;
  const S=Math.max(s,FAR),g=6.4+climb(s),t=sst(20,88+16*n,u);
  let h=mix(g,lower(S),t);                                                        // from the wall's foot up on to the green
  h+=line(RISE,s)*(1+.5*n)*sst(48,line(RIM,s)-MID-8,d)*(1-.10*sst(26,0,inR));      // and on, to the rim
  h+=((fbm(x*.017+4,z*.017,3)-.5)*17*sst(17,60,Math.abs(d))+(fbm(x*.08,z*.08,2)-.5)*2.4*sst(10,26,Math.abs(d)))*sst(34,90,u)*sst(-190,-330,s);
  if(ins>=3)return h;
  // the cliff: a grass lip, the sheer face, broken rock at the water
  const q=-ins,f=sst(-3,9,q),foot=(7+20*vn(x*.06,z*.06))*sst(74,10,q);return mix(h,foot-1.5,f)};
const mount=(s,u,x,z)=>{const d=u-MID,a=Math.abs(d),l=LIP+edge(u,a,0)-sst(50,220,a)*60;if(s>l+5)return main_(s,u,x,z);
  const n=fbm(x*.013,z*.013,3)-.5,P=sides(s,a,d,n,x,z),k=s<LIP-60?1+Math.round((s-TOPS)/205):0,up=upper(s,edge(u,a,k))+P-Math.max(0,TOPS-190-s)*.9;return s<l?up:mix(up,-18,sst(l,l+5,s))};
// ---------- the end of the road. past the old finish it climbs a green ridge, runs down the far side in a hollow full of torn-off pieces of land, dips, rises once more, and there it is broken off: a rent goes across the land from the wall's foot to the sea. all in metres along the coast. TOPH: how high the ridge, KICK: how high the last rise, RENT: how wide the rent
const UP0=6800,UP1=7165,DN0=7222,DN1=7600,KICK0=7672,EDGE=7790,RENT=92,TOPH=66,KICK=16,WAY=106;
const rise=s=>s<=UP0?0:s<DN0?TOPH*sst(UP0,UP1,s):s<DN1?TOPH*(1-sst(DN0,DN1,s)):s<KICK0?0:s<EDGE?KICK*((s-KICK0)/(EDGE-KICK0))**2:KICK*.55;
const jag=(u,k)=>{const d=Math.abs(u-WAY);return(vn(u*.055,k)-.5)*30*sst(16,46,d)+(vn(u*.24,k+3)-.5)*9*sst(12,20,d)};
const finale=(h,s,u)=>{if(s<UP0-10||s>EDGE+RENT+260||u<9)return h;const d=u-WAY,a=Math.abs(d),sh=SHORE(s),side=u<WAY?sst(10,66,u):sst(sh-8,150,u),far=sst(EDGE+RENT+240,EDGE+RENT+40,s);
  let q=mix(h,7+(h-7)*.45,sst(UP0,UP0+120,s)*far*sst(70,30,a))+rise(s)*side*(s>EDGE?far:1);
  q+=(7+5*vn(s*.02,d>0?3:7))*sst(27,41,a)*sst(76,50,a)*sst(DN0-30,DN0+50,s)*sst(KICK0+40,DN1+10,s);        // the hollow's banks, so that there is no way round
  if(s>EDGE-26&&s<EDGE+RENT+30){const e0=s-EDGE-jag(u,21),e1=EDGE+RENT+jag(u,33)-s,deep=-74+26*vn(s*.05,u*.05)+34*sst(26,0,Math.min(e0,e1))*vn(u*.09,s*.03);q=mix(q,deep,sst(.2,5,e0)*sst(.2,5,e1)*sst(9.5,15,u))}
  return q};
// where one can get through between the pieces: how far to the side of the road's middle
const through=s=>s<DN0-60||s>DN1+100?0:sst(DN0-60,DN0+30,s)*sst(DN1+100,DN1+36,s)*(7.0*Math.sin((s-DN0)*.0200+.9)+1.0*Math.sin((s-DN0)*.052+2));
const world=(x,z)=>{const[s,u]=along(x,z);
  let h;if(s<OUT+30){const m=mount(s,u,x,z);if(s<-300)h=m;else{const t=sst(-300,OUT+20,s),q=strip(s,u);h=mix(Math.max(m,q),q,t)}}else h=strip(s,u);
  // behind the wall there is nothing: a cliff down into cloud
  if(u<-62&&s>-330){const c=(vn(s*.03,2)-.5)*26+(vn(s*.11,6)-.5)*8;h=mix(h,-430+60*vn(s*.004,u*.004),sst(-66+c,-92+c,u)*sst(-330,-250,s))}
  return finale(h,s,u)};
// ---------- the course. s and u, and what happens there
const LINE=[[TOPS-70,MID],[TOPS-30,MID],[TOPS+50,MID,{mark:'plunge'}],[TOPS+120,MID],[TOPS+205,MID],[TOPS+305,MID+13],[TOPS+405,MID],[TOPS+505,MID-14],[TOPS+610,MID],[TOPS+712,MID+13],[TOPS+815,MID],[TOPS+915,MID-12],[TOPS+1020,MID],[TOPS+1120,MID],[LIP,MID,{mark:'lip'}],[LIP+GAP*.5,MID],[FAR,MID,{mark:'far'}],[-740,MID],[-640,MID],[-520,MID+10],[-410,MID-6],[-300,MID],[-200,MID],[-90,166],[30,176,{mark:'town'}],
 [130,214],[215,262],[330,266,{mark:'beach'}],[480,252],[640,258],[735,236],                 // out to the beach and along it
 [772,168],[766,92,{mark:'face'}],[784,46],[846,28],[950,25,{mark:'foot'}],[1090,25],[1210,31],     // straight at the wall, and hard along its foot
 [1268,62],[1276,132],[1270,196,{mark:'out'}],[1284,250],[1330,272],[1376,248],[1388,190],[1394,124],[1424,72],[1490,58],   // at the sea, round, and back
 [1570,58],[1650,58,{mark:'loop1',loop:21,shift:27}],[1740,86],[1810,104],
 [1868,146],[1920,186,{mark:'knob'}],[1974,164],[2016,108],[2066,78],[2116,108],[2170,142,{mark:'climb'}],         // over the first hill, and a chicane
 [2262,150],[2360,148,{mark:'ridge'}],[2460,146],[2560,144,{mark:'drop1'}],[2690,144],[2840,144],[2985,144],[3145,144],      // up on the long hill and off the end of it, with a straight to come down on
 [3216,172],[3272,164],[3318,132],[3362,96],[3412,60],[3470,36],[3526,25,{mark:'foot2'}],[3580,28],
 [3616,56],[3626,112],[3630,160,{mark:'out2'}],[3660,190],[3706,176],[3718,120],[3722,72],[3756,34],[3810,40],[3832,92],[3838,140],[3870,176],[3922,170],[3980,140],   // three hairpins between wall and waves
 [4050,112],[4140,112,{mark:'climb2'}],[4240,122],[4340,128,{mark:'drop2'}],[4450,128],
 [4530,104],[4610,84],[4710,84,{mark:'loop2',loop:26,shift:-27}],[4810,62],[4890,100],
 [4970,130,{mark:'climb3'}],[5060,130],[5150,112],[5230,98,{mark:'drop3'}],[5310,98],[5392,124],[5456,140],[5518,128],[5576,96],[5634,58],[5696,34],[5770,25,{mark:'last'}],[5890,25],[5960,36],[6006,72],[6016,126],[6052,164],[6106,157],[6166,122],[6246,106,{mark:'end'}],[6426,104],[6606,104],[6790,106,{mark:'finish'}],[6960,106],[7140,106],[7320,106],[7500,106],[7660,106],[EDGE,106,{mark:'rent'}],[EDGE+RENT,106,{mark:'beyond'}],...Array.from({length:37},(_,i)=>[8040+180*i,106])];   // the last leap; and from where the finish once stood, a straight that has no end: before one could see it one is set back, by a whole number of stretches of wall, behind a flash (ride.js, again_)
// ramps are ridden over, not jumped off: most of them good for half a second in the air. two are something else, and both have a long straight behind them
const FEATS=[['rollers','town+6',2,.6,40],['ramp','beach+36',1.7,20],['ramp','foot-30',1.9,22],['crest','foot+206',1.2,54],['rollers','loop1-98',2,.5,34],['whoops','loop1+74',5,.4,12],
 ['crest','ridge-14',1.6,56],['ramp','drop1-116',10,46],['ramp','foot2+14',2.0,22],['crest','climb2+36',1.6,60],['rollers','drop2+92',2,.7,38],['crest','climb3+30',1.5,58],['ramp','end+30',9,44]];
export default {name:'wall',title:'Apeiron Arcade',sky:'coast',seed:4,sea:0,half:10.8,rough:.12,kerbs:.0052,after:170,grid:44,posts:false,endless:{from:10400,back:12*221.936},plain:true,fall:0,verge:3.0,cut0:4,cut:1.25,wide:84,wideL:84,reach:15500,shadeR:900,keep:62,ease:2,drape:11,berm:6.5,
 line:LINE,spot:place,feats:FEATS,
 skyYaw:p=>clamp(along(p[0],p[2])[0]/R,-A,A),
 storm:{at:101.3,sky:'coast_storm',R,A,along:(x,z)=>along(x,z)[0],across:(x,z)=>along(x,z)[1],mid:s=>SHORE(s)-35,shore:SHORE,place},
 coast:{along,place,shore:SHORE,mid:MID,top:HIGH,lip:LIP,far:FAR},
 // the run: where it begins; bends wider than so many metres stay level, at so many they stand as steep as they get; steep: how steep the outer edge is there, as a tangent (2.4 is 67 degrees)
 run:{from:'town',wide:250,tight:44,steep:2.4},laid(T){{const q=T.marks.town;for(let i=0;i<T.n;i++)T.W[i]=mix(5.4,10.8,sst(q-70,q-6,i))}   // a trail on the mountain, four lanes from the town on
  const a=T.marks.lip,b=T.marks.far,at=q=>{let k=0,m=1e9;for(let i=0;i<a;i++){const d=Math.abs(along(T.X[i],T.Z[i])[0]-q);if(d<m){m=d;k=i}}return k};T.gaps=[...STEPS.map(([l])=>{const i=at(l);return{a:i,b:i+4,lip:i,to:i+4,drop:1}}),{a,b:b+2,lip:a,to:b,drop:1},{a:T.marks.rent,b:T.marks.beyond+2,lip:T.marks.rent,to:T.marks.beyond,drop:1,hold:1}];
  this.more=[];for(let s=14300;s<16600;s+=70)this.more.push(place(s,150));for(let u=-300;u<650;u+=60)this.more.push(place(LIP,u),place(tipAt(u),u));for(let s=-860;s<-150;s+=36)this.more.push(place(s,line(RIM,s)),place(s,-190));for(let u=10;u<290;u+=30)this.more.push(place(EDGE,u),place(EDGE+RENT*.5,u),place(EDGE+RENT,u));for(let s=UP0;s<EDGE;s+=60)this.more.push(place(s,60),place(s,160))},
 // the road keeps its drawn slope on the mountain; everywhere else it lies on the land
 elev(i,v,T){const s=along(T.X[i],T.Z[i])[0];if(s<=LIP+.5)return upper(s);if(s<FAR+.5)return -18;if(s<OUT+40)return mix(lower(Math.max(s,FAR)),v,sst(OUT-30,OUT+40,s));if(s>UP0-60&&s<EDGE+RENT+260)return mix(v,7+rise(s)*(s>EDGE?sst(EDGE+RENT+240,EDGE+RENT+40,s):1),sst(UP0-60,UP0+40,s)*sst(EDGE+RENT+260,EDGE+RENT+200,s));return v},
 wallFrom:FIRST,ground:world,wet:(x,z)=>{const[s,u]=along(x,z);if(s>EDGE-14&&s<EDGE+RENT+14&&u<SHORE(s)+6)return false;return u>-30||s<-330},
 rock:(x,z,h,sl)=>{const[s,u]=along(x,z);const n=(vn(x*.09,z*.09)-.5)*.14;if(u<-60&&s>-330)return sst(.12,.3,sl);if(s>FAR&&s<-330&&u>78)return sst(.775,.86,sl+n*.4);return s<OUT?sst(.60,.74,sl+n*.5):sst(.24,.40,sl+n)},
 sand:(x,z,h,sl)=>{const[s,u]=along(x,z);if(s<-330||h>8.6||sl>.34)return 0;const w=SHORE(s)-u;return sst(44,33,w+(vn(x*.2,z*.2)-.5)*9+(vn(x*.8,z*.8)-.5)*2)*sst(-330,-250,s)},
 // on the mountain the bikes hold on to the slope, except at the brows; in the air there they come down harder than elsewhere. term: how fast one can fall at most, m/s
 // the end: where the road breaks off, how high it lies there, how high the ship's road is under it, and the way through the pieces
 last:{edge:EDGE,top:7+KICK,wide:RENT,from:DN0,to:DN1,road:s=>7+(s<EDGE-60?rise(s):rise(EDGE-60)*0+KICK*.45*sst(EDGE-60,EDGE+20,s)+rise(Math.min(s,EDGE-60))*(1-sst(EDGE-60,EDGE+20,s))),through:(s,T)=>through(6790+(s-T.marks.finish)*(EDGE-6790)/(T.marks.rent-T.marks.finish))},
 glue:(s,T)=>{if(s>T.marks.finish&&s<T.marks.rent-.5)return true;if(T.Bk&&Math.abs(T.val(T.Bk,s))>.02)return true;if(s>T.marks.far+640)return false;for(const g of T.gaps)if(s>g.a-2.6&&s<g.b+3)return false;return true},heavy:(s,T)=>{const M=T.marks;return s<M.lip-20?5:s<M.far+690?3.1:s>M.drop1-90&&s<M.drop1+420||s>M.end+40&&s<M.end+420?1.05:2.7},term:300,aim:T=>T.aim_||(T.aim_={a:T.marks.lip,b:T.marks.far,y:T.E[T.marks.far+2],over:10,low:11}),   // the long leap: whatever speed one takes it at, the air brings one down just over the tip

 dirtWay:T=>T.marks.town,
 still:{s:300,b:8.5,side:-3.6,h:2.6,y:-.05,p:.07,f:62,d:1.2},
 view:[{b:14,s:-3.2,h:6.4,y:-.16,p:.02,f:60},{b:6.4,s:-1.3,h:2.4,y:-.06,p:-.01,f:60}],
 sound:{sea:.22,gulls:1},kit:['#a51a18','#36363b','#93201b','#4b2f1c','#b4b8bf','#2b2a2f','#d9cdb2','#e8e2d2'],
 sun:{az:62,el:42,c:'#ffeccf',k:2.7},
 look:{cel:.15,top:['#7fa2e4',1.30],low:['#66705e',.62],haze:{near:'#5b8fcb',far:'#8fb6dc',d:.00013,fall:.0010,sky:.8,base:0},puff:[[.86,.83,.775],[.29,.365,.50]],glow:['#cfe0ff',.10,6],clouds:[.35,620,.56,.12],lit:0,sky:1.0,skyHot:0,skySeen:1,skyBrush:.22,
  ground:{base:'meadow1',earth:[1.35,3.4],rockK:1.75,rock:'crag2',a:'#a9a27c',b:'#c6b788',ka:.56,kb:.72,dirt:'#d9d0ca',kd:.88,dots:[0,0],specks:['#f4e27a','#ffffff','#e9d04c'],country:0,sandK:.90},
  sea:{deep:'#1b3350',shal:'#37605f',surf:58,slope:.09,period:17,pace:2.7,dir:0,shelf:6.5,shine:.62,foamK:.95,chop:1},brush:[4.2,44,9,.85],film:{exp:1.0,bloom:.05,th:1.9,grain:.05,sat:.98,lift:[.012,.015,.028],vig:.24}},
 // thin: how much is left of what would stand there, three tufts of grass in ten and one flower in ten
 grass:{not:(x,z)=>{const[s,u]=along(x,z);return s>34&&u<9.6},n:22,from:2.1,wide:40,kinds:[[4,.46,.62],[5,.46,.58],[7,.06,.66],[6,.02,.62]],flowers:[[9,.24,.58],[8,.22,.60],[11,.13,.58],[12,.10,.62],[10,.12,.64],[15,.10,.64],[13,.09,.62]],fl:.30,thin:{grass:.3,flowers:.1},dist:[52,78]},
 checks:3,
 // drawn in flat colours: ground, grass, rocks. ghost: pieces that are there only for the shade they cast, as they are drawn as sprites
 cel:1,ghost:n=>/^(ledge|tower|tor|boulder)\d/.test(n),
 under:(x,z)=>along(x,z)[0]<LIP+40,   // where there is sea although the land stands high above it
 // the sea of cloud behind the wall: from and to, along the coast; how far out from the wall's face it begins
 // the bank of cloud round the mountain's head: middle of its floor; how far out it goes, how round the corner, how high; where, above and below the floor, it begins to tear and is gone
 vault:{out:(()=>{const a=place(LIP,MID),b=place(LIP+1,MID);return[b[0]-a[0],b[1]-a[1]]})(),at:[place(LIP,MID)[0],HEAD-640,place(LIP,MID)[1]],top:HEAD+1480,fade:[330,420]},
 deck:{from:-5200,to:11800,step:26,edge:s=>-168+112*sst(-850,-1000,s),free:s=>sst(-700,-866,s),place},
 // outcrops: worked out in full near by, in the rough far off
 lod:{...Object.fromEntries(['ledge1','ledge2','ledge3','tower1','tower2','tower3','tor1','tor2'].flatMap(n=>[[n,[0,300]],[n+'_far',[300,4200]]])),...Object.fromEntries(['boulder1','boulder2','boulder3'].flatMap(n=>[[n,[0,120]],[n+'_far',[120,900]]])),lamp:[0,330],...Object.fromEntries([0,1,2].flatMap(i=>[['rf'+i,[0,420]],['rf'+i+'_far',[420,1e6]]])),...Object.fromEntries(['arch','cols','col','front','gable','drums','rail','stones','figure','head','hand'].flatMap(n=>[['r_'+n,[0,280]],['r_'+n+'_far',[280,2600]]]))},
 place(w){const r=w.rnd,rb=rng(77),T=w.T,W0=FIRST,dir=s=>{const a=place(s,0),b=place(s+1,0),n=place(s,1);return[[b[0]-a[0],b[1]-a[1]],[n[0]-a[0],n[1]-a[1]]]};
  // ---------- the white wall, one stretch after another as far as one can see
  w.roofs=[];w.walls=[];w.torn=[];for(let k=0;k<78;k++)for(let e=0;e<(k?1:2);e++){const s=W0+(k+.5)*PER,[t,n]=dir(s),p=place(s,-31.5),y=5.6+base(k)+e*203,S=.5;w.walls.push({k,m:[t[0]*S,0,n[0]*S,p[0],0,S,0,y,t[1]*S,0,n[1]*S,p[1]],x:p[0],y:y+101,z:p[1],r:156})}   // at the tip two, one upon the other
  // the city on its roof: three stretches by turns, worked out in full near by, plainer far off
  for(let k=0;k<78;k++){const s=W0+(k+.5)*PER,[t]=dir(s),p=place(s,0),y=5.6+base(k)+(k?0:203),Y=Math.atan2(-t[0]*0+t[1],t[0]),n='rf'+[0,1,2,1,0,2][(k+4)%6],o={tint:[1.30,1.29,1.27],cast:false};w.put(n,p[0],y,p[1],Y,1,o);w.put(n+'_far',p[0],y,p[1],Y,1,o);w.roofs.push({n:n+'_far',m:w.put_[n+'_far'].at(-1).slice(0,16)});
   // where one stretch stands higher than the next, and at the tip, its end is a front of its own
   if(k<4){const e=place(s-PER/2,0),f=place(s+PER/2,0);if(!k)w.put('rfa',e[0],y,e[1],Y,1,o);w.put('rfb',f[0],y,f[1],Y,1,o);if(!k){w.put('rfa',e[0],y-203,e[1],Y,1,o);w.put('rfb',f[0],y-203,f[1],Y,1,o)}}}
  // the pavement before it, and the low step to the grass
  for(let q=0;q<21;q++){const a=-150+q*640,b=a+640;w.sheet((u,v)=>{const s=mix(a,b,u),p=place(s,mix(-34,8.5,v));return[p[0],6.52,p[1]]},64,4,'cobble',{ut:80,vt:5.3,tint:[1.5,1.47,1.4],flip:true});w.sheet((u,v)=>{const p=place(mix(a,b,u),8.4+v*.9);return[p[0],mix(6.53,5.75,v*v),p[1]]},64,3,'stone',{ut:80,vt:.3,tint:[1.5,1.47,1.4],flip:true})}
  for(let s=-138;s<12800;s+=37){const[x,z]=place(s,7.2);if(w.h(x,z)<7.4)w.put('lamp',x,6.5,z,r()*6,1.25)}
  const free=(x,z,m)=>{const q=T.near(x,z,null,90);return!q||Math.abs(q.d)>T.val(T.W,q.s)+m};
  // ---------- rock standing out of the grass, on both slopes: great pieces up the valley's sides, smaller ones nearer the way, stones about their feet
  const SZ={ledge1:4.6,ledge2:5.6,ledge3:4.4,tower1:6.2,tower2:7,tower3:5,tor1:6.6,tor2:5.2,boulder1:1.3,boulder2:1.5,boulder3:1.1},spots=[],T0=[[1.5,1.48,1.45],[1.58,1.51,1.40],[1.42,1.45,1.50],[1.54,1.47,1.42]];
  const stone=(n,s,u,sc,sink=0)=>{const[x,z]=place(s,u),R=SZ[n]*sc;if(!free(x,z,R*.9+1.6))return false;for(const g of T.gaps){const a=along(T.X[g.a],T.Z[g.a])[0];if(s>a-R*.9-2&&s<a+R+9)return false}const h=w.h(x,z),[t]=dir(s),yaw=-Math.atan2(t[0],-t[1])+(r()-.5)*1.5,o={tint:T0[r()*4|0]},k=[sc*(.88+r()*.26),sc*(.86+r()*.32),sc*(.88+r()*.26)];{const f=[0,1,2,3,4,5,6,7].map(a=>w.h(x+Math.cos(a*.785)*R*1.3,z+Math.sin(a*.785)*R*1.3)-h);if(Math.min(...f)<-R*2.6-2)return true}   // none that would hang over the lip
   w.put(n,x,h-sink,z,.10,sc,o);w.rocks.push([x,h-sink,z,sc,n]);if(R>1)w.hits.push([x,z,R*.72]);return true};
  const cluster=(s,u,big)=>{for(const p of spots)if(Math.hypot(p[0]-s,p[1]-u)<p[2]+big*9+8)return;const n=big>1.5?['tower2','tower1','ledge2','tor1','tower2'][r()*5|0]:['ledge1','ledge2','ledge3','tower3','tor2','tor1','tower1'][r()*7|0];if(!stone(n,s,u,big*(.85+r()*.35),big*.5))return;spots.push([s,u,big*7]);
   const m=2+r()*4*big|0;for(let i=0;i<m;i++){const a=r()*6.28,d=SZ[n]*big*(1.0+r()*1.3);stone(r()<.35*big?['ledge3','tor2','tower3'][r()*3|0]:'boulder'+(1+(r()*3|0)),s+Math.cos(a)*d+(r()*5),u+Math.sin(a)*d,r()<.3?big*.55:.6+r()*1.3*big,.2)}
   for(let i=0;i<3;i++){const a=rb()*6.28,d=SZ[n]*big*(1+rb()*.6),[x,z]=place(s+Math.cos(a)*d,u+Math.sin(a)*d);if(free(x,z,4))w.tree('bush',x,z,.5+rb()*.8,{tint:[.86+rb()*.2,.9+rb()*.15,.8]})}};
  for(const[a,b,clear]of[[TOPS-110,LIP-16,0],[FAR+60,-300,1]])for(let i=0,n=(b-a)*.30;i<n;i++){const s=mix(a,b,r()),sd=r()<.5?-1:1,q=r(),d=15+Math.pow(q,.72)*165,land=clear&&s<FAR+1000?14:0;if(fbm(s*.017+sd*9,d*.02+5,3)<.44)continue;
   if(clear){const u=MID+sd*(d+land),R=line(RIM,s)-u;if(sd<0?r()<.75||u<124:R<16||r()<sst(20,120,R)*.75)continue;cluster(s,u,.5+r()*.75);continue}const far=sst(26,120,d);cluster(s,MID+sd*(d+land),Math.max(.5,(.55+r()*.7)*(1+far*1.7)*(r()<.16?1.45:1)))}
  // a gate of rock at the first brow
  for(const sd of[-1,1]){stone('tower2',STEPS[0][0]-22,MID+sd*33,1.7,1);stone('ledge2',STEPS[0][0]-10,MID+sd*47,1.6,1)}
  for(let i=0;i<520;i++){const lo=rb()<.5,s=lo?mix(FAR+20,-200,rb()):mix(TOPS-120,LIP-8,rb()),d=(rb()<.5?-1:1)*(8+Math.pow(rb(),1.5)*150),[x,z]=place(s,MID+d);if(fbm(x*.03,z*.03+7)<.47||!free(x,z,3)||lo&&(MID+d>line(RIM,s)-9||MID+d<40))continue;w.tree('bush',x,z,.45+rb()*.95,{tint:[.86+rb()*.2,.9+rb()*.15,.8]})}
  // ---------- ruins of the wall along the bends. w: length along the road, f: how far the front stands out, hit: what one can run into [x,z,r], h: height
  const RUIN={arch:{w:10.6,f:2,h:12,hit:[[-4,0,1.45],[4,0,1.45]]},cols:{w:13.4,f:2.2,h:11,hit:[-5.2,-2.6,0,2.6,5.2].map(x=>[x,0,1.6])},col:{w:3,f:1.5,h:11,hit:[[0,0,1.3]]},front:{w:10.4,f:1.4,h:11,hit:[[-4.9,0,1.1],[-3.5,0,.9],[.6,0,.9],[2.2,0,1],[3.3,-2,1.1],[3.3,-4.6,1.1]]},gable:{w:12.4,f:1.5,h:3.6,hit:[[-4,0,1.1],[-1.8,0,1.4],[.6,0,1.4],[3,0,1.2],[5.3,.2,1]]},drums:{w:14,f:1.6,h:2,hit:[-5.2,-3.2,-1.2,.8,2.6,4.8].map(x=>[x,.2,1.1])},rail:{w:10.4,f:.7,h:2.6,hit:[-5.3,-4,-2.7,-1.4,-.1,1.2,2.5].map(x=>[x,0,.65])},stones:{w:7,f:2.4,h:1.4,hit:[[-1.4,0,1.5],[1.2,0,1.5]]},figure:{w:3.4,f:1.5,h:7,hit:[[0,0,1.5]]},head:{w:5.4,f:2.5,h:4,hit:[[0,0,2.2]]},hand:{w:3,f:1.2,h:5,hit:[[0,0,.95]]}};
  const PT=[1.30,1.29,1.27],set=[],ruin=(n,x0,z0,Y,sc)=>{const D=RUIN[n],p=[x0,0,z0],c=Math.cos(Y),q=Math.sin(Y),C=D.hit.map(([a,b,k])=>[p[0]+(a*c-b*q)*sc,p[2]+(a*q+b*c)*sc,k*sc]);
   for(const h of C)for(const o of set)if(Math.hypot(h[0]-o[0],h[1]-o[1])<h[2]+o[2]+.7)return false;
   const G=C.map(h=>w.h(h[0],h[1])),g=Math.min(...G);if(Math.max(...G)-g>2.2*sc)return false;const t=.96+r()*.08,o={tint:PT.map(v=>v*t)},k=[sc*(r()<.5&&n!=='front'?-1:1),sc,sc];if(k[0]<0)for(let i=0;i<C.length;i++){const[a,b,z]=D.hit[i];C[i]=[p[0]+(-a*c-b*q)*sc,p[2]+(-a*q+b*c)*sc,z*sc]}w.put('r_'+n,p[0],g-.05,p[2],Y,k,o);w.put('r_'+n+'_far',p[0],g-.05,p[2],Y,k,{...o,cast:false});for(const h of C){set.push(h);w.hits.push([h[0],h[1],h[2],g+D.h*sc])}
   for(let i=0;i<2;i++){const a=rb()*6.28,d=(D.w*.4+rb()*3)*sc,x=p[0]+Math.cos(a)*d,z=p[2]+Math.sin(a)*d;if(rb()<.55&&free(x,z,3.5))w.tree('bush',x,z,.4+rb()*.6,{tint:[.86+rb()*.2,.9+rb()*.15,.8]})}return true};
  // ---------- the torn-off pieces: slabs of the land and of the road itself, thrown about the hollow, thicker towards its end; between them there is always one way through. then what is left standing at the edge
  {const q=rng(4242),L=w.L.last,put=(s,d,R,o={})=>{const[x,z]=place(s,WAY+d),y=o.y??w.h(x,z),[t]=dir(s);w.torn.push({x,z,y,R,h:R*(o.free?.42+q()*.3:.62+q()*.38),yaw:-Math.atan2(t[0],-t[1])+(q()-.5)*(o.turn??1.1),tip:o.tip??(o.free?[(q()-.5)*.9,(q()-.5)*.9]:[(q()<.6?1:-1)*(.24+q()*.44),(q()-.5)*.95]),up:o.up??R*(o.free?.2+q()*.2:.55+q()*.40),road:o.road,seed:q()*1e4|0});if(!o.free)w.hits.push([x,z,R*.80,y+R*.9])};
   for(let s=DN0+30,k=0;s<DN1+32;s+=mix(45,37,k/9),k++){const m=through(s),row=[],lay=(d,R,road)=>{if(Math.abs(d-m)<R+3.6||row.some(o=>Math.abs(o[0]-d)<o[1]+R-.3))return;row.push([d,R]);put(s+(q()-.5)*7,d,R,{road})};
     // one to each side of the way through, the one towards the middle always: whoever just rides straight on meets it. then the rest of the breadth, as chance has it
     const e=m>0?-1:1;for(const f of[e,-e])if(f===e||q()<.75){const R=2.7+q()*1.3;lay(m+f*(R+3.65+q()*.8),R,1)}
     for(let d=-24+q()*4;d<25;d+=4.4+q()*3)if(q()<mix(.55,.8,Math.min(1,k/6)))lay(d,2.3+q()*2.1+(q()<.16?1.5:0),Math.abs(d)<9.5&&q()<.62?1:0)}
   for(let i=0;i<70;i++){const s=mix(DN0+20,EDGE-8,q()),d=(q()<.5?-1:1)*(3+q()*22),R=.28+q()*.55;if(Math.abs(d-through(s))>2.2)put(s,d,R,{free:1,road:q()<.4&&Math.abs(d)<9?1:0})}
   for(let d=-11.4;d<11.5;){const R=1.35+q()*1.0;d+=R*.9;put(EDGE+.6+q()*1.6,d,R,{free:1,road:Math.abs(d)<9.6?1:0,turn:.7,y:L.top-.9-q()*.9,up:0,tip:[-.10-q()*.42,(q()-.5)*.34]});d+=R*.9}
   for(let i=0;i<26;i++){const u=20+q()*170,R=1.2+q()*2.6,e=q()<.5;if(Math.abs(u-WAY)<13)continue;const s=e?EDGE+jag(u,21)-1:EDGE+RENT+jag(u,33)+1;put(s,u-WAY,R,{free:1,up:R*.05})}
   // and cracks in the tarmac, running back from the edge
   for(let i=0;i<13;i++){const d0=-10+i*1.62+(q()-.5),len=9+q()*34*(i%3?.5:1),wd=.10+q()*.16,sd=q()*99,bend=(q()-.5)*.22,at=(v,e)=>{const s=EDGE-.2-v*len,n=v*len,d=d0+bend*n+(vn(n*.55,sd)-.5)*2.6*Math.min(1,n/5)+(vn(n*1.9,sd+4)-.5)*.8+e*wd*(1-v)*(.6+.8*vn(n*.9,sd+8)),p=place(s,WAY+d);return[p[0],7+rise(s)+.045,p[1]]};w.sheet((u,v)=>at(v,u*2-1),2,Math.ceil(len/.7),'stone',{ut:1,vt:1,tint:[.03,.03,.045],cast:false});w.sheet((u,v)=>at(v,1-u*2),2,Math.ceil(len/.7),'stone',{ut:1,vt:1,tint:[.03,.03,.045],cast:false})}}
  // scattered over the open land in twos and threes, never near the road: they are there to be looked at
  const far_=(x,z,m)=>{const q=T.near(x,z,null,90);return!q||Math.abs(q.d)>m},NAMES=['cols','figure','arch','drums','col','head','front','gable','hand','stones','rail'];let ri=0;
  for(let i=0,k=0;k<80&&i<2400;i++){const s=mix(-90,11600,r()),u=mix(26,SHORE(s)-26,r()),[x,z]=place(s,u);if(s>UP0-20&&s<EDGE+RENT+30||!far_(x,z,42)||set.some(o=>Math.hypot(o[0]-x,o[1]-z)<52))continue;k++;
   for(let j=0,m=1+(r()*3|0);j<=m;j++){const n=NAMES[ri++%NAMES.length],a=r()*6.28,d=j?11+r()*9:0,S=s+Math.cos(a)*d,U=u+Math.sin(a)*d,[X,Z]=place(S,U);if(U<20||U>SHORE(S)-16||!far_(X,Z,34))continue;ruin(n,X,Z,r()*6.28,j?.9+r()*.3:1.1+r()*.6)}}
  // ---------- on the strip: low bushes along the road and between the houses, a tree here and there
  for(let k=0;k<760;k++){const s=r()*11600,u=14+r()*(SHORE(s)-70),[x,z]=place(s,u);if(!free(x,z,4)||s>DN0-20&&s<EDGE+RENT+12)continue;const q=r();if(q<.8)w.tree('bush',x,z,.5+rb()*.7,{tint:[.86+rb()*.2,.9+rb()*.15,.8]});else w.tree(r()<.5?'oak':'oak2',x,z,.55+r()*.4,{tint:[.95,1,.9]})}
  // ---------- clouds: far down behind the wall; and a whole sea of them half way down the mountain, which one falls through
  const cloud=(s,u,y,R,soft=.35,full,gr=0)=>{const[x,z]=place(s,u);w.puffs.push([x,y,z,R,full?(r()-.5)*.9:r()*6.28,full||r()<.55?9+r()*4|0:r()*16|0,1,1,1,1,R*soft,gr])};
  if(0)for(let i=0;i<210;i++){const s=-380+Math.pow(r(),1.3)*5500,u=-(120+Math.pow(r(),1.4)*1500);cloud(s,u,-150+r()*130,Math.min(70+r()*130,(-u-34)*.8))}
  // the bank of cloud along the wall's foot. where the way comes near it lies low and close against the stone; and every cloud thins out as one rides up to it
  for(let s=-215;s<14500;s+=s<6900?7.5:s<11200?13:26){const far=s>11200,p0=place(s,14),q=far?null:T.near(p0[0],p0[1],null,90),room=q?Math.max(0,Math.hypot(p0[0]-T.X[Math.round(q.s)],p0[1]-T.Z[Math.round(q.s)])-6):90,b=.55+.9*fbm(s*.013,7,3),big=Math.min(1,room/42);for(let k=0;k<(far?2:big>.35?3:1);k++){let R=far?34+r()*26:mix(6.5,(13+r()*19)*b,big);const u=far?6+r()*40:mix(1.5,4+Math.pow(r(),1.3)*Math.min(46,room*.8),big);{const p=place(s,u),q=far?null:T.near(p[0],p[1],null,90),e=q?Math.hypot(p[0]-T.X[Math.round(q.s)],p[1]-T.Z[Math.round(q.s)]):99;R=Math.min(R,Math.max(3.6,(e-9)/1.25))}const y=(far?6:6.2)+R*(.30+r()*.55)+(k?0:R*.35*big*b);cloud(s+(r()-.5)*9,u,y,R,.24,0,6.2)}}
  const HL=upper(LIP-1);for(let i=0;i<470;i++){const a=r()*6.28,d=230+Math.pow(r(),.85)*3700,s=LIP+500+Math.cos(a)*d*1.25,u=MID+Math.sin(a)*d;if(s<LIP+40&&Math.abs(u-MID)<1500)continue;cloud(s,u,HL-760-r()*260-d*.03,150+r()*190+d*.045,.35,1)}
  for(let i=0;i<190;i++){const a=-1.75+r()*3.5,d=3600+Math.pow(r(),.8)*9500;cloud(LIP+Math.cos(a)*d,MID+Math.sin(a)*d,HL-900-r()*200-d*.03,380+r()*420+d*.03,.35,1)}
  for(let i=0;i<54;i++)cloud(LIP+110+r()*560,MID+(r()-.5)*420,HL-560-r()*640,65+r()*90,.5,1);
  // a few rags of it at the way's own height, over the upper valley's rim and below the last brow
  for(let i=0;i<26;i++)cloud(LIP+90+r()*500,MID+(r()<.5?-1:1)*(150+r()*500),HL-230-r()*260,60+r()*70);
  // none of them stands half in the floor of cloud, where it would be cut off straight
  {const Y=HEAD-640;for(const p of w.puffs)if(p[1]>1000&&Math.abs(p[1]-Y)<p[3]*1.02)p[1]=Y+p[3]*(p[1]-Y>-.45*p[3]?1.02:-1.02)}
  for(let k=0;k<44;k++){const s=r()*6200,[x,z]=place(s,SHORE(s)+r()*70);w.birds.push([x,9+r()*22,z,.55+r()*.35,2+r()*2,r()*9,16+r()*40,0])}
  for(const l of T.loops)w.loop(l);
 }};
