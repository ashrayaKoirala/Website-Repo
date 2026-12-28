// What the light shows look like where the light lands. rig.js is the operator, this is the lens. Shared by every lit surface through shaders.js.
// rig(id, p, n, w): p = place on the street (x across, y up, z along), n = which way the surface faces (-z is forward), w = how much street one pixel covers (along, across). Returns light, not paint.
// Budget for each show: about 40 sums and two texture reads. Every texture read names its own blur level, because two shows can meet inside one triangle.
export const RIG_ = `
uniform vec4 uShL,uShq,uPh,uShE[2],uShX[3]; uniform vec3 uShC[6],uShD; uniform sampler2D uGobo;
vec3 gA,gB,gC;
vec3 gel(float i){ return mod(i,4.)>2.5?gC:gA; } // one colour owns the street. every fourth thing is the accent
float g2_(float x){ return exp(-x*x); }
float r2_(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float nz(vec2 p,float k){ return textureLod(uNoise,p,max(log2(k*256.),0.)).r; }
vec4 nz4(vec2 p,float k){ return textureLod(uNoise,p,max(log2(k*256.),0.)); }
float slide(float k,vec2 q,float b){ vec2 e=step(abs(q-.5),vec2(.5)); return e.x*e.y*textureLod(uGobo,vec2((mod(k,8.)+clamp(q.x,.01,.99))*.125,(floor(k*.125)+clamp(q.y,.01,.99))*.25),clamp(log2(b*256.),0.,4.)).r; }
float dancer(float f,float who,vec2 q,float b){ vec2 e=step(abs(q-.5),vec2(.5)); return e.x*e.y*textureLod(uGobo,vec2((f+clamp(q.x,.02,.98))*.0625,.5+(who+clamp(q.y,.01,.99))*.25),clamp(log2(b*256.),.6,4.)).r; }
vec3 rig(float id,vec3 p,vec3 n,vec2 w){
  float t=uPh.x,sd=p.x<0.?-1.:1.,ax=abs(p.x),pu=uPh.z*exp(-fract(t)*4.),fl=step(.6,n.y),z=p.z-uPh.y,u=abs(n.z)>.6?p.x:p.z,wm=max(w.x,w.y); vec2 q=fl>.5?vec2(z,p.x):vec2(z*sd,p.y),qw=w;
  if(id<1.5){ // washers: a can on the pavement every eight metres, each throwing one scallop of light up its wall. one colour a side, they trade places
    float f=step(.5,fract(t*.0625)); vec3 A=mix(gA,gB*.55,f),B=mix(gB*.55,gA,f); if(fl>.5) return mix(A,B,smoothstep(-.35-w.y,.35+w.y,p.x))*(.30+1.5*exp(-abs(13.2-ax)*.26)+.25*pu);
    float i=floor(u*.125),a=(fract(u*.125)-.5)*8./(.50+.15*p.y),on=.62+.38*cos((t+i)*3.14159265); return (p.x<0.?A:B)*(exp(-a*a*1.6)*on*8./(1.+p.y*.10+p.y*p.y*.010)+.22/(1.+p.y*.08)); }
  if(id<2.5){ // hoops: tubes of light launched from your bumper, racing ahead of you
    float h=(p.z-uS)*.01388889-t*.5,i=floor(h+.5),s=(h-i)*72.,c=(5.5+2.5*abs(n.z)*min(abs(s),9.))/(1.+s*s*.80)+(s<0.?1.1*exp(s*.34):0.)+.10; return gel(i)*c*(1.-.35*fl); }
  if(id<3.5){ // op: a film slide of bent stripes, moved by hand
    float v=q.y*.150+sin(q.x*.0419)*1.3+sin(q.x*.0157-t*.39)*1.5-t*.25,fw=w.y*.3+w.x*.09,d=abs(fract(v)-.5)*2.,s=smoothstep(.52+fw,.48-fw,d); return gA*s*(2.6+3.4*(1.-d))*(1.-.80*fl)+gC*g2_((d-.54)*20.)*2.2*(1.-min(fw*2.,1.))*(1.-.75*fl); }
  if(id<4.5){ // disco: a real mirror ball. each tile throws one spot, spots stretch where they land at an angle. three lamps on the ball, three colours
    vec3 d=p-vec3(0.,11.,(floor(p.z*.02083333)+.5)*48.); float r=length(d); d/=r; float la=asin(clamp(d.y,-1.,1.))*5.4,ro=floor(la),cn=max(4.,floor(34.*cos((ro+.5)*.1852))),tu=atan(d.x,d.z)*.15915494+t*.02,lo=tu*cn; vec2 c=vec2(floor(lo),ro),f=vec2(fract(lo),fract(la))-.5; float fw=clamp(wm/(r*.185),0.,1.),h=r2_(c),s=mix(smoothstep(.33+fw,.25-fw,length(f)),.26,smoothstep(.45,.9,fw))*step(.30,h); return mix(gA,gC,step(.80,h))*s*(7.+4.*pu)/(1.+r*r*.0022)+gB*.05; }
  if(id<5.5){ // black light, and the writing on the walls that only it can see
    vec3 b=gA*.42*(.75+.35*pu)*(.7+.3*n.y); if(fl>.5) return b*.8; vec2 g=vec2(-u*sd/13.,(p.y-.2)/7.2),i=floor(g),f=fract(g); float h=r2_(i+sd*7.),j=fract(h*17.3); if(h<.30+.12*i.y) return b; f=(f-.5)*(1.05+j*.7)+.5; f+=(nz4(vec2(p.z,p.y)*.085,wm*.085).rg-.5)*.07; float s=slide(floor(j*8.),f,wm*.16),dr=slide(floor(j*8.),vec2(f.x,.34),.03)*smoothstep(.0,.34,f.y)*step(f.y,.34)*step(.52,fract(f.x*13.+h)); return b+(j<.6?gC:gB*.7)*max(smoothstep(.25,.6,s),dr*.7)*15.*(.7+.3*sin(t*.7854+h*6.)); }
  if(id<8.5){ // wave: the kick drum leaves your car as a wall of light
    float d=length(vec2(p.x-uPX,p.z-uS)),v=t-d*.015625,f=fract(v),e=smoothstep(0.,.04+w.x*.015,f)*exp(-f*15.)*8.+.9*exp(-f*4.5); return gel(floor(v))*e*(1.-.35*fl)/(1.+d*.007); }
  if(id<9.5){ // fire: burning drums on both kerbs. pools of it, dark between. every fourth beat the gas opens
    float g=(p.z+sd*6.)*.04166667,i=floor(g),j=step(.5,fract(i*.5+t*.125))*exp(-fract(t*.25)*5.); vec3 L=vec3(10.2*sd-p.x,1.5+5.*j-p.y,(fract(g)-.5)*24.); float r=dot(L,L),k=nz(vec2(i*.37+sd*.21,t*.13),.004); k=(.35+1.5*k*k*1.6+3.2*j)*(max(dot(n,L)*inversesqrt(r),0.)*.85+.15)/(.22+r*.075)*1.6; k*=.62+.8*nz4(vec2(p.z*.05,p.y*.035-t*.35),wm*.05).g; return mix(gA*vec3(1.,.7,1.),gC,clamp(k*.42,0.,1.))*k*3.6; }
  if(id<11.5){ // eq: every bay of every building is one band of the music
    float g=u*.15625,i=floor(g),b=mod(abs(i)+(sd>0.?4.:0.),8.),sp=b<3.5?uShE[0][int(b)]:uShE[1][int(b)-4],h=1.35*floor(1.+sp*14.); if(fl>.5) return mix(gA,gC,sp)*sp*sp*2.6*exp(-abs(13.4-ax)*.24);
    float bar=smoothstep(.12,.15+w.x*.15,fract(g))*smoothstep(.88,.85-w.x*.15,fract(g)),sg=mix(smoothstep(.26,.36,fract(p.y*.7407)),.66,min(w.y*2.,1.)),v=p.y*.052; return mix(gA,gC,smoothstep(.40,.66,v))*bar*sg*(step(p.y,h)*4.6+step(abs(p.y-h-2.),.67)*6.*sp+.05); }
  if(id<12.5){ // beams: moving heads on the roofs, two to a block, hard edged
    float c=floor(p.z*.025),zc=(c+.5)*40.; vec3 o=vec3(0.); for(int k=0;k<2;k++){ float fk=float(k),s=sin(t*.3926991+fk*2.4+c*1.7)*22.; vec3 a=vec3(fk*26.-13.,24.,zc),b=vec3(clamp(s,-13.2,13.2),max(abs(s)-13.2,0.)*2.6,zc+cos(t*.2617994+fk*3.+c)*12.),d=normalize(b-a),e=p-a; float al=dot(e,d),r=length(e-d*al)/max(al*.23,.4); o+=(k==0?gA:gC)*smoothstep(1.+w.x*.3,.86-w.x*.3,r)*(.55+.45*r*r)*9.*step(0.,al); } return o; }
  if(id<13.5) return gA*.02+vec3(.004,.006,.012); // own: nothing but your own headlights. the outlines are drawn by wire()
  if(id<14.5){ // dawn: the sun comes up behind you, on the wrong side of the street, between the roofs. then somebody takes it back
    float d=13.4-p.x,zz=p.z-d*1.3,h=r2_(vec2(floor(zz*.04166667),3.)),e=fract(zz*.04166667),ro=h<.22?2.:12.+16.*h; float y=p.y+d*uShX[1].x-ro,pn=.35+d*.035,l=smoothstep(-pn,pn,y)*mix(1.,smoothstep(0.,.06,e)*smoothstep(1.,.94,e),.35); return mix(gC,gA,uShX[1].y)*l*max(dot(n,vec3(.64,.40,.66)),0.)*uShX[1].z+gB*.30*(.6+.4*n.y); }
  if(id<15.5){ // bulb: one bare bulb the size of a house, in a cage, on a cable, swinging. every ledge drags its shadow about
    float c=(floor(p.z*.00833333)+.5)*120.,a=sin(t*.7853982+c); vec3 b=vec3(a*8.5,uShX[0].y+a*a*2.,c),L=vec3(b.xy-p.xy,p.z-b.z); float r=dot(L,L),nl=max(dot(n,L)*inversesqrt(r),0.),cg=smoothstep(.045,.10,abs(fract(atan(L.x,L.z)*.9549297+a*.25)-.5)),k=1.; vec2 s=vec2(-L.z,L.y)/max(abs(L.x),1.);
      if(fl<.5&&ax>12.5){ vec2 cc=vec2(6.4,3.6),f=fract(vec2(u,p.y-1.)/cc)*cc; f=mix(f,cc-f,step(0.,s)); vec2 l=abs(s)*vec2(1.7,1.2),v=smoothstep(l*.86-.02,l*1.08+.06,f); k=.12+.88*v.x*v.y; }
      else if(fl>.5){ vec2 e=vec2(p.x-7.6*sd,mod(p.z+18.,36.)-18.),d=-vec2(L.x,-L.z)*inversesqrt(L.x*L.x+L.z*L.z); k=1.-smoothstep(.34,.12,abs(e.x*d.y-e.y*d.x))*step(0.,dot(e,d))*.85; }
      return gA*nl*mix(.05,1.,cg*k)*(17.-8.*fl)/(1.+r*.0075); }
  if(id<16.5){ // scan: a line of light measures the street. dots stay where it has been, coloured by how far away they are
    float d=p.z-uS,s=uShX[2].x-d; s+=s<0.?360.:0.; float e=exp(-s*.011),co=exp(-abs(uShX[2].x-d)*.55); float R_=length(vec2(p.x-uPX,d))+1.; vec2 g=fl>.5?vec2(log(R_),atan(p.x-uPX,max(d,.1)))*9.:vec2(u,p.y)*1.15,f=fract(g)-.5; float fw=fl>.5?max(w.x,w.y)*9./R_:wm*1.15,a=mix(smoothstep(.27+fw,.17-fw*.5,length(f)),.16,smoothstep(.35,.9,fw)); return mix(gA,gB,smoothstep(.15,.75,d*.0062+p.y*.008))*(a*e*10.*(1.-.5*fl)+.12*e)+gC*co*5.*(1.-.4*fl); }
  if(id<17.5){ // aurora: it has come down between the buildings and is running down the walls
    float f=nz(vec2(p.z*.005+t*.0018,.3),.01),y=p.y-1.-15.*abs(sin(p.z*.0314159+f*7.+t*.10)),r=nz(vec2(p.z*.035+f*1.4,t*.012+p.y*.0015),w.x*.035); r=.2+4.*max(r-.32,0.); if(fl>.5) return mix(gA,gC,f)*(.10+.9*exp(-abs(13.4-ax)*.22))*r; return mix(mix(gC,gA,clamp(exp(y*.5),0.,1.)),gB,clamp(y*.075-.15,0.,1.))*(y>0.?exp(-y*.085):exp(y*.75))*r*4.6; }
  if(id<19.5){ // giants: people twenty metres tall are dancing between two lamps. each lamp's shadow is filled with the other one's colour
    float g=u*-sd*.04166667,i=floor(g),x=(fract(g)-.5)*1.42,v=fl>.5?(13.3-ax)*.085:p.y*.0645,f=mod(floor(t*2.)+i*5.,16.),wh=mod(i,2.),of=.018+.055*v,b=w.y*.045+.002+v*.004; float s1=dancer(f,wh,vec2(x+of+.5,v),b),s2=dancer(f,wh,vec2(x-of+.5,v),b); float R_=length(vec2(x*1.45,(v-.48)*1.72)),po=smoothstep(1.+w.x*.03,.95-w.x*.03,R_)*(.75+.45*R_*R_); if(fl>.5) return gA*(1.-s1)*.60*exp(-v*1.4)*smoothstep(.62,.5,abs(x)); return (gA*(1.-s1)*5.2/(1.+p.y*.030)+gB*.8*(1.-s2)*s1)*po; }
  if(id<20.5){ // slides: somebody has got hold of the big projector and is thinking about you
    if(fl>.5){ float i=floor(p.z*.01041667),y=fract(p.z*.01041667)*96.; float s=slide(8.+mod(i,8.),vec2(p.x/13.+.5,y/34.),w.y*.09); return mix(gA,gC,s)*s*2.6; }
    float g=-u*sd*.02777778,i=floor(g),h=r2_(vec2(i*3.7,sd*5.+floor(t*.25))),k=mod(floor(h*16.)+i*3.,16.),sc=k<1.5?1.-.16*pu:1.; vec2 f=vec2((fract(g)-.5)*1.24,(p.y-9.6)*.0625)*sc+.5; float s=slide(k,f,wm*.09+.004),b=slide(k,(f-.5)*.985+.503,wm*.09+.02); return mix(gA,gC,smoothstep(.45,.98,s)*.75)*s*8.; }
  if(id>21.5&&id<22.5){ // blocks: whole buildings change colour, as if somebody played the street like a piano
    float g=(p.z+sd*7.2)*.03472222,i=floor(g),a=fract(g),m=mod(floor(t*.125),2.),o=m<.5?step(mod(i-floor(t*2.)+(sd>0.?2.:0.),4.),.5):1.,f=m<.5?fract(t*2.)*.5:fract(t); vec3 c=gel(i+floor(t*(m<.5?.5:1.))+(sd>0.?2.:0.))*o*(1.7*exp(-f*1.8)+.12);
    if(fl>.5) return c*2.4*exp(-abs(13.4-ax)*.20); float ed=min(a,1.-a)*28.8; return (c*3.8/(1.+p.y*.045)+gC*o*exp(-ed*1.6)*exp(-f*3.)*2.)*smoothstep(.15,.5+w.x,ed); }
  if(id>22.5){ // pixels: both sides of the street are one long screen, a lamp in every metre, and one huge thing on it
    vec2 q0=vec2(-u*sd,p.y)*1.25,c=floor(q0)+.5,f=abs(fract(q0)-.5); if(fl>.5) return gA*.9*exp(-abs(13.4-ax)*.22);
    float dt=mix(smoothstep(.48,.32,max(f.x,f.y)),.58,smoothstep(.25,.7,wm)); c*=.8; float g=c.x*.04166667,i=floor(g),x=(fract(g)-.5)*1.45,s; vec3 A=gA;
    if(mod(floor(t*.125),2.)<.5) s=dancer(mod(floor(t*2.)+i*3.,16.),mod(i,2.),vec2(x+.5,c.y*.0645),.03); else s=slide(mod(i,2.)<.5?0.:2.,vec2(x*.86,(c.y-8.4)*.066)*(1.-.22*exp(-fract(t)*4.))+.5,.03);
    return (A*(.05+.14*exp(-p.y*.14))+mix(A,gC,.65)*smoothstep(.3,.6,s)*(1.2+.5*pu))*dt*5.; }
  { // nova: the drop. columns of light fired up the walls, left, right, left, and the road going off like a flashbulb, once
    float d=length(vec2(p.x-uPX,p.z-uS)),q_=t-d*.0078125,e=fract(q_); if(fl>.5) return mix(gA,vec3(1.,.96,.9),exp(-e*24.))*(smoothstep(0.,.03+w.x*.008,e)*exp(-e*13.)*3.6+.06);
    float a=abs(fract(u*.0347222)-.5)*2.,v=p.y*.058-a*1.05-floor(t)+exp(-fract(t)*4.5),b=fract(v),fw=wm*.09,s=smoothstep(0.,.03+fw,b)*smoothstep(.60+fw,.57,b); return mix(gA,gC,.9*exp((b-.6)*24.)*s)*s*(1.5+6.*exp((b-.6)*7.))*(.65+.8*pu); } }
// one show has the street until the front of the next one passes. cheap too: each pixel only ever works out one of them
bool now_(vec3 p){ return p.z-uS<uShq.z+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)*min(abs(uShq.z)*.12,26.); }
void gels(bool c){ if(c){ gA=uShC[0]; gB=uShC[1]; gC=uShC[2]; } else { gA=uShC[3]; gB=uShC[4]; gC=uShC[5]; } }
vec3 show(vec3 p,vec3 n,vec2 w){ if(uShq.w<.01) return vec3(0.); bool c=now_(p); gels(c); vec3 o=rig(c?uShq.y:uShq.x,p,n,w)+gB*(.030+.040*abs(n.z)-.012*n.y); if(uShq.z<620.){ float e=uShq.z-(p.z-uS); o+=uShC[2]*(e>0.?exp(-e*.045):exp(e*.6))*uShX[0].w; } { float q_=(fract(p.z*.125+.25)-.5)*8.,y_=max(p.y,0.),r_=q_/(.85+y_*.24),m_=exp(-r_*r_)*(1.75*exp(-y_*.060)+.10)+.07+.35*exp(-y_*.9); o*=mix(1.,m_,.86*smoothstep(.6,.3,abs(n.y))*step(6.5,abs(p.x))); } // lamps on the pavement throwing it up the wall, eight metres apart: pools, and black between them
  return o*uShq.w*1.55*(1.-uDark); }
vec3 show(vec3 p,vec3 n,float w){ return show(p,n,vec2(w)); }
// the road is where you look, so the desk is never allowed to drown it: bright light is held back, and most of all along the way ahead of you
vec3 showG(vec3 p,vec2 w){ vec3 c=show(p,vec3(0.,1.,0.),w)*3.6; float m=max(c.r,max(c.g,c.b)),d=max(p.z-uS,0.)*.025,x=d<2.?mix(uShL.x,uShL.y,d*.5):d<4.?mix(uShL.y,uShL.z,d*.5-1.):mix(uShL.z,uShL.w,min(d*.25-1.,1.)),k=(p.x-x)/(1.1+d*.25); return c/(1.+m*.30)*(1.-min(.66*uShq.w,.8)*exp(-k*k)); }
// real edges (window frames, mouldings) that some shows draw in light
vec3 wire(vec3 p,float e){ float id=now_(p)?uShq.y:uShq.x; if(uShq.w<.01||id<12.5||id>16.5) return vec3(0.); if(id<13.5){ gels(now_(p)); float h=r2_(floor(vec2(p.z*.078125,p.y*.1388889))+(p.x<0.?0.:41.)),b=.5+.5*sin(uPh.x*.7853982+h*6.28318+p.z*.03); return (h>.86?gC:gA)*e*(.05+b*b)*3.4*uShq.w*(1.-uDark); } if(id>15.5){ float d=p.z-uS,s=uShX[2].x-d; s+=s<0.?360.:0.; return mix(uShC[0],uShC[1],smoothstep(.15,.75,d*.0062+p.y*.008))*e*exp(-s*.02)*2.4*uShq.w*(1.-uDark); } return vec3(0.); }
// and where a mirror would see it: the wall the ray hits
vec3 showR(vec3 r,vec3 p){ if(uShq.w<.01) return vec3(0.); float sd=r.x<0.?-1.:1.,k=(13.4-p.x*sd)/max(abs(r.x),.06),y=p.y+r.y*k; if(y<0.||y>26.||k>220.) return vec3(0.); vec3 h=vec3(13.4*sd,y,p.z-r.z*k); bool c=now_(h); gels(c); return rig(c?uShq.y:uShq.x,h,vec3(-sd,0.,0.),vec2(.04+k*.014))*uShq.w*(1.-uDark)*exp(-k*.014); }
`;
// ---------- light in the air: one shaft from here to there, as wide as you say at each end. iA = x,y,s,radius  iB = x,y,s,radius  iC = rgb, softness (1 dusty cone, 0 glass tube)
export const SHAFT_V = v => '#define NOLIT\n' + v + `
attribute vec4 iA,iB,iC; varying vec2 vU; flat varying vec4 vC; varying float vQ;
void main(){ vC=iC; vU=vec2(position.x*2.,position.y+.5); mat4 I=inverse(projectionMatrix); vec4 a=I*bend(iA.xyz,vec3(0.,0.,1.)),b=I*bend(iB.xyz,vec3(0.,0.,1.)); a/=a.w; b/=b.w; vec3 m=mix(a.xyz,b.xyz,vU.y); float r=mix(iA.w,iB.w,vU.y); vec3 s=cross(b.xyz-a.xyz,-m); float l=length(s); if(l<1e-4||m.z>-.5&&iC.w>.5){ gl_Position=vec4(2.,2.,2.,1.); return; } r=max(r,-m.z*.0016); m+=s/l*vU.x*r; vQ=smoothstep(2.,16.,-m.z)*mix(iA.w/max(r,.01),1.,.25); gl_Position=projectionMatrix*vec4(m,1.); }`;
export const SHAFT_F = f => f + `
varying vec2 vU; flat varying vec4 vC; varying float vQ;
void main(){ float x=abs(vU.x); vec3 c; if(vC.w>.5){ float e=1.-x; e=e*e*(3.-2.*e); float d=texture2D(uNoise,vec2(vR.x*.031+vR.z*.02+uT*.012,vR.y*.040-uT*.02)).r; c=vC.rgb*e*(.45+1.1*d)*vQ*smoothstep(1.,.75,vU.y); } else { float e=smoothstep(1.,.55,x); c=mix(vC.rgb,vec3(dot(vC.rgb,vec3(.34))),.35*smoothstep(.45,.0,x))*e; } gl_FragColor=vec4(hc(c*(1.-vFg.a*.7)*(1.-uDark)),1.); }`;
