const assert=require('node:assert/strict'),E=require('../src/engine'),A=require('../src/archive');
const d=E.make('fixture'),a=d.events;
assert.equal(E.cost(a),1032000);assert.equal(E.cost(a,true),1536000);
assert.equal(E.cost(a.slice(1,3)),240000);assert.equal(E.make('normal').events.length,0);
assert.equal(E.make('ml').events.length,6);assert.equal(d.x.length,144000);
const cases=['AG','FG','GH'];
for(let limit=0;limit<=1536000;limit+=24000){
 const m=E.maximum(a,limit);
 for(let key of cases){
  let t=E.optimal(a,limit,key);
  assert.ok(t.bytes<=limit&&t.events.length<=m.events.length);
  const possible=E.cost(a.filter(e=>key.includes(e.id)))<=limit;
  assert.equal([...key].every(c=>E.ids(t.events).includes(c)),possible);
 }
}
const q=E.optimal(a,576000,'AG');
assert.equal(E.ids(q.events),'AEFG');assert.equal(q.bytes,552000);
assert.equal(E.ids(E.maximum(a,576000).events),'BCDEF');
assert.equal(E.pick(a,576000,E.ids(a),false,true).bytes,504000);
assert.equal(E.pick(a,576000,E.ids(a),true,true).bytes,576000);
assert.equal(E.pack(d,q).meta.length,4);
for(let wrong of ['{}','abc','{"order":"ABCDEFGX"}','{"order":"AAAAAAAH"}'])assert.throws(()=>E.parse(wrong,a));
assert.equal(E.parse('{"order":"AGFEBCDH"}',a).order,'AGFEBCDH');
assert.ok(!E.prompt(d,576000,'İlk',false).includes('S-03'));
assert.ok(E.prompt(d,576000,'İlk',true).includes('S-03'));
(async()=>{
 const out=await A.bundle(E,d,q,{budget_B:576000}); assert.ok(out.length>q.bytes);
 await assert.rejects(()=>A.bundle(E,d,q,{budget_B:500000}));
 console.log('PASS: signals, 65 budgets x 3 targets, FIFO, model input and output, ZIP.');
})();
for(const code of ['YG-2','YG-1','SK-3']){
 const txt='Kayıt başladıktan 7,4 saniye sonra yük arttı. '+code+' prosedüründeki kayıtları gönder.';
 const rule=E.retrieve(txt)[0];
 assert.equal(rule[0],code);
 assert.ok(E.prompt(d,576000,txt,true).includes(rule[2]));
 assert.ok(!E.prompt(d,576000,txt,false).includes(rule[2]));
}
assert.ok(!E.retrieve('Bilinmeyen işlem YG-22').some(d=>d[0]==='YG-2'));
console.log('PASS: 3 procedure lookups, RAG On/Off input isolation, no unrelated code match.');
