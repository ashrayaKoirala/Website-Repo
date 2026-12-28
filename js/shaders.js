// All GLSL. Everything is lit in straight road space, then bent through the path table.
// Phone GPUs draw in tiles: they fly while they stay in one picture and crawl when they must store it, read it back and start another.
// So there is exactly ONE pass. No bloom chain, no mirrored city, no full-screen effects. Each surface is lit, fogged, colour-graded and finished where it is drawn,
// light is worked out per corner wherever corners are close together, and what used to be a screen effect (glow, wet reflections, double vision, warp) is geometry.
const LITV = `
vec3 nl(vec3 c){ return mix(vec3(1.,.80,.58)*dot(c,vec3(.42,.5,.42))*1.5,c,mix(.26,.62,uDrunk)); }
vec3 vL2(){ return mix(vL.bgr*vec3(1.,1.,1.05)+vec3(0.,.02,0.),vL,max(vTy.z,vTy.y)*.7); }
`;
const LF = `uniform sampler2D uLf; uniform float uLfB;
// light field: what the real signs and screens around this spot throw onto it. two heights, eight steps across the street, one every 4.5 m along it
vec3 lf(vec3 p){ float x=(clamp(p.x,-15.,15.)+16.)*.015625,v=(p.z+uLfB)*.00138888889; vec3 a=texture2D(uLf,vec2(x,v)).rgb,b=texture2D(uLf,vec2(x+.5,v)).rgb; vec3 c=mix(a,b,clamp((p.y-1.)*.125,0.,1.)); c*=c*5.; c/=1.+.55*max(c.r,max(c.g,c.b)); return c*(1.-uDark)*(.88+.20*uBeat); }
`;
export const VERT = `
precision highp float; precision highp sampler2D; uniform float uDark;
uniform sampler2D uPath; uniform float uS,uMir,uT,uBeat,uDance,uFog,uFlash,uLampK,uDrunk,uAwake,uPX,uBeam,uWarp; uniform vec3 uFogC,uAmb,uPtC; uniform vec4 uPt,uBoltP;
varying vec3 vR; varying vec3 vN; varying vec3 vV; varying float vD; varying vec3 vL; varying vec3 vLt; varying vec4 vFg; flat varying vec4 vTy; flat varying vec4 vEx;
vec4 pr(int i,int r){return texelFetch(uPath,ivec2(i,r),0);}
`+LITV+`
uniform sampler2D uLf; uniform float uLfB;
// light field: what the real signs and screens around this spot throw onto it. two heights, eight steps across the street, one every 4.5 m along it
vec3 lf(vec3 p){ float x=(clamp(p.x,-15.,15.)+16.)*.015625,v=(p.z+uLfB)*.00138888889; vec3 a=texture2D(uLf,vec2(x,v)).rgb,b=texture2D(uLf,vec2(x+.5,v)).rgb; vec3 c=mix(a,b,clamp((p.y-1.)*.125,0.,1.)); return c*c*5.*(1.-uDark)*(.88+.20*uBeat); }
vec3 vlight(vec3 p,vec3 n){
  vec3 a=uAmb*(.65+.35*n.y)+(vTy.x+vTy.w<.5?lf(p+n*1.2)*(.75+.25*n.y):vec3(0.))+uFlash*vec3(.45,.58,1.)*(.35+.65*n.y)*.55;
  if(uFlash>.004){ vec3 bd=uBoltP.xyz-p; float bq=dot(bd,bd); a+=uFlash*vec3(.66,.78,1.)*(max(dot(n,bd)*inversesqrt(bq),0.)*2.6+.12)*(uBoltP.w>0.?1.+5./(1.+bq*uBoltP.w):1.); }
  vec3 pd=uPt.xyz-p; float pq=dot(pd,pd); a+=uPtC*(max(dot(n,pd)*inversesqrt(pq+.01),0.)*.85+.15)/(1.+pq*uPt.w);
  if(vTy.x>.5){ vec3 q=vec3(4.6-p.x,7.2-p.y,0.),w=vec3(-4.6-p.x,7.2-p.y,0.); a+=mix(nl(vL),vL,.5)*(max(dot(n,normalize(q)),0.)/(1.+dot(q,q)*.02)+max(dot(n,normalize(w)),0.)/(1.+dot(w,w)*.02))*1.35*uLampK; }
  else if(vTy.w>.5) a+=vL*(.22+.5*exp(-pow(abs(abs(p.x)-9.3)*.45,1.2)))*(.5+.5*n.y)*uLampK*1.2;
  else { float z=mod(p.z+18.,36.)-18.; vec3 q=vec3(7.6-p.x,8.-p.y,z),w=vec3(-7.6-p.x,8.-p.y,z); float da=dot(q,q),db=dot(w,w),k=(p.z-uS-16.)/48.; a+=(nl(vL2())*max(dot(n,q),0.)*inversesqrt(da)/(1.+da*.016)+nl(vL)*max(dot(n,w),0.)*inversesqrt(db)/(1.+db*.016)*(1.-.75*vTy.z))*uLampK*2.15*(1.+.7*uAwake*exp(-k*k)); }
  float d=p.z-uS; if(d>1.5){ float w=(p.x-uPX)/(1.5+d*.17); a+=uBeam*vec3(1.,.93,.8)*exp(-w*w*1.3-d*.0143)*smoothstep(1.5,9.,d)*exp(-p.y*p.y/(2.+d*.35))*(max(n.z,0.)*.7+.45)*4.4; }
  return a; }
// rp = (x, y, s)   n = road-space normal (three axes: -z is forward)
vec4 bend(vec3 rp, vec3 n){
  float d=rp.z-uS; vD=d; float t=clamp((d+40.)/5.,0.,134.99); int i=int(t); float f=t-float(i);
  vec4 P=mix(pr(i,0),pr(i+1,0),f),Q=mix(pr(i,1),pr(i+1,1),f),W=mix(pr(i,2),pr(i+1,2),f),k=pr(i,3); vec3 R=Q.xyz,U=W.xyz,B=cross(R,U); vL=vec3(P.w,Q.w,W.w); vTy=vec4(k.x==1.,k.x==2.,k.x==4.,k.x==8.); vEx=vec4(0.,k.yzw);
  vec3 w=P.xyz+R*rp.x+U*rp.y,v=cameraPosition-w; vV=vec3(dot(v,R),dot(v,U),dot(v,B)); vR=rp; vN=n; float L=length(v);
  vFg=vec4((uFogC+nl(vL)*.020*uLampK+uFlash*vec3(.16,.2,.3))*(vTy.x>.5?.55:1.),1.-exp(-pow(L*uFog,1.4)));
#ifndef NOLIT
  vLt=vlight(rp,n);
#endif
  vec4 c=projectionMatrix*viewMatrix*vec4(w,1.);
  if(uWarp>.001){ vec2 q=c.xy/max(c.w,1.); float m=uWarp*smoothstep(7.,34.,d)*c.w; c.xy+=m*vec2(sin(q.y*3.5+uT*1.5)*.018+sin(q.y*1.6-uT*.9)*.026,cos(q.x*3.+uT*1.2)*.016+sin(q.x*1.5-uT*.7)*.014); } // the drunk sway of everything that is not your car, for free
  return c; }
float h1(float p){p=fract(p*.1031);p*=p+33.33;return fract(p*(p+p));}
`;
// the film: exposure, tone, colour, contrast, vignette. every surface ends here
export const GRADE = `
uniform vec4 uGr,uGs; uniform vec3 uGt;
vec3 grade(vec3 c){ c=max(c*uGt,0.)*uGr.x; float mx=max(c.r,max(c.g,c.b))+1e-4,t=min(mx*(2.51*mx+.03)/(mx*(2.43*mx+.59)+.14),1.); vec3 h=c*(t/mx); h=mix(h,vec3(t),clamp((mx-1.3)*.10,0.,.55)); float l=dot(h,vec3(.3,.59,.11)); h=max(mix(vec3(l),h,uGr.y),0.); h=mix(h,h*h*(3.-2.*h),.30); h=pow(h,vec3(.76));
  if(uGr.z>.01){ float rd=smoothstep(.20,.52,h.r-max(h.g,h.b)*1.5),g=dot(h,vec3(.32,.56,.12)); g=g*g*(3.-2.*g)*1.08; h=mix(h,mix(vec3(g),vec3(max(h.r,g)*1.15,.02,.03),rd),uGr.z); }
  vec2 q=gl_FragCoord.xy*uGs.xy-vec2(.5,.46); float v=dot(q,q); if(uGs.w>.01){ float f=step(.5,fract(uGt.z*0.+uGs.w)); } return h*(1.-v*uGs.z)*uGr.w; }
`;
export const FRAG = `
precision highp float; precision highp sampler2D; precision highp sampler2DArray;
uniform sampler2D uNoise,uStr; uniform float uAwake,uMB; uniform vec3 uSkyC; uniform vec3 uAmb,uFogC; uniform float uS,uT,uPX,uFlash,uDisco,uBeat,uLampK,uBeam,uFog,uDark,uWet,uRain,uSnow,uDrunk,uMir,uDance; uniform float uSpec[8]; uniform vec4 uPt,uBoltP; uniform vec3 uPtC;
varying vec3 vR; varying vec3 vN; varying vec3 vV; varying float vD; varying vec3 vL; varying vec3 vLt; varying vec4 vFg; flat varying vec4 vTy; flat varying vec4 vEx;
float h1(float p){p=fract(p*.1031);p*=p+33.33;return fract(p*(p+p));}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 h3(float p){vec3 q=fract(vec3(p)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
vec3 hue(float h){ h=fract(h); vec3 c=clamp(abs(fract(h+vec3(.93,.60,.27))*6.-3.)-1.,0.,1.); return c*c*(3.-2.*c)*vec3(1.,.92,1.)+vec3(.02,.03,.03); }
`+LITV+GRADE+LF+`
float mx3(vec3 c){ return max(c.r,max(c.g,c.b)); }
vec3 light(vec3 p,vec3 n){ return vLt; }
vec3 fogit(vec3 c){ return grade(mix(c,vFg.rgb,vFg.a)); }
vec3 hc(vec3 c){ return grade(c)*.80; } // for light that is added on top
// what the street shows in paint, glass and wet stone: one baked strip of real shopfronts and signs, found by following the ray to the wall
vec3 strip(float s,float y,float sd,float lod){ vec3 c=textureLod(uStr,vec2(s*.0078125+sd*.37,y*.03125),lod).rgb; return c*c*7.; }
vec3 street(vec3 r,vec3 p,float ro){ float sd=r.x<0.?-1.:1.,k=(13.6-p.x*sd)/max(abs(r.x),.05),y=p.y+r.y*k; if(y<0.||y>31.) return vec3(0.); return strip(p.z-r.z*k,y,sd,ro*5.+min(k*.016,3.))*exp(-k*.010)*clamp((31.-y)*.11,0.,1.)*(1.-uDark)*(1.+uBeat*.35); }
vec3 env(vec3 r,vec3 p,float ro){
  float up=r.y; vec3 c=mix(uFogC*2.4+vL*.10,uFogC*.5+uSkyC,clamp(up*1.6,0.,1.)); float sd=r.x<0.?-1.:1.,k=(7.6-p.x*sd)/max(abs(r.x),.06); vec3 lc=sd<0.?vL:vL2();
  if(vTy.x>.5){ float q=abs(r.x/max(r.y,.05)); c+=vL*smoothstep(.22,.05,abs(q-.62))*step(0.,up)*1.6*uLampK; }
  else { if(vEx.w<-.5||vEx.w>.5&&vEx.w<4.5||vTy.y+vTy.z+vTy.w>.5) c+=lc*exp(-abs(up-.17)*10.)*.35*uLampK; else c=c*.5+street(r,p,ro); if(vTy.w<.5){ float y=p.y+r.y*k-8.,z=p.z-r.z*k; z=(fract(z*.0277778+.5)-.5)*36.; c+=nl(lc)*exp(-(y*y*1.1+z*z*.30))*4.*uLampK*step(0.,up); } }
  if(up<0.) c=mix(c,vL*.05+uFogC*.4,clamp(-up*5.,0.,1.)); return c+uFlash*vec3(.5,.6,.9)*clamp(up*2.,0.,1.); }
vec3 lampspec(vec3 r,vec3 p,float k){ return vec3(0.); }
`;

const LAND = `
float ridge(float u){ u=fract(u); return u<.72?pow(u/.72,1.35):pow(1.-(u-.72)/.28,1.15); }
float dune(vec2 p){ float ax=abs(p.x),w=sin(p.y*.0067+p.x*.004)*2.2+sin(p.y*.019+1.7)*.55+sin(p.y*.041+p.x*.03)*.16; float a=ridge(p.x*.0125*(p.x<0.?-1.:1.)+w*.21+.15),h=.55+.45*sin(p.y*.0093+(p.x<0.?0.:2.4)); float b=ridge(p.x*.041+p.y*.0061+w*.33+.4); return (a*a*(3.-2.*a)*19.*h+b*2.1*(.4+.6*h))*smoothstep(23.,54.,ax)+(1.2+1.6*b)*smoothstep(26.,36.,ax)+.25*smoothstep(12.8,16.,ax); }
float land(vec2 p,float ar){ return ar>2.5&&ar<3.5?dune(p)-.12*smoothstep(9.6,13.,abs(p.x)):ar<-.5&&p.x<-12.?-max(-p.x-12.,0.)*.075:0.; }
`;
export const ROAD_V = '#define NOLIT\n' + VERT + LAND + `
void main(){ vec2 p=vec2(position.x,uS-position.z); float ar=pr(int(clamp((p.y-uS+40.)/5.,0.,134.)),3).w; gl_Position=bend(vec3(p.x,land(p,ar),p.y),vec3(0.,1.,0.)); }`;
const FLESH = `
uniform float uThroat,uCore;
vec3 flesh(vec2 q,vec3 n,float s,float wetk){ vec3 V=normalize(vV); vec2 gx=dFdx(q),gy=dFdy(q); gy.y+=(gy.y<0.?-1.:1.)*uMB*.022; vec4 a=textureGrad(uNoise,q*.55,gx*.55,gy*.55),b=textureGrad(uNoise,q*1.35+a.rg*.22,gx*1.35,gy*1.35); float ph=s*.36+1.2,rb=.5+.5*sin(ph),rib=rb*rb*rb*rb*rb; n=normalize(n+vec3((b.rg-.5)*.7,cos(ph)*.55*wetk)); float cd=max(uCore-s,0.),nr=exp(-cd*.0095),be=.75+.6*uBeat; vec3 hot=vec3(1.,.36,.06);
  vec3 al=mix(vec3(.13,.006,.014),vec3(.52,.17,.13),clamp(rib*.95+(a.b-.5)*.5,0.,1.)); al*=.55+.9*b.b; float w=(vR.x-uPX)/(1.8+vD*.20),hb=uBeam*exp(-w*w-vD*.014)*smoothstep(1.,8.,vD);
  float to=clamp(n.z*.8+.35,0.,1.); vec3 L=vec3(.20,.045,.06)+hot*(.05+1.7*nr)*be*to+vec3(1.,.86,.74)*hb*1.7+vec3(.55,.03,.42)*.30*(.5+.5*sin(s*.045)); vec3 c=al*L*1.5; float fr=pow(1.-clamp(dot(n,V),0.,1.),3.);
  c+=fr*(hot*(.04+.55*nr)*be*to+vec3(.30,.01,.09)*.35)*wetk; c+=(pow(max(dot(reflect(-V,n),vec3(0.,.06,1.)),0.),12.)*hot*(.08+1.1*nr)*be+pow(max(dot(n,V),0.),30.)*hb*.8)*wetk;
  float fa=clamp(1.5-fwidth(s)*.5,0.,1.),vw=fwidth(b.r)*1.1+.0035,ve=smoothstep(vw*2.2,vw*.4,abs(b.r-.5))*(.35+.65*(1.-rib)); float pu=pow(.5+.5*sin(s*.075-uT*8.),9.); c+=ve*fa*mix(vec3(1.,.02,.30),vec3(1.,.50,.06),.5+.5*sin(s*.02+a.r*6.))*(.10+1.9*pu*(.5+uBeat));
  return mix(c,vec3(.055,.003,.008)+hot*1.1*nr*nr*be,1.-exp(-vD*.0042)); }
`;
export const ROAD_F = FRAG + FLESH + LAND + `
uniform float uHigh; uniform sampler2DArray uGnd; uniform vec4 uMark[6]; uniform float uFlood,uMarkN;
void main(){
  float x=vR.x,s=vR.z,ax=abs(x),ar=vEx.w; bool sea=ar<-.5; float edge=9.5;
  if((vTy.y>.5||vTy.w>.5)&&ax>edge||vTy.x>.5&&ax>11.2||sea&&x<-33.||uHigh>.5&&ax>26.) discard;
  vec2 P=vec2(x,s),gX=dFdx(P),gY=dFdy(P); gY.y+=(gY.y<0.?-1.:1.)*uMB; float fx=fwidth(x)*.7+1e-4,fs=fwidth(s)*.7+1e-4+uMB*.5,near=clamp(1.4-fs*2.2,0.,1.); bool road=ax<8.7; float walk=step(8.72,ax)*step(ax,13.4);
#define AA(d,w,f) smoothstep((w)+(f),(w)-(f),abs(d))
  vec4 n2=texture2D(uNoise,P*vec2(.012,.0045));
  float ly=vEx.z; vec3 tint=vec3(.115,.118,.130); float sc=.25; if(ly>.5){ tint=vec3(.30,.29,.30); sc=.30; }
  if(road&&ly<.5&&vTy.x+vTy.w<.5){ vec2 pc=floor(P/vec2(3.6,13.)),pf=fract(P/vec2(3.6,13.)); float ph=h2(pc+3.),pm=step(.80,ph)*step(.08,pf.x)*step(pf.x,.92)*step(.12+ph*.1,pf.y)*step(pf.y,.55+.4*h2(pc+9.)); tint*=mix(1.,.66+.5*h2(pc+5.),pm); vec4 n4=texture2D(uNoise,P*vec2(.045,.018)+.2); float sm=smoothstep(.007+fx*.10,.0,abs(n4.b-.5))*smoothstep(.50,.62,n2.r)*near; tint*=1.-.50*sm; float r1=abs(mod(x+7.2,3.6)-1.8); tint*=1.-.20*exp(-pow((r1-.80)*3.4,2.))-.26*exp(-r1*r1*9.)*(.6+.8*n2.g); tint*=1.12; }
  if(!road){ if(vTy.z>.5||ar>2.5&&ar<3.5||sea&&x<0.){ bool sd=ar>2.5&&ar<3.5||sea; ly=sd?3.:4.; tint=sd?vec3(.70,.50,.31):vec3(.17,.11,.07); sc=.22; if(sea&&ax<13.4){ ly=1.; tint=vec3(.42,.38,.34); sc=.5; } } else if(vTy.x+vTy.y+vTy.w<.5){ ly=1.; tint=vec3(.30,.31,.30); sc=.62; } else ly=0.; }
  vec4 g=textureGrad(uGnd,vec3(P*sc,ly),gX*sc,gY*sc); vec3 alb=tint*g.a*2.2*(.62+.62*n2.g); if(road&&ar>2.5&&ar<3.5){ float e_=smoothstep(4.6,8.6,ax+(n2.r-.5)*7.),sn=smoothstep(.56,.74,texture2D(uNoise,vec2(x*.050+uT*.55,s*.021+sin(x*.4)*.02)).g)*smoothstep(.40,.60,texture2D(uNoise,vec2(x*.02+uT*.2,s*.006)).r); alb=mix(alb,vec3(.50,.33,.19)*(.6+.6*g.b),clamp(e_*.85+sn*.60,0.,.92)); } 
  float pud=clamp((n2.r*.62+n2.b*.22+uWet*.17-.06+uFlood*.5-(g.b-.5)*.18-.50)*9.,0.,1.)*uWet; if(!road) pud*=.6; pud=max(pud,uFlood*step(ax,16.));
  vec3 emi=vec3(0.); float dash=step(fract(s/9.),.38);
  if(vTy.w>.5){ alb=vec3(.03,.032,.045); alb*=1.-.4*AA(fract(s/10.)*10.-5.,.05,fs); emi+=vL*(AA(ax-9.2,.10,fx)*4.+AA(ax-7.35,.05,fx)*.9); float pw=(AA(ax-3.6,.06,fx)+AA(x,.06,fx))*step(fract(s/12.),.36); alb=mix(alb,vec3(.43,.52,.62),pw); }
  else if(road){ float rut=mod(x+7.2,3.6)-1.8; alb*=1.-.22*exp(-pow(abs(abs(rut)-.75)*3.,2.)); 
    if(ly<.5){ float pw=max(AA(ax-7.25,.07,fx),max(AA(ax-3.6,.065,fx),AA(x,.065,fx))*dash); if(vEx.y>.5){ float z=mod(s,360.); if(z<4.2&&ax<7.1) pw=max(pw,step(.5,fract(x/1.2))*.9); } alb=mix(alb,vec3(.47)*g.a*2.2,pw*(.45+.55*g.b)); 
      vec2 ce=vec2(ax-3.6,(fract(s/9.)-.69)*9.); emi+=exp(-dot(ce,ce)*mix(90.,12.,clamp(fs*1.1,0.,1.)))*vec3(1.,.93,.8)*2.6*uBeam*exp(-vD*.012)*step(0.,vD); }
    if(uDrunk>.15) emi+=AA(ax-3.6,.065,fx)*dash*hue(s*.006-uT*.2)*(uBeat*1.6+.1)*uDrunk*exp(-vD*.006); }
  else if(walk>.5) alb*=1.-.45*AA(ax-8.79,.05,fx);
  if((road||walk>.5)&&ar<4.5&&!(ar>2.5&&ar<3.5)){ float dq=mix(step(fract(s/5.),.42),.42,clamp(fs*.6-.6,0.,1.)),qa=(vD-14.)/42.; emi+=AA(ax-8.42,.055,fx)*dq*mix(nl(vL)*1.1,vL*2.6,.62)*(1.-uDark)*(1.+uBeat*.8+1.6*uAwake*exp(-qa*qa))*exp(-vD*.004); }
  if(uSnow>.01) alb=mix(alb,vec3(.5,.55,.63)*(.75+.25*n2.b),uSnow*(.25+.75*smoothstep(.35,.6,n2.b*.6+n2.g*.5+smoothstep(6.,8.6,ax)*.5)));
  float wet=uWet*(1.-uSnow*.8); if(vTy.x>.5) wet=max(.35,wet*.55); if(vTy.w>.5) wet=max(wet,.8); if(ly>2.5) wet*=.25; alb*=1.-.50*wet;
  // lamps, headlights, flashes: only what lands on a flat floor
  vec3 L=uAmb+uFlash*vec3(.45,.58,1.)*(.55+(uBoltP.w>0.?2.:.8)); float z=mod(s+18.,36.)-18.;
  if(vTy.x>.5) L+=mix(nl(vL),vL,.5)*(1./(1.+pow(ax-4.6,2.)*.05))*1.1*uLampK; else if(vTy.w>.5) L+=vL*(.22+.5*exp(-abs(ax-9.3)*.5))*uLampK*1.2;
  else { float da=(7.6-x)*(7.6-x)+z*z+64.,db=(7.6+x)*(7.6+x)+z*z+64.,q=(vD-16.)/48.; L+=(nl(vL2())*8.*inversesqrt(da)/(1.+da*.016)+nl(vL)*8.*inversesqrt(db)/(1.+db*.016)*(1.-.75*vTy.z))*uLampK*2.15*(1.+.7*uAwake*exp(-q*q)); if(ar>-.5&&ar<.5||ar>4.5) L+=vec3(1.,.66,.40)*.55*exp(-abs(13.4-ax)*.38)*(1.-uDark)*step(vTy.y+vTy.z,.5); }
  if(vD>1.5){ float w=(x-uPX)/(1.5+vD*.17); float w2=(abs(x-uPX)-.75-vD*.045)/(.75+vD*.085); L+=uBeam*vec3(1.,.93,.8)*(exp(-w*w*1.3-vD*.0143)*1.7+exp(-w2*w2*1.6-vD*.020)*2.1)*smoothstep(1.5,8.,vD); } if(vTy.x<.5) L+=uSkyC*5.+uFogC*.8;
  if(uPtC.x+uPtC.y+uPtC.z>.004){ vec3 pd=uPt.xyz-vR; float pq=dot(pd,pd); L+=uPtC*(max(pd.y*inversesqrt(pq+.01),0.)*.85+.15)/(1.+pq*uPt.w); }
  if(vTy.x+vTy.w<.5&&ax<40.) L+=lf(vec3(x,0.,s))*1.35*exp(-max(ax-13.,0.)*(ar>2.5&&ar<3.5?.028:.12));
  vec3 col=alb*L*1.12*(.7+.6*g.b);
  // the street, mirrored in wet asphalt: one ray, one lookup, drawn out by roughness
  if(wet>.03){ vec3 V=normalize(vV); vec2 nm=(g.rg-.5)*mix(.34,.03,pud)*(.25+.75*near); if(uFlood>.01) nm+=(n2.rb-.5)*.03*uFlood; if(uRain>.02&&near>.3){ vec2 q=P*1.4,ip=floor(q),fp=fract(q)-.5; float h=h2(ip),tt=fract(uT*1.7+h*7.),R=length(fp); nm+=fp/(R+.01)*sin((R-tt*.5)*44.)*smoothstep(.09,0.,abs(R-tt*.5))*(1.-tt)*.16*uRain*near; }
    vec3 r=reflect(-V,normalize(vec3(nm.x,1.,nm.y))); float f1=1.-clamp(V.y,0.,1.),fr=f1*f1*f1,ro=mix(.62,.05,pud); vec3 rf=mix(uFogC*2.2+vL*.05,uSkyC+uFogC*.6,clamp(r.y*1.5,0.,1.)); if((ar>-.5&&ar<.5||ar>4.5||sea)&&vTy.x+vTy.y+vTy.z+vTy.w<.5) rf+=street(vec3(r.x,r.y*mix(.8,1.,pud),r.z),vR,ro)*1.15*(sea?smoothstep(-.02,.10,r.x):1.); else rf+=(x<0.?vL:vL2())*.12*uLampK+uSkyC*1.5;
    col=mix(col,rf,clamp(wet*mix(.13,1.,pud)*(.04+.90*fr)*(road?.92:.30),0.,.85)); }
  if(ly>2.5&&ly<3.5&&!road){ L*=sea?1.:.50; vec3 V=normalize(vV); float e_=.6; float h0=land(P,ar); vec3 N=normalize(vec3(h0-land(P+vec2(e_,0.),ar),e_,h0-land(P+vec2(0.,e_),ar)));
    float w1=n2.r*7.+n2.g*3.,ph=(P.y*.62+P.x*.95+w1*1.6)*2.6,fd=clamp(1.3-fs*1.5,0.,1.),lee=smoothstep(.80,.62,N.y); float cr_=cos(ph),rp=cr_*(1.-.35*cr_); vec2 rip=vec2(.95,.62)*rp*.26*fd*fd*(1.-lee)*(.45+.9*n2.b); float big=(texture2D(uNoise,P*.045).r-.5)*.35; N=normalize(N+vec3(rip.x+big,0.,rip.y-big*.6)+vec3(g.r-.5,0.,g.g-.5)*.45*fd);
    vec3 md=normalize(vec3(.32,.42,1.)),mc=mix(vec3(.62,.60,.70),vec3(.42,.52,.78),.35)*(.26+uSkyC.b*2.2); float dl=clamp(3.2*dot(N*vec3(1.,.45,1.),md)+.10,0.,1.); vec3 al=mix(vec3(.62,.36,.19),vec3(.80,.56,.34),clamp(N.y*1.4-.45+n2.r*.35,0.,1.))*(.60+.55*g.a); al*=1.-.30*lee; al=mix(al,vec3(.30,.20,.13),smoothstep(16.5,13.2,ax)*(.35+.5*n2.g)*(sea?0.:1.)); if(sea) al=tint*(.62+.5*g.a); float wetS=sea?smoothstep(-19.,-25.,x):0.; al*=1.-.62*wetS;
    float hb=uBeam*exp(-pow((x-uPX)/(2.2+vD*.30),2.))*exp(-vD*.012)*smoothstep(1.,9.,vD); vec3 hl=vec3(1.,.93,.8)*hb*clamp(.35+2.2*(N.z*-.6+.35*N.y),0.,1.6);
    vec3 cs=al*(mc*dl*1.35+mix(vec3(.050,.018,.070),vec3(.030,.030,.075),clamp(N.y,0.,1.))*(sea?0.:1.)+uAmb*1.6+L*(sea?.55:.95)*(.6+.8*clamp(dot(N,normalize(vec3(-sign(x)*.7,.7,0.))),0.,1.))+hl*2.4);
    float ndv=clamp(dot(N,V),0.,1.),rm=pow(1.-ndv,4.5); cs+=rm*(uFogC*1.1+nl(vL)*.08*uLampK+mc*.30)*(1.-wetS*.5); cs*=(1.-.45*lee*(1.-dl))*(sea?1.:.72);
    vec3 H=normalize(md+V); cs+=mc*pow(max(dot(N,H),0.),24.)*(.16+2.2*wetS);
    float gs=mix(34.,9.,clamp(fs*4.,0.,1.)); vec2 gi=floor(P*gs); float gh=h2(gi),tw=h2(gi+floor(vec2(uPX*3.,uS*2.))); cs+=step(.986,gh)*step(.55,tw)*(mc*2.2+hl*5.+nl(vL)*.9*uLampK)*clamp(1.4-fs*5.,0.,1.);
    if(wetS>.01){ vec3 r=reflect(-V,normalize(N*vec3(.25,1.,.25))); cs=mix(cs,uSkyC*2.+uFogC*2.6+nl(vL)*.10*uLampK,wetS*(.10+.85*pow(1.-clamp(V.y,0.,1.),4.))); }
    col=mix(cs,col,uSnow); }
  col+=emi;
  if(uThroat>.5&&vTy.x>.5){ vec3 t=flesh(P*vec2(.045,.022),vec3(0.,1.,0.),s,.5)*(ax<8.7?.55:1.); float ln=AA(ax-3.6,.09,fx)+AA(x,.09,fx)+AA(ax-7.35,.12,fx),pu=pow(.5+.5*sin(s*.075-uT*8.),9.); t+=ln*vec3(1.,.42,.10)*(.35+1.6*pu*(.5+uBeat))*exp(-vD*.006); gl_FragColor=vec4(grade(t),1.); return; }
  if(uMarkN>.5) for(int i=0;i<6;i++){ vec4 m=uMark[i]; if(m.w>.001){ vec2 q=vec2(x-m.x,(s-m.y)*.6); float R=length(q),ring=smoothstep(.22,.05,abs(R-m.z*(1.25-.25*m.w)))+smoothstep(m.z,0.,R)*.35*(.5+.5*sin(uT*26.)); col+=ring*m.w*vec3(3.2,.35,.12); } }
  gl_FragColor=vec4(fogit(col),1.);
}`;
// Ribbons that follow the road: rails, tunnel tube, bridge cables
export const RIB_V = VERT + `
attribute vec2 aUV; varying vec2 vU; attribute vec3 aN;
void main(){ vU=aUV; gl_Position=bend(vec3(position.x,position.y,uS-position.z),aN); }`;
// the same tube is also a throat: it swells between its ribs and a swallow runs down it
export const TUBE_V = VERT + `
attribute vec2 aUV; varying vec2 vU; attribute vec3 aN; uniform float uThroat;
void main(){ vU=aUV; vec3 p=vec3(position.xy,uS-position.z); if(uThroat>.01){ float s=p.z,r=1.12+.11*sin(s*.36)+.15*sin(s*.083+1.)+.07*sin(s*.21-uT*7.)*(1.+uBeat*.6); vec2 c=vec2(0.,3.4); p.xy=mix(p.xy,c+(p.xy-c)*max(r,.95),uThroat*smoothstep(.2,2.2,p.y)); } gl_Position=bend(p,aN); }`;
export const TUBE_F = FRAG + FLESH + `
varying vec2 vU;
void main(){ if(vTy.x<.5) discard; vec3 n=normalize(vN); if(uThroat>.5){ gl_FragColor=vec4(grade(flesh(vec2(vU.x*2.,vR.z*.022),n,vR.z,1.)),1.); return; } float a=vU.x; vec2 g=vec2(a*22.,vR.z/1.1); vec2 f=abs(fract(g)-.5); float d=length(vV);
  vec3 ns=texture2D(uNoise,vec2(a*2.,vR.z*.02)).rgb; vec3 alb=vec3(.42,.4,.37)*(.55+.5*ns.r)*(.85+.25*h2(floor(g)));
  float gr=smoothstep(.46,.49,max(f.x,f.y))*exp(-d*.04); alb*=1.-.5*gr; float up=vR.y; if(up>4.3) alb*=.32; 
  alb*=.55+.45*smoothstep(0.,2.,up); float rib=step(fract(vR.z/20.),.05); alb*=1.-.5*rib;
  vec3 V=normalize(vV); vec3 c=alb*light(vR,n)*.85; vec3 r=reflect(-V,n);
  c+=vL*.12*pow(1.-max(dot(V,n),0.),4.)*uLampK;
  float st=smoothstep(.17,.13,abs(abs(vR.x)-4.6))*step(5.,up)*step(.07,fract(vR.z/12.)); c+=st*(vL*3.4+.6)*(1.+uBeat*.8)*uLampK;
  float eq=smoothstep(.12,.08,abs(up-1.15)); c+=eq*mix(vec3(.9,.2,.1),vL,.6)*(.35+1.8*uDrunk*uSpec[int(mod(floor(vR.z/3.),8.))])*uLampK;
  float ex=step(fract(vR.z/120.),.012)*smoothstep(.5,.4,abs(up-2.8)); c+=ex*vec3(.2,1.6,.6);
  gl_FragColor=vec4(fogit(c),1.); }`;
export const RAIL_F = FRAG + `
varying vec2 vU;
void main(){ float cov=1.; float y=vR.y; vec3 n=normalize(vN); vec3 c; 
  if(vTy.x>.5||vEx.w>2.5&&vEx.w<3.5||vEx.w>4.5&&vEx.w<5.5) discard;
  if(vEx.w>1.5&&vEx.w<2.5){ vec3 alb=vec3(.34)*(.6+.5*texture2D(uNoise,vR.zy*vec2(.1,.4)).r); c=alb*light(vR,n)*(1.-.6*step(fract(vR.z/4.),.012)); c+=smoothstep(.05,.02,abs(y-1.02))*vL*2.6*uLampK*(1.+uBeat*.5); c+=smoothstep(.035,.02,abs(y-.42))*vec3(1.,.35,.05)*step(.5,fract(vR.z/3.))*uBeam*1.6*exp(-vD*.01)*step(0.,vD); } else
  if(vTy.w>.5){ float e=smoothstep(.06,.02,abs(y-1.)); float p=smoothstep(.04,.02,abs(fract(vR.z/10.)-.5)*1.); if(e+p<.05) discard; c=vL*(e*4.+p*1.6+.05)*(1.+uBeat*.6); }
  else if(vTy.y>.5){ if(y>1.) discard; vec3 alb=vec3(.3)*(.6+.5*texture2D(uNoise,vR.zy*vec2(.1,.4)).r); c=alb*light(vR,n); c+=smoothstep(.05,.02,abs(y-.86))*vec3(1.,.6,.25)*step(.5,fract(vR.z/6.))*1.4; }
  else if(vTy.z>.5){ float post=step(fract(vR.z/4.),.05); float band=step(.45,y)*step(y,.82); if(band+post*step(y,.8)<.5) discard; float cr=.6+.4*sin((y-.45)*17.); c=vec3(.42)*cr*light(vR,n)*band+vec3(.05)*post*(1.-band); c+=step(fract(vR.z/12.),.02)*band*uBeam*vec3(1.6,.9,.3)*exp(-vD*.012)*step(0.,vD); }
  else { if(y>1.02||mod(vR.z,60.)<7.) discard; float px=fwidth(vR.z)+uMB*.5; float bar=smoothstep(.022+px,.022-px*.3,abs(fract(vR.z/.24)-.5)*.24)*step(.14,y)*step(y,.92); bar=mix(bar,.30*step(.14,y)*step(y,.92),smoothstep(.05,.16,px)); float rl=smoothstep(.05,.03,abs(y-.96))+smoothstep(.04,.025,abs(y-.14)); float po=smoothstep(.05+px,.05-px*.3,abs(fract(vR.z/2.4)-.5)*2.4); float a=max(max(bar,rl),po); if(a<.04) discard; cov=a; c=vec3(.20,.24,.21)*light(vR,n)+vL*.03*uLampK; }
  gl_FragColor=vec4(fogit(c),cov); }`;
export const CABLE_F = FRAG + `
varying vec2 vU;
void main(){ if(vTy.y<.5||vEx.w>1.5) discard; float y=vR.y; float u=fract(vR.z/240.)*2.-1.; float h=4.+58.*u*u; float fy=fwidth(y)+.02; float w=.22+fy*.5;
  float m=smoothstep(w+fy,w-fy,abs(y-h)); float px=fwidth(vR.z)+.02; float z=(fract(vR.z/12.)-.5)*12.; float sp=smoothstep(.05+px,.05-px*.2,abs(z))*step(y,h)*.8;
  float a=max(m,sp); vec2 q=vec2((fract(vR.z/6.)-.5)*6.,y-h); float bl=exp(-dot(q,q)*16.); if(a<.25&&bl<.05) discard;
  vec3 c=vec3(.10,.11,.13)*light(vR,normalize(vN))+m*uAmb*.4; float k=.5+.5*sin(vR.z*.05-uT*5.); c+=bl*mix(vec3(1.5,1.35,1.1),hue(vR.z*.002+uT*.05)*2.2,uDrunk)*(1.3+k*uBeat*2.); gl_FragColor=vec4(fogit(c),1.); }`;

// Instanced world objects. iA = x,y,s,rot  iB = scale xyz, seed  iC = params
const INST = VERT + `
attribute vec4 iA,iB,iC; varying vec3 vLp; flat varying vec4 vC; flat varying vec4 vB;
vec3 rotY(vec3 p,float a){float c=cos(a),s=sin(a);return vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c);}
bool gone(){ return iB.x==0.||iA.z<uS-46.||iA.z>uS+632.; }
`;
export const BLD_V = '#define NOLIT\n' + INST + `
uniform float uLean;
void main(){ vC=iC; vB=iB; if(gone()){gl_Position=vec4(2.,2.,2.,1.);return;}
  vec3 lp=position*iB.xyz; vLp=lp; float h=lp.y; float sd=iB.w;
  lp.y*=1.+uBeat*.10*uDance*step(.3,h1(sd*91.)); float k=h*h*.0016*uDance; float ld=iA.z-uS; lp.x-=sign(iA.x)*min(h*h*.00042,5.)*uLean*exp(-ld*ld*.00012)*step(abs(iA.x),36.); lp.x+=sin(uT*2.1+sd*40.)*k*3.; lp.z+=cos(uT*1.7+sd*30.)*k*1.5; 
  vec3 r=rotY(lp,iA.w); gl_Position=bend(vec3(iA.x+r.x,iA.y+r.y,iA.z-r.z),rotY(normal,iA.w)); }`;
// modelled parts. aA = how open the spot is (dark where parts meet). They grow out of the wall between far and near
export const KIT_V = INST + `
attribute float aA; varying float vA; uniform float uLean;
void main(){ vC=iC; vB=iB; vA=aA; float d=iA.z-uS; if(iB.x==0.||d<-46.||d>FAR_){gl_Position=vec4(2.,2.,2.,1.);return;} vec3 lp=position*iB.xyz; if(FAR_==230.) lp*=smoothstep(FAR_,FAR_*.86,d); else lp.x*=smoothstep(FAR_,FAR_*.72,d); vLp=position; vec3 r=rotY(lp,iA.w); float h=iA.y+r.y; r.x-=sign(iA.x)*min(h*h*.00042,5.)*uLean*exp(-d*d*.00012)*step(abs(iA.x),36.)*step(iC.x,.5); gl_Position=bend(vec3(iA.x+r.x,h,iA.z-r.z),normalize(rotY(normal/iB.xyz,iA.w))); }`;
export const BLDM_F = '';
export const BLD_F = FRAG + `
varying vec3 vLp; flat varying vec4 vC; flat varying vec4 vB; uniform vec4 uFk[12]; uniform float uHigh; uniform sampler2D uShop; uniform sampler2DArray uFac,uFae; uniform vec4 uFd[12];
void main(){
  float sd=vB.w,H=vB.y; vec3 rs=h3(sd*517.),lp=vLp;
  if(abs(vN.y)>.5){ float e=min(vB.x*.5-abs(lp.x),vB.z*.5-abs(lp.z)); vec3 rf=vec3(0.); if(uHigh>.5){ vec2 q=lp.xz/3.4,g=fract(q)-.5; float h=h2(floor(q)+sd*91.); rf=(uAmb*.9+uSkyC*2.+vec3(.010,.011,.015))*(.55+.5*h)*(h>.72?1.+1.6*smoothstep(.40,.34,max(abs(g.x),abs(g.y))):1.)+step(.955,h)*vec3(1.,.72,.40)*exp(-dot(g,g)*22.)*1.2; } gl_FragColor=vec4(fogit(rf+uAmb*.08+vL*.006+uFlash*.05+smoothstep(.5,.1,e)*(hue(vC.z)*vC.w*1.5+.01)),1.); return; }
  bool sx=abs(vN.x)>.5; float fullw=sx?vB.z:vB.x,u=(sx?lp.z:lp.x)+fullw*.5,y=lp.y; bool up_=vR.y-lp.y>.6; float base=up_?0.:4.6,yy=y-base; vec3 c;
  vec3 L=uAmb*.95+lf(vR)*exp(-max(vR.y-9.,0.)*.11)*(sx?1.5:.9)+nl(sx&&vR.x>0.?vL2():vL)*exp2(-max(vR.y-4.,0.)*.085)*.62*(.62+.38*cos(vR.z*.1745329))*uLampK*(sx?.95:.45)+uFlash*vec3(.50,.62,1.)*(.25+max(dot(vN,normalize(uBoltP.xyz-vR)),0.)*1.6)+uPtC/(1.+dot(uPt.xyz-vR,uPt.xyz-vR)*uPt.w)*.7;
  if(yy>0.||up_){ // the ray-traced wall: lit by a street, a = glass. second layer: the rooms behind it
    vec4 D=uFd[int(vC.y+.5)]; float nc=max(1.,floor(fullw*D.z/D.x+.3)); vec2 t=vec2(u*nc/(D.z*fullw)+floor(rs.x*4.)/D.z,yy/D.y),g0=t*D.zw; float fw=max(fwidth(g0.x),fwidth(g0.y)),fr=clamp((fw-.45)*1.4,0.,1.);
    float mb=sx?uMB*.22*nc/(D.z*fullw):0.; vec2 tx=dFdx(t),ty=dFdy(t); if(abs(tx.x)>abs(ty.x)) tx.x+=tx.x<0.?-mb:mb; else ty.x+=ty.x<0.?-mb:mb; vec3 V=normalize(vV); float vn=max(sx?abs(V.x):abs(V.z),.16),near=smoothstep(95.,45.,vD); vec4 e4=textureGrad(uFae,vec3(t,vC.y),tx,ty); vec2 dp0=vec2((sx?V.z:V.x)/vn*nc/(D.z*fullw),V.y/vn/D.y); if(near>.01){ float h0=(e4.a-.5)*2.4; vec2 t1=t+dp0*clamp(h0,-.5,.1)*near; float h1_=(textureGrad(uFae,vec3(t1,vC.y),tx,ty).a-.5)*2.4; t=t+dp0*clamp(mix(h0,h1_,.6),-.5,.1)*near; e4=textureGrad(uFae,vec3(t,vC.y),tx,ty); } vec4 a=textureGrad(uFac,vec3(t,vC.y),tx,ty); vec3 e=e4.rgb; vec2 id=floor(g0); id.x=mod(id.x,97.); id+=floor(vec2(sd*61.,sd*17.)); float r=h2(id),r2=fract(r*71.37+id.y*.37);
    float ld=vD-26.,lit=vC.x+.40*uAwake*exp(-ld*ld*.0011)*step(.35,r2),on=mix(step(r,lit),lit,fr); if(uDance>.01){ float eq=step(floor(yy/D.y*D.w)*D.y/D.w/(H-base),uSpec[int(mod(id.x+floor(sd*64.),8.))]*1.15); on=mix(on,eq,uDance*step(.35,rs.y)); }
    vec3 tc=r2>.86&&fr<.5?hue(r*9.+rs.x)*2.6:mix(vec3(1.,.86,.66),vec3(.80,.92,1.2),step(.62,fract(r*13.7+rs.y))*.8+.1); if(uDance>.01) tc=mix(tc,hue(vC.z+yy/H*.35)*2.4,uDance*.8*step(.35,rs.y)); 
    c=a.rgb*a.rgb*mix(vec3(1.),vec3(.55,.55,.62)+rs*.75,.55)*L*1.55; { vec4 K=uFk[int(vC.y+.5)]; float px_=fullw/nc*K.x,qx=abs(fract(u/px_+.5)-.5)*px_,fh=D.y/D.w*max(K.y,1.),qy=fract(yy/fh)*fh; float ao=1.-.55*exp(-qx/(K.z*1.6+.05))-(K.y>.5?.50*exp(-(fh-qy)/(K.w*2.2)):0.); c*=max(ao,.25); } vec3 rg=uSkyC*.7+uFogC*.55+vL*.018*uLampK; if(near>.01&&vTy.x+vTy.y+vTy.z+vTy.w<.5){ vec3 r=reflect(-V,vec3(vN.x,0.,vN.z)+vec3(0.,(h2(id+7.)-.5)*.05,(h2(id+3.)-.5)*.06)); float f=.10+.90*pow(1.-min(vn,1.),3.); rg=mix(rg,street(r,vR,.10)*1.15+rg*.6,f*near); } c=mix(c,rg,a.a*.92)+e*e*5.8*on*(.34+.95*fract(r2*7.3))*tc*(1.-uDark)*(1.+uBeat*.10); }
  else { // the shopfront: one baked picture, sign and all
    float nR=max(1.,floor(fullw/6.4)),sw=fullw/nR,k=floor(u/sw),fx=fract(u/sw),so=h2(vec2(k,floor(sd*733.))); bool open=so<.62+.2*step(.5,vEx.y)+.18*uAwake; float id=open?floor(fract(so*37.3)*12.):12.+floor(fract(so*37.3)*4.); if(sx&&vR.x<0.) fx=1.-fx; vec2 uv=(vec2(mod(id,4.),3.-floor(id*.25))+vec2(fx*.985+.0075,y/4.6*.985+.0075))*.25; vec2 sx_=vec2(dFdx(u/sw),dFdx(y/4.6))*.25,sy_=vec2(dFdy(u/sw),dFdy(y/4.6))*.25; float mb=sx?uMB/sw*.030:0.; if(abs(sx_.x)>abs(sy_.x)) sx_.x+=sx_.x<0.?-mb:mb; else sy_.x+=sy_.x<0.?-mb:mb;
    // a room behind the glass: walk the eye ray to the back wall. What stands in the window stays put, what is behind slides past it
    vec3 V=normalize(vV); float ww=sx?abs(V.x):abs(V.z),al=sx?V.z:V.x,fy=y/4.6; float in_=smoothstep(.03,.06,min(fx,1.-fx))*smoothstep(.70,.64,fy)*smoothstep(.10,.16,fy)*(open?1.:0.); float dir=sx&&vR.x<0.?-1.:1.; { vec2 p0=vec2((fx-.5)*sw,(fy-.42)*4.6); vec3 rd=vec3(-al*dir,-V.y,max(ww,.10)); rd/=rd.z; float hw=sw*.465,dp=3.1; float tx=rd.x>0.?(hw-p0.x)/rd.x:rd.x<0.?(-hw-p0.x)/rd.x:99.; float ty=rd.y>0.?(1.36-p0.y)/rd.y:rd.y<0.?(-1.62-p0.y)/rd.y:99.; float tz=clamp(min(dp,min(tx,ty)),0.,dp); vec3 hp=vec3(p0+rd.xy*tz,tz); vec2 pj=hp.xy/(1.+hp.z*.155)/vec2(sw,4.6)+vec2(.5,.42); vec2 q2=mix(vec2(fx,fy),clamp(pj,vec2(.045,.09),vec2(.955,.71)),in_); uv=(vec2(mod(id,4.),3.-floor(id*.25))+q2*.985+.0075)*.25; }
    vec3 t=textureGrad(uShop,uv,sx_,sy_).rgb; float glz=pow(1.-min(ww,1.),3.)*in_;  c=t*t*2.7*(1.-uDark)*(1.+uBeat*.30)*(vC.y>8.5&&vC.y<9.5?.25:1.)+L*.022; c+=glz*(vL*.35*uLampK+uSkyC*2.); }
  if(vC.w>2.5&&y>base){ // the whole face is a screen
    vec2 q=vec2(u,yy),cq=(floor(q/.42)+.5)*.42; float t=uT*.55+sd*30.,mo=floor(rs.x*4.),v2; if(mo<1.) v2=.5+.5*sin(cq.y*.16-t*3.+sin(cq.x*.22+t)*2.2); else if(mo<2.) v2=step(cq.y/(H-base),uSpec[int(mod(floor(cq.x/2.6)+sd*40.,8.))]*1.25+.06); else if(mo<3.) v2=smoothstep(.35,.0,abs(fract((cq.x+cq.y)*.045-t*.7)-.5))+.12; else v2=smoothstep(1.3,.0,abs(length((cq-vec2(fullw*.5,(H-base)*.45))*vec2(1.,.8))-mod(t*13.,60.)))+.10;
    vec2 dp=abs(fract(q/.42)-.5); float dt=mix(smoothstep(.48,.30,max(dp.x,dp.y)),.62,clamp(fwidth(q.x)*3.,0.,1.)); c=mix(c,mix(hue(vC.z+.36)*.55,hue(vC.z),clamp(v2,0.,1.))*(.10+.85*v2)*(1.+uBeat*.6)*dt*1.35*(1.-uDark)+.004,step(.5,min(u,fullw-u))*step(yy,H-base-1.)*.96); }
  if(vC.w>.5){ float fy=fwidth(y)*.6; c+=smoothstep(.20+fy,.12,abs(y-(H-.5)))*vC.w*hue(vC.z)*(1.5+uBeat*1.2)*(1.-uDark); if(vC.w>1.5) c+=smoothstep(.22,.1,min(u,fullw-u))*step(base,y)*hue(vC.z)*(1.2+uBeat)*(1.-uDark); }
  gl_FragColor=vec4(fogit(c),1.);
}`;
export const KIT_F = FRAG + `
varying vec3 vLp; varying float vA; flat varying vec4 vC; flat varying vec4 vB; uniform vec4 uFcol[12]; uniform float uHigh;
void main(){ vec3 n=normalize(vN),V=normalize(vV); if(!gl_FrontFacing) n=-n; int m=int(vC.x+.5); vec3 al=vec3(.3),emi=vec3(0.); float gl=0.,ro=.5; float w=texture2D(uNoise,vR.zy*.16+vR.x*.11).r,dirt=texture2D(uNoise,vec2(vR.z*.37+vR.x*.3,vR.y*.045)).g;
  if(m==0){ vec3 rs=h3(vB.w*517.); al=uFcol[int(vC.y+.5)].rgb*mix(vec3(1.),vec3(.55,.55,.62)+rs*.75,.55)*1.30*vC.z; al*=(.72+.5*w)*(1.-.38*smoothstep(.45,.75,dirt)); }
  else if(m==1){ al=vec3(vC.y)*vec3(.92,.96,1.05)*(.7+.5*w); gl=.5; ro=.45; }
  else if(m==2){ al=vec3(.95,.58,.16)*(.8+.3*w); gl=1.; ro=.32; }
  else if(m==3){ float v=smoothstep(.05,.0,abs(texture2D(uNoise,vR.zy*.23+vR.xx*.2).b-.5)); al=vec3(.80,.77,.72)*(1.-.35*v); gl=.35; ro=.2; }
  else if(m==4){ al=vec3(.06,.05,.05); vec2 g=vec2((abs(n.x)>.5?vLp.z:vLp.x)*max(vB.x,vB.z)*2.2,vLp.y*vB.y*2.2); if(vC.z>.5) g=vec2(atan(vLp.z,vLp.x)*vC.z,vLp.y*vB.y*2.2); vec2 f=fract(g)-.5; float ch=step(.34,fract((floor(g.x)+floor(g.y))*.333-uT*1.7-floor(uBeat*1.9)*.33)); float lod=clamp(1.5-fwidth(g.x)*2.,0.,1.); emi=(vC.y>.98?vec3(1.,.62,.26):hue(vC.y))*mix(.42,smoothstep(.40,.12,length(f))*1.9,lod)*(.25+1.*ch)*(1.+uBeat*.5); }
  else if(m==5){ float s=vC.w>.5?atan(vLp.z,vLp.x)*2.546:vLp.z*vB.z*1.35; float fw=fwidth(s),st=smoothstep(.25-fw,.25+fw,abs(fract(s)-.5)); vec3 h=hue(vC.y)*.75+.02; al=mix(vC.z>.5?h:vec3(.78,.74,.66),h*.55+vec3(.02),st)*(.8+.3*w); if(vC.z<.5) al=mix(vec3(.80,.76,.68),h,st); }
  else if(m==6){ al=mix(vec3(dot(hue(vC.y),vec3(.33))),hue(vC.y),vC.z)*vC.w*(.8+.35*w); gl=.12; ro=.3; }
  else if(m==7){ vec3 h=hue(vC.y); float pw=vC.z>0.?vC.z:1.,fa=max(dot(n,V),0.); vec2 e2=abs(n.x)>.5?vec2(abs(vLp.z)*vB.z,abs(vLp.y-.5)*vB.y):abs(n.y)>.5?vec2(abs(vLp.x)*vB.x,abs(vLp.z)*vB.z):vec2(abs(vLp.x)*vB.x,abs(vLp.y-.5)*vB.y); vec2 hf=abs(n.x)>.5?vec2(vB.z,vB.y)*.5:abs(n.y)>.5?vec2(vB.x,vB.z)*.5:vec2(vB.x,vB.y)*.5; float ed=min(hf.x-e2.x,hf.y-e2.y),big=smoothstep(.35,.9,min(hf.x,hf.y));
    float px_=clamp(1.4-fwidth(ed)*9.,0.,1.); vec2 g=fract((e2)/.24)-.5; float dotm=mix(.55,smoothstep(.46,.18,length(g))*1.25,px_); float wv=.45+.55*sin(e2.x*.9-uT*2.1+vB.w*40.)*sin(e2.y*.7+uT*1.3); vec3 panel=h*dotm*(.16+.42*wv*wv)+h*smoothstep(.16,.05,ed)*1.7+vec3(1.)*smoothstep(.09,.03,ed)*.5; vec3 tube=h*(.9+1.1*fa)+vec3(1.,.95,.9)*pow(fa,7.)*.75; emi=mix(tube,panel,big)*pw*(1.+uBeat*.55); al=vec3(.02); }
  else if(m==8){ al=vec3(.02,.03,.04); gl=1.; ro=.08; }
  else if(m==9){ al=vec3(vC.y)*(.75+.4*w)*(1.-.45*smoothstep(.45,.8,dirt)); }
  else { al=vec3(.22,.12,.06)*vC.y*(.6+.7*texture2D(uNoise,vec2(atan(vLp.z,vLp.x)*1.7,vR.y*.05)).r); }
  float up=.5+.5*n.y; vec3 L=vLt+uAmb*.7+(nl(n.x*vR.x>0.?vL:vL2()))*exp2(-max(vR.y-4.,0.)*.085)*(.10+.34*max(-n.y,0.)+.20*abs(n.z))*uLampK+uSkyC*3.*up; if(uHigh>.5) L+=uAmb*1.5+uSkyC*3.; float ao=mix(.28,1.,vA); vec3 c=al*L*ao*1.1;
  if(gl>.01){ vec3 r=reflect(-V,n); float f=.06+.94*pow(1.-max(dot(n,V),0.),4.); vec3 e=(vTy.x+vTy.y+vTy.z+vTy.w<.5?street(r,vR,ro):uSkyC*2.+vL*.1)*1.1+uSkyC*max(r.y,0.)*2.; c+=(m==2?al*1.25:vec3(mix(.25,1.,f)))*e*gl*ao; if(m==2) c+=al*pow(max(dot(n,V),0.),3.)*.10; }
  c+=pow(1.-max(dot(n,V),0.),4.)*(uFogC*1.4+vL*.05)*ao*.5; gl_FragColor=vec4(fogit(c+emi*(1.-uDark)),1.); }`;
// generic boxes / poles: colour in iC.rgb, emissive in iC.w
export const BOX_V = INST + `
attribute float aE; varying float vE;
void main(){ vC=iC; vB=iB; vE=aE; if(gone()){gl_Position=vec4(2.,2.,2.,1.);return;} vec3 lp=position*iB.xyz; vLp=lp; vec3 r=rotY(lp,iA.w);
  float h=max(0.,iA.y+r.y); r.x+=sin(uT*2.6+iA.z*.3)*h*h*.012*uDance*aE;
  gl_Position=bend(vec3(iA.x+r.x,iA.y+r.y,iA.z-r.z),rotY(normal,iA.w)); }`;
export const BOX_F = FRAG + `
varying vec3 vLp; flat varying vec4 vC; flat varying vec4 vB;
void main(){ vec3 n=normalize(vN); vec3 al=vC.rgb; float wn=texture2D(uNoise,vR.zy*.13+vR.x*.1).r; if(vB.z>12.1&&vB.z<12.3&&vB.y<2.7){ bool en=abs(n.z)>.5; float q=(en?vLp.x*1.6:vLp.z)*3.4,fw=fwidth(q); float co=mix(smoothstep(.25,.40,abs(fract(q)-.5)),.45,smoothstep(.3,.9,fw)); al*=.55+.75*co; float ed=min(min(vLp.y,vB.y-vLp.y),en?vB.x*.5-abs(vLp.x):vB.z*.5-abs(vLp.z)); al*=mix(.55,1.,smoothstep(.05,.11,ed)); al=mix(al,vec3(.13,.05,.02),smoothstep(.55,.75,texture2D(uNoise,vec2(vR.z*.31,vR.y*.09+vR.x)).g)*.6); float lt=step(.62,texture2D(uNoise,vec2(floor(vR.z*2.5)*.13+vR.x,.3)).r)*step(abs(vLp.y-1.7),.32)*step(abs(vLp.z),3.6)*(en?0.:1.); al=mix(al,vec3(.6),lt*.5); } vec3 c=al*light(vR,n)*(.6+.7*wn); if(vC.w<-.5) c=vec3(.004); else if(vC.w>2.5){ float gq=smoothstep(190.,150.,vD); c=mix(vec3(1.,.03,.02),vec3(.02,1.,.42),gq)*(4.+2.*gq)*step(length(vLp.xy/vB.xy-vec2(0.,.5)),.5); } else if(vC.w>1.5){ vec2 q=vec2((fract(vLp.x/1.05)-.5)*1.05,vLp.y-.06-.05*sin(vLp.x*3.)); float b=exp(-dot(q,q)*420.),bw=fwidth(vLp.x); float a=mix(b*5.,.34*step(abs(q.y),.09),smoothstep(.2,.8,bw)); if(a<.08&&vLp.y<.19) discard; c=vC.rgb*a*(1.-uDark)*(1.+uBeat*.6)+.003; } else c=mix(c,vC.rgb*3.*(1.-uDark),vC.w); gl_FragColor=vec4(fogit(c),1.); }`;
export const LAMP_V = INST + `
attribute float aE; varying float vE;
void main(){ vC=iC; vB=iB; vE=aE; if(gone()){gl_Position=vec4(2.,2.,2.,1.);return;} vec3 lp=position; lp.x*=iB.x; 
  float h=lp.y; lp.x+=sin(uT*2.6+iA.z*.13)*h*h*.022*uDance; lp.z+=cos(uT*2.1+iA.z*.2)*h*h*.012*uDance; vLp=lp;
  gl_Position=bend(vec3(iA.x+lp.x,iA.y+lp.y,iA.z-lp.z),vec3(normal.x*iB.x,normal.yz)); }`;
export const LAMP_F = FRAG + `
varying float vE; flat varying vec4 vC;
void main(){ vec3 c=vec3(.06,.065,.07)*(light(vR,normalize(vN))+vL*.3*uLampK); c=mix(c,(nl(vL)*3.+.4)*uLampK,step(.5,vE)); gl_FragColor=vec4(fogit(c),1.); }`;

// atlas quads: neon signs, billboards, trees, people. iC = cell, mode, hue, glow
export const SIGN_V = INST + `
varying vec2 vU; uniform vec3 uGrid; uniform float uBk;
void main(){ vC=iC; vB=iB; if(gone()){gl_Position=vec4(2.,2.,2.,1.);return;} vec2 q=position.xy; vU=(vec2(mod(iC.x,uGrid.x),uGrid.y-1.-floor(iC.x/uGrid.x))+(q*vec2(uBk,1.)+.5)*.985+.0075)/uGrid.xy;
  vec3 lp=vec3(q*iB.xy,0.); if(iB.z<0.) lp=vec3(-lp.y,lp.x,0.); // blade signs turn sideways
  if(iC.y>2.5){ float h=q.y+.5; float b=iC.y>3.5?1.:.25; lp.x+=sin(uT*(iC.y>3.5?8.5:1.5)+iB.w*40.)*h*h*b*(iC.y>3.5?.16+.3*uBeat:.5+uDance*2.); if(iC.y>3.5) lp.y+=abs(sin(uT*4.27+iB.w*9.))*.14*h; }
  vLp=lp; vec3 r=rotY(lp,iA.w); gl_Position=bend(vec3(iA.x+r.x,iA.y+r.y,iA.z-r.z),rotY(vec3(0.,0.,1.),iA.w)); }`;
export const SIGN_F = FRAG + `
uniform sampler2D uAtlas; varying vec2 vU; flat varying vec4 vC; flat varying vec4 vB;
void main(){ vec4 t=texture2D(uAtlas,vU); float md=vC.y,cov=1.; vec3 c;
  if(md>2.5){ cov=clamp((t.a-.42)/max(fwidth(t.a),.02)+.5,0.,1.); if(cov<.02) discard; vec3 n=normalize(vec3(-sign(vR.x)*.5,.35,.6)); c=t.rgb*light(vR,n)*.75; c=mix(c,vec3(.55,.62,.62)*light(vR,vec3(0.,1.,0.)),uSnow*smoothstep(.35,.6,t.g*3.)*.7); if(md>3.5) c=vec3(.006,.008,.007)+vL*.02; }
  else { cov=clamp((t.a-.5)/max(fwidth(t.a),.02)+.5,0.,1.); if(cov<.02) discard; vec3 b=pow(t.rgb,vec3(2.2)); if(md>1.5) c=b*(light(vR,vec3(0.,0.,1.))*.8+.10)*1.3;
    else { float k=1.-.8*step(.94,h1(floor(uT*15.)+vB.w*77.))*step(.72,h1(vB.w*31.)); float dead=step(.965,h1(vB.w*913.)); c=b*vC.w*k*(1.-dead)*(1.+uBeat*(.35+uDrunk*.8))*(1.-uDark)+b*light(vR,vec3(0.,0.,1.))*.25; } }
  gl_FragColor=vec4(fogit(c),cov); }`;

// trees: ray-traced cards that turn to face you, with their own normals so headlights and lightning model them
export const TREE_V = INST + `
varying vec2 vU; varying float vA; uniform float uGust;
void main(){ vC=iC; vB=iB; if(gone()){gl_Position=vec4(2.,2.,2.,1.);return;} vec2 q=position.xy; float fl=iC.y>.5?-1.:1.; vU=(vec2(mod(iC.x,4.),1.-floor(iC.x/4.))+vec2(q.x*fl,q.y)*vec2(.994,.997)+.5)*vec2(.25,.5); float h=q.y+.5; vec3 lp=vec3(q.x*iB.x,h*iB.y,0.); float w=h*h; lp.x+=(sin(uT*1.1+iB.w*40.)*.35+sin(uT*2.7+iB.w*91.+h*3.)*.14+uGust*(1.2+.8*sin(uT*3.1+iB.w*17.)))*w*iB.y*.03*(1.+uDance*2.); lp.y-=abs(uGust)*w*.02*iB.y; vA=atan(iA.x-uPX,max(iA.z-uS+4.,.5)); vLp=lp; vec3 r=rotY(lp,-vA); gl_Position=bend(vec3(iA.x+r.x,iA.y+r.y,iA.z-r.z),vec3(0.,0.,1.)); }`;
export const TREE_F = FRAG + `
uniform sampler2D uAtlas; varying vec2 vU; varying float vA; flat varying vec4 vC; flat varying vec4 vB; varying vec3 vLp;
void main(){ vec4 t=texture2D(uAtlas,vU); float a=(t.a-.42)/max(fwidth(t.a),.05)+.5; if(a<.02) discard; vec3 m=vec3(.5,t.g*1.4,.5),n=vec3(0.,0.,1.); vec3 alb=t.rgb*t.rgb*.62*mix(vec3(1.),vec3(1.5,.62,.75),vC.z); vec3 c=alb*(light(vR,n)*1.25+nl(vL)*.10*uLampK+uAmb*1.4); c+=alb*nl(vL)*.45*uLampK*exp(-abs(vLp.y-7.)*.15);
  c=mix(c,vec3(.50,.56,.62)*light(vR,vec3(0.,1.,.2)),uSnow*smoothstep(.45,.75,m.y+m.z*.3)*.8); if(vC.w>.5&&vU.y<.36&&t.r>t.g*.9){ vec2 b=vec2(vLp.x*3.+vLp.y*.8,vLp.y*2.2); float g=smoothstep(.42,.12,length(fract(b)-.5)),fw=fwidth(b.y); c+=mix(g,.22,smoothstep(.25,.8,fw))*vec3(3.,1.9,.85)*(1.-uDark)*(.8+.5*sin(uT*2.+floor(b.y)*1.7)); }
  gl_FragColor=vec4(fogit(c),clamp(a,0.,1.)); }`;
// people: sixteen-frame loops rendered from real animation. iB = width,height,walk speed,seed  iC = row,first frame,count,clothes hue
export const PPL_V = INST + `
varying vec2 vU; 
void main(){ vC=iC; vB=iB; float w=mod(uT*abs(iB.z)+iB.w*46.,46.),sv=iA.z+(iB.z==0.?0.:sign(iB.z)*(w-23.)); float en=iB.z==0.?1.:smoothstep(0.,2.,w)*smoothstep(46.,44.,w); if(iB.x==0.||sv<uS-20.||sv>uS+260.||en<.01){gl_Position=vec4(2.,2.,2.,1.);return;} float f=iC.y+mod(floor(uT*(iC.z>12.?9.6:iB.z==0.?2.2:9.)+iB.w*37.),iC.z); vec2 q=position.xy; vU=(vec2(f,5.-iC.x)+vec2(q.x*.97,q.y*.99)+.5)*vec2(.0625,.166667); float a=atan(iA.x-uPX,max(sv-uS+4.,.5)); vec3 lp=vec3(q.x*iB.x,(q.y+.5)*iB.y*en,0.); lp.y+=iC.z>12.?abs(sin(uT*4.27+iB.w*9.))*.05*uBeat:0.; vLp=lp; float c=cos(a),s=sin(a); vec3 r=vec3(lp.x*c,lp.y,lp.x*s); gl_Position=bend(vec3(iA.x+r.x,iA.y+r.y,sv-r.z),vec3(0.,.2,1.)); }`;
export const PPL_F = FRAG + `
uniform sampler2D uAtlas; varying vec2 vU; flat varying vec4 vC; flat varying vec4 vB; varying vec3 vLp;
void main(){ vec4 t=texture2D(uAtlas,vU); float a=(t.a-.45)/max(fwidth(t.a),.06)+.5; if(a<.02) discard; vec3 b=t.rgb*t.rgb; float mx=mx3(b),mn=min(b.r,min(b.g,b.b)),sat=(mx-mn)/(mx+.001); float hh=vC.w; if(hh>0.){ float k=6.28318*hh,cs=cos(k),sn=sin(k); vec3 w=vec3(.57735); vec3 rb=b*cs+cross(w,b)*sn+w*dot(w,b)*(1.-cs); b=mix(b,max(rb,0.),smoothstep(.45,.75,sat)*step(.12,mx)); } vec3 c=b*(light(vR,normalize(vec3(-sign(vR.x)*.35,.3,.8)))*.95+vec3(.30,.20,.14)*(1.-uDark)+uAmb); gl_FragColor=vec4(fogit(c),clamp(a,0.,1.)); }`;
// light hanging under the lamps, only as visible as the air is wet
export const CONE_V = '#define NOLIT\n' + INST + `
varying vec2 vU; uniform float uHaze;
void main(){ vC=iC; vB=iB; if(gone()||uHaze<.02){gl_Position=vec4(2.,2.,2.,1.);return;} vec2 q=position.xy; float h=.5-q.y,wd=mix(.35,3.6,h); vU=vec2(q.x*2.,h); float a=atan(iA.x-uPX,max(iA.z-uS+4.,.5)); vec3 lp=vec3(q.x*2.*wd,(q.y+.5)*8.2,0.); float c=cos(a),s=sin(a); gl_Position=bend(vec3(iA.x+lp.x*c,lp.y,iA.z-lp.x*s),vec3(0.,0.,1.)); }`;
export const CONE_F = FRAG + `
varying vec2 vU; uniform float uHaze; flat varying vec4 vC;
void main(){ float x=abs(vU.x),e=pow(1.-x,1.7)*exp(-vU.y*1.9)*smoothstep(0.,.04,vU.y)*smoothstep(1.,.75,vU.y); float n=texture2D(uNoise,vec2(vR.x*.05+uT*.03,vR.y*.05-uT*.05)).r; float q=(vR.z-uS-16.)/48.; vec3 c=mix(nl(vC.x>0.?vL2():vL),vC.x>0.?vL2():vL,.35)*e*(.35+.9*n)*uHaze*uLampK*(1.+.8*uAwake*exp(-q*q))*smoothstep(3.,14.,vD); gl_FragColor=vec4(hc(c*exp(-vD*.004)),1.); }`;
// leaves, paper, petals: tumbling through a box of air around the car
export const AIR_V = `
precision highp float; attribute vec4 iA; uniform vec4 uW; uniform vec3 uOff,uC1,uC2,uLA,uLB; uniform float uS,uPX,uLampK,uFlash,uT; varying vec3 vCl; varying vec2 vU;
void main(){ vU=position.xy*2.; vec3 B=vec3(26.,9.,64.); vec3 p=mod(iA.xyz*B+uOff*(.8+.4*iA.w)+vec3(sin(uT*1.3+iA.w*50.),sin(uT*1.9+iA.w*80.)*.6,0.),B); p=vec3(p.x-13.,p.y*.9+.05-cameraPosition.y,-p.z+4.); if(iA.w>uW.x){gl_Position=vec4(2.,2.,2.,1.);return;} float a=uT*(2.+iA.w*5.)+iA.w*60.,b=uT*(1.4+iA.x*3.)+iA.y*30.; vec3 ex=vec3(cos(a),sin(a)*cos(b),sin(a)*sin(b)),ey=normalize(cross(ex,vec3(sin(b),.3,cos(b)))); float sz=uW.y*(.5+iA.y); vec3 w=p+cameraPosition+(ex*position.x+ey*position.y*.62)*sz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); if(gl_Position.w<1.1) gl_Position=vec4(2.,2.,2.,1.);
  float s=uS-w.z,z=mod(s+18.,36.)-18.; vec3 la=vec3(7.6-w.x,8.-w.y,z),lb=vec3(-7.6-w.x,8.-w.y,z); vec3 c=(uLA*exp(-dot(la,la)*.020)+uLB*exp(-dot(lb,lb)*.020))*2.4*uLampK+.05; float d=-w.z; if(d>1.){ float h=(w.x-uPX)/(1.2+d*.2); c+=vec3(1.,.95,.86)*exp(-h*h*1.4)*exp(-d/30.)*exp(-pow((w.y-.7)/(.8+d*.10),2.))*3.; } c+=uFlash*vec3(.6,.7,1.); vCl=mix(uC1,uC2,fract(iA.z*7.3))*c*(.35+.65*abs(normalize(cross(ex,ey)).y)); }`;
export const AIR_F = `precision highp float; varying vec3 vCl; varying vec2 vU; void main(){ float x=vU.x,y=vU.y; if(y*y+x*x*(1.+x*.35)>1.) discard; vec3 c=vCl*(1.-.45*smoothstep(.10,.0,abs(y))); gl_FragColor=vec4(pow(min(c*1.7+.03,vec3(1.)),vec3(.8)),1.); }`;

// billboards that always face the camera (particles, glows, pickups). iA = x,y,s,size  iB = stretch,rot,kind,seed  iC = rgba
export const FX_V = '#define NOLIT\n' + VERT + `
attribute vec4 iA,iB,iC; uniform vec3 uDbl; varying vec2 vU; flat varying vec4 vC; varying vec4 vK; varying vec3 vPt,vLu; varying float vY;
void main(){ vU=position.xy*2.; vC=iC; vK=vec4(floor(iB.z),fract(iB.z),iB.w,iA.w); if(iA.w<=0.||iA.z<uS-30.){gl_Position=vec4(2.,2.,2.,1.);return;} vec4 p=bend(iA.xyz,vec3(0.,1.,0.)); float fd=vK.x==0.||vK.x>3.5&&vK.x<5.5?1.:smoothstep(iA.w*.55,iA.w*1.9+1.5,p.w); if(p.w<.4||fd<=.01){gl_Position=vec4(2.,2.,2.,1.);return;} vC.a*=fd; vec4 w=inverse(projectionMatrix)*p; w/=w.w; float c=cos(iB.y),s=sin(iB.y); vec2 q=position.xy*vec2(1.,iB.x)*iA.w; q=vec2(q.x*c-q.y*s,q.x*s+q.y*c); vY=iA.y+q.y; float nr=1.-min(min(iA.w*.35,1.2)/max(-w.z,.6),.5); w.xyz*=nr; w.xy+=q*nr; gl_Position=projectionMatrix*vec4(w.xyz,1.); if(uDbl.z>.001){ if(vK.x>.5){gl_Position=vec4(2.,2.,2.,1.);return;} gl_Position.xy+=uDbl.xy*gl_Position.w*smoothstep(8.,30.,gl_Position.w); vC.a*=uDbl.z; } vec3 pd=uPt.xyz-iA.xyz; vPt=uPtC/(1.+dot(pd,pd)*uPt.w); vec3 ln=mix(vec3(1.,.80,.58)*dot(vL,vec3(.42,.5,.42))*1.5,vL,mix(.26,.62,uDrunk)); vLu=ln*uLampK; }`;
// kinds: 0 glow, 1 smoke, 2 shock ring, 3 fire, 4 spark streak, 5 exhaust jet, 6 spray, 7 electric burst.  alpha 0 adds light, alpha 1 covers
export const FX_F = FRAG + `
varying vec2 vU; flat varying vec4 vC; varying vec4 vK; varying vec3 vPt,vLu; varying float vY;
float fb(vec2 p){ return texture2D(uNoise,p).r*.6+texture2D(uNoise,p*2.3+.37).g*.4; }
vec3 fire(float t){ return vec3(1.,.25,.03)*smoothstep(0.,.45,t)*1.5+vec3(1.,.55,.12)*smoothstep(.35,.78,t)*3.2+vec3(1.,.86,.62)*smoothstep(.74,1.05,t)*5.; }
vec3 lit(vec3 n){ float up=.5+.5*n.y; return uAmb*2.2+vLu*(.07+.24*up)+.010+uFlash*vec3(.55,.68,1.)*(.35+.9*up)+min(vPt,vec3(1.1,.95,.85))*(.45+.55*up); }
void main(){ float k=vK.x,sd=vK.y,age=vK.z,r=length(vU); if(r>1.&&k!=4.) discard; vec4 o; float soft=smoothstep(-.02,.45,vY);
  if(k<.5) o=vec4(vC.rgb*pow(1.-r,2.6),0.);
  else if(k<1.5){ vec2 q=vU*.17+sd*vec2(7.,3.)+vec2(0.,-uT*.02); float n=clamp((fb(q)-.5)*2.1+.5,0.,1.),m=clamp((fb(q+vec2(.03,.05))-.5)*2.1+.5,0.,1.); float d=(1.-r)*1.15+(n-.62)*1.9*(.30+.70*r); float a=smoothstep(.02,.95,d)*soft; vec3 nn=normalize(vec3(vU*.8+vec2(n-m,n-m)*5.,sqrt(max(1.-r*r,.04)))); o=vec4(vC.rgb*lit(nn),1.)*a; }
  else if(k<2.5){ float w=mix(.20,.045,age),an=atan(vU.y,vU.x); float a=exp(-pow((r-.80)/w,2.))*(.35+1.1*texture2D(uNoise,vec2(an*.32,sd)).r)*smoothstep(1.,.93,r); o=vec4(vC.rgb*a,0.); }
  else if(k<3.5){ vec2 q=vU*vec2(.20,.17)+vec2(sd*5.,sd*3.-uT*.30); float n=fb(q); float h=(1.-r)*1.4+(n-.5)*2.1-age*1.0; o=vec4(fire(clamp(h,0.,1.1))*vC.rgb,smoothstep(-.1,.35,h)*age*.8)*mix(1.,soft,.6); }
  else if(k<4.5){ float x=vU.x,y=vU.y; float e=smoothstep(1.,.35,abs(y))*(.35+.65*smoothstep(-1.,.8,y)); o=vec4((vC.rgb*exp(-x*x*9.)*.8+vec3(1.,.86,.66)*exp(-x*x*34.)*dot(vC.rgb,vec3(.55)))*e*step(abs(x),1.),0.); }
  else if(k<5.5){ float an=atan(vU.y,vU.x); float n=texture2D(uNoise,vec2(an*.35+sd,uT*1.7+sd*3.)).r; float R=r*(1.25-.5*n); o=vec4(vec3(6.,5.6,5.4)*exp(-R*R*46.)+vec3(.12,.36,1.5)*exp(-pow((R-.27)/.13,2.))*.9+vec3(2.2,.72,.12)*exp(-R*5.6)*(.2+n)*pow(max(1.-r,0.),.6),0.)*vec4(vC.rgb,0.); }
  else if(k<6.5){ vec2 q=vU*.30+sd*vec2(9.,5.)+vec2(0.,uT*.12); float n=fb(q),g=texture2D(uNoise,q*5.).b; float a=pow(1.-r,1.2)*smoothstep(.30,.72,n+(g-.5)*.35)*soft; vec3 L=lit(vec3(0.,.6,.8)); o=vec4(vC.rgb*L*1.25,.55)*a; }
  else { float an=atan(vU.y,vU.x); float ray=pow(texture2D(uNoise,vec2(an*.9+sd*9.,sd+floor(uT*36.)*.137)).r*1.35,6.); o=vec4(vC.rgb*(exp(-r*7.)*3.+ray*7.*pow(1.-r,1.6)),0.); }
  float f=1.-vFg.a*.6; o*=vC.a*vec4(f,f,f,1.); float w=smoothstep(.0,.35,o.a); o.rgb=mix(hc(o.rgb),grade(o.rgb/max(o.a,.05))*o.a,w); gl_FragColor=o; }`;

// ground decals: contact shadows (mode 0) and headlight pools (mode 1)
export const DEC_V = '#define NOLIT\n' + INST + `varying vec2 vU;
void main(){ vC=iC; vB=iB; vU=position.xz*2.; if(gone()){gl_Position=vec4(2.,2.,2.,1.);return;} vec3 r=rotY(vec3(position.x*iB.x,0.,position.z*iB.z),iA.w); gl_Position=bend(vec3(iA.x+r.x,.03,iA.z-r.z),vec3(0.,1.,0.)); gl_Position.z-=.0006*gl_Position.w; }`;
export const SHAD_F = FRAG + `varying vec2 vU; flat varying vec4 vC;
void main(){ vec2 q=abs(vU); float a; if(vC.x>.5){ float t=clamp(vU.y*.5+.5,0.,1.),w=mix(.66,.98,t),so=mix(.16,.62,t); a=smoothstep(w,w-so,q.x)*smoothstep(1.,.35,t)*smoothstep(0.,.05,t)*exp(-t*1.1); } else a=smoothstep(1.,.45,q.x)*smoothstep(1.,.62,q.y); gl_FragColor=vec4(vec3(1.-a*.88*vC.w),1.); }`;
export const POOL_F = FRAG + `varying vec2 vU; flat varying vec4 vC; flat varying vec4 vB;
void main(){ float t=clamp(.5-vU.y*.5,0.,1.); float w=vU.x/(.25+.75*t); float a=exp(-w*w*3.)*smoothstep(0.,.12,t)*pow(1.-t,1.6)*smoothstep(1.,.8,abs(vU.x)); if(vB.w>.5){ vec2 q=abs(vU)*vec2(1.,1.); float e=length(max(q-vec2(.42,.62),0.)*vec2(1.7,2.6)); a=pow(max(1.-e,0.),2.2); } gl_FragColor=vec4(hc(vC.rgb*a*vC.w*(1.-vFg.a)),1.); }`;

// Cars. local axes: -z nose. iA = x,y,s,yaw  iB = roll,pitch,brake,seed  iC = rgb, state(1 lights on, +2 blink L, +4 blink R)
export const CAR_V = VERT + `
attribute vec4 iA,iB,iC; attribute float aG; varying vec3 vLp; varying float vG; flat varying vec4 vI; flat varying vec4 vC; varying vec3 vNl;
void main(){ if(iC.w<0.||iA.z<uS-46.||iA.z>uS+632.){gl_Position=vec4(2.,2.,2.,1.);return;} vLp=position; vG=aG; vI=iB; vC=iC; vec3 p=position,n=normal; vNl=normal;
  float c=cos(iB.x),s=sin(iB.x); p.xy=mat2(c,s,-s,c)*(p.xy-vec2(0.,.4))+vec2(0.,.4); n.xy=mat2(c,s,-s,c)*n.xy;
  c=cos(iB.y);s=sin(iB.y); p.yz=mat2(c,s,-s,c)*(p.yz-vec2(.5,0.))+vec2(.5,0.); n.yz=mat2(c,s,-s,c)*n.yz;
  c=cos(iA.w);s=sin(iA.w); p=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c); n=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c);
  gl_Position=bend(vec3(iA.x+p.x,iA.y+p.y,iA.z-p.z),n); }`;
export const CAR_F = FRAG + `
uniform vec4 kA,kB,kC,kD; uniform sampler2D uPlate; uniform float uTail,uMetal,uGhost; varying vec3 vLp; varying float vG; flat varying vec4 vI; flat varying vec4 vC; varying vec3 vNl;
float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float cov(float d){return smoothstep(fwidth(d)*.8+.002,-fwidth(d)*.8,d);}
void main(){
  vec3 lp=vLp,n=normalize(vN),V=normalize(vV); if(!gl_FrontFacing) n=-n; float z=lp.z,ax=abs(lp.x); vec3 nl=normalize(vNl); float style=kB.w;
  vec3 r=reflect(-V,n); float ndv=max(dot(n,V),0.); float fr=.04+.96*pow(1.-ndv,5.); vec3 L=light(vR,n); L=mix(vec3(dot(L,vec3(.36,.44,.30))),L,.6); L=L/(1.+max(L.r,max(L.g,L.b))*.55); vec3 e=env(r,vR,.5);
  vec3 col=vC.rgb; float gloss=1.;
  // panel seams
  float side=smoothstep(.55,.8,abs(nl.x)); float seam=0.; if(style<1.5){ seam=max(cov(abs(z-kB.x)-.007),cov(abs(z-kA.x+.15)-.007))*side; seam=max(seam,cov(abs(z-kB.x-1.05)-.007)*side*step(style,.6)*step(.5,style)); }
  float mt=texture2D(uNoise,lp.xz*3.+lp.y*2.).r; vec3 c=col*(L*.62+uAmb*.4)*(1.+uMetal*.6*pow(ndv,2.)) ;
  c+=e*(fr*.9+.07*uMetal*col*2.+.045)+lampspec(r,vR,90.)*(.75+fr*2.)+lampspec(r,vR,18.)*col*.28*uMetal; c*=1.-seam*.8;
  // lower trim
  float trim=cov(lp.y-kD.w); c=mix(c,vec3(.02)*L+e*fr*.35,trim);
  if(style>2.5){ // truck trailer
    if(z>kA.y){ float rb=.75+.25*step(.5,fract(z*1.3)); c=mix(c,vec3(.20,.22,.26)*rb*min(L,vec3(.75))+e*.12,step(.9,lp.y)*.85); if(nl.z>.6){ float dr=cov(abs(lp.x)-.02); c=vec3(.34)*L*(1.-dr*.7)+e*.06; float ch=step(.5,fract((lp.x+lp.y)*1.6)); if(lp.y<1.25&&lp.y>.95) c=mix(vec3(.9),vec3(1.3,.06,.04),ch)*(L*.5+uBeam*.5*exp(-max(vD,0.)*.02)); }
      float mk=cov(length(vec2(fract(z/1.5)-.5,(lp.y-1.0)))*1.5-.07)*side+cov(length(vec2(fract(z/1.5)-.5,(lp.y-3.35)))*1.5-.07)*side; c+=mk*vec3(3.,1.1,.15); }
  } else if(style>1.5&&style<2.5){ // night bus: lit saloon
    float b=cov(box(vec2(mod(z+20.,1.45)-.725,lp.y-1.95),vec2(.64,.5),.08))*side*step(kA.y+.1,z)*step(z,kC.y-.3); vec3 v=vec3(V.z,V.y,abs(V.x)); float qz=z-v.x/max(v.z,.2)*.9,qy=lp.y-v.y/max(v.z,.2)*.9; float seat=step(qy,1.62)*step(.25,fract(qz/.9)); float hd=step(length(vec2(fract(qz/.9)-.6,(qy-1.83)*1.1)),.14)*step(.5,h1(floor(qz/.9)+vI.w*50.)); vec3 inr=mix(vec3(1.25,1.12,.85),vec3(.10,.13,.3),seat)*(1.-hd*.9); c=mix(c,inr*1.1+e*fr,b); 
    if(nl.z>.6){ float rw=cov(box(vec2(lp.x,lp.y-2.3),vec2(.85,.4),.08)); c=mix(c,vec3(1.,.85,.6)*.8,rw); float ds=cov(box(vec2(lp.x,lp.y-2.95),vec2(.7,.13),.03)); c=mix(c,vec3(2.6,1.2,.1)*step(.35,texture2D(uNoise,vec2(lp.x*.35+vI.w,.2)).g),ds); }
  }
  // glass
  float ws=smoothstep(kA.x,kA.x+.04,z)*smoothstep(kA.y+.02,kA.y-.03,z), rw=smoothstep(kA.z-.02,kA.z+.03,z)*smoothstep(kA.w,kA.w-.04,z); float ing=smoothstep(.07,.11,vG);
  float sg=smoothstep(.10,.14,vG)*smoothstep(.93,.88,vG)*side*smoothstep(kA.x+.28,kA.x+.32,z+vG*-.0)*smoothstep(kA.w-.25,kA.w-.29,z)*(style<2.5?1.:step(z,kA.y+1.)); sg*=1.-cov(abs(z-kB.x)-.045)*.95; if(style>1.5&&style<2.5) sg*=step(z,kA.y+.6);
  float gl=max(max(ws,rw*step(style,1.5))*ing*(1.-side)*smoothstep(1.02,.98,ax/(kC.z*.80)),sg);
  vec3 g=vec3(.006,.008,.011)+e*(fr*.75+.03)+lampspec(r,vR,240.)*1.6; c=mix(c,g,gl);
  // lights
  float on=step(.5,vC.w); float st=vC.w; float bR=step(4.,st),bL=step(2.,st-bR*4.); float bk=step(.5,fract(uT*1.7));
  if(nl.z<-.25||z<kC.x+.45){ float d=box(vec2(ax-kC.z*.68,lp.y-kB.y),vec2(kC.z*.2,style<.5?.035:.075),.03); float h=cov(d)*step(z,kC.x+.5); vec3 hl=vec3(1.,.95,.86); c=mix(c,hl*(.04+7.*on),h); 
    if(style<.5){ float bar=cov(box(vec2(lp.x,lp.y-kB.y-.035),vec2(kC.z*.86,.009),.005))*step(z,kC.x+.5); c+=bar*on*vec3(2.6,2.8,3.2);} else { float gr=cov(box(vec2(lp.x,lp.y-kB.y+.05),vec2(kC.z*.36,.09),.03))*step(nl.z,-.5); c=mix(c,vec3(.03)+e*.2*step(.5,fract(lp.y*22.)),gr);} 
    c+=cov(box(vec2(ax-kC.z*.86,lp.y-kB.y+.02),vec2(.05,.05),.02))*step(z,kC.x+.6)*vec3(4.,1.7,.1)*bk*(lp.x>0.?bR:bL); }
  if(z>kC.y-.42){ float br=vI.z; vec3 red=vec3(1.,.035,.03); float t;
    if(style<.5){ t=cov(box(vec2(lp.x,lp.y-kB.z),vec2(kC.z*.88,.016),.012)); float c2=cov(abs(box(vec2(ax-kC.z*.66,lp.y-kB.z),vec2(kC.z*.2,.052),.03))-.009); t=max(t,c2); }
    else if(style<1.5) t=cov(box(vec2(ax-kC.z*.70,lp.y-kB.z),vec2(kC.z*.2,.07),.03)); else t=cov(box(vec2(ax-kC.z*.80,lp.y-kB.z),vec2(.09,.16),.03));
    float ty=.72+.28*step(.35,fract(ax*18.)); c=mix(c,red*(.04+(1.8+br*8.)*on)*ty*uTail,t*step(.0,nl.z+.3)); 
    if(style<1.5) c+=cov(box(vec2(lp.x,lp.y-kA.z*.0-kD.z),vec2(.32,.012),.005))*red*br*7.*step(z,kA.w+.1);
    c+=cov(box(vec2(ax-kC.z*.86,lp.y-kB.z-.0),vec2(.05,.05),.02))*vec3(4.5,1.8,.1)*bk*(lp.x>0.?bR:bL);
    vec2 pu=vec2(lp.x/.52+.5,(lp.y-kB.z+.24)/.13+.5); if(nl.z>.35&&pu.x>0.&&pu.x<1.&&pu.y>0.&&pu.y<1.) c=texture2D(uPlate,pu).rgb*(.55+L*.4); 
    if(style<.5){ float df=cov(box(vec2(lp.x,lp.y-.30),vec2(kC.z*.62,.09),.04)); c=mix(c,vec3(.01)+.05*step(.6,fract(lp.x*7.)),df*step(0.,nl.z)); float ex=cov(abs(length(vec2(ax-.52,(lp.y-.33)))-.055)-.012); c=mix(c,vec3(.5)*L+e*.6,ex*step(0.,nl.z)); } }
  if(vI.w>2.){ if(vI.w<3.){ float sg2=cov(box(vec2(ax,lp.y-(kC.w)-1.),vec2(1.),.0)); } }
  // wheel wells
  if(ax>kC.z*.80){ float w1=length(vec2(z-kD.x,lp.y-kC.w)),w2=length(vec2(z-kD.y,lp.y-kC.w)); float a=min(w1,w2)-kC.w*1.13; c=mix(c,vec3(.004),cov(a)); }
  c=mix(c,vec3(1.2,.95,.2)*(1.5+sin(uT*30.)),uGhost*.35*fr*4.);
  gl_FragColor=vec4(fogit(c),1.);
}`;
export const WHEEL_V = VERT + `
attribute vec4 iA,iB; varying vec3 vLp; varying float vSp;
void main(){ if(iB.x==0.){gl_Position=vec4(2.,2.,2.,1.);return;} vec3 p=position*vec3(iB.y,iB.x,iB.x); vLp=vec3(position.x,position.y,position.z); vSp=iB.w; float c=cos(iA.w),s=sin(iA.w); vec3 n=normal; p=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c); n=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c); gl_Position=bend(vec3(iA.x+p.x,iA.y+p.y,iA.z-p.z),n); }`;
export const WHEEL_F = FRAG + `
varying vec3 vLp; varying float vSp;
void main(){ vec3 n=normalize(vN),V=normalize(vV); float r=length(vLp.yz); vec3 L=light(vR,n); vec3 c=vec3(.018)*L; if(abs(vLp.x)>.45){ float a=atan(vLp.y,vLp.z)+uT*37.; float sp=smoothstep(.25,.6,abs(sin(a*2.5))); sp=mix(.45,sp,vSp); vec3 al=vec3(.42,.43,.46)*(L*.9+env(reflect(-V,n),vR,.15)*.8); if(r<.74){ c=mix(vec3(.01),al,sp*smoothstep(.72,.66,r)*.8+smoothstep(.03,.0,abs(r-.70))+smoothstep(.2,.17,r)); if(r>.25&&r<.5) c+=vec3(.05,.006,.004)*(1.-sp)*L*3.; } } gl_FragColor=vec4(fogit(c),1.); }`;

export const WHALE_V = VERT + `
uniform vec4 uWh; uniform vec2 uWhA; attribute float aF; varying vec3 vLp; varying float vF;
void main(){ vec3 p=position; vLp=p; vF=aF; float k=p.z; float w=sin(uT*1.25-k*.075)*(k+12.)*.09*step(-12.,k)+sin(uT*1.25)*1.2; p.y+=w; if(aF>.5&&aF<1.5) p.y+=sin(uT*1.25+1.)*(abs(p.x)-4.)*.45; float c=cos(uWhA.x),s=sin(uWhA.x); p.xy=mat2(c,s,-s,c)*p.xy; vec3 n=normal; n.xy=mat2(c,s,-s,c)*n.xy; c=cos(uWhA.y);s=sin(uWhA.y); p=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c); n=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c); gl_Position=bend(vec3(uWh.x+p.x,uWh.y+p.y,uWh.z-p.z),n); }`;
export const WHALE_F = FRAG + `
uniform vec4 uWh; varying vec3 vLp; varying float vF;
void main(){ vec3 n=normalize(vN),V=normalize(vV); if(!gl_FrontFacing) n=-n; float fr=pow(1.-abs(dot(n,V)),2.6); float bel=smoothstep(.1,-.5,n.y); vec3 base=mix(vec3(.014,.040,.042),vec3(.17,.22,.20),bel); base*=.7+.6*texture2D(uNoise,vLp.xz*.02).r; if(bel>.2&&vLp.z<2.) base*=.62+.38*smoothstep(.2,.5,abs(fract(vLp.x*.9)-.5));
  vec3 c=base*(uAmb*2.4+vL*.55*max(-n.y,0.)*uLampK+.10); vec2 g=vLp.zx*vec2(.42,.55)+vLp.y*.3; vec2 id=floor(g); vec2 f=fract(g)-.5; float h=h2(id); float sp=smoothstep(.16*h+.05,0.,length(f-(vec2(h,h2(id+5.))-.5)*.5))*step(.45,h); vec3 gl=mix(vec3(.0,.85,1.),vec3(1.,.05,.55),smoothstep(-.2,.6,sin(vLp.z*.12+uT))); c+=sp*gl*(1.3+uBeat*2.6)*(1.-bel*.6); c+=fr*gl*.55*(1.+uBeat); 
  float ln=smoothstep(.16,.0,abs(vLp.y-.6-sin(vLp.z*.16)*.7))*step(vF,.5); c+=ln*gl*(1.5+1.5*sin(vLp.z*.5-uT*6.)); float ey=length(vLp.yz-vec2(-.6,-19.5)); if(abs(vLp.x)>2.&&ey<.55) c=vec3(.01)+smoothstep(.2,.0,length(vLp.yz-vec2(-.4,-19.7)))*3.; 
  float d=length(vV); float a=uWh.w*exp(-d*.0014); c=mix(uFogC,c,a); gl_FragColor=vec4(hc(c),1.); }`;
export const TORN_V = VERT + `
uniform vec4 uTo; uniform float uSh; varying vec2 vU; attribute vec2 aUV;
void main(){ vU=aUV; float h=position.y; float r=mix(3.4,21.,pow(h,1.2))+60.*pow(h,6.); r=r*uSh+(uSh-1.)*5.*exp(-h*9.); vec3 p=vec3(position.x*r+sin(uT*1.3+h*3.6)*11.*h*(1.-h*.5),h*118.,position.z*r+cos(uT*1.05+h*4.4)*8.*h); gl_Position=bend(vec3(uTo.x+p.x,p.y,uTo.y-p.z),vec3(position.x,.12,position.z)); }`;
export const TORN_F = FRAG + `
uniform vec4 uTo; uniform float uSh; varying vec2 vU;
void main(){ vec3 n=normalize(vN),V=normalize(vV); float h=vU.y,sp=uT*(uSh>1.1?2.1:3.4); float tw=vU.x*6.2832; vec2 c1=vec2(cos(tw+sp-h*9.),sin(tw+sp-h*9.)),c2=vec2(cos(tw+sp*1.6-h*17.),sin(tw+sp*1.6-h*17.)),c3=vec2(cos(tw+sp*2.4-h*26.),sin(tw+sp*2.4-h*26.)); float a=texture2D(uNoise,c1*.05+vec2(.2,h*.20-uT*.05)).r,b=texture2D(uNoise,c2*.13+vec2(.4,h*.55-uT*.10)).g,c0=texture2D(uNoise,c3*.27+vec2(.7,h*1.3-uT*.2)).b; float d=a*.55+b*.35+c0*.22; float ed=abs(dot(n,V)); float body=smoothstep(.0,.55,ed); float k=smoothstep(uSh>1.1?.44:.16,uSh>1.1?.74:.50,d); float al=k*body*uTo.z*smoothstep(1.,.80,h)*(uSh>1.1?.45:.97);
  float side=.5+.5*n.x; vec3 c=mix(vec3(.020,.020,.026),vec3(.24,.23,.26),pow(d,2.4)*2.)*(.40+.95*side); c+=nl(vL)*.20*exp(-h*7.)*(.3+b)*uLampK+vL*.10*exp(-h*3.5)*b; vec3 bd=normalize(uBoltP.xyz-vR); c+=uFlash*vec3(.8,.92,1.35)*(.25+1.5*pow(max(dot(n,bd),0.),1.5)+.9*pow(1.-ed,3.))*(.4+d); c+=uPtC*.02; float f=1.-exp(-pow(length(vV)*uFog*.30,1.4)); gl_FragColor=vec4(hc(mix(c,uFogC*.8,f*.55)),al); }`;
export const BOLT_V = VERT + `attribute vec3 aO; attribute vec4 aW; uniform vec4 uBo,uBt; varying vec4 vW; varying float vPx;
void main(){ vec4 a=bend(vec3(uBo.x+position.x,position.y,uBo.y-position.z),vec3(0.)),b=bend(vec3(uBo.x+aO.x,aO.y,uBo.y-aO.z),vec3(0.)); if(a.w<.5||b.w<.5){gl_Position=vec4(2.,2.,2.,1.);return;} vec2 as=vec2(projectionMatrix[1][1]/projectionMatrix[0][0],1.); vec2 dir=(b.xy/b.w-a.xy/a.w)*as*aW.w; dir/=length(dir)+1e-6; vec2 nr=vec2(-dir.y,dir.x)/as; float wd=max(uBt.w,.55*projectionMatrix[1][1]/a.w)*(5.+4.*aW.y); vPx=wd; a.xy+=nr*aW.x*wd*a.w-dir/as*wd*.10*a.w*aW.w; vW=aW; gl_Position=a; }`;
export const BOLT_F = `precision highp float; varying vec4 vW; varying float vPx; uniform vec4 uBt; void main(){ float x=min(abs(vW.x),1.),k=clamp(vW.y,0.,1.); float lead=step(vW.z,uBt.x),tip=exp(-pow((vW.z-uBt.x)*26.,2.))*lead*step(uBt.x,1.); float core=exp(-x*x*(150.-70.*k)),halo=pow(max(1.-x,0.),4.); float I=uBt.y*mix(k*k,1.,step(.9,k)); vec3 c=(vec3(16.,16.5,18.)*core+vec3(.16,.20,.62)*halo)*I*step(uBt.x,1e3)+(vec3(1.6,1.5,3.)*core+vec3(.25,.18,.7)*halo*.35)*uBt.z*lead*(.25+.75*k)+vec3(4.,3.6,6.)*core*tip*uBt.z; c=min(c,vec3(20.)); gl_FragColor=vec4(1.-exp(-c*1.1),0.); }`;
export const BALL_F = FRAG + `
varying vec3 vLp; flat varying vec4 vC; flat varying vec4 vB;
void main(){ vec3 p=normalize(vLp); float th=vC.x; float c0=cos(th),s0=sin(th); vec3 q=vec3(p.x,p.y*c0+p.z*s0,-p.y*s0+p.z*c0); float la=asin(clamp(q.x,-1.,1.))/3.14159*18.; float ring=floor(la); float cnt=max(4.,floor(36.*cos((ring+.5)/18.*3.14159))); float lo=atan(q.y,q.z)/6.28318*cnt; vec2 id=vec2(ring,floor(lo)); vec2 f=abs(fract(vec2(la,lo))-.5); vec3 jit=(h3(dot(id,vec2(17.,3.7)))-.5)*.34; vec3 n=normalize(p+jit),V=normalize(vV); vec3 r=reflect(-V,n); vec3 e=env(r,vR,.15)*1.8+lampspec(r,vR,14.)*2.2; float tw=pow(h2(id+floor(uT*7.)),14.)*7.; e+=tw*hue(h2(id)); e+=uBeam*pow(max(r.z,0.),6.)*.9; e+=hue(id.y*.03+uT*.1)*.10; e*=1.-.75*smoothstep(.42,.49,max(f.x,f.y)); if(vC.y>.5){ vec3 r0=reflect(-V,p); vec3 b=vC.y<1.5?vec3(.62,.01,.015):hue(vC.y*.37)*.6; e=b*(light(vR,p)*1.2+.12)+env(r0,vR,.1)*(.05+.5*pow(1.-max(dot(p,V),0.),4.))+lampspec(r0,vR,120.)*1.5; } gl_FragColor=vec4(fogit(e),1.); }`;
const SKYL = `
uniform vec4 uCity4; // seed, drift, neon share, height
vec3 hueS(float h){ h=fract(h); vec3 c=clamp(abs(fract(h+vec3(.93,.60,.27))*6.-3.)-1.,0.,1.); return c*c*(3.-2.*c); }
uniform sampler2D uSkT; vec3 skyc(float az,float el,float lod){ vec3 t=textureLod(uSkT,vec2(az*.15915494+.5,atan(max(el,0.))*2.),lod).rgb; return t*t*1.67; }
`;
export const WATER_V = '#define NOLIT\n' + VERT + `varying float vH; void main(){ float x=position.x,z=uS-position.z; bool sea=pr(int(clamp((z-uS+40.)/5.,0.,134.)),3).w<-.5; float sh=sea?smoothstep(-24.,-60.,x):1.; float h=(sin(x*.055+z*.021+uT*.62)*.34+sin(z*.047-x*.02+uT*.81)*.26+sin(x*.11-z*.035+uT*1.13)*.13)*sh; vH=h; gl_Position=bend(vec3(x,(sea?-.92:-14.)+h*(sea?1.:1.6),z),vec3(0.,1.,0.)); }`;
export const WATER_F = FRAG + SKYL + `
varying float vH; uniform sampler2D uWatN; uniform mat3 uWorld; uniform vec4 uPanK; uniform float uMoonK;
void main(){ bool sea=vEx.w<-.5; if(vTy.y<.5&&!sea||vEx.w>1.5&&vEx.w<2.5||sea&&vR.x>-18.) discard; vec2 P=vR.xz; vec3 V=normalize(vV); float d=length(vV),far_=exp(-d*.010);
  vec2 a=texture2D(uWatN,P*.034+vec2(uT*.026,uT*.017)).rg-.5,b=texture2D(uWatN,P.yx*.0105-uT*.011).rg-.5,c0=texture2D(uWatN,P*.0031+uT*.004).rg-.5; vec2 w=(a*.85+b*1.15+c0*1.1)*(.16+.42*far_); vec3 n=normalize(vec3(w.x,1.,w.y)),r=reflect(-V,n); r.y=abs(r.y); vec3 q=uWorld*r; float az=atan(q.x,-q.z),el=r.y,cs=max(dot(n,V),0.),fr=.025+.975*pow(1.-cs,5.);
  // sky, then the skyline as columns: every little facet that tilts the right way throws you a piece of it
  vec3 sk=mix(uFogC*1.2+uSkyC*1.3,uSkyC*1.0,smoothstep(0.,.45,el)); vec3 q0=uWorld*reflect(-V,vec3(0.,1.,0.)); float az0=atan(q0.x,-q0.z); float fac=smoothstep(.06,.34,a.y+b.x*.7+c0.y*.5+.10),el0=abs(normalize(-V*vec3(1.,-1.,1.)).y); vec3 city=skyc(az0+w.x*.10+a.x*.02,mix(el0,el,.35)*(.55+.9*fract(a.y*3.+c0.x*2.)),1.+2.*(1.-far_))*2.2+skyc(az0+w.x*.05,.012,4.)*1.4; float col=.35+1.2*fac*fac; sk+=city*col*.95*uPanK.z*(1.-uDark)*(1.-uPanK.x);
  vec3 deep=mix(vec3(.002,.010,.018),vec3(.004,.020,.026),clamp(vH+.5,0.,1.)); vec3 c=sk*clamp(fr*1.35+.05,0.,1.)+deep; c+=vec3(.01,.05,.05)*max(vH,0.)*.8*(nl(vL)*.5*uLampK+.1);
  vec3 md=normalize(vec3(.32,.36,-1.)); float mr=pow(max(dot(normalize(vec3(q.x,q.y*.55+.10,q.z)),normalize(vec3(md.x,md.y*.55+.10,md.z))),0.),190.); c+=vec3(1.,.93,.80)*mr*(1.6+7.*fac)*uMoonK; 
  vec2 gi=floor(P*vec2(3.2,2.2)); float glt=h2(gi+floor(uT*5.)); c+=step(.991,glt)*far_*(city*.9+vec3(.5,.55,.6)*uMoonK)*fac*1.6;
  c+=nl(vL)*.30*pow(clamp(a.x+b.y+.55,0.,1.),5.)*exp(-abs(P.x)*.022)*uLampK*1.6; c+=uFlash*vec3(.35,.42,.6)*(fr*.8+.06);
  if(sea){ float edge=-22.2+1.5*sin(uT*.42+P.y*.013)+.9*sin(P.y*.07+uT*.2)+b.x*5.,sh=edge-P.x; if(sh<0.) discard; float tx=texture2D(uNoise,P*.11+vec2(uT*.018,0.)).r,tx2=texture2D(uNoise,P*.34-uT*.02).g; float lace=smoothstep(.42,.66,tx*.6+tx2*.5); float run=smoothstep(1.5,.0,sh)*.95; float bk=0.; for(int k=0;k<3;k++){ float ph=fract(uT*.055+float(k)*.333+.03*sin(P.y*.02+float(k)*2.)),x0=mix(34.,.5,ph),wd=mix(3.2,1.1,ph); bk=max(bk,smoothstep(wd,.0,abs(sh-x0+b.y*3.))*smoothstep(.02,.35,ph)*(.35+.65*lace)); } float foam=clamp(run+bk*.95+lace*smoothstep(7.,1.,sh)*.5,0.,1.); vec3 fl=(nl(vL)*.20*uLampK*exp(-sh*.05)+uAmb*3.+uSkyC*3.+vec3(.055,.065,.078)*(1.+uMoonK*1.4)); c=mix(c,vec3(.01,.055,.06)*(nl(vL)*.8*uLampK+.45),smoothstep(9.,0.,sh)*.45*(1.-fr)); c=mix(c,fl,foam*.86); }
  gl_FragColor=vec4(fogit(c),1.); }`;
// Weather streaks: a box of quads around the camera, wrapped in the shader
export const RAIN_V = `
precision highp float; attribute vec4 iA; uniform vec4 uW; uniform vec3 uOff,uVel; uniform float uSnowy,uS,uPX,uLampK,uFlash; uniform vec3 uLA,uLB; varying float vA; varying vec2 vU; varying vec3 vCl;
void main(){ vU=position.xy; vec3 B=vec3(24.,15.,46.); vec3 p=mod(iA.xyz*B+uOff,B)-B*vec3(.5,.28,.93); if(uSnowy>.5) p.xy+=vec2(sin(iA.w*40.+uW.y*1.3),cos(iA.w*30.+uW.y))*.5;
  if(iA.w>uW.x){gl_Position=vec4(2.,2.,2.,1.);return;} vec3 w=p+cameraPosition;
  vec4 a=modelViewMatrix*vec4(w,1.); vec4 b=modelViewMatrix*vec4(w-uVel*mix(.021,.004,uSnowy)*(.7+.6*fract(iA.w*91.)),1.); if(a.z>-.7||b.z>-.7){gl_Position=vec4(2.,2.,2.,1.);return;}
  vec4 ca=projectionMatrix*a,cb=projectionMatrix*b; vec2 sa=ca.xy/ca.w,sb=cb.xy/cb.w; vec2 dir=sb-sa; float L=length(dir)+1e-5; vec2 nrm=vec2(-dir.y,dir.x)/L; float wd=mix(.0024,.0040,uSnowy)*(1.+5./-a.z*.4);
  vec4 q=mix(ca,cb,position.y+.5); q.xy+=nrm*position.x*wd*2.*q.w*vec2(uW.z,1.); if(uSnowy>.5) q.xy+=dir/L*position.y*wd*2.*q.w;
  // light reaching this drop: the two lamp rows, the headlight cone, lightning
  float s=uS-w.z,z=mod(s+18.,36.)-18.; vec3 la=vec3(7.6-w.x,8.-w.y,z),lb=vec3(-7.6-w.x,8.-w.y,z); float below=smoothstep(8.6,7.4,w.y); vec3 c=uLA*exp(-dot(la,la)*.030)*below*2.6+uLB*exp(-dot(lb,lb)*.030)*below*2.6; c*=uLampK; float d=-w.z; if(d>1.){ float h=(w.x-uPX)/(1.2+d*.18); c+=vec3(1.,.95,.86)*exp(-h*h*1.6)*exp(-d/26.)*exp(-pow((w.y-.7)/(.7+d*.10),2.))*1.5; } c+=uFlash*vec3(.6,.7,1.)*.5+vec3(.075,.080,.095); vCl=c*mix(1.9,1.3,uSnowy);
  vA=smoothstep(44.,14.,-a.z)*smoothstep(.7,3.,-a.z)*mix(min(1.,.12/L+.45),1.,uSnowy); gl_Position=q; }`;
export const RAIN_F = `precision highp float; varying float vA; varying vec2 vU; varying vec3 vCl; void main(){ float a=(1.-abs(vU.x)*2.)*smoothstep(.5,.15,abs(vU.y)); gl_FragColor=vec4(pow(vCl*a*vA,vec3(.8))*.75,1.); }`;
// splashes: little crowns on the road, and on the roof and tail of the car
export const SPL_V = VERT + `attribute vec4 iA; uniform float uAmt; varying vec2 vU; varying float vA; varying vec3 vCl; uniform vec3 uLA,uLB; 
void main(){ vU=position.xy*2.; float t=uT*4.2+iA.w*9.,c=floor(t),f=fract(t); vec3 r=fract(sin(vec3(c+iA.x*91.7,c*1.7+iA.y*47.3,c*2.3+iA.z*23.1))*43758.5453); if(r.z*1.02>uAmt){gl_Position=vec4(2.,2.,2.,1.);return;} bool car=iA.w<.12; vec3 p=car?vec3(uPX+(r.x-.5)*1.5,mix(1.09,.86,smoothstep(.45,1.,r.y)),uS+1.1-r.y*3.0):vec3((r.x-.5)*18.,.02,uS-3.+r.y*r.y*46.); float sz=(car?.10:.20)*(.35+f)*(1.+max(0.,p.z-uS)*.018);
  vec4 q=bend(p+vec3(0.,sz*.45,0.),vec3(0.,1.,0.)); q.xy+=position.xy*vec2(sz*1.5,sz)*vec2(projectionMatrix[0][0],projectionMatrix[1][1]); gl_Position=q; vA=(1.-f)*(1.-f); float z=mod(p.z+18.,36.)-18.; vec3 la=vec3(7.6-p.x,8.,z),lb=vec3(-7.6-p.x,8.,z); vCl=(uLA*exp(-dot(la,la)*.012)+uLB*exp(-dot(lb,lb)*.012))*uLampK*1.1+vec3(.05); float d=p.z-uS; if(d>2.) vCl+=vec3(1.,.95,.85)*exp(-pow((p.x-uPX)/(1.5+d*.17),2.))*exp(-d/30.)*.8; }`;
export const SPL_F = `precision highp float; varying vec2 vU; varying float vA; varying vec3 vCl; void main(){ float x=vU.x,y=vU.y*.5+.5; float crown=smoothstep(.16,.0,abs(y-(.12+.75*x*x)))*smoothstep(1.,.75,abs(x)); float dots=smoothstep(.10,.0,length(vec2(abs(x)-.62,y-.78)))+smoothstep(.08,.0,length(vec2(x*.9-.12,y-.62))); gl_FragColor=vec4(pow(vCl*(crown*.8+dots)*vA*.75,vec3(.8))*.8,1.); }`;

export const SKY_V = `varying vec2 vU; void main(){ vU=position.xy; gl_Position=vec4(position.xy,.99999,1.); }`;
export const SKY_F = `
precision highp float; precision highp sampler2D; precision highp sampler2DArray; varying vec2 vU; uniform sampler2D uNoise; uniform sampler2DArray uPan; uniform sampler2D uC0,uC1,uA0,uA1; uniform float uCk,uAk,uArtK; uniform mat3 uCam,uWorld; uniform vec2 uTan; uniform float uPanL; uniform vec3 uFogC,uSkyA,uSkyB,uGlow; uniform vec4 uBd,uShe,uPanK; uniform vec4 uAlt; uniform float uT,uFlash,uMir,uDawn,uShow,uStars,uCloud,uCity,uAur,uNeb,uMoon,uDisco,uBeat,uDark,uDrift;
float h1(float p){p=fract(p*.1031);p*=p+33.33;return fract(p*(p+p));}
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec3 hue(float h){h=fract(h)*6.;vec3 a=vec3(1.,.02,.42),b=vec3(.42,.05,1.),c=vec3(.02,.22,1.),d=vec3(.0,.95,1.),e=vec3(1.,.50,.02),f=vec3(1.,.03,.05);float k=smoothstep(.35,.65,fract(h));return h<1.?mix(a,b,k):h<2.?mix(b,c,k):h<3.?mix(c,d,k):h<4.?mix(d,e,k):h<5.?mix(e,f,k):mix(f,a,k);}
`+GRADE+`
`+SKYL+`
float fbm(vec2 p){return texture2D(uNoise,p).r*.5+texture2D(uNoise,p*2.1+.3).g*.27+texture2D(uNoise,p*4.3+.7).b*.23;}
void main(){ vec3 d=uCam*normalize(vec3(vU*uTan,-1.)); d=uWorld*d; float h=d.y,az=atan(d.x,-d.z),hh=max(h,0.); vec2 du=vec2(az*.15915494+.5,sqrt(clamp((hh-.012)/.96,0.,1.)));
  vec3 c=mix(uSkyB*1.3,mix(uSkyB,uSkyA,.6),smoothstep(.0,.16,hh)); c=mix(c,uSkyA,smoothstep(.12,.62,hh)); c+=uGlow*exp(-hh*7.);
  float dw=exp(-pow(sin((az-.55)*.5)*1.9,2.)); c+=uDawn*dw*(vec3(1.,.30,.05)*exp(-hh*15.)*.60+vec3(1.,.05,.30)*exp(-hh*6.)*.26+vec3(.12,.10,.75)*exp(-hh*2.6)*.14);
  // clouds: two baked volumetric decks. r = city light from below, g = moonlight, b = depth, a = cover
  vec4 cl=vec4(0.); vec3 md=normalize(vec3(.32,.36,-1.)); float ma=acos(clamp(dot(d,md),-1.,1.));
  if(uCloud>.01&&h>-.02){ float st=smoothstep(.70,.98,uCloud); vec2 cp=d.xz/(hh+.10); vec4 er=texture2D(uNoise,cp*.36+uDrift*3.),e2=texture2D(uNoise,cp*1.1-uDrift*5.); vec2 q=du+(er.rg-.5)*vec2(.0045,.012)+(e2.rg-.5)*vec2(.0018,.005); vec4 a=mix(texture2D(uC0,q),texture2D(uC1,q),uCk); float k=a.a; k=clamp(k+(er.b*.6+e2.g*.4-.5)*.55*k*(1.-k)*2.2,0.,1.); k=mix(k,k*k*(3.-2.*k),.6); k=mix(k,max(k,.86),st); float de=.62+.9*(er.r*.5+e2.r*.5),up=a.r*a.r*de,mo=a.g*a.g*2.3*de; vec3 und=(vec3(dot(uSkyB,vec3(.4)))*vec3(1.5,1.05,.95)*2.2+uSkyB*1.4+uGlow*2.0)*(.18+1.35*exp(-hh*2.6)); und+=uDawn*dw*vec3(1.,.30,.10)*.55*exp(-hh*3.5); vec3 cc=und*(pow(up,1.8)*.62+.012)*(1.-.30*st)+vec3(.16,.19,.27)*mo*(.13+uMoon*.42)*(1.-.75*st)+uSkyA*(.35+.7*a.b*a.b); float lb=uFlash*(pow(max(dot(d,uBd.xyz),0.),18.)*4.2+pow(max(dot(d,uBd.xyz),0.),4.)*1.1+.10)+uShe.w*pow(max(dot(d,uShe.xyz),0.),26.)*3.4; cc+=lb*vec3(.80,.86,1.25)*(.25+1.7*a.b+.6*mo); cl=vec4(cc,k*.97*smoothstep(-.02,.05,h)); c+=lb*vec3(.08,.10,.20); }
  float op=1.-cl.a; if(h>0.&&uArtK>.01){ vec3 ar=mix(texture2D(uA0,du).rgb,texture2D(uA1,du).rgb,uAk); c+=ar*ar*uArtK*(1.-uDark*.6); }
  if(uStars>.01&&op>.05){ vec3 a=abs(d); vec2 q=a.x>a.y&&a.x>a.z?d.yz/a.x:(a.y>a.z?d.xz/a.y:d.xy/a.z); q*=70.; vec2 id=floor(q),f=fract(q)-.5; float r=h2(id+floor(a.x>a.y?7.:3.)); float s=smoothstep(.13*r,.0,length(f-(vec2(h2(id+1.),h2(id+2.))-.5)*.7))*step(.72,r); c+=s*uStars*(.5+.9*h2(id+4.))*mix(vec3(1.,.8,.65),vec3(.65,.8,1.),h2(id+9.))*(.7+.3*sin(uT*3.+r*90.)); float mw=exp(-pow(dot(d,normalize(vec3(.55,.35,.62)))*3.2,2.)); c+=uStars*mw*vec3(.05,.045,.065)*pow(fbm(d.xy*.6+d.z*.3)*1.5,2.); }
  if(uNeb>.01){ float bd=dot(d,normalize(vec3(.5,.35,.8))),k=exp(-bd*bd*9.),n1=fbm(d.xy*.21+d.z*.13),n2=fbm(d.yz*.33+.4); c+=uNeb*k*min(vec3(.95,.05,.55)*pow(n1*1.35,4.)+vec3(.05,.35,1.)*pow(n2*1.35,4.)+vec3(1.,.55,.2)*pow(n1*n2*2.1,5.),vec3(.8))*.62; }
  float ms=mix(.045,.17,uMoon); if((uMoon>.01||uDisco>.01)&&ma<ms*9.){ vec3 ri=normalize(cross(vec3(0.,1.,0.),md)),up=cross(md,ri); vec2 q=vec2(dot(d,ri),dot(d,up))/ms; float r2=dot(q,q); vec3 mc; float in_=smoothstep(1.,.97,sqrt(r2)); if(r2<1.){ vec3 n=vec3(q,sqrt(1.-r2)); float cr=fbm(q*.16+.2); mc=vec3(1.,.93,.82)*(.30+.95*smoothstep(.3,.65,cr))*(.55+.45*n.z)*1.35; if(uDisco>.01){ float la=asin(clamp(n.y,-1.,1.))/3.14159*20.,rg=floor(la),lo=(atan(n.x,n.z)/6.283+uT*.06)*max(4.,floor(40.*cos((rg+.5)/20.*3.14159))); vec2 id=vec2(rg,floor(lo)),f=abs(fract(vec2(la,lo))-.5); float h0=h2(id); vec3 dc=vec3(.10,.12,.18)+pow(h2(id+floor(uT*5.+h0*5.)),9.)*3.5*hue(h0+uT*.1)+.35*hue(h0*2.); dc*=1.-.8*smoothstep(.40,.48,max(f.x,f.y)); mc=mix(mc,dc*(1.+uBeat),uDisco); } c=mix(c,mc,in_*min(1.,uMoon*8.+uDisco)); }
    c+=vec3(.75,.72,.8)*.16*exp(-max(ma-ms,0.)*7.)*(uMoon*.8+.2); if(uDisco>.01){ float ra=atan(q.y,q.x),b=pow(.5+.5*sin(ra*9.+uT*1.3),10.)+pow(.5+.5*sin(ra*7.-uT*.9),12.); c+=uDisco*b*hue(ra*.16+uT*.07)*.55*exp(-max(ma-ms,0.)*2.2)*(1.-in_)*(.5+uBeat); } }
  if(uAur>.01&&h>0.){ vec2 q=d.xz/(h+.12)*.05; float w=texture2D(uNoise,q*.5+uT*.004).r,b=pow(1.-abs(texture2D(uNoise,q*vec2(1.,.4)+w*.35+uT*.006).g*2.-1.),7.),a=b*(.5+.5*texture2D(uNoise,vec2(az*6.,.1)).r); c+=uAur*a*mix(vec3(.1,1.,.5),vec3(1.,.14,.06),smoothstep(.12,.6,h))*smoothstep(0.,.15,h)*1.2; }
  c=mix(c,cl.rgb,cl.a);
  // searchlights and laser fans from the clubs
  if(uCity>.01&&h>-.02&&uShow>.02){ float hz=exp(-hh*1.7); for(int i=0;i<4;i++){ float fi=float(i),bx=(fi-1.5)*.8+.21*sin(fi*3.1),an=bx+sin(uT*(.31+fi*.043)+fi*1.9)*.55*h*2.2,w=.010+h*.022,b=exp(-pow((az-an)/w,2.))*hz*smoothstep(-.01,.05,h); c+=hue(fi*.19+uT*.02)*b*uShow*(.5+.8*uBeat)*uCity*(1.-uDark); }
    for(int k=0;k<2;k++){ float fk=float(k); vec2 q=vec2(az,h)-vec2(k==0?-.75:.95,.02); float a=atan(q.x,q.y),sw=sin(uT*(.8+fk*.3)+fk*2.)*.35,n=a*7.-sw*7.,ln=smoothstep(.075,.0,abs(fract(n)-.5)*2.*(.12+length(q)))*step(abs(a-sw),.75)*exp(-length(q)*1.5); c+=(k==0?vec3(.02,1.,.35):vec3(.05,.35,1.))*ln*uShow*(.35+uBeat)*uCity*(1.-uDark); } }
  // skyline: a ray-traced city, wrapped round the horizon. windows twinkle a little, the way far lights do
  if(uPanK.x>.5&&uPanK.z>.01&&h>-.08&&h<uPanK.y*1.05){ vec2 q=vec2(az*.31831+.37,h/uPanK.y*.92+.06); vec4 t=textureLod(uPan,vec3(q,uPanK.x),uPanL); vec3 e=t.rgb*t.rgb; float tw=1.05; vec3 hz=uSkyB*.9+uGlow*.8; vec3 b=e*2.6*(1.-uDark*.94)*tw*mix(vec3(1.),vec3(1.25,.9,1.05),uPanK.w)+hz*.32; b=mix(b,hz,.20*exp(-hh*30.)+.06); c=mix(c,b,t.a*uPanK.z); }
  c+=uGlow*.8*exp(-hh*26.);
  if(h<-.002&&uAlt.w>.01){ float D=uAlt.z/-h; vec2 p=uAlt.xy+d.xz*D; float fw=D*.0016/max(-h,.05)+.6; vec2 B=vec2(74.,58.),c0=floor(p/B),f=(fract(p/B)-.5)*B; float big=step(.86,h1(c0.x*3.1+7.))+step(.86,h1(c0.y*5.7+2.)); vec2 e=B*.5-abs(f); float st=min(e.x,e.y),wd=5.+big*3.; float rd=smoothstep(wd+fw,wd-fw*.4,st); float al=e.x<e.y?p.y:p.x; float lp=smoothstep(3.+fw,0.,abs(mod(al,26.)-13.))*smoothstep(wd+2.+fw,wd-1.,st); float hh_=h2(c0),pk=h2(floor(c0/5.)+3.); vec3 nc=hueS(uCity4.x+floor(pk*5.)*.13+.02);
    float fd=clamp(1.7-fw*.20,0.,1.); vec3 so=mix(vec3(1.,.50,.16),vec3(1.,.72,.42),pk); vec3 g=vec3(.0045,.0055,.010)+uSkyB*.12; vec2 r=f/8.,ri=floor(r),rf=abs(fract(r)-.5); float rh=h2(ri+c0*17.),in_=1.-rd,wm=step(.62,h2(ri*3.1+c0*5.+floor(fract(r)*3.))); g+=in_*smoothstep(.44,.38,max(rf.x,rf.y))*(vec3(.010,.012,.020)*(.5+rh)+wm*step(.35,rh)*mix(vec3(1.,.70,.36),vec3(.7,.85,1.1),step(.8,rh))*.055)*fd; g+=in_*step(.86,rh)*step(.5,pk)*nc*smoothstep(.40,.05,length(fract(r)-.5))*.9*fd; g+=in_*nc*step(.72,hh_)*exp(-dot(f,f)*.006)*.10;
    g+=in_*(1.-fd)*(so*.030+nc*.020)*(.4+1.4*pk); float ls=clamp(1.5-fw*.10,0.,1.); g+=rd*so*(.022+.075*big)+lp*so*(.55+1.3*big)*ls+rd*(1.-ls)*so*(.05+.20*big); float mv=al+uT*(16.+big*16.)*(fract(st*.5)>.5?1.:-1.),car=step(.62-.2*big,h1(floor(mv/12.)+c0.x*31.+c0.y*7.)); g+=rd*car*smoothstep(2.6,.8,abs(mod(mv,12.)-6.))*(mod(c0.x+c0.y,2.)<.5?vec3(1.9,.16,.06):vec3(1.7,1.5,1.2))*fd;
    float tw=step(.965,h2(floor(p/21.)))*(.5+.5*sin(uT*3.+hh_*40.)); g+=tw*mix(so,nc,.5)*.5*(1.-fd); g*=1.-uDark*.7; float far=1.-exp(-D*.00042); c=mix(g,uFogC*.9+uSkyB*.55+uGlow*.7,far); c=mix(c,uSkyB*1.0+uGlow*1.0,exp(h*46.)); }
  else if(h<0.){ vec3 g=uFogC; if(uNeb>.01){ float n=fbm(d.xz/(-h+.06)*.045+uT*.004); g=mix(uSkyA*.6,mix(vec3(.05,.03,.16),vec3(.72,.22,.42),n),smoothstep(.0,.25,-h)*smoothstep(.25,.65,n)+.12); g=mix(uSkyB,g,smoothstep(0.,.12,-h)); g+=uFlash*.3*n; } c=mix(c,g,uNeb>.01?smoothstep(.01,-.06,h):smoothstep(0.,-.05,h)); }
  gl_FragColor=vec4(grade(c),1.); }`;






// drops on the lens, drawn small and once: red/green bend the picture, blue shades it. At speed the wind drives them outward




// ---- real car models ----
const RC = `
attribute vec4 iA,iB,iC; attribute vec4 aN,aCol; attribute vec2 aUv; uniform float uSc,uR; varying vec3 vLp; flat varying vec4 vI; flat varying vec4 vC; varying vec4 vCol; varying vec3 vUv;
void pack(vec3 p){ vLp=p; vI=iB; vC=iC; vec3 q_=aCol.rgb/255.; vCol=vec4(q_*q_,aCol.a); vUv=vec3(aUv,aN.w); }
`;
export const RCAR_V = VERT + RC + `
void main(){ if(iC.w<0.||iA.z<uS-46.||iA.z>uS+632.){gl_Position=vec4(2.,2.,2.,1.);return;} vec3 p=position*uSc,n=normalize(aN.xyz); pack(p);
  float c=cos(iB.x),s=sin(iB.x); p.xy=mat2(c,s,-s,c)*(p.xy-vec2(0.,.5))+vec2(0.,.5); n.xy=mat2(c,s,-s,c)*n.xy;
  c=cos(iB.y);s=sin(iB.y); p.yz=mat2(c,s,-s,c)*(p.yz-vec2(.4,0.))+vec2(.4,0.); n.yz=mat2(c,s,-s,c)*n.yz;
  c=cos(iA.w);s=sin(iA.w); p=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c); n=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c);
  gl_Position=bend(vec3(iA.x+p.x,iA.y+p.y,iA.z-p.z),n); }`;
// wheels: iA = car x,y,s,yaw  iB = roll,pitch,spin,steer  iC = hub x,y,z, flip
export const RWHEEL_V = VERT + RC + `
void main(){ if(iC.w<0.||iA.z<uS-46.){gl_Position=vec4(2.,2.,2.,1.);return;} vec3 p=position*uSc,n=normalize(aN.xyz); pack(p); vI=vec4(0.); vC=vec4(.3,.3,.3,1.); vLp=vec3(0.);
  p*=iC.y/uR; if(iC.w>1.5){ p.xz=-p.xz; n.xz=-n.xz; } float c=cos(iB.z),s=sin(iB.z); p.yz=mat2(c,s,-s,c)*p.yz; n.yz=mat2(c,s,-s,c)*n.yz;
  c=cos(iB.w);s=sin(iB.w); p=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c); n=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c); p+=iC.xyz;
  c=cos(iB.x);s=sin(iB.x); p.xy=mat2(c,s,-s,c)*(p.xy-vec2(0.,.5))+vec2(0.,.5); n.xy=mat2(c,s,-s,c)*n.xy; c=cos(iB.y);s=sin(iB.y); p.yz=mat2(c,s,-s,c)*(p.yz-vec2(.4,0.))+vec2(.4,0.); n.yz=mat2(c,s,-s,c)*n.yz;
  c=cos(iA.w);s=sin(iA.w); p=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c); n=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c); gl_Position=bend(vec3(iA.x+p.x,iA.y+p.y,iA.z-p.z),n); }`;
export const RCAR_F = FRAG + `
uniform sampler2D uTex; uniform vec2 uLen; uniform float uTail,uGhost; varying vec3 vLp; flat varying vec4 vI; flat varying vec4 vC; varying vec4 vCol; varying vec3 vUv;
void main(){
  vec3 n=normalize(vN),V=normalize(vV); if(dot(n,V)<0.) n=normalize(n-V*dot(n,V)*1.05); float cl=floor(vCol.a+.5); vec3 b=vCol.rgb; vec4 t=vec4(1.); if(vUv.z<.5){ t=texture2D(uTex,vUv.xy); if(t.a<.3&&cl!=0.) discard; t.rgb*=t.rgb; b*=t.rgb; }
  float ndv=max(dot(n,V),0.); vec3 r=reflect(-V,n); float q5=1.-ndv,fr=.05+.80*q5*q5*q5*q5; float rgh=clamp(length(fwidth(r))*1.5,.06,1.),me=step(1.,vI.w)*step(vI.w,1.5);
#ifdef LO
  vec3 L=light(vR,n),e=uFogC*2.6+uSkyC+vL*.20*uLampK*(.4+.6*max(r.y,0.)),c;
#else
  vec3 L=light(vR,n),e=env(r,vR,clamp(rgh+mix(.42,.20,me)*step(cl,.5),0.,1.)),c; e=mix(e,vec3(dot(e,vec3(.33))),.15)*(cl<.5?mix(.42,.62,me):cl<1.5?.80:.70); L+=(me>.5?.45:.7)*lf(vR+n)*.5;
#endif
 float z=vLp.z; float occ=.35+.65*smoothstep(.08,.55,vR.y+.1); L*=occ;
  float st=vC.w; float bR=step(4.,st),bL=step(2.,st-bR*4.),bk=step(.5,fract(uT*1.7));
  // the light rig every racing game carries with its cars: a key over the camera's shoulder, a rim from each kerb, sky from above
  vec3 key=vec3(1.,.97,.93)*(pow(max(dot(n,normalize(V+vec3(0.,.55,0.))),0.),1.6)*(.42+.30*me)+max(n.y,0.)*.20)*(1.-.6*uDark); float up=smoothstep(-.35,.5,n.y);
  vec3 sdL=n.x<0.?vL:vL2(); sdL=mix(vec3(dot(sdL,vec3(.4,.45,.35))),sdL,.55)*1.5+.12; float rk=q5*q5*q5*q5*(.5+.5*abs(n.x))*smoothstep(1.,.86,q5*step(.5,1.-me)*0.+q5*.9); vec3 rim=sdL*rk*(.75+.95*me)*(.35+.65*up)*max(uLampK,.35);
  L=mix(vec3(dot(L,vec3(.36,.44,.30))),L,.55); L/=1.+max(L.r,max(L.g,L.b))*(me>.5?.10:.42);
  if(cl<.5){ vec3 p=vC.rgb*b; float lum=dot(p,vec3(.3,.6,.1)); c=p*(L*.80+uAmb*.8+key)*(.62+.38*ndv); vec3 fl=p/(lum+.05)*min(lum*3.,.55)*pow(ndv,5.)*(.10+.30*me)*(L*.5+key); c+=fl; c+=e*(fr*1.05+.055)*occ+e*p*.55*occ+rim*occ; }
  if((cl<.5||cl>2.5&&cl<3.5)&&uLen.y>4.2){ if(cl>2.5){ vec3 lv=mix(vec3(.50,.52,.50),vC.rgb,smoothstep(1.16,1.12,vLp.y)*step(.42,vLp.y)); lv=mix(lv,vec3(.02),step(vLp.y,.42)); c=lv*(L*.85+uAmb+key*.9)+e*(fr*.8+.03)+rim*.6; c+=vec3(1.,.02,.015)*step(.6,n.z)*smoothstep(.12,.07,abs(vLp.y-.86))*step(.80,abs(vLp.x))*(2.4+vI.z*6.)*step(.5,vC.w); } float wy=smoothstep(1.28,1.34,vLp.y)*smoothstep(2.42,2.36,vLp.y),wz=smoothstep(.04,.07,abs(fract(vLp.z*.70)-.5)),sidew=step(.6,abs(n.x)),rr_=step(n.z,2.)*step(.6,n.z); float sd_=h1(floor(vLp.z*.70)+7.); vec3 in_=mix(vec3(1.05,.88,.60),vec3(.16,.13,.12),smoothstep(1.62,1.52,vLp.y)); in_=mix(in_,vec3(.05,.045,.05),step(sd_,.45)*max(smoothstep(.135,.115,length(vec2((fract(vLp.z*.70)-.62)*1.43,(vLp.y-1.70)*.86))),smoothstep(.27,.245,length(vec2((fract(vLp.z*.70)-.62)*1.43,(vLp.y-1.30)*.95))))); c=mix(c*.8,in_*.9*step(.5,vC.w),wy*max(wz*sidew,rr_*step(abs(vLp.x),.95))); c+=vec3(1.,.5,.08)*2.2*step(.6,abs(n.z))*smoothstep(.10,.06,abs(vLp.y-2.72))*step(abs(vLp.x),.6)*step(.3,texture2D(uNoise,vec2(vLp.x*.5,.3)).g); }
  else if(cl<.5&&uLen.y>2.7){ float rb=abs(fract(vLp.z*1.55)-.5); c*=.80+.20*smoothstep(.02,.07,rb); c*=.55+.45*smoothstep(.55,1.15,vLp.y); c+=vec3(1.,.02,.01)*smoothstep(.05,.02,abs(vLp.y-.78))*step(.55,fract(vLp.z*.9))*step(.6,abs(n.x))*.9; }
  else if(cl<.5) {}
  else if(cl<1.5){ c=vec3(.004,.005,.008)+e*(fr*1.05+.06)+rim*.22; }
  else if(cl<2.5){ c=b*L*.18+e*b*1.25+lampspec(r,vR,70.)*b*1.3; }
  else if(cl<3.5){ c=(b+.012)*(L*1.2+uAmb*.6+key*.8)+e*(fr*.7+.03)+rim*.35; }
  else if(cl<4.5){ c=(b+.008)*L*.8+lampspec(r,vR,10.)*.012; }
  else if(cl<5.5){ c=b*L*.3+e*(fr+.12)+lampspec(r,vR,180.); if(z<0.) c+=vec3(1.,.95,.86)*5.5*step(.5,st)*smoothstep(.1,.5,-n.z+.45); }
  else if(cl<6.5){ float red=vUv.z<.5?smoothstep(1.25,2.4,t.r/(max(t.g,t.b)+.02)):1.; vec3 k=vUv.z<.5?t.rgb:vec3(1.,.05,.04); c=k*vec3(1.,.35,.3)*L*.12+e*(fr*.5+.02); c+=vec3(1.,.012,.006)*red*(3.4+vI.z*7.)*step(.5,st)*uTail*(vUv.z<.5?.35+max(t.r,.25)*1.4:1.); }
  else if(cl<7.5){ c=b*L*.4+e*fr*.6+vec3(4.,1.5,.08)*bk*(vLp.x>0.?bR:bL); }
  else { c=b*(L+uAmb*.4)+e*fr*.4+lampspec(r,vR,50.)*.06; float rear=smoothstep(uLen.y-.75,uLen.y-.45,z)*step(.38,vLp.y); float red=smoothstep(1.9,3.2,b.r/(max(b.g,b.b)+.015))*step(.05,b.r); c+=vec3(1.,.03,.025)*rear*red*(1.2+vI.z*7.)*step(.5,st)*uTail; }
  if(cl<4.5){ float tz=smoothstep(uLen.y-.55,uLen.y,z)*smoothstep(-.1,.7,n.z+.35)*exp(-abs(vLp.y-.72)*4.2); c+=vec3(1.,.03,.02)*tz*(.016+vI.z*.16)*step(.5,st)*uTail; }
  { float g=uGhost*step(1.,vI.w)*step(vI.w,1.5),sw=fract(vLp.z*.11-uT*1.5),bd=smoothstep(.80,.97,sw)*smoothstep(1.,.985,sw); c+=(vec3(2.1,1.05,.16)*min(max(fr-.10,0.)*2.4,1.)*.7+mix(vec3(1.7,.9,.2),vec3(1.9,.16,.75),n.y*.5+.5)*bd*.55)*g*(.85+.3*uBeat); }
  gl_FragColor=vec4(fogit(c),1.);
}`;
export const RAMP_F = FRAG + `
varying vec3 vLp; flat varying vec4 vC; flat varying vec4 vB;
void main(){ vec3 n=normalize(vN),V=normalize(vV); vec3 L=light(vR,n); float gr=texture2D(uNoise,vLp.xz*.9).r; vec3 c; if(n.y>.4){ vec2 q=vec2(vLp.x,vLp.z); float tr=smoothstep(.42,.5,abs(fract(q.x*3.)-.5)+.12*step(.5,fract(q.y*6.))); c=vec3(.16,.17,.18)*(.5+gr)*L*(1.-.5*tr)+env(reflect(-V,n),vR,.15)*.10; float ch=abs(q.x)*1.1-q.y*.9; float a=smoothstep(.36,.46,abs(fract(ch*.55+uT*2.2)-.5))*step(abs(q.x),1.25); c+=a*vec3(3.4,.32,.08)*(.6+uBeat*.6); float ed=smoothstep(1.42,1.48,abs(q.x)); c+=ed*vec3(3.4,.32,.08)*.7; } else { float s=step(.5,fract((vLp.x+vLp.y)*1.5)); c=mix(vec3(.02),vec3(.62,.06,.02),s)*(L+.12+.4*uBeam*max(n.z,0.)*exp(-max(vD,0.)*.02)); } gl_FragColor=vec4(fogit(c),1.); }`;



// ---- landmarks: one per district, tall enough to steer by
export const MARK_V = VERT + `
uniform vec4 uM; varying vec3 vLp; varying vec2 vU; void main(){ vLp=position; vU=uv; vec3 p=position*uM.w; gl_Position=bend(vec3(uM.x+p.x,p.y+uM.y,uM.z-p.z),normal); }`;
export const GLOBE_F = FRAG + `
uniform vec4 uM,uShw; varying vec3 vLp; varying vec2 vU; vec3 hueS(float h){ h=fract(h); vec3 c=clamp(abs(fract(h+vec3(.93,.60,.27))*6.-3.)-1.,0.,1.); return c*c*(3.-2.*c); }
float cap(vec2 p,vec2 a,vec2 b){ vec2 q=p-a,d=b-a; return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.)); }
float dig(vec2 p,int n){ int m=n==0?63:n==1?6:n==2?91:n==3?79:n==4?102:n==5?109:n==6?125:n==7?7:n==8?127:111; float d=9.,w=.34,h=.40; if((m&1)>0) d=min(d,cap(p,vec2(-w,h*2.),vec2(w,h*2.))); if((m&2)>0) d=min(d,cap(p,vec2(w,h*2.),vec2(w,0.))); if((m&4)>0) d=min(d,cap(p,vec2(w,0.),vec2(w,-h*2.))); if((m&8)>0) d=min(d,cap(p,vec2(-w,-h*2.),vec2(w,-h*2.))); if((m&16)>0) d=min(d,cap(p,vec2(-w,-h*2.),vec2(-w,0.))); if((m&32)>0) d=min(d,cap(p,vec2(-w,h*2.),vec2(-w,0.))); if((m&64)>0) d=min(d,cap(p,vec2(-w,0.),vec2(w,0.))); return d; }
vec3 prog(int k,vec3 p,float a,float ang,vec2 q){ // q: flat coordinates on the side that faces you
  if(k==0||k==6){ vec3 c=vec3(.95,.93,1.)*.70; float ve=smoothstep(.62,.72,texture2D(uNoise,vec2(ang*.6,a*.35)).r)*smoothstep(.55,1.5,a); c=mix(c,vec3(1.,.05,.12),ve*.8); float n=texture2D(uNoise,vec2(ang*2.2,a*.6-uT*.08)).r; if(k==6){ c=vec3(.05,.10,.03)*(1.+n)*smoothstep(1.7,.8,a); vec3 ir=mix(vec3(1.,.80,.05),vec3(1.,.12,.0),smoothstep(.1,.9,a))*(.45+1.3*n); c=mix(c,ir*1.6,smoothstep(.98,.92,a)); float w=.10+.07*uBeat; c*=smoothstep(w,w+.05,abs(q.x)*(1.+q.y*q.y*2.6)); return c; }
    vec3 iris=hue(ang*.32+uT*.12)*(.5+1.2*n)*smoothstep(.16,.4,a)*1.7; c=mix(c,iris,smoothstep(.62,.59,a)); float pu=.22+.10*uBeat+.05*uDrunk; c=mix(c,vec3(0.),smoothstep(pu+.02,pu,a)); float bl=pow(max(0.,sin(uT*1.1)),160.); c*=1.-smoothstep(.02,.0,1.-abs(q.y)-bl); return c+smoothstep(.10,.05,length(q-vec2(-.08,.10)))*1.4; }
  if(k==1){ float w=texture2D(uNoise,vec2(p.x*.25+uT*.012,p.y*.6)).r,lat=p.y+.10*(w-.5)+.03*sin(ang*3.+uT*.2),b=texture2D(uNoise,vec2(lat*.9,.3)).r,d=texture2D(uNoise,vec2(atan(p.x,p.z)*.35+uT*.02+lat,lat*2.)).g; vec3 c=mix(hueS(uM.x*.01+.05)*.9,vec3(1.,.72,.45),b)*(.30+1.1*d*b+.4*b); float st=length((q-vec2(.18,-.22))*vec2(1.,1.9)); c=mix(c,vec3(1.,.16,.06)*(.7+.6*sin(st*46.-uT*2.)),smoothstep(.20,.12,st)); return c; }
  if(k==2){ float co=atan(p.x,p.z)*6.366,id=floor(co),h=uSpec[int(mod(abs(id),8.))]*1.15+.08; float y=abs(p.y),ro=floor(y*22.)/22.; vec3 c=hueS(id*.045+uT*.05+ro*.25)*step(ro,h)*(.5+1.1*ro+uBeat*.4); return c*step(.14,fract(co))*step(.18,fract(y*22.)); }
  if(k==3){ vec3 c=vec3(1.,.74,.05)*(.95-.35*dot(q,q)); float bk=step(.93,sin(uT*1.7)*.5+.5); vec2 e=vec2(abs(q.x)-.21,q.y-.17); float wk=q.x>0.?step(.6,sin(uT*.8)):bk; c*=smoothstep(.0,.02,length(e*vec2(1.7,mix(1.,9.,wk)))-.115); float r=length(q-vec2(0.,.06)),o=.10+.16*uBeat; float my=(-.06-q.y)/.5; float m=smoothstep(.02,.0,max(r-.52,q.y+.10))*smoothstep(.0,.02,.52-r)*step(r,.52); c=mix(c,vec3(.10,.01,.02),m*step(.30-o,r)); c=mix(c,vec3(1.,.10,.22),m*step(length(q-vec2(0.,-.42)),.16+.05*uBeat)); return c*1.15; }
  if(k==4){ float r=length(q)+.02,v=log(r)*5.+uT*5.,s=.5+.5*sin(v+ang*3.),t=.5+.5*sin(v*1.7-ang*5.); return hueS(v*.05+ang*.16)*smoothstep(.35,.9,s)*1.3+vec3(1.)*pow(t*s,6.)*(.5+uBeat*1.3)+hueS(uT*.2)*.05; }
  float n=max(uShw.w,0.),r=length(q),f=smoothstep(.115,.095,dig(q*1.75,int(n)))+smoothstep(.34,.10,dig(q*1.75,int(n)))*.25; vec3 hc_=n<3.5?vec3(1.,.06,.10):vec3(1.,.95,.9); float ring=smoothstep(.03,.015,abs(r-.80))*step(fract(ang*.159155+.5),1.-uBeat*.0-fract(1.-uBeat)*.0); float pul=smoothstep(.10,.0,abs(r-(1.-uBeat)*1.1))*uBeat; return hc_*(f*1.6*(.7+.6*uBeat)+ring*1.1+pul*.8)+hc_*.03; }
void main(){ vec3 p=normalize(vLp); vec3 gz=normalize(vec3((uPX-uM.x),-uM.y*.45,(uM.z-uS)*.80+10.)); gz=normalize(gz+.10*vec3(sin(uT*.7),sin(uT*1.1)*.6,0.)); float c=dot(p,gz),a=acos(clamp(c,-1.,1.)); vec3 t1=normalize(cross(vec3(0.,1.,0.),gz)),t2=cross(gz,t1); vec2 q=vec2(dot(p,t1),dot(p,t2))/(1.+max(c,-.2)); float ang=atan(q.y,q.x);
  vec3 k=prog(int(uShw.y+.5),p,a,ang,q); if(uShw.z<.999){ float e=smoothstep(-.06,.06,(uShw.z*2.6-1.3)-p.y+.10*sin(ang*6.)); vec3 k0=prog(int(uShw.x+.5),p,a,ang,q); k=mix(k0,k,e)+smoothstep(.12,.0,abs(uShw.z*2.6-1.3-p.y))*vec3(1.,.9,1.)*1.2; }
  float dk=clamp(-c*1.4,0.,1.); vec2 g=vec2(atan(p.x,p.z)*62.,asin(clamp(p.y,-1.,1.))*62.); g.x*=max(.12,sqrt(max(0.,1.-p.y*p.y))); vec2 dp=abs(fract(g)-.5); float l=clamp(1.5-fwidth(g.y)*3.2,0.,1.); k*=mix(.82,1.55*smoothstep(.50,.24,length(dp)),l); float hx=smoothstep(.96,1.,max(cos(p.y*60.),cos(atan(p.x,p.z)*30.)))*.25; k*=1.-hx*l; gl_FragColor=vec4(fogit((k*1.35+.004)*(1.-uDark)*(1.+uBeat*.22)*(1.-.45*dk)),1.); }`;
export const WHEELB_F = FRAG + `
uniform vec4 uM; varying vec3 vLp; varying vec2 vU;
void main(){ vec2 p=vLp.xy; float r=length(p),a=atan(p.y,p.x)+uT*.12; float rim=smoothstep(.022,.008,abs(r-.95))+smoothstep(.016,.006,abs(r-.86))*.7; float sp=smoothstep(.030,.010,abs(fract(a*24./6.28318)-.5)/24.*6.28318*r)*step(r,.95)*step(.08,r); float hub=smoothstep(.12,.09,r); vec2 q=vec2(fract(a*24./6.28318)-.5,r-.95); float gd=smoothstep(.045,.02,length(q*vec2(.26*r,1.))); float al=max(max(rim,sp*.8),max(hub,gd)); if(al<.2) discard; float wv=.5+.5*sin(r*16.-uT*5.); vec3 c=mix(hue(vLp.z+a*.16+uT*.05),hue(a*.16+.4),wv)*(.9+2.2*wv*(.5+uBeat))+gd*vec3(2.5,1.9,1.1)+hub*2.; gl_FragColor=vec4(fogit(c*(1.-uDark)),1.); }`;
export const PYR_F = FRAG + `
uniform vec4 uM; varying vec3 vLp; varying vec2 vU;
void main(){ vec3 n=normalize(vN),V=normalize(vV); float y=vLp.y; if(vU.x<-.5){ float w=abs(vLp.x)*(.0+1.)+abs(vLp.z); float d=length(vLp.xz)/.035; float a=exp(-d*d*.6)*exp(-(y-1.)*.12); gl_FragColor=vec4(hc(vec3(.55,.75,1.)*a*1.6),1.); return; } vec2 g=vec2((vLp.x+vLp.z)*22.,y*26.); vec2 id=floor(g); float w=step(h2(id),.35)*step(.25,fract(g.x))*step(.3,fract(g.y)); float ed=1.-abs(abs(vLp.x)-abs(vLp.z)); ed=smoothstep(.985,1.,ed)*step(.02,1.-y); float ln=smoothstep(.10,.0,abs(fract(y*7.-uT*.5)-.5)); vec3 c=vec3(.01,.01,.02)+env(reflect(-V,n),vR,.15)*.35+w*vec3(1.,.66,.3)*.5+ed*hue(uT*.05)*3.2+ln*hue(uT*.05+.4)*.5; gl_FragColor=vec4(fogit(c*(1.-uDark)),1.); }`;

// Wet reflections of lights. A lamp in wet asphalt is not a mirror image, it is a long smear from near its foot toward your eye. One quad each, laid flat on the road along that line.
const STRK = `
uniform vec3 uEye; varying vec2 vU; varying vec3 vCl; varying float vM;
void smear(vec3 l,float w,vec3 col){ float D=l.z-uEye.z; vCl=col; if(D<5.||D>330.||l.y>26.){gl_Position=vec4(2.,2.,2.,1.);return;} float m=uEye.y/(uEye.y+l.y),t0=m*.42,t1=min(.97,m*1.15+.62*(1.-m)),t=mix(t0,t1,position.y+.5); vM=(t-m)/(t<m?m-t0:t1-m); vU=vec2(position.x*2.,t*D); float x=uEye.x+(l.x-uEye.x)*t; vec4 p=bend(vec3(x+position.x*2.*w*(.35+.65*t),.035,uEye.z+D*t),vec3(0.,1.,0.)); p.z-=.0008*p.w; gl_Position=abs(x)>9.4?vec4(2.,2.,2.,1.):p; vCl*=(1.-vFg.a)*clamp((D-5.)*.1,0.,1.)*clamp((330.-D)*.01,0.,1.); }
`;
export const STREAK_V = '#define NOLIT\n' + VERT + `attribute vec4 iA,iB,iC;` + STRK + `void main(){ smear(iA.xyz,iA.w,iC.rgb*iC.a); }`;
export const STREAKL_V = '#define NOLIT\n' + VERT + `attribute vec4 iA,iB,iC;` + STRK + `void main(){ if(iB.x==0.){gl_Position=vec4(2.,2.,2.,1.);return;} bend(iA.xyz,vec3(0.,1.,0.)); vec3 c=nl(iA.x>0.?vL2():vL)*uLampK; if(vTy.x+vTy.w>.5) c*=0.; smear(vec3(iA.x-iB.x*1.75,8.3,iA.z),.62,c*1.5); }`;
export const STREAKS_V = '#define NOLIT\n' + VERT + `attribute vec4 iA,iB,iC; uniform sampler2D uAtlas; uniform vec3 uGrid;` + STRK + `void main(){ float ds=iA.z-uEye.z; if(iB.x==0.||iC.y>.5||ds<8.||ds>130.||iA.y>16.){gl_Position=vec4(2.,2.,2.,1.);return;} vec3 b=textureLod(uAtlas,(vec2(mod(iC.x,uGrid.x),uGrid.y-1.-floor(iC.x/uGrid.x))+.5)/uGrid.xy,6.).rgb; b*=b; smear(iA.xyz,max(abs(iB.x),abs(iB.y))*.22,b*iC.w*1.7*clamp((130.-ds)*.03,0.,1.)*(1.-uDark)*(1.+uBeat*.5)); }`;
export const STREAK_F = FRAG + `
varying vec2 vU; varying vec3 vCl; varying float vM;
void main(){ float n=texture2D(uNoise,vec2(vR.x*.21,vR.z*.035)).r,n2=texture2D(uNoise,vR.xz*vec2(.05,.012)).g; float a=exp(-vU.x*vU.x*3.2)*(vM<0.?pow(max(1.+vM,0.),1.5):exp(-vM*vM*4.5)*(1.-vM)); a*=uWet*(.25+1.1*n*n2*2.); gl_FragColor=vec4(hc(vCl*a*.75),1.); }`;
// glow: a soft disc around things that shine, coloured by the thing itself
export const HALOL_V = '#define NOLIT\n' + VERT + `attribute vec4 iA,iB,iC; uniform vec3 uDbl; varying vec2 vU; varying vec3 vCl; void main(){ if(iB.x==0.||iA.z<uS-20.){gl_Position=vec4(2.,2.,2.,1.);return;} vec4 p=bend(vec3(iA.x-iB.x*1.75,8.25,iA.z),vec3(0.,1.,0.)); if(p.w<1.5){gl_Position=vec4(2.,2.,2.,1.);return;} vU=position.xy*2.; float r=(1.5+p.w*.012); p.xy+=position.xy*2.*r*vec2(projectionMatrix[0][0],projectionMatrix[1][1])+uDbl.xy*p.w*smoothstep(8.,30.,p.w); gl_Position=p; vCl=(nl(iA.x>0.?vL2():vL)*.95+.05)*uLampK*(1.-vFg.a*.7)*clamp((p.w-1.5)*.15,0.,1.)*(uDbl.z>.001?uDbl.z:1.); }`;
export const HALOS_V = '#define NOLIT\n' + VERT + `attribute vec4 iA,iB,iC; uniform sampler2D uAtlas; uniform vec3 uGrid,uDbl; varying vec2 vU; varying vec3 vCl; void main(){ if(iB.x==0.||iC.y>.5||iA.z<uS-10.||iA.z>uS+320.){gl_Position=vec4(2.,2.,2.,1.);return;} vec4 p=bend(iA.xyz,vec3(0.,1.,0.)); if(p.w<2.){gl_Position=vec4(2.,2.,2.,1.);return;} vU=position.xy*2.; vec2 z=iB.z<0.?iB.yx:iB.xy; float ca=abs(cos(iA.w)); z.x*=max(ca,.35); vec2 r=z*.5+1.1+max(z.x,z.y)*.42; p.xy+=position.xy*2.*r*vec2(projectionMatrix[0][0],projectionMatrix[1][1])+uDbl.xy*p.w*smoothstep(8.,30.,p.w); p.z+=.002*p.w; gl_Position=p; vec3 b=textureLod(uAtlas,(vec2(mod(iC.x,uGrid.x),uGrid.y-1.-floor(iC.x/uGrid.x))+.5)/uGrid.xy,6.).rgb; vCl=b*b*iC.w*.62*(1.-uDark)*(1.+uBeat*(.5+uDrunk))*(1.-vFg.a*.8)*clamp((p.w-2.)*.1,0.,1.)*(uDbl.z>.001?uDbl.z*1.6:1.); }`;
export const HALO_F = FRAG + `varying vec2 vU; varying vec3 vCl; void main(){ float r=dot(vU,vU); if(r>1.) discard; float a=1.-r; gl_FragColor=vec4(hc(vCl*(a*a*a*.55+exp(-r*26.)*.5)),1.); }`;
// eyelids, a hit to the head, a white-out: one quad that only exists while it is needed
export const LID_V = `varying vec2 vU; void main(){ vU=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;
export const LID_F = `precision highp float; varying vec2 vU; uniform vec4 uLid; uniform vec4 uCopA; uniform float uT; void main(){ float x=(vU.x-.5)*2.,k=uLid.x,e=1.; if(k>.001){ float s=.10+.12*k,q=1.-.22*x*x; e=smoothstep(0.,s,1.-k*.60*q-vU.y)*smoothstep(0.,s,vU.y-k*.46*q); } float d=smoothstep(.2,.75,length(vU-.5)); vec4 o=vec4(0.,0.,0.,1.-e); o=mix(o,vec4(.55,.03,.05,1.),uLid.y*d*.8); float c=uCopA.x*smoothstep(.25,.95,1.-vU.y*1.3)*smoothstep(.1,.6,abs(vU.x-.5)*1.5+.15)*.6; o=mix(o,vec4(mix(vec3(1.,.03,.02),vec3(.10,.35,.9),abs(step(.5,fract(uT*2.6))-step(.5,vU.x))),1.),c*(1.-o.a)); o=mix(o,vec4(1.,.96,.92,1.),uLid.z); o=mix(o,vec4(0.,0.,0.,1.),uLid.w); gl_FragColor=o; }`;
