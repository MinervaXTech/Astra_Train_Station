import * as THREE from 'three';
import { canvasTexture } from './materials.js';

const white='#f4f5ed', ink='#192832', orange='#167b79', yellow='#ffd13e';

function artwork(w,h,draw) {
  const map = canvasTexture(w,h,ctx=>{
    function rect(color,x,y,width,height) {
      ctx.fillStyle=color;
      ctx.fillRect(x,y,width,height);
    }
    function text(label,x,y,size,color=white,align='left',weight=700) {
      ctx.font=weight+' '+size+'px "Noto Sans CJK JP","Yu Gothic",sans-serif';
      ctx.textAlign=align;
      ctx.fillStyle=color;
      ctx.fillText(label,x,y);
    }
    function roundel(x,y,r) {
      ctx.fillStyle=white;
      ctx.beginPath();
      ctx.arc(x,y,r,0,Math.PI*2);
      ctx.fill();
      ctx.lineWidth=r*.16;
      ctx.strokeStyle=orange;
      ctx.stroke();
      text('A',x,y-r*.08,r*.63,ink,'center');
      text('07',x,y+r*.58,r*.75,ink,'center');
    }
    draw(rect,text,roundel,ctx);
  });
  map.anisotropy=8;
  return new THREE.MeshBasicMaterial({map,toneMapped:false});
}

export function stationSigns() {
  const departures = artwork(1536,384,(rect,text)=>{
    rect('#12191e',0,0,1536,384);
    rect(white,0,0,282,384);
    rect(orange,0,0,282,31);
    text('1',141,254,268,ink,'center',900);
    text('のりば',141,343,48,ink,'center');
    rect('#26363e',294,0,1242,108);
    text('海岸線',323,77,62);
    text('Coast Line',543,76,43);
    text('海浜公園・港方面',1489,76,54,white,'right');
    rect('#080f11',297,120,1239,264);
    rect('#314039',302,250,1224,3);
    for (const [row,time,jp,en,service,color] of [
      [0,'16:47','海浜公園','Kaihin-kōen','普通','#ff934f'],
      [1,'17:19','みなと','Minato','快速','#ff7441'],
    ]) {
      const y=214+row*132;
      text(time,325,y,87,'#ffb54d');
      text(service,625,y,76,color);
      text(jp,850,y,78,'#ffb54d');
      text(en,1496,y-4,46,'#ffcf7a','right',500);
    }
    for (let x=300;x<1536;x+=5) rect('#03060968',x,122,1,260);
    for (let y=122;y<384;y+=5) rect('#03060968',299,y,1237,1);
  });
  const name = artwork(1024,288,(rect,text,roundel,ctx)=>{
    const light=ctx.createRadialGradient(512,141,46,512,140,584);
    light.addColorStop(0,'#fff8e7');
    light.addColorStop(.79,'#f4deb7');
    light.addColorStop(1,'#b5a084');
    rect(light,0,0,1024,288);
    const lip=ctx.createLinearGradient(0,0,0,60);
    lip.addColorStop(0,'#48321aaa');
    lip.addColorStop(1,'#76573500');
    rect(lip,0,0,1024,60);
    for(let i=0;i<2;i++) {
      const h=101+i*41;
      ctx.fillStyle='#17405a';
      ctx.beginPath();
      ctx.moveTo(52,h+22);
      ctx.bezierCurveTo(119,h-58,163,h+47,254,h-36);
      ctx.bezierCurveTo(181,h+89,132,h-11,52,h+22);
      ctx.fill();
    }
    text('アストラ湾',636,119,103,ink,'center');
    text('Astra Bay',636,216,81,ink,'center');
    rect('#137f80',0,245,1024,24);
  });
  const clock = artwork(384,384,(rect,text,roundel,ctx)=>{
    ctx.translate(192,192);
    ctx.fillStyle='#fff3d7';
    ctx.beginPath();
    ctx.arc(0,0,187,0,Math.PI*2);
    ctx.fill();
    for(let i=0;i<60;i++) {
      const a=i*Math.PI/30;
      if(i%5===0) text(String(i/5||12),141*Math.sin(a),-141*Math.cos(a)+14,42,ink,'center');
      ctx.save();
      ctx.rotate(a);
      rect(ink,-2,-181,4,i%5?8:14);
      ctx.restore();
    }
    for(const [angle,length,width] of [[4.63,98,12],[7,146,8]]) {
      ctx.save();
      ctx.rotate(angle*Math.PI/6);
      rect(ink,-width/2,-length,width,length+19);
      ctx.restore();
    }
    rect('#ac3821',-6,-6,12,12);
  });
  clock.alphaTest=.5;
  const column = artwork(176,896,(rect,text,roundel)=>{
    rect(white,0,0,176,896);
    rect(orange,0,0,176,33);
    roundel(88,136,63);
    [...'アストラ'].forEach((c,i)=>text(c,88,340+i*129,117,ink,'center'));
    text('Astra',88,839,53,ink,'center');
    rect(orange,0,865,176,31);
  });
  const exit = artwork(896,192,(rect,text)=>{
    rect(yellow,0,0,896,192);
    text('→',28,149,158,ink);
    text('出口',223,139,116,ink);
    text('Exit',505,134,80,ink);
    rect(ink,721,20,152,152);
    for (let i=0;i<4;i++) rect(white,738+28*i,125-26*i,32,14);
  });
  const emergency=artwork(256,256,(rect,text)=>{
    rect('#bd2823',0,0,256,256);
    text('SOS',128,109,108,white,'center',900);
    text('非常停止',128,187,53,white,'center');
    text('Emergency',128,231,34,white,'center');
  });
  const danger=artwork(256,144,(rect,text)=>{
    rect(yellow,0,0,256,144);
    text('⚡ 高電圧',128,71,55,ink,'center');
    text('危 険',128,127,44,ink,'center');
  });
  const cars=[1,2,3].map(n=>artwork(384,144,(rect,text)=>{
    rect(ink,0,0,384,144);
    rect(orange,0,0,16,144);
    text(n,79,112,116,white,'center');
    text('号車',142,70,62);
    text('Car '+n,145,125,42);
  }));
  return {departures,name,column,clock,emergency,danger,cars};
}

// Original travel posters in the glazed cases beside the waiting seats.
export function posters() {
  return artwork(768,576,(rect,text)=>{
    rect('#203841',0,0,768,576);
    rect('#ecd8ad',389,0,379,576);
    rect('#e4ac66',14,129,355,349);
    text('アストラの海へ',193,84,44,white,'center');
    text('ASTRA    •    BAY',193,546,34,white,'center');
    text('●',194,343,192,'#ffefd0','center');
    for (let i=0;i<8;i++) {
      const y=339+14*i;
      rect(i%2 ? '#326370' : '#48858a',14,y,355,14);
      rect('#fedda1',148+i%2*36,y,70,5);
    }
    text('沿 線 散 歩',579,294,54,ink,'center');
    text('秋の旅',579,399,92,'#a73720','center');
    text('あすとら鉄道',579,526,39,ink,'center');
    for(let i=0;i<5;i++) {
      const x=443+68*i, y=136+36*Math.sin(3.9*i);
      rect('#543c30',x-2,0,4,y);
      text('●',x,y+22,85,'#b52c16','center');
      text('祭',x,y+8,40,white,'center');
    }
  });
}
