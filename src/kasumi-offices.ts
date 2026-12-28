import * as T from 'three'
import { shadeShader, shadowUniforms } from './lighting'
import { climate } from './climate'

// Trace one shallow room cell per window. The glass still uses the scene's
// physical reflections. Interiors need no extra meshes, light sources or passes.
export function stationGlazing(base: T.MeshPhysicalMaterial) {
  const offices = base.clone()
  offices.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, shadowUniforms, climate)
    shader.fragmentShader = shadeShader +
      `uniform vec3 solarAxis;
    uniform vec4 conditions;
    float officeSeed(vec2 p){
      vec3 q=fract(p.xyx*vec3(.1031,.1011,.0993));
      q+=dot(q,q.yzx+33.33);
      return fract((q.x+q.y)*q.z);
    }
    ` +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
    vec3 face=normalize((vec4(normal,0.)*viewMatrix).xyz);
    if(abs(face.y)<.1){
      vec3 ray=-(vec4(vViewPosition,0.)*viewMatrix).xyz;
      vec3 loc=cameraPosition+ray;
      vec3 axis=vec3(face.z,0.,-face.x);
      vec2 grid=vec2(dot(loc,axis),loc.y-14.)*.25;
      vec2 cell=floor(grid);
      vec2 pane=fract(grid);
      float floorSeed=officeSeed(vec2(cell.y,sign(loc.x)+face.x*.36+face.z*.78));
      float seed=officeSeed(cell+floorSeed);
      bool hotel=loc.x<0.;
      float occupancy=smoothstep(.32,.53,.42*floorSeed+.58*seed+.19*conditions.x);
      vec2 slope=vec2(dot(ray,axis),ray.y)/max(.15,-dot(ray,face));
      vec2 wall=abs(step(vec2(0.),slope)-pane)/max(abs(slope),vec2(.00001));
      float depth=min(.83,min(wall.x,wall.y));
      vec2 room=pane+depth*slope;
      float sunlight=conditions.x;
      vec3 tint=mix(vec3(.47,.69,.82),vec3(1.,.69,.34),smoothstep(.21,.73,floorSeed));
      if(hotel) tint=mix(vec3(1.,.49,.23),vec3(1.,.78,.53),seed);
      vec3 light=tint*(.025+.49*occupancy*occupancy)*(.97-.48*sunlight);
      vec3 interior=light*(.42+room.y*.24+.17*depth);
      // Back-wall partitions, a service core, suspended lights and desks.
      if(depth>.829){
        interior*=.68+.32*step(.027,abs(fract(room.x*3.+seed)-.5));
        if(abs(room.x-seed)<.12 && room.y<.68)interior*=.31;
      }else if(wall.y<wall.x && slope.y>0.){
        float strip=step(abs(fract(room.x*2.)-.5),.27)*step(abs(depth-.37),.046);
        interior=light*(.55+2.6*strip);
      }else if(wall.y<wall.x)interior*=.27;
      // Meeting tables, storage walls, and offset workstations.
      vec2 desk=pane+(.22+.13*seed)*slope;
      desk.x+=.31*(seed-.5);
      if(hotel){
        // Privacy drapes sit against the glass. Behind them, the headboard,
        // reading lamps and foot of the bed have independent parallax.
        vec2 back=pane+slope*.71;
        if(depth>.71){
          if(back.y<.51)interior*=.45;
          vec2 lamp=vec2(abs(back.x-.5)-.35,back.y-.53);
          interior+=light*.53*exp(-48.*dot(lamp,lamp));
          if(abs(lamp.x)<.048 && abs(lamp.y)<.046)interior=light*2.9;
        }
        vec2 bed=pane+slope*.38;
        if(depth>.38 && bed.y<.36 && abs(bed.x-.5)<.25){
          interior=light*(bed.y>.3?1.12:.22);
        }
        float edgeDist=min(pane.x,1.-pane.x);
        float fabric=.54+.16*cos(pane.x*104.);
        if(edgeDist<.1+.32*seed*seed) interior=light*fabric;
      }else if(depth>.29 && seed<.24){
        if(desk.x<.42 && desk.y<.73)interior*=.21+.43*step(.14,fract(desk.y*10.));
        if(desk.x>.6 && desk.y<.41)interior*=.23;
      }else if(depth>.29 && abs(desk.x-.49)<.337){
        if(abs(desk.y-.37)<.025 || (desk.y<.36 && abs(abs(desk.x-.49)-.29)<.013))interior*=.18;
        if(seed<.73 && abs(desk.x-.48)<.131 && abs(desk.y-.462)<.072)interior=light*vec3(.13,.25,.42);
      }
      // Recessed ceiling troughs, partition rails and narrow light leaks.
      float reveal=1.-smoothstep(.012,.036,abs(pane.y-.88));
      interior+=light*reveal*occupancy*(.34+.43*seed);
      interior*=.68+.32*smoothstep(.012,.062,min(pane.x,1.-pane.x));
      float pixels=clamp(fwidth(grid.x)+fwidth(grid.y),.001,.14);
      float slats=.55+.45*smoothstep(.16,.21,abs(fract(pane.y*26.)-.5));
      float blind=hotel?0.:step(1.-.79*seed*seed,pane.y);
      interior=mix(interior,light*mix(slats,.82,smoothstep(.007,.034,pixels)),blind);
      float visibility=roadSun(loc+face*.12);
      float facing=clamp(-dot(normalize(ray),face),0.,1.);
      vec2 edge=min(pane,1.-pane);
      float frame=min(min(edge.x,abs(pane.x-.5)),edge.y);
      float windowMask=smoothstep(.006,.017+pixels*.5,frame)*smoothstep(.17,.201,pane.y);
      vec3 reflectionRay=reflect(normalize(ray),face);
      float horizon=pow(1.-abs(reflectionRay.y),4.);
      float sun=pow(max(0.,dot(reflectionRay,solarAxis)),48.);
      float openSky=smoothstep(18.,91.,loc.y)*(1.-conditions.z)*(1.-conditions.w);
      vec3 glow=mix(vec3(1.,.9,.71),vec3(1.,.43,.13),conditions.y);
      float exposed=visibility*max(0.,dot(face,solarAxis))*openSky;
      outgoingLight*=.46+.54*visibility;
      outgoingLight+=glow*exposed*(.07*conditions.x+conditions.y*.18)*(1.+4.*sun+horizon);
      outgoingLight=outgoingLight*(1.-.3*windowMask)+interior*windowMask*(.16+.84*facing);
      outgoingLight*=.46+.54*smoothstep(.002,.009+pixels*.14,frame);
    }
    #include <opaque_fragment>`,
      )
  }
  return offices
}
