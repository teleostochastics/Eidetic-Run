// What the drawings share, and the drawn ground. kept apart, as the shaders of the land need it too
// ---------- what they share. tick: the clock of the drawings. cut: a soft picture cut hard, at any size
export const CEL=`
float tick(float n){return floor(time*n)/n;}
float cut(float v,float at){return clamp((v-at)/max(fwidth(v),.004)+.5,0.,1.);}
vec3 ink(float r,float g,float b){return pow(vec3(r,g,b),vec3(2.2));}
`;
// ---------- the ground, for the shader of the land: one painted picture (bake/meadow.py), laid out larger the farther off it lies, so that the brush stays as broad as a hand would use it; and over it wide soft washes, so that it never repeats
export const MEADOW=`uniform sampler2D lawn;
vec3 meadow(vec3 P,vec2 g,vec3 n0,float dist){vec2 dx=dFdx(g),dy=dFdy(g);float fp=sqrt(max(abs(dx.x*dy.y-dx.y*dy.x),1e-9)),l=clamp(log2(fp/.0125),0.,11.),i=floor(l);vec2 q=g/vec2(15.,34.);float s0=exp2(-i);vec2 ga=dx*.45/vec2(15.,34.)*s0,gb=dy*.45/vec2(15.,34.)*s0;vec2 a=q*s0+i*vec2(.37,.21),b=q*s0*.5+(i+1.)*vec2(.37,.21);
 vec3 c=mix(textureGrad(lawn,a,ga,gb).rgb,textureGrad(lawn,b,ga*.5,gb*.5).rgb,smoothstep(.25,.95,l-i));
 vec3 m=vec3(.510,.769,.397);c=mix(c,m,.35*smoothstep(.2,2.2,fp));float w=fbm(g*vec2(.0045,.0085)+3.),v=fbm(g*vec2(.021,.034)+11.);c*=mix(vec3(.84,.90,.87),vec3(1.02,1.00,.99),smoothstep(.28,.72,w*.62+v*.38));return min(c*vec3(.795,.825,.80),1.);}
vec3 cliff(vec3 rk,vec3 P,vec3 n0){float t=pow(dot(rk,vec3(.34,.5,.16)),.4545);float s=.10+1.25*(t-.34)+.40*clamp(dot(n0,sun.xyz)*1.1+.25,0.,1.)+.10*(vn(vec2(dot(P.xz,vec2(.7,.7))*.35,P.y*1.4))-.5);vec3 q=mix(vec3(.190,.180,.250),vec3(.390,.365,.390),cut(s,.13));q=mix(q,vec3(.640,.585,.520),cut(s,.32));q=mix(q,vec3(.870,.815,.700),cut(s,.52));return mix(q,vec3(.085,.075,.130),cut(-t,-.265));}
`;
