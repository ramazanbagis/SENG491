'use strict';
// Store-only ZIP: samples stay in their original byte order.
const Archive=(()=>{
  const utf=s=>new TextEncoder().encode(s);
  const table=Uint32Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0;});
  function crc(data){let v=-1;for(const b of data)v=table[(v^b)&255]^(v>>>8);return (v^-1)>>>0;}
  function join(parts){
    const out=new Uint8Array(parts.reduce((s,p)=>s+p.length,0));let k=0;
    for(const part of parts){out.set(part,k);k+=part.length;}return out;
  }
  function zip(files){
    const bin=[],dir=[];let pos=0;
    for(let [key,data] of Object.entries(files)){
      const name=utf(key);if(typeof data==='string')data=utf(data);
      const header=new Uint8Array(30), v=new DataView(header.buffer);
      v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,2048,true);
      const now=new Date();v.setUint16(10,(now.getHours()<<11)|(now.getMinutes()<<5)|(now.getSeconds()>>1),true);
      v.setUint16(12,((now.getFullYear()-1980)<<9)|((now.getMonth()+1)<<5)|now.getDate(),true);
      v.setUint32(14,crc(data),true);v.setUint32(18,data.length,true);v.setUint32(22,data.length,true);v.setUint16(26,name.length,true);
      const h=new Uint8Array(46),hv=new DataView(h.buffer);
      hv.setUint32(0,0x02014b50,true);hv.setUint16(4,20,true);h.set(header.subarray(4),6);hv.setUint32(42,pos,true);
      bin.push(header,name,data);dir.push(h,name);pos+=header.length+name.length+data.length;
    }
    const d=join(dir),end=new Uint8Array(22),e=new DataView(end.buffer);
    e.setUint32(0,0x06054b50,true);e.setUint16(8,dir.length/2,true);e.setUint16(10,dir.length/2,true);
    e.setUint32(12,d.length,true);e.setUint32(16,pos,true);return join([...bin,d,end]);
  }
  async function bundle(E,d,p,details){
    const {bytes,meta}=E.pack(d,p);
    if(bytes.length>details.budget_B||!meta.length)throw Error('Aktarım sınırı veya boş plan');
    async function digest(data){
      if(!globalThis.crypto?.subtle)return null;
      return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),n=>n.toString(16).padStart(2,'0')).join('');
    }
    for(const m of meta)m.sha256=await digest(bytes.subarray(m.offset_B,m.offset_B+(m.stop-m.start)*8));
    const info={format:'Vibra08-v1',synthetic:true,source:d.kind,rate_Hz:E.rate,encoding:'little-endian binary64',sha256:await digest(bytes),shared_B:bytes.length,shared:!p.privateCopy,events:meta,...details};
    const labels='alarm,zaman_s,baslangic_ornek,bitis_haric,konum_bayt,model_skoru\n'+meta.map(m=>[m.id,m.index/E.rate,m.start,m.stop,m.offset_B,m.score].join(',')).join('\n');
    return zip({'samples.bin':bytes,'events.json':JSON.stringify(info,null,2),'alarmlar.csv':labels+'\n','OKU.txt':'Vibra 08 | Sentetik gösterim kaydı\nHer alarm için samples.bin içinde offset_B konumundan itibaren 24.000 adet 8 baytlık little-endian float64 okuyun. Bitiş örneği hariçtir. Sınır yalnızca samples.bin için geçerlidir.\n'});
  }
  return {bundle};
})();
if(typeof module!=='undefined')module.exports=Archive;
