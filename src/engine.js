'use strict';
const Engine = (() => {
  const rate = 12000, duration = 12, size = rate*duration, alphabet = 'ABCDEFGHIJKL';
  const times = [1,3,3.5,4.25,6,7,7.75,9.75];
  const round = (n,p=3) => +n.toFixed(p);
  function rng(seed) { return () => ((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296); }
  function features(x,offset=0) {
    let ss=0,m=0,peak=0;
    for(let i=offset;i<offset+512;i++){const a=x[i]; m+=a;ss+=a*a;peak=Math.max(peak,Math.abs(a));}
    m/=512;const rms=Math.sqrt(ss/512);let m2=0,m4=0;
    for(let i=offset;i<offset+512;i++){const d=(x[i]-m)**2;m2+=d;m4+=d*d;}
    return [rms,peak/(rms||1),512*m4/(m2*m2||1)];
  }
  function train(){
    const rnd=rng(89), xy=[];
    for(let k=0;k<300;k++){
      const y=k%2, amp=y ? .34+.65*rnd() : .07+.145*rnd(), phase=6.28*rnd();
      let x=Float64Array.from({length:512},(_,i)=>amp*(.6*Math.sin(i*.12+phase)+.23*Math.cos(i*.41)+rnd()-.5+(y&&rnd()<.04?(rnd()-.5)*4:0)));
      xy.push([features(x),y]);
    }
    const mean=[0,1,2].map(j=>xy.reduce((s,[v])=>s+v[j],0)/xy.length);
    const sd=mean.map((m,j)=>Math.sqrt(xy.reduce((s,[v])=>s+(v[j]-m)**2,0)/xy.length)||1);
    const scale=v=>[1,...v.map((a,j)=>(a-mean[j])/sd[j])], w=[0,0,0,0];
    const predict=x=>1/(1+Math.exp(-x.reduce((s,a,j)=>s+a*w[j],0)));
    const rows=xy.map(([v,y])=>[scale(v),y]);
    for(let k=0;k<180;k++){
      const grad=w.map(()=>0);
      for(const [x,y] of rows){let d=predict(x)-y;for(let j=0;j<4;j++)grad[j]+=d*x[j];}
      for(let j=0;j<4;j++)w[j]-=.3*grad[j]/rows.length;
    }
    return v=>predict(scale(v));
  }
  const score=train();
  function synth(kind){
    const r=rng(124), x=new Float64Array(size);
    const loc=kind==='fixture'?times:kind==='normal'?[]:[1.75,3.55,4.48,7.12,7.84,10.27];
    for(let i=0;i<size;i++){
      let t=i/rate;
      x[i]=(.125+.025*Math.sin(t*6.8)+.018*Math.sin(2.4*t))*(.6*Math.sin(i*.12)+.23*Math.cos(i*.41)+r()-.5);
    }
    loc.forEach((t,j)=>{
      const amp=[.82,.53,.87,.62,.73,.98,.71,.56][j];
      for(let i=-450;i<4300;i++){
        let a=i/rate;
        let env=(a<0?Math.exp(a*73):Math.exp(-a*8.7))*(.93+.12*Math.cos(i*.006));
        x[i+Math.round(t*rate)]+=amp*env*(.7*Math.sin(i*.185)+.25*Math.cos(i*.41)+r()-.5+(r()<.052?(r()-.5)*3:0));
      }
    });
    return x;
  }
  function detect(x){
    let armed=true,high=0,low=0,indices=[],steps=0;
    for(let i=0;i+512<=x.length;i+=256){
      const p=score(features(x,i));steps++;
      if(p>=.80){high++;low=0;}else{low++;high=0;}
      if(armed&&high>=3){indices.push(i+512);armed=false;}
      if(low>=5)armed=true;
    }
    return {indices,steps};
  }
  function make(kind){
    const x=synth(kind),d=detect(x), ticks=kind==='fixture'?times.map(t=>Math.round(t*rate)):d.indices;
    const events=ticks.filter(k=>k>=rate&&k+rate<=x.length).map((k,i)=>{
      const f=features(x,k-512);
      return {id:alphabet[i],k,t:k/rate,lo:k-rate,hi:k+rate,rms:f[0],score:score(f)};
    });
    return {x,events,kind,steps:d.steps,excluded:ticks.length-events.length};
  }
  function blocks(events,privateCopy=false){
    const ranges=[];
    for(const {lo,hi} of [...events].sort((a,b)=>a.lo-b.lo)){
      const prev=ranges.at(-1);
      if(!privateCopy&&prev&&prev.hi>=lo)prev.hi=Math.max(prev.hi,hi);
      else ranges.push({lo,hi});
    }
    return ranges;
  }
  function cost(events,privateCopy=false){return blocks(events,privateCopy).reduce((n,b)=>n+(b.hi-b.lo)*8,0);}
  function pick(events,cap,order,privateCopy=false,fifo=false){
    let included=[],skipped=[];
    for(const id of order){
      const e=events.find(e=>e.id===id);
      if(!e||included.includes(e)) throw Error('Geçersiz alarm');
      if(cost([...included,e],privateCopy)<=cap)included.push(e);
      else{skipped.push(id);if(fifo) break;}
    }
    return {events:included,bytes:cost(included,privateCopy),privateCopy,skipped};
  }
  // An exhaustive reference only for small offline examples. The requested IDs
  // are a benchmark key, never passed to the language model.
  function optimal(events,cap,targets=''){
    if(events.length>12)throw Error('En fazla 12 alarm');
    let best=[],bytes=0,hits=0;
    for(let i=1;i<2**events.length;i++){
      const a=events.filter((e,j)=>i&(1<<j));
      const b=cost(a);
      if(b>cap)continue;
      const h=a.filter(e=>targets.includes(e.id)).length;
      if(h>hits||(h===hits&&(a.length>best.length||(a.length===best.length&&(b<bytes||(b===bytes&&ids(a)<ids(best))))))){
        best=a;bytes=b;hits=h;
      }
    }
    return {events:best,bytes,privateCopy:false};
  }
  function maximum(events,cap){return optimal(events,cap);}
  const ids=events=>events.map(e=>e.id).join('');
  function check(order,events){
    return typeof order==='string'&&order.length===events.length&&[...order].sort().join('')===ids(events);
  }
  const docs=[
    ['YG-2','Load Review','YG-2 işleminde kaydın ilk alarmını ve yük artışından kesin olarak sonraki ilk alarmı birlikte incele.'],
    ['YG-1','Transition Review','YG-1 işleminde yük değişiminden önceki son alarmı ve değişimden sonraki ilk alarmı birlikte incele.'],
    ['SK-3','Recent Review','SK-3 işleminde en son oluşan iki alarmı al.'],
    ['K-01','Alarm çevresi','Tetikten bir saniye önceki ve sonraki titreşimleri birlikte sakla. Eksik kaydı gönderme.'],
    ['K-03','Ortak ölçüm','Zaman aralığı örtüşen kayıtların aynı ölçümlerini bir kez say. Ayrı alarm kimliklerini koru.'],
    ['S-01','Aktarım sınırı','Sınırı aşan kaydı atla ve sıradakini dene. Seçilmeyen kayıt arşivde kalır.'],
    ['S-03','Operatör tercihi','Kullanıcının istediği alarmlara, daha az sayıda tam kayıt taşınsa bile sırada öncelik ver.'],
    ['A-01','Zaman ilişkisi','Yük değişiminden hemen sonraki ilk alarm için zamandan kesin olarak daha geç olan en yakın kaydı al. Öncesi için daha erken olanı al.'],
    ['A-02','Sıralama','İlk alarm en erkendir. En yeni ve son alarm en geç olandır. Geriye doğru sıralamada son kayıttan başla.'],
    ['A-03','Skorun anlamı','ML skoru arıza şiddetini göstermez. Yüksek titreşim düzeyi sorulursa RMS ölçümlerini kıyasla.']
  ];
  const clean=s=>s.toLocaleLowerCase('tr-TR').replace(/[ı]/g,'i').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9 ]/g,' ');
  function retrieve(query){
    const stems=s=>new Set(clean(s).split(/\s+/).filter(w=>w.length>2&&!['bir','icin','olan','ile','alarm','kayit'].includes(w)).map(w=>w.slice(0,4)));
    const parts=docs.map(d=>stems(d[1]+' '+d[2])), words=stems(query);
    const codes=query.toUpperCase().match(/[A-Z]{2}-[0-9]+/g)||[];
    return docs.map((d,j)=>({d,idx:j,weight:codes.includes(d[0])?1000:[...words].reduce((a,w)=>a+(parts[j].has(w)?(1+Math.log((1+parts.length)/(1+parts.filter(p=>p.has(w)).length))):0),0)}))
      .filter(r=>r.idx>=3||r.weight===1000).sort((a,b)=>b.weight-a.weight||a.idx-b.idx).filter(r=>r.weight>0).slice(0,2).map(r=>r.d).concat([docs.find(d=>d[0]==='S-03'),docs.find(d=>d[0]==='S-01')]).filter((v,i,a)=>a.indexOf(v)===i).slice(0,3);
  }
  function prompt(data,cap,note,withDocs=true){
    const info=data.events.map(e=>e.id+'='+round(e.t,5)+' s, RMS '+round(e.rms)+', skor '+round(e.score)).join('\n');
    return 'Eğitim amaçlı titreşim kayıtlarını operatörün amacına göre sırala. Her alarm kimliğini tam bir kez kullan. İlk sıradaki en öncelikli. Her kayıt ±1 s, 192 kB. Her saniye 96 kB. Kesişen süreleri bir kez say. Kod bu sıraya göre kapasite kontrolü yapacak. Talepteki bir prosedürün tanımı sağlanmamışsa tahmin etme. İstek belirsizse veya kural tanımı eksikse order alanını boş bırak ve reason içinde belirt. Sadece JSON döndür. order alanı yalnızca alarm harflerini içeren bitişik metin, reason alanı tek cümle Türkçe gerekçedir.\nÖlçüm bütçesi '+cap+' bayt.\n'+info+(withDocs?'\nİlgili örnek kurallar\n'+retrieve(note).map(d=>d.join(' ')).join('\n'):'')+'\nOperatör talebi\n'+note;
  }
  function parse(raw,events){
    const obj=JSON.parse(raw.trim().replace(/^```(json)?/i,'').replace(/```$/,''));
    if(!obj || typeof obj!=='object')throw Error('Yanıt biçimi geçersiz.');
    const order=(Array.isArray(obj.order)?obj.order.join(''):String(obj.order||'')).replace(/[\s,]/g,'').toUpperCase();
    if(!order)throw Error('Model sıralama vermedi. '+(typeof obj.reason==='string'?obj.reason.slice(0,180):'Talebi netleştirin.'));
    if(!check(order,events))throw Error('Model geçersiz bir sıralama verdi. Her alarm bir kez yer almalı.');
    return {order,why:typeof obj.reason==='string'?obj.reason.slice(0,410):'Gerekçe verilmedi.'};
  }
  function pack(data,selection){
    const chronological=[...selection.events].sort((a,b)=>a.k-b.k);
    const spans=blocks(chronological,selection.privateCopy);
    const bytes=new Uint8Array(selection.bytes);
    const source=new Uint8Array(data.x.buffer);
    let offset=0;
    for(const span of spans){
      span.offset=offset;const part=source.subarray(span.lo*8,span.hi*8);
      bytes.set(part,offset);offset+=part.length;
    }
    if(offset!==bytes.length)throw Error('Boyut uyuşmazlığı');
    const meta=chronological.map((e,i)=>{
      const b=selection.privateCopy?spans[i]:spans.find(s=>s.lo<=e.lo&&s.hi>=e.hi);
      const offset_B=b.offset+(e.lo-b.lo)*8;
      const part=bytes.subarray(offset_B,offset_B+(e.hi-e.lo)*8);
      if(part.length!==2*rate*8||!part.every((val,k)=>source[e.lo*8+k]===val))throw Error('Geri okuma uyuşmazlığı');
      return {id:e.id,start:e.lo,stop:e.hi,index:e.k,offset_B,score:round(e.score,6)};
    });
    return {bytes,meta};
  }
  // Closed set of procedure templates. Never reads the evaluation labels.
  function rulePlan(events,cap,code){
    const before=events.filter(e=>e.t<7.4).at(-1),after=events.find(e=>e.t>7.4);
    const focus=code==='SK-3'?events.slice(-2):code==='YG-1'?[before,after]:
      ['YG-2','Direct'].includes(code)?[events[0],after]:[];
    if(focus.length!==2||focus.some(x=>!x)||focus[0]===focus[1])return null;
    const chosen=[],trace=[];
    let bytes=0;
    while(true){
      const options=events.filter(e=>!chosen.includes(e)).map(e=>({
        e,priority:Number(focus.includes(e)),delta:cost([...chosen,e])-bytes
      })).filter(o=>o.delta+bytes<=cap);
      if(!options.length)break;
      options.sort((a,b)=>b.priority-a.priority||a.delta-b.delta||a.e.k-b.e.k||a.e.id.localeCompare(b.e.id));
      const {e,priority,delta}=options[0];
      chosen.push(e);bytes+=delta;trace.push({id:e.id,priority,delta,bytes});
    }
    return {events:chosen,bytes,trace,privateCopy:false};
  }
  return {rulePlan,rate,duration,size,blocks,optimal,make,features,score,detect,cost,pick,maximum,check,ids,retrieve,prompt,parse,pack,docs,round};
})();
if(typeof module!=='undefined')module.exports=Engine;
