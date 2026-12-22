import test from 'node:test';
import assert from 'node:assert/strict';
import {JSDOM} from 'jsdom';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../dist/site/kurtar.html',import.meta.url),'utf8');
for(const host of ['mihenklabs.github.io','tilmiz-arapca.github.io']){
 for(const raw of [null,'{bad',JSON.stringify({p:{},gr:{a:1}}),JSON.stringify({p:{42:{s:2}},log:{today:1}})]){
 test('Kurtarma '+host+' '+raw,async()=>{
 const blobs=[];
 const dom=new JSDOM(html,{url:'https://'+host+'/',runScripts:'dangerously',beforeParse(w){
 w.Blob=Blob;
 w.URL.createObjectURL=b=>{blobs.push(b);return 'blob:test'};
 if(raw) w.localStorage.setItem('elifba-kelime-v1',raw);
 w.localStorage.setItem('other','ignore');
 }});
 const w=dom.window;
 assert.equal(w.localStorage.getItem('elifba-kelime-v1'),raw);
 assert.equal(w.localStorage.length,raw?2:1);
 assert.equal(blobs.length,raw?1:0);
 if(raw){const text=await blobs[0].text();
 if(raw==='{bad')assert.equal(text,raw);
 else assert.deepEqual(JSON.parse(text).data,JSON.parse(raw));}
 w.close();
 });}}
import {openApp} from './helpers.mjs';
test("Eski kayıt yalnız doğru pencereden ve onayla aktarılır",()=>{
 const a=openApp({url:"https://tilmiz-arapca.github.io/",hash:"ayarlar",state:{p:{7:[1,0]},v:1}});
 try{
 const w=a.window, key='elifba-kelime-v1', old={v:1,p:{88:[3,0]},gr:{abc:1}};
 const popup={};
 w.open=()=>popup;
 w.alert=()=>{};
 let yes=false;
 w.confirm=()=>yes;
 const send=(origin,source=popup)=>w.dispatchEvent(new w.MessageEvent('message',{origin,source,data:{type:'tilmiz-old-record',raw:JSON.stringify(old)}}));
 const origin="https://mihenklabs.github.io";
 a.click('#findOld');
 const before=w.localStorage.getItem(key);
 send(origin);
 assert.equal(w.localStorage.getItem(key),before);
 yes=true;
 a.click('#findOld');
 send('https://example.org');send(origin,{});
 assert.equal(w.localStorage.getItem(key),before);
 send(origin);
 assert.deepEqual(JSON.parse(w.localStorage.getItem(key)).p,old.p);
 assert.equal(w.localStorage.getItem(Object.keys(w.localStorage).find(k=>k.startsWith(key+'-aktarim-oncesi-'))),before);
 }finally{a.close()}
});
test("Boş ana sayfada kurtarma bağlantısı görünür",()=>{
 const a=openApp({url:'https://tilmiz-arapca.github.io/',hash:'calis'});
 try{assert.ok(a.$('#findOld'),a.errors.join(' '))}finally{a.close()}
});
const newOrigin='https://tilmiz-arapca.github.io/',oldOrigin='https://mihenklabs.github.io';
const key='elifba-kelime-v1';
for(const conflict of [false,true]){
 test('Otomatik eski adres aktarımı, çakışma='+conflict,()=>{
  const a=openApp({url:newOrigin,hash:'calis',state:conflict?{v:1,p:{},gr:{abc:1}}:undefined});
  try{
   const w=a.window;
   let asked=0;
   w.confirm=()=>{asked++;return false};
   w.alert=()=>{};
   a.ev('seekOldRecord()');
   const f=a.$('iframe[hidden]');
   assert.ok(f);
   const before=w.localStorage.getItem(key);
   const raw=JSON.stringify({v:1,p:{89:[2,0]}});
   const send=origin=>w.dispatchEvent(new w.MessageEvent('message',{origin,source:f.contentWindow,data:{type:'tilmiz-old-record',raw}}));
   send('https://example.com');
   assert.equal(w.localStorage.getItem(key),before);
   send(oldOrigin);
   assert.equal(asked,conflict?1:0, a.ev('JSON.stringify(S)').slice(0,1000));
   if(conflict) assert.equal(w.localStorage.getItem(key),before);
   else assert.deepEqual(JSON.parse(w.localStorage.getItem(key)).p,JSON.parse(raw).p);
   assert.ok(w.localStorage.getItem(key+'-aktarim-tamam'));
  }finally{a.close()}
 });
}
test('Eski adres veri isteğini sadece doğru uygulama penceresinden kabul eder',()=>{
 const sent=[],peer={postMessage:(m,o)=>sent.push([m,o])};
 const raw=JSON.stringify({v:1,p:{23:[2,0]}});
 const dom=new JSDOM(html,{url:oldOrigin+'/tilmiz/kurtar.html#aktar',runScripts:'dangerously',beforeParse(w){
 w.opener=peer;w.localStorage.setItem(key,raw);w.URL.createObjectURL=()=>'blob:test';
 }});
 const w=dom.window;
 try{
 const send=(origin,source)=>w.dispatchEvent(new w.MessageEvent('message',{origin,source,data:{type:'tilmiz-old-read'}}));
 assert.equal(sent[0][0].type,'tilmiz-old-ready');
 send('https://example.com',peer);send(newOrigin.slice(0,-1),{});
 assert.equal(sent.length,1);
 send(newOrigin.slice(0,-1),peer);
 assert.equal(sent[1][0].raw,raw);assert.equal(sent[1][1],newOrigin.slice(0,-1));
 assert.equal(w.localStorage.getItem(key),raw);
 }finally{w.close()}
});
test('Android yedeği boş kayıt oluşmuşsa da yüklenir, ders verisini ezmez',async()=>{
 for(const conflict of [false,true]){
  const a=openApp({url:newOrigin,hash:'calis',state:{v:1,p:{},gr:conflict?{abc:1}:{}}});
  try{
   const msg={type:'backup',data:'j:'+JSON.stringify({app:'elifba-kelime',data:{v:1,p:{88:[3,0]}}})};
   a.ev('natBackupMsg('+JSON.stringify(msg)+')');
   await new Promise(r=>setTimeout(r,30));
   assert.equal(a.ev('!!S.p[88]'),!conflict);
   if(conflict)assert.equal(a.ev('S.gr.abc'),1);
  }finally{a.close()}
 }
});

test('Tek dokunuşla dosyasız dönüş, bozuk yanıt ve yeniden kullanım',async()=>{
 const setup=w=>{Object.defineProperty(w,'crypto',{value:globalThis.crypto});w.TextEncoder=TextEncoder;w.TextDecoder=TextDecoder};
 const a=openApp({url:newOrigin,beforeParse:setup});
 const d=new JSDOM(html,{url:oldOrigin,runScripts:'dangerously',beforeParse:setup});
 try{
  const w=a.window;
  w.alert=()=>{};w.confirm=()=>false;
  const url=new URL(a.ev('recoveryURL()'));
  const raw=JSON.stringify({v:1,p:{42:[2,0]},note:'Türkçe ع'.repeat(3000)});
  const packet=await d.window.returnPacket(url.hash.slice(5),raw);
  const before=w.localStorage.getItem(key);
  await a.ev('receiveTransfer("AAAA")');
  assert.equal(w.localStorage.getItem(key),before);
  await a.ev('receiveTransfer("'+packet+'")');
  assert.equal(w.localStorage.getItem(key),before);
  const second=new URL(a.ev('recoveryURL()'));
  const good=await d.window.returnPacket(second.hash.slice(5),raw);
  await a.ev('receiveTransfer("'+good+'")');
  assert.deepEqual(JSON.parse(w.localStorage.getItem(key)).p,{42:[2,0]});
 }finally{a.close();d.window.close()}
});

for(const mode of ["newTab","hashchange"]){
 test("Android dönüşü " + mode + " oturum verisi olmadan kaydı geri alır", async()=>{
  const setup=w=>{Object.defineProperty(w,"crypto",{value:globalThis.crypto});w.TextEncoder=TextEncoder;w.TextDecoder=TextDecoder};
  const start=openApp({url:newOrigin,beforeParse:setup});
  const old=new JSDOM(html,{url:oldOrigin,runScripts:"dangerously",beforeParse:setup});
  let dest;
  try {
   const url=new URL(start.ev("recoveryURL()"));
   const pending=start.window.localStorage.getItem(key+"-return-key");
   assert.ok(pending);
   const raw=JSON.stringify({v:1,p:{42:[3,1]},log:{today:1}});
   const packet=await old.window.returnPacket(url.hash.slice(5),raw);
   const errors=[];
   dest=openApp({url:newOrigin,hash:mode==="newTab"?"geri-"+packet:"calis",beforeParse(w){
    setup(w);w.alert=m=>errors.push(m);w.confirm=()=>false;
    w.localStorage.setItem(key+"-return-key",pending);
   }});
   if(mode==="hashchange")dest.window.location.hash="geri-"+packet;
   const store=dest.window.localStorage;
   for(let i=0;i<100 && !store.getItem(key+"-aktarim-tamam") && !errors.length;i++)await new Promise(r=>setTimeout(r,10));
   assert.deepEqual(errors,[]);
   assert.equal(dest.window.location.hash,"");
   assert.equal(store.getItem(key+"-return-key"),null);
   assert.deepEqual(JSON.parse(store.getItem(key)).p,{42:[3,1]});
  }finally{start.close();old.window.close();dest?.close()}
 });
}
