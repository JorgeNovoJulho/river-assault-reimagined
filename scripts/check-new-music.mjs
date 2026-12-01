import {readFileSync,readdirSync,statSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
const root=resolve('public/music'),dist=resolve('dist/music');
const list=JSON.parse(readFileSync(resolve(root,'catalog.json'),'utf8'));
const supported=/\.(opus|ogg|mp3|m4a|wav)$/i;
const fixed=/^track-(?:0[1-9]|1[0-4])\.opus$/i;
const found=readdirSync(root).filter(x=>supported.test(x)&&!fixed.test(x)&&x!=='menu-lucidez.opus');
assert.equal(list.length,found.length,'Catalogo nao inclui todas as musicas enviadas');
const ids=new Set();
for(const file of found){
 const hit=list.find(x=>decodeURIComponent(x.url.replace(/^\.\/music\//,''))===file);
 assert.ok(hit,'Musica ausente do catalogo: '+file);
 assert.ok(!ids.has(hit.id),'ID de faixa duplicado: '+hit.id);ids.add(hit.id);
 assert.ok(existsSync(resolve(dist,file)),'Musica ausente do instalador/build: '+file);
 assert.equal(statSync(resolve(dist,file)).size,statSync(resolve(root,file)).size,'Tamanho da musica mudou: '+file);
}
console.log('RiverStorm: '+found.length+' nova(s) musica(s) empacotada(s) com integridade conferida.');
