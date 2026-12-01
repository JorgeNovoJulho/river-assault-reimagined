import { defineConfig } from 'vite';
import { copyFileSync, mkdirSync, existsSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { createHash } from 'node:crypto';

// Transporte lossless da faixa original; a compilação verifica os bytes antes
// de publicar o OPUS, sem transcodificar nem alterar a música aprovada.
const menuSource=resolve('assets/audio/menu');
const menuManifest=JSON.parse(readFileSync(resolve(menuSource,'manifest.json'),'utf8'));
const menuBytes=Buffer.from(menuManifest.parts.map(p=>readFileSync(resolve(menuSource,p),'utf8')).join(''),'base64');
if(createHash('sha256').update(menuBytes).digest('hex')!==menuManifest.sha256)throw new Error('SHA-256 da música de abertura inválido');
mkdirSync(resolve('public/music'),{recursive:true});
writeFileSync(resolve('public/music/menu-lucidez.opus'),menuBytes);

// Qualquer novo arquivo de áudio enviado a public/music é incorporado à playlist
// e ao build web/Windows/Android, sem edição manual do código.
const supportedAudio=/\.(opus|ogg|mp3|m4a|wav)$/i;
const bundledFixed=/^track-(?:0[1-9]|1[0-4])\.opus$/i;
const discoveredAudio=readdirSync(resolve('public/music'),{withFileTypes:true})
 .filter(entry=>entry.isFile()&&supportedAudio.test(entry.name)&&
  !bundledFixed.test(entry.name)&&entry.name!=='menu-lucidez.opus')
 .map(entry=>{
  const source=resolve('public/music',entry.name);
  const data=readFileSync(source);
  if(data.length===0)throw new Error('Música vazia: '+entry.name);
  if(data.length>95*1024*1024)throw new Error('Música acima de 95 MiB: '+entry.name);
  const id='uploaded-'+createHash('sha256').update(entry.name).digest('hex').slice(0,16);
  const name=entry.name.replace(/\.(opus|ogg|mp3|m4a|wav)$/i,'').replace(/[_-]+/g,' ').trim();
  return {id,name,url:'./music/'+encodeURIComponent(entry.name)};
 });
writeFileSync(resolve('public/music/catalog.json'),JSON.stringify(discoveredAudio,null,2)+'\n');
console.log('[RiverStorm] Novas músicas incorporadas:',discoveredAudio.length,discoveredAudio.map(x=>x.name).join(', '));


const appVersion=process.env.RIVER_APP_VERSION||JSON.parse(readFileSync('package.json','utf8')).version;
if(!/^\d+\.\d+\.\d+$/.test(appVersion))throw new Error('Versão do aplicativo inválida');

const legacyScripts = [
  'src/input/gamepad.js',
  'src/game/aircraft.js',
  'src/game/clock.js',
  'src/game/pilot-progress.js',
  'src/game/campaign.js',
  'src/game/mission-report.js',
  'src/render/scene2d5.js',
  'src/render/premium-registry.js',
  'src/render/premium-environment.js',
  'src/audio/music.js',
  'src/audio/sfx-modern.js',
  'src/audio/playlist.js',
  'src/net/room-lobby.js'
];

function copyAndVersionRuntime() {
  return {
    name: 'riverstorm-versioned-runtime',
    apply: 'build',
    closeBundle() {
      const buildId = (process.env.GITHUB_SHA || process.env.RIVER_BUILD_ID || String(Date.now()))
        .replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40);
      const indexPath = resolve('dist/index.html');
      let html = readFileSync(indexPath, 'utf8');
      for (const file of legacyScripts) {
        const source = resolve(file), target = resolve('dist', file);
        if (!existsSync(source)) throw new Error('Script obrigatório ausente: '+file);
        mkdirSync(dirname(target), { recursive: true });
        copyFileSync(source, target);
        html = html.split('src="./'+file+'"').join('src="./'+file+'?build='+buildId+'"');
      }
      html = html.split('href="./src/styles/tailwind.css"')
        .join('href="./src/styles/tailwind.css?build='+buildId+'"');
      html = html.replace(/(<meta name="riverstorm-version" content=")[^"]+/, (_match,prefix)=>prefix+appVersion);
      html = html.replace('</head>',
        '<meta name="riverstorm-build" content="'+buildId+'">\n</head>');
      for(const file of ['assets/sprites/terrain/water-detail.svg','assets/sprites/terrain/river-island-detail.svg','assets/sprites/terrain/bridge-steel-detail.svg','assets/sprites/fx/explosion-ring.svg','assets/sprites/player/riverstorm-fighter.svg','assets/sprites/terrain/river-bank-left.svg','assets/sprites/terrain/river-bank-right.svg','assets/sprites/projectiles/plasma-blue.svg','assets/sprites/projectiles/plasma-red.svg','assets/sprites/bosses/iron-wasp.svg','assets/sprites/bosses/abyss-manta.svg','assets/sprites/bosses/crimson-rotor.svg','assets/sprites/bosses/granite-dam.svg','assets/sprites/bosses/crimson-spider.svg','assets/sprites/bosses/frost-sentinel.svg','assets/sprites/bosses/storm-mantis.svg','assets/sprites/bosses/neon-leviathan.svg','assets/sprites/bosses/inferno-dredger.svg','assets/sprites/bosses/glacier-titan.svg','assets/sprites/bosses/solar-vulture.svg','assets/sprites/bosses/night-harvester.svg','assets/sprites/bosses/thunder-serpent.svg','assets/sprites/bosses/blizzard-hydra.svg','assets/sprites/bosses/desert-reaper.svg','assets/sprites/bosses/abyssal-jellyfish.svg','assets/sprites/bosses/forge-colossus.svg','assets/sprites/bosses/polar-scythe.svg','assets/sprites/bosses/phantom-fortress.svg','assets/sprites/bosses/omega-overlord.svg','assets/sprites/terrain/island-tropical.svg','assets/sprites/terrain/island-rock.svg','assets/sprites/terrain/bridge-industrial.svg','assets/sprites/terrain/dam-concrete.svg','assets/sprites/terrain/bridge-damaged.svg','assets/sprites/terrain/dam-damaged.svg','assets/sprites/terrain/island-scorched.svg','assets/sprites/enemies/mecha-gun.svg','assets/sprites/enemies/mecha-sword.svg','assets/sprites/enemies/helicopter.svg','assets/sprites/enemies/submarine.svg','assets/sprites/enemies/tank.svg','assets/sprites/enemies/turret.svg','assets/sprites/enemies/ship.svg','assets/sprites/enemies/jet.svg','assets/sprites/enemies/zigzag.svg']){
        const source=resolve(file),target=resolve('dist',file);
        if(!existsSync(source))throw new Error('Sprite obrigatorio ausente: '+file);
        mkdirSync(dirname(target),{recursive:true});copyFileSync(source,target);
      }
      // Texturas da arena experimental, versionadas na biblioteca oficial.
      for (const file of [
        'assets/sprites/premium/environment/river-water-v1.svg',
        'assets/sprites/premium/environment/river-bank-left-v1.svg',
        'assets/sprites/premium/environment/river-bank-right-v1.svg'
      ]) {
        const source = resolve(file), target = resolve('dist', file);
        if (!existsSync(source)) throw new Error('Cenário premium ausente: ' + file);
        mkdirSync(dirname(target), { recursive: true });
        copyFileSync(source, target);
      }
      // Copiar texturas raster opcionais do cenário quando homologadas.
      for (const file of [
        'assets/sprites/premium/runtime/environment/water_calm.png',
        'assets/sprites/premium/runtime/environment/riverbank_left.png',
        'assets/sprites/premium/runtime/environment/riverbank_right.png'
      ]) {
        const source=resolve(file), target=resolve('dist',file);
        if (existsSync(source)) {
          mkdirSync(dirname(target),{recursive:true});
          copyFileSync(source,target);
        }
      }
      // Copiar as texturas premium aprovadas; os SVGs legados continuam intactos.
      for (const file of [
        'assets/sprites/premium/runtime/player/fighter_candidate.png',
        'assets/sprites/premium/runtime/fx/explosion_atlas_4x3.png'
      ]) {
        const source = resolve(file), target = resolve('dist', file);
        if (!existsSync(source)) throw new Error('Imagem premium obrigatória ausente: ' + file);
        mkdirSync(dirname(target), { recursive: true });
        copyFileSync(source, target);
      }
      // Preservar PNGs opcionais de inimigos/biomas dentro do pacote final.
      // Não transforma um atlas de referência em sprite de jogo.
      const premiumRoot=resolve('assets/sprites/premium/runtime');
      if (existsSync(premiumRoot)) {
        const copyTree=(source)=>{
          for(const ent of readdirSync(source,{withFileTypes:true})){
            const current=resolve(source,ent.name);
            if(ent.isDirectory())copyTree(current);
            else if(ent.isFile()&&/\\.png$/i.test(ent.name)){
              const rel=current.slice(resolve('.').length+1);
              const target=resolve('dist',rel);
              mkdirSync(dirname(target),{recursive:true});
              copyFileSync(current,target);
            }
          }
        };
        copyTree(premiumRoot);
      }
      // V3 homologado: copiar integralmente os PNGs individuais para a versão web.
      // A pasta approved é distinta do runtime legado e antes não chegava ao dist.
      const approvedRoot=resolve('assets/sprites/premium/approved');
      if(!existsSync(approvedRoot))throw new Error('Biblioteca V3 aprovada ausente');
      const copyApproved=(source)=>{
        for(const ent of readdirSync(source,{withFileTypes:true})){
          const current=resolve(source,ent.name);
          if(ent.isDirectory())copyApproved(current);
          else if(ent.isFile()&&/\.png$/i.test(ent.name)){
            const rel=current.slice(resolve('.').length+1);
            const target=resolve('dist',rel);
            mkdirSync(dirname(target),{recursive:true});
            copyFileSync(current,target);
          }
        }
      };
      copyApproved(approvedRoot);
      // Artes referenciadas por CSS/runtime não entram no grafo de imports.
      const uiRoot=resolve('assets/ui/premium');
      if(!existsSync(uiRoot))throw new Error('Artes oficiais de abertura/seleção ausentes');
      copyApproved(uiRoot);
            // Aeronaves Arcade Premium: PNGs aprovados e manifesto obrigatórios no build web.
      const aircraftRoot=resolve('assets/sprites/premium/aircraft');
      const aircraftManifest=JSON.parse(readFileSync(resolve(aircraftRoot,'manifest.json'),'utf8'));
      const aircraftIds=['falcao','vespa','cometa','fenix','helicoptero','disco','titan'];
      const aircraftStates=['normal','disparo','boost','especial'];
      const bonusAircraftIds=['pioneira','cruzada','valquiria','colosso'];
      for(const id of [...aircraftIds,...bonusAircraftIds]){
        if(!aircraftManifest[id])throw new Error('Aeronave ausente no manifesto: '+id);
        for(const state of (bonusAircraftIds.includes(id)?['normal']:aircraftStates)){
          const name=aircraftManifest[id][state];
          if(name!==id+'_'+state+'.png')throw new Error('Sprite incorreto no manifesto: '+id+'/'+state);
          const source=resolve(aircraftRoot,name),target=resolve('dist/assets/sprites/premium/aircraft',name);
          if(!existsSync(source))throw new Error('Sprite Arcade Premium obrigatório ausente: '+source);
          mkdirSync(dirname(target),{recursive:true});copyFileSync(source,target);
        }
      }
      mkdirSync(resolve('dist/assets/sprites/premium/aircraft'),{recursive:true});
      copyFileSync(resolve(aircraftRoot,'manifest.json'),resolve('dist/assets/sprites/premium/aircraft/manifest.json'));
      writeFileSync(indexPath, html);
      writeFileSync(resolve('dist/build-info.json'), JSON.stringify({
        build: buildId, release: appVersion, timestamp: new Date().toISOString()
      }, null, 2));
    }
  };
}

export default defineConfig({
  base: './',
  build: { target: 'es2020', rollupOptions: { input: { game: resolve('index.html'), phaserLab: resolve('phaser-lab.html'), boss01Test: resolve('boss01-test.html') } } },
  plugins: [copyAndVersionRuntime()]
});
