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
    for(const k of ['fam','green','rider','full2','full3','fam_bn','green_bn','full3_bn','wide','widebn'])A.pv[k]=await img(`lib/store/${k}_pv.webp`)})();return A.ready}
async function icc(){if(!A.icc){const j=await fetch('lib/store/swop_icc.json').then(r=>r.json());const t=atob(j.b64),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);A.icc=u}return A.icc}
async function bytes(f){if(!A.bytes[f])A.bytes[f]=new Uint8Array(await fetch('lib/store/'+f).then(r=>{if(!r.ok)throw new Error('Could not load '+f);return r.arrayBuffer()}));return A.bytes[f]}

/* ---------- signage layout (all numbers in inches) ---------- */
const FADE=.12; /* on a tall board the rays fade into the board green over this share of the design height */
function boardPlan(W,H,mode,lang){const wide=mode==='wide'||(mode==='auto'&&W>=WIDE_FROM);const la=A.logo.aspect;const P={W,H,wide,items:[]};
  let lh,stripeTo;
  if(!wide){/* the logo always takes the same share of the board width as on the approved board, limited only by the height */lh=Math.min(.70*H,.598*W/la);const lw=lh*la,lx=(W-lw)/2;P.logo={x:lx,y:(H-lh)/2,h:lh};stripeTo=lx-.324*lh}
  else{/* the designer's own 32 x 2.5 ft board, as vector. It is scaled to the board width so the logo, line and lettering keep his share of the width; a longer board gets longer stripes, a taller one more green above and below. */
    P.key=lang==='bn'?'widebn':'wide';const m=A.masters[P.key],hi=1.5*H/m.h,k=Math.min(hi,W/m.w),dw=m.w*k,dh=m.h*k;P.d={x:(W-dw)/2,y:(H-dh)/2,w:dw,h:dh};P.m=m;P.stripes=[];P.long=k===hi&&W/m.w>hi;return P}
  /* stripes keep the designer's proportions relative to the logo height */
  const s=[['orange',.122],['yellow',.380],['lime',.120]],g=.148,bh=(.122+.380+.120+2*g)*lh;let y=H/2-bh/2;P.stripes=[];
  const rx=P.stripeR||W-stripeTo;if(stripeTo>.04*W)for(const [c,f] of s){P.stripes.push({c,x:0,y,w:stripeTo,h:f*lh},{c,x:rx,y,w:W-rx,h:f*lh});y+=(f+g)*lh}
  return P}
function logoPath(ctx,L,p){ctx.beginPath();for(const c of p.c){if(c[0]==='M')ctx.moveTo(L.x+c[1]*L.h,L.y+c[2]*L.h);else if(c[0]==='L')ctx.lineTo(L.x+c[1]*L.h,L.y+c[2]*L.h);else if(c[0]==='C')ctx.bezierCurveTo(L.x+c[1]*L.h,L.y+c[2]*L.h,L.x+c[3]*L.h,L.y+c[4]*L.h,L.x+c[5]*L.h,L.y+c[6]*L.h);else ctx.closePath()}}
function drawBoard(cv,P){const k=cv.width/P.W;cv.height=Math.round(P.H*k);const c=cv.getContext('2d');c.setTransform(k,0,0,k,0,0);c.fillStyle=RGB.board;c.fillRect(0,0,P.W,P.H);c.beginPath();c.rect(0,0,P.W,P.H);c.clip();
  if(P.wide){const im=A.pv[P.key],d=P.d,bg=P.m.bgRgb.join(','),nw=im.naturalWidth,nh=im.naturalHeight;c.fillStyle=`rgb(${bg})`;c.fillRect(0,0,P.W,P.H);
    if(d.x>0){c.drawImage(im,4,0,3,nh,0,d.y,d.x+.05,d.h);c.drawImage(im,nw-7,0,3,nh,d.x+d.w-.05,d.y,d.x+.05,d.h)}
    c.drawImage(im,d.x,d.y,d.w,d.h);
    if(d.y>0){const f=FADE*d.h;let g=c.createLinearGradient(0,d.y,0,d.y+f);g.addColorStop(0,`rgba(${bg},1)`);g.addColorStop(1,`rgba(${bg},0)`);c.fillStyle=g;c.fillRect(0,d.y-.05,P.W,f+.05);g=c.createLinearGradient(0,d.y+d.h,0,d.y+d.h-f);g.addColorStop(0,`rgba(${bg},1)`);g.addColorStop(1,`rgba(${bg},0)`);c.fillStyle=g;c.fillRect(0,d.y+d.h-f,P.W,f+.05)}
    return}
  P.stripes.forEach(s=>{c.fillStyle=RGB[s.c];c.fillRect(s.x,s.y,s.w,s.h)});
  A.logo.paths.forEach(p=>{logoPath(c,P.logo,p);if(p.f){c.fillStyle=rgbOf(p.f);c.fill()}if(p.s){c.strokeStyle='#fff';c.lineWidth=Math.max(p.w*P.logo.h,.5/k);c.stroke()}});
}

/* ---------- glass layout ---------- */
const DESIGNS={fam:{name:'Family with basket',half:true,crop:.06,cropRight:true},green:{name:'Product basket',half:true,crop:.02},rider:{name:'Delivery rider',half:true,crop:.02,cropRight:true},full2:{name:'Full glass, 2 panels',half:false},full3:{name:'Full glass, 3 panels',half:false},
  fam_bn:{name:'Family with basket (Bengali)',half:true,crop:.06,cropRight:true},green_bn:{name:'Product basket (Bengali)',half:true,crop:.02},full3_bn:{name:'Full glass, 3 panels (Bengali)',half:false}};
const COVER=.30; /* a half-glass design covers this share of the glass height */
/* a full-glass design blocks the view, so it is chosen automatically only for a narrow glass (3 ft or less) */
function fullFor(W,H){const r=H/W;if(r<1.8||W>36)return null;const pick=k=>{const m=A.masters[k],a=m.h/m.w;return {k,a,over:a/r}};const c=[pick('full2'),pick('full3')].filter(x=>x.over<=1.08);if(!c.length)return null;c.sort((p,q)=>Math.abs(1-p.over)-Math.abs(1-q.over));return c[0].k}
function glassPlan(W,H,design){const m=A.masters[design];const a=m.h/m.w,artH=W*a;const P={W,H,design,m,x:0,aw:W};
  if(DESIGNS[design].half){/* always COVER of the glass height. Wider glass: the artwork sits at the right and its band is carried across. Narrower glass: a little of the artwork's plain edge may be trimmed; beyond that the design stays at full width and covers less. */
    P.aw=COVER*H/a;const max=W/(1-DESIGNS[design].crop);if(P.aw>max)P.aw=max;P.artH=P.aw*a;P.x=W-P.aw;if(Math.abs(P.x)<.05){P.x=0;P.aw=W}if(P.x<0&&DESIGNS[design].cropRight)P.x=0;P.bandH=P.aw*m.band/m.w;P.clear=H-P.artH;P.cover=P.artH/H;P.fill=null;P.warn=''}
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
async function boardPdf(P,title){if(P.wide)return wideBoardPdf(P,title);const d=PDF(P.W,P.H,await icc());d.fill(INK.board);d.rect(0,0,P.W,P.H);P.stripes.forEach(s=>{d.fill(INK[s.c]);d.rect(s.x,s.y,s.w,s.h)});A.logo.paths.forEach(p=>d.path(P.logo,p));
  return d.blob(title)}
async function wideBoardPdf(P,title){if(!window.PDFLib)throw new Error('The PDF tool did not load. Check the connection and reload.');const {PDFDocument,cmyk,pushGraphicsState:q,popGraphicsState:Q,rectangle,clip,endPath}=PDFLib,m=P.m,d=P.d;
  const src=await PDFDocument.load(await vec(P.key)),out=await PDFDocument.create(),pg=out.addPage([P.W*72,P.H*72]),e=await out.embedPage(src.getPage(0)),bg=cmyk(...m.bg);
  const x=d.x*72,y=d.y*72,w=d.w*72,h=d.h*72,PW=P.W*72;pg.drawRectangle({x:0,y:0,width:PW,height:P.H*72,color:bg});
  if(x>0){/* carry the stripes out to both ends by stretching the artwork's own edge */const k=(x+2)/4*(m.w/w);pg.pushOperators(q(),rectangle(0,y,x+2,h),clip(),endPath());pg.drawPage(e,{x:-4*(w/m.w)*k,y,width:w*k,height:h});pg.pushOperators(Q(),q(),rectangle(x+w-2,y,x+2,h),clip(),endPath());pg.drawPage(e,{x:x+w-2-(m.w-8)*(w/m.w)*k,y,width:w*k,height:h});pg.pushOperators(Q())}
  pg.drawPage(e,{x,y,width:w,height:h});
  if(y>0){const n=24,f=FADE*h,sh=f/n;for(let i=0;i<n;i++){const o=1-(i+.5)/n;pg.drawRectangle({x:0,y:y+h-(i+1)*sh,width:PW,height:sh+.3,color:bg,opacity:o});pg.drawRectangle({x:0,y:y+i*sh-.3,width:PW,height:sh+.3,color:bg,opacity:o})}}
  out.setTitle(title);out.setProducer('Junction Studio');return new Blob([await out.save()],{type:'application/pdf'})}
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

/* the wide header's lettering follows the state's language */
const STATES={BR:{name:'Bihar',lang:'hi'},CG:{name:'Chhattisgarh',lang:'hi'},JH:{name:'Jharkhand',lang:'hi'},WB:{name:'West Bengal',lang:'bn'}};
const HEADLINE={hi:'हर दिन Wholesale Rates, बिना किसी शर्त के',bn:'প্রতিদিন Wholesale Rates, বিনা কোনো শর্তে'};
function initBoard(){const go=async()=>{await load();const u=$('#sbUnit').value,W=inches($('#sbW').value,u),H=inches($('#sbH').value,u),mode=$('#sbMode').value,st=STATES[$('#sbState').value];const out=$('#sbPages'),info=$('#sbInfo'),act=$('#sbActions');act.innerHTML='';
    if(!W||!H){out.innerHTML='<div class="empty"><b>Your board appears here</b>Type the board width and height.</div>';info.innerHTML='';return}
    const notes=[];if(W<24||H<6||W>1440||H>200){msg(info,[[`A board of ${fmt(W)} × ${fmt(H)} in is outside what can be made here (width 24 to 1440 in, height 6 to 200 in). Check the unit.`,'bad']]);out.innerHTML='';return}
    const P=boardPlan(W,H,mode,st?st.lang:'hi');out.innerHTML='';const fig=document.createElement('figure'),cv=document.createElement('canvas');cv.width=1600;cv.className='wide';drawBoard(cv,P);const cap=document.createElement('figcaption');cap.textContent=`${fmt(W)} × ${fmt(H)} in  ·  ${fmt(W/12)} × ${fmt(H/12)} ft`;fig.append(cv,cap);out.append(fig);
    notes.push([P.wide?`Junction with “${HEADLINE[st?st.lang:'hi']}”, because the board is ${fmt(W/12)} ft wide (18 ft or more).`:`Junction only, because the board is ${fmt(W/12)} ft wide (under 18 ft). This board has no lettering, so it is the same in every state.`,'ok']);
    if(P.wide&&st)notes.push([`${st.name}: the lettering is in ${st.lang==='bn'?'Bengali':'Hindi'}.`,'ok']);
    if(P.wide&&st&&st.lang==='bn')notes.push(['The Bengali lettering was set in the Studio in the designer’s colours and style. Have a Bengali reader check the wording before the first print.','warn']);
    const need=P.wide&&!st;if(need)notes.push(['Choose the state. The lettering on this board changes with the state’s language (Bengali for West Bengal, Hindi for the others).','bad']);
    if(mode!=='auto')notes.push(['You chose the header yourself; the 18 ft rule was not applied.','warn']);
    if(P.wide&&!(st&&st.lang==='bn'))notes.push(['This is the designer’s own 32 × 2.5 ft board artwork, placed as vector, so it prints sharp at any size.','ok']);
    if(P.wide&&P.d.y>.5)notes.push([`This board is tall for its width, so there is ${fmt(P.d.y)} in of plain green above and below the header.`,'ok']);
    if(!P.wide&&!P.stripes.length)notes.push(['The board is too narrow for the side stripes, so only the logo is shown.','warn']);
    if(P.wide?P.long:W/H>9)notes.push(['This board is very long for its height, so the logo is as tall as the board allows and the stripes are longer than usual.','warn']);
    msg(info,notes);if(need)return;const b=document.createElement('button');b.className='acc';b.textContent='Download print file (.pdf)';b.onclick=async()=>{b.disabled=true;try{await save(`${clean($('#sbStore').value)}_${$('#sbState').value?$('#sbState').value+'_':''}Signage_${fmt(W)}x${fmt(H)}in.pdf`,await boardPdf(P,'Junction signage board'))}catch(e){msg(info,[['Could not make the file: '+e.message,'bad']])}b.disabled=false};act.append(b)};
  ['#sbW','#sbH','#sbUnit','#sbMode','#sbStore','#sbState'].forEach(s=>$(s).addEventListener('input',go));go()}

const G={rows:[{w:'',h:''}]};
/* Which design goes on which glass. Nobody picks by hand: a narrow glass gets a full-glass design, every other glass a half-glass design, and the designs are shared out so that no two glasses of a store carry the same one while there are enough designs, and never two the same side by side. */
/* the designs each language has: Hindi for Bihar, Chhattisgarh and Jharkhand, the designer's Bengali set for West Bengal */
const SETS={hi:{half:['fam','green','rider'],full:['full2','full3']},bn:{half:['fam_bn','green_bn'],full:['full3_bn']}};
function fullOptions(W,H,lang){const r=H/W;if(r<1.8||W>36)return [];return SETS[lang||'hi'].full.map(k=>{const m=A.masters[k],a=m.h/m.w;return {k,over:a/r}}).filter(o=>o.over<=1.08).sort((x,y)=>Math.abs(1-x.over)-Math.abs(1-y.over)).map(o=>o.k)}
function perms(a,n){if(!n)return [[]];const out=[];a.forEach((x,i)=>perms(a.filter((_,j)=>j!==i),n-1).forEach(p=>out.push([x,...p])));return out}
function misfit(W,H,k){const P=glassPlan(W,H,k);return Math.max(0,COVER-P.cover)*300+(P.x>0?P.x/W*10:0)}
function assign(gl,lang){const HALVES=SETS[lang||'hi'].half;const out=gl.map(()=>null),hi=[];let lastFull=null;
  gl.forEach((g,i)=>{const o=fullOptions(g.W,g.H,lang);if(!o.length){hi.push(i);return}out[i]=o.length>1&&o[0]===lastFull?o[1]:o[0];lastFull=out[i]});
  if(hi.length){const n=Math.min(hi.length,HALVES.length);let best=null,bs=1e9;for(const p of perms(HALVES,n)){let sc=0;hi.forEach((gi,j)=>sc+=misfit(gl[gi].W,gl[gi].H,p[j%n]));if(sc<bs-1e-9){bs=sc;best=p}}hi.forEach((gi,j)=>out[gi]=best[j%n])}
  return out}
function initGlass(){const list=$('#glList'),goBtn=$('#glGo');
  const stale=()=>{$('#glActions').innerHTML='';$('#glPages').innerHTML='<div class="empty"><b>Your glass designs appear here</b>Type the full width and height of every glass of the store, then press Generate designs.</div>';$('#glInfo').innerHTML=''};
  const render=()=>{list.innerHTML='';G.rows.forEach((r,i)=>{const d=document.createElement('div');d.className='grow';d.innerHTML=`<b>${i+1}</b><input type="text" placeholder="Width" aria-label="Glass ${i+1} width" value="${r.w}"><span>×</span><input type="text" placeholder="Height" aria-label="Glass ${i+1} height" value="${r.h}"><button class="x" aria-label="Remove glass ${i+1}" ${G.rows.length<2?'disabled':''}>✕</button>`;
      const [iw,ih]=d.querySelectorAll('input');iw.oninput=()=>{r.w=iw.value;stale()};ih.oninput=()=>{r.h=ih.value;stale()};d.querySelector('.x').onclick=()=>{G.rows.splice(i,1);render();stale()};list.append(d)})};
  const go=async()=>{await load();const out=$('#glPages'),info=$('#glInfo'),act=$('#glActions');act.innerHTML='';out.innerHTML='';const notes=[];
    const u=$('#glUnit').value;const typed=G.rows.map(r=>({W:inches(r.w,u),H:inches(r.h,u)})).filter(r=>r.W&&r.H);
    if(!typed.length){stale();msg(info,[['Type the width and height of at least one glass first.','warn']]);return}
    const valid=typed.filter(r=>{const bad=r.W<12||r.H<20||r.W>198||r.H>198;if(bad)notes.push([`Glass ${fmt(r.W)} × ${fmt(r.H)} in is outside what can be made here (1 to 16.5 ft each way). Check the numbers and the unit.`,'bad']);return !bad});
    const st=STATES[$('#glState').value];if(!st){stale();msg(info,[['Choose the state first. West Bengal gets the Bengali designs; Bihar, Chhattisgarh and Jharkhand get the Hindi ones.','bad']]);return}
    const HALVES=SETS[st.lang].half;notes.push([`${st.name}: ${st.lang==='bn'?'Bengali':'Hindi'} designs.`,'ok']);
    const picks=assign(valid,st.lang),plans=valid.map((r,i)=>glassPlan(r.W,r.H,picks[i]));if(!plans.length){msg(info,notes);return}
    const maxH=Math.max(...plans.map(p=>p.H),1),ppi=Math.min(4.2,360/maxH);
    plans.forEach((P,i)=>{const fig=document.createElement('figure'),cv=document.createElement('canvas');drawGlass(cv,P,ppi*2);cv.style.width=Math.round(P.W*ppi)+'px';cv.style.maxWidth='100%';cv.style.height='auto';const cap=document.createElement('figcaption');cap.textContent=`${fmt(P.W)} × ${fmt(P.H)} in · ${DESIGNS[P.design].name}`;fig.append(cv,cap);out.append(fig);
      if(P.warn)notes.push([`Glass ${i+1}: ${P.warn}`,'bad']);else if(DESIGNS[P.design].half)notes.push([`Glass ${i+1}: ${DESIGNS[P.design].name}. Covers the lower ${fmt(P.artH)} in (${Math.round(100*P.artH/P.H)}% of the glass); the top ${fmt(P.clear)} in stays clear. The solid band is ${fmt(P.bandH)} in tall.`+(P.x>.5?` The artwork sits at the right and the band runs across the remaining ${fmt(P.x)} in.`:'')+(P.cover<COVER-.005?` This glass is narrow for its height, so the design cannot reach ${Math.round(COVER*100)}% without cutting its lettering.`:''),P.cover<COVER-.005?'warn':'ok']);
      else notes.push([`Glass ${i+1}: ${DESIGNS[P.design].name}, covering the whole glass.`+(P.fill?` The green top is extended by ${fmt(P.fill.h)} in.`:'')+(P.squeeze?` The artwork is squeezed ${Math.round((P.squeeze-1)*100)}% in height to fit.`:''),P.squeeze?'warn':'ok']);
});
    const hs=plans.filter(p=>DESIGNS[p.design].half);if(hs.length>HALVES.length)notes.push([`This store has ${hs.length} half-glass panels and there are ${HALVES.length} half-glass designs, so designs repeat, but never on two glasses side by side.`,'warn']);else if(plans.length>1&&new Set(plans.map(p=>p.design)).size===plans.length)notes.unshift([`Every glass has its own design: ${plans.length} glasses, ${plans.length} different designs.`,'ok']);
    msg(info,notes);const ok=plans.filter(p=>!p.warn);if(!ok.length)return;const store=()=>clean($('#glStore').value);const name=(P)=>`${store()}_${$('#glState').value}_Glass_${fmt(P.W)}x${fmt(P.H)}in_${P.design}.pdf`;
    ok.forEach((P,i)=>{const b=document.createElement('button');b.textContent=`${fmt(P.W)} × ${fmt(P.H)} in (.pdf)`;b.onclick=async()=>{b.disabled=true;try{await save(name(P),await glassPdf(P,'Junction glass design'))}catch(e){msg(info,[['Could not make the file: '+e.message,'bad']])}b.disabled=false};act.append(b)});
    if(ok.length>1){const b=document.createElement('button');b.className='acc';b.textContent=`Download all ${ok.length} print files (.zip)`;b.onclick=async()=>{b.disabled=true;try{const z=new JSZip();const seen={};for(const P of ok){let n=name(P);if(seen[n]){n=n.replace('.pdf',`_${++seen[n]}.pdf`)}else seen[n]=1;z.file(n,await glassPdf(P,'Junction glass design'))}await save(`${store()}_Glass_designs.zip`,await z.generateAsync({type:'blob',compression:'STORE'}))}catch(e){msg(info,[['Could not make the files: '+e.message,'bad']])}b.disabled=false};act.prepend(b)}};
  $('#glAdd').onclick=()=>{G.rows.push({w:'',h:G.rows[G.rows.length-1].h});render();stale();const f=list.querySelectorAll('.grow input');f[f.length-2].focus()};$('#glUnit').addEventListener('change',stale);$('#glState').addEventListener('change',stale);goBtn.onclick=async()=>{goBtn.disabled=true;try{await go()}catch(e){msg($('#glInfo'),[['Could not make the designs: '+e.message,'bad']])}goBtn.disabled=false};render();stale()}

/* Design gallery: every design of the chosen state is on view, each with its own size boxes, so one design can be made at any size. */
function initGallery(){const box=$('#glGallery');
  const draw=async()=>{const st=STATES[$('#glState').value];if(!st){box.innerHTML='<div class="empty"><b>Choose the state to see its designs</b>West Bengal shows the Bengali designs; Bihar, Chhattisgarh and Jharkhand show the Hindi ones.</div>';return}
    await load();box.innerHTML='';const set=SETS[st.lang];
    [...set.half,...set.full].forEach(k=>{const D=DESIGNS[k],half=D.half,c=document.createElement('div');c.className='gcard';
      c.innerHTML=`<div class="gthumb"><img alt="${D.name}" src="${A.pv[k].src}"></div><h3>${D.name}</h3><p class="hint">${half?'Half glass: covers the lower 30%, the rest stays clear.':'Full glass: for a narrow glass, 3 ft wide or less.'}</p><div class="grow gsize"><input type="text" placeholder="Width" aria-label="${D.name} width"><span>×</span><input type="text" placeholder="Height" aria-label="${D.name} height"><button class="pri">Generate</button></div><div class="gout"></div>`;
      const [iw,ih]=c.querySelectorAll('input'),btn=c.querySelector('button'),out=c.querySelector('.gout');
      const make=()=>{out.innerHTML='';const u=$('#glUnit').value,W=inches(iw.value,u),H=inches(ih.value,u),ns=[],box2=document.createElement('div'),note=(t,cls)=>{ns.push([t,cls]);msg(box2,ns);if(!box2.parentNode)out.append(box2)};box2.className='issues';box2.style.width='100%';
        if(!W||!H){note(`Type the full width and height of the glass in ${u==='ft'?'feet':'inches'}.`,'warn');return}
        if(W<12||H<20||W>198||H>198){note('That size is outside what can be made here (1 to 16.5 ft each way). Check the numbers and the unit.','bad');return}
        const P=glassPlan(W,H,k);if(P.warn){note(P.warn,'bad');return}
        const cv=document.createElement('canvas'),ppi=Math.min(4.2,300/Math.max(H,1));drawGlass(cv,P,ppi*2);cv.style.width=Math.round(W*ppi)+'px';cv.style.maxWidth='100%';cv.style.height='auto';out.append(cv);
        if(half)note(`${fmt(W)} × ${fmt(H)} in. Covers the lower ${fmt(P.artH)} in (${Math.round(100*P.artH/P.H)}%); the top ${fmt(P.clear)} in stays clear.`+(P.x>.5?` The artwork sits at the right and the band runs across the remaining ${fmt(P.x)} in.`:'')+(P.cover<COVER-.005?' This glass is narrow for its height, so the design cannot reach 30% without cutting its lettering.':''),P.cover<COVER-.005?'warn':'ok');
        else note(`${fmt(W)} × ${fmt(H)} in, covering the whole glass.`+(P.fill?` The green top is extended by ${fmt(P.fill.h)} in.`:'')+(P.squeeze?` The artwork is squeezed ${Math.round((P.squeeze-1)*100)}% in height to fit.`:'')+(W>36?' This glass is wider than 3 ft, so a full design will block the view into the store.':''),P.squeeze||W>36?'warn':'ok');
        const b=document.createElement('button');b.className='acc';b.textContent='Download print file (.pdf)';b.onclick=async()=>{b.disabled=true;try{await save(`${clean($('#glStore').value)}_${$('#glState').value}_Glass_${fmt(W)}x${fmt(H)}in_${k}.pdf`,await glassPdf(P,'Junction glass design'))}catch(e){note('Could not make the file: '+e.message,'bad')}b.disabled=false};out.append(b)};
      btn.onclick=make;[iw,ih].forEach(i=>i.addEventListener('keydown',e=>{if(e.key==='Enter')make()}));box.append(c)})};
  $('#glState').addEventListener('change',draw);$('#glUnit').addEventListener('change',()=>box.querySelectorAll('.gout').forEach(o=>o.innerHTML=''));draw()}

window.JunctionStore={init(){initBoard();initGlass();initGallery()},_test:{load,boardPlan,boardPdf,glassPlan,glassPdf,fullFor,assign,SETS,A}};
})();
