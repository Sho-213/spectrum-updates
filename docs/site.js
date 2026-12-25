'use strict';
const $=s=>document.querySelector(s);
const demo=$('#demo'),art=$('#art'),canvas=$('#ring'),ctx=canvas.getContext('2d');
const choices=[...document.querySelectorAll('.picker button')];
let t=0,previous=0,mode='record',paused=matchMedia('(prefers-reduced-motion: reduce)').matches,visible=true,raf;
const shade=x=>'hsl('+(166+143*x)+' 92% 73%)';
const gradient=ctx.createLinearGradient(80,260,1120,865);
for(let j=0;j<=10;j++)gradient.addColorStop(j/10,shade(j/10));
const level=(i,time)=>.12+.49*Math.pow(.5+.5*Math.sin(i*.21+time+Math.cos(i*.46-time*.82)),2)+.23*Math.pow(.5+.5*Math.cos(i*2.68+time*1.3),3)+.15*Math.sin(i*7.43+time)**2;
function draw(){
 const round=mode==='record'||mode==='cd',jacket=mode==='jacket';
 art.style.transform=round?'rotate('+t*(mode==='cd'?13:5)+'deg)':'';
 ctx.clearRect(0,0,1200,1200);
 ctx.lineWidth=round?8:9;ctx.lineCap='round';ctx.strokeStyle=gradient;
 ctx.beginPath();
 const count=round?224:jacket?56:76;
 for(let i=0;i<count;i++){
   const h=level(i,t*3.4)*(round?155:115);
   if(round){
     const a=2*Math.PI*i/count,x=Math.cos(a),y=Math.sin(a);
     ctx.moveTo(600+x*416,600+y*416);ctx.lineTo(600+x*(416+h),600+y*(416+h));
   }else{
     const x=600+(i-(count-1)/2)*(jacket?14:13.2),y=jacket?982:300;
     ctx.moveTo(x,y);ctx.lineTo(x,y+(jacket?h:-h));
   }
 }
 ctx.stroke();
}
function animate(now){
 if(now-previous>=1000/32){
   t+=Math.min(60,now-previous)/1000;previous=now;draw();
 }
 raf=requestAnimationFrame(animate);
}
function sync(){
 cancelAnimationFrame(raf);draw();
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
   t=0;draw();
 };
});
for(let j=0;j<42;j++){
 const bar=document.createElement('i');
 bar.style.height=level(j,1)*100+'%';bar.style.background=shade(j/41);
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
