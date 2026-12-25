'use strict';
const $=s=>document.querySelector(s);
const demo=$('#demo'),art=$('#art'),canvas=$('#ring'),ctx=canvas.getContext('2d');
const choices=[...document.querySelectorAll('.picker button')];
let t=0,previous=0,mode='record',paused=matchMedia('(prefers-reduced-motion: reduce)').matches,visible=true,raf;
const shade=x=>'hsl('+(166+143*x)+' 92% 73%)';
let gradient;

// Silent visual demo. Model FFT magnitudes only, with short transients and
// independent stereo detail. No audio, recordings or playback permissions.
const bins=4096, sampleRate=48000;
const channels=[0,1].map(()=>({
  spectrum:new Uint8Array(bins), bars:new Float32Array(512), peaks:new Float32Array(512)
}));
let seed=21973;
function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
const envelopes=Array.from({length:48},(_,i)=>({
  energy:random(),pan:random()-.5,decay:3+random()*10
}));
const texture=Float32Array.from({length:bins},()=>.48+random()*.52);
let nextPulse=0,sampleElapsed=0,indices,geometry,count;
function sample(dt){
  // Lower bands often share a transient. Upper bands have shorter, wider stereo bursts.
  nextPulse-=dt;
  const hit=nextPulse<=0;
  if(hit)nextPulse=.36+random()*.24;
  for(let i=0;i<envelopes.length;i++){
    const band=envelopes[i];
    band.energy*=Math.exp(-band.decay*dt);
    if((hit && i<11) || random()<dt*(i<16?3.8:6.5)){
      band.energy=.4+random()*.6;
      band.pan=(random()-.5)*(i<12?.22:.9);
    }
  }
  const left=channels[0].spectrum,right=channels[1].spectrum;
  for(let k=5;k<2733;k++){
    const u=Math.max(0,Math.log(k/5.12)/Math.log(16000/30));
    const j=Math.min(46,Math.floor(u*47)), a=envelopes[j],b=envelopes[j+1], mix=u*47-j;
    const amp=a.energy*(1-mix)+b.energy*mix,pan=a.pan*(1-mix)+b.pan*mix;
    const level=(.16+.84*amp)*texture[k]*(1-.57*u)*(.4+.6*Math.min(1,u*17));
    const v=166*level;
    left[k]=Math.min(255,v*(1-pan)*(.7+.3*random()));
    right[k]=Math.min(255,v*(1+pan)*(.7+.3*random()));
  }
}
function setup(){
  count=mode==='cassette'?90:mode==='jacket'?145:512;
  const ring=mode==="record"||mode==="cd";
  gradient=ctx.createLinearGradient(ring?-396:0,0,ring?396:mode==="jacket"?792:1020,0);
  for(let j=0;j<=10;j++)gradient.addColorStop(j/10,shade(j/10));
  indices=Float64Array.from({length:count},(_,i)=>30*(16000/30)**(i/(count-1))*2*bins/sampleRate);
  for(const ch of channels){ch.bars.fill(0);ch.peaks.fill(0)}
  geometry=Array.from({length:512},(_,i)=>{
    const a=i*Math.PI/256-Math.PI/2,b=a+Math.PI/256;
    return {channel:channels[i<256?1:0],index:2*(i<256?i:511-i),
      x:Math.cos(a),y:Math.sin(a),u:Math.cos(b),v:Math.sin(b)};
  });
  advance(1/30);
}
function advance(dt){
  sampleElapsed+=dt;
  if(sampleElapsed>=1/120){sample(sampleElapsed);sampleElapsed=0}
  const step=Math.min(8,Math.max(.05,dt*120)),response=1-.6**step;
  for(const {spectrum,bars,peaks} of channels){
    for(let i=0;i<count;i++){
      const bin=indices[i],k=Math.floor(bin);
      const value=spectrum[k]+(spectrum[k+1]-spectrum[k])*(bin-k);
      const target=180*(value/255)**.6;
      bars[i]+=(target-bars[i])*response;
      peaks[i]=Math.max(bars[i],peaks[i]-.5*step);
    }
  }
}
function sector(p,start,end){
  ctx.moveTo(start*p.x,start*p.y);
  ctx.lineTo(end*p.x,end*p.y);
  ctx.lineTo(end*p.u,end*p.v);
  ctx.lineTo(start*p.u,start*p.v);
  ctx.closePath();
}
function fillBars(){
  ctx.fillStyle=gradient;
  ctx.shadowColor='#8f9cffb0';ctx.shadowBlur=20;
  ctx.fill();ctx.shadowBlur=0;
}
function circleBars(){
  const radius=396,scale=radius*1280/523*.13*1.6/180;
  ctx.translate(600,600);
  ctx.beginPath();
  for(const p of geometry){
    const {channel,index}=p;
    sector(p,radius,radius+Math.max(1,Math.max(channel.bars[index],channel.bars[index+1])*scale));
  }
  fillBars();
  ctx.beginPath();
  for(const p of geometry){
    const {channel,index}=p;
    const h=Math.max(channel.peaks[index],channel.peaks[index+1])*scale;
    if(h>2)sector(p,radius+h+1,radius+h+2.5);
  }
}
function flatBars(){
  const jacket=mode==='jacket', width=jacket?792:1020,depth=(jacket?792:646)*.13*(jacket?1.8:mode==='cassette'?3:1.6);
  ctx.translate((1200-width)/2,jacket?220:322);ctx.scale(1,-1);
  const [l,r]=channels;
  for(let layer=0;layer<3;layer++){
    ctx.beginPath();
    for(let i=0;i<count;i++){
      const start=Math.round(i*width/count),end=Math.round((i+1)*width/count)-(jacket?1:0);
      const height=(layer===0?Math.min(l.bars[i],r.bars[i]):layer===1?Math.max(l.bars[i],r.bars[i]):Math.max(l.peaks[i],r.peaks[i]))*depth/180;
      if(layer===2){if(height>2)ctx.rect(start,height+1,end-start,1.5)}
      else ctx.rect(start,0,end-start,Math.max(1,height));
    }
    if(layer===0)fillBars();
    if(layer===1){ctx.globalAlpha=.45;ctx.fill();ctx.globalAlpha=1}
  }
}
function draw(){
 const round=mode==='record'||mode==='cd';
 art.style.transform=round?'rotate('+t*(mode==='cd'?13:5)+'deg)':'';
 ctx.clearRect(0,0,1200,1200);
 ctx.save();
 if(round)circleBars();else flatBars();
 ctx.fillStyle='#fff';ctx.shadowColor='#fff';ctx.shadowBlur=4;ctx.fill();
 ctx.restore();
}
function animate(now){
 const dt=previous?Math.min(1/15,(now-previous)/1000):1/120;
 previous=now;t+=dt;advance(dt);draw();
 raf=requestAnimationFrame(animate);
}

function sync(){
 cancelAnimationFrame(raf);previous=0;draw();
 if(!paused&&visible&&!document.hidden)raf=requestAnimationFrame(animate);
 const b=$('.pause');
 b.setAttribute('aria-label',paused?'アニメーションを再生':'アニメーションを停止');
 b.querySelector('path').setAttribute('d',paused?'M7 4L19 12 7 20Z':'M8 6v12M16 6v12');
}
$('.pause').onclick=()=>{paused=!paused;sync()};
choices.forEach(b=>{
 b.querySelector('svg').setAttribute('viewBox','0 0 24 24');
 b.onclick=()=>{
   mode=b.dataset.name;
   for(const btn of choices)btn.setAttribute('aria-pressed',String(btn===b));
   demo.dataset.kind=mode;
   const name=b.textContent.trim();
   $('#title').textContent=name;
   art.src=(['record','cd','jacket'].includes(mode)?'dusk':mode)+'.webp';
   art.alt=name+'の表示イメージ';
   t=0;setup();draw();
 };
});
setup();for(let j=0;j<42;j++){
 const bar=document.createElement('i');
 bar.style.height=channels[0].bars[j*12]/1.8+'%';bar.style.background=shade(j/41);
 $('#wave').append(bar);
}
sync();
new IntersectionObserver(([e])=>{visible=e.isIntersecting;sync()}).observe(demo);
document.addEventListener('visibilitychange',sync);
const root='https://github.com/Sho-213/spectrum-updates/releases/download/';
fetch('https://api.github.com/repos/Sho-213/spectrum-updates/releases/latest',{credentials:'omit'})
 .then(r=>r.ok?r.json():null).then(release=>{
   if(!release||!/^beta_1\.0\.\d+$/.test(release.tag_name))return;
   const tag=release.tag_name,file='Spectrum-Analyzer-Rust-'+tag+'-Setup.exe';
   if(!release.assets.some(a=>a.name===file))return;
   $('.version').textContent=tag;
   document.querySelectorAll('.download').forEach(a=>a.href=root+tag+'/'+file);
 }).catch(()=>{});
