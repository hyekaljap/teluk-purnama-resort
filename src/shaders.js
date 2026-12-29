// Shaders for the night scene. Colours are worked out in linear light and brightened at the very end.

// The real moon: a NASA photo map of the face we see from Earth, lit from the right angle for its phase.
// q is the position on the disc, from -1 to 1. The relief image holds real crater heights as slopes.
export const MOON = `
uniform sampler2D tFace, tRelief;
vec4 realMoon(vec2 q, float phase, float px, float earthshine){
  float r2=dot(q,q), a=1.-smoothstep(1.-px*1.5,1.+px*.5,sqrt(r2)); if(a<=0.)return vec4(0.);
  q*=min(1.,.999/sqrt(max(r2,1e-6))); r2=dot(q,q); float z=sqrt(max(0.,1.-r2));
  vec2 uv=q*.992*.5+.5; vec3 face=pow(texture2D(tFace,uv).rgb,vec3(2.2));
  float e=phase*6.2831853, full=.5-.5*cos(e);
  vec2 slope=(vec2(texture2D(tRelief,vec2(uv.x*.5,uv.y)).r,texture2D(tRelief,vec2(uv.x*.5+.5,uv.y)).r)-.5)*.8;
  slope*=smoothstep(.02,.32,z)*mix(1.,.30,smoothstep(.80,1.,full));
  vec2 n=q+slope; float nz=sqrt(max(0.,1.-dot(n,n))); vec2 sun=vec2(sin(e),-cos(e));
  float mu=max(n.x*sun.x+nz*sun.y,0.)*clamp((q.x*sun.x+z*sun.y+.05)*10.,0.,1.);
  float f=.5+.5*max(0.,-cos(e)); float light=f*2.*mu/(mu+z+.02)+(1.-f)*1.6*mu;
  return vec4(face*min(light,1.25)+face*vec3(.55,.68,1.)*earthshine,a);
}`

export const BAY_VERT = 'void main(){gl_Position=vec4(position.xy,1.,1.);}'
export const BAY_FRAG = `
uniform vec2 res, moon; uniform float t, phase, hor, moonR, high, left, moonOn; uniform vec3 fg; uniform vec4 feet;
float lit;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+vec2(17.,9.);a*=.5;}return s;}
${MOON}
float cloud(vec2 s){float h=max(s.y,0.);return smoothstep(.50,.82,fbm(vec2(s.x*1.7+t*.005,h*8.+2.)))*smoothstep(.0,.08,h)*(1.-smoothstep(.30,.62,h));}
vec3 sky(vec2 s,vec2 m){
  float h=max(s.y,0.);
  vec3 low=mix(vec3(.030,.030,.075),vec3(.235,.165,.300),lit), mid=mix(vec3(.013,.017,.050),vec3(.070,.078,.205),lit), top=mix(vec3(.005,.007,.026),vec3(.020,.030,.100),lit);
  vec3 c=mix(low,mid,smoothstep(0.,.24,h)); c=mix(c,top,smoothstep(.14,.72,h));
  float d=length(s-m); c+=vec3(.80,.74,.92)*lit*(.13*exp(-d*3.2)+.26*exp(-d*10.));
  return c+cloud(s)*mix(vec3(.010,.010,.022),vec3(.150,.125,.200),lit)*(1.+1.4*exp(-d*3.));
}
float stars(vec2 s){
  float v=0.;
  for(int k=0;k<2;k++){float g=k==0?46.:92.; vec2 i=floor(s*g),f=fract(s*g)-.5; float r=hash(i+float(k)*37.);
    vec2 o=vec2(hash(i+3.1),hash(i+7.7))-.5; float b=smoothstep(.87,1.,r); b*=b; float dd=length(f-o*.7);
    v+=b*b*exp(-dd*dd*(k==0?190.:80.))*(k==0?1.5:.7)*(.75+.25*sin(t*(1.+r*3.)+r*40.));}
  return v;
}
float trees(float x){return .0050*fbm(vec2(x*58.,1.))+.0030*noise(vec2(x*210.,4.))+.0016*noise(vec2(x*430.,8.));}
float ridge1(float x){return .016+.075*pow(fbm(vec2(x*2.1+3.3,1.7)),1.6)+.05*exp(-pow((x-left-1.62)/.13,2.))+.45*trees(x*1.7);}
float ridge2(float x){float k=1.-smoothstep(.10,1.02,x-left);return k*(.022+.215*pow(fbm(vec2(x*2.9+8.,4.4)),1.25))+min(k*6.,1.)*trees(x)+.0062*(1.-smoothstep(1.00,1.16,x-left));}
float waves(vec2 q){return fbm(q*vec2(.55,1.)+vec2(t*.10,t*.24))+.45*noise(q*vec2(1.7,3.1)-vec2(t*.2,-t*.5))+.22*noise(q*vec2(4.,7.)+t*.6);}
vec3 lamps(vec2 s,vec2 wp,float water){
  vec3 c=vec3(0.);
  for(int i=0;i<9;i++){float f=float(i); float lx=left+.07+f*.082+.03*hash(vec2(f,2.)); float ly=.007+.030*hash(vec2(f,5.))*hash(vec2(f,8.));
    vec3 hue=mix(vec3(1.,.50,.18),vec3(1.,.66,.36),hash(vec2(f,1.)));
    if(water<.5){float d=length(s-vec2(lx,ly)); c+=hue*(1.5*exp(-d*d*150000.)+.20*exp(-d*70.));}
    else{float y=-s.y; float dx=s.x-lx+(noise(wp*vec2(.8,2.6)+f)-.5)*y*.16; c+=hue*.55*exp(-dx*dx/(.0000120+.0011*y))*exp(-y*13.)*(.25+.95*noise(wp*vec2(1.3,4.)+f*3.));}
  }
  return c;
}
void main(){
  vec2 p=(gl_FragCoord.xy-.5*res)/res.y; float px=1./res.y; lit=.5-.5*cos(phase*6.2831853); lit=pow(lit,1.15);
  vec2 s=vec2(p.x,p.y-hor), m=vec2(moon.x,moon.y-hor); vec3 c;
  float r1=0., r2=0.; if(abs(s.y)<.33){r1=ridge1(s.x); r2=ridge2(s.x);}
  if(s.y>0.){
    c=sky(s,m); float dark=1.-lit;
    float mw=0.; if(dark>.02){float band=(s.y-.42-.42*(s.x-.1))/.17; mw=exp(-band*band); float f5=fbm(s*5.+4.); c+=mw*f5*f5*vec3(.17,.16,.26)*dark*dark*.8;}
    vec2 q=(s-m)/moonR; vec4 mo=dot(q,q)<1.1?realMoon(q,phase,px/moonR,.010)*moonOn:vec4(0.); c+=stars(s)*(.10+.90*dark)*smoothstep(.02,.2,s.y)*(1.-mo.a)*(1.+mw*1.2*dark);
    if(mo.a>0.)c=c*(1.-mo.a*.84*smoothstep(0.,.3,lit))+mo.rgb*mo.a*1.06*(1.-.45*cloud(s));
    if(s.y<r1+px){vec3 far=mix(sky(vec2(s.x,.03),m),vec3(.012,.014,.036),.52); far*=.90+.22*fbm(s*vec2(70.,110.)); c=mix(far,c,smoothstep(-px,px,s.y-r1));}
    float in2=r2-s.y; if(in2>-px){float leaf=fbm(s*vec2(74.,118.)); vec3 nearc=mix(vec3(.003,.005,.014),vec3(.013,.016,.038),lit)*(.45+1.15*leaf);
    nearc+=vec3(.30,.28,.42)*lit*exp(-max(in2,0.)*48.)*.12*smoothstep(.40,.70,leaf);
    nearc=mix(nearc,sky(vec2(s.x,.02),m)*.62,.42*exp(-s.y*46.)*(.5+.8*fbm(vec2(s.x*3.4+t*.012,s.y*26.))));
    c=mix(nearc,c,smoothstep(-px,px,-in2));}
    if(s.y<.12)c+=lamps(s,vec2(0.),0.);
  } else {
    float y=max(-s.y,.0009), z=1./y; vec2 wp=vec2(s.x*z,z)*high*2.2; float e=.05+z*high*.012, amp=.40/(1.+z*high*.030);
    float w0=waves(wp); vec2 g=vec2(waves(wp+vec2(e,0.))-w0,waves(wp+vec2(0.,e))-w0)/e;
    vec3 n=normalize(vec3(-g.x*amp,1.,-g.y*amp)), rd=normalize(vec3(s,1.)), R=reflect(rd,n); R.y=abs(R.y)+.004;
    vec2 s2=R.xy/max(R.z,.08); vec3 refl=sky(s2,m); float F=.03+.97*pow(1.-clamp(dot(-rd,n),0.,1.),4.);
    c=mix(mix(vec3(.003,.006,.016),vec3(.012,.022,.052),lit),refl,F);
    float yy=y+(w0-.8)*.03; float sh=max((1.-smoothstep(0.,r1*1.1+.001,y))*.40,r2>.0015?(1.-smoothstep(r2*.2,r2*1.25+.004,yy))*.85*smoothstep(.0015,.02,r2):0.); c*=1.-sh;
    float dx=s.x-m.x, wd=.0035+.036*y+.035*moonR; float path=exp(-dx*dx/wd);
    float sp=noise(wp*vec2(1.2,3.4)+vec2(0.,t*.9))*.6+noise(wp*vec2(3.1,8.)-vec2(t*.7,0.))*.4; float farS=1.-smoothstep(.01,.10,y);
    float gl=mix(smoothstep(.56,.74,sp+.10*g.y*amp),.62+.38*smoothstep(.3,.7,sp),farS*.75);
    c+=vec3(1.,.90,.76)*lit*path*gl*mix(.62,.95,farS)*(1.-sh*.6);
    c+=lamps(s,wp,1.);
  }
  if(fg.x>.002){ // beach, with the shadows the moon throws from the palms
    float b=-.235+.075*sin(p.x*1.25+.7)+.010*sin(t*.55+p.x*2.2)+.018*(fbm(vec2(p.x*5.,t*.10))-.5); float d=b-p.y;
    float gr=noise(p*vec2(420.,620.))*.35+fbm(p*vec2(9.,26.))*.75; vec3 sand=mix(vec3(.016,.015,.024),vec3(.185,.150,.165),lit)*(.55+.75*gr);
    float D=5./max(-s.y,.01), X=s.x*D;
    for(int i=0;i<2;i++){vec2 f=i==0?feet.xy:feet.zw; float al=f.y-D, u=X-(f.x-m.x*al); float w=.26+.035*max(al,0.); float sd=(1.-smoothstep(w*.4,w*1.5,abs(u)))*smoothstep(-.35,.25,al)*(1.-.035*max(al,0.)); vec2 q=vec2(X-f.x,(D-f.y)*.8); sand*=1.-.72*max(sd*lit,exp(-dot(q,q)*1.4)*.9);}
    float wet=1.-smoothstep(0.,.085,d); sand=mix(sand,sand*.42+c*.40,wet);
    float n1=fbm(vec2(p.x*22.,t*.2)), n2=fbm(vec2(p.x*9.+5.,t*.15)); float fw=d/(.0016+.0060*n1), f2=(d+.030+.030*n2)/.0040, f3=(d+.075+.02*n1)/.0034;
    float foam=exp(-fw*fw)*(.35+.9*n1)+.42*smoothstep(.42,.70,n2)*exp(-f2*f2)+.30*smoothstep(.45,.75,n1)*exp(-f3*f3);
    c=mix(c,sand,smoothstep(-.002,.004,d)*fg.x); c+=foam*vec3(.85,.85,.95)*(.05+.62*lit)*fg.x;
  }
  if(fg.y>.002){ // the dark hillside underneath the treetops
    float b=-.30+.10*fbm(vec2(p.x*2.6+1.,2.))+.03*fbm(vec2(p.x*16.,6.)); float d=b-p.y;
    c=mix(c,mix(vec3(.002,.004,.008),vec3(.006,.010,.017),lit)*(.4+1.2*fbm(p*vec2(40.,52.))),smoothstep(-.012,.02,d)*fg.y);
  }
  if(fg.z>.002){ // wooden pier
    float y=-s.y-.012, u=(p.x-moon.x*(1.-y*1.25))/max(y,.001), v=.30/max(y,.001); float hw=.62;
    float on=(1.-smoothstep(hw-.02,hw,abs(u)))*smoothstep(.045,.052,y); float k=v*3.4, id=floor(k), f=fract(k); float aa=clamp(v*v*3.4/.30/res.y*1.5,0.,.5);
    float gap=smoothstep(0.,.07+aa,f)*(1.-smoothstep(.93-aa,1.,f)); float gn=.72+.5*hash(vec2(id,3.))-.18*noise(vec2(u*26.,id*7.));
    vec3 wd=mix(vec3(.010,.010,.018),vec3(.150,.122,.140),lit)*gn; wd+=vec3(.55,.48,.44)*lit*exp(-u*u*9.)*.16*gn; wd*=mix(.16,1.,gap);
    float edge=smoothstep(hw-.075,hw-.06,abs(u)); wd=mix(wd,wd*1.35+vec3(.012)*lit,edge);
    c=mix(c,wd,on*fg.z);
  }
  c+=(hash(gl_FragCoord.xy+fract(t))-.5)*.004;
  gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.);
}`

// The palms: real 3D models, moved by the wind and lit by the moon, with a warm garden light at the foot.
export const PALM_VERT = `
uniform float t, seed, calm; uniform vec3 crown;
varying vec2 vUv; varying vec3 vN, vW; varying float vR;
void main(){
  vec3 p=position, c=p-crown; float h=clamp(p.y/crown.y,0.,1.4), r=length(c.xz), a=atan(c.z,c.x);
  float gust=.65+.35*sin(t*.23+seed*1.7);
  float lean=(sin(t*.60+seed)+.5*sin(t*1.21+seed*2.3))*.055*h*h*gust;
  #ifdef CROWN
    float lift=r*r*.0062*(sin(t*1.15+a*3.+seed)+.6*sin(t*2.05+a*5.+seed*3.))*gust+r*.010*sin(t*4.3+r*2.2+a*7.)*gust;
    p.y+=lift*calm; p.xz+=vec2(-c.z,c.x)*.012*sin(t*1.4+a*4.+seed*2.)*gust*calm;
  #endif
  p.x+=lean*calm; p.z+=lean*.4*calm;
  vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; vN=mat3(modelMatrix)*normal; vUv=uv; vR=length(c); gl_Position=projectionMatrix*viewMatrix*w;
}`
export const PALM_FRAG = `
uniform sampler2D map; uniform vec3 moonDir, lamp; uniform vec2 size; uniform float lit, fade, lampOn, haze; uniform vec3 hazeCol;
varying vec2 vUv; varying vec3 vN, vW; varying float vR;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
void main(){
  vec4 tx=texture2D(map,vUv); float a=1.;
  #ifdef CUTOUT
    vec2 dx=dFdx(vUv*size), dy=dFdy(vUv*size); float mip=max(0.,.5*log2(max(dot(dx,dx),dot(dy,dy))));
    a=tx.a*(1.+mip*.25); a=clamp((a-.42)/max(fwidth(a),.0001)+.5,0.,1.);
  #endif
  #ifdef HARD
    a=step(.5,a);
  #endif
  if(fade<1.&&hash(floor(gl_FragCoord.xy))>fade)discard; if(a<.02)discard;
  vec3 V=normalize(cameraPosition-vW), N=normalize(vN); if(dot(N,V)<0.)N=-N;
  vec3 alb=pow(tx.rgb,vec3(2.2)); float nl=dot(N,moonDir);
  vec3 dim=mix(vec3(dot(alb,vec3(.25,.65,.10))),alb,.30); // colours fade to grey at night
  vec3 moonCol=vec3(.84,.88,1.)*lit;
  float inner=mix(.30,1.,smoothstep(.4,4.2,vR));          // darker towards the heart of the crown
  vec3 c=dim*inner*mix(vec3(.012,.011,.022),mix(vec3(.018,.021,.050),vec3(.085,.090,.190),lit),N.y*.5+.5);
  c+=dim*moonCol*max(nl,0.)*.95*inner;
  vec3 H=normalize(moonDir+V); float nh=max(dot(N,H),0.), fr=.04+.96*pow(1.-max(dot(V,H),0.),5.);
  #ifdef CUTOUT
    c+=dim*vec3(.85,1.,.55)*moonCol*max(-nl,0.)*.34*inner; // moonlight glowing through the leaf
    c+=moonCol*fr*pow(nh,24.)*.55;
  #else
    c+=moonCol*fr*pow(nh,10.)*.16;
  #endif
  vec3 q=lamp-vW; float d2=dot(q,q); vec3 l=q/sqrt(d2);
  #ifdef CROWN
    float w=.30+.70*abs(dot(N,l));
  #else
    float w=max(dot(N,l),0.);
  #endif
  c+=mix(dim,alb,.7)*vec3(1.,.54,.24)*lampOn*w*22./(10.+d2);
  c=mix(c,hazeCol,haze);
  gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),a);
}`
