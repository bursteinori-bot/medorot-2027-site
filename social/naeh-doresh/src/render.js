// node render.js  ->  ../01.png … ../09.png, 1080x1350 (Instagram 4:5)
const{chromium}=require('playwright'),p=require('path');(async()=>{const b=await chromium.launch(),g=await b.newPage({viewport:{width:1080,height:1350}});
g.on('pageerror',e=>console.log('ERR',e.message));await g.goto('file://'+p.join(__dirname,'slides.html'));await g.evaluate(()=>document.fonts.ready);await g.waitForTimeout(500);
const s=await g.$$('.s');for(let i=0;i<s.length;i++)await s[i].screenshot({path:p.join(__dirname,'..',`0${i+1}.png`)});await b.close()})()
