// Configure only after independent verification and Devnet deployment.
const PROGRAM = 'AMtYRDH44RBPXRFLnkx54x88cDXPDivPWt2GuDbZqWbk';
const ACCOUNT = 'DyMSYGD5N6q4ybLrVrEPyhyTi3qCwbCXCs3DfRkxTjnL';
const RPC = 'https://api.devnet.solana.com';
const arms = ['F','A','N','S','Nj','Aj'];
const status = document.getElementById('live-status');
let delay = 60000;
const text = (tag, content) => {const e=document.createElement(tag);e.textContent=content;return e};
function decode(bytes) {
  if(bytes.length!==1256) throw Error('Invalid snapshot length');
  const d=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  if(d.getUint8(0)!==1||d.getUint8(1)!==18||bytes.slice(2,8).some(Boolean)) throw Error('Unknown schema');
  const i64 = n => Number(d.getBigInt64(n,true));
  const num = n => {const v=d.getBigInt64(n,true);return v===-(1n<<63n)?null:Number(v)/1e6};
  const source=i64(8), captured=i64(16), inference=i64(24);
  if(source<=0||captured<source||inference>captured) throw Error('Invalid timestamps');
  const rows=[];
  for(let i=0;i<18;i++) {let o=32+i*68,arm=d.getUint8(o),seed=d.getUint8(o+1),position=d.getInt8(o+2),state=d.getUint8(o+3);if(arm!==Math.floor(i/3)||seed!==42+i%3||![-1,0,1].includes(position)||state>2) throw Error('Invalid portfolio identity');rows.push({id:`${arms[arm]}.${seed}`,arm,seed,position,state,equity:num(o+4),initial:num(o+12),realized:num(o+20),unrealized:num(o+28),ret:num(o+36),drawdown:num(o+44),trades:d.getUint32(o+52,true)});}
  return {source,captured,inference,rows};
}
const hex = b => [...b].map(x=>x.toString(16).padStart(2,'0')).join('');
// Resolve a commit only from a finalized transaction that invokes this program
// for this account and has exactly the displayed commit sequence.
function base58Bytes(value){const alphabet='123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';let n=0n;for(const c of value){const i=alphabet.indexOf(c);if(i<0)throw Error('Invalid base58');n=n*58n+BigInt(i)}const bytes=[];while(n){bytes.push(Number(n%256n));n/=256n}for(const c of value){if(c!=='1')break;bytes.push(0)}return Uint8Array.from(bytes.reverse())}
async function rpcCall(method,params){const response=await fetch(RPC,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})});if(!response.ok)throw Error(`RPC HTTP ${response.status}`);const data=await response.json();if(data.error)throw Error('RPC error');return data.result}
async function findCommit(sequence){
 const signatures=await rpcCall('getSignaturesForAddress',[ACCOUNT,{limit:12,commitment:'finalized'}]);
 for(const item of signatures){if(item.err)continue;const tx=await rpcCall('getTransaction',[item.signature,{encoding:'json',commitment:'finalized',maxSupportedTransactionVersion:0}]);if(!tx||!tx.meta||tx.meta.err!==null)continue;const message=tx.transaction.message,keys=message.accountKeys;
  for(const ix of message.instructions){if(keys[ix.programIdIndex]!==PROGRAM||!ix.accounts.some(i=>keys[i]===ACCOUNT))continue;const bytes=base58Bytes(ix.data);if(bytes.length!==9||bytes[0]!==3)continue;const n=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength).getBigUint64(1,true);if(n===sequence)return {signature:item.signature,slot:tx.slot,blockTime:tx.blockTime};}
 }return null;
}
function showComparisons(rows){const target=document.getElementById('live-comparisons');target.replaceChildren();for(const [label,groups] of [['Architecture',arms.map((a,i)=>[a,rows.filter(r=>r.arm===i)])],['Seed',[42,43,44].map(seed=>[String(seed),rows.filter(r=>r.seed===seed)])]]){const section=document.createElement('p');section.append(text('strong',`${label}: `));section.append(document.createTextNode(groups.map(([key,items])=>{const values=items.filter(x=>x.ret!=null).map(x=>x.ret);return `${key} ${values.length?(100*values.reduce((a,b)=>a+b,0)/values.length).toFixed(2)+'%':'unavailable'} (n=${values.length})`}).join(' · ')));target.append(section)}}
async function refresh(){
 if(!PROGRAM||!ACCOUNT){status.textContent='Unavailable: the verified Devnet program and research account have not been configured.';return;}
 try {
  const response=await fetch(RPC,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method:'getAccountInfo',params:[ACCOUNT,{encoding:'base64',commitment:'finalized'}]})});
  if(!response.ok) throw Error(`RPC HTTP ${response.status}`);
  const result=await response.json();if(result.error||!result.result?.value) throw Error('Account unavailable');
  const account=result.result.value;if(account.owner!==PROGRAM) throw Error('Unexpected account owner');
  const raw=Uint8Array.from(atob(account.data[0]),x=>x.charCodeAt(0)), v=new DataView(raw.buffer);
  if(raw.length!==2640||new TextDecoder().decode(raw.slice(0,8))!=='VRSNAP01'||v.getUint32(124,true)!==1256) throw Error('Account layout invalid or no publication');
  const payload=raw.slice(128,1384); const hash=hex(new Uint8Array(await crypto.subtle.digest('SHA-256',payload))); if(hash!==hex(raw.slice(48,80))) throw Error('Snapshot hash mismatch');
  const d=decode(payload), age=Math.max(Date.now()-d.source, d.inference?Date.now()-d.inference:Infinity); status.textContent=age<180000?'Fresh':age<600000?'Delayed':'Stale'; showComparisons(d.rows);
  const overview=document.getElementById('live-overview');overview.replaceChildren(text('p',`Source: ${new Date(d.source).toISOString()} · Last inference: ${d.inference?new Date(d.inference).toISOString():'unavailable'} · Portfolios: ${d.rows.length}`));
  const table=document.getElementById('live-table');table.replaceChildren();let head=document.createElement('tr');for(const h of ['Portfolio','Equity USDT','Return','Drawdown','Realized P&L','Unrealized P&L','Trades','Position','Status'])head.append(text('th',h));table.append(head);
  const fmt=(n,d=2)=>n==null?'Unavailable':n.toFixed(d);
  for(const p of d.rows){const tr=document.createElement('tr'); for(const value of [p.id,fmt(p.equity),p.ret==null?'Unavailable':fmt(p.ret*100)+'%',p.drawdown==null?'Unavailable':fmt(p.drawdown*100)+'%',fmt(p.realized),fmt(p.unrealized),p.trades,({1:'Long',0:'Flat','-1':'Short'})[p.position],['Available','Stale','Unavailable'][p.state]])tr.append(text('td',value));table.append(tr);}
  const chain=document.getElementById('live-chain');chain.replaceChildren(text('p',`Devnet · Sequence ${v.getBigUint64(40,true)} · Finalized RPC context slot ${result.result.context.slot} · SHA-256 ${hash}`));for(const [label,address] of [['Program',PROGRAM],['Research account',ACCOUNT]]){let a=text('a',label);a.href=`https://explorer.solana.com/address/${encodeURIComponent(address)}?cluster=devnet`;a.rel='noopener noreferrer';chain.append(a,text('span',' · '));} 
  try{const commit=await findCommit(v.getBigUint64(40,true));if(commit){const a=text('a',`Verified publication transaction (slot ${commit.slot})`);a.href=`https://explorer.solana.com/tx/${encodeURIComponent(commit.signature)}?cluster=devnet`;a.rel='noopener noreferrer';chain.append(a);if(commit.blockTime)chain.append(text('span',` · Published ${new Date(commit.blockTime*1000).toISOString()}`));}else chain.append(text('span','Publication transaction unavailable'));}catch{chain.append(text('span','Publication transaction lookup unavailable'));} delay=60000;
 }catch(e){status.textContent=`Unavailable: ${e.message}`;for(const id of ['live-overview','live-comparisons','live-table','live-chain'])document.getElementById(id).replaceChildren();delay=Math.min(delay*2,600000);} finally {setTimeout(refresh,delay);}
}
refresh();
async function loadHistory(){
 const info=document.getElementById('history-status');
 try{
  const url=new URL('../data/live-history.json',import.meta.url), response=await fetch(url);if(!response.ok)throw Error('No public archive');const doc=await response.json();if(doc.schema!==1||doc.experiment!=='gate-moe-forward'||!Array.isArray(doc.observations))throw Error('Invalid archive');
  const points=[];let lastSeq=0n;
  for(const entry of doc.observations){const seq=BigInt(entry.sequence);if(seq<=lastSeq||!/^[0-9a-f]{2512}$/.test(entry.payload))throw Error('Invalid archive sequence or payload');const bytes=Uint8Array.from(entry.payload.match(/../g),x=>parseInt(x,16));const h=hex(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)));if(h!==entry.hash)throw Error('Archive hash mismatch');points.push(decode(bytes));lastSeq=seq;}
  if(!points.length)throw Error('No published history');info.textContent=`${points.length} archived finalized observations. Lines break after gaps longer than 15 minutes. Hashes verify archive consistency, not research correctness.`;
  function draw(){const canvas=document.getElementById('history-chart'),ctx=canvas.getContext('2d'),arm=document.getElementById('history-arm').value,seed=document.getElementById('history-seed').value;ctx.clearRect(0,0,canvas.width,canvas.height);let selected=arms.flatMap((a,i)=>[42,43,44].map((s,j)=>({a,s,i:i*3+j}))).filter(x=>(arm==='all'||x.a===arm)&&(seed==='all'||String(x.s)===seed));let values=points.flatMap(p=>selected.map(x=>p.rows[x.i].equity).filter(x=>x!=null));if(!values.length)return;let lo=Math.min(...values),hi=Math.max(...values);if(lo===hi){lo-=1;hi+=1}let t0=points[0].source,t1=points.at(-1).source;if(t1===t0)t1++;ctx.font='14px sans-serif';ctx.fillText(`${hi.toFixed(2)} USDT`,4,15);ctx.fillText(`${lo.toFixed(2)} USDT`,4,340);for(const x of selected){ctx.strokeStyle=`hsl(${x.i*137.5%360} 65% 42%)`;ctx.beginPath();let prev=null;for(const p of points){let y=p.rows[x.i].equity;if(y==null){prev=null;continue}let px=65+(p.source-t0)/(t1-t0)*920,py=20+(hi-y)/(hi-lo)*300;if(prev===null||p.source-prev>900000)ctx.moveTo(px,py);else ctx.lineTo(px,py);prev=p.source}ctx.stroke()}}
  document.getElementById('history-arm').addEventListener('change',draw);document.getElementById('history-seed').addEventListener('change',draw);draw();
 }catch(e){info.textContent=`History unavailable: ${e.message}`}
}
loadHistory();
