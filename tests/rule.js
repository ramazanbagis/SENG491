const E=require('../src/engine'),assert=require('node:assert/strict');
for (const name of ['fixture','ml']){
 const d=E.make(name),a=d.events;
 for(const task of ['Direct','YG-2','YG-1','SK-3']){
  for(let b=0;b<=1536000;b+=24000){
    const p=E.rulePlan(a,b,task);
    assert(p.bytes<=b);assert.equal(p.bytes,E.cost(p.events));
    assert.equal(p.trace.reduce((s,t)=>s+t.delta,0),p.bytes);
    assert.equal(E.pack(d,p).meta.length,p.events.length);
    assert(a.every(e=>p.events.includes(e)||E.cost([...p.events,e])>b));
  }
 }
 assert.equal(E.rulePlan(a,576000,'Custom'),null);
}
const p=E.rulePlan(E.make('fixture').events,576000,'YG-2');
assert.equal(E.ids(p.events),'AGFE');assert.deepEqual(p.trace.map(t=>t.delta),[192000,192000,72000,96000]);
console.log('PASS 520 rule plans, round trips and marginal costs');
