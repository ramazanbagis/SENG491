const {JSDOM, VirtualConsole}=require('jsdom');
const fs=require('fs'),assert=require('node:assert/strict');
const errors=[];const vc=new VirtualConsole().on('jsdomError',e=>{errors.push(e);console.log(e)});
const file=fs.readFileSync('Vibra08_MVP.html','utf8');
async function start(native=false){
let messages=[];
let lines=0;
let doc=new JSDOM(file,{url:native?'http://127.0.0.1:5000/':'file:///demo.html',runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,beforeParse(w){
 w.scrollTo=()=>{};w.HTMLElement.prototype.scrollIntoView=()=>{};w.fetch=async(path,opts)=>{messages.push(JSON.parse(opts.body));return {ok:true,json:async()=>({output:JSON.stringify({order:"AGFEBCDH",reason:"Mock"})})}};
 Object.defineProperty(w.HTMLElement.prototype,'clientWidth',{get:()=>750});
 Object.defineProperty(w.HTMLElement.prototype,'clientHeight',{get:()=>230});
 w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({createLinearGradient:()=>({addColorStop(){}}),fillRect(x,y,width,h){assert.ok(Number.isFinite(x+y+width+h));lines++}},{get:(t,k)=>t[k]??function(){}});
 w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
 w.HTMLDialogElement.prototype.close=function(){this.open=false};
 w.ResizeObserver=class {observe(){}};
 w.TextEncoder=TextEncoder;w.URL.createObjectURL=()=>'';w.URL.revokeObjectURL=()=>{};
 Object.defineProperty(w,'crypto',{value:crypto});
}});
let win=doc.window,d=win.document,id=x=>d.getElementById(x),click=x=>id(x).click(),set=(x,v)=>{id(x).value=v;id(x).dispatchEvent(new win.Event('change'))},opt=(m)=>set('mode',m);
const tap=s=>d.querySelector(s).click();
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const act=k=>tap('[data-do="'+k+'"]');
const txt=e=>id(e).textContent;
await sleep(65);
assert.equal(d.querySelectorAll('.pin').length,8);
assert.match(txt('intro'),/576 kB/);assert.ok(lines>600);
act('play');await sleep(65);act('play');tap('.pin');await sleep(45);act('at');assert.equal(+id('ix').value,12000);act('close');
click('next');assert.match(txt('saving'),/240 kB/);set('pair0','A');assert.match(txt('saving'),/%0/);act('replay');
click('next');assert.match(txt('stage'),/YG-2/);assert.match(txt('stage'),/7,75 s/);
act('qtest');assert.ok(!txt('promptoff').includes('YG-2 işleminde'));assert.ok(txt('prompton').includes('YG-2 işleminde'));
assert.equal(id('run').disabled,!native);
if(native){
 click('run');await sleep(60);assert.equal(messages.length,2);assert.ok(!messages[0].prompt.includes('YG-2 işleminde'));assert.ok(messages[1].prompt.includes('YG-2 işleminde'));
 assert.match(txt('qresult'),/2\/2/);
}
id('answeroff').value='{"order":"AAA"}';tap('[data-do=verify][data-key=off]');assert.match(txt('resoff'),/geçersiz/);
id('answeroff').value='{"order":"ABCDEFGH","reason":"<i>test</i>"}';tap('[data-do=verify][data-key=off]');assert.match(id('resoff').innerHTML,/&lt;i&gt;/);
id('answeron').value='{"order":"AGFEBCDH","reason":"örnek"}';tap('[data-do=verify][data-key=on]');assert.match(txt('reson'),/552/);assert.match(txt('qresult'),/1\/2/);
act('close');click('next');assert.equal(d.querySelectorAll('.mrow').length,7);
tap('[data-key=hit]');assert.match(txt('bars'),/2 \/ 2/);
tap('[data-key=cost]');assert.match(txt('bars'),/115,2/);tap('[data-v="384"]');assert.equal(d.querySelectorAll('.mrow').length,5);
tap('[data-v="576"]');tap('[data-key=rule]');assert.match(txt('db'),/Öncelikli/);act('close');tap('[data-key=target]');assert.match(txt('db'),/552 kB/);act('close');act('manual');click('review');act('close');click('next');assert.match(txt('title'),/1 kayıt/);
act('reset');set('scene','ml');await sleep(50);assert.equal(d.querySelectorAll('.pin').length,6);
set('scene','normal');await sleep(50);assert.equal(d.querySelectorAll('.pin').length,0);click('next');await sleep(45);assert.equal(d.querySelectorAll('.pin').length,6);
act('reset');tap('nav [data-i="2"]');act('choose');tap('[data-do=preset][data-i="1"]');assert.match(txt('stage'),/YG-1/);
act('choose');id('custom').value='Yalnız B';tap('[data-do=mark][data-id=B]');act('useCustom');assert.match(txt('stage'),/Yalnız B/);
click('tour');await sleep(80);assert.ok(id('tour').classList.contains('active'));click('tour');assert.ok(!id('tour').classList.contains('active'));
await sleep(80);win.close();assert.equal(errors.length,0);
}
(async()=>{await start(false);await start(true);console.log('PASS: UI interaction with simulated DOM, both file mode and mock local Qwen.');})()
