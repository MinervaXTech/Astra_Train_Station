import * as THREE from 'three';
import { randomSource } from './coast.js';
import { canvasTexture } from './materials.js';

// Tapered leaflets arranged along lateral stems, with daylight between
// separate shoots. Keep the atlas deterministic for the comparison views.
function sprays() {
  const random=randomSource(7241);
  const map=canvasTexture(1024,1024,ctx=>{
    function shoot(x,y,dx,dy,width,light,shape) {
      const length=Math.hypot(dx,dy);
      ctx.strokeStyle='#594e3b';
      ctx.lineWidth=1.4;
      ctx.beginPath();
      ctx.moveTo(x,y);
      ctx.lineTo(x+dx,y+dy);
      ctx.stroke();
      const count=shape===2 ? 48 : 32;
      for(let j=0;j<count;j++){
        const t=random(), side=j%2 ? 1 : -1;
        const offset=side*width*Math.sin(t*2.69+.45)*random();
        const px=x+dx*t+offset*dy/length;
        const py=y+dy*t-offset*dx/length;
        const angle=Math.atan2(dy,dx)+side*(.44+random()*1.03);
        const a=6+random()*12, b=a*(shape===0 ? .19 : .32);
        const v=Math.min(255,Math.round(132+light*42-py*.31+(random()-.5)*111));
        ctx.save();
        ctx.translate(px,py);
        ctx.rotate(angle);
        ctx.fillStyle='rgb('+v+','+Math.round(v*.84+23)+','+Math.round(v*.62+39)+')';
        ctx.beginPath();
        ctx.moveTo(-a*.5,0);
        ctx.quadraticCurveTo(0,-b,a*.76,0);
        ctx.quadraticCurveTo(0,b,-a*.5,0);
        ctx.fill();
        ctx.restore();
      }
    }
    for(let k=0;k<4;k++){
      ctx.save();
      ctx.translate(256+512*(k%2),256+512*Math.floor(k/2));
      for(let i=0;i<22;i++){
        const angle=i*2.4, d=75+random()*85;
        const dx=d*Math.cos(angle), dy=d*Math.sin(angle);
        shoot(0,0,dx,dy,18,0,k);
        for(let j=0;j<9;j++){
          const rot=angle+(j%2 ? -1 : 1)*(.5+random()*.97);
          const len=38+random()*53;
          const t=.17+j*.098;
          shoot(dx*t,dy*t,Math.cos(rot)*len,Math.sin(rot)*len,23,i/22,k);
        }
      }
      ctx.restore();
    }
    // Reserve a solid texel at the centre of the first spray for the
    // geometric leaves. CanvasTexture flips the V coordinate on upload.
    ctx.fillStyle='#dfeda3';
    ctx.fillRect(253,765,6,6);
  });
  return new THREE.MeshBasicMaterial({map,alphaTest:.32,side:THREE.DoubleSide});
}

export function grove(scene,b) {
  const random=randomSource(9027);
  const detail=randomSource(842);
  const pos=[],uv=[],colors=[],indices=[];
  const palette=[0xa2b761,0x81a85d,0x67936d,0x8ba45a,0x5a875b,0xafac5b];
  const tint=()=>palette[Math.floor(random()*palette.length)];
  const vec=(x,y,z)=>new THREE.Vector3(x,y,z);
  function spray(x,y,z,w,h,yaw,color,light){
    const i=pos.length/3, k=Math.floor(random()*4);
    // Keep sprays broad in projection from the station.
    if(Math.abs(Math.sin(yaw))<.34) yaw+=.82;
    const turn=new THREE.Euler(random()*.94-.47,yaw,random()*.65-.325,'YXZ');
    const rgb=new THREE.Color(color).multiplyScalar(light);
    for(const [u,v] of [[0,0],[1,0],[0,1],[1,1]]) {
      const p=vec((u-.5)*w,(v-.5)*h,0).applyEuler(turn);
      pos.push(x+p.x,y+p.y,z+p.z);
      uv.push((u+k%2)/2,(v+Math.floor(k/2))/2);
      const l=v ? 1.49 : .38;
      colors.push(rgb.r*l,rgb.g*l,rgb.b*l);
    }
    indices.push(i,i+1,i+2,i+2,i+1,i+3);
  }
  // The closest crowns also have individual leaves facing different
  // directions. Use a separate generator to keep the lot layout stable.
  function leaves(p,size,color,light){
    const tint=new THREE.Color(color);
    for(let k=0;k<26;k++){
      const r=size*(.06+detail()*.19), a=detail()*6.28;
      const x=p.x+r*Math.cos(a), y=p.y+size*(detail()-.54)*.325, z=p.z+r*Math.sin(a);
      const i=pos.length/3;
      const f=light*(.57+detail()*1.21);
      const tilt=detail()*2-1, w=.031+detail()*.04;
      for(const [u,v] of [[-1,0],[0,.39],[1,0],[0,-.39]]){
        pos.push(x+w*(u*Math.cos(a)-v*Math.sin(a)),y+w*(u*tilt+v*.38),z+w*(u*Math.sin(a)+v*Math.cos(a)));
        uv.push(.25,.25);
        colors.push(tint.r*f,tint.g*f,tint.b*f);
      }
      indices.push(i,i+1,i+2,i,i+2,i+3);
    }
  }
  function shrub(x,y,z,r,color=tint(),n=5) {
    for(let j=0;j<n;j++){
      const a=j*2.4+random(), d=random()*.6*r;
      if(x>-14 && Math.abs(z)<36) leaves(vec(x+Math.sin(a)*d,y+r*.45,z+Math.cos(a)*d),r,color,1.03);
      spray(x+Math.sin(a)*d,y+r*.32-d*.4,z+Math.cos(a)*d,
        r*(1.4+random()),r*(1+random()*.61),a,color,.79+.68*random());
    }
  }

  function tree(x,y,z,h) {
    // The first two terraces border the entire walkable corridor. Only
    // those trees need forked branches and individual terminal sprays.
    const near=x>-26 && Math.abs(z)<38;
    const narrow=random()<.28, radius=h*(narrow ? .185 : .35);
    const foot=vec(x,y-.08,z);
    const fork=vec(x+(random()-.5)*radius*.56,y+h*(narrow ? .46 : .33),z+(random()-.5)*radius*.52);
    const bark=random()>.5 ? 0x554438 : 0x493c32;
    const color=tint(), count=near ? 8+Math.floor(random()*5) : 5;
    const branch=(a,c,w)=>b.branch(a,c,w,bark);
    if(near){
      const base=foot.clone().lerp(fork,.59);
      base.x+=h*.026;
      branch(foot,base,h*.051);
      branch(base,fork,h*.034);
    }else branch(foot,fork,h*.042);
    let trunk=fork;
    const spin=random()*6.28;
    for(let j=0;j<count;j++){
      const a=j*2.4+spin, t=j/(count-1), d=radius*(.62+random()*.38)*(1-t*.84);
      const tip=vec(fork.x+Math.cos(a)*d,y+h*(.51+t*.44),fork.z+Math.sin(a)*d);
      const width=radius*(1.09+random()*.69);
      if(near) {
        const joint=fork.clone().lerp(vec(fork.x,y+h*.82,fork.z),t*.94);
        joint.z+=Math.sin(t*8)*h*.022;
        if(j) branch(trunk,joint,h*(.031-.019*t));
        trunk=joint;
        const elbow=joint.clone().lerp(tip,.56);
        elbow.y-=h*.054;
        branch(joint,elbow,h*(.019-.008*t));
        branch(elbow,tip,h*.011);
        for(let s=0;s<3;s++){
          const rot=a+s*2.1, p=tip.clone();
          p.x+=Math.sin(rot)*width*.27;
          p.z+=Math.cos(rot)*width*.27;
          p.y+=(random()-.52)*width*.46;
          branch(elbow,p,h*.005);
          for(let j=0;j<3;j++){
            const a=rot+j*2.1, dist=width*(.17+.15*detail());
            const q=vec(p.x+Math.cos(a)*dist,p.y+dist*(detail()-.25),p.z+Math.sin(a)*dist);
            branch(p,q,h*.0036);
            spray(q.x,q.y,q.z,width*.59,width*(.27+detail()*.22),a,color,.99+t*.58);
            if(x>-17 && j===0) leaves(q,width*.69,color,1.3);
          }
          spray(p.x,p.y,p.z,width*.92,width*.6,rot,color,.78+t*.52);
        }
      }
      spray(tip.x,tip.y,tip.z,width*1.4,width,a,color,.73+t*.58);
      spray(tip.x,tip.y,tip.z,width*1.38,width*.84,a+1.57,color,.83+t*.65);
    }
  }
  function finish(){
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geo.setIndex(indices);
    const material=sprays();
    material.vertexColors=true;
    const mesh=new THREE.Mesh(geo,material);
    mesh.castShadow=true;
    scene.add(mesh);
  }
  return {shrub,tree,finish};
}
