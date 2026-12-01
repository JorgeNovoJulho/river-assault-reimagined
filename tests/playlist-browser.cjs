const {chromium}=require('playwright');
const {spawn}=require('node:child_process');
const assert=require('node:assert/strict');
(async()=>{
 const server=spawn(process.execPath,['node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4173'],{stdio:'pipe'});
 let browser;
 try{
  let ready=false;
  for(let n=0;n<90;n++){
   try{if((await fetch('http://127.0.0.1:4173/music/catalog.json')).ok){ready=true;break}}catch{}
   await new Promise(r=>setTimeout(r,350));
  }
  assert.ok(ready,'Vite preview nao iniciou');
  browser=await chromium.launch({headless:true,args:['--autoplay-policy=no-user-gesture-required']});
  for(const viewport of [{width:1440,height:900},{width:390,height:844}]){
   const page=await browser.newPage({viewport,isMobile:viewport.width<600,hasTouch:viewport.width<600});
   let errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://127.0.0.1:4173/',{waitUntil:'domcontentloaded'});
   await page.locator('#mode-settings').click();
   await page.locator('#controller-settings').waitFor({state:'visible'});
   await page.waitForFunction(()=>document.querySelectorAll('#playlist-items>div').length>=21,{timeout:20000});
   const before=await page.evaluate(()=>({total:playlist.tracks.length,selected:playlist.tracks.find(t=>t.name==='track 15')?.id}));
   assert.equal(before.total,21,'Playlist nao mostra todas as 21 faixas');
   assert.ok(before.selected,'Faixa 15 ausente');
   const selected=page.locator('#playlist-items>div').filter({hasText:'track 15'}).first();
   const prep=await page.evaluate(()=>({track:playlist.tracks.find(t=>t.name==='track 15'),enabled:playlist.enabled,current:playlist.current,previewId:playlist.previewId,audio:playlist.audio.src}));
   console.log('Playlist prepared',JSON.stringify(prep));
   await selected.locator('button').first().click();
   await page.waitForTimeout(1200);
   const started=await page.evaluate(()=>({src:playlist.audio.src,currentSrc:playlist.audio.currentSrc,paused:playlist.audio.paused,readyState:playlist.audio.readyState,error:playlist.audio.error?.code,previewId:playlist.previewId,status:document.getElementById('playlist-settings-status')?.textContent}));
   console.log('Playlist after play click',JSON.stringify({started,errors}));
   assert.ok(started.currentSrc.includes('track-15.opus')&&!started.paused,'Audio not playing: '+JSON.stringify({prep,started,errors}));
   const sound=await page.evaluate(()=>({src:playlist.audio.currentSrc,paused:playlist.audio.paused,status:document.getElementById('playlist-settings-status').textContent}));
   assert.ok(sound.src.endsWith('track-15.opus'),JSON.stringify(sound));
   assert.equal(sound.paused,false);
   const menuAudioDuringPreview=await page.evaluate(()=>document.getElementById('menu-theme-audio')?.paused);
   assert.equal(menuAudioDuringPreview,true,'Musica de abertura nao pode tocar junto com a previa nas Configuracoes');
   const beforeToggle=await page.evaluate(()=>({previewId:playlist.previewId,currentSrc:playlist.audio.currentSrc,paused:playlist.audio.paused,playing:playlist.isPlaying('uploaded-6694b0d84b949760'),buttons:[...document.querySelectorAll('#playlist-items>div')].find(x=>x.textContent.includes('track 15'))?.querySelector('button')?.textContent}));
   await selected.locator('button').first().click();
   const afterToggle=await page.evaluate(()=>({previewId:playlist.previewId,currentSrc:playlist.audio.currentSrc,paused:playlist.audio.paused,buttons:[...document.querySelectorAll('#playlist-items>div')].find(x=>x.textContent.includes('track 15'))?.querySelector('button')?.textContent}));
   console.log('Pause toggle diagnostic',JSON.stringify({beforeToggle,afterToggle}));
   assert.equal(afterToggle.paused,true,'Pause did not stop playback '+JSON.stringify({beforeToggle,afterToggle}));
   // Fechar Configuracoes deve parar a previa e liberar a musica da abertura.
   await page.locator('#pad-close').click();
   await page.waitForFunction(()=>playlist.previewId===null && playlist.audio.paused);
   assert.equal(await page.evaluate(()=>playlist.audio.paused),true);

   const status=await page.locator('#playlist-settings-status').textContent();
   assert.ok(status.trim().length>0);
   assert.deepEqual(errors,[]);
   console.log('Playlist PC/Android viewport OK',viewport,sound);
   await page.close();
  }
 }finally{if(browser)await browser.close();server.kill('SIGTERM')}
})().catch(e=>{console.error(e);process.exitCode=1});
