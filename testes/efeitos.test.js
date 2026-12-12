// Executar: node testes/efeitos.test.js (sem dependências).
'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const scripts=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
for(const s of scripts)new Function(s);
const sw=fs.readFileSync(path.join(__dirname,'../sw.js'),'utf8');new Function(sw);
const code=html.slice(html.indexOf('const FX = (() => {'),html.indexOf('FX.instalar();'));
assert.ok(code.includes('function resultado'));
function suite(){
 let scheduled=0, resumed=0, played=0, lastAudio='', layers=[], timers=new Map(), serial=0, listeners=[];
 const cfg={sons:true,animacoes:true,volume:75};
 const make=()=>({children:[],clientWidth:160,style:{setProperty(){}},classList:{add(){},remove(){}},setAttribute(){},appendChild(x){this.children.push(x);if(x.className?.startsWith('st-confete'))layers.push(x);},remove(){layers=layers.filter(x=>x!==this);},getBoundingClientRect(){return {top:20,bottom:200}},scrollIntoView(){},querySelector(){return null;},querySelectorAll(){return [];}});
 const doc={createElement:make,querySelectorAll:()=>layers.slice(),addEventListener:(n)=>listeners.push(n)};
 const param=()=>({value:0,setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}});
 class C{constructor(){this.state='suspended';this.currentTime=0;this.destination={};}
 resume(){resumed++;this.state='running';return Promise.resolve();}
 createGain(){return {gain:param(),connect(){},disconnect(){}};}
 createOscillator(){return {frequency:param(),connect(){},disconnect(){},start(){scheduled++;},stop(){}};}}
 const w={AudioContext:C,Audio:class{constructor(uri){lastAudio=uri;}play(){played++;return Promise.resolve();}pause(){}},matchMedia:()=>({matches:false}),addEventListener(){},innerHeight:800};
 const fx=new Function('CFG','window','document','setTimeout','clearTimeout','btoa',code+'\nreturn FX;')(cfg,w,doc,(fn)=>{timers.set(++serial,fn);return serial;},id=>timers.delete(id),s=>Buffer.from(s,'binary').toString('base64'));
 return {fx,cfg,w,doc,make,counts:()=>({scheduled,resumed,played,lastAudio,layers:listeners.length?layers:layers}),layers:()=>layers,listeners,timers};
}
(async()=>{
 const s=suite();s.fx.instalar();assert.ok(s.listeners.includes('touchend'));assert.ok(s.listeners.includes('click'));assert.ok(s.listeners.includes('keydown'));
 for(const name of ['toque','carta','atributo','rodada','jogar','ganhou','perdeu','empate','finalGanhou','finalPerdeu','finalEmpate']){const n=s.counts().scheduled;assert.equal(await s.fx.play(name),true);assert.ok(s.counts().scheduled>n);}
 assert.ok(s.counts().resumed>0);
 for(let i=0;i<1000;i++){
  const eu=i%6,venc=i%3===0?eu:i%3===1?(eu+1)%6:null,alvo=s.make(),outro=s.make();let sel='';
  const el={querySelector(q){if(q==='.versus')return outro;sel=q;return q.includes('data-jogador="'+eu+'"')?alvo:null;}};
  s.fx.limpar();s.fx.resultado({venc},{eu},el);
  assert.equal(s.layers().length,venc===eu?1:0);
  if(venc===eu){assert.ok(sel.includes('data-jogador="'+eu+'"'));assert.equal(s.layers()[0].children.length,48);}
 }
 const el={querySelector:()=>s.make()};s.fx.limpar();s.fx.final({eu:0,fim:{venc:0}},el);assert.equal(s.layers().length,1);
 s.fx.limpar();s.fx.final({eu:0,fim:{venc:null}},el);assert.equal(s.layers().length,0);
 s.cfg.animacoes=false;assert.equal(s.fx.confete(s.make()),false);
 s.cfg.animacoes=true;s.w.matchMedia=()=>({matches:true});assert.equal(s.fx.confete(s.make()),true);assert.equal(s.layers()[0].children.length,12);
 s.fx.limpar();assert.equal(s.layers().length,0);
 s.cfg.sons=false;const n=s.counts().scheduled;assert.equal(await s.fx.play('ganhou'),false);assert.equal(s.counts().scheduled,n);
 s.cfg.sons=true;s.cfg.volume=0;assert.equal(await s.fx.play('ganhou'),false);
 const f=suite();delete f.w.AudioContext;assert.equal(await f.fx.play('ganhou'),true);assert.equal(f.counts().played,1);assert.ok(f.counts().lastAudio.startsWith('data:audio/wav;base64,'));
 assert.ok(html.includes("FX.resultado(reg,J,el)"));assert.ok(html.includes("if (celebrar) FX.final(J,el)"));assert.ok(html.includes("FX.entrada(J,el)"));assert.ok(sw.includes("const V = 'st-v2'"));
 console.log('OK: sintaxe, 11 sons, 1000 resultados, vitória final, empate, mute, volume, movimento reduzido, fallback WAV, integração e cache v2.');
})().catch(e=>{console.error(e);process.exitCode=1;});
