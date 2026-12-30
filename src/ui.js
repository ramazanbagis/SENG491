'use strict';
const E=Engine,$=id=>document.getElementById(id),$$=q=>[...document.querySelectorAll(q)];
const n=(v,d=0)=>v.toLocaleString('tr-TR',{maximumFractionDigits:d}),kb=b=>n(b/1000,3)+' kB',time=t=>n(t,4)+' s',pct=(x,y)=>y?'%'+n(100*x/y,1):'—';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const letters=s=>[...s].join(', ')||'—', sorted=p=>[...E.ids(p.events)].sort().join('');
const paths={book:'M12 6Q7 2 2 5v14q5-3 10 1 5-4 10-1V5q-5-3-10 1v14',reset:'M4 10a8 8 0 1 1 2 8 M4 4v6h6',database:'M4 6a8 3 0 1 0 16 0a8 3 0 1 0-16 0M4 6v12a8 3 0 0 0 16 0V6M4 12a8 3 0 0 0 16 0',down:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',x:'M6 6l12 12M6 18L18 6',play:'M6 4l13 8-13 8z',pause:'M8 5v14 M16 5v14',right:'M4 12h16m-6-6 6 6-6 6',left:'M20 12H4m6-6-6 6 6 6',check:'M4 12l5 5L20 6',hint:'M21 12a9 9 0 1 0-18 0 9 9 0 1 0 18 0M12 11v5m0-9v.5',next:'M9 6l6 6-6 6',repeat:'M3 7h14l-3-3m3 3-3 3m7 7H7l3-3m-3 3 3 3'};
const icon=(key,size=17)=>'<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[key]+'"/></svg>';
$$('[data-icon]').forEach(e=>e.outerHTML=icon(e.dataset.icon));
const btn=(key,label,cls='',extra='')=>'<button class="'+cls+'" data-do="'+key+'" '+extra+'>'+label+'</button>';
const explain=body=>'<div class="explain">'+icon('hint',19)+'<p>'+body+'</p></div>';
const table=(names,rows)=>'<div class="scroll"><table><thead><tr>'+names.map(t=>'<th>'+t+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
const kpi=(head,number,txt)=>'<div class="kpi"><small>'+head+'</small><b>'+number+'</b><div class="mini">'+txt+'</div></div>';
const rail=(v,color,delay=0)=>'<div class="rail"><i style="width:'+Math.max(0,Math.min(100,v))+'%;--fill:'+color+';animation-delay:'+delay+'ms"></i></div>';
const line=(title,text,percent,color,delay=0)=>'<div class="bigline"><span>'+title+'</span>'+rail(percent,color,delay)+'<b>'+text+'</b></div>';
function dialog(title,html,wide=false){
 $('dt').textContent=title;$('modal').classList.toggle('wide',wide);$('db').innerHTML=html;
 if(!$('modal').open)$('modal').showModal();$('modal').scrollTop=0;
}
function closeDialog(){if($('modal').open)$('modal').close();}
let noticeTimer;
function msg(s){clearTimeout(noticeTimer);$('notice').textContent=s;$('notice').hidden=false;noticeTimer=setTimeout(()=>$('notice').hidden=true,3100);}
function save(name,content,type='text/csv;charset=utf-8'){
 const url=URL.createObjectURL(new Blob([content],{type})),anchor=document.createElement('a');anchor.href=url;anchor.download=name;document.body.appendChild(anchor);anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),8000);
}
function csv(tag,lines){save('Vibra08_'+data.kind+'_'+tag+'.csv','\uFEFF'+lines.map(r=>r.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(';')).join('\r\n'));}
const fixedScenes=[
 ['YG-2','İlk alarm ve yük artışının sonrası','Kayıt başladıktan 7,4 saniye sonra yük arttı. YG-2 prosedüründeki kayıtları gönder.'],
 ['YG-1','Yük artışının iki yanı','Kayıt başladıktan 7,4 saniye sonra yük değişti. YG-1 prosedürüne göre kayıtları seç.'],
 ['SK-3','En yeni iki alarm','Son kontrol için SK-3 prosedürünü uygula.'],
 ['Direct','Açık talep','İlk alarmı ve 7,4 saniyeden sonraki ilk alarmı gönder.']
];
const labels=[['Signal','Alarmları bul'],['Shared Storage','Ortak ölçümü gör'],['RAG','Talebi yorumla'],['Comparison','Yöntemleri kıyasla'],['Results','Sonucu açıkla']];
const methods={
 rule:['Rule + Cost','LLM kullanılmaz. Hazır talebin zaman kuralını uygular. Sığanlar arasında önce istenen kayıt, sonra en az ek bayt, eşitlikte en erken alarm seçilir. Her adımda maliyet yeniden hesaplanır.','#bd5b16'],
 fifo:['Separate FIFO','En eski alarmdan başlar. Her kayıt ayrı 192 kB tutar. Sıradaki kayıt sığmadığında durur.','#8f9eb5'],
 shared:['Shared FIFO','Aynı zaman sırasını izler. Aynı ölçümü yalnızca bir kez sayar. İlk sığmayan kayıtta durur.','#6f98e6'],
 max:['Max Records','Sınıra sığan en fazla tam kaydı seçer. Eşitlikte daha az veri kullanan, sonra daha erken olan listeyi alır. Operatör isteğini kullanmaz.','#2656e1'],
 target:['Target First','Doğru hedefler önceden verilir. Önce hedefleri, sonra tam kayıt sayısını artırır. Eşitlikte daha az veri kullanan, sonra daha erken olan listeyi alır. Bu bir kıyas noktasıdır.','#0d9078'],
 ml:['ML Score','En yüksek model skorundan başlar. Sığmayan kaydı atlar. Skor fiziksel arızanın şiddetini göstermez.','#ab78c1'],
 manual:['Manual','Elle işaretlenen kayıtların ortak ölçümleri yalnızca bir kez sayılır.','#356184'],
 off:['Qwen · RAG Off','Dil modeline yalnızca talep ve oturum özeti gider. Verilen sırayla sığan kayıtlar seçilir.','#9c73d9'],
 on:['Qwen · RAG On','Aynı talebe bulunan belge parçaları eklenir. Verilen sırayla sığan kayıtlar seçilir.','#794bba']
};
let data,a,ids,targets,note,code,cap=576000,pair=['B','C'],stage=0,metric='count',plans={},runs={},errors={},model='qwen3:1.7b',rev=0,busy=false;
let seconds=0,frame=0,tour=false,turnTimeout,activeQuery=null;
let chartTimers=[];
const local=location.protocol==='http:'&&location.hostname==='127.0.0.1';
const hits=p=>p.events.filter(x=>targets.includes(x.id)).length;
const method=k=>runs[k]?.manual?'Manual · RAG '+(k==='on'?'On':'Off'):methods[k][0];
const figures=p=>p.events.length+' kayıt · '+hits(p)+'/'+targets.length+' hedef · '+kb(p.bytes);
function badges(p){
 const s=sorted(p);
 return '<span class="chips">'+[...ids].map(id=>{
 const selected=s.includes(id),hit=targets.includes(id);
 return '<span class="chip '+(hit?(selected?'match':'missed'):(selected?'':'neutral'))+'" title="'+id+(hit?' • hedef':'')+(selected?' • seçildi':' • dışarıda')+'">'+id+'</span>';
 }).join('')+'</span>';
}
function invalidate(){rev++;activeQuery?.abort();activeQuery=null;busy=false;runs={};errors={};}
function task(i){
 invalidate();if(!a.length){code='';targets='';note='';return;}
 const after=a.find(x=>x.t>7.4),before=a.filter(x=>x.t<7.4).at(-1);
 code=fixedScenes[i][0];note=fixedScenes[i][2];
 targets=i===2?ids.slice(-2):(i===1?before.id:ids[0])+after.id;
}
function load(){
 data=E.make($('scene').value);a=data.events;ids=E.ids(a);seconds=0;pair=['B','C'];cap=576000;metric='count';task(0);
 $('explainSet').textContent=data.kind==='fixture'?'8 sabit alarm. Aynı örnekle yöntemleri kıyaslayın.':data.kind==='ml'?'Yapay darbeleri model tespit eder.':'Darbesiz sinyalde modeli deneyin.';
 go(0);
}
function recalc(){
 plans={};if(!a.length)return;
 plans.fifo=E.pick(a,cap,ids,true,true);plans.shared=E.pick(a,cap,ids,false,true);
 if(data.kind==='ml')plans.ml=E.pick(a,cap,E.ids([...a].sort((u,v)=>v.score-u.score)));
 const rp=E.rulePlan(a,cap,code);if(rp)plans.rule=rp;
 plans.max=E.maximum(a,cap);plans.target=E.optimal(a,cap,targets);
 for(const k of ['off','on'])if(runs[k])plans[k]=E.pick(a,cap,runs[k].order);
}
function updateTour(){
 clearTimeout(turnTimeout);chartTimers.forEach(clearTimeout);chartTimers=[];$('tour').classList.toggle('active',tour);
 $('tour').innerHTML=tour?icon('pause')+'Sunumu durdur':icon('play')+'Sunumu oynat';
 const l=$('tourLine');l.hidden=!tour;l.style.animation='none';
 if(!tour)return;
 const delay=[12750,9800,12400,15800,11000][stage];
 if(stage===3){
  metric='count';bars();
  for(const [next,ms] of [['hit',4900],['cost',10200]])chartTimers.push(setTimeout(()=>{if(tour&&stage===3){metric=next;bars();}},ms));
 }
 void l.offsetWidth;l.style.animation='grow '+delay+'ms linear both';
 turnTimeout=setTimeout(()=>{if(!tour)return;if(stage===4){tour=false;updateTour();}else go(stage+1);},delay);
}
function stopTour(){if(tour){tour=false;updateTour();pause();}}
function go(index,scroll=true){
 pause();closeDialog();stage=Math.max(0,Math.min(4,index));recalc();
 $('position').textContent=(stage+1)+' / 5';$('progress').style.width=20*(stage+1)+'%';
 $('steps').innerHTML=labels.map(([x,y],i)=>btn('go','<span class="num">'+(i<stage?icon('check',15):'0'+(i+1))+'</span><span><b>'+x+'</b><small>'+y+'</small></span>','step '+(i===stage?'active':i<stage?'done':''),'data-i="'+i+'" aria-label="'+(i+1)+' '+x+' '+y+'" '+(i===stage?'aria-current="step"':''))).join('');
 $('chapter').textContent='ADIM 0'+(stage+1)+'  /  '+labels[stage][0].toUpperCase();
 $('back').innerHTML=icon('left')+'Geri';$('back').disabled=!stage;
 $('next').innerHTML=['Ortak ölçümleri gör','Operatör talebine geç','Yöntemleri karşılaştır','Sonucu incele','Yeniden başla'][stage]+icon(stage===4?'reset':'right');
 if(!a.length)$('next').innerHTML='Darbeli sinyali dene '+icon('right');
 const box=$('stage');box.classList.remove('enter');
 if(!a.length&&stage>0){
   heading('Bu sinyalde aktarılacak alarm yok.','Model 561 pencereyi taradı. Üç yüksek skor art arda gelmediği için kayıt oluşmadı.');
   box.innerHTML='<div class="panel pad"><h2>Normal Signal</h2><p>Boş kayıt listesinden tasarruf yüzdesi veya kazanan yöntem hesaplamıyoruz. Darbeli sinyalde aynı modeli deneyebilirsiniz.</p></div>';
 }else [signal,storage,rag,comparison,results][stage]();
 void box.offsetWidth;box.classList.add('enter');if(scroll)window.scrollTo(0,0);updateTour();
}
function heading(t,s){$('title').textContent=t;$('intro').textContent=s;}
function signal(){
 const fixed=data.kind==='fixture';
 heading(fixed?'Sekiz alarmın hangilerini gönderelim?':a.length?'Model hangi titreşimleri işaretledi?':'Model normal sinyalde alarm verecek mi?',fixed?
 'Tek bir motora ait 12 saniyelik örneği izleyin. Her alarmın öncesini ve sonrasını incelemek istiyoruz ve bu turda '+kb(cap)+' veri taşıyabiliyoruz.':
 'Aynı yapay motor sinyalini 512 ölçümlük pencerelerle tarıyoruz. Model üst üste üç yüksek skor gördüğünde tek bir alarm üretiyor.');
 $('stage').innerHTML='<div class="spectrum"><div class="row"><h2>Vibration Signal</h2><div class="chartKey"><span class="dim">12 kHz</span><b id="clock">0 s</b>'+btn('play',icon('play',14)+'Oynat','dark','id="play"')+'</div></div>'+
 '<div class="chart"><canvas id="wave" aria-label="Zaman ve bağıl titreşim genliği"></canvas><div id="markers"></div><div id="cursor"></div></div>'+
 '<div class="row wavefoot"><div class="keys"><span class="legend">Amplitude</span><span class="legend impulse">Peak</span><span class="legend point">Alarm</span></div>'+btn('raw','Raw Data '+icon('next',14),'link')+'</div></div>'+
 '<div class="panel kpis space">'+kpi('Samples','144.000','12.000 ölçüm/s')+kpi('Alarms',a.length,fixed?'Sabit alarm anları':'ML tetikleri')+kpi('Record Size','192 kB','2 s × 12 kHz × 8 B')+'</div>'+
 explain(!a.length?'Bu deneyde alarm yok. Darbeli sinyalde aynı modelin ne bulacağını aşağıdaki düğmeyle görebilirsiniz.':
 '<b>Bir alarm harfine tıklayın.</b> İşaretli anın 1 saniye öncesi ve 1 saniye sonrası birlikte bir <b>Record</b> oluşturur. '+(fixed?'Burada alarm zamanları sabit. Modeli denemek için Dataset menüsünden ML seçin.':'Bu model yalnızca yapay örneklerle eğitildi. Skor, arızanın şiddetini göstermez.'))+
 '<details><summary>Veri nereden geliyor? ML nasıl çalışıyor?</summary><p>Bu ölçümler tarayıcıda sabit bir başlangıç değeriyle üretiliyor. Gerçek makineye bağlı değiliz. Logistic Regression, 300 yapay örnekten öğrenir. Her 256 ölçümde son 512 ölçümün RMS, Crest Factor ve Kurtosis değerlerini kullanır. Eşik 0,80. Beş düşük skor yeni alarma izin verir. S542’de kıyaslama için önceden belirlenmiş zamanlar kullanılır.</p></details>';
 requestAnimationFrame(()=>{if(stage!==0)return;plot();if(tour)startPlayer();});
}
function draw(canvas,start,end,detail){
  if(!canvas||!canvas.isConnected)return;
  let w=canvas.clientWidth,h=canvas.clientHeight;if(w<100||h<40)return;
  const dpr=Math.min(window.devicePixelRatio||1,2);
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
  const ctx=canvas.getContext('2d');ctx.scale(dpr,dpr);
  let left=36,right=w-10,top=26,bottom=h-24,mid=(top+bottom)/2,range=(bottom-top)/2;
  const xx=t=>left+(right-left)*(t-start)/(end-start);
  const low=Math.round(start*E.rate),hi=Math.round(end*E.rate);
  let max=0;for(let i=low;i<hi;i++)max=Math.max(max,Math.abs(data.x[i]));
  max=Math.max(1,Math.ceil(max*2)/2);
  const yy=y=>mid-range*y/max;
  function line(x,y,a,b,color,dashes=[]){ctx.strokeStyle=color;ctx.setLineDash(dashes);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.stroke();}
  ctx.font='10px ui-monospace,Menlo,monospace';ctx.textBaseline='middle';
  for(let i=-2;i<=2;i++){
    const y=yy(i*max/2);
    line(left,y,right,y,i===0?'#52708f':'#2b4260');
    ctx.textAlign='right';ctx.fillStyle='#a3bddb';ctx.fillText((i*max/2).toLocaleString('tr-TR'),left-8,y);
  }
  let ticks=detail?4:w<510?6:12;
  for(let j=0;j<=ticks;j++){
    let t=start+(end-start)*j/ticks,x=xx(t);
    line(x,top,x,bottom,'#253d59');ctx.textAlign=j===ticks?'right':'center';
    ctx.fillText(detail?n(t,2):String(j*12/ticks),x,bottom+14);
  }
  const show=detail?[detail]:a;
  for(const e of show){
    let x=xx(e.t);
    let grad=ctx.createLinearGradient(x-12,0,x+12,0);
    grad.addColorStop(0,'#eca06200');grad.addColorStop(.5,'#eca06215');grad.addColorStop(1,'#eca06200');
    ctx.fillStyle=grad;ctx.fillRect(x-12,top,24,bottom-top);
    line(x,top-4,x,bottom,'#e59d62a6',[3,4]);
  }
  if(detail){ctx.fillStyle='#ffc28c';ctx.textAlign='center';ctx.fillText('Alarm '+detail.id,xx(detail.t),10);}
  ctx.setLineDash([]);ctx.lineWidth=1/dpr;
  const count=Math.floor((right-left)*dpr);
  for(let j=0;j<count;j++){
    let a=low+Math.floor(j*(hi-low)/count),b=low+Math.floor((j+1)*(hi-low)/count);
    let mn=Infinity,mx=-Infinity;for(let k=a;k<b;k++){mn=Math.min(mn,data.x[k]);mx=Math.max(mx,data.x[k]);}
    const x=left+j/dpr;
    ctx.fillStyle=Math.max(Math.abs(mn),Math.abs(mx))>.395?'#ffad68':'#54dfcf';
    ctx.fillRect(x,yy(mx),1/dpr+.15,Math.max(.8,(mx-mn)*range/max));
  }
}
function plot(){
 const canvas=$('wave');if(!canvas)return;draw(canvas,0,12,null);
 $('markers').innerHTML=a.map((e,i)=>btn('event',e.id,'pin','data-id="'+e.id+'" title="'+time(e.t)+'" style="left:'+e.t/12*100+'%;top:'+(canvas.clientWidth<597&&i>0&&e.t-a[i-1].t<.75?'24':'0')+'px"')).join('');
 canvas.onclick=ev=>{stopTour();pause();const b=canvas.getBoundingClientRect();seek(Math.max(0,Math.min(12,(ev.clientX-b.left-36)*12/(b.width-46))));rawTable(Math.min(E.size-1,Math.floor(seconds*E.rate)));};
 seek(seconds);
}
function seek(t){seconds=t;if(!$('wave'))return;$('clock').textContent=n(t,2)+' s';$('cursor').style.left=36+($('wave').clientWidth-46)*t/12+'px';$('cursor').style.display=t?'block':'none';$$('.pin').forEach((el,i)=>el.classList.toggle('active',Math.abs(a[i].t-t)<.2));}
function pause(){if(frame)cancelAnimationFrame(frame);frame=0;if($('play'))$('play').innerHTML=icon('play',14)+'Oynat';}
function startPlayer(){if(frame||!$('wave'))return;if(seconds>=12)seconds=0;const base=performance.now()-seconds*1000;
 $('play').innerHTML=icon('pause',14)+'Duraklat';const tick=t=>{seek(Math.min(12,Math.max(0,t-base)/1000));if(seconds>=12)pause();else frame=requestAnimationFrame(tick);};frame=requestAnimationFrame(tick);}
window.addEventListener('resize',plot);
function rawTable(i=0){
 pause();
 dialog('Raw Data · '+(data.kind==='fixture'?'S542':data.kind==='ml'?'Impulse Signal':'Normal Signal'),
 '<p>Tek kanallı yapay sinyal. Her satır bir ölçümdür. Zamanı bulmak için örnek numarasını 12.000’e böleriz.</p>'+
 '<div class="row">'+btn('fullcsv',icon('down')+'144.000 ölçümü indir','primary')+btn('eventcsv','Alarm listesini indir','',!a.length?'disabled':'')+'</div>'+
 '<div class="row space"><label>Sample Index &nbsp;<input id="ix" type="number" min="0" max="143999" value="'+i+'"></label><div>'+btn('prevRows','←')+' '+btn('moreRows','→')+'</div></div><div id="samples" class="space"></div><h3>Alarm Records</h3>'+
 table(['ID','Time (s)','Window (s)','RMS','ML Score'],a.map(e=>[btn('event',e.id,'link','data-id="'+e.id+'"'),n(e.t,4),n(e.t-1,4)+' – '+n(e.t+1,4),n(e.rms,4),n(e.score,5)])),true);
 $('ix').onchange=refreshSamples;refreshSamples();
}
function refreshSamples(){
 const x=Math.min(E.size-1,Math.max(0,Math.floor(+$('ix').value||0)));$('ix').value=x;
 $('samples').innerHTML=table(['Sample Index','Time (s)','Amplitude'],Array.from({length:Math.min(7,E.size-x)},(_,i)=>[x+i,((x+i)/E.rate).toFixed(7),data.x[x+i].toFixed(8)]));
}
function rawCSV(e){
 const lo=e?e.lo:0,hi=e?e.hi:E.size,lines=['\uFEFFindex;seconds;value'];
 for(let i=lo;i<hi;i++)lines.push(i+';'+(i/E.rate).toFixed(8)+';'+data.x[i]);
 save('Vibra08_'+data.kind+'_'+(e?e.id:'raw')+'.csv',lines.join('\r\n'));
}
function eventDetails(id){
 pause();const e=a.find(x=>x.id===id);if(!e)return;
 seek(e.t);
 dialog('Alarm '+id+' · '+time(e.t),'<p>Bu kayıt '+time(e.t-1)+' ile '+time(e.t+1)+' arasındaki 24.000 ölçümü saklar.</p><div class="spectrum"><canvas id="detail"></canvas></div>'+
 '<p>RMS '+n(e.rms,4)+' · ML Score '+n(e.score,5)+' · 192 kB</p><p>'+(data.kind==='fixture'?'Alarm zamanı bu senaryoda önceden tanımlandı.':'Alarmı model tetikledi.')+'</p>'+
 '<div class="row">'+btn('at','Ölçümleri incele','primary','data-id="'+id+'"')+btn('partcsv','2 saniyeyi indir','','data-id="'+id+'"')+'</div>');
 const chart=$('detail');requestAnimationFrame(()=>draw(chart,e.t-1,e.t+1,e));
}
function storage(){
 heading('İki alarm aynı ölçümü kullanırsa ne olur?','Her iki kaydın ortak bölümünü bir kez yazıyoruz. Alarm kimlikleri ayrı kalıyor. İki farklı harf seçip yeşil bölümün nasıl değiştiğini izleyin.');
 const opts=pair.map((c,i)=>'<select aria-label="Alarm '+(i+1)+'" id="pair'+i+'">'+a.map(e=>'<option '+(e.id===c?'selected':'')+' value="'+e.id+'">Alarm '+e.id+'</option>').join('')+'</select>').join(' ');
 $('stage').innerHTML='<section class="panel pad"><div class="row"><h2>Record Overlap</h2><div>'+opts+'</div></div>'+
 '<div class="keys" style="margin-top:12px"><span><i></i>Tek kayda ait</span><span><i class="green"></i>Ortak bölüm</span>'+btn('replay',icon('repeat',14)+'Tekrar oynat','link')+'</div><div id="tracks"></div></section><div id="saving"></div>';
 for(const i of [0,1])$('pair'+i).onchange=()=>{stopTour();const old=pair[i];pair[i]=$('pair'+i).value;if(pair[i]===pair[1-i]){$('pair'+(1-i)).value=old;pair[1-i]=old;}tapes();};
 tapes();
}
function tapes(){
 const selection=a.filter(e=>pair.includes(e.id)),[x,y]=selection;
 const lo=x.lo,hi=y.hi,total=E.cost(selection),diff=384000-total;
 const block=(i,j,green=false)=>'<i class="'+(green?'share':'')+'" style="left:'+100*(i-lo)/(hi-lo)+'%;width:'+100*(j-i)/(hi-lo)+'%"></i>';
 const share=diff?block(y.lo,x.hi,true):'';
 $('tracks').innerHTML=selection.map(e=>'<div class="tape"><div class="row"><b>'+e.id+' · '+time(e.t-1)+' – '+time(e.t+1)+'</b><span>192 kB</span></div><div class="track">'+block(e.lo,e.hi)+share+'</div></div>').join('')+
 '<div class="tape"><div class="row"><b>Shared Storage · Tek kopya</b><b class="mint">'+kb(total)+'</b></div><div class="track">'+E.blocks(selection).map(b=>block(b.lo,b.hi)).join('')+share+'</div></div>';
 const sep=E.cost(a,true),compact=E.cost(a);
 $('saving').innerHTML='<div class="panel space pad"><div class="row"><h2>Storage Savings · Bu iki kayıt</h2><span class="pill ok">'+pct(diff,384000)+' tasarruf</span></div>'+
 line('Separate', '384 kB',100,'#95a7c6',40)+line('Shared',kb(total),100*total/384000,'#0d9179',440)+
 '<p>'+(diff?'Ortak '+time(diff/96000)+' boyunca '+n(diff/8)+' ölçüm tekrar yazılmadı. Böylece '+kb(diff)+' kazanıldı.':'Bu kayıtlar kesişmiyor. Ortak saklamadan kazanç yok.')+'</p></div>'+
 explain('<b>Tüm arşivde</b> '+a.length+' alarm ayrı ayrı '+kb(sep)+', ortak saklandığında '+kb(compact)+' tutuyor. Toplam kazanç <b>'+pct(sep-compact,sep)+'</b>. Bu hesap, iki alarmın hesabından ayrı.');
}
function rag(){
 heading('Bakım ekibi hangi kayıtları istiyor?','RAG (Retrieval-Augmented Generation) önce ilgili belgeyi bulur, sonra soruyla birlikte Qwen’e verir. Aynı istek için iki model girdisini karşılaştırın.');
 const matches=E.retrieve(note),rule=matches.find(r=>r[0]===code),explicit=code==='Direct',custom=code==='Custom';
 $('stage').innerHTML='<section class="panel pad"><div class="row"><h2>Operator Request</h2>'+btn('choose','Talebi değiştir ▾','link')+'</div><div class="callout">“'+esc(note)+'”</div><p>Bu deney için yazılan örnek kuralları kullanıyoruz. İsterseniz “Talebi değiştir” ile açık bir istek deneyin.</p></section>'+
 '<div class="pair space"><div class="panel pad ragcol"><div class="raghead"><span class="pill">RAG Off</span><b>Belge eklenmedi</b></div><p>Qwen yalnızca operatör notunu ve alarm tablosunu görür.</p><div class="mutebox">'+(rule?'<b>'+rule[0]+' tanımı eksik.</b> Hangi alarmların istendiği tek başına bu koddan çıkarılamaz.':explicit?'İstenen zamanlar notta açıkça yazıyor. Bu soruda belge araması gerekmeyebilir.':'Kullanıcının notu, zamanlar ve skorlar var. Prosedür metni verilmez.')+'</div></div>'+
 '<div class="panel pad ragcol selected"><div class="raghead"><span class="pill ok">RAG On</span><b>Belge araması</b></div><p>Aynı girdiye ilgili kural parçaları eklenir.</p><div class="retrieved"><b>'+matches[0][0]+' · '+matches[0][1]+'</b><br>'+matches[0][2]+'</div></div></div>'+
 '<div class="panel space pad"><div class="row"><h2>Target Records</h2><div class="chips">'+[...targets].map(id=>btn('event',id+' · '+time(a.find(e=>e.id===id).t),'chipbtn wide selected','data-id="'+id+'"')).join('')+'</div></div>'+
 '<p style="margin-top:8px">'+(custom?'Hedefleri siz işaretlediniz.':code==='YG-1'?'Yük değişiminden hemen önceki ve hemen sonraki kayıtları zaman tablosundan bulduk.':code==='SK-3'?'Zaman tablosunun son iki satırı isteniyor.':'Zaman tablosunda '+targets[0]+' ilk alarm. '+targets[1]+', 7,4 saniyeden sonraki ilk alarm.')+' Bu harfler değerlendirme için saklanır. Qwen’e doğru cevap olarak gönderilmez.</p></div>'+
 explain('Hazır taleplerde <b>Rule + Cost</b> model kullanmadan çalışır. Comparison ekranında satıra basarak her adımın maliyetini inceleyin. Özel metinde bu yöntem devre dışıdır. '+btn('qtest','Qwen testini aç '+icon('next',13),'link'))+
 '<details><summary>Hangi kaynaklar bulundu? Retrieval nasıl çalışıyor?</summary><p>Önce prosedür kodu, sonra sözcük eşleşmesi aranır. Gerekirse temel seçim kuralları eklenir. Bu sürüm küçük, yerel bir metin araması kullanır.</p>'+matches.map(m=>'<p><b>'+m[0]+' · '+m[1]+'</b> '+m[2]+'</p>').join('')+'</details>';
}
function choose(){
 dialog('Operatör talebini değiştir',fixedScenes.map(([c,title,t],i)=>btn('preset','<b>'+c+' · '+title+'</b>'+t,'option','data-i="'+i+'"')).join('')+
 '<hr><h3>Custom Request</h3><p>Talebinizi yazın ve değerlendirmede doğru sayılacak alarmları seçin.</p><textarea id="custom" aria-label="Yeni talep" maxlength="300" rows="2"></textarea><div id="customIDs" class="chips">'+[...ids].map(c=>btn('mark',c,'chipbtn','data-id="'+c+'" aria-pressed="false"')).join('')+'</div><div class="space">'+btn('useCustom','Talebi uygula','primary')+'</div>');
}
const metrics={count:'Records',hit:'Target Hits',cost:'kB / Record',used:'Payload'};
const metricHelp={count:'Daha yüksek değer, aynı sınırda daha fazla tam kayıt demektir.',hit:'Yalnızca istenen alarm kimlikleri sayılır. Hedeflerin tümü seçilirse istek karşılanır.',cost:'Ölçüm baytlarını tam kayıt sayısına bölüyoruz. Kısa çubuk, kayıt başına daha az veri demektir.',used:'Çubuk, kullanılan veri miktarını gösterir. Bütçeyi doldurmak tek başına başarı değildir.'};
function comparison(){
 heading('Aynı sınırda hangi yöntem ne kazandırıyor?','Her yöntem aynı '+a.length+' alarmı ve aynı aktarım sınırını kullanıyor. İstenen kayıtlar '+letters(targets)+'. Bir ölçüt seçip çubukları karşılaştırın.');
 $('stage').innerHTML='<section class="panel budget"><div class="row"><h3>Transfer Budget &nbsp; <output id="budget"></output></h3><div class="chips">'+[192,384,576,768].map(v=>btn('budget',v+' kB','chipbtn wide','data-v="'+v+'"')).join('')+'</div></div><input aria-label="Transfer Budget (kB)" id="capacity" type="range" min="0" max="1536" step="24" value="'+cap/1000+'"><div class="tick"><span>0 kB</span><span>1.536 kB</span></div></section>'+
 '<section class="panel space"><div class="row barhead"><h2>Method Comparison</h2><div class="segments">'+Object.entries(metrics).map(([k,m])=>btn('metric',m,'','data-key="'+k+'"')).join('')+'</div></div><div id="bars"></div><div class="under" id="interpret"></div></section>'+
 '<div class="row space buttonrow"><div class="keys"><span><i class="green"></i>İstenen ve seçilen</span><span><i style="background:#a44015"></i>Eksik hedef</span></div>'+
 '<div>'+btn('manual','Elle seç','link')+' '+btn('qtest','Qwen testi','link')+' '+btn('csv','CSV '+icon('down',14),'link')+'</div></div>';
 $('capacity').oninput=()=>{stopTour();budget(+$('capacity').value*1000);};bars();
}
function budget(b){
 if(cap===b)return;
 const cleared=Object.keys(runs).length>0;cap=b;$('capacity').value=cap/1000;invalidate();recalc();bars();
 if(cleared)msg('Bütçe değişti. Yeni bir Qwen testi gerekir.');
}
function val(p){return metric==='count'?p.events.length:metric==='hit'?hits(p):metric==='used'?p.bytes/1000:p.events.length?p.bytes/1000/p.events.length:null;}
function bars(){
 $('budget').textContent=kb(cap);
 $$('[data-do=budget]').forEach(b=>b.classList.toggle('selected',+b.dataset.v===cap/1000));
 $$('[data-do=metric]').forEach(b=>{b.classList.toggle('selected',b.dataset.key===metric);b.setAttribute('aria-pressed',b.dataset.key===metric);});
 const entries=Object.entries(plans), vv=Object.values(plans).map(val).filter(v=>v!==null);
 const best=metric==='cost'?Math.min(...vv):Math.max(...vv);
 const max=metric==='count'?a.length:metric==='hit'?targets.length:metric==='cost'?192:cap/1000;
 const show=p=>val(p)===null?'—':n(val(p),2)+(metric==='hit'?' / '+targets.length:metric==='used'?' kB':'');
 const winners=entries.filter(([k,p])=>val(p)===best).map(([k])=>method(k));
 $('bars').innerHTML=entries.map(([k,p],i)=>btn('plan','<span><b>'+method(k)+'</b><span class="mini" style="display:block">'+kb(p.bytes)+'</span></span>'+
 rail(max&&val(p)!==null?100*val(p)/max:0,methods[k][2],i*85)+'<span class="unit">'+show(p)+'</span>'+badges(p)+icon('next',14),'mrow','data-key="'+k+'"')).join('');
 const summary=cap<192000?'Tek bir tam kayıt için en az 192 kB gerekir.':metric==='used'?'Bütçe '+kb(cap)+'.':metric==='hit'&&best===0?'Hiçbir yöntem hedef kaydı taşıyamadı.':(metric==='cost'?'En az veri':'En yüksek değer')+' · '+winners.join(' ve ')+' ('+n(best,2)+(metric==='cost'?' kB/kayıt':'')+').';
 $('interpret').innerHTML='<b>'+summary+'</b> '+metricHelp[metric]+'<p>Satıra tıklayarak hangi kayıtların neden seçildiğini görün. <b>Target First</b> hedefleri önceden bilen referanstır. '+(!plans.on&&!plans.off?'Henüz Qwen sonucu yok.':'Model veya elle girilen yanıtlar ayrı satırlarda gösterilir.')+'</p>';
}
function results(){
 const m=plans.max,r=plans.target,delta=m.events.length-r.events.length;
 const winner=Object.entries(plans).filter(([k,p])=>p.events.length).sort((x,y)=>x[1].bytes/x[1].events.length-y[1].bytes/y[1].events.length);
 const min=winner.length?winner[0][1].bytes/winner[0][1].events.length:0;
 const names=winner.filter(([k,p])=>p.bytes/p.events.length===min).map(([k])=>method(k)).join(' ve ');
 const conclusion=cap<192000?'Hiçbir tam kayıt sığmadı.':hits(r)<targets.length?'Tüm hedeflere yer açmak için en az '+kb(E.cost(a.filter(x=>targets.includes(x.id))))+' gerekir.':
 delta?'İsteği karşılamak için '+delta+' kayıt daha az gönderiyoruz.':hits(m)<hits(r)?'Aynı sayıda kayıtla daha fazla hedef seçebiliyoruz.':'En yüksek kayıt sayısında istek de karşılanıyor.';
 heading(conclusion,'Bu yorum seçtiğiniz '+kb(cap)+' bütçe ve '+letters(targets)+' hedefleri için geçerli. Farklı taleplerde sonuç değişebilir.');
 $('stage').innerHTML='<div class="verdict">'+[['Max Records',m],['Target First',r]].map(([title,p])=>'<div><h3>'+title+'</h3><div class="amount">'+p.events.length+' kayıt · '+hits(p)+'/'+targets.length+' hedef</div><p>'+letters(sorted(p))+' &nbsp; / &nbsp; '+kb(p.bytes)+'</p></div>').join('')+'</div>'+
 '<section class="panel pad space"><div class="row"><h2>Storage Savings</h2><span class="pill ok">'+pct(E.cost(a,true)-E.cost(a),E.cost(a,true))+' daha az</span></div>'+
 line('Separate',kb(E.cost(a,true)),100,'#90a3c3')+line('Shared',kb(E.cost(a)),E.cost(a)/E.cost(a,true)*100,'#0d9078',220)+
 '<p>Bütün alarm kayıtları için '+kb(E.cost(a,true)-E.cost(a))+' tekrar önlendi. Bu kazanç saklama biçiminden geliyor.</p></section>'+
 explain((min?'<b>Kayıt başına en az veri</b> · '+names+' ('+kb(min)+'). ':'')+'Target First doğru harfleri önceden biliyor. '+(runs.off&&runs.on?pairVerdict():'RAG katkısını ölçmek için aynı istekle iki model yanıtı gerekir.'))+
 '<div class="row space buttonrow">'+btn('qtest','RAG Off / On testi')+btn('csv',icon('down')+'Sonuçları indir')+btn('plan','Seçilen kayıtları incele','', 'data-key="target"')+'</div>';
}
function csvResults(){
 csv('results',[['Dataset','Budget_B','Targets','Method','Selected','Records','Hits','Target_count','Payload_B','Bytes_per_record','Unique_seconds','Model','RAG','Response_ms','Input_source'],
 ...Object.entries(plans).map(([k,p])=>[data.kind,cap,targets,method(k),sorted(p),p.events.length,hits(p),targets.length,p.bytes,p.events.length?p.bytes/p.events.length:'',E.cost(p.events)/(8*E.rate),runs[k]?.manual?'':runs[k]?.model||'',runs[k]?k:'',runs[k]?.elapsed??'',runs[k]?(runs[k].manual?'manual':'ollama'):'computed'])]);
}
function planDetail(k,p=plans[k]){
 const count=p.events.length,sep=E.cost(p.events,true),list=sorted(p);
 const ranking=runs[k]?.order||(['fifo','shared'].includes(k)?ids:k==='ml'?E.ids([...a].sort((x,y)=>y.score-x.score)):'');
 dialog(method(k),'<p>'+methods[k][1]+'</p>'+(ranking?'<p>Öncelik sırası &nbsp; <b>'+[...ranking].join(' › ')+'</b></p>':'')+
 (p.trace?.length?table(['Adım','Kural','Ek veri','Toplam'],p.trace.map(t=>[t.id,t.priority?'Öncelikli':'Diğer',kb(t.delta),kb(t.bytes)])):'')+
 '<div class="message">'+badges(p)+'<h3>'+figures(p)+'</h3><p>Seçilenler · '+letters(list)+'<br>Eksik hedefler · '+letters([...targets].filter(id=>!list.includes(id)))+'</p></div>'+
 table(['Metric','Value'],[['Separate Size',kb(sep)],['Saved Bytes',kb(sep-p.bytes)],['Payload',kb(p.bytes)],['Free Space',kb(cap-p.bytes)],['kB / Record',count?n(p.bytes/1000/count,2):'—'],['Unique Signal',time(E.cost(p.events)/(8*E.rate))]])+
 '<p>ZIP dosyasında yalnızca bu seçimin ölçümleri, kayıt dizini ve alarm özeti yer alır. Bütçe sadece samples.bin dosyası için geçerlidir. Hiçbir veri ağa gönderilmez.</p>'+
 btn('archive','Onayla ve ZIP indir','primary','id="download" '+(!count?'disabled':''))+'<p id="status"></p>');
 const b=$('download'),out=$('status');
 b.onclick=async()=>{
   b.disabled=true;
   try{const zip=await Archive.bundle(E,data,p,{method:method(k),budget_B:cap,targets,note,procedure:code,trace:p.trace||null,selection_order:E.ids(p.events),priority:ranking||null,model_response:runs[k]||null});
   save('Vibra08_'+k+'_'+cap/1000+'kB.zip',zip,'application/zip');out.textContent=count+' kayıt kaynağıyla birebir eşleşti. ZIP hazır.';}
   catch(err){out.textContent=err.message;}finally{b.disabled=false;}
 };
}
function manual(chosen=sorted(plans.target)){
 const pick=a.filter(e=>chosen.includes(e.id)),bytes=E.cost(pick);
 dialog('Manual Selection','<p>Seçilecek harflere tıklayın. Ortak ölçümler bir kez sayılır.</p><div class="chips">'+[...ids].map(id=>btn('toggleManual',id,'chipbtn '+(chosen.includes(id)?'selected':''),'data-id="'+id+'"')).join('')+'</div><h3>'+kb(bytes)+' / '+kb(cap)+'</h3><p>'+(bytes>cap?'Bütçe aşıldı. En az bir kaydı çıkarın.':pick.length+' tam kayıt seçildi.')+'</p><button id="review" class="primary" '+(bytes>cap||!pick.length?'disabled':'')+'>İncele</button>');
 $$('[data-do=toggleManual]').forEach(b=>b.onclick=()=>manual(chosen.includes(b.dataset.id)?chosen.replace(b.dataset.id,''):chosen+b.dataset.id));
 $('review').onclick=()=>planDetail('manual',{events:pick,bytes,privateCopy:false});
}
function pairVerdict(){
 if(!runs.on||!runs.off)return 'İki geçerli sıralama olmadan başarı farkı hesaplanamaz.';
 const u=hits(plans.off),v=hits(plans.on);
 return (runs.on.manual||runs.off.manual?'Elle girilmiş yanıt içeriyor. ':'')+'RAG Off '+u+'/'+targets.length+', RAG On '+v+'/'+targets.length+' hedef taşıdı. '+(u===v?'Bu örnekte hedef sayısı değişmedi.':'Bu örnekte '+Math.abs(v-u)+' hedef '+(v>u?'fazla':'az')+' taşındı.')+' Tek örnek genel başarıyı göstermez.';
}
function qtest(){
 dialog('Qwen · RAG Off / On','<p>İki koşulda talep, alarmlar, model ve '+kb(cap)+' sınırı aynı kalır. Yalnızca <b>RAG On</b> girdisine ilgili kural metinlerini ekleriz.</p><div class="message">'+esc(note)+'</div>'+
 '<div class="row"><select id="model" aria-label="Model"><option value="qwen3:1.7b">Qwen3 · 1.7B</option><option value="qwen3:0.6b">Qwen3 · 0.6B</option></select>'+btn('run','İki koşulu çalıştır','primary','id="run"')+'</div>'+
 '<p>'+(local?'Yerel Ollama bağlantısı kullanılır. Yanıtlar yalnız bu oturumda tutulur.':'Çevrimdışı HTML açık. Belge araması ve kıyaslama burada çalışır. Canlı Qwen için paket içindeki Baslat.command dosyasını açın veya kendi modelinizin yanıtlarını aşağıya yapıştırın.')+'</p>'+
 '<div class="pair space">'+['off','on'].map(k=>'<div class="panel pad"><h2>RAG '+(k==='off'?'Off':'On')+'</h2><div id="res'+k+'"></div><details><summary>Model girdisini aç</summary><pre id="prompt'+k+'">'+esc(E.prompt(data,cap,note,k==='on'))+'</pre>'+btn('copy','Girdiyi kopyala','ghost','data-key="'+k+'"')+'</details>'+
 '<details><summary>Yanıtı elle gir</summary><p>Modelden gelen JSON metnini yapıştırın. Yalnızca geçerli ve tam sıralamalar kabul edilir.</p><textarea maxlength="2600" aria-label="Model yanıtı '+k+'" id="answer'+k+'"></textarea>'+btn('verify','Doğrula','ghost','data-key="'+k+'"')+'</details></div>').join('')+'</div>'+
 '<div class="message" id="qresult"></div><div class="row">'+btn('go','Karşılaştırma grafiğini aç','primary','data-i="3"')+btn('choose','Talebi değiştir','link')+'</div>',true);
 $('model').value=model;$('model').onchange=()=>{model=$('model').value;invalidate();recalc();refreshCurrent();showQ();};showQ();
}
function refreshCurrent(){
 if(stage===3)bars();if(stage===4)results();
}
function showQ(){
 if(!$('reson'))return;
 $('run').disabled=!local||busy;$('model').disabled=busy;$('run').textContent=busy?'Yanıt bekleniyor…':'İki koşulu çalıştır';
 $$('[data-do=verify]').forEach(b=>b.disabled=busy);
 for(const k of ['off','on']){
  const r=runs[k];
  $('res'+k).innerHTML=r?'<p>'+esc(r.manual?'Manual JSON':r.model+' · '+n(r.elapsed/1000,2)+' s')+'</p><b>'+[...r.order].join(' › ')+'</b><p>'+esc(r.why)+'</p>'+badges(plans[k])+'<p>'+figures(plans[k])+'</p>':errors[k]?'<p class="error">'+esc(errors[k])+'</p>':'<p>Henüz yanıt yok.</p>';
 }
 $('qresult').textContent=pairVerdict();
}
function accept(k,raw,manual,elapsed=null){
 delete runs[k];delete errors[k];
 try{
   const answer=E.parse(raw,a);runs[k]={...answer,model:manual?null:model,manual,elapsed,rule_ids:k==='on'?E.retrieve(note).map(x=>x[0]):[]};
 }catch(e){errors[k]=e instanceof SyntaxError?'Geçerli bir JSON yanıtı bekleniyor.':e.message;}
 recalc();refreshCurrent();showQ();
}
async function runBoth(){
 if(!local||busy||!a.length)return;
 invalidate();busy=true;recalc();refreshCurrent();showQ();const cycle=rev;
 for(const k of ['off','on']){
   const controller=new AbortController();activeQuery=controller;
   const tm=setTimeout(()=>controller.abort(),62000),begin=performance.now();
   try{
     const req=await fetch('/rank',{method:'POST',headers:{'Content-Type':'application/json','X-Vibra':'local'},body:JSON.stringify({model,prompt:E.prompt(data,cap,note,k==='on')}),signal:controller.signal});
     const result=await req.json();if(cycle!==rev)return;
     if(!req.ok||!result.output)throw Error(result.error||'Model yanıtı yok.');
     accept(k,result.output,false,Math.round(performance.now()-begin));
   }catch(e){if(cycle!==rev)return;errors[k]=e.name==='AbortError'?'Süre doldu.':e.message;showQ();}
   finally{clearTimeout(tm);}
 }
 if(cycle===rev){busy=false;activeQuery=null;showQ();refreshCurrent();}
}
function glossary(){
 dialog('Terimler',[
 ['Signal / Sample','Signal, titreşimin zaman içindeki değişimi. Sample, tek bir ölçüm. Bu örnekte saniyede 12.000 ölçüm var.'],
 ['Alarm / Record','Alarm, incelenecek anı işaretler. Record, o anın 1 saniye öncesi ve 1 saniye sonrasına ait 24.000 ölçümdür. İki alarm aynı fiziksel olaya ait olabilir.'],
 ['Shared Storage','İki kaydın aynı kanala ve örnek numarasına ait ölçümleri bir kez saklanır. Sayısal değerlerin aynı olması tek başına yeterli değildir.'],
 ['Transfer Budget / Payload','Bu turda taşınabilecek ölçüm miktarı ve gerçekten seçilen miktar. 1 kB = 1.000 bayt. Dosya dizini dahil değildir.'],
 ['FIFO · First In, First Out','Kayıtları en eskiden başlayarak ele alır. Bu deneyde sıradaki sığmazsa durur.'],
 ['Records / Target Hits','Records taşınan tam kayıt sayısıdır. Target Hits, istenen kayıtların kaçının listede yer aldığını gösterir.'],
 ['ML · Machine Learning','Bu deneyde Logistic Regression yapay titreşim pencerelerini sınıflandırır. RMS genel düzeyi, Crest Factor göreli tepeyi, Kurtosis uç değerleri özetler.'],
 ['LLM · Large Language Model','Bu sürümde Qwen, Türkçe notu ve tabloyu okuyup alarm kimliklerini öncelik sırasına dizer. Uygulama sıraya göre sığanları alır, sığmayanı atlar.'],
 ['RAG · Retrieval-Augmented Generation','Önce ilgili metni buluruz. Ardından dil modeline bu metni ve soruyu birlikte veririz. Buradaki kurallar eğitim amaçlıdır.'],
 ['Target First','Hangi kayıtların istendiğini bilen kıyas yöntemidir. Dil modelinin başarısı olarak kullanılmaz.']
 ].map(([t,v])=>'<h3>'+t+'</h3><p>'+v+'</p>').join(''));
}
function newPreset(i){closeDialog();task(i);go(2);}
document.addEventListener('click',async ev=>{
 const b=ev.target.closest('button');if(!b||b.disabled||!b.dataset.do)return;
 const {do:action,id,key,i,v}=b.dataset;
 const wasPlaying=!!frame;if(action!=='tour')stopTour();
 switch(action){
 case 'tour':if(tour){stopTour();break;}if(!a.length){$('scene').value='fixture';load();}seconds=0;tour=true;go(0);break;
 case 'go':go(+i);break;
 case 'back':go(stage-1);break;
 case 'next':if(!a.length){$('scene').value='ml';load();}else if(stage===4){seconds=0;go(0);}else go(stage+1);break;
 case 'reset':$('scene').value='fixture';load();break;
 case 'close':closeDialog();break;
 case 'terms':glossary();break;
 case 'play':if(wasPlaying)pause();else startPlayer();break;
 case 'event':eventDetails(id);break;
 case 'raw':rawTable();break;
 case 'at':rawTable(a.find(e=>e.id===id).k);break;
 case 'fullcsv':rawCSV();break;
 case 'partcsv':rawCSV(a.find(e=>e.id===id));break;
 case 'eventcsv':csv('events',[['id','sample','time_s','first','end_exclusive','rms','ml_score'],...a.map(e=>[e.id,e.k,e.t,e.lo,e.hi,e.rms,e.score])]);break;
 case 'prevRows':case 'moreRows':$('ix').value=+$('ix').value+(action==='prevRows'?-7:7);refreshSamples();break;
 case 'replay':tapes();break;
 case 'choose':choose();break;
 case 'preset':newPreset(+i);break;
 case 'mark':b.setAttribute('aria-pressed',String(b.classList.toggle('selected')));break;
 case 'useCustom':{
   const txt=$('custom').value.trim(),sel=$$('#customIDs .selected').map(el=>el.dataset.id).join('');
   if(!txt||!sel){let warn=$('warn');if(!warn){warn=document.createElement('p');warn.id='warn';warn.className='error';$('db').appendChild(warn);}warn.textContent='Talep yazın ve en az bir hedef seçin.';break;}
   invalidate();note=txt;targets=sel;code='Custom';go(2);break;
 }
 case 'budget':budget(+v*1000);break;
 case 'metric':metric=key;bars();break;
 case 'plan':planDetail(key);break;
 case 'manual':manual();break;
 case 'csv':csvResults();break;
 case 'qtest':qtest();break;
 case 'run':runBoth();break;
 case 'verify':accept(key,$('answer'+key).value,true);break;
 case 'copy':{const p=$('prompt'+key);try{await navigator.clipboard.writeText(p.textContent);b.textContent='Kopyalandı';}catch{window.getSelection().selectAllChildren(p);b.textContent='Seçildi · Kopyalayın';}}break;
 }
});
$('scene').onchange=()=>{stopTour();load();};
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopTour();pause();}});
document.addEventListener('keydown',e=>{
 if($('modal').open||e.ctrlKey||e.metaKey||e.altKey||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
 if(e.key==='Escape'){stopTour();pause();}
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();stopTour();go(stage+(e.key==='ArrowRight'?1:-1));}
});
load();
