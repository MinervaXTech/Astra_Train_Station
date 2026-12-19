import * as THREE from 'three';
import { randomSource } from './coast.js';
import { canvasTexture } from './materials.js';

// Glazed kawara courses. UVs are measured in metres so short hip faces
// and long roof faces share the same tile width and overlap.
function roofTiles() {
  const random=randomSource(208);
  const map=canvasTexture(512,512,ctx=>{
    for(let i=0;i<8;i++) for(let j=0;j<8;j++){
      const x=i*64,y=j*64;
      const rib=ctx.createLinearGradient(x,y,x+64,y);
      for(const [t,c] of [[0,'#555'],[.15,'#eee'],[.27,'#aaa'],[.41,'#696969'],[.98,'#bdbdbd']])
        rib.addColorStop(t,c);
      ctx.fillStyle=rib;
      ctx.fillRect(x,y,64,64);
      ctx.fillStyle='rgba(18,25,34,'+random()*.22+')';
      ctx.fillRect(x,y,64,64);
      ctx.fillStyle='#10131a99';
      ctx.fillRect(x,y,64,8);
      ctx.fillStyle='#fff6';
      ctx.fillRect(x,y+60,64,4);
    }
  });
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.anisotropy=4;
  return new THREE.MeshStandardMaterial({map,bumpMap:map,bumpScale:.016,
    roughness:.52,side:THREE.DoubleSide,vertexColors:true});
}

function windows(envMap,open){
  const map=canvasTexture(384,384,ctx=>{
    const light=ctx.createLinearGradient(0,0,0,384);
    for(const [stop,color] of [[0,'#14181a'],[.27,'#252832'],[.64,'#485364'],[.66,'#384246'],[1,'#1d242a']])
      light.addColorStop(stop,color);
    ctx.fillStyle=light;
    ctx.fillRect(0,0,384,384);
    // Uneven folds in the sheers behind the sliding sash.
    for(let i=0;i<384;i++){
      if(Math.abs(i-179)<open) continue;
      const u=i+.71*Math.sin(i*.21);
      const v=Math.round(177+28*Math.sin(.39*u)+17*Math.sin(.71*u));
      ctx.fillStyle='rgb('+v+','+v+','+(v-9)+')';
      ctx.fillRect(i,10,1,357+Math.sin(i*.31)*2);
    }
    const reflection=ctx.createLinearGradient(0,0,0,384);
    for(const [stop,color] of [[0,'#1a191bda'],[.23,'#45526755'],[.54,'#a4c1d14e'],[.61,'#d3d6cc56'],[.63,'#47575f42'],[1,'#222020a6']])
      reflection.addColorStop(stop,color);
    ctx.fillStyle=reflection;
    ctx.fillRect(0,0,384,384);
  });
  return new THREE.MeshStandardMaterial({map,roughness:.19,metalness:.23,envMap,envMapIntensity:.52});
}

function fanCover(){
  const map=canvasTexture(256,256,ctx=>{
    ctx.fillStyle='#d9d7c9';
    ctx.fillRect(0,0,256,256);
    ctx.fillStyle='#1d2428';
    ctx.beginPath();
    ctx.arc(128,128,122,0,Math.PI*2);
    ctx.fill();
    ctx.translate(128,128);
    ctx.strokeStyle='#babcb6';
    ctx.lineWidth=3;
    for(let i=0;i<24;i++){
      ctx.rotate(Math.PI/12);
      ctx.beginPath();
      ctx.moveTo(0,0);
      ctx.lineTo(122,0);
      ctx.stroke();
    }
    for(let i=22;i<123;i+=9){
      ctx.beginPath();
      ctx.arc(0,0,i,0,2*Math.PI);
      ctx.stroke();
    }
    ctx.fillStyle='#d4d4c6';
    ctx.fillRect(-16,-16,32,32);
  });
  return new THREE.MeshStandardMaterial({map,roughness:.72});
}

export function hillside(scene,b,plants) {
  const random=randomSource(1643), pick=list=>list[Math.floor(random()*list.length)];
  const {box,alloy}=b;
  const glazing=[9,58,122].map(gap=>windows(alloy.envMap,gap));
  const fan=fanCover();
  const positions=[],uv=[],colors=[],faces=[];
  const contact=canvasTexture(128,128,ctx=>{
    const shade=ctx.createRadialGradient(64,64,0,64,64,64);
    shade.addColorStop(0,'#1d150be8');
    shade.addColorStop(.54,'#21170792');
    shade.addColorStop(1,'#24190800');
    ctx.fillStyle=shade;
    ctx.fillRect(0,0,128,128);
  });
  const shadow=new THREE.MeshBasicMaterial({map:contact,transparent:true,depthWrite:false});
  const ground=(x,y,z,w,d)=>b.face(x,y+.012,z,w,d,shadow,0,-Math.PI/2);
  const vec=(x,y,z)=>new THREE.Vector3(x,y,z);
  function house(x,y,z,angle,levels,near) {
    const c=Math.cos(angle),s=Math.sin(angle);
    const world=(u,v,w)=>vec(x+u*c+w*s,y+v,z+w*c-u*s);
    function part(u,v,w,dx,dy,dz,color,mat,tilt=0) {
      const p=world(u,v,w);
      box(p.x,p.y,p.z,dx,dy,dz,color,mat,tilt,null,false,angle);
    }
    const panes=glazing[Math.floor(Math.abs(z))%3];
    const plaster=pick([0xe6ddc9,0xc1b29a,0xd0cbc1,0xffefd5,0xada79d]);
    const timber=pick([0x674634,0x564139,0x453a35,0x877666]);
    const tile=pick([0x747d87,0x696e77,0x626878,0x966a59,0x788696]);
    const glass=pick([0x606777,0x909596,0x727873,0xa09078]);
    const w=2.47+random()*.57, d=2.5+random()*.76;
    const height=levels*2.78;
    ground(x,y,z,2*w+3,2*d+2.5);
    part(0,.16,0,2*w+.13,.32,2*d+.11,0x696863);
    part(0,height/2+.14,0,2*w,height-.28,2*d,plaster);
    for(const side of [-1,1]){
      part(w,height/2,side*d,.11,height,.11,timber);
      part(w-.83,height*.59,side*(d+.03),1.25,1.28,.08,glass,panes);
      part(w-.83,height*.59,side*(d+.082),.049,1.28,.056,timber);
      part(w-.83,height*.59+.68,side*(d+.16),1.45,.082,.39,tile);
    }
    const balcony=levels===2 && (near || random()>.32);
    if(near && Math.cos(z*.72)>.05){
      for(let i=0;i<Math.floor((height-.36)/.173);i++){
        part(w+.004,.43+i*.173,0,.048,.165,2*d-.11,plaster,undefined,-.112);
      }
    }
    for(let j=0;j<levels;j++){
      const floor=j*2.78;
      part(w+.032,floor+.32,0,.13,.15,2*d+.12,timber);
      for(const side of [-1,1]){
        const mid=side*d*.485, span=d*.78;
        const sill=floor+(j && balcony ? .44 : .69);
        const high=floor+2.37, center=(high+sill)/2;
        part(w+.02,center,mid,.12,high-sill+.15,span+.15,timber);
        const curtain=glazing[Math.floor(Math.abs(z+side*3.77+j))%3];
        part(w+.086,center,mid,.034,high-sill,span,0xdcdedf,curtain);
        for(const k of (Math.sin(z)<0 ? [0] : [-1,0,1])) part(w+.12,center,mid+k*span/4,.052,high-sill,.048,timber);
        part(w+.127,high-.33,mid,.062,.048,span,timber);
        part(w+.13,sill-.064,mid,.35,.085,span+.26,timber);
        if(near){
          part(w+.055,center,mid+side*(span/2+.19),.075,high-sill,.23,timber);
          for(let k=0;k<9;k++) part(w+.096,sill+.12+k*.16,mid+side*(span/2+.19),.022,.027,.225,0x382e28);
        }
      }
      if(j===0 && levels===2){
        part(w+.42,2.57,0,.94,.104,2*d+.43,tile,undefined,-.17);
        part(w+.86,2.47,0,.12,.126,2*d+.48,timber);
      }
    }
    if(balcony){
      const span=1.59*d;
      part(w+.47,3.02,0,1.08,.19,span+.16,0x897d70);
      for(const h of [3.21,4.07]) part(w+1,h,0,.07,.067,span+.08,0x423f3c,alloy);
      const solid=Math.sin(z)<-.23;
      if(solid){
        part(w+1,3.48,0,.082,.71,span+.04,plaster);
        for(let i=-3;i<=3;i++) part(w+1.047,3.48,span*i/7,.019,.7,.023,timber);
        part(w+1,3.845,0,.107,.034,span+.04,timber);
      }
      for(let i=0;i<=24;i++){
        const post=i%6===0;
        part(w+1,solid ? 3.93 : 3.58,span*(i/24-.5),post ? .054 : .031,
          solid ? .245 : .98,post ? .048 : .025,0x504943);
      }
      for(const side of [-1,1]){
        part(w+.5,4.07,side*span/2,1,.065,.066,timber);
        part(w+.87,1.52,side*span*.47,.102,3.04,.102,timber);
      }
    }
    // Deep soffits, rain leader and rolled ridge caps.
    const a=w+.61, l=d+.64, rise=a*(.32+random()*.16);
    const ridge=l*(random()>.5 ? .43 : .84);
    part(0,height,0,2*a,.19,2*l,timber);
    part(0,height+.105,0,2*a+.09,.103,2*l+.09,tile);
    part(0,height+rise+.19,0,.25,.23,ridge*2+.32,tile);
    part(w+.09,height/2,d-.12,.087,height,.087,0x686262,alloy);
    if(near){
      // Downpipe, gutter, fascia and exposed rafter ends.
      part(a+.095,height-.012,0,.114,.125,2*l+.16,0x524e4a);
      part(a+.143,height+.068,0,.04,.032,2*l+.16,0x928781,alloy);
      const pipe=(from,to,r=.068)=>b.line(world(...from),world(...to),r,r,0xaca297,undefined,true);
      pipe([a+.09,height,d-.13],[w+.134,height-.24,d-.13]);
      pipe([w+.134,height-.24,d-.13],[w+.134,.154,d-.13],.089);
      for(let v=.4;v<height;v+=1.27) part(w+.12,v,d-.13,.18,.036,.117,0x584f48);
      for(let k=-9;k<=9;k++) part(w+.27,height-.119,l*k/10,.61,.076,.069,timber);
      // Electrical service box and conduits on the return wall.
      for(const side of [-1,1]){
        part(w-1.46,1.79,side*(d+.106),.267,.418,.19,0xc2b8ab);
        part(w-1.46,1.826,side*(d+.207),.164,.103,.024,0x393f40);
        pipe([w-1.46,2,side*(d+.085)],[w-1.46,height-.11,side*(d+.085)],.032);
      }
      // A single condenser with a louvred service panel, mounted on feet.
      const unitSide=Math.cos(z)>.1 ? 1 : -1;
      const pos=unitSide*(d*.57), base=balcony?3.115:.29;
      const u=w+(balcony ? .51 : .44);
      part(u,base+.389,pos,.415,.593,.943,0xdedbca);
      for(const k of [-1,1]) part(u,base+.055,pos+.31*k,.41,.11,.094,0x67615b);
      b.face(...world(u+.211,base+.394,pos+.135).toArray(),.527,.527,fan,angle+Math.PI/2);
      for(let k=0;k<12;k++) part(u+.209,base+.132+k*.031,pos-.311,.014,.012,.227,0x575956);
      part(u+.213,base+.593,pos-.31,.017,.05,.163,0x287483);
      pipe([u,base+.32,pos],[w+.193,base+.32,pos+.55*unitSide],.046);
      if(balcony){
        for(const k of [-1,1]){
          const edge=k*d*.795;
          pipe([w+.67,height-.12,edge],[w+.67,height-.61,edge],.022);
          for(let j=1;j<5;j++) part(w+j*.203,3.59,edge,.031,.941,.034,0x524b45);
        }
        pipe([w+.67,height-.58,-d*.86],[w+.67,height-.58,d*.86],.032);
        if(Math.sin(z)>.02){
          for(let i=0;i<3;i++){
            const p=-unitSide*(.31+i*.465);
            const col=[0xcbd8dc,0x749394,0xeae2cb][i];
            part(w+.675,height-.961,p,.058,.791,.417,col);
            for(let k=0;k<4;k++) part(w+.707,height-.961,p+k*.099-.155,.024,.791,.019,col);
            for(const k of [-1,1]) part(w+.685,height-.574,p+k*.155,.084,.093,.03,0x615e59);
          }
        }
      }
      for(let i=-12;i<=12;i++) {
        const end=i*l/12;
        b.line(world(a-.06,height+.18,end),world(a+.085,height+.15,end),
          .123,.123,tile,undefined,true);
      }
    }
    const tint=new THREE.Color(tile);
    function roof(points) {
      const index=positions.length/3;
      for(const [u,v,w,tx,ty] of points){
        positions.push(...world(u,height+.15+v,w).toArray());
        uv.push(tx/2.12,ty/2.12);
        colors.push(...tint.toArray());
      }
      faces.push(index,index+1,index+2);
      if(points.length===4)faces.push(index,index+2,index+3);
    }
    for(const side of [-1,1]){
      roof([[side*a,0,-l,-l,0],[side*a,0,l,l,0],[0,rise,ridge,ridge,a],[0,rise,-ridge,-ridge,a]]);
      roof([[-a,0,side*l,-a,0],[a,0,side*l,a,0],[0,rise,side*ridge,0,l-ridge]]);
      for(const end of [-1,1]) b.line(world(side*a,height+.17,end*l),
        world(0,height+rise+.17,end*ridge),.14,.14,tile,undefined,true);
    }
  }

  // Each lot has its own level footing and retaining wall. The three
  // staggered streets climb both away from the railway and along it.
  for(let row=0;row<3;row++){
    const front=-8.68-row*10.4;
    let start=-49-row*3;
    while(start<44) {
      const span=10.1+random()*2.68, z=start+span/2;
      const y=1.77+row*5.76+.42*Math.sin(.14*z+row)+random()*.42;
      const x=front-5.9-random()*.55;
      box(front-5.2,(y-3)/2,z,10.4,y+3,span,0x776e5d);
      box(front-5.2,y-.06,z,10.4,.12,span,0x857e63);
      box(front-.11,y-.1,z,.25,.2,span,0xbab5a8);
      const near=row===0;
      const levels=random()>.36 ? 2 : 1;
      house(x,y,z,(random()-.5)*.41,near && z>0 && z<11 ? 1 : levels,near);
      const gap=start+1.07;
      plants.tree(x+.9,y,gap,5.1+random()*3.36);
      if(near) {
        plants.tree(front-1.36,y,start+span-1.23,3.25+1.48*Math.cos(z));
        ground(front-1.36,y,start+span-1.23,2.65,3.5);
      }
      ground(x+.9,y,gap,5.2,4.28);
      for(let j=0;j<8;j++){
        const r=.71+random()*.75, p=start+(j+random())*span/8;
        plants.shrub(front-1.18,y,p,r);
        ground(front-1.18,y,p,r*2.2,r*2.2);
      }
      start+=span;
    }
  }
  box(-44,5,0,9,16,105,0x524f40);
  for(let i=0;i<78;i++){
    const z=random()*103-51;
    plants.tree(-41-random()*7,13,z,9+random()*9);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  const roofs=new THREE.Mesh(geometry,roofTiles());
  roofs.castShadow=roofs.receiveShadow=true;
  scene.add(roofs);
}
