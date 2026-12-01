const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const code=fs.readFileSync('src/audio/playlist.js','utf8');
const html=fs.readFileSync('index.html','utf8');
const incoming=Array.from({length:7},(_,i)=>({
 id:'uploaded-'+String(i).padStart(16,'0'),name:'track '+(i+15),
 url:'./music/track-'+(i+15)+'.opus'
}));
function setup(){
 let calls=[];
 class Audio{
  constructor(){this.paused=true;this.volume=.38;this.src='';this.currentSrc='';this.events={};}
  addEventListener(name,cb){this.events[name]=cb}
  play(){this.paused=false;this.currentSrc=this.src;return Promise.resolve()}
  pause(){this.paused=true}
  removeAttribute(name){if(name==='src')this.src=''}
  load(){}
 }
 const storage={getItem:()=>null,setItem:()=>{}};
 const fakeWindow={indexedDB:null};
 const ctx={window:fakeWindow,Audio,console,URL,localStorage:storage,
  document:{baseURI:'https://example.org/river-assault-reimagined/premium-preview/'},
  fetch:async(url,opts={})=>{calls.push({url:String(url),method:opts.method||'GET'});if(opts.method==='HEAD')throw Error('HEAD indisponivel');if(String(url).endsWith('/music/catalog.json'))return {ok:true,json:async()=>incoming};throw Error('unexpected fetch')},
  setInterval,clearInterval,setTimeout,clearTimeout};
 vm.runInNewContext(code,ctx);
 return {Player:fakeWindow.RiverPlaylist,calls};
}
test('configuracoes carregam 21 faixas mesmo quando HEAD nao funciona (Android WebView)',async()=>{
 const {Player,calls}=setup();
 const player=new Player();
 const count=await player.load();
 assert.equal(count,21);
 assert.equal(player.tracks[0].id,'bundled-01');
 assert.equal(player.tracks[20].name,'track 21');
 assert.equal(calls.length,1,'apenas o catalogo deve ser requisitado');
 assert.ok(calls[0].url.endsWith('/premium-preview/music/catalog.json'));
 assert.equal(player.tracks[20].url,'https://example.org/river-assault-reimagined/premium-preview/music/track-21.opus');
});
test('reproduzir, pausar e continuar na mesma faixa a partir do painel',async()=>{
 const {Player}=setup();const player=new Player();
 await player.load();
 assert.equal(player.preview('uploaded-0000000000000006'),true);
 await Promise.resolve();
 assert.equal(player.isPlaying('uploaded-0000000000000006'),true);
 assert.equal(player.audio.paused,false);
 assert.equal(player.preview('uploaded-0000000000000006'),true);
 assert.equal(player.audio.paused,true);
 assert.equal(player.isPlaying('uploaded-0000000000000006'),false);
 assert.equal(player.preview('uploaded-0000000000000006'),true);
 await Promise.resolve();
 assert.equal(player.audio.paused,false);
 assert.equal(player.current,20-1,'boss track is excluded from normal preview order');
 player.stop();
 assert.equal(player.audio.paused,true);
});
test('configuracoes renderizam controles e carregam playlist apenas uma vez',()=>{
 const area=html.slice(html.indexOf('const playlist=new window.RiverPlaylist'),html.indexOf('const userPrefs=',html.indexOf('const playlist=new window.RiverPlaylist')));
 assert.equal((area.match(/playlist\.load\(\)/g)||[]).length,1);
 for(const marker of ['playlist-settings-status','playlist.onPlaybackChange','playlist.isPlaying(item.id)','playlist.preview(item.id)','playlist-add','playlist-random','renderPlaylistItems()'])
  assert.ok(html.includes(marker),'faltando '+marker);
});
