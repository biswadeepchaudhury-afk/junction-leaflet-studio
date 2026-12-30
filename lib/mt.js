/* Junction Studio: Malamaal Thursday (MT) posters, one page per city, in colour or black & white.
   'mt' is the designer's own MT poster (header artwork: lib/mt_header.webp); 'leaflet' uses the leaflet's tiles, lettering and themes.
   Photos, fonts and the print pipeline come from the leaflet (passed in as api). */
(function(){
const $=s=>document.querySelector(s);
const MAX=20;
const CODE={chhattisgarh:'CG','west bengal':'WB',bihar:'BR',jharkhand:'JH'};
/* cities that had their own MT poster in June 2026; editable on screen */
const CITIES={WB:'Kolkata, Asansol, Durgapur, Raniganj',JH:'Ranchi, Hazaribagh',CG:'Raipur, Bilaspur, Korba',BR:''};
const MONTH={hi:['जनवरी','फ़रवरी','मार्च','अप्रैल','मई','जून','जुलाई','अगस्त','सितंबर','अक्टूबर','नवंबर','दिसंबर'],bn:['জানুয়ারি','ফেব্রুয়ারি','মার্চ','এপ্রিল','মে','জুন','জুলাই','আগস্ট','সেপ্টেম্বর','অক্টোবর','নভেম্বর','ডিসেম্বর']};
const T={hi:{pick:n=>`कोई भी ${n} चुनिए`,bill:v=>`₹${v} की शॉपिंग पर`,thu:'गुरुवार'},bn:{pick:n=>`যেকোনো ${n}টি বেছে নিন`,bill:v=>`মাত্র ₹${v}-এর কেনাকাটায়`,thu:'বৃহস্পতিবার'}};
/* West Bengal wording on the designer's poster is in Latin letters, as he sets it */
const TD={hi:T.hi,bn:{pick:n=>`JEKONO ${n}TI BECHHE NIN`,bill:v=>`Matro ₹${v}-er Kenakataay`}};
const BRAND={
  junction:{name:'Junction',deep:'#023B28',main:'#035C40',ink:null},
  apnamart:{name:'Apna Mart',deep:'#0A2A5E',main:'#1B4B9A',ink:{edge:'#123A80',rim:'#2E6BC9',from:[10,34,84],to:[2,14,44],shade:'#020C26'}}
};
const M={rows:[],states:[],sel:new Set(),cities:{},theme:null,brand:'junction',design:'mt',ink:'both',size:'a4',built:[],tab:null,busy:false};
let api;
const say=m=>{$('#mtStatus').textContent=m};
const digits=id=>$(id).value.replace(/\D/g,'').replace(/^0+/,'');

/* ---------- sheet ---------- */
/* the pack size at the end of a name is split off so the tile can always keep it */
function nameSize(n){n=n.replace(/\s*\|\s*Pack of 1\s*$/i,'');if(n.includes('|'))return api.splitName(n);const m=/^(.*?\S)\s+(\d[\d.]*\s*(?:kg|gms?|g|ml|ltr|l|pcs)(?:\s*\+\s*\d[\d.]*\s*(?:kg|gms?|g|ml|ltr|l|pcs))*)$/i.exec(n.trim());return m?[m[1].replace(/[\s-]+$/,''),m[2]]:[n.trim(),'']}
function loadRows(text){
  const src=text.replace(/^\uFEFF/,''),a=src.split('\n')[0].includes('\t')?src.split(/\r?\n/).filter(l=>l.trim()).map(l=>l.split('\t')):api.parseCSV(src);if(a.length<2)throw new Error('The file has no rows.');
  const h=a[0].map(x=>x.replace(/[₹]/g,'').trim().toLowerCase()),col=(...k)=>h.findIndex(x=>k.includes(x));
  const ix={st:col('state'),city:col('city'),code:col('item code'),name:col('item_name','item','name'),mrp:col('mrp','current mrp','latest mrp'),sp:col('sp','current sp','latest sp'),mt:col('mt price','mt offer','offer price'),pick:col('a4 banner','selected')};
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
  const brands=M.design==='mt'?['']:M.brand==='both'?['junction','apnamart']:[M.brand],inks=M.ink==='both'?['colour','bw']:[M.ink];
  return out.flatMap(o=>brands.flatMap(brand=>inks.map(ink=>({...o,brand,ink,design:M.design,pages:[{items:o.items}]}))))}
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
/* ---------- the designer's MT poster (his artboard is 1623 units wide) ---------- */
const HEAD_H=808,CURVE=[[0,731],[60,749],[120,764],[180,776],[240,786],[301,792],[361,797],[421,799],[481,800],[541,799],[601,796],[661,791],[721,786],[781,778],[842,769],[902,760],[962,748],[1022,736],[1082,722],[1142,707],[1202,692],[1262,675],[1322,656],[1383,637],[1443,617],[1503,596],[1563,574],[1622,551]];
const INKS={colour:{page:'#0A5B42',tile:'#068D5A',line:'#6FD98B',name:'#FFFFFF',burst:'#F3BB20',price:'#0A4A35',tab:'#E3722B'},bw:{page:'#FFFFFF',tile:'#FFFFFF',line:'#111111',name:'#000000',burst:'#111111',price:'#FFFFFF',tab:'#111111'}};
let head;
const loadHead=()=>head||(head=new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>{head=null;no(new Error('the MT header did not load'))};i.src='lib/mt_header.webp'}));
let HEAD=null;
function star(c,x,y,r,fill){c.beginPath();for(let i=0;i<24;i++){const a=i/24*Math.PI*2,q=i%2?r*.87:r;c.lineTo(x+q*Math.cos(a),y+q*Math.sin(a))}c.closePath();c.fillStyle=fill;c.strokeStyle=fill;c.lineJoin='round';c.lineWidth=r*.1;c.fill();c.stroke()}
function price(c,x,y,r,t,I){star(c,x,y,r,I.burst);c.save();c.translate(x,y);c.rotate(-.07);let f=r*1.02;do{c.font=`${f}px Anton`;f-=1}while(c.measureText(t).width>r*1.62&&f>8);c.fillStyle=I.price;c.textAlign='center';c.textBaseline='middle';c.fillText(t,0,f*.06);c.restore()}
function photo(c,p,x,y,w,h,mid){if(!p.img){c.fillStyle='#EFEFEF';api.rr(c,x+w*.1,y+h*.2,w*.8,h*.7,12);c.fill();c.fillStyle='#777';c.font='600 24px Poppins';c.textAlign='center';c.textBaseline='middle';c.fillText('photo missing',x+w/2,y+h*.55);return}
  const k=Math.min(w/p.img.width,h/p.img.height),dw=p.img.width*k,dh=p.img.height*k;c.drawImage(p.img,x+(w-dw)/2,mid?y+(h-dh)*.62:y+h-dh,dw,dh)}
function name(c,p,cx,y,w,s,I){const f=33*s;c.font=`600 ${f}px Poppins`;let F=api.fitLines(c,p.title,p.size,w,2);
  /* a variant list after a dash goes first when the name is too long; the pack size always stays */
  if(F.cut&&p.title.includes(' - '))F=api.fitLines(c,p.title.split(' - ')[0],p.size,w,2);
  let g=f;while(F.cut&&g>f*.8){g-=1;c.font=`600 ${g}px Poppins`;F=api.fitLines(c,p.title,p.size,w,2)}
  c.fillStyle=I.name;c.textAlign='center';c.textBaseline='alphabetic';F.L.forEach((l,i)=>c.fillText(l,cx,y+f*(1+i*1.24)))}
function drawMT(c,P){
  const I=INKS[P.ink],bn=api.lang(P.state)==='bn',X=TD[bn?'bn':'hi'],U=1623,V=U*api.H/api.W,k=api.W/U;c.save();c.scale(k,k);
  c.fillStyle=I.page;c.fillRect(0,0,U,V);c.drawImage(HEAD,0,0,U,HEAD_H);
  if(P.ink==='bw'){c.fillStyle='#FFFFFF';c.beginPath();c.moveTo(0,HEAD_H+2);CURVE.forEach(([x,y])=>c.lineTo(x,y));c.lineTo(U+2,CURVE[CURVE.length-1][1]);c.lineTo(U+2,HEAD_H+2);c.closePath();c.fill()}
  const n=digits('#mtPick'),bill=digits('#mtBill'),when=offerDate(bn);
  c.save();c.translate(1106,514);c.rotate(-.0925);c.textAlign='center';c.textBaseline='middle';
  if(n){c.fillStyle='#FFFFFF';api.rr(c,-262,-39,524,78,39);c.fill();c.lineWidth=3;c.strokeStyle='#6FD98B';c.stroke();c.fillStyle='#1C2B8C';const t=X.pick(n);let f=bn?41:46;do{c.font=`700 ${f}px ${bn?'Poppins':'Mukta'}`;f--}while(c.measureText(t).width>478);c.fillText(t,0,3)}
  const place=[P.city||api.STATE_NAME[P.state]||P.state,when].filter(Boolean).join(' · ');let f=39;do{c.font=`600 ${f}px Poppins, Mukta, 'Hind Siliguri', sans-serif`;f--}while(c.measureText(place).width>440&&f>16);
  const w=c.measureText(place).width,px=-w/2-14;c.fillStyle='#FFFFFF';c.fillText(place,14,78);
  c.fillStyle='#E5261C';c.beginPath();c.arc(px,71,13,Math.PI*.9,Math.PI*2.1);c.lineTo(px,97);c.closePath();c.fill();c.fillStyle='#FFFFFF';c.beginPath();c.arc(px,71,5,0,7);c.fill();c.restore();
  /* rows: the row with fewer items comes first and carries the ₹1 item in its centre */
  const items=[...P.items],N=items.length,cols=N<=2?N:N<=6?3:N<=12?4:5,R=Math.ceil(N/cols),firstN=N-(R-1)*cols;
  const one=items.findIndex(p=>p.sp===1);if(one>=0){const [o]=items.splice(one,1);items.splice(firstN<cols?Math.floor(firstN/2):0,0,o)}
  const top=858,bot=bill?V-130:V-40,pitch=(bot-top)/R,s=Math.min(pitch/438,U/cols/389,1.45),tw=294*s,th=278*s;let i=0;
  for(let r=0;r<R;r++){const m=r?cols:firstN,cw=U/m,y=top+r*pitch+(pitch-438*s)/2+30*s;
    for(let j=0;j<m;j++){const p=items[i++],cx=cw*(j+.5),x=cx-tw/2,hot=p.sp===1;
      c.fillStyle=I.tile;c.strokeStyle=I.line;c.lineWidth=3;
      if(hot){c.beginPath();c.ellipse(cx,y+th*.54,tw*.6,th*.47,0,0,7)}else api.rr(c,x,y,tw,th,22*s);c.fill();c.stroke();
      if(hot)photo(c,p,x-14*s,y-20*s,tw+4*s,th+6*s,true);else photo(c,p,x+12*s,y-30*s,tw-24*s,th+6*s);
      price(c,x+tw-(hot?14:22)*s,y+(hot?88:100)*s,(hot?84:62)*s,'₹'+api.money(p.sp),I);
      name(c,p,cx,y+th+8*s,Math.min(U/cols,cw)-22*s,s,I)}}
  if(bill){c.fillStyle=I.tab;c.beginPath();c.moveTo(428,V);c.lineTo(478,V-78);c.quadraticCurveTo(500,V-108,560,V-108);c.lineTo(1060,V-108);c.quadraticCurveTo(1122,V-108,1144,V-78);c.lineTo(1194,V);c.closePath();c.fill();
    c.fillStyle='#FFFFFF';c.textAlign='center';c.textBaseline='middle';const t=X.bill(bill);let g=bn?50:62;do{c.font=`700 ${g}px ${bn?'Poppins':'Mukta'}`;g--}while(c.measureText(t).width>640);c.fillText(t,U/2,V-48)}
  c.restore()}
/* black & white: the finished page loses its colour in one step, so every part prints as a true grey */
function paint(c,P){if(P.design==='mt')drawMT(c,P);else api.withTheme(M.theme,()=>draw(c,P));
  if(P.ink==='bw'){c.save();c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='saturation';c.fillStyle='#808080';c.fillRect(0,0,c.canvas.width,c.canvas.height);c.restore()}}

/* ---------- screen ---------- */
const nm=P=>[P.city||api.STATE_NAME[P.state]||P.state,P.brand&&M.brand==='both'?BRAND[P.brand].name:'',P.ink==='bw'?'Black & white':'Colour'].filter(Boolean).join(' · ');
const file=P=>['MT',P.brand&&BRAND[P.brand].name,P.state,P.city,P.ink==='bw'?'BW':'Colour',$('#mtDate').value,M.size.toUpperCase()].filter(Boolean).join('_').replace(/[^\w.-]+/g,'')+'.pdf';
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
  try{do{M.redo=false;await api.ready(M.theme);HEAD=await loadHead();const ps=plans();await Promise.all([...new Set(ps.flatMap(P=>P.items.map(p=>p.code)))].map(api.imgFor));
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
  const first=shown.filter(P=>P.brand===shown[0].brand&&P.ink===shown[0].ink);
  first.forEach(P=>{if(P.dropped.length)add('warn',`${P.city||api.STATE_NAME[P.state]||P.state}: a poster holds ${MAX} items. Left out: ${P.dropped.map(p=>p.title).join(', ')}`)});
  const miss=new Map();first.forEach(P=>P.items.forEach(p=>{if(!p.img)miss.set(p.code,p)}));
  miss.forEach(p=>{const li=add('bad',`No photo: ${p.code} ${p.title} `),l=document.createElement('label');l.style.cssText='display:inline;font-weight:600;color:var(--g2);cursor:pointer';l.textContent='Add photo';const i=document.createElement('input');i.type='file';i.accept='image/*';i.hidden=true;i.onchange=async()=>{if(!i.files[0])return;try{await api.addPhoto(p.code,i.files[0]);build()}catch(e){say('That photo could not be read.')}};l.append(i);li.append(l)});
  if(!ul.children.length)add('ok','All photos found and every item is shown.');box.append(ul)}
const pdf=P=>api.pdf(P,M.size,c=>paint(c,P));
const fail=e=>say(e&&e.code==='declined'?'Download cancelled.':'Could not save: '+(e.message||e.code));
function seg(id,key){document.querySelectorAll(id+' button').forEach(b=>b.onclick=()=>{document.querySelectorAll(id+' button').forEach(x=>x.setAttribute('aria-pressed',x===b));M[key]=b.dataset.v;looks();again()})}
const looks=()=>['#mtBrandBox','#mtThemeBox'].forEach(s=>$(s).hidden=M.design==='mt');
function init(a){api=a;M.theme=api.THEMES[0];renderThemes();seg('#mtBrand','brand');seg('#mtDesign','design');seg('#mtInk','ink');looks();
  $('#mtPaste').oninput=e=>{const v=e.target.value.trim();if(!v)return;if(/^https?:\/\/\S+$/.test(v)){say('A private Google Sheet can’t be read from its link. Open the tab, press Ctrl+A and Ctrl+C, then paste the cells here.');return}useText(v,'Pasted sheet');e.target.value=''};
  const drop=$('#mtDrop'),f=$('#mtFile');drop.onclick=()=>f.click();drop.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();f.click()}};
  f.onchange=async()=>{if(f.files[0])await useText(await f.files[0].text(),f.files[0].name);f.value=''};
  drop.ondragover=e=>{e.preventDefault();drop.classList.add('on')};drop.ondragleave=()=>drop.classList.remove('on');
  drop.ondrop=async e=>{e.preventDefault();drop.classList.remove('on');const x=e.dataTransfer.files[0];if(x)useText(await x.text(),x.name)};
  $('#mtSample').onclick=async()=>useText(await (await fetch('lib/mt_sample.csv')).text(),'MT of 31 Dec 2026');
  $('#mtTpl').onclick=async()=>{try{await api.save('MT_Template.csv','State,City,Item Code,Item,MRP,SP,MT Price\nWB,,95368,Chura Poha Loose 1 Kg,59,48,40\nJH,Ranchi,4949,Tata Salt 1kg,39,29,26\n')}catch(e){fail(e)}};
  ['#mtPick','#mtBill','#mtDate'].forEach(s=>$(s).addEventListener('change',()=>M.built.length&&render()));
  $('#mtSize').onchange=e=>{M.size=e.target.value};$('#mtGo').onclick=build;
  $('#mtAll').onclick=async()=>{const b=$('#mtAll');b.disabled=true;try{const z=new JSZip();let n=0;const all=[...M.built];for(const P of all){say(`Making PDF ${++n} of ${all.length}…`);z.file(file(P),await pdf(P))}say('Zipping…');await api.save(`MT_Posters${$('#mtDate').value?'_'+$('#mtDate').value:''}.zip`,await z.generateAsync({type:'blob'}));say('Saved the ZIP.')}catch(e){fail(e)}b.disabled=false}}
window.JunctionMT={init,refresh:()=>{if(M.built.length){render();$('#mtAll').disabled=!api.canSave()}}};
})();
