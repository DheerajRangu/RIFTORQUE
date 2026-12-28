// The world position reconstructed here belongs to the visible surface. This
// lets the beams sweep over barriers, traffic, and unlit building materials.
export const lens = `
uniform vec3 forwardAxis, rightAxis, upAxis, headlampBase, airTint;
uniform float lampPower,shaftAmount,pier;
uniform highp sampler2DShadow shadeMap;
uniform mat4 shadeProjection;
uniform vec3 eyeWorld, keyAxis, keyRadiance;
// Compare inverse depth on opposite sides. A tilted plane has zero
// curvature in these coordinates, so it does not cast a shadow on itself.
float contactPair(vec2 offset,float z){
 vec2 u=pixel*offset;
 float a=texture2D(depthMap,st+u).r;
 float b=texture2D(depthMap,st-u).r;
 vec2 rise=z*z*((1.-vec2(a,b))/.09-1./z);
 float radius=.21+.038*z;
 rise/=radius;
 vec2 weight=1.-smoothstep(vec2(.8),vec2(1.8),abs(rise));
 return smoothstep(.035,.53,dot(weight,rise));
}
const vec3 lumaWeights=vec3(.2126,.7152,.0722);
// Reconstruct a view-space offset from the real projection. Range-test
// both sides of an edge to avoid bleeding foreground lights onto the sky.
uniform vec2 viewScale;
uniform float bounceGain;
vec3 viewPoint(vec2 uv,float depth){
 return vec3((2.*uv-1.)*viewScale,-1.)*depth;
}
float surfaceDepth(vec2 uv){
 return .09/(1.-texture2D(depthMap,uv).r*(1.-.09/3250.));
}
vec3 contactLight(vec3 base,float depth){
 vec3 p=viewPoint(st,depth);
 vec3 dx=dFdx(p),dy=dFdy(p);
 if(depth>82. || depth<.25)return base;
 vec3 normal=cross(dx,dy);
 normal*=inversesqrt(max(1.e-16,dot(normal,normal)));
 float radius=clamp(depth*.049,.38,2.15);
 float reach=clamp(radius/(2.*viewScale.y*depth*pixel.y),5.,45.);
 float cavity=0.;
 vec3 bounce=vec3(0.);
 for(int i=0;i<12;i++){
   float angle=float(i)*2.39996;
   float scale=(float(i)+1.)/12.;
   vec2 tap=st+pixel*vec2(cos(angle),sin(angle))*reach*(.072+.928*scale*scale);
   vec3 delta=viewPoint(tap,surfaceDepth(tap))-p;
   float span=length(delta);
   float weight=max(0.,dot(normal,delta)/max(.001,span)-.09);
   weight*=1.-smoothstep(.24*radius,1.45*radius,span);
   cavity+=weight;
   if(bounceGain>.0 && weight>.01){
     vec3 light=texture2D(image,tap).rgb;
     bounce+=light/(1.+light)*weight;
   }
 }
 float fade=1.-smoothstep(46.,82.,depth);
 float ao=min(.57,.155*cavity)*fade;
 return base*(1.-ao)+bounce*fade*bounceGain*(.014+.13*min(base,vec3(.65)));
}
vec3 resolveEdge(vec2 uv,vec3 base){
 vec2 o=pixel*.55;
 vec3 a=texture2D(image,uv-o).rgb;
 vec3 b=texture2D(image,uv+vec2(o.x,-o.y)).rgb;
 vec3 c=texture2D(image,uv+vec2(-o.x,o.y)).rgb;
 vec3 d=texture2D(image,uv+o).rgb;
 vec4 l=sqrt(max(vec4(0.),vec4(dot(a,lumaWeights),dot(b,lumaWeights),dot(c,lumaWeights),dot(d,lumaWeights))));
 float lo=min(min(l.x,l.y),min(l.z,l.w)), hi=max(max(l.x,l.y),max(l.z,l.w));
 float contrast=hi-lo;
 // Preserve fine road and body texture below the edge threshold.
 if(contrast<max(.042,.13*hi)){
   vec3 residual=base-.25*(a+b+c+d);
   return max(vec3(0.),base+clamp(residual,-base*.18,base*.18)*.65);
 }
 vec2 dir=vec2(l.z+l.w-l.x-l.y,l.x+l.z-l.y-l.w);
 dir*=pixel*.91/max(.03,length(dir));
 vec3 along=.5*(texture2D(image,uv-dir).rgb+texture2D(image,uv+dir).rgb);
 return mix(base,along,.54*smoothstep(.04,.25,contrast));
}
vec3 atmosphere(vec3 c,float z){
 float range=smoothstep(18.,180.,z)*(1.-smoothstep(240.,720.,z));
 vec4 ray=invVP*vec4(st*2.-1.,0.,1.);
 vec3 dir=normalize(ray.xyz-eyeWorld*ray.w);
 // Approximate diffuse bounce from the four arcades on visible surfaces.
 // The wall masks follow demolition and each bay has a recessed light well.
 if(z<84. && dot(shopLights,vec4(1.))>.001){
   vec4 hit=invVP*vec4(st*2.-1.,texture2D(depthMap,st).r*2.-1.,1.);
   vec3 q=hit.xyz/hit.w;
   float activeBay=q.z<0.?(q.x<0.?shopLights.x:shopLights.y):(q.x<0.?shopLights.z:shopLights.w);
   vec2 corner=abs(q.xz);
   float along=max(corner.x,corner.y);
   float across=min(corner.x,corner.y);
   float bay=smoothstep(11.,16.,along)*(1.-smoothstep(49.,57.,along));
   float mullion=abs(fract((along+.2)/2.94)-.5);
   float pools=.53+.47*smoothstep(.03,.36,mullion);
   vec2 offset=vec2(across-16.,(q.y-2.6)*.9);
   float lamp=bay*pools*activeBay/(1.+.17*dot(offset,offset));
   vec3 hue=mix(vec3(1.,.44,.13),vec3(.61,.82,1.),step(.0,q.x)*step(q.z,.0));
   c+=hue*lamp*(.047+c*1.74);
   // The two entrance canopies are independently lit at night.
   vec2 gate=vec2(abs(q.x)-13.7,q.z-18.5);
   float attenuation=dot(gate*vec2(.8,.44),gate*vec2(.8,.44))+.38*(q.y-2.5)*(q.y-2.5);
   c+=vec3(1.,.62,.32)*activeBay*(.12+c*.44)/(1.+attenuation);
 }
 // Integrate each floodlight inside a bounding sphere clipped to scene depth.
 if(pier>.001){
   vec4 hit=invVP*vec4(st*2.-1.,texture2D(depthMap,st).r*2.-1.,1.);
   float endRay=length(hit.xyz/max(1e-6,hit.w)-eyeWorld);
   for(int i=0;i<3;i++){
     vec3 source=vec3(662.36,14.5,-105.-82.*float(i));
     vec3 axis=vec3(-.8,-.6,0.);
     vec3 delta=source+axis*12.-eyeWorld;
     float t=dot(delta,dir);
     float chord=196.-dot(delta,delta)+t*t;
     if(chord<=0.)continue;
     float start=max(0.,t-sqrt(chord)),span=min(endRay,t+sqrt(chord))-start;
     if(span<=0.)continue;
     float sum=0.;
     for(int j=0;j<6;j++){
       vec3 d=eyeWorld-source+dir*(start+span*(float(j)+.5)/6.);
       float along=dot(d,axis);
       float radius=1.2+.29*max(0.,along);
       vec3 offset=d-axis*along;
       sum+=max(0.,1.-dot(offset,offset)/(radius*radius))*smoothstep(0.,2.,along)*(1.-smoothstep(13.,26.,along));
     }
     c+=vec3(1.,.73,.41)*pier*lampPower*span*sum*.00096;
   }
 }
 float sunward=max(0.,dot(dir,keyAxis));
 float scatter=(.018+.072*pow(sunward,9.)+.16*pow(sunward,90.));
 // Long sight lines pick up warm horizon haze at dusk.
 float veil=twilight*range*(1.-smoothstep(.08,.68,abs(dir.y)));
 c=mix(c,vec3(.61,.235,.095),veil*(.075+.24*sunward*sunward));
 float column=(1.-exp(-.009*z))*(1.-.64*abs(dir.y));
 c=mix(c,airTint,.114*range)+keyRadiance*scatter*column;
 
 // Integrate the illuminated air between the lens and the actual
 // surface. One filtered depth comparison per step, reusing the sun pass.
 if(shaftAmount>.003 && z>3. && sunward>.18){
   float reach=min(z/max(.52,dot(dir,normalize((invVP*vec4(0.,0.,0.,1.)).xyz-eyeWorld*invVP[3].w))),49.);
   vec3 sampleOrigin=(shadeProjection*vec4(eyeWorld,1.)).xyz*.5+.5;
   vec3 trace=mat3(shadeProjection)*dir*(reach*.5);
   float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))));
   float scattering=0.;
   for(int i=0;i<6;i++){
     vec3 q=sampleOrigin+trace*((float(i)+jitter)/6.);
     float extent=max(abs(q.x-.5),abs(q.y-.5));
     scattering+=texture(shadeMap,q)*(1.-smoothstep(.39,.5,extent));
   }
   float phase=smoothstep(.18,.91,sunward)*(.21+.79*pow(sunward,6.));
   c+=keyRadiance*shaftAmount*phase*scattering*reach*.00034;
 }
 if(lampPower>.001 && z<54.){
   vec4 w=invVP*vec4(st*2.-1.,texture2D(depthMap,st).r*2.-1.,1.);
   vec3 delta=w.xyz/w.w-headlampBase;
   float f=dot(delta,forwardAxis);
   if(f>2.35 && f<45.){
     float side=(abs(dot(delta,rightAxis))-.86)/(.56+.205*f);
     float h=dot(delta,upAxis);
     float cutoff=1.-smoothstep(.03,.21,h/max(1.,f));
     float low=smoothstep(-.56,-.19,h/f);
     float beam=exp(-1.6*side*side)*cutoff*low*smoothstep(2.35,4.,f)*(1.-smoothstep(12.,45.,f));
     float spread=.75+.08*f;
     float working=mix(lampHealth.x,lampHealth.y,smoothstep(-spread,spread,dot(delta,rightAxis)));
     c+=working*lampPower*beam*(vec3(.025,.034,.046)+c*vec3(.5,.63,.81));
   }
 }
 return c;
}
vec3 printFilm(vec3 c){
 // Moderate toe, preserve near-black detail and the hue of saturated lamps.
 c*=lensSettings.x*adaptation;
 float sunlit=smoothstep(.025,.39,dot(c,lumaWeights));
 c*=mix(vec3(1.),mix(vec3(.86,.94,1.08),vec3(1.24,1.035,.84),sunlit),twilight);
 float y=dot(c,lumaWeights);
 // Retain the colours of illuminated windows while deepening the night sky.
 float toe=mix(.73,.49,cityNight);
 c*=mix(toe,1.18,smoothstep(.0,.32,y));
 c*=mix(vec3(1.),vec3(.84,.97,1.09),cityNight*(1.-smoothstep(.01,.24,y)));
 c=mix(vec3(dot(c,lumaWeights)),c,.944);
 c*=mix(vec3(.91,1.,1.09),vec3(1.09,1.015,.94),smoothstep(.04,.57,y));
 c*=mix(vec3(1.),mix(vec3(.88,1.02,1.08),vec3(1.09,1.,.91),smoothstep(.04,.43,y)),pier);
 c+=vec3(.001,.002,.003);
 vec3 excess=max(c-.73,vec3(0.));
 return c-excess+excess/(1.+2.5*excess);
}
`

// Mobile gets a single full-size resolve and the small highlight buffer.
// No multisampling or eight-sample depth kernel on the adaptive path.
export const compactBody = `
 float z=.09/max(.0000277,1.-texture2D(depthMap,st).r);
 vec3 c=resolveEdge(st,texture2D(image,st).rgb);
 if(z<48.){
   float ao=contactPair(vec2(3.,0.),z)+contactPair(vec2(0.,3.),z)
           +contactPair(vec2(5.,4.),z)+contactPair(vec2(-4.,5.),z);
   c*=1.-.091*ao*(1.-smoothstep(28.,48.,z));
 }
 vec2 edge=st-.5;
 float r=dot(edge,edge);
 if(rush>.01 && r>.058){
   vec2 ray=edge*r*rush*.073;
   c=mix(c,texture2D(image,st-ray).rgb,.49*smoothstep(.058,.34,r));
 }
 vec2 spread=pixel*vec2(5.,3.);
 vec3 scatter=texture2D(bright,st).rgb*.4+
   .15*(texture2D(bright,st+spread).rgb+texture2D(bright,st-spread).rgb+
   texture2D(bright,st+vec2(spread.x,-spread.y)).rgb+texture2D(bright,st+vec2(-spread.x,spread.y)).rgb);
 c=atmosphere(c,z)+strength*1.45*scatter;
 gl_FragColor=vec4(printFilm(c)*(1.045-r*.44),1.);
 #include <colorspace_fragment>
`
