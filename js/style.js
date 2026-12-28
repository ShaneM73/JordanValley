// Picture styles drawn over the finished 3D view: an oil painting, an early black and white film, a blue hologram, and a world made of falling green code.
// Painting: three layers of separate brush strokes, broad to fine. Each stroke takes one color from the scene and lies along the form under it.
window.artStyles = (T, ren, small) => {
const has = ren.extensions.has('EXT_color_buffer_float') || ren.extensions.has('EXT_color_buffer_half_float'), HF = has ? T.HalfFloatType : T.UnsignedByteType;
const target = (type, o = {}) => new T.WebGLRenderTarget(4, 4, {type, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false, ...o});
const scene = target(HF, {depthBuffer: true, stencilBuffer: true, samples: small ? 0 : 4}), tone = target(T.UnsignedByteType), tenA = target(HF), tenB = target(HF), paint = target(HF), softA = target(T.UnsignedByteType), softB = target(T.UnsignedByteType);
const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), tri = new T.BufferGeometry(); tri.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); const quad = new T.Mesh(tri), stage = new T.Scene(); quad.frustumCulled = false; stage.add(quad);
const BRUSH = small ? .62 : .5; // brush size, 1 = the first broad version
const noise = (() => { const n = 256, d = new Uint8Array(n * n * 4); let s = 9; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < d.length; i++) d[i] = r() * 256; const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t; })();
const HEAD = 'precision highp float; varying vec2 uv0; uniform sampler2D a; uniform sampler2D b; uniform sampler2D nz; uniform vec2 px; uniform vec2 off; uniform float t; uniform float yr; uniform float calm;\n';
const pass = (body, defs = '') => new T.ShaderMaterial({depthTest: false, depthWrite: false, uniforms: {a: {value: null}, b: {value: null}, nz: {value: noise}, px: {value: new T.Vector2()}, off: {value: new T.Vector2()}, t: {value: 0}, yr: {value: 1}, calm: {value: 0}, dir: {value: new T.Vector2()}, c4: {value: null}, S: {value: 1}}, vertexShader: 'varying vec2 uv0; void main(){ uv0=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: HEAD + defs + 'void main(){\n' + body + '\n}'});
const LUM = 'float lum(vec3 c){ return dot(c,vec3(.299,.587,.114)); }\n';
// scene light to screen color, the same curve the plain view uses
const toneM = pass(`vec3 c=texture2D(a,uv0).rgb*(.8/.6); c=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*c; c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081); c=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*c; c=clamp(c,0.,1.); c=mix(pow(c,vec3(.41666))*1.055-.055,c*12.92,vec3(lessThanEqual(c,vec3(.0031308)))); gl_FragColor=vec4(c,1.);`);
const tensorM = pass(`#define S(x,y) texture2D(a,uv0+px*vec2(x,y)).rgb
 vec3 u=(-S(-1.,-1.)-2.*S(-1.,0.)-S(-1.,1.)+S(1.,-1.)+2.*S(1.,0.)+S(1.,1.))*.25, v=(-S(-1.,-1.)-2.*S(0.,-1.)-S(1.,-1.)+S(-1.,1.)+2.*S(0.,1.)+S(1.,1.))*.25; gl_FragColor=vec4(dot(u,u),dot(v,v),dot(u,v),1.);`);
const blurM = pass(`vec4 c=vec4(0.); float w=0.; for(int i=-6;i<=6;i++){ float g=exp(-float(i*i)/14.); c+=texture2D(a,uv0+dir*px*float(i))*g; w+=g; } gl_FragColor=c/w;`, 'uniform vec2 dir;\n');
const brightM = pass(`vec3 c=texture2D(a,uv0).rgb; float l=dot(c,vec3(.13,.45,.42)); gl_FragColor=vec4(vec3(l*l*smoothstep(.45,.95,l)),1.);`);
const paintM = pass(`
 vec2 P=uv0/px+off; float u=S; gl_FragColor=vec4(texture2D(c4,uv0).rgb,.25);
 layer(P,34.*u,86.*u,30.*u,0.,1.,gl_FragColor,3.1); layer(P,17.*u,46.*u,14.*u,.0004,.5,gl_FragColor,7.7); layer(P,8.4*u,22.*u,6.4*u,.0013,.12,gl_FragColor,13.3); layer(P,4.2*u,10.5*u,3.*u,.0036,.03,gl_FragColor,21.9);`, `uniform sampler2D c4; uniform float S;
vec4 h4(vec2 c){ return texture2D(nz,(mod(c,256.)+.5)/256.); }
// cells hold one stroke each. need: how much detail a spot must have before this brush is used. any: chance of using it anyway
void layer(vec2 P,float g,float len,float wid,float need,float any,inout vec4 o,float sd){ vec2 id=floor(P/g); float top=-1.; vec3 col=vec3(0.); float ht=0.;
 for(int j=-2;j<=2;j++) for(int i=-2;i<=2;i++){ vec2 c=id+vec2(i,j); vec4 r=h4(c+sd*vec2(17.,31.)); if(r.w<=top) continue; vec2 q=(c+r.xy)*g, uv=(q-off)*px; vec2 d=P-q; if(dot(d,d)>len*len*.3) continue; if(uv.x<-.05||uv.x>1.05||uv.y<-.05||uv.y>1.05) continue;
  vec3 t3=texture2D(b,uv).xyz; float en=t3.x+t3.y; vec4 r2=h4(c.yx+sd*vec2(41.,7.)); if(en<need*(.6+.8*r2.x)&&r2.y>any) continue;
  // direction: along edges where there are any, otherwise a loose drifting hand
  float th=(texture2D(nz,q/(5200.*S)).r+texture2D(nz,q/(2300.*S)+.4).g-1.)*2.2+.5; vec2 fl=vec2(cos(th),sin(th)); t3+=.0016*vec3(fl.y*fl.y,fl.x*fl.x,-fl.x*fl.y); float dd=sqrt((t3.y-t3.x)*(t3.y-t3.x)+4.*t3.z*t3.z), l1=.5*(t3.x+t3.y+dd); vec2 e=vec2(l1-t3.x,-t3.z); e=dot(e,e)>1e-12?normalize(e):vec2(0.,1.); float aj=(r.z-.5)*.7; e=vec2(e.x*cos(aj)-e.y*sin(aj),e.x*sin(aj)+e.y*cos(aj));
  float L=len*mix(.72,1.15,r2.z)*.5, B=wid*mix(.7,1.2,r2.w)*.5; vec2 k=vec2(dot(d,e),dot(d,vec2(-e.y,e.x))); k.y+=(r2.x-.5)*.5*B*(k.x/L)*(k.x/L); vec2 n=k/vec2(L,B); if(abs(n.x)>1.||abs(n.y)>1.) continue;
  float br=texture2D(nz,vec2(k.x/(len*7.)+r.x,k.y/(wid*.0+22.*S)+r.y)).r, br2=texture2D(nz,vec2(k.x/(len*3.)+r.y,k.y/(9.*S)+r.x)).g; // hairs of the brush
  float ru=clamp(g/(17.*S),.22,1.); float edge=min((1.-abs(n.y))*B/(1.6*S)-br*1.1*ru,(1.-abs(n.x))*L/(7.*S)-br2*1.7*ru); if(edge<0.) continue; if(ru>.4&&n.x>.25&&br2*.55+br*.45<(n.x-.25)*.62) continue; // the stroke runs dry toward its end
  top=r.w; vec3 cc=mix(texture2D(c4,uv).rgb,texture2D(a,uv).rgb,g<12.*S?1.:g<24.*S?.7:.25); float y=dot(cc,vec3(.3,.59,.11));
  cc*=1.+(r.z-.5)*.15; cc+=(r2.w-.5)*vec3(.075,.012,-.075)*(.35+y); cc+=(br-.5)*.07*(.3+y); col=cc; ht=.32+.36*br+.16*br2+.22*smoothstep(.45,.95,abs(n.y))*(1.-smoothstep(.95,1.,abs(n.y))); }
 if(top>-.5) o=vec4(col,ht); }
`);
const oilM = pass(`
 float k=1.; vec4 p=texture2D(a,uv0), l=texture2D(a,uv0-vec2(k,0.)*px), r=texture2D(a,uv0+vec2(k,0.)*px), d=texture2D(a,uv0-vec2(0.,k)*px), u=texture2D(a,uv0+vec2(0.,k)*px); vec3 c=p.rgb*.6+(l.rgb+r.rgb+d.rgb+u.rgb)*.1; float y=lum(c), body=mix(.35,1.,smoothstep(.05,.7,y)); // light areas carry thicker paint
 vec3 n=normalize(vec3((vec2(l.a-r.a,d.a-u.a))*body*1.15,1.)), li=normalize(vec3(-.5,.6,.72)); float df=dot(n,li)/li.z, sp=pow(max(0.,dot(n,normalize(li+vec3(0.,0.,1.)))),60.)-.02;
 // palette: rich color, violet-blue shadows, golden light, no true black
 c=mix(vec3(y),c,1.28); vec3 sh=vec3(.92,.97,1.16), hi=vec3(1.07,1.005,.86); c*=mix(sh,hi,smoothstep(.10,.55,y)); c=vec3(.095,.082,.098)+c*.93; c=mix(c,pow(c,vec3(.82)),.65); c=mix(c,vec3(1.,.945,.80)*(.35+.68*y),.09+.17*smoothstep(.62,.95,y));
 c*=1.+(df-1.)*.42; c+=vec3(1.,.96,.88)*max(sp,0.)*.03*body;
 vec2 q=uv0/px/S; float wv=(sin(q.x*2.1)*sin(q.y*2.1))*.6+.4*sin(q.x*2.1+sin(q.y*2.1)); c*=1.+wv*.02*(1.3-body);
 vec2 e=uv0-.5; c*=1.-.34*smoothstep(.34,.86,length(e*vec2(1.,.95))); c*=vec3(1.015,1.,.955); gl_FragColor=vec4(clamp(c,0.,1.),1.);`, LUM + 'uniform float S;\n');
const filmM = pass(`
 float f=floor(t*18.), age=mix(1.,.62,yr), go=1.-calm; vec2 j=(vec2(rnd(vec2(f,1.)),rnd(vec2(f,2.)))-.5)*vec2(.0011,.0022)*age*go; j.y+=go*age*.004*step(.986,rnd(vec2(floor(t*3.),5.)))*sin(t*40.); vec2 p=uv0+j; vec2 e=p-.5; float rr=dot(e,e);
 float sf=1.1+rr*5.; vec3 c=texture2D(a,p).rgb*.4; c+=(texture2D(a,p+vec2(sf,0.)*px).rgb+texture2D(a,p-vec2(sf,0.)*px).rgb+texture2D(a,p+vec2(0.,sf)*px).rgb+texture2D(a,p-vec2(0.,sf)*px).rgb)*.15;
 // early film saw blue well and red poorly: brick goes dark, sky goes pale
 vec3 mixv=mix(vec3(.10,.46,.44),vec3(.21,.50,.29),yr); float l=dot(c,mixv)*mix(1.08,1.02,yr); l+=texture2D(b,p).r*mix(.62,.46,yr); l=clamp((l-.045)*1.09,0.,1.4); l=l*l*(3.-2.*min(l,1.))*.55+l*.47; l=1.-exp(-l*1.75); l*=1.13;
 float ex=1.+go*age*(.055*(rnd(vec2(f,7.))-.5)+.05*sin(t*7.3)*sin(t*2.1)+.03*sin(t*23.)); l*=ex; l*=1.-(.80+.10*go*(rnd(vec2(f,8.))-.5))*smoothstep(.10,.62,rr*1.35);
 vec2 gp=uv0/px/GS+vec2(rnd(vec2(f*go,3.)),rnd(vec2(f*go,4.)))*256.; float gr=(texture2D(nz,gp/256.).r+texture2D(nz,gp/97.).g-1.); l+=gr*.15*age*(1.-.55*l)*smoothstep(0.,.12,l+.05);
 // dust, hairs and scratches
 float asp=px.y/px.x; for(int i=0;i<5;i++){ float s=float(i), on=step(1.-.34*age*go,rnd(vec2(f,s+20.))); vec2 o=vec2(rnd(vec2(f,s+30.)),rnd(vec2(f,s+40.))), dd=(uv0-o)*vec2(asp,1.); float sz=mix(.0012,.0052,pow(rnd(vec2(f,s+50.)),3.)), a2=atan(dd.y,dd.x), dp=smoothstep(sz,sz*.35,length(dd)*(1.+.35*sin(a2*3.+s))); l=mix(l,step(.42,rnd(vec2(f,s+60.)))*.92,dp*on*.8); }
 for(int i=0;i<3;i++){ float s=float(i), h=floor(t*(1.1+s*.7)), on=step(1.-.42*age*go,rnd(vec2(h,s+70.))), x=rnd(vec2(h,s+80.))+.0016*sin(uv0.y*5.+t*3.)+.0007*rnd(vec2(f,s)); float w=smoothstep(1.3*px.x,0.,abs(uv0.x-x))*(.35+.65*texture2D(nz,vec2(s*.3,uv0.y*.9+f*.13)).r); l+=on*w*(rnd(vec2(h,s+90.))>.3?.30:-.28); }
 vec2 q=abs(uv0-.5)*2.; vec2 fr=vec2(1./asp,1.); float cr=length(max((q-1.)/fr*1.+.085,0.)); l*=smoothstep(.088,.074,cr); // rounded corners of the projector gate
 l=clamp(l,0.,1.); vec3 o=mix(vec3(.012,.011,.011),vec3(.985,.972,.945),l); gl_FragColor=vec4(o,1.);`, `#define GS ${small ? '1.1' : '1.5'}\nfloat rnd(vec2 v){ return fract(sin(dot(v,vec2(12.9898,78.233)))*43758.5453); }\n`);
// Hologram: the scene as a projected 3D record. Depth gives every surface its place, so outlines, height slices, a ground grid and a sweeping scan can be drawn on it.
const holoM = pass(`
 float go=1.-calm, fr=floor(t*14.), row=floor(uv0.y*70.), burst=step(.93,rnd(vec2(floor(t*1.7),3.))); vec2 p=uv0+vec2((rnd(vec2(fr,row))-.5)*.022*step(.86,rnd(vec2(row,fr+9.)))*burst*go,0.); vec2 e=px*LW;
 float z=vz(p), iz=1./z, zl=vz(p-vec2(e.x,0.)), zr=vz(p+vec2(e.x,0.)), zd=vz(p-vec2(0.,e.y)), zu=vz(p+vec2(0.,e.y)); vec3 dir=F+R*(p.x*2.-1.)+U*(p.y*2.-1.), nd=normalize(dir); float ang=length(U)*2.*e.y;
 float era=cut>0.?step(cut,uv0.x):yr; vec3 base=mix(vec3(.10,.86,.74),vec3(.12,.64,1.),era), ice=mix(vec3(.66,1.,.93),vec3(.72,.94,1.),era); vec3 col; float mote=step(.9985,rnd(floor((uv0/px)/3.)+floor(t*.6)))*.16;
 float hz=exp(-abs(nd.y)*11.); vec3 back=base*.022+base*hz*.10*(.75+.25*sin(nd.y*420.)); L0=lum(texture2D(a,p).rgb);
 if(z>15000.){ col=back+base*mote; }
 else {
  // on a flat surface 1/depth changes evenly across the picture, so any bend in it is a real corner or outline
  float k=(abs(1./zl+1./zr-2.*iz)+abs(1./zd+1./zu-2.*iz))/iz/ang, edge=smoothstep(.45+z*.0006,2.2+z*.0012,k);
  // leaves are all outline. count the depth jumps on a small ring and draw crowded spots softly
  float jumps=0., pz=vz(p+vec2(5.,0.)*e); for(int i=1;i<=8;i++){ float an=float(i)*.7854, qz=vz(p+vec2(cos(an),sin(an))*5.*e); jumps+=step(.012,abs(qz-pz)/min(qz,pz)); pz=qz; } float crowd=smoothstep(2.5,5.5,jumps); edge*=1.-.74*crowd;
  vec3 P=at(p,z), a1=at(p+vec2(e.x,0.),zr)-P, a2=P-at(p-vec2(e.x,0.),zl), b1=at(p+vec2(0.,e.y),zu)-P, b2=P-at(p-vec2(0.,e.y),zd); vec3 N=normalize(cross(abs(zr-z)<abs(z-zl)?a1:a2,abs(zu-z)<abs(z-zd)?b1:b2)); float up=abs(N.y), ft=z*ang, dist=length(P-cp), face=abs(dot(N,nd));
  float dl=abs(lum(texture2D(a,p+vec2(e.x,0.)).rgb)-lum(texture2D(a,p-vec2(e.x,0.)).rgb))+abs(lum(texture2D(a,p+vec2(0.,e.y)).rgb)-lum(texture2D(a,p-vec2(0.,e.y)).rgb));
  float wall=1.-smoothstep(.45,.8,up), slice=(ln(P.y-t*.35*go,1.,ft)*.45+ln(P.y,5.,ft)*.55)*wall, grid=(max(ln(P.x,10.,ft),ln(P.z,10.,ft))*.30+max(ln(P.x,50.,ft),ln(P.z,50.,ft))*.70)*(1.-wall);
  vec2 q=up>.6?P.xz:abs(N.x)>abs(N.z)?P.zy:P.xy; float dots=pt(q,1.25,ft)+pt(q,.3125,ft)+pt(q,5.,ft)*.6;
  float cyc=mod(t,9.)/9., rad=30.+2600.*pow(cyc,1.7), w=14.+rad*.045, band=exp(-pow((dist-rad)/w,2.))*(1.-cyc*.55)*go, tail=smoothstep(rad-w*16.,rad,dist)*step(dist,rad)*(1.-cyc)*go;
  col=base*(.030+.34*pow(L0,1.25))*(.75+.5*dots)+base*pow(1.-face,2.5)*.20+ice*edge*(.62+.3*L0)+base*min(dl,.5)*.85*(1.-.6*crowd)+base*slice*.17+base*grid*.20;
  col+=mix(ice,vec3(1.,.66,.30),.55)*band*(.16+.75*edge+.5*dots+.5*dl)+base*tail*(.05+.22*dots+.25*edge);
  col=mix(back*1.6,col,exp(-max(0.,z-120.)/2500.)); col+=base*mote*.5; }
 col*=1.+go*(.045*sin(t*31.)*sin(t*7.7)-.16*step(.985,rnd(vec2(fr,1.)))); gl_FragColor=vec4(col,1.);`, LUM + `#define LW ${small ? '1.' : '1.25'}
uniform sampler2D c4; uniform vec3 cp; uniform vec3 R; uniform vec3 U; uniform vec3 F; uniform vec2 nf; uniform float cut; float L0;
float rnd(vec2 v){ return fract(sin(dot(v,vec2(12.9898,78.233)))*43758.5453); }
float vz(vec2 u){ return nf.x*nf.y/(nf.y-texture2D(c4,u).x*(nf.y-nf.x)); }
vec3 at(vec2 u,float z){ return cp+(F+R*(u.x*2.-1.)+U*(u.y*2.-1.))*z; }
float pt(vec2 q,float per,float ft){ return smoothstep(.30,.12,length(fract(q/per)-.5))*(1.-smoothstep(.12,.34,ft/per))*smoothstep(.022,.06,ft/per); }
float ln(float v,float per,float ft){ float f=abs(fract(v/per-.5)-.5)*per; return (1.-smoothstep(ft*.55,ft*1.6,f))*(1.-smoothstep(.10,.34,ft/per)); }
`); for (const k of ['cp', 'R', 'U', 'F']) holoM.uniforms[k] = {value: new T.Vector3()}; holoM.uniforms.nf = {value: new T.Vector2()}; holoM.uniforms.cut = {value: 0};
const beamM = pass(`
 float go=1.-calm; vec2 e=uv0-.5; float ca=(.5+2.4*dot(e,e))*CA; vec3 c=vec3(texture2D(a,uv0+vec2(ca,0.)*px).r,texture2D(a,uv0).g,texture2D(a,uv0-vec2(ca,0.)*px).b)+texture2D(b,uv0).rgb*1.15;
 float y=uv0.y/px.y; c*=.86+.14*sin(y*6.2832/SL); c*=1.+.10*go*smoothstep(.06,0.,abs(fract(uv0.y+t*.07)-.5)); c+=vec3(.004,.016,.024); c*=1.-.62*smoothstep(.30,.80,length(e*vec2(1.,.92)));
 c=1.-exp(-c*1.7); c+=(texture2D(nz,uv0/px/256.+fract(t*vec2(7.1,3.3))*go).r-.5)*.022; gl_FragColor=vec4(clamp(c,0.,1.),1.);`, `#define SL ${small ? '3.' : '4.'}\n#define CA ${small ? '.7' : '1.4'}\n`);
// Code: the whole scene is made of falling green code. Depth gives every surface its place, so the symbols stick to walls, streets and people and run down them.
const glyphs = (() => { // 64 symbols drawn from pen strokes, so they look the same on every device: katakana, then numerals
  const L = '19 8976|79 58;63 5441|51 11 95;93 5592 51|95 25 71;25 85|15 18 55 51|15 18;25 85|55 51|11 91;17 97|67 61|66 12;16 96 92 71|59 56 41 11;18 88|16 96|48 61;49 16|39 89 95 51;39 15|36 96|66 51;19 89 81 11;16 96|39 34|79 74 51;18 39|15 36|12 52 97;18 88 55 11|55 91;15 96 74|49 42 52 92;18 36|89 84 41;49 16|39 89 95 51|36 74;79 38|15 95|58 52 31;18 36|48 56|89 84 41;28 88|15 95|55 31;39 31|36 73;15 95|59 55 31;28 88|11 91;18 88 51 11|35 82;59 57|17 87 14|56 51|65 82;38 11|58 91;29 22 82|26 85;18 88 85 41;14 48 91;15 95|59 51|33 11|73 91;18 88 54|35 63;28 77|26 75|13 82;59 12 82|64 91;79 11|36 83;28 88|15 95|48 42 82;16 96 74|39 51;28 78 71|11 91;18 88 81 11|15 85;28 88|15 85 82 41;29 25|79 75 41;39 35 11|69 62 95;29 21 94;18 88 81 11 18;15 18 88 85 41;18 37|11 41 97'.split(';'), N = 8, z = 64, c = document.createElement('canvas'); c.width = c.height = N * z; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, N * z, N * z); g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 5.6; g.lineCap = g.lineJoin = 'round';
  for (let i = 0; i < 64; i++) { const x = i % N * z, y = (i / N | 0) * z; if (i < L.length) for (const k of L[i].split('|')) { g.beginPath(); (k.match(/\d\d/g) || []).forEach((q, n) => g[n ? 'lineTo' : 'moveTo'](x + z - 8 - q[0] * 5.1, y + 58 - q[1] * 5.4)); g.stroke(); } else { g.save(); g.translate(x + z / 2, y + z / 2 + 2); g.scale(-1, 1); g.font = '700 50px "Public Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('0123456789:=+*<>Z7'[(i - L.length) % 18], 0, 0); g.restore(); } }
  const t = new T.CanvasTexture(c); t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; return t; })();
const codeM = pass(`
 float go=1.-calm, T0=t*go; vec2 p=uv0, e=px*LW; float hh=1./px.y; L0=lum(texture2D(a,p).rgb);
 float z=vz(p), iz=1./z, zl=vz(p-vec2(e.x,0.)), zr=vz(p+vec2(e.x,0.)), zd=vz(p-vec2(0.,e.y)), zu=vz(p+vec2(0.,e.y)); vec3 dir=F+R*(p.x*2.-1.)+U*(p.y*2.-1.), nd=normalize(dir); float ang=length(U)*2.*e.y;
 float era=cut>0.?step(cut,uv0.x):yr; vec3 g1=mix(vec3(.30,1.,.24),vec3(.07,1.,.34),era), hot=vec3(.80,1.,.86); vec3 col;
 // rain behind everything. it turns with the view
 float yaw=atan(F.x,-F.z)*hh/(2.*length(U)), pit=asin(clamp(F.y,-1.,1.))*hh/(2.*length(U)); vec2 sp=vec2(uv0.x/px.x+yaw,uv0.y/px.y+pit);
 vec2 r1=code(sp,hh/44.,hh/44.,T0,11.), r2=code(sp*vec2(1.,1.)+vec2(97.,31.),hh/78.,hh/78.,T0*.7,23.); float sky=smoothstep(-.35,.25,nd.y); vec3 back=(g1*r1.x*.42+hot*r1.y*.40)+(g1*r2.x*.20); back*=.16+.50*sky; back+=g1*.012+g1*.05*exp(-abs(nd.y)*14.);
 if(z>15000.) col=back;
 else {
  // on a flat surface 1/depth changes evenly across the picture, so any bend in it is a real corner or outline
  float k=(abs(1./zl+1./zr-2.*iz)+abs(1./zd+1./zu-2.*iz))/iz/ang, edge=smoothstep(.45+z*.0006,2.2+z*.0012,k);
  // leaves are all outline. count the depth jumps on a small ring and treat crowded spots as one soft mass
  float jumps=0., pz=vz(p+vec2(5.,0.)*e); for(int i=1;i<=8;i++){ float an=float(i)*.7854, qz=vz(p+vec2(cos(an),sin(an))*5.*e); jumps+=step(.012,abs(qz-pz)/min(qz,pz)); pz=qz; } float crowd=smoothstep(2.5,5.5,jumps); edge*=1.-.95*crowd;
  vec3 P=at(p,z), a1=at(p+vec2(e.x,0.),zr)-P, a2=P-at(p-vec2(e.x,0.),zl), b1=at(p+vec2(0.,e.y),zu)-P, b2=P-at(p-vec2(0.,e.y),zd); vec3 N=normalize(cross(abs(zr-z)<abs(z-zl)?a1:a2,abs(zu-z)<abs(z-zd)?b1:b2)); float up=abs(N.y), ft=length(U)*2.*px.y*z, dist=length(P-cp), face=max(abs(dot(N,nd)),.06);
  float dl=abs(lum(texture2D(a,p+vec2(e.x,0.)).rgb)-lum(texture2D(a,p-vec2(e.x,0.)).rgb))+abs(lum(texture2D(a,p+vec2(0.,e.y)).rgb)-lum(texture2D(a,p-vec2(0.,e.y)).rgb)); dl=min(dl,.5)*(1.-.88*crowd);
  // symbols keep about the same size on screen: far surfaces use a coarser grid of them
  float lv=log2(ft*hh/60./pow(face,.55)), l0=floor(lv), bl=smoothstep(.72,1.,lv-l0), s0=exp2(l0+1.), s1=s0*2.; vec2 q=up>.72?vec2(P.x,-P.z):vec2(abs(N.x)>abs(N.z)?P.z*sign(N.x):-P.x*sign(N.z),P.y); float w=up>.72?.55:1.;
  vec2 c0=code(q,s0,s0/ft*face,T0*w,3.), c1=code(q+7.3,s1,s1/ft*face,T0*w,5.), cc=mix(c0,c1,bl); vec2 cl=code(sp,hh/62.,hh/62.,T0,7.); cc=mix(cc,cl,step(.55,crowd));
  float wl=1.-smoothstep(.45,.75,up), lit=(.24+1.2*pow(L0,.8))*(1.+.55*wl)*(1.-.30*crowd); float cyc=mod(T0,11.)/11., rad=20.+2400.*pow(cyc,1.7), band=exp(-pow((dist-rad)/(22.+rad*.07),2.))*(1.-cyc*.5)*go; // now and then a surge runs outward through the code
  col=g1*(.012+.085*L0*(1.+.8*wl))*(1.-.5*crowd)+g1*cc.x*lit*(1.+1.6*band)+hot*cc.y*lit*.95+g1*edge*(.34+.40*L0)+hot*edge*band*.6+g1*dl*.55+g1*band*.035;
  col=mix(back+g1*.03,col,exp(-max(0.,z-200.)/3000.)); }
 col*=1.+go*.03*sin(t*27.)*sin(t*6.1); gl_FragColor=vec4(col,1.);`, LUM + `#define LW ${small ? '1.' : '1.25'}
uniform sampler2D c4; uniform sampler2D gl; uniform vec3 cp; uniform vec3 R; uniform vec3 U; uniform vec3 F; uniform vec2 nf; uniform float cut; float L0;
float rnd(vec2 v){ v=mod(v,vec2(761.,577.)); return fract(sin(dot(v,vec2(12.9898,78.233)))*43758.5453); }
float vz(vec2 u){ return nf.x*nf.y/(nf.y-texture2D(c4,u).x*(nf.y-nf.x)); }
vec3 at(vec2 u,float z){ return cp+(F+R*(u.x*2.-1.)+U*(u.y*2.-1.))*z; }
// falling code on a flat sheet. q: place on it with y up, s: symbol height, pix: its size on screen. gives the green trail and the bright leading symbol
vec2 code(vec2 q,float s,float pix,float tt,float sd){ vec2 u=q/vec2(s*.68,s), c=floor(u), f=u-c; float h=rnd(vec2(c.x,sd)), len=mix(12.,34.,rnd(vec2(c.x,sd+1.))), ph=fract(c.y/len+tt*mix(.16,.42,h)+h*7.), tr=exp(-ph*4.6), first=step(ph*len,1.05); float n=floor(rnd(vec2(c.x+sd*3.,c.y+floor(tt*mix(.4,5.,pow(rnd(c+sd),3.))+h*9.)))*64.); vec2 g=(vec2(mod(n,8.),floor(n/8.))+vec2(.5+(f.x-.5)*.86,1.-f.y))/8.; float m=textureLod(gl,vec2(g.x,1.-g.y),clamp(log2(64./max(pix,1.)),0.,4.5)).r; m=smoothstep(.12,.62,m)*smoothstep(2.5,6.,pix)+.22*(1.-smoothstep(2.5,6.,pix)); return vec2(m*(.10+.95*tr)*(1.-first),m*first*1.25); }
`); for (const k of ['cp', 'R', 'U', 'F']) codeM.uniforms[k] = {value: new T.Vector3()}; codeM.uniforms.nf = {value: new T.Vector2()}; codeM.uniforms.cut = {value: 0}; codeM.uniforms.gl = {value: glyphs};
const codeBeamM = pass(`
 float go=1.-calm; vec2 e=uv0-.5; vec3 c=texture2D(a,uv0).rgb+texture2D(b,uv0).rgb*1.05; float y=uv0.y/px.y; c*=.92+.08*sin(y*6.2832/SL); c*=1.-.55*smoothstep(.32,.82,length(e*vec2(1.,.92)));
 c=1.-exp(-c*1.75); c+=vec3(.002,.010,.004)+(texture2D(nz,uv0/px/256.+fract(t*vec2(7.1,3.3))*go).r-.5)*vec3(.006,.016,.008); gl_FragColor=vec4(clamp(c,0.,1.),1.);`, `#define SL ${small ? '3.' : '4.'}\n`);
const run = (m, a, b, to, w, h) => { const u = m.uniforms; u.a.value = a && a.texture; u.b.value = b && b.texture; u.px.value.set(1 / w, 1 / h); quad.material = m; ren.setRenderTarget(to); ren.render(stage, cam); };
const buf = new T.Vector2(); let W = 0, H = 0, ease = 1, deep = null; // deep: the scene with its depth kept, made when the hologram is first used
const fit = (oil, holo) => { ren.getDrawingBufferSize(buf); const cap = (small ? 760000 : oil || holo ? 3300000 : 1900000) * ease, k = Math.min(oil && !small ? 1.6 : holo && !small ? 1.35 : 1, Math.sqrt(cap / (buf.x * buf.y))), w = Math.max(8, Math.round(buf.x * k)), h = Math.max(8, Math.round(buf.y * k)); if (w === W && h === H) return; W = w; H = h; scene.setSize(w, h); deep?.setSize(w, h); tone.setSize(w, h); paint.setSize(w, h); const w2 = w >> 1, h2 = h >> 1; tenA.setSize(w2, h2); tenB.setSize(w2, h2); softA.setSize(w >> 2, h >> 2); softB.setSize(w >> 2, h >> 2); };
return {
  ease() { if (ease < .34) return false; ease *= .72; return true; }, // smaller canvas for slower graphics
  // drawScene(target) puts the 3D view into the target. o: {t, yr, yaw, pit, fov, calm}
  render(kind, drawScene, o) {
    const holo = kind === 'holo' || kind === 'code', lightM = kind === 'code' ? codeM : holoM, lensM = kind === 'code' ? codeBeamM : beamM; if (holo && !deep) { deep = target(HF, {depthBuffer: true, stencilBuffer: true}); deep.depthTexture = new T.DepthTexture(4, 4, T.UnsignedInt248Type); deep.depthTexture.format = T.DepthStencilFormat; W = 0; } fit(kind === 'oil', holo); const src = holo ? deep : scene; drawScene(src); ren.setScissorTest(false); run(toneM, src, null, tone, W, H);
    if (kind === 'oil') { const w2 = tenA.width, h2 = tenA.height; const sc = H / 810; run(tensorM, tone, null, tenA, W / sc, H / sc); blurM.uniforms.dir.value.set(1, 0); run(blurM, tenA, null, tenB, w2, h2); blurM.uniforms.dir.value.set(0, 1); run(blurM, tenB, null, tenA, w2, h2); const f = H / 2 / Math.tan(o.fov * Math.PI / 360); paintM.uniforms.off.value.set((-o.yaw * f) % 65536, (o.pit * f) % 65536); blurM.uniforms.dir.value.set(.8, 0); run(blurM, tone, null, softB, softA.width, softA.height); blurM.uniforms.dir.value.set(0, .8); run(blurM, softB, null, softA, softA.width, softA.height); paintM.uniforms.c4.value = softA.texture; oilM.uniforms.S.value = sc; paintM.uniforms.S.value = sc * BRUSH; run(paintM, tone, tenA, paint, W, H); run(oilM, paint, null, null, W, H); }
    else if (holo) { const u = lightM.uniforms, c = o.cam, k = Math.tan(c.fov * Math.PI / 360), m = c.matrixWorld.elements; u.c4.value = deep.depthTexture; u.cp.value.copy(c.position); u.R.value.set(m[0], m[1], m[2]).multiplyScalar(k * c.aspect); u.U.value.set(m[4], m[5], m[6]).multiplyScalar(k); u.F.value.set(-m[8], -m[9], -m[10]); u.nf.value.set(c.near, c.far); u.cut.value = o.cut || 0;
      for (const q of [u, lensM.uniforms]) { q.t.value = o.t % 900; q.yr.value = o.yr; q.calm.value = o.calm ? 1 : 0; } run(lightM, tone, null, paint, W, H); const w4 = softA.width, h4 = softA.height; blurM.uniforms.dir.value.set(1, 0); run(blurM, paint, null, softB, w4, h4); blurM.uniforms.dir.value.set(0, 1); run(blurM, softB, null, softA, w4, h4); run(lensM, paint, softA, null, W, H); }
    else { const w4 = softA.width, h4 = softA.height; run(brightM, tone, null, softA, W, H); for (const s of [1, 2.2]) { blurM.uniforms.dir.value.set(s, 0); run(blurM, softA, null, softB, w4, h4); blurM.uniforms.dir.value.set(0, s); run(blurM, softB, null, softA, w4, h4); } const u = filmM.uniforms; u.t.value = o.t % 600; u.yr.value = o.yr; u.calm.value = o.calm ? 1 : 0; run(filmM, tone, softA, null, W, H); }
  }
};
};
