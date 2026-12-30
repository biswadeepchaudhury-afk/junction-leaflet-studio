/* Junction Studio: Malamaal Thursday (MT) posters.
   One page per city, drawn with the leaflet's own tiles, lettering, themes and print pipeline (passed in as api). */
(function(){
const $=s=>document.querySelector(s);
const MAX=20;
const CODE={chhattisgarh:'CG','west bengal':'WB',bihar:'BR',jharkhand:'JH'};
/* cities that had their own MT poster in June 2026; editable on screen */
const CITIES={WB:'Kolkata, Asansol, Durgapur, Raniganj',JH:'Ranchi, Hazaribagh',CG:'Raipur, Bilaspur, Korba',BR:''};
const MONTH={hi:['जनवरी','फ़रवरी','मार्च','अप्रैल','मई','जून','जुलाई','अगस्त','सितंबर','अक्टूबर','नवंबर','दिसंबर'],bn:['জানুয়ারি','ফেব্রুয়ারি','মার্চ','এপ্রিল','মে','জুন','জুলাই','আগস্ট','সেপ্টেম্বর','অক্টোবর','নভেম্বর','ডিসেম্বর']};
const T={hi:{pick:n=>`कोई भी ${n} चुनिए`,bill:v=>`₹${v} की शॉपिंग पर`,thu:'गुरुवार'},bn:{pick:n=>`যেকোনো ${n}টি বেছে নিন`,bill:v=>`মাত্র ₹${v}-এর কেনাকাটায়`,thu:'বৃহস্পতিবার'}};
const BRAND={
  junction:{name:'Junction',deep:'#023B28',main:'#035C40',ink:null},
  apnamart:{name:'Apna Mart',deep:'#0A2A5E',main:'#1B4B9A',ink:{edge:'#123A80',rim:'#2E6BC9',from:[10,34,84],to:[2,14,44],shade:'#020C26'}}
};
const M={rows:[],states:[],sel:new Set(),cities:{},theme:null,brand:'junction',size:'a4',built:[],tab:null,busy:false};
let api;
const say=m=>{$('#mtStatus').textContent=m};
const digits=id=>$(id).value.replace(/\D/g,'').replace(/^0+/,'');

/* ---------- sheet ---------- */
/* the pack size at the end of a name is split off so the tile can always keep it */
function nameSize(n){if(n.includes('|'))return api.splitName(n);const m=/^(.*?\S)\s+(\d[\d.]*\s*(?:kg|gms?|g|ml|ltr|l|pcs)(?:\s*\+\s*\d[\d.]*\s*(?:kg|gms?|g|ml|ltr|l|pcs))*)$/i.exec(n.trim());return m?[m[1],m[2]]:[n.trim(),'']}
function loadRows(text){
  const a=api.parseCSV(text.replace(/^\uFEFF/,''));if(a.length<2)throw new Error('The file has no rows.');
  const h=a[0].map(x=>x.trim().toLowerCase()),col=(...k)=>h.findIndex(x=>k.includes(x));
  const ix={st:col('state'),city:col('city'),code:col('item code'),name:col('item_name','item','name'),mrp:col('mrp','current mrp'),sp:col('sp','current sp'),mt:col('mt price','offer price'),pick:col('selected')};
  const miss=[['st','State'],['code','Item Code'],['name','Item'],['mt','MT Price']].filter(([k])=>ix[k]<0).map(x=>x[1]);
  if(miss.length)throw new Error('Missing column(s): '+miss.join(', '));
  const rows=[],bad=[],high=[];
  a.slice(1).forEach((r,i)=>{const g=k=>ix[k]<0?'':(r[ix[k]]||'').trim();const code=String(parseInt(g('code'),10));if(code==='NaN')return;
    if(ix.pick>=0&&!/^y/i.test(g('pick')))return;
    const s=g('st'),state=CODE[s.toLowerCase()]||s.toUpperCase(),price=api.num(g('mt')),[title,size]=nameSize(g('name'));
    if(!(price>0)){bad.push(`${state} ${code}`);return}
    const usual=api.num(g('sp'))||api.num(g('mrp'));if(usual&&price>=usual)high.push(`${state} ${title}`);
    rows.push({seq:i,state,city:g('city'),code,title,size,sp:price,off:false,lbl:'Thursday Price'})});
  if(!rows.length)throw new Error('No item has an MT Price.');
  return {rows,bad,high}}
async function useText(text,label){try{
  const {rows,bad,high}=loadRows(text);M.rows=rows;M.states=[...new Set(rows.map(r=>r.state))].filter(Boolean).sort();M.sel=new Set(M.states);M.built=[];M.tab=null;
  M.states.forEach(s=>{const own=[...new Set(rows.filter(r=>r.state===s&&r.city).map(r=>r.city))];M.cities[s]=own.length?own.join(', '):M.cities[s]!==undefined&&M.cities[s]!==''?M.cities[s]:CITIES[s]||''});
  const ul=$('#mtCheck');ul.innerHTML='';const add=(cls,t)=>{const li=document.createElement('li');li.className=cls;li.textContent=t;ul.append(li)};
  add('ok',`${label}: ${rows.length} items, ${M.states.length} state(s).`);
  if(bad.length)add('bad',`No MT price, left out: ${bad.slice(0,8).join(', ')}${bad.length>8?'…':''}`);
  if(high.length)add('warn',`MT price is not lower than the usual price: ${high.slice(0,6).join(', ')}${high.length>6?'…':''}`);
  $('#mtPages').innerHTML='<div class="empty"><b>Sheet loaded</b>Check the cities and offer rule, then press “Build preview”.</div>';$('#mtTabs').innerHTML='';$('#mtActions').innerHTML='';$('#mtIssues').innerHTML='';$('#mtAll').disabled=true;
  renderStates();say('Sheet loaded. Now build the preview.')}catch(e){say(e.message)}}

/* ---------- plan ---------- */
const list=s=>[...new Set((M.cities[s]||'').split(',').map(x=>x.trim()).filter(Boolean))];
function plans(){const out=[];[...M.sel].sort().forEach(state=>{const cs=list(state);(cs.length?cs:['']).forEach(city=>{
  const seen=new Set();const all=M.rows.filter(r=>r.state===state&&(!r.city||r.city.toLowerCase()===city.toLowerCase())&&!seen.has(r.code)&&seen.add(r.code)).map(r=>({...r,...api.meta(r.code)})).sort(api.cmp);
  if(all.length)out.push({state,city,items:all.slice(0,MAX),dropped:all.slice(MAX)})})});
  const brands=M.brand==='both'?['junction','apnamart']:[M.brand];
  return out.flatMap(o=>brands.map(brand=>({...o,brand,pages:[{items:o.items}]})))}
/* whole rows only: longer rows first and every row spans the full width, so no tile is left empty */
function rowsFor(n){const r=n<=3?1:n<=6?2:n<=15?3:4;return Array.from({length:r},(_,i)=>Math.floor(n/r)+(i<n%r?1:0))}
function offerDate(bn){const v=$('#mtDate').value;if(!v)return '';const [,m,d]=v.split('-').map(Number);const day=`${d} ${MONTH[bn?'bn':'hi'][m-1]}`;return isThu(v)?`${T[bn?'bn':'hi'].thu}, ${day}`:day}
const isThu=v=>{const [y,m,d]=v.split('-').map(Number);return new Date(y,m-1,d).getDay()===4};

/* ---------- drawing ---------- */
function pill(c,t,cx,y,h,font,bg,fg,edge,maxW){let f=h*.56;const set=()=>{c.font=font.replace('{px}',f)};set();while(c.measureText(t).width>maxW-h&&f>9){f-=.5;set()}
  const w=c.measureText(t).width+h*1.1,x=cx-w/2;c.save();c.shadowColor='rgba(0,0,0,.35)';c.shadowBlur=9;c.shadowOffsetY=4;c.fillStyle=bg;api.rr(c,x,y,w,h,h/2);c.fill();c.restore();
  c.lineWidth=2.5;c.strokeStyle=edge;api.rr(c,x,y,w,h,h/2);c.stroke();c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';c.fillText(t,cx,y+h/2+h*.04);c.textBaseline='alphabetic'}
function wordmark(c,cx,cy,size){c.textBaseline='middle';c.textAlign='left';c.fillStyle='#fff';const a=`800 ${size}px Poppins`,b=`500 ${size}px Poppins`;c.font=a;const w1=c.measureText('APNA').width;c.font=b;const w2=c.measureText('MART').width,x=cx-(w1+w2)/2;c.font=a;c.fillText('APNA',x,cy);c.font=b;c.fillText('MART',x+w1,cy);c.textBaseline='alphabetic'}
function draw(c,P){
  const {W,H}=api,B=BRAND[P.brand],bn=api.lang(P.state)==='bn',L=api.L[bn?'bn':'hi'],X=T[bn?'bn':'hi'],J=P.brand==='junction',hh=372;
  c.fillStyle='#fff';c.fillRect(0,0,W,H);api.body(c);
  if(J)api.hero(c,hh);
  else{const g=c.createRadialGradient(W/2,hh*.45,20,W/2,hh*.45,W*.62);g.addColorStop(0,'#2F6FD0');g.addColorStop(.6,B.main);g.addColorStop(1,'#123A80');c.fillStyle=g;c.fillRect(0,0,W,hh);api.rays(c,W/2,190,W*.62,'#7FB2FF')}
  if(J){api.stripes(c,30);const lw=290;c.drawImage(api.logo(),W/2-lw/2,57-lw*api.logo().height/api.logo().width/2,lw,lw*api.logo().height/api.logo().width)}
  else wordmark(c,W/2,58,46);
  const gold=k=>{const g=k.createLinearGradient(0,-100,0,0);g.addColorStop(0,'#FFFFFF');g.addColorStop(.32,'#FFFBE0');g.addColorStop(.66,'#FFE27A');g.addColorStop(1,'#F6B800');return g};
  const fit=(t,px,w)=>{c.font=`${px}px Anton`;return w/c.measureText(t).width};
  api.outlined(c,'Malamaal',W/2,176,'82px Anton','#FFFFFF',16,fit('Malamaal',82,350),null,B.ink);
  api.outlined(c,'Thursday',W/2,280,'104px Anton',gold,22,fit('Thursday',104,440),null,B.ink);
  const n=digits('#mtPick'),bill=digits('#mtBill'),when=offerDate(bn);
  api.wave(c,338);
  if(n)pill(c,X.pick(n),W/2,303,46,L.bf,'#FFFFFF',B.main,'#FFC400',430);
  /* rule line: minimum bill in red, then date */
  const top=[bill&&X.bill(bill)].filter(Boolean),y0=362;
  if(top.length)pill(c,top[0],W/2,y0,50,L.bf,'#D5170F','#FFFFFF','#FFFFFF',560);
  const y1=y0+(top.length?70:4),bot=H-74,rows=rowsFor(P.items.length),gap=12,gx=24,gw=W-48;
  const ch=Math.min(330,(bot-y1-(rows.length-1)*gap)/rows.length),used=rows.length*ch+(rows.length-1)*gap;let y=y1+(bot-y1-used)/2,i=0;
  const k=Math.min(2,(gw-(Math.max(...rows)-1)*gap)/Math.max(...rows)/142,ch/150);
  rows.forEach(m=>{const cw=(gw-(m-1)*gap)/m;for(let j=0;j<m;j++){c.save();c.translate(gx+j*(cw+gap),y);c.scale(k,k);api.card(c,0,0,cw/k,ch/k,P.items[i++]);c.restore()}y+=ch+gap});
  /* footer band: place and date */
  c.fillStyle=B.deep;c.fillRect(0,H-58,W,58);c.fillStyle='#FFC400';c.fillRect(0,H-58,W,4);
  const place=[P.city,api.STATE_NAME[P.state]||P.state].filter(Boolean).join(', ');
  let f=19;const txt=[place,when].filter(Boolean).join('   ·   ');do{c.font=`700 ${f}px Poppins, Mukta, 'Hind Siliguri', sans-serif`;f-=.5}while(c.measureText(txt).width>W-60&&f>9);
  c.fillStyle='#fff';c.textAlign='center';c.textBaseline='alphabetic';c.fillText(txt,W/2,H-29);api.foot(c,L,H-11,'rgba(255,255,255,.88)')}
const paint=(c,P)=>api.withTheme(M.theme,()=>draw(c,P));

/* ---------- screen ---------- */
const nm=P=>[P.city||api.STATE_NAME[P.state]||P.state,M.brand==='both'?BRAND[P.brand].name:''].filter(Boolean).join(' · ');
const file=P=>['MT',BRAND[P.brand].name,P.state,P.city,$('#mtDate').value,M.size.toUpperCase()].filter(Boolean).join('_').replace(/[^\w.-]+/g,'')+'.pdf';
function renderThemes(){$('#mtThemes').innerHTML=api.THEMES.map((t,i)=>`<button class="theme" data-i="${i}" aria-pressed="${t===M.theme}"><img src="lib/themes/${t.id}_thumb.webp" alt="" loading="lazy"><span>${api.esc(t.name)}<i>${api.esc(t.when)}</i></span></button>`).join('');
  $('#mtThemes').querySelectorAll('button').forEach(b=>b.onclick=()=>{M.theme=api.THEMES[+b.dataset.i];renderThemes();again()})}
function renderStates(){const el=$('#mtStates');el.innerHTML=M.states.map(s=>`<button class="chip" data-s="${api.esc(s)}" aria-pressed="${M.sel.has(s)}">${api.esc(api.STATE_NAME[s]||s)}<small>${api.lang(s)==='bn'?'Bengali':'Hindi'} · ${M.rows.filter(r=>r.state===s).length}</small></button>`).join('');
  el.querySelectorAll('button').forEach(b=>b.onclick=()=>{const s=b.dataset.s;M.sel.has(s)?M.sel.delete(s):M.sel.add(s);renderStates();again()});
  const box=$('#mtCities');box.innerHTML='';[...M.sel].sort().forEach((s,i)=>{const l=document.createElement('label');l.htmlFor='mtCity'+i;l.textContent=`Cities in ${api.STATE_NAME[s]||s}`;const f=document.createElement('input');f.type='text';f.id='mtCity'+i;f.value=M.cities[s]||'';f.placeholder='Separate with commas';f.onchange=()=>{M.cities[s]=f.value;again()};box.append(l,f)});
  $('#mtGo').disabled=!M.sel.size}
const again=()=>{if(M.built.length)build()};
async function build(){
  if(M.busy){M.redo=true;return}if(!M.sel.size){M.built=[];$('#mtAll').disabled=true;render();return}
  M.busy=true;$('#mtGo').disabled=true;say('Loading fonts and photos…');
  try{do{M.redo=false;await api.ready(M.theme);const ps=plans();await Promise.all([...new Set(ps.flatMap(P=>P.items.map(p=>p.code)))].map(api.imgFor));
    ps.forEach(P=>P.items.forEach(p=>p.img=api.photo(p.code)));M.built=ps}while(M.redo);
    render();say(M.built.length?`Built ${M.built.length} poster(s). Check the preview, then download.`:'No items for these cities.')}
  catch(e){say('Could not build: '+e.message)}
  M.busy=false;$('#mtGo').disabled=!M.sel.size;$('#mtAll').disabled=!M.built.length||!api.canSave()}
function render(){
  const states=[...new Set(M.built.map(P=>P.state))];if(!states.includes(M.tab))M.tab=states[0]||null;
  const t=$('#mtTabs');t.innerHTML='';states.forEach(s=>{const b=document.createElement('button');b.className='chip';b.setAttribute('aria-pressed',s===M.tab);b.textContent=api.STATE_NAME[s]||s;b.onclick=()=>{M.tab=s;render()};t.append(b)});
  const pages=$('#mtPages'),acts=$('#mtActions'),box=$('#mtIssues');pages.innerHTML=acts.innerHTML=box.innerHTML='';
  if(!M.tab){pages.innerHTML='<div class="empty"><b>Your MT posters appear here</b>Load the MT sheet, then press “Build preview”.</div>';return}
  const shown=M.built.filter(P=>P.state===M.tab);
  shown.forEach(P=>{const f=document.createElement('figure'),cv=document.createElement('canvas'),k=2*Math.min(420,innerWidth*.78)/api.W;cv.width=Math.round(api.W*k);cv.height=Math.round(api.H*k);const c=cv.getContext('2d');c.scale(k,k);paint(c,P);const cap=document.createElement('figcaption');cap.textContent=nm(P);f.append(cv,cap);pages.append(f);
    if(api.canSave()){const b=document.createElement('button');b.className='pri';b.textContent=`Download ${nm(P)} (.pdf)`;b.onclick=async()=>{b.disabled=true;say('Making the print PDF…');try{await api.save(file(P),await pdf(P));say('Saved '+file(P))}catch(e){fail(e)}b.disabled=false};acts.append(b)}});
  const ul=document.createElement('ul'),add=(cls,x)=>{const li=document.createElement('li');li.className=cls;li.textContent=x;ul.append(li);return li};
  const d=$('#mtDate').value;if(d&&!isThu(d))add('bad','The offer date is not a Thursday.');
  const first=shown.filter(P=>P.brand===shown[0].brand);
  first.forEach(P=>{if(P.dropped.length)add('warn',`${nm(P)}: a poster holds ${MAX} items. Left out: ${P.dropped.map(p=>p.title).join(', ')}`)});
  const miss=new Map();first.forEach(P=>P.items.forEach(p=>{if(!p.img)miss.set(p.code,p)}));
  miss.forEach(p=>{const li=add('bad',`No photo: ${p.code} ${p.title} `),l=document.createElement('label');l.style.cssText='display:inline;font-weight:600;color:var(--g2);cursor:pointer';l.textContent='Add photo';const i=document.createElement('input');i.type='file';i.accept='image/*';i.hidden=true;i.onchange=async()=>{if(!i.files[0])return;try{await api.addPhoto(p.code,i.files[0]);build()}catch(e){say('That photo could not be read.')}};l.append(i);li.append(l)});
  if(!ul.children.length)add('ok','All photos found and every item is shown.');box.append(ul)}
const pdf=P=>api.pdf(P,M.size,c=>paint(c,P));
const fail=e=>say(e&&e.code==='declined'?'Download cancelled.':'Could not save: '+(e.message||e.code));
function seg(id,key){document.querySelectorAll(id+' button').forEach(b=>b.onclick=()=>{document.querySelectorAll(id+' button').forEach(x=>x.setAttribute('aria-pressed',x===b));M[key]=b.dataset.v;again()})}
function init(a){api=a;M.theme=api.THEMES[0];renderThemes();seg('#mtBrand','brand');
  const drop=$('#mtDrop'),f=$('#mtFile');drop.onclick=()=>f.click();drop.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();f.click()}};
  f.onchange=async()=>{if(f.files[0])await useText(await f.files[0].text(),f.files[0].name);f.value=''};
  drop.ondragover=e=>{e.preventDefault();drop.classList.add('on')};drop.ondragleave=()=>drop.classList.remove('on');
  drop.ondrop=async e=>{e.preventDefault();drop.classList.remove('on');const x=e.dataTransfer.files[0];if(x)useText(await x.text(),x.name)};
  $('#mtSample').onclick=async()=>useText(await (await fetch('lib/mt_sample.csv')).text(),'Sample (4 June 2026 prices)');
  $('#mtTpl').onclick=async()=>{try{await api.save('MT_Template.csv','State,City,Item Code,Item,MRP,SP,MT Price\nWB,,95368,Chura Poha Loose 1 Kg,59,48,40\nJH,Ranchi,4949,Tata Salt 1kg,39,29,26\n')}catch(e){fail(e)}};
  ['#mtPick','#mtBill','#mtDate'].forEach(s=>$(s).addEventListener('change',()=>M.built.length&&render()));
  $('#mtSize').onchange=e=>{M.size=e.target.value};$('#mtGo').onclick=build;
  $('#mtAll').onclick=async()=>{const b=$('#mtAll');b.disabled=true;try{const z=new JSZip();let n=0;const all=[...M.built];for(const P of all){say(`Making PDF ${++n} of ${all.length}…`);z.file(file(P),await pdf(P))}say('Zipping…');await api.save(`MT_Posters${$('#mtDate').value?'_'+$('#mtDate').value:''}.zip`,await z.generateAsync({type:'blob'}));say('Saved the ZIP.')}catch(e){fail(e)}b.disabled=false}}
window.JunctionMT={init,refresh:()=>{if(M.built.length){render();$('#mtAll').disabled=!api.canSave()}}};
})();
