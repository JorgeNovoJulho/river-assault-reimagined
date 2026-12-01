/* Playlist offline: imports persisted in IndexedDB; optional bundled assets. */
(function(global) {
'use strict';
const STORE='songs',DB='river-assault-music-v1';
// Músicas adicionadas em public/music são detectadas pelo catálogo gerado no build.
async function discoverBundledTracks(){
 try {
  const res=await fetch(new URL('./music/catalog.json',document.baseURI),{cache:'no-store'});
  if(!res.ok)return [];
  const catalog=await res.json();
  if(!Array.isArray(catalog))return [];
  return catalog.filter(t=>t&&typeof t.id==='string'&&typeof t.name==='string'&&typeof t.url==='string'&&
   /^uploaded-[\w-]+$/.test(t.id)&&/^\.\/music\/[a-zA-Z0-9_+%.()\-]+\.(?:opus|ogg|mp3|m4a|wav)$/i.test(t.url));
 }catch(e){return []}
}
const PRESET=[
 {
  "id": "bundled-01",
  "name": "Airwolf — Main Theme (Remix 2026)",
  "url": "./music/track-01.opus"
 },
 {
  "id": "bundled-02",
  "name": "Airwolf — Theme (HQ Mix)",
  "url": "./music/track-02.opus"
 },
 {
  "id": "bundled-03",
  "name": "Airwolf — Below the Radar (Synthwave Cover)",
  "url": "./music/track-03.opus"
 },
 {
  "id": "bundled-04",
  "name": "Airwolf — Ethereal Instrumental Remix",
  "url": "./music/track-04.opus"
 },
 {
  "id": "bundled-05",
  "name": "Esaka / KOF ’98 — Epic Rock Version",
  "url": "./music/track-05.opus"
 },
 {
  "id": "bundled-06",
  "name": "Rising Crimson — Heroic Cyber Rock",
  "url": "./music/track-06.opus"
 },
 {
  "id": "bundled-07",
  "name": "Salamander — Planet Ratis (Arrange)",
  "url": "./music/track-07.opus"
 },
 {
  "id": "bundled-08",
  "name": "Samurai Shodown — Galford Theme (Metal Arrange)",
  "url": "./music/track-08.opus"
 },
 {
  "id": "bundled-09",
  "name": "Sarah Regina — U.S. Mangá (Instrumental)",
  "url": "./music/track-09.opus"
 },
 {
  "id": "bundled-10",
  "name": "Sector 7 Defense Line — Shoot ’em Up Music",
  "url": "./music/track-10.opus"
 },
 {
  "id": "bundled-11",
  "name": "Skyfire — Breaking the Sound Barrier",
  "url": "./music/track-11.opus"
 },
 {
  "id": "bundled-12",
  "name": "Star Fox — Corneria (Restored)",
  "url": "./music/track-12.opus"
 },
 {
  "id": "bundled-13",
  "name": "Star Fox / Starwing — Corneria (Metal Cover)",
  "url": "./music/track-13.opus"
 },
 {
  "id": "bundled-14",
  "name": "KOF ’96 — Seoul Road (Arrange)",
  "url": "./music/track-14.opus"
 }
];
function openDB(){return new Promise((resolve,reject)=>{if(!global.indexedDB)return reject(Error('IndexedDB indisponível'));const req=indexedDB.open(DB,1);req.onupgradeneeded=()=>req.result.createObjectStore(STORE,{keyPath:'id'});req.onerror=()=>reject(req.error);req.onsuccess=()=>resolve(req.result)})}
function transaction(db,mode,action){return new Promise((resolve,reject)=>{const tx=db.transaction(STORE,mode),request=action(tx.objectStore(STORE));request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);tx.oncomplete=()=>db.close();tx.onerror=()=>reject(tx.error)})}
function shuffle(arr){const copy=[...arr];for(let i=copy.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]]}return copy}
class RiverPlaylist{
 constructor(opts={}){this.audio=new Audio();this.audio.preload='auto';this.audio.loop=false;this.audio.volume=.38;this.tracks=[];this.order=[];this.current=-1;this.enabled=true;this.loading=false;this.started=false;this.loadPromise=null;this.failedTracks=new Set();this.onStatus=opts.onStatus||(()=>{});this.objectURL=null;this.previewId=null;this.random=true;this.customOrder=[];try{this.random=localStorage.getItem('river_playlist_random')!=='false';this.customOrder=JSON.parse(localStorage.getItem('river_playlist_order')||'[]')}catch(e){}this.audio.addEventListener('ended',()=>{this.previewId=null;this.next()});this.audio.addEventListener('error',()=>{if(!this.audio.getAttribute('src'))return;
 const item=this.bossMode?this.tracks.find(t=>t.id==='bundled-14'):this.order[this.current];
 if(item)this.failedTracks.add(item.id);
 if(this.bossMode){this.bossMode=false;this.audio.loop=false;this.onStatus('Faixa de chefe indisponível; retomando playlist');this.next(true);return}
 this.onStatus('Faixa indisponível; procurando outra');this.previewId=null;this.next(true)});}
 async load(){if(this.loading&&this.loadPromise)return this.loadPromise;this.loading=true;this.loadPromise=this.loadTracks().finally(()=>{this.loadPromise=null;this.loading=false});return this.loadPromise}
 async loadTracks(){
  let rows=[];
  try{const db=await openDB();rows=await transaction(db,'readonly',store=>store.getAll())}
  catch(e){this.onStatus('Biblioteca local indisponível; usando músicas do jogo')}
  const discovered=await discoverBundledTracks();
  const configured=[...PRESET,...discovered];
  // Músicas incluídas no dist e nos APK/EXE não precisam de HEAD.
  // Capacitor/Android pode recusar HEAD mesmo servindo o áudio por GET.
  const bundled=configured.map(item=>({...item,url:new URL(item.url,document.baseURI).href,bundled:true}));
  const local=rows.filter(row=>row&&row.id&&row.blob).map(row=>({id:row.id,name:row.name,blob:row.blob}));
  this.tracks=[...bundled,...local];
  this.tracks.sort((a,b)=>{
   const x=this.customOrder.indexOf(a.id),y=this.customOrder.indexOf(b.id);
   return (x<0?999:x)-(y<0?999:y);
  });
  this.onReady?.(this.tracks.length);
  return this.tracks.length;
 }
 async importFiles(files){const accepted=Array.from(files||[]).filter(f=>/^audio\//.test(f.type)||/\.(mp3|ogg|opus|m4a|wav)$/i.test(f.name));if(!accepted.length)return 0;
 let saved=0;
 for(let i=0;i<accepted.length;i++){const f=accepted[i];if(f.size>45*1024*1024)continue;const id='local-'+f.name+'-'+f.size;await transactionKeepOpenWorkaround(id,f);saved++}
 async function transactionKeepOpenWorkaround(id,f){const d=await openDB();await transaction(d,'readwrite',s=>s.put({id,name:f.name,blob:f}))}
 await this.load();this.onStatus(saved+' faixa(s) importada(s)');return saved}
 setRandom(value){this.random=!!value;try{localStorage.setItem('river_playlist_random',String(this.random))}catch(e){}}
 move(id,delta){const index=this.tracks.findIndex(x=>x.id===id),next=index+delta;if(index<0||next<0||next>=this.tracks.length)return;[this.tracks[index],this.tracks[next]]=[this.tracks[next],this.tracks[index]];this.customOrder=this.tracks.map(t=>t.id);try{localStorage.setItem('river_playlist_order',JSON.stringify(this.customOrder))}catch(e){}}
 preview(id){
  const item=this.tracks.find(x=>x.id===id);
  if(!item)return false;
  const sameTrack=this.previewId===id||(item.url&&this.audio.currentSrc===item.url);
  if(sameTrack&&!this.audio.paused){
    this.previewId=id;
    this.pause();
    return true;
  }
  this.enabled=true;this.bossMode=false;this.audio.loop=false;this.previewId=id;
  this.order=this.tracks.filter(track=>track.id!=='bundled-14');
  this.current=this.order.findIndex(track=>track.id===id);
  if(this.current<0){this.order.push(item);this.current=this.order.length-1}
  this.failedTracks.delete(id);
  this.playItem(item);
  return true;
 }
 isPlaying(id){return this.previewId===id&&!this.audio.paused}

 startNewGame(){this.previewId=null;this.started=true;this.failedTracks.clear();this.bossMode=false;this.audio.loop=false;const missionTracks=this.tracks.filter(t=>t.id!=='bundled-14'&&!/Seoul Road/i.test(t.name));this.order=this.random?shuffle(missionTracks):[...missionTracks];this.current=-1;if(this.order.length){this.next();}else{this.onStatus('Músicas do pacote não encontradas; importe as faixas oficiais')}}
 next(recover=false){if(!this.enabled||!this.order.length||this.bossMode)return;
 let tries=0;do{this.current=(this.current+1)%this.order.length;tries++}while(tries<=this.order.length&&this.failedTracks.has(this.order[this.current].id));
 if(tries>=this.order.length&&this.failedTracks.has(this.order[this.current].id)){this.onStatus('Nenhuma faixa reproduzível. Aguardando música disponível.');this.stop();this.onUnavailable?.();return}
 const item=this.order[this.current];this.playItem(item)}
 playItem(item){if(!item)return;this.onPlaybackChange?.(item.id,'loading');if(this.objectURL){URL.revokeObjectURL(this.objectURL);this.objectURL=null}this.audio.pause();if(item.url){this.audio.src=item.url}else{this.objectURL=URL.createObjectURL(item.blob);this.audio.src=this.objectURL;}this.onStatus('Carregando: '+item.name);this.audio.play().then(()=>{if(this.audio.currentSrc===this.audio.src){this.onStatus('Tocando: '+item.name);this.onPlaybackChange?.(item.id,'playing')}}).catch(e=>{if(e.name==='AbortError')return;if(e.name==='NotAllowedError'){this.onStatus('Toque em ▶ para liberar a reprodução');this.needsGesture=true;this.onPlaybackChange?.(item.id,'blocked');return}this.failedTracks.add(item.id);this.onStatus('Erro na faixa: '+item.name);if(this.bossMode){this.bossMode=false;this.audio.loop=false}this.onPlaybackChange?.(item.id,'error');this.next(true)})}
 fadeTo(target,duration=850,onDone){
  clearInterval(this.fadeTimer);const steps=20,start=this.audio.volume,delta=(target-start)/steps;let step=0;
  this.fadeTimer=setInterval(()=>{step++;this.audio.volume=Math.max(0,Math.min(1,start+delta*step));if(step>=steps){clearInterval(this.fadeTimer);this.fadeTimer=null;if(onDone)onDone()}},duration/steps);
 }
 beginBossTheme(){
  if(this.bossMode||!this.enabled)return;
  const theme=this.tracks.find(t=>t.id==='bundled-14')||this.tracks.find(t=>/Seoul Road/i.test(t.name));
  if(!theme){this.onStatus('Música de batalha não carregada; verificando biblioteca');return}
  clearInterval(this.fadeTimer);this.fadeTimer=null;
  this.bossMode=true;this.audio.loop=true;
  this.audio.volume=0;this.playItem(theme);
  this.fadeTo(.38,2600);
 }
 endBossTheme(){
  if(!this.bossMode)return;
  this.bossMode=false;this.audio.loop=false;
  this.fadeTo(0,2200,()=>{
   if(this.bossMode)return;
   this.audio.pause();this.audio.volume=.38;
   if(this.enabled&&this.order.length)this.next();
  });
 }
 pause(){this.audio.pause();this.onPlaybackChange?.(this.previewId,'paused')}
 resume(){if(!this.enabled)return;this.needsGesture=false;if(this.bossMode){this.audio.play().catch(()=>{});return}if(this.order.length&&!this.audio.src)this.next();else if(this.order.length)this.audio.play().catch(()=>{});else this.onUnavailable?.()}
 stop(){this.previewId=null;this.onPlaybackChange?.(null,'stopped');this.audio.pause();this.audio.removeAttribute('src');this.audio.load();if(this.objectURL)URL.revokeObjectURL(this.objectURL);this.objectURL=null}
 toggle(){this.enabled=!this.enabled;if(!this.enabled)this.pause();else this.resume();return this.enabled}
 getName(){return this.order[this.current]?.name||'Nenhuma música'}
}
global.RiverPlaylist=RiverPlaylist;
})(window);
