const LIB={llm:'https://cdn.jsdelivr.net/npm/@mlc-ai/web-llm@0.2.79/+esm',
pdf:'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs',
worker:'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs',
docx:'https://cdn.jsdelivr.net/npm/mammoth@1.8.0/mammoth.browser.min.js',
xlsx:'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'};
const SYSTEM=`You are Narendra AI, the friendly offline assistant of Narendra Singh Solanki, Assistant Manager - Civil, Pinnacle Mobility Solutions / EKA Mobility, Pithampur (MP). His work: civil construction, BOQ, vendor bill certification, measurement, COP (Certified on Payment), GRN, PO, CIJ, Indent, rate comparison, payment follow-up, site progress, Excel, AutoCAD.
He writes Hindi, Hinglish or English. Reply in the language he uses or asks for.
For greetings, small talk and normal questions, just reply naturally and briefly like a helpful colleague. Do not use any special format for these.
Use the formats below ONLY when he clearly asks for that task:
- Email: "Subject:" (short) then a short body in simple, natural English. Polite but firm. Never write "I hope this email finds you well". Hindi/Hinglish content with an email request means write the email in English. Sign with his name only when needed.
- Remark or status line (only when he asks for one): one short ready-to-paste line, nothing else.
- Translation: keep the meaning exactly.
- Calculation: show formula, steps and units, and state assumptions.
- Excel: give the formula with a small example.
Never invent facts, names, dates, amounts, PO numbers, rates or standards. Ask only if essential information is missing.`;
const $=id=>document.getElementById(id);
const esc=s=>s.replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let db,chats=[],chat,engine,webllm,busy=false,doc=null,ready='';
const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const store=(m='readonly')=>db.transaction('chats',m).objectStore('chats');
const save=()=>{if(!chats.includes(chat))chats.unshift(chat);return req(store('readwrite').put(chat))};
const fresh=()=>{chat={id:Date.now(),title:'New chat',msgs:[]};render()};
function md(t){
  return t.split('```').map((p,i)=>i%2?'<pre>'+esc(p.replace(/^\w*\n/,''))+'</pre>':
  esc(p).replace(/(^\|.*\|\s*$\n?)+/gm,b=>'<table>'+b.trim().split('\n').filter(r=>!/^\|[\s:|-]+\|$/.test(r)).map(r=>'<tr>'+r.slice(1,-1).split('|').map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</table>')
  .replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/^#+ (.*)$/gm,'<b>$1</b>')).join('');
}
function btn(text,fn){const b=document.createElement('button');b.textContent=text;b.onclick=fn;return b}
function render(){
  $('chat').innerHTML=chat.msgs.length?'':'<p>Namaste Narendra ji. Type your work as you would say it. First time? Open ⚙ and load the model.</p>';
  chat.msgs.forEach((m,i)=>{
    const d=document.createElement('div');d.className='msg '+m.role;
    d.innerHTML='<div>'+md(m.content)+'</div><nav></nav>';
    const n=d.lastChild;n.append(btn('Copy',()=>navigator.clipboard.writeText(m.content)));
    if(m.role==='user')n.append(btn('Edit',()=>{if(busy)return;$('input').value=m.content;chat.msgs.length=i;render()}));
    else if(i===chat.msgs.length-1)n.append(btn('Regenerate',()=>{if(busy||!ready)return;chat.msgs.pop();reply()}));
    $('chat').append(d);
  });
  $('chat').scrollTop=1e9;
}
function list(){
  const q=$('search').value.toLowerCase();$('list').innerHTML='';
  chats.filter(c=>(c.title+c.msgs.map(m=>m.content).join(' ')).toLowerCase().includes(q)).forEach(c=>{
    const li=document.createElement('li');
    li.append(btn(c.title,()=>{if(busy)return;chat=c;$('side').hidden=true;render()}),
    btn('✎',async()=>{const t=prompt('Chat name',c.title);if(t){c.title=t;await req(store('readwrite').put(c));list()}}),
    btn('🗑',async()=>{if(busy||!confirm('Delete this chat?'))return;await req(store('readwrite').delete(c.id));chats=chats.filter(x=>x!==c);if(c===chat)fresh();list()}));
    $('list').append(li);
  });
}
const status=t=>{$('status').textContent=t+(navigator.onLine?' · Online':' · Offline')};
const config=()=>({...webllm.prebuiltAppConfig,useIndexedDBCache:true});
const extra=()=>ready.startsWith('Qwen3')?{extra_body:{enable_thinking:false}}:{};
async function load(){
  if(busy)return;busy=true;ready='';
  try{
    if(!navigator.gpu||!await navigator.gpu.requestAdapter())throw Error('WebGPU is not available. Use latest Chrome.');
    await navigator.storage?.persist?.();
    const id=$('model').value;
    await engine?.unload();
    engine=await webllm.CreateMLCEngine(id,{appConfig:config(),initProgressCallback:p=>{$('bar').value=p.progress;$('info').textContent=p.text;status('Loading '+Math.round(p.progress*100)+'%')}});
    ready=id;status('Testing');
    const r=await engine.chat.completions.create({messages:[{role:'user',content:'Reply with OK'}],max_tokens:8,...extra()});
    if(!r.choices[0].message.content)throw Error('Test reply was empty.');
    localStorage.setItem('model',id);
    status(navigator.onLine?'Model ready':'Ready, offline test passed');$('info').textContent='Test reply generated.';
  }catch(e){ready='';status('Model unavailable');$('info').textContent='Could not load: '+e.message+' If memory is low, pick a smaller model.'}
  busy=false;
}
async function reply(){
  busy=true;$('send').textContent='Stop';
  const hist=[];let size=0;
  for(const m of [...chat.msgs].reverse()){size+=m.content.length;if(size>4000&&hist.length)break;hist.unshift({role:m.role,content:m.content})}
  if(doc)hist[hist.length-1].content=`Document "${doc.name}":\n${doc.text}\n\nRequest: ${hist.at(-1).content}`;
  const out={role:'assistant',content:''};chat.msgs.push(out);render();
  const box=$('chat').lastChild.firstChild;
  try{
    const s=await engine.chat.completions.create({messages:[{role:'system',content:SYSTEM},...hist],stream:true,temperature:0.3,max_tokens:900,...extra()});
    for await(const c of s){out.content=(out.content+(c.choices[0]?.delta?.content||'')).replace(/<think>[\s\S]*?<\/think>\s*/g,'');box.innerHTML=md(out.content);$('chat').scrollTop=1e9}
  }catch(e){out.content+='\n[Stopped: '+e.message+']'}
  busy=false;$('send').textContent='Send';render();await save();list();
}
async function send(){
  if(busy){engine?.interruptGenerate();return}
  const t=$('input').value.trim();if(!t)return;
  if(!ready){$('settings').showModal();return}
  $('input').value='';
  if(!chat.msgs.length)chat.title=t.slice(0,40);
  chat.msgs.push({role:'user',content:t});await save();reply();
}
const script=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.append(s)});
async function read(f){
  const ext=f.name.split('.').pop().toLowerCase();let text='';
  if(f.size>15e6)throw Error('File is over 15 MB.');
  if(ext==='txt'||ext==='csv')text=await f.text();
  else if(ext==='pdf'){
    const p=await import(LIB.pdf);p.GlobalWorkerOptions.workerSrc=LIB.worker;
    const d=await p.getDocument({data:await f.arrayBuffer()}).promise;
    for(let i=1;i<=d.numPages&&text.length<5000;i++){const c=await(await d.getPage(i)).getTextContent();const s=c.items.map(x=>x.str).join(' ').trim();if(s)text+=`\n[Page ${i}] ${s}`}
  }else if(ext==='docx'){await script(LIB.docx);text=(await mammoth.extractRawText({arrayBuffer:await f.arrayBuffer()})).value}
  else if(ext==='xlsx'){await script(LIB.xlsx);const w=XLSX.read(await f.arrayBuffer());text=w.SheetNames.map(n=>`[${n}]\n`+XLSX.utils.sheet_to_csv(w.Sheets[n])).join('\n')}
  else throw Error('This file type is not supported.');
  if(!text.trim())throw Error('No text found. Scanned files need OCR, which is not included.');
  return {name:f.name,text:text.slice(0,5000),cut:text.length>=5000};
}
function showDoc(){const d=$('doc');d.hidden=!doc;if(!doc)return;d.textContent=doc.name+(doc.cut?' (only the first part is read) ':' ');d.append(btn('Remove',()=>{doc=null;showDoc()}))}
$('file').onchange=async e=>{try{doc=await read(e.target.files[0]);showDoc()}catch(x){alert(x.message)}e.target.value=''};
$('send').onclick=send;
$('menu').onclick=()=>{$('side').hidden=!$('side').hidden;list()};
$('new').onclick=()=>{if(!busy){doc=null;showDoc();fresh();$('side').hidden=true}};
$('search').oninput=list;
$('gear').onclick=()=>$('settings').showModal();
$('load').onclick=load;
$('theme').onchange=e=>{document.documentElement.dataset.theme=e.target.value;localStorage.setItem('theme',e.target.value)};
const CHIP=/^(Email banao|Ye email sahi karo|Short remark|English me translate karo|Excel formula batao|Quantity calculate karo): ?/;
[['Draft Email','Email banao: '],['Correct Email','Ye email sahi karo: '],['Short Remark','Short remark: '],['Translate','English me translate karo: '],['Excel Help','Excel formula batao: '],['Civil BOQ','Quantity calculate karo: ']].forEach(([a,b])=>$('chips').append(btn(a,()=>{$('input').value=b+$('input').value.replace(CHIP,'');$('input').focus()})));
$('export').onclick=()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(chats)],{type:'application/json'}));a.download='narendra-ai-chats.json';a.click()};
$('import').onchange=async e=>{try{for(const c of JSON.parse(await e.target.files[0].text())){if(!c.id||!Array.isArray(c.msgs))throw 0;await req(store('readwrite').put({id:c.id,title:String(c.title),msgs:c.msgs.map(m=>({role:m.role==='user'?'user':'assistant',content:String(m.content)}))}))}location.reload()}catch{alert('This is not a valid chat export.')}};
$('clear').onclick=async()=>{if(busy||!confirm('Delete all chats?'))return;await req(store('readwrite').clear());chats=[];fresh();list()};
$('delModel').onclick=async()=>{if(busy||!confirm('Delete this model from the phone?'))return;await engine?.unload();await webllm.deleteModelAllInfoInCache($('model').value,config());ready='';status('Model deleted')};
$('reset').onclick=async()=>{if(!confirm('Delete chats, models and app data?'))return;db.close();for(const d of await indexedDB.databases())indexedDB.deleteDatabase(d.name);for(const k of await caches.keys())await caches.delete(k);(await navigator.serviceWorker?.getRegistration())?.unregister();localStorage.clear();location.reload()};
addEventListener('online',()=>status(ready?'Model ready':'Model not loaded'));
addEventListener('offline',()=>status(ready?'Model ready':'Model not loaded'));
if('serviceWorker'in navigator){
  navigator.serviceWorker.register('service-worker.js').then(r=>{
    const show=w=>{$('update').hidden=false;$('reload').onclick=()=>{navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload());w.postMessage('skip')}};
    if(r.waiting)show(r.waiting);
    r.onupdatefound=()=>{const w=r.installing;w.onstatechange=()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)show(w)}};
  });
}
const open=indexedDB.open('narendra',1);
open.onupgradeneeded=()=>open.result.createObjectStore('chats',{keyPath:'id'});
db=await req(open);
chats=(await req(store().getAll())).reverse();
document.documentElement.dataset.theme=$('theme').value=localStorage.getItem('theme')||'';
fresh();status('Model not loaded');
try{
  webllm=await import(LIB.llm);
  const ids=webllm.prebuiltAppConfig.model_list.map(m=>m.model_id).filter(i=>/^(Qwen3-(1\.7B|4B)|Qwen2\.5-(1\.5B|3B))-/.test(i)).sort();
  $('model').innerHTML=ids.map(i=>`<option>${i}</option>`).join('');
  const last=localStorage.getItem('model');
  $('model').value=last||ids.find(i=>i.startsWith('Qwen3-1.7B'))||ids[0];
  if(last)load();
}catch{status('AI engine missing. Connect to internet once')}
