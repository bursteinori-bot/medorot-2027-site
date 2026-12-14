const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch({args:['--allow-file-access-from-files']});const p=await b.newPage({viewport:{width:1080,height:1920}});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file:///tmp/claude-0/s/668119410387/reel/index.html');await p.evaluate(()=>window.ready);
const d=await p.evaluate(()=>{renderCover();return document.getElementById('c').toDataURL('image/png')});
require('fs').writeFileSync(process.argv[2],Buffer.from(d.split(',')[1],'base64'));await b.close();})();
