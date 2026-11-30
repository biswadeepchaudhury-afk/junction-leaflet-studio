/* Junction Studio: signage board + glass designs.
   Preview is drawn on canvas in screen colours; the print file is a real-size PDF written by hand so that
   flat colours keep the designer's exact CMYK ink values and artwork is embedded untouched. */
(function(){
const $=s=>document.querySelector(s);
const INK={board:[.895,.383,.817,.338],orange:[0,.613,1,0],yellow:[0,.215,1,0],lime:[.695,0,1,0],white:[0,0,0,0]};
const RGB={board:'#005B42',orange:'#F5801F',yellow:'#FFC807',lime:'#52B848',white:'#FFFFFF'};
const rgbOf=k=>{const key=k.join(',');const m={'0,0,0,0':'#FFFFFF','0.867,0.27,0.762,0.121':'#007258','0,0.613,1,0':RGB.orange,'0,0.215,1,0':RGB.yellow,'0.695,0,1,0':RGB.lime};return m[key]||'#FFFFFF'};
const WIDE_FROM=216; /* 18 ft: below this the board is Junction only */
const A={logo:null,masters:null,pv:{},ready:null,bytes:{}};
function load(){if(A.ready)return A.ready;const img=src=>new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(new Error('Could not load '+src));i.src=src});
  A.ready=(async()=>{A.logo=await fetch('lib/junction_logo.json').then(r=>r.json());A.masters=await fetch('lib/store/masters.json').then(r=>r.json());
    for(const k of ['fam','green','full2','full3','wide'])A.pv[k]=await img(`lib/store/${k}_pv.webp`)})();return A.ready}
async function icc(){if(!A.icc){const j=await fetch('lib/store/swop_icc.json').then(r=>r.json());const t=atob(j.b64),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);A.icc=u}return A.icc}
async function bytes(f){if(!A.bytes[f])A.bytes[f]=new Uint8Array(await fetch('lib/store/'+f).then(r=>{if(!r.ok)throw new Error('Could not load '+f);return r.arrayBuffer()}));return A.bytes[f]}

/* ---------- signage layout (all numbers in inches) ---------- */
function boardPlan(W,H,mode){const wide=mode==='wide'||(mode==='auto'&&W>=WIDE_FROM);const la=A.logo.aspect;const P={W,H,wide,items:[]};
  let lh,stripeTo;
  if(!wide){/* the logo always takes the same share of the board width as on the approved board, limited only by the height */lh=Math.min(.70*H,.598*W/la);const lw=lh*la,lx=(W-lw)/2;P.logo={x:lx,y:(H-lh)/2,h:lh};stripeTo=lx-.324*lh}
  else{/* proportions measured from the approved 27 x 2.5 ft board: logo | thin line | rays panel with the lettering */
    const pa=A.masters.wide.w/A.masters.wide.h;lh=.415*H;let ph=H,gap=.84*lh;let tot=lh*la+2*gap+ph*pa;const k=Math.min(1.7,.60*W/tot);lh*=k;ph*=k;gap*=k;tot*=k;
    const x0=(W-tot)/2;P.logo={x:x0,y:(H-lh)/2,h:lh};P.dash={x:x0+lh*la+gap-.0175*lh,y:H/2-.455*lh,w:.035*lh,h:.91*lh};P.tag={x:x0+lh*la+2*gap,y:(H-ph)/2,w:ph*pa,h:ph};stripeTo=x0-.7*lh;P.stripeR=P.tag.x+P.tag.w+.35*lh}
  /* stripes keep the designer's proportions relative to the logo height */
  const s=[['orange',.122],['yellow',.380],['lime',.120]],g=.148,bh=(.122+.380+.120+2*g)*lh;let y=H/2-bh/2;P.stripes=[];
  const rx=P.stripeR||W-stripeTo;if(stripeTo>.04*W)for(const [c,f] of s){P.stripes.push({c,x:0,y,w:stripeTo,h:f*lh},{c,x:rx,y,w:W-rx,h:f*lh});y+=(f+g)*lh}
  return P}
function logoPath(ctx,L,p){ctx.beginPath();for(const c of p.c){if(c[0]==='M')ctx.moveTo(L.x+c[1]*L.h,L.y+c[2]*L.h);else if(c[0]==='L')ctx.lineTo(L.x+c[1]*L.h,L.y+c[2]*L.h);else if(c[0]==='C')ctx.bezierCurveTo(L.x+c[1]*L.h,L.y+c[2]*L.h,L.x+c[3]*L.h,L.y+c[4]*L.h,L.x+c[5]*L.h,L.y+c[6]*L.h);else ctx.closePath()}}
function drawBoard(cv,P){const k=cv.width/P.W;cv.height=Math.round(P.H*k);const c=cv.getContext('2d');c.setTransform(k,0,0,k,0,0);c.fillStyle=RGB.board;c.fillRect(0,0,P.W,P.H);c.beginPath();c.rect(0,0,P.W,P.H);c.clip();
  P.stripes.forEach(s=>{c.fillStyle=RGB[s.c];c.fillRect(s.x,s.y,s.w,s.h)});
  A.logo.paths.forEach(p=>{logoPath(c,P.logo,p);if(p.f){c.fillStyle=rgbOf(p.f);c.fill()}if(p.s){c.strokeStyle='#fff';c.lineWidth=Math.max(p.w*P.logo.h,.5/k);c.stroke()}});
  if(P.wide){c.fillStyle='#fff';const d=P.dash;c.fillRect(d.x,d.y,d.w,d.h);c.drawImage(A.pv.wide,P.tag.x,P.tag.y,P.tag.w,P.tag.h)}}

/* ---------- glass layout ---------- */
const DESIGNS={fam:{name:'Family with basket',half:true},green:{name:'Product basket',half:true},full2:{name:'Full glass, 2 panels',half:false},full3:{name:'Full glass, 3 panels',half:false}};
const COVER=.45; /* a half-glass design never covers more than this share of the glass height */
/* a full-glass design blocks the view, so it is chosen automatically only for a narrow glass (3 ft or less) */
function fullFor(W,H){const r=H/W;if(r<1.8||W>36)return null;const pick=k=>{const m=A.masters[k],a=m.h/m.w;return {k,a,over:a/r}};const c=[pick('full2'),pick('full3')].filter(x=>x.over<=1.08);if(!c.length)return null;c.sort((p,q)=>Math.abs(1-p.over)-Math.abs(1-q.over));return c[0].k}
function glassPlan(W,H,design){const m=A.masters[design];const a=m.h/m.w,artH=W*a;const P={W,H,design,m,x:0,aw:W};
  if(DESIGNS[design].half){/* covers the lower part only: full width when that stays under COVER, otherwise scaled down, kept at the right, with the band carried across the rest of the glass */
    P.artH=Math.min(artH,COVER*H);P.aw=P.artH/a;P.x=W-P.aw;if(P.x<.05){P.x=0;P.aw=W}P.bandH=P.aw*m.band/m.w;P.clear=H-P.artH;P.fill=null;P.warn=''}
  else{if(artH>H){P.artH=H;P.squeeze=artH/H;P.fill=null;P.warn=P.squeeze>1.08?'This glass is too short for the full design.':''}else{P.artH=artH;P.fill=H-artH>0.05?{h:H-artH}:null;P.warn=''}}
  return P}
function drawGlass(cv,P,pxPerIn){cv.width=Math.round(P.W*pxPerIn);cv.height=Math.round(P.H*pxPerIn);const c=cv.getContext('2d');c.setTransform(pxPerIn,0,0,pxPerIn,0,0);
  c.fillStyle='#fff';c.fillRect(0,0,P.W,P.H);const im=A.pv[P.design];if(P.fill)c.drawImage(im,0,2,im.naturalWidth,2,0,0,P.W,P.fill.h+.2);if(P.x>0)c.drawImage(im,2,0,2,im.naturalHeight,0,P.H-P.artH,P.x+.1,P.artH);
  c.drawImage(im,P.x,P.H-P.artH,P.aw,P.artH);c.strokeStyle='rgba(0,0,0,.25)';c.lineWidth=1/pxPerIn;c.strokeRect(0,0,P.W,P.H)}

/* ---------- minimal PDF writer ---------- */
function PDF(Win,Hin,icc){const enc=new TextEncoder(),parts=[],offs=[];let len=0;const W=Win*72,H=Hin*72;
  const push=d=>{const b=typeof d==='string'?enc.encode(d):d;parts.push(b);len+=b.length};
  const objs=[];const add=(dict,stream)=>{objs.push({dict,stream});return objs.length};
  const f=n=>(+n.toFixed(3)).toString();let cs='';const imgs=[];
  const api={W,H,
    fill(k){cs+=k.map(f).join(' ')+' k\n'},stroke(k,w){cs+=k.map(f).join(' ')+' K '+f(w*72)+' w\n'},
    rect(x,y,w,h){cs+=`${f(x*72)} ${f(H-(y+h)*72)} ${f(w*72)} ${f(h*72)} re f\n`},
    rrect(x,y,w,h){const r=h/2,k=.5523*r,X=v=>f(v*72),Y=v=>f(H-v*72);cs+=`${X(x+r)} ${Y(y)} m ${X(x+w-r)} ${Y(y)} l ${X(x+w-r+k)} ${Y(y)} ${X(x+w)} ${Y(y+r-k)} ${X(x+w)} ${Y(y+r)} c ${X(x+w)} ${Y(y+r+k)} ${X(x+w-r+k)} ${Y(y+h)} ${X(x+w-r)} ${Y(y+h)} c ${X(x+r)} ${Y(y+h)} l ${X(x+r-k)} ${Y(y+h)} ${X(x)} ${Y(y+r+k)} ${X(x)} ${Y(y+r)} c ${X(x)} ${Y(y+r-k)} ${X(x+r-k)} ${Y(y)} ${X(x+r)} ${Y(y)} c h f\n`},
    path(L,p){const X=v=>f((L.x+v*L.h)*72),Y=v=>f(H-(L.y+v*L.h)*72);let s='';for(const c of p.c){if(c[0]==='M')s+=`${X(c[1])} ${Y(c[2])} m `;else if(c[0]==='L')s+=`${X(c[1])} ${Y(c[2])} l `;else if(c[0]==='C')s+=`${X(c[1])} ${Y(c[2])} ${X(c[3])} ${Y(c[4])} ${X(c[5])} ${Y(c[6])} c `;else s+='h '}
      if(p.f&&p.s){api.fill(p.f);api.stroke(p.s,Math.max(p.w*L.h,.01));cs+=s+'B\n'}else if(p.f){api.fill(p.f);cs+=s+'f\n'}else if(p.s){api.stroke(p.s,Math.max(p.w*L.h,.01));cs+=s+'S\n'}},
    image(jpg,pw,ph,x,y,w,h,mask){let sm='';if(mask){const mi=add(`/Type /XObject /Subtype /Image /Width ${pw} /Height ${ph} /ColorSpace /DeviceGray /BitsPerComponent 8 /Filter /DCTDecode`,mask);sm=` /SMask ${mi} 0 R`}
      const id=add(`/Type /XObject /Subtype /Image /Width ${pw} /Height ${ph} /ColorSpace /DeviceCMYK /BitsPerComponent 8 /Decode [1 0 1 0 1 0 1 0] /Filter /DCTDecode${sm}`,jpg);imgs.push(id);
      cs+=`q ${f(w*72)} 0 0 ${f(h*72)} ${f(x*72)} ${f(H-(y+h)*72)} cm /Im${id} Do Q\n`},
    blob(title){const content=add('',enc.encode(cs));const xo=imgs.map(i=>`/Im${i} ${i} 0 R`).join(' ');
      const ic=icc?add('/N 4',icc):0;const page=add(`/Type /Page /Parent ${objs.length+2} 0 R /MediaBox [0 0 ${f(W)} ${f(H)}] /Contents ${content} 0 R /Resources << ${ic?`/ColorSpace << /DefaultCMYK [/ICCBased ${ic} 0 R] >> `:''}/XObject << ${xo} >> >>`);
      const pages=add(`/Type /Pages /Kids [${page} 0 R] /Count 1`);const cat=add(`/Type /Catalog /Pages ${pages} 0 R`);const info=add(`/Title (${title.replace(/[()\\]/g,'')}) /Producer (Junction Studio)`);
      push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');objs.forEach((o,i)=>{offs[i]=len;if(o.stream){push(`${i+1} 0 obj\n<< ${o.dict} /Length ${o.stream.length} >>\nstream\n`);push(o.stream);push('\nendstream\nendobj\n')}else push(`${i+1} 0 obj\n<< ${o.dict} >>\nendobj\n`)});
      const xref=len;push(`xref\n0 ${objs.length+1}\n0000000000 65535 f \n`+offs.map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')+`trailer\n<< /Size ${objs.length+1} /Root ${cat} 0 R /Info ${info} 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
      return new Blob(parts,{type:'application/pdf'})}};
  return api}
async function boardPdf(P,title){const d=PDF(P.W,P.H,await icc());d.fill(INK.board);d.rect(0,0,P.W,P.H);P.stripes.forEach(s=>{d.fill(INK[s.c]);d.rect(s.x,s.y,s.w,s.h)});A.logo.paths.forEach(p=>d.path(P.logo,p));
  if(P.wide){d.fill(INK.white);d.rect(P.dash.x,P.dash.y,P.dash.w,P.dash.h);const m=A.masters.wide;d.image(await bytes('wide_0.jpg'),m.w,m.h,P.tag.x,P.tag.y,P.tag.w,P.tag.h)}
  return d.blob(title)}
/* The glass print file places the designer's own artwork page, as vector, so lettering and shapes stay sharp at any size. */
async function vec(k){if(!A.vec)A.vec={};if(!A.vec[k]){const m=A.masters[k],u=new Uint8Array(m.bytes);let o=0;for(const f of m.parts){const b=new Uint8Array(await fetch('lib/store/'+f).then(r=>{if(!r.ok)throw new Error('Could not load '+f);return r.arrayBuffer()}));u.set(b,o);o+=b.length}if(o!==m.bytes)throw new Error('Artwork did not load fully. Check the connection and try again.');A.vec[k]=u}return A.vec[k]}
async function glassPdf(P,title){if(!window.PDFLib)throw new Error('The PDF tool did not load. Check the connection and reload.');const {PDFDocument,cmyk}=PDFLib,m=P.m;
  const src=await PDFDocument.load(await vec(P.design)),out=await PDFDocument.create(),pg=out.addPage([P.W*72,P.H*72]),sp=src.getPage(0);
  const e=await out.embedPage(sp),{pushGraphicsState:q,popGraphicsState:Q,rectangle,clip,endPath}=PDFLib,aw=P.aw*72,ah=P.artH*72,x=P.x*72;
  /* the same embedded page is reused, clipped and stretched, to carry the artwork's own top edge up the glass and its left edge across it: exactly the designer's colours, and the photos are stored once */
  if(P.fill){const fh=P.fill.h*72+2,k=fh/4*(m.h/ah);pg.pushOperators(q(),rectangle(0,ah-2,P.W*72,fh),clip(),endPath());pg.drawPage(e,{x,y:ah-2-(m.h-8)*(ah/m.h)*k,width:aw,height:ah*k});pg.pushOperators(Q())}
  if(P.x>0){const k=(x+2)/4*(m.w/aw);pg.pushOperators(q(),rectangle(0,0,x+2,ah),clip(),endPath());pg.drawPage(e,{x:-4*(aw/m.w)*k,y:0,width:aw*k,height:ah});pg.pushOperators(Q())}
  pg.drawPage(e,{x,y:0,width:aw,height:ah});out.setTitle(title);out.setProducer('Junction Studio');
  return new Blob([await out.save()],{type:'application/pdf'})}

/* ---------- UI ---------- */
const num=v=>{const n=parseFloat(String(v).replace(/[^\d.]/g,''));return isFinite(n)&&n>0?n:0};
/* accepts 10.25, 10'3", 10 ft 3 in, 10-3 (feet-inches when the unit is feet) */
const inches=(v,unit)=>{const t=String(v||'').trim().toLowerCase();let m=t.match(/^(\d+(?:\.\d+)?)\s*(?:'|ft|feet|foot)\s*-?\s*(?:(\d+(?:\.\d+)?)\s*(?:"|''|in|inch|inches)?)?$/);if(m)return +m[1]*12+(+m[2]||0);if(unit==='ft'){m=t.match(/^(\d+)\s*-\s*(\d+(?:\.\d+)?)$/);if(m)return +m[1]*12+ +m[2]}return num(t)*(unit==='ft'?12:1)};
const clean=s=>(s||'').trim().replace(/[^\w\- ]+/g,'').replace(/\s+/g,'_')||'Store';
const fmt=n=>(Math.round(n*10)/10).toString();
const save=(name,blob)=>window.junctionSave(name,blob);
function msg(el,items){el.innerHTML='';const ul=document.createElement('ul');items.forEach(([t,c])=>{const li=document.createElement('li');li.className=c;li.textContent=t;ul.append(li)});el.append(ul)}

function initBoard(){const go=async()=>{await load();const u=$('#sbUnit').value,W=inches($('#sbW').value,u),H=inches($('#sbH').value,u),mode=$('#sbMode').value;const out=$('#sbPages'),info=$('#sbInfo'),act=$('#sbActions');act.innerHTML='';
    if(!W||!H){out.innerHTML='<div class="empty"><b>Your board appears here</b>Type the board width and height.</div>';info.innerHTML='';return}
    const notes=[];if(W<24||H<6||W>1440||H>200){msg(info,[[`A board of ${fmt(W)} × ${fmt(H)} in is outside what can be made here (width 24 to 1440 in, height 6 to 200 in). Check the unit.`,'bad']]);out.innerHTML='';return}
    const P=boardPlan(W,H,mode);out.innerHTML='';const fig=document.createElement('figure'),cv=document.createElement('canvas');cv.width=1600;cv.className='wide';drawBoard(cv,P);const cap=document.createElement('figcaption');cap.textContent=`${fmt(W)} × ${fmt(H)} in  ·  ${fmt(W/12)} × ${fmt(H/12)} ft`;fig.append(cv,cap);out.append(fig);
    notes.push([P.wide?`Junction with “हर दिन Wholesale Rates”, because the board is ${fmt(W/12)} ft wide (18 ft or more).`:`Junction only, because the board is ${fmt(W/12)} ft wide (under 18 ft).`,'ok']);
    if(mode!=='auto')notes.push(['You chose the header yourself; the 18 ft rule was not applied.','warn']);
    if(P.wide)notes.push(['The wide header follows the approved 27 × 2.5 ft board. Its lettering panel was rebuilt in the Studio, so check the first print against an approved board.','warn']);
    if(P.wide){const dpi=Math.round(A.masters.wide.w/P.tag.w);if(dpi<60)notes.push([`The lettering panel prints at about ${dpi} dots per inch on this board. Ask the printer if that is acceptable.`,'warn'])}
    if(!P.stripes.length)notes.push(['The board is too narrow for the side stripes, so only the logo is shown.','warn']);
    if(W/H>(P.wide?18.5:9))notes.push(['This board is very long for its height, so the logo is as tall as the board allows and the stripes are longer than usual.','warn']);
    msg(info,notes);const b=document.createElement('button');b.className='acc';b.textContent='Download print file (.pdf)';b.onclick=async()=>{b.disabled=true;try{await save(`${clean($('#sbStore').value)}_Signage_${fmt(W)}x${fmt(H)}in.pdf`,await boardPdf(P,'Junction signage board'))}catch(e){msg(info,[['Could not make the file: '+e.message,'bad']])}b.disabled=false};act.append(b)};
  ['#sbW','#sbH','#sbUnit','#sbMode','#sbStore'].forEach(s=>$(s).addEventListener('input',go));go()}

const G={rows:[{w:'',h:'',d:'auto'}]};
function initGlass(){const list=$('#glList');
  const render=()=>{list.innerHTML='';G.rows.forEach((r,i)=>{const d=document.createElement('div');d.className='grow';d.innerHTML=`<b>${i+1}</b><input type="text" placeholder="Width" aria-label="Glass ${i+1} width" value="${r.w}"><span>×</span><input type="text" placeholder="Height" aria-label="Glass ${i+1} height" value="${r.h}"><select aria-label="Glass ${i+1} design"><option value="auto">Auto</option>${Object.entries(DESIGNS).map(([k,v])=>`<option value="${k}">${v.name}</option>`).join('')}</select><button class="x" aria-label="Remove glass ${i+1}" ${G.rows.length<2?'disabled':''}>✕</button>`;
      const [iw,ih]=d.querySelectorAll('input'),sel=d.querySelector('select');sel.value=r.d;iw.oninput=()=>{r.w=iw.value;go()};ih.oninput=()=>{r.h=ih.value;go()};sel.onchange=()=>{r.d=sel.value;go()};d.querySelector('.x').onclick=()=>{G.rows.splice(i,1);render();go()};list.append(d)})};
  const go=async()=>{await load();const out=$('#glPages'),info=$('#glInfo'),act=$('#glActions');act.innerHTML='';out.innerHTML='';const notes=[],plans=[];let halfN=0;const halves=['fam','green'];
    const u=$('#glUnit').value;const valid=G.rows.map(r=>({W:inches(r.w,u),H:inches(r.h,u),d:r.d})).filter(r=>r.W&&r.H);
    if(!valid.length){out.innerHTML='<div class="empty"><b>Your glass designs appear here</b>Type the full width and height of each glass.</div>';info.innerHTML='';return}
    for(const r of valid){if(r.W<12||r.H<20||r.W>198||r.H>198){notes.push([`Glass ${fmt(r.W)} × ${fmt(r.H)} in is outside what can be made here (1 to 16.5 ft each way). Check the numbers and the unit.`,'bad']);continue}
      let k=r.d;if(k==='auto'){k=fullFor(r.W,r.H)||halves[halfN++%halves.length]}else if(DESIGNS[k].half)halfN++;plans.push(glassPlan(r.W,r.H,k))}
    const maxH=Math.max(...plans.map(p=>p.H),1),ppi=Math.min(4.2,360/maxH);
    plans.forEach((P,i)=>{const fig=document.createElement('figure'),cv=document.createElement('canvas');drawGlass(cv,P,ppi*2);cv.style.width=Math.round(P.W*ppi)+'px';cv.style.maxWidth='100%';cv.style.height='auto';const cap=document.createElement('figcaption');cap.textContent=`${fmt(P.W)} × ${fmt(P.H)} in · ${DESIGNS[P.design].name}`;fig.append(cv,cap);out.append(fig);
      if(P.warn)notes.push([`Glass ${i+1}: ${P.warn}`,'bad']);else if(DESIGNS[P.design].half)notes.push([`Glass ${i+1}: ${DESIGNS[P.design].name}. Covers the lower ${fmt(P.artH)} in (${Math.round(100*P.artH/P.H)}% of the glass); the top ${fmt(P.clear)} in stays clear. The solid band is ${fmt(P.bandH)} in tall.`+(P.x>0?` The glass is wide for its height, so the artwork sits at the right and the band runs across the remaining ${fmt(P.x)} in.`:''),'ok']);
      else notes.push([`Glass ${i+1}: ${DESIGNS[P.design].name}, covering the whole glass.`+(P.fill?` The green top is extended by ${fmt(P.fill.h)} in.`:'')+(P.squeeze?` The artwork is squeezed ${Math.round((P.squeeze-1)*100)}% in height to fit.`:''),P.squeeze?'warn':'ok']);
});
    const hs=plans.filter(p=>DESIGNS[p.design].half);if(hs.length>2)notes.push([`${hs.length} half-glass panels but only 2 half-glass designs are in the Studio so far, so designs repeat.`,'warn']);
    msg(info,notes);const ok=plans.filter(p=>!p.warn);if(!ok.length)return;const store=()=>clean($('#glStore').value);const name=(P)=>`${store()}_Glass_${fmt(P.W)}x${fmt(P.H)}in_${P.design}.pdf`;
    ok.forEach((P,i)=>{const b=document.createElement('button');b.textContent=`${fmt(P.W)} × ${fmt(P.H)} in (.pdf)`;b.onclick=async()=>{b.disabled=true;try{await save(name(P),await glassPdf(P,'Junction glass design'))}catch(e){msg(info,[['Could not make the file: '+e.message,'bad']])}b.disabled=false};act.append(b)});
    if(ok.length>1){const b=document.createElement('button');b.className='acc';b.textContent='Download all (.zip)';b.onclick=async()=>{b.disabled=true;try{const z=new JSZip();const seen={};for(const P of ok){let n=name(P);if(seen[n]){n=n.replace('.pdf',`_${++seen[n]}.pdf`)}else seen[n]=1;z.file(n,await glassPdf(P,'Junction glass design'))}await save(`${store()}_Glass_designs.zip`,await z.generateAsync({type:'blob',compression:'STORE'}))}catch(e){msg(info,[['Could not make the files: '+e.message,'bad']])}b.disabled=false};act.prepend(b)}};
  $('#glAdd').onclick=()=>{G.rows.push({w:'',h:G.rows[G.rows.length-1].h,d:'auto'});render();go()};$('#glStore').addEventListener('input',go);$('#glUnit').addEventListener('change',go);render();go()}

window.JunctionStore={init(){initBoard();initGlass()},_test:{load,boardPlan,boardPdf,glassPlan,glassPdf,fullFor,A}};
})();
