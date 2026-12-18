// Project the actual window bays onto the furnishings in train coordinates.
// This adds no shadow pass, and the same shader serves all three cars.
export function cabinLighting(shader, train, sky, centers, slide) {
  shader.uniforms.doorSlide = slide;
  shader.uniforms.carOrigin = { value: train.position };
  shader.uniforms.firstCar = { value: centers[0] };
  shader.uniforms.daylight = sky.uniforms.daylight;
  shader.uniforms.treeMask = sky.uniforms.canopy;
  shader.uniforms.toShore = sky.uniforms.landscape;
  shader.uniforms.wear = sky.uniforms.noiseMap;
  shader.uniforms.sunDir = sky.uniforms.sun;
  shader.fragmentShader = shader.fragmentShader.replace('void main() {', `
    uniform vec3 carOrigin, sunDir;
    uniform sampler2D treeMask, wear;
    uniform mat3 toShore;
    uniform float firstCar, doorSlide;
    uniform vec3 daylight;
    float pane(float v, float halfWidth, float penumbra) {
      return 1. - smoothstep(halfWidth-penumbra, halfWidth+penumbra, abs(v));
    }
    vec3 cabinLight(vec3 color) {
      #ifdef COACH_FITTINGS
        // The diffusers emit light independently of the ambient level.
        if(surface>2.5) return color;
      #endif
      float tunnel = abs(railPoint.z) - daylight.x;
      float inside = smoothstep(-5., 14., tunnel);
      float coast = daylight.y * (1. - inside);
      float bloom = daylight.z;
      vec3 p = railPoint - carOrigin;
      float dz = mod(p.z - firstCar + 8., 16.) - 8.;
      // The two wall fixtures sit at ±2.19 m, 8 m into each 16 m
      // lining module. Local falloff keeps the centre aisle steady.
      float along = mod(railPoint.z+daylight.x,16.)-8.;
      float lamp = exp(-.165*along*along-.48*(p.y-1.94)*(p.y-1.94));
      float ceiling = smoothstep(2.34,2.61,p.y);

      float side=abs(p.x);
      float bay=abs(dz)-2.68;
      float entrance=pane(abs(bay)-2.68,.72,.55)*pane(dz,6.05,.23);
      float underRack=smoothstep(.77,1.41,side)*pane(bay,1.68,.23)*pane(p.y-2.16,.19,.32);
      float nearGlass=pane(bay,1.62,.44)*pane(p.y-1.67,.64,.78);
      float portal=entrance*doorSlide*max(0.,1.-.21*side);
      float seaward=smoothstep(-1.45,1.43,p.x);

      // Indirect daylight and the long fluorescent fixtures illuminate the
      // lining separately. The platform side gets warm bounce off the paving.
      vec3 shade=vec3(.703,.712,.719);
      float bounce=pane(bay,1.54,.82)*pane(p.y-.77,.335,.32);
      shade+=vec3(.104,.077,.042)*bounce*smoothstep(.37,1.23,side);
      shade+=nearGlass*mix(vec3(.085,.098,.109),vec3(.155,.126,.083),seaward);
      shade+=portal*vec3(.162,.125,.081)*(.62+.76*seaward);
      float strip=pane(side-.563,.19,.48)*smoothstep(1.56,2.61,p.y);
      shade+=vec3(.087,.08,.062)*strip;
      shade*=1.-.17*underRack-.11*ceiling*smoothstep(.82,1.43,side);
      shade*=1.-.093*smoothstep(5.84,6.43,abs(dz));

      // Tunnel lamp phase remains continuous across both route joins.
      vec3 ambient=mix(shade,vec3(.64,.53,.68),daylight.y);
      float pool=lamp*(.2+.8*seaward*seaward+.8*(1.-seaward)*(1.-seaward));
      pool*=.24+.76*max(nearGlass,entrance);
      vec3 enclosed=vec3(.51,.528,.608)+vec3(.26,.154,.052)*pool;
      enclosed+=strip*vec3(.125,.123,.105);
      enclosed*=1.-.16*underRack;
      ambient=mix(ambient,enclosed,inside);
      ambient+=ceiling*(inside+coast)*vec3(.15,.144,.114);
      color*=ambient;
      color+=inside*pool*vec3(.056,.029,.009);
      // Contact at the plinth, armrest partitions and post feet.
      float foot=length(vec2(side-.845,abs(bay)-1.695));
      float floorAO=(1.-smoothstep(.16,.27,p.y))*
        (.29*pane(foot,.075,.094)+.24*pane(bay,1.66,.19)*smoothstep(.68,.96,side));
      color*=1.-floorAO;
      if (inside < 1.) {
        float span=max(0.,1.43-p.x);
        vec2 slope=sunDir.yz/sunDir.x;
        float hit=dz+span*slope.y;
        float h=p.y+span*slope.x;
        float blur=.013+.026*span;
        float sashZ=abs(hit)-2.68;
        float sash=pane(sashZ,1.665,blur)*pane(h-1.735,.54,blur);
        sash*=(1.-.87*pane(sashZ,.036,blur))*(1.-.72*pane(h-2.04,.025,blur));
        float door=abs(mod(hit+2.68,5.36)-2.68);
        float gap=.76*doorSlide;
        float leaf=pane(door-.38-gap,.237,blur)*pane(h-1.74,.555,blur);
        float openDoor=pane(door,gap,blur)*smoothstep(0.,blur,gap)*pane(h-1.26,1.1,blur);
        float opening=max(sash,max(leaf,openDoor)*pane(door,.73,blur))*pane(hit,6.1,.05);
        // Trace the same world-space ray through the mouth and jamb.
        // The near side wall stops direct light before the indirect fade.
        float jamb=railPoint.z+(2.13-p.x)*slope.y;
        float visible=1.-smoothstep(daylight.x-.58,daylight.x+.08,abs(jamb));
        if(daylight.y>.5){
          vec2 shore=(toShore*vec3(railPoint.xz,1.)).xy;
          vec2 dir=(toShore*vec3(sunDir.xz,0.)).xy;
          float t=(145.-shore.x)/dir.x;
          vec2 uv=vec2(shore.y+t*dir.y+176.,railPoint.y+t*sunDir.y+2.)/vec2(352.,16.);
          visible*=1.-.94*texture2D(treeMask,uv).a;
          float poleZ=railPoint.z+(4.15-p.x)*slope.y;
          float pole=pane(mod(poleZ+136.+16.,32.)-16.,.126,.19);
          visible*=1.-.91*pole*step(-136.5,poleZ);
        } else {
          vec2 edge=railPoint.yz+(3.67-railPoint.x)*slope;
          float roof=pane(edge.y,30.,.52)*smoothstep(3.62,3.91,edge.x);
          float columnZ=railPoint.z+(1.28-railPoint.x)*slope.y;
          float column=pane(mod(columnZ+2.,6.)-3.,.161,.12)*pane(columnZ,24.,.5);
          column+=pane(columnZ+28.45,.17,.13)+pane(columnZ-26.23,.17,.13);
          visible*=(1.-roof)*(1.-.93*column);
        }
        // Mask the uprights between the illuminated pane and the receiver.
        for(int i=0;i<2;i++){
          float reach=(i==0?.845:-.845)-p.x;
          float post=abs(abs(dz+reach*slope.y)-2.68)-1.695;
          visible*=1.-.82*pane(post,.035,.02+.018*abs(reach))*smoothstep(.02,.08,reach);
        }
        float incidence=1.;
        #ifdef COACH_FITTINGS
          incidence=.13+.87*max(0.,dot(normalize(facing),sunDir));
        #endif
        vec3 radiance=mix(vec3(.54,.396,.215),vec3(.78,.412,.15),daylight.y);
        color+=radiance*(.31+.93*color)*visible*opening*(1.-inside)*incidence;
        // Low sunset hits the far upholstery above the aisle. Let the
        // warm bounce spread onto the vinyl below those window bays.
        float bounced=pane(abs(hit)-2.68,1.52,.77)*pane(p.y-.35,.33,.64);
        float spread=pane(p.x+.29,.43,.62);
        color+=vec3(.163,.079,.033)*bounced*visible*coast*spread;
        // Wide, diffuse light from the sky above the platform edge.
        float skyPatch=pane(sashZ,1.56,.74)*pane(h+.52*span-1.72,.55,.58);
        color+=vec3(.073,.065,.052)*skyPatch*(1.-inside)*(1.-daylight.y)*(.38+.62*visible);
      }
      // Broad scuffed reflections from the diffusers in the vinyl.
      if(p.y < .146 && abs(p.x)<1.43 && abs(dz)<6.46){
        vec3 view=railPoint-cameraPosition;
        vec2 ceilingHit=p.xz+view.xz*(2.413/max(.14,-view.y));
        float line=pane(abs(ceilingHit.x)-.563,.17,.48);
        float gleam=line*(.66+.34*pane(mod(ceilingHit.y-firstCar+1.27,2.54)-1.27,.96,.29));
        color+=vec3(.069,.068,.063)*gleam*(1.-.3*inside);
      }
      return color + vec3(.33,.20,.085)*bloom;
    }
    void main() {`).replace('#include <colorspace_fragment>', `
    // The carriage palette is authored in display space.
    gl_FragColor.rgb = cabinLight(sRGBTransferOETF(gl_FragColor).rgb);
    gl_FragColor = sRGBTransferEOTF(gl_FragColor);
    #include <colorspace_fragment>`);
}

// The chrome, cloth, enamel and lamp covers share the same merged buffer.
// Evaluate the long bands of light from the coach in reflected directions.
export function coachFinish(shader) {
  shader.vertexShader = 'attribute float finishId; varying float surface; varying vec3 facing;\n' +
    shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      surface=finishId;
      facing=normal;
    `);
  shader.fragmentShader = '#define COACH_FITTINGS\nvarying float surface; varying vec3 facing;\n' +
    shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      vec3 local=railPoint-carOrigin;
      vec3 n=normalize(facing);
      vec3 eye=normalize(cameraPosition-railPoint);
      vec3 r=reflect(-eye,n);
      float rim=pow(1.-clamp(dot(eye,n),0.,1.),3.);
      float z=mod(local.z-firstCar+8.,16.)-8.;
      if(surface > 2.5) {
        float flute=cos(780.*local.x)*.12*(1.-smoothstep(.002,.007,fwidth(local.x)));
        float across=abs(abs(local.x)-.563);
        float tubes=pane(across-.052,.023,.039);
        float ends=pane(mod(z+1.27,2.54)-1.27,1.13,.125);
        float bezel=1.-.35*smoothstep(.085,.121,across);
        diffuseColor.rgb=vec3(1.,.982,.92)*(.57+.34*tubes)*(.72+.28*ends)*bezel*(1.+flute);
      } else if(surface > 1.5) {
        // Moquette with a staggered broken twill. Filter out details below one pixel.
        vec2 st=vec2(z,local.y+abs(local.x));
        vec2 weave=st*vec2(44.,86.);
        float fade=1.-smoothstep(.28,.95,length(fwidth(weave)));
        weave.x+=floor(weave.y)*.37;
        vec2 f=fract(weave)-.5;
        float yarn=fract(52.982*fract(dot(floor(weave),vec2(.06711,.005837))));
        float stitch=pane(f.x+f.y*.28,.115,.07)*pane(f.y,.32,.08);
        float seat=mod(abs(z)-2.68+.235,.47)-.235;
        float seam=pane(abs(seat)-.188,.008,.005);
        float band=pane(mod(st.x+.55*st.y,.145)-.0725,.015,.012);
        float contact=smoothstep(.0,.087,abs(local.y-.696)+abs(abs(local.x)-1.177));
        diffuseColor.rgb*=(.71+.29*contact)*(.68+.32*pane(seat,.213,.036));
        diffuseColor.rgb*=1.-.22*seam+.13*band+fade*(yarn-.5)*.44;
        diffuseColor.rgb+=fade*stitch*(.02+.17*band+.11*step(.72,yarn))*vec3(.91,.72,.53);
        float nap=texture2D(wear,st*vec2(.84,1.67)).r;
        float worn=contact*pane(seat,.14,.12)*smoothstep(.2,.8,nap);
        diffuseColor.rgb*=.95+.115*worn;
        diffuseColor.rgb+=rim*vec3(.066,.047,.048)*(1.23-.6*worn);
        // Velvet nap catches the side light on the tops of the cushions.
        diffuseColor.rgb+=vec3(.029,.021,.016)*contact*(.24+.76*max(n.y,0.));
      } else if(surface > .5) {
        float a=length(r.xy);
        float h=r.y/max(.05,a);
        // Brushed finish, polished at hand height and dull near collars.
        float grain=texture2D(wear,vec2(local.x+local.z,local.y*.16)*4.).r;
        float grip=pane(local.y-1.43,.34,.19)*(1.-abs(n.y));
        float rough=.055+.074*grain-.028*grip;
        float lamps=pane(abs(h)-.86,.042,rough)*step(0.,h);
        float windowBand=pane(h-.08,.31,.04);
        vec3 reflected=mix(vec3(.068,.062,.059),vec3(.399,.378,.354),smoothstep(.32,.45,h));
        reflected+=mix(vec3(.17,.145,.103),vec3(.31,.373,.425),smoothstep(-.35,.35,r.x))*windowBand;
        reflected*=1.-.75*pane(h+.08,.064,.024);
        reflected+=vec3(.89,.86,.78)*(lamps+.63*pane(h-.22,.023,.024));
        // Vertical reflections of the sash and its bright outer edge.
        float upright=1.-smoothstep(.03,.3,abs(n.y));
        float frame=pane(abs(r.x)-.52,.078,.055);
        reflected*=1.-upright*.61*frame;
        reflected+=vec3(.62,.59,.55)*upright*pane(abs(r.x)-.76,.052,.055);
        reflected+=vec3(.148,.146,.135)*rim;
        reflected=mix(reflected,vec3(.265,.258,.245),rough*2.6);
        reflected*=.91+.16*grain+.055*grip;
        diffuseColor.rgb=mix(diffuseColor.rgb,reflected,.86-.58*pow(abs(n.z),8.));
      } else {
        diffuseColor.rgb+=.048*rim;
        diffuseColor.rgb*=1.-.23*smoothstep(1.18,1.45,abs(local.x));
      }
    `);
}
