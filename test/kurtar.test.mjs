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
