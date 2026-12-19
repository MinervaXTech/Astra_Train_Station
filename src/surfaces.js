import * as THREE from 'three';
import { randomSource } from './coast.js';
import { canvasTexture } from './materials.js';

// Periodic, smoothly interpolated noise. The two axes can have different
// wavelengths, e.g. along a board and across the growth rings.
function noise(random, w, h) {
  const grid = Float32Array.from({length:w*h}, () => random() - .5);
  return (u,v) => {
    const x = u*w, y = v*h;
    let i = Math.floor(x), j = Math.floor(y);
    const s = x-i, t = y-j;
    i = (i%w+w)%w;
    j = (j%h+h)%h;
    const next = (i+1)%w, a = j*w, b = (j+1)%h*w;
    const f = s*s*(3-2*s), g = t*t*(3-2*t);
    return (grid[a+i]*(1-f)+grid[a+next]*f)*(1-g)
         + (grid[b+i]*(1-f)+grid[b+next]*f)*g;
  };
}

// Store height, linear roughness and linear reflectance in one tile.
// The standard material still handles filtering, lights, shadows and fog.
function surface(w,h,fill,color,bumpScale,uv='',shade='') {
  const map = canvasTexture(w,h,ctx => {
    const pixels = ctx.createImageData(w,h);
    for(let y=0;y<h;y++) for(let x=0;x<w;x++){
      const i = 4*(x+w*y);
      fill(x/w,y/h,pixels.data,i);
      pixels.data[i+3] = 255;
    }
    ctx.putImageData(pixels,0,0);
  });
  map.colorSpace = THREE.NoColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;
  const mat = new THREE.MeshStandardMaterial({
    color, map, roughnessMap:map, bumpMap:map, bumpScale,
  });
  mat.customProgramCacheKey = () => 'surface-'+uv+shade;
  mat.onBeforeCompile = shader => {
    if(uv) shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>',
      '#include <uv_vertex>\n'+uv+'\n vRoughnessMapUv = vBumpMapUv = vMapUv;');
    if(shade) {
      const varying='varying vec3 surfacePoint;\n';
      shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n surfacePoint = (instanceMatrix * vec4(position,1.)).xyz;');
      shader.fragmentShader = varying + shader.fragmentShader;
    }
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>',
      'diffuseColor.rgb *= texture2D(map,vMapUv).bbb;'+shade);
  };
  return mat;
}

export function cedar() {
  const random = randomSource(904);
  const bow = noise(random,7,4), curl = noise(random,21,9);
  const streak = noise(random,214,18), stain = noise(random,41,6);
  const knots = Array.from({length:9},()=>[random(),random(), .65+random()*.55]);
  return surface(512,1024,(u,v,p,i)=>{
    let bend = .026*bow(u,v)+.006*curl(u,v), heart=0;
    for(const [x,y,r] of knots) {
      let dx=u-x, dy=v-y;
      dx-=Math.round(dx);
      dy-=Math.round(dy);
      if(Math.abs(dx)>.13 || Math.abs(dy)>.07) continue;
      const a = (dx*dx+dy*dy*6)/(r*r);
      bend -= dx*.93*Math.exp(-a*435);
      heart += Math.exp(-a*6800);
    }
    const s = u+bend;
    const ring = .5+.5*Math.cos(2*Math.PI*(s*93+1.7*stain(s,v)));
    const fiber = streak(s,v), grain = random()-.5;
    const line = ring**5;
    p[i] = 143-34*line+29*fiber+26*grain-60*heart;
    p[i+1] = 133+41*line+42*fiber+19*grain;
    p[i+2] = 184+76*stain(s,v)+93*fiber-83*line+39*grain-127*heart;
  },0xfff4e7,.27,`
    // Local +Z follows each board, including the tilted bench backs.
    vec3 scale = vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),
                      length(instanceMatrix[2].xyz));
    vec3 local = position*scale;
    float offset = fract(float(gl_InstanceID)*.618034);
    vMapUv = vec2((local.x+local.y)/.77+offset, local.z/3.6+offset*5.);
  `,`
    // Reduced sky visibility behind the I beams and reflected light at the eaves.
    if(surfacePoint.y>3.) {
      float x=surfacePoint.x, z=surfacePoint.z;
      float beam=abs(mod(z+2.,6.)-3.);
      if(z>24.) beam=abs(z-26.23);
      if(z< -26.) beam=abs(z+28.45);
      float edge=smoothstep(1.1,3.65,abs(x));
      float strip=exp(-5.*abs(x+1.775));
      float visibility=.78+.64*edge+.38*strip-.51*exp(-4.*beam);
      float conduit=exp(-5.*abs(x-.57));
      diffuseColor.rgb *= visibility*(1.-.32*conduit);
    }
  `);
}

export function paving() {
  const random = randomSource(349);
  const bloom = noise(random,7,6), patch = noise(random,29,36);
  const grit = noise(random,236,229), sand = noise(random,440,512);
  const stone = surface(1024,1024,(u,v,p,i)=>{
    const x=u*8, y=v*6;
    const joint = Math.min(Math.abs(x-Math.round(x))*128,Math.abs(y-Math.round(y))*171);
    const mottling = bloom(u,v)*.62+patch(u,v)*.47;
    const rock = grit(u,v), speck = random()-.5;
    const grain = rock*.38+sand(u,v)*.62+speck;
    const voids = Math.max(0,rock+speck-.69)*3;
    const chip = Math.max(0,1-joint*.41+.68*grain);
    const seam = Math.max(0,1-joint*1.1);
    const dust = Math.max(0,1-joint*.09);
    p[i] = 164+grain*36-voids*100-chip*57-seam*94;
    // The walked strip burnishes high points. Grit in the joints
    // and weathered pockets scatters the sky more broadly.
    const wear = Math.max(0,1-Math.abs(u-.52)*4);
    p[i+1] = 159+117*mottling+54*grain+56*dust-35*wear+36*voids;
    p[i+2] = 198+grain*76+mottling*146-voids*138-dust*32+chip*24-seam*145;
  },0xc5bdaf,.68);
  stone.map.repeat.set(2,60/3.6);
  return stone;
}

// The wrap covers four sides. Oxide blooms below the collars and collects
// at the damp foot, with rarer, small chips exposing the primer above.
export function enamel() {
  const random = randomSource(208);
  const patch = noise(random,14,24), grit = noise(random,138,308);
  const drip = noise(random,231,12), haze = noise(random,4,4);
  const map = canvasTexture(768,1536,ctx=>{
    const pixels = ctx.createImageData(768,1536);
    for(let y=0;y<1536;y++) for(let x=0;x<768;x++) {
      const i=(x+y*768)*4, p=pixels.data, u=x/768, v=y/1536;
      const edge=Math.min(x%192,191-x%192);
      const d=drip(u,v), g=grit(u,v), m=patch(u,v);
      const foot=THREE.MathUtils.clamp(1-(.926-v)*6,0,1);
      const seam=Math.exp(-Math.abs(v-.325)*47);
      const rust=foot**2*.81+.58*m+.64*g+.49*d+(edge<12 ? .36 : 0)+seam*.41;
      const f=(random()-.5)*18+g*17+m*13+haze(u,v)*23+d*(6+23*foot)
        -foot*31-30*Math.exp(-v*11)-28*Math.exp(-Math.abs(v-.325)*90)
        -28*Math.exp(-edge*.083)+9*Math.cos(u*25.13);
      const oxide=THREE.MathUtils.clamp((rust-.705)*6,0,1);
      p[i]=149+f-oxide*12;
      p[i+1]=178+f-oxide*99;
      p[i+2]=156+f-oxide*109;
      p[i+3]=255;
    }
    ctx.putImageData(pixels,0,0);
    for(let j=0;j<380;j++){
      const x=random()*768, y=random()*1536;
      ctx.fillStyle='#46372ec0';
      ctx.fillRect(x,y,1+random()*3,random()*7);
      ctx.fillStyle='#edddbfbb';
      ctx.fillRect(x,y+1,1+random()*3,1);
    }
  });
  map.anisotropy=4;
  map.wrapS=THREE.RepeatWrapping;
  const mat = new THREE.MeshStandardMaterial({
    map, metalness:.11, roughness:.67, roughnessMap:map, bumpMap:map, bumpScale:.17,
  });
  mat.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      float side = abs(normal.x)>.5 ? (normal.x>0. ? 1. : 3.) : (normal.z>0. ? 0. : 2.);
      vMapUv.x = (vMapUv.x + side + mod(float(gl_InstanceID),4.))*.25;
      vBumpMapUv = vRoughnessMapUv = vMapUv;
    `);
  };
  return mat;
}

export function castStone() {
  const random=randomSource(651), pit=noise(random,156,104);
  const tide=noise(random,23,12), runs=noise(random,111,6);
  return surface(512,384,(u,v,p,i)=>{
    const g=pit(u,v), r=runs(u,v), grain=(random()-.5)+g*.74;
    const wear=Math.max(0,1-(1-v)*3.8+tide(u,v)*.62+r*.47);
    const pore=grain<-.55?67:0;
    p[i]=157+grain*57-pore;
    p[i+1]=195+25*grain;
    const oxide=Math.max(0,1-v*5+tide(u,v)*.69+r*.81);
    p[i+2]=195+grain*64-pore+r*58+tide(u,v)*77-wear*142-oxide*148;
  },0xd3cabd,.69,`
    vMapUv.x += fract(float(gl_InstanceID)*.381966);
  `);
}
