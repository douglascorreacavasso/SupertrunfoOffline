'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const code=html.slice(html.indexOf('const PesquisaFotos = (() => {'),html.indexOf('async function pesquisarImagem(d, c) {'));
const P=new Function(code+'\nreturn PesquisaFotos;')();
async function testarPesquisa(P, assert) {
  const d={id:'marvel'}, c={n:5,nome:'Hulk',sub:'Bruce Banner'};
  const lic='https://creativecommons.org/licenses/by-sa/4.0/';
  const item=(title,description='',i=1,license=lic)=>({title,description,url:'https://example.org/'+i+'.jpg',thumb:'https://example.org/'+i+'.jpg',src:'https://example.org/file/'+i,lic:license,width:900,height:700});
  const r=P.rank(d,c,[item('Marvel character Iron Man','Marvel Comics',1),item('Hulk roller coaster','Marvel',2),item('Hulk Marvel Comics','',3),item('Hulk','',4),item('Hulk Marvel','',5,'')]);
  assert.equal(r.length,4);assert.equal(r[0].title,'Hulk Marvel Comics');assert.equal(r[0].high,true);
  assert.equal(r.find(x=>x.title==='Marvel character Iron Man').high,false);assert.equal(r.find(x=>x.title==='Hulk').high,false);
  assert.equal(r.find(x=>x.title==='Hulk Marvel').high,false);assert.equal(P.rank(d,c,[item('Hulk roller coaster')]).length,0);
  assert.equal(P.norm('Visão, Homem-Aranha'),'visao homem aranha');
  assert.ok(P.queries(d,{n:19,nome:'Feiticeira Escarlate'},'').some(q=>q.includes('Scarlet Witch')));
  assert.ok(P.queries({id:'dc'},{n:3,nome:'Mulher-Maravilha'},'').some(q=>q.includes('Wonder Woman')));
  assert.ok(!P.queries({id:'animais'},{n:1,nome:'Wolverine'},'').some(q=>q.includes('Marvel')));
  assert.equal(P.rank(d,c,[item('Hulk Marvel'),item('Hulk Marvel')]).length,1);
  assert.equal(P.rank(d,c,[{...item('Hulk Marvel'),url:'javascript:alert(1)'}]).length,0);
  assert.equal(P.licenseOK('https://creativecommons.org/licenses/by-nc/4.0/'),false);
  assert.equal(P.licenseOK('https://creativecommons.org.evil.org/licenses/by/4.0/'),false);
  assert.equal(P.protectedImage({img:'decks/a.webp'},null),true);assert.equal(P.protectedImage({img:null},{url:'x'}),true);
  assert.equal(P.protectedImage({img:null},null),false);
  const blob=a=>({size:a.length,arrayBuffer:async()=>Uint8Array.from(a).buffer});
  assert.equal(await P.duplicate(blob([1,2]),[{blob:blob([1,2])}]),true);
  assert.equal(await P.duplicate(blob([1,2]),[{blob:blob([1,3])}]),false);
  let calls=0;
  const mock=async u=>{calls++;return {ok:true,json:async()=>u.includes('openverse')?{results:[{title:'Hulk Marvel Comics',url:'https://example.org/mock.jpg',license_url:lic}]}:{query:{pages:{}}}};};
  const found=await P.search(d,c,'Hulk',mock);assert.equal(found[0].high,true);assert.equal(calls,2);
  await P.search(d,c,'Hulk',mock);assert.equal(calls,2);
  calls=0;const empty=await P.search(d,c,'teste sem resultado',async()=>{calls++;throw Error('offline');});
  assert.equal(empty.length,0);assert.ok(calls<=4);assert.equal(calls,4);
  for(const [nome,bad,good] of [['Tempestade','weather forecast','Storm X-Men Marvel'],['Wolverine','Gulo gulo','Wolverine X-Men'],['Rocket','rocket engine','Rocket Raccoon Marvel'],['Visão','eye test','Vision Marvel Comics'],['Venom','snake venom','Venom Marvel Comics']]){
    const card={nome,n:100};assert.equal(P.rank(d,card,[item(bad)]).length,0);assert.equal(P.rank(d,card,[item(good)])[0].high,true);
  }
}
testarPesquisa(P,assert).then(()=>console.log('OK: pesquisa contextual, identidade, licença, duplicação, proteção, cache e falhas simuladas.')).catch(e=>{console.error(e);process.exitCode=1;});
