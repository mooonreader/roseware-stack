/* Shared GLSL for the ocean world: sky, clouds, Milky Way, sea. Everything is scale-invariant: 1 unit is about 1.43 km. */
export const M2U = 1 / 1428;

export const SKYF = `uniform vec3 uSun,uSunT,uZen,uMid,uHor,uGlow,uMoon,uCl,uCs;uniform float uDisc,uStar,uAw,uMoonV,uMoonF,uCov,uStorm;uniform vec2 uDrift;uniform vec4 uBolt;
float hs(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+1.),f.x),f.y);}
float fbm3(vec2 p){float a=.5,s=0.;for(int i=0;i<3;i++){s+=a*vn2(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s/.875;}
float fbm6(vec2 p){float a=.5,s=0.;for(int i=0;i<6;i++){float n=vn2(p);s+=a*(i<2?n:1.-abs(n*2.-1.));p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s/.984;}
vec3 sky(vec3 d){d=normalize(d);float y=d.y,yy=max(y,0.),sd=max(dot(d,uSun),0.),clr=1.-uCov*.85;
 vec3 c=mix(uHor,uMid,smoothstep(0.,.17,yy));c=mix(c,uZen,smoothstep(.15,.7,yy));
 float aw=1.-sd;c=mix(c,c*vec3(.45,.4,.95),aw*aw*uAw*(1.-smoothstep(0.,.4,yy)));
 c+=(uGlow*(pow(sd,5.)*.42+pow(sd,40.)*.34)+vec3(1.,.55,.22)*pow(sd,900.)*1.1*uDisc)*mix(1.,.25,uCov);
 c+=mix(vec3(9.,3.6,1.1),vec3(26.,24.,21.),smoothstep(.05,.4,uSun.y))*smoothstep(.99972,.99984,sd)*uDisc*clr*clr;
 float md=dot(d,uMoon);if(md>.9997&&uMoonV>0.){vec3 T=normalize(cross(uMoon,vec3(0.,1.,0.))+vec3(1e-5,0.,0.)),B=cross(T,uMoon);const float MR=.0105;vec2 q=vec2(dot(d,T),dot(d,B))/MR;float r2=dot(q,q);
  if(r2<1.08){vec3 n=q.x*T+q.y*B-sqrt(max(1.-r2,0.))*uMoon;float li=smoothstep(-.04,.1,dot(n,uSunT));
   float mar=smoothstep(.36,.66,vn2(q*1.9+7.)*.65+vn2(q*4.3+2.)*.35),cr=vn2(q*13.)*.5+vn2(q*27.)*.5,ry=smoothstep(.12,.0,length(q-vec2(.18,-.62)));
   float alb=mix(1.,.58,mar)*(.86+.22*cr)+ry*.35;vec3 mc=vec3(1.,.965,.9)*(li*alb*2.3+.022);c=mix(c,mc,smoothstep(1.06,.96,r2)*uMoonV*clr);}}
 c+=vec3(.55,.65,.9)*(pow(max(md,0.),4000.)*.5+pow(max(md,0.),350.)*.07+pow(max(md,0.),22.)*.012)*uMoonF*uMoonV*mix(1.,.5,uCov);
 if(y<0.)c=mix(c,uZen*.6+vec3(.004,.008,.014),smoothstep(0.,-.12,y));return c;}
/* cloud deck: density, light march toward the sun or moon, silver edges, lightning from inside */
vec4 cloudAt(vec3 d,vec3 L,float hq){if(d.y<.012||uCov<.02)return vec4(0.);
 vec2 p=d.xz/(d.y+.13)*1.25+uDrift;float n=hq>.5?fbm6(p):fbm3(p)*.92+.03;
 float big=vn2(p*.33+3.);n=n*.8+big*.26;float th=mix(.74,.24,uCov);float dn=smoothstep(th,th+mix(.2,.34,uCov),n);if(dn<=.001)return vec4(0.);
 vec2 lp=p+L.xz/(max(L.y,.12)+.2)*.16;float n2=(hq>.5?fbm3(lp)*.95+.02:n)*.8+vn2(lp*.33+3.)*.26;
 float oc=clamp((n2-th)*2.2,0.,1.),lit=exp(-oc*1.7)*(1.-.35*dn*uStorm);float sd=max(dot(d,L),0.);
 vec3 c=mix(uCs,uCl,lit);c+=uCl*(pow(sd,10.)*(1.-dn)*1.3+pow(sd,3.)*.12)*(1.-uStorm);
 float bd=max(dot(d,normalize(uBolt.xyz+1e-5)),0.);c+=vec3(.75,.8,1.)*uBolt.w*(pow(bd,24.)*3.2+pow(bd,4.)*.55+.05)*(.4+n);
 return vec4(c,dn*smoothstep(.012,.16,d.y)*mix(.9,1.,uCov));}`;

/* Milky Way in true galactic coordinates: uGal turns a world direction into galactic x,y,z */
export const MILKF = `uniform mat3 uGal;uniform float uMw;
vec3 milky(vec3 d){vec3 g=uGal*d;float b=asin(clamp(g.z,-1.,1.)),l=atan(g.y,g.x),al=abs(l);
 vec2 q=vec2(l*3.2,b*7.);float w=mix(.085,.2,exp(-al*al*1.4)),band=exp(-b*b/(w*w)),core=exp(-(l*l*2.4+b*b*26.));
 float cl=fbm6(vec2(cos(l),sin(l))*4.6+b*6.)*.75+fbm3(q*2.4)*.45;
 float dx=b-.012*sin(l*3.+1.)-(vn2(vec2(l*4.,3.))-.5)*.1;float dust=smoothstep(.36,.78,fbm6(vec2(l*2.7+9.,b*9.)))*exp(-dx*dx*210.);
 float i=band*(.28+.95*cl*cl)+core*.9;i=i*i*.9+i*.12;i*=1.-dust*.86;
 vec3 c=mix(vec3(.55,.66,1.),vec3(1.,.8,.58),clamp(core*1.3+band*.25,0.,1.));
 float neb=smoothstep(.66,.9,vn2(q*3.1+20.))*band;c+=vec3(.9,.22,.35)*neb*.35;
 return c*i*.3*uMw*smoothstep(.0,.3,d.y);}`;

/* multi-octave sea: each octave fades out before it gets smaller than a pixel, so it holds from 30 m to 800 km up */
export const SEAF = (oct) => `
uniform vec2 uCamO,uWdir;uniform float uWindS;
vec3 seaSlope(vec2 q0,float px,float t){vec2 g=vec2(0.),q=q0;float f=9.,A=.05,lost=0.;float ang=atan(uWdir.y,uWdir.x);
 for(int i=0;i<${oct};i++){float lam=6.2832/f,fade=smoothstep(2.2,7.,lam/px);
  float a=ang+sin(float(i)*2.13+.7)*1.15;vec2 dr=vec2(cos(a),sin(a));float om=sqrt(9.8*f/1428.)*1.15;
  float x=dot(dr,q)*f+t*om+float(i)*4.37;float s=exp(sin(x)-1.),dg=s*cos(x);
  float k=A*uWindS*mix(.42,1.,smoothstep(0.,6.,float(i)));g+=dr*dg*k*fade;lost+=k*k*(1.-fade)*.12;q-=dr*dg*.3/f;f*=1.71;}
 return vec3(g,lost);}`;
