// Project the actual window bays onto the furnishings in train coordinates.
// This adds no shadow pass, and the same shader serves all three cars.
export function cabinLighting(shader, train, sky, centers, slide) {
  shader.uniforms.doorSlide = slide;
  shader.uniforms.carOrigin = { value: train.position };
  shader.uniforms.firstCar = { value: centers[0] };
  shader.uniforms.daylight = sky.uniforms.daylight;
  shader.uniforms.sunDir = sky.uniforms.sun;
  shader.fragmentShader = shader.fragmentShader.replace('void main() {', `
    uniform vec3 carOrigin, sunDir;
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
      float inside = smoothstep(-2., 10., tunnel);
      float coast = daylight.y * (1. - inside);
      float bloom = daylight.z;
      vec3 p = railPoint - carOrigin;
      float dz = mod(p.z - firstCar + 8., 16.) - 8.;
      float lamp = pane(mod(railPoint.z+daylight.x,16.)-8., 1., 2.7);
      float ceiling = smoothstep(2.34,2.61,p.y);
      float station=(1.-daylight.y)*(1.-inside);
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
      vec3 enclosed=vec3(.34,.355,.465)+vec3(.235,.148,.066)*lamp;
      ambient=mix(ambient,enclosed,inside);
      ambient+=ceiling*(inside+coast)*vec3(.15,.144,.114);
      color*=ambient;
      if (coast+station > 0.) {
        float span=max(0.,1.43-p.x);
        vec2 slope=sunDir.yz/sunDir.x;
        float hit=dz+span*slope.y;
        float h=p.y+span*mix(slope.x,.49+.1*abs(slope.y),daylight.y);
        float blur=.013+.026*span;
        float sashZ=abs(hit)-2.68;
        float sash=pane(sashZ,1.665,blur)*pane(h-1.735,.54,blur);
        sash*=(1.-.87*pane(sashZ,.036,blur))*(1.-.72*pane(h-2.04,.025,blur));
        float door=abs(mod(hit+2.68,5.36)-2.68);
        float gap=.76*doorSlide;
        float leaf=pane(door-.38-gap,.237,blur)*pane(h-1.74,.555,blur);
        float openDoor=pane(door,gap,blur)*smoothstep(0.,blur,gap)*pane(h-1.26,1.1,blur);
        float opening=max(sash,max(leaf,openDoor)*pane(door,.73,blur))*pane(hit,6.1,.05);
        float postZ=railPoint.z+(4.15-p.x)*slope.y;
        float pole=pane(mod(postZ+136.+16.,32.)-16.,.145,.16);
        float sunlit=opening*(1.-.93*pole)*smoothstep(-4.,1.,-tunnel);

        // Trace to the low edge of the fascia at world X 3.67. At either
        // end of the 60 m canopy the roof stops shielding the train.
        vec2 edge=railPoint.yz+(3.67-railPoint.x)*slope;
        float roof=pane(edge.y,30.,.62)*smoothstep(3.59,3.85,edge.x);
        float columnZ=railPoint.z+(1.28-railPoint.x)*slope.y;
        float column=pane(mod(columnZ+2.,6.)-3.,.165,.125)*pane(columnZ,24.,.5);
        column+=pane(columnZ+28.45,.165,.125)+pane(columnZ-26.23,.165,.125);
        float direct=station*opening*(1.-roof)*(1.-.88*column);
        color+=direct*vec3(.37,.276,.152)*(.36+color);
        color+=coast*(sunlit*(color*vec3(.91,.69,.28)+vec3(.28,.17,.052))
                     + vec3(.09,.044,.012)*seaward);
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
        diffuseColor.rgb+=rim*vec3(.066,.047,.048);
        // Velvet nap catches the side light on the tops of the cushions.
        diffuseColor.rgb+=vec3(.029,.021,.016)*contact*(.24+.76*max(n.y,0.));
      } else if(surface > .5) {
        float a=length(r.xy);
        float h=r.y/max(.05,a);
        float lamps=pane(abs(h)-.86,.042,.044)*step(0.,h);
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
        diffuseColor.rgb=mix(diffuseColor.rgb,reflected,.86-.58*pow(abs(n.z),8.));
      } else {
        diffuseColor.rgb+=.048*rim;
        diffuseColor.rgb*=1.-.23*smoothstep(1.18,1.45,abs(local.x));
      }
    `);
}
