const E=require('../src/engine'),fs=require('node:fs'),dir=__dirname+'/../Ornek_veri/';
const d=E.make('fixture'),a=d.events,b=576000;
const lines=['index;seconds;value'];for(let j=0;j<d.x.length;j++)lines.push(j+';'+(j/E.rate).toFixed(8)+';'+d.x[j]);
fs.writeFileSync(dir+'S542_ham.csv','\uFEFF'+lines.join('\r\n'));
fs.writeFileSync(dir+'S542_alarmlar.csv','\uFEFFid;index;seconds;start_included;stop_excluded;rms;model_score\r\n'+a.map(x=>[x.id,x.k,x.t,x.lo,x.hi,x.rms,x.score].join(';')).join('\r\n'));
const plans=[['Separate FIFO',E.pick(a,b,E.ids(a),true,true)],['Shared FIFO',E.pick(a,b,E.ids(a),false,true)],['Rule + Cost',E.rulePlan(a,b,'YG-2')],['Max Records',E.maximum(a,b)],['Target First (reference)',E.optimal(a,b,'AG')]];
fs.writeFileSync(dir+'S542_sonuclar.csv','\uFEFFmethod;budget_B;targets;selected;target_hits;records;payload_B;bytes_per_record\r\n'+plans.map(([name,p])=>[name,b,'AG',E.ids(p.events),p.events.filter(x=>'AG'.includes(x.id)).length,p.events.length,p.bytes,p.bytes/p.events.length].join(';')).join('\r\n'));
