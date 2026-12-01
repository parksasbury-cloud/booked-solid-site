/* Booked Solid booking page engine: ONE engine, per-industry presets (presets.js).
   Demo pages (sample data or a prospect's demo) and live pages (window.PROSPECT.live: a real shop's booking page, /book/?shop=...,
   whose services, hours, open times and bookings come from the Booked Solid API, the same calendar the shop's phone line books into).
   All art is drawn here as SVG (made by us, no third-party images). Nothing here sends texts. */
(function(){
const API='https://booked-api-w3kvqqmraq-uc.a.run.app';
const P=Object.assign({},window.PRESETS[window.IND],window.PROSPECT||{}),$=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const root=document.documentElement.style;
['brand:color','accent:accent','bg:bg','ink:ink','card:card','muted:muted','r:radius','fh:fontH'].forEach(p=>{const[a,b]=p.split(':');root.setProperty('--'+a,P[b])});
const lum=h=>{const n=parseInt(h.slice(1),16),f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(n>>16)+.7152*f(n>>8&255)+.0722*f(n&255)};
const dark=lum(P.bg)<.2;root.setProperty('--hl',dark?P.accent:P.color);root.setProperty('--line',dark?'#ffffff22':'#00000018');
if(P.upper)document.body.classList.add('up');if(dark)document.body.classList.add('dark');
/* first-party demo-view beacon (prospect pages only; no cookies, no third parties; own visits excluded via ?test=1) */
(function(){try{if(/[?&]test=1/.test(location.search))localStorage.setItem('bs_own','1');if(!P.prospect)return;
const id=(location.pathname.match(/\/p\/([a-f0-9]{10})\//)||[])[1];if(!id)return;const own=localStorage.getItem('bs_own')?1:0;
const ping=ev=>{try{fetch(API+'/api/demo-view',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({id,ev,own})}).catch(()=>{})}catch(e){}};
window.__bsPing=ping;ping('view');
let sentB=0,sentS=0;document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('a[href]');if(!a)return;const h=a.getAttribute('href');
if(h==='#book'&&!sentB){sentB=1;ping('book')}else if(h==='/'&&!sentS){sentS=1;ping('signup')}},true)}catch(e){}})();
document.title=(P.bizText||P.biz)+(P.live?' · Book online':' · Book online (Booked Solid demo)');
const CONTACT='eatsaiofficial@gmail.com';
const money=n=>'$'+(n%1?n.toFixed(2):n);
const durTxt=m=>m>=60?(m/60%1?(m/60).toFixed(1):m/60)+' hr':m+' min';
const fmt=m=>{const h=Math.floor(m/60)%24,mm=m%60;return((h+11)%12+1)+':'+String(mm).padStart(2,'0')+(h<12?' AM':' PM')};
const MS=['January','February','March','April','May','June','July','August','September','October','November','December'];
const key=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const dlong=d=>d.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'});
function shopNow(){
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:P.tz||'America/Los_Angeles',year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',hourCycle:'h23'}).formatToParts(new Date()).map(p=>[p.type,p.value]));
 return {day:new Date(+parts.year,+parts.month-1,+parts.day,12),minute:+parts.hour*60+ +parts.minute}}
const today=shopNow().day;today.setHours(0,0,0,0);
const nth=(y,m,dow,n)=>{const d=new Date(y,m,1);let c=0;while(1){if(d.getDay()===dow&&++c===n)return d.getDate();d.setDate(d.getDate()+1)}};
const lastMon=(y,m)=>{const d=new Date(y,m+1,0);while(d.getDay()!==1)d.setDate(d.getDate()-1);return d.getDate()};
function holiday(d){const y=d.getFullYear(),m=d.getMonth(),n=d.getDate();
 if(m===0&&n===1)return"New Year's Day";if(m===6&&n===4)return"Independence Day";if(m===11&&n===25)return"Christmas Day";if(m===11&&n===24)return"Christmas Eve";if(m===11&&n===31)return"New Year's Eve";
 if(m===10&&n===nth(y,10,4,4))return"Thanksgiving";if(m===4&&n===lastMon(y,4))return"Memorial Day";if(m===8&&n===nth(y,8,1,1))return"Labor Day";return null}
const hash=s=>{let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0};
const rng=seed=>()=>{seed=Math.imul(seed^seed>>>15,2246822507)>>>0;seed=(seed+0x9e3779b9)>>>0;return(seed>>>8)/16777216};
const busyCache={};
function busy(d,staff){const k=key(d)+staff;if(busyCache[k])return busyCache[k];const r=rng(hash(k)),out=[],n=Math.floor(r()*3);
 for(let i=0;i<n;i++){const len=[60,90][Math.floor(r()*2)],steps=Math.max(1,Math.floor(((P.close-P.open)*60-len)/P.step));const s=P.open*60+Math.floor(r()*steps)*P.step;out.push([s,s+len])}
 return busyCache[k]=out}
const st={view:'customer',svc:null,add:new Set(),staff:null,zip:'',zipOk:false,zipTried:false,freq:'once',month:0,day:null,time:null,done:false,avail:{},result:null};
const staffFor=i=>P.staff.filter(x=>x.svcs.includes(i));
const dur=()=>st.svc.min+[...st.add].reduce((a,i)=>a+P.addons[i].min,0);
const total=()=>st.svc.price+[...st.add].reduce((a,i)=>a+P.addons[i].price,0);
const dayState=d=>{if(P.live){if(d<today)return{ok:false,why:'past'};if(P.closed.includes(d.getDay()))return{ok:false,why:'Closed'};const h=P.holidays&&holiday(d);if(h)return{ok:false,why:h+' (closed)'};return{ok:true,open:null}}
 if(d<=today)return{ok:false,why:'past'};if(P.closed.includes(d.getDay()))return{ok:false,why:'Closed'};const h=holiday(d);if(h)return{ok:false,why:h+' (closed)'};
 const open=slotsFor(d).filter(x=>x.free).length;return open?{ok:true,open}:{ok:false,why:'Fully booked'}};
/* live pages: the open times the API returned for that day (the same calendar the shop's phone line books into) */
function slotsFor(d){if(P.live){const L=st.avail[key(d)];return L&&L.times?L.times.map(t=>{const[h,m]=t.time.split(':');return{m:+h*60+ +m,free:true,who:t.staff[0]}}):[]}
 if(!st.svc)return[];const names=st.staff==='any'?staffFor(st.svc.i).map(x=>x.name):[st.staff],len=dur(),out=[];
 for(let m=P.open*60;m+len<=P.close*60;m+=P.step){const who=names.find(n=>!busy(d,n).some(([a,b])=>m<b&&m+len>a));out.push({m,free:!!who,who})}return out}
/* ---------- art ---------- */
const svg=(w,h,inner,cls,label)=>`<svg class="${cls||''}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" ${label?`role="img" aria-label="${label}"`:'aria-hidden="true"'}>${inner}</svg>`;
const hsl=(h,s,l,a)=>`hsl(${h} ${s}% ${l}%${a!=null?' / '+a:''})`;
function motif(n,c){const L=`fill="none" stroke="${c}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"`;
 const M={
 lotus:()=>[0,-60,60,-30,30].map(a=>`<ellipse cx="50" cy="52" rx="9" ry="26" transform="rotate(${a} 50 78)" ${L}/>`).join('')+`<path d="M18 80h64" ${L}/>`,
 dagger:()=>`<path d="M50 10l7 50H43zM36 60h28M50 60v26M45 86h10" ${L}/>`,
 geo:()=>[40,30,20,10].map((r,i)=>`<polygon points="${[0,1,2,3,4,5].map(k=>(50+r*Math.cos(k*Math.PI/3+i*.3)).toFixed(1)+','+(50+r*Math.sin(k*Math.PI/3+i*.3)).toFixed(1)).join(' ')}" ${L}/>`).join(''),
 rose:()=>`<path d="M50 50m0-4a4 4 0 1 1-4 4 9 9 0 1 1 9 9 15 15 0 1 1-15-15 22 22 0 1 1 22 22" ${L}/><path d="M50 84v10M50 90l-10-6M50 92l10-6" ${L}/>`,
 wave:()=>[30,45,60,75].map(y=>`<path d="M8 ${y}q10-14 21 0t21 0t21 0t21 0" ${L}/>`).join(''),
 moon:()=>`<path d="M62 18a32 32 0 1 0 20 52 26 26 0 0 1-20-52z" ${L}/><circle cx="76" cy="26" r="2" fill="${c}"/><circle cx="84" cy="40" r="1.6" fill="${c}"/>`,
 car:()=>`<path d="M10 62h80v-8l-12-4-10-14H34L24 50l-14 4z" ${L}/><circle cx="30" cy="64" r="8" ${L}/><circle cx="72" cy="64" r="8" ${L}/>`,
 dog:()=>`<circle cx="50" cy="54" r="22" ${L}/><path d="M32 40c-14-2-16 16-12 26M68 40c14-2 16 16 12 26" ${L}/><circle cx="42" cy="52" r="2.5" fill="${c}"/><circle cx="58" cy="52" r="2.5" fill="${c}"/><path d="M45 64q5 5 10 0" ${L}/>`,
 kitchen:()=>`<rect x="12" y="40" width="76" height="40" rx="3" ${L}/><path d="M12 56h76M32 40V80M60 24v16M52 24h16" ${L}/>`,
 bath:()=>`<path d="M14 52h72v10a16 16 0 0 1-16 16H30A16 16 0 0 1 14 62zM24 52V30a8 8 0 0 1 16 0" ${L}/>`,
 living:()=>`<path d="M16 62V46a8 8 0 0 1 8-8h52a8 8 0 0 1 8 8v16M10 62h80v14H10zM20 76v6M80 76v6" ${L}/>`,
 bedroom:()=>`<path d="M12 74V36M12 58h76v16M88 58V46a8 8 0 0 0-8-8H46v20" ${L}/><rect x="20" y="46" width="20" height="12" rx="4" ${L}/>`,
 room:()=>`<rect x="14" y="52" width="72" height="16" rx="6" ${L}/><path d="M22 68v14M78 68v14M30 52c0-10 8-14 20-14s20 4 20 14" ${L}/>`,
 stones:()=>`<ellipse cx="50" cy="76" rx="26" ry="9" ${L}/><ellipse cx="50" cy="60" rx="19" ry="7" ${L}/><ellipse cx="50" cy="46" rx="12" ry="5" ${L}/><path d="M24 30q4-12 12-14M76 30q-4-12-12-14" ${L}/>`,
 herbs:()=>`<path d="M50 90V30M50 70q-20-6-22-24 18 2 22 24zM50 56q20-6 22-24-18 2-22 24z" ${L}/>`,
 lounge:()=>`<path d="M20 70V50q0-12 12-12h36q12 0 12 12v20M14 70h72v10H14z" ${L}/><circle cx="50" cy="24" r="6" ${L}/>`,
 spark:()=>`<path d="M50 14l6 24 24 6-24 6-6 24-6-24-24-6 24-6zM80 70l3 9 9 3-9 3-3 9-3-9-9-3 9-3z" ${L}/>`};
 return(M[n]||M.geo)()}
function tile(name,hue,i){const bgc=dark?hsl(hue,28,13+i%3*2):hsl(hue,45,90-i%3*3),fg=dark?hsl(hue,60,68):hsl(hue,45,32);
 return svg(100,100,`<rect width="100" height="100" fill="${bgc}"/><circle cx="${20+i*13%60}" cy="${15+i*29%50}" r="${26+i%3*8}" fill="${hsl(hue,50,dark?22:80,.5)}"/><g transform="translate(6 6) scale(.88)">${motif(name,fg)}</g>`,'tile',name+' sample illustration')}
function cover(){const c=P.color,a=P.accent,h=hash(window.IND)%360;
 const pat={tattoo:()=>[0,1,2,3,4,5].map(i=>`<g transform="translate(${i*140-20} ${(i%2)*40+10}) scale(1.4)" opacity=".28">${motif(['lotus','dagger','geo','rose','moon','wave'][i],a)}</g>`).join(''),
 detailing:()=>`<g opacity=".35"><path d="M-20 210q200-70 420-10t440-20" stroke="${a}" stroke-width="3" fill="none"/><path d="M-20 235q220-60 440 0t460-20" stroke="#fff" stroke-width="2" fill="none"/></g><g transform="translate(300 40) scale(2.6)" opacity=".5">${motif('car','#fff')}</g>`,
 cleaning:()=>[0,1,2,3,4].map(i=>`<g transform="translate(${i*170+10} ${30+i%2*60}) scale(1.3)" opacity=".5">${motif('spark',a)}</g>`).join('')+`<g transform="translate(560 30) scale(1.9)" opacity=".4">${motif('living','#fff')}</g>`,
 grooming:()=>[0,1,2,3,4,5,6].map(i=>`<g fill="${a}" opacity=".25" transform="translate(${i*120+10} ${20+(i*53)%110}) rotate(${i*23-40})"><ellipse cx="30" cy="40" rx="14" ry="11"/><circle cx="12" cy="22" r="6"/><circle cx="26" cy="12" r="6"/><circle cx="42" cy="12" r="6"/><circle cx="52" cy="24" r="6"/></g>`).join('')+`<g transform="translate(560 25) scale(2)" opacity=".55">${motif('dog','#fff')}</g>`,
 massage:()=>`<g transform="translate(340 30) scale(2.6)" opacity=".55">${motif('stones',a)}</g><g transform="translate(40 30) scale(1.8)" opacity=".35">${motif('herbs','#fff')}</g><g transform="translate(620 50) scale(1.8)" opacity=".35">${motif('herbs','#fff')}</g>`};
 return svg(800,230,`<defs><linearGradient id="cg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c}"/><stop offset="1" stop-color="${dark?'#2a1015':hsl(h,50,18)}"/></linearGradient></defs><rect width="800" height="230" fill="url(#cg)"/>${pat[window.IND]()}`,'cover','')}
function bapanel(kind,clean){
 if(kind==='car'){const body=clean?'#2f7fb8':'#8a7a6a',spl=[[60,40],[110,66],[200,30],[250,70],[150,52],[90,80]].map(([x,y])=>`<circle cx="${x}" cy="${y+30}" r="${6+x%7}" fill="#5a4630" opacity=".75"/>`).join('');
  return svg(320,200,`<rect width="320" height="200" fill="${clean?'#dcecf6':'#cdbfae'}"/><rect y="150" width="320" height="50" fill="${clean?'#9fb6c6':'#8d8272'}"/><path d="M30 138h260v-24l-34-12-30-36H112l-30 36-52 12z" fill="${body}"/><path d="M116 70h58l24 30H90z" fill="${clean?'#cfe8f7':'#6e665c'}"/><circle cx="96" cy="142" r="22" fill="#222"/><circle cx="96" cy="142" r="10" fill="${clean?'#e8eef2':'#7a6f63'}"/><circle cx="236" cy="142" r="22" fill="#222"/><circle cx="236" cy="142" r="10" fill="${clean?'#e8eef2':'#7a6f63'}"/>${clean?'<path d="M60 112h200" stroke="#fff" stroke-width="3" opacity=".6"/><path d="M262 40l4 12 12 4-12 4-4 12-4-12-12-4 12-4z" fill="#fff"/><path d="M50 60l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#fff"/>':spl}`,'ba-art','')}
 const fur=clean?'#f1e4cf':'#a99471',tang=clean?'':[[110,60],[210,70],[130,150],[200,160],[160,40]].map(([x,y])=>`<path d="M${x} ${y}q10 14 0 28q-10 8-4 20" stroke="#6f5b3d" stroke-width="5" fill="none" stroke-linecap="round"/>`).join('')+'<circle cx="120" cy="170" r="9" fill="#5a4630" opacity=".8"/><circle cx="215" cy="130" r="7" fill="#5a4630" opacity=".8"/>';
 return svg(320,200,`<rect width="320" height="200" fill="${clean?'#fde8d4':'#dcd0c0'}"/><circle cx="160" cy="112" r="${clean?62:70}" fill="${fur}"/><ellipse cx="98" cy="96" rx="${clean?22:30}" ry="${clean?42:52}" fill="${clean?'#e3cfa9':'#8c785a'}"/><ellipse cx="222" cy="96" rx="${clean?22:30}" ry="${clean?42:52}" fill="${clean?'#e3cfa9':'#8c785a'}"/><circle cx="138" cy="106" r="7" fill="#2a1d14"/><circle cx="182" cy="106" r="7" fill="#2a1d14"/><ellipse cx="160" cy="132" rx="12" ry="9" fill="#2a1d14"/><path d="M148 146q12 12 24 0" stroke="#2a1d14" stroke-width="3" fill="none"/>${clean?'<path d="M138 56l22 14 22-14-8 24h-28z" fill="#e0713a"/><circle cx="160" cy="70" r="6" fill="#b8501f"/>':''}${tang}`,'ba-art','')}
function stars(n){return'<span class="stars" aria-label="'+n+' out of 5 stars">'+'★'.repeat(Math.round(n))+'<i>'+'★'.repeat(5-Math.round(n))+'</i></span>'}
function avatar(x){return svg(80,80,`<rect width="80" height="80" fill="${hsl(x.hue,45,dark?28:78)}"/><circle cx="40" cy="31" r="14" fill="${hsl(x.hue,35,dark?60:40)}"/><path d="M12 80q0-26 28-26t28 26z" fill="${hsl(x.hue,35,dark?60:40)}"/>`,'avatar',x.name+' sample portrait')}
/* ---------- render ---------- */
function hoursText(){const days=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],o=[];for(let i=0;i<7;i++)o.push(P.closed.includes(i)?'Closed':fmt(P.open*60)+' – '+fmt(P.close*60));
 const out=[];let s=0;for(let i=1;i<=7;i++){if(i===7||o[i]!==o[s]){out.push(`<div><span>${days[s]}${i-1>s?' – '+days[i-1]:''}</span><b>${o[s]}</b></div>`);s=i}}return out.join('')}
const isOpenNow=()=>{const {day:n,minute:m}=shopNow();return!P.closed.includes(n.getDay())&&(!(P.holidays||!P.live)||!holiday(n))&&m>=P.open*60&&m<P.close*60};
const dial=String(P.phone||'').trim(),tel=/^\+?[\d ().-]+$/.test(dial)&&/^\d{7,15}$/.test(dial.replace(/\D/g,''))?(dial.startsWith('+')?'+':'')+dial.replace(/\D/g,''):'';
function business(){window.__cv=P.photo?cover():'';return`<div class="hero${P.photo?" ph":""}">${P.photo?`<img class="cover pic" src="${P.photo}" alt="${P.biz}" referrerpolicy="no-referrer" loading="eager" onerror="const h=this.parentNode;this.remove();h.classList.remove('ph');h.insertAdjacentHTML('afterbegin',window.__cv)">`:cover()}${P.live?'':`<span class="badge">${P.prospect?'Demo made for '+P.biz+' by Booked Solid':'Sample business · Booked Solid demo'}</span>`}${P.photo?`<span class="credit">Photo: ${P.photoCredit}</span>`:''}</div>
${P.prospect&&!P.hideActivation?turnon():''}<section class="biz"><div class="logo${P.logo?" img":""}" aria-hidden="true">${P.logo?`<img src="${P.logo}" alt="" referrerpolicy="no-referrer" onerror="const h=this.parentNode;this.remove();h.classList.remove('img');h.textContent='${P.biz[0].replace(/'/g,"")}'">`:P.biz[0]}</div><div class="bt"><h1>${P.biz}</h1><p class="kind">${P.kind}</p>${P.prospect||P.live?(P.ratingText?`<p class="rate">${P.ratingText}</p>`:''):`<p class="rate">${stars(P.rating[0])} <b>${P.rating[0]}</b> · ${P.rating[1]} sample reviews</p>`}</div>
<div class="acts">${tel?`<a class="btn" href="tel:${tel}">Call</a>`:''}${P.addr?`<a class="btn" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(P.addrText||P.addr)}">Directions</a>`:''}<a class="btn pri" href="#book">Book now</a></div>
<p class="about">${P.about}</p><div class="facts"><div><h3>Hours <small>${isOpenNow()?'Open now':'Closed now'}</small></h3><div class="hrs">${hoursText()}</div><p class="hn">${P.hoursNote||"Holidays are blocked in the calendar."}</p></div>${P.addr||tel?`<div><h3>Find us</h3>${P.addr?`<p>${P.addr}</p>`:''}${tel?`<p><a href="tel:${tel}">${P.phone}</a></p>`:''}</div>`:''}</div></section>`}
function gallery(){if(P.prospect&&P.photos&&P.photos.length>=2)return`<section class="sec"><h2>Around ${P.biz} <small>photos from ${P.photoCredit||'their site'}</small></h2><div class="strip">${P.photos.map(u=>`<img src="${u}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">`).join('')}</div></section>`;const g=P.gallery;if(P.prospect||!g)return'';let body='';
 if(g.type==='grid'||g.type==='rooms')body=`<div class="gal ${g.type}">${g.items.map((x,i)=>tile(x[0],x[1],i)).join('')}</div>`;
 else body=`<div class="bas">${g.items.map(x=>`<figure class="ba"><div class="ba-box">${bapanel(x[0],false)}<div class="ba-after" style="clip-path:inset(0 0 0 50%)">${bapanel(x[0],true)}</div><i class="ba-line" style="left:50%"></i><span class="ba-l">Before</span><span class="ba-r">After</span><input type="range" min="0" max="100" value="50" aria-label="Before and after slider"></div><figcaption>${x[1]}</figcaption></figure>`).join('')}</div>`;
 return`<section class="sec"><h2>${g.title} <small>${g.note}</small></h2>${body}</section>`}
function staffCards(){if(P.prospect||P.live)return'';return`<section class="sec"><h2>Meet the team</h2><div class="team">${P.staff.map(x=>`<article class="person">${avatar(x)}<div><h3>${x.name}</h3><p class="role">${x.role}</p><p>${x.bio}</p><p class="tags">${x.tags.map(t=>`<span>${t}</span>`).join('')}</p><p class="does">Does: ${x.svcs.map(s=>P.services[s].name).join(', ')}</p><button class="link" data-pick="${x.name}">Book with ${(x.name.includes(' - ')?x.name.split(' - ')[1]:x.name).split(' ')[0]} →</button></div></article>`).join('')}</div></section>`}
function reviews(){if(P.prospect||!P.reviews)return'';return`<section class="sec"><h2>Reviews <small>sample reviews</small></h2><div class="revs">${P.reviews.map(r=>`<blockquote><p>${stars(+r[1])} <b>${r[0]}</b></p><p>“${r[2]}”</p></blockquote>`).join('')}</div></section>`}
function step(n,t,body,ok){return`<div class="step ${ok?'ok':''}"><h3><span class="n">${ok?'✓':n}</span>${t}</h3>${body}</div>`}
function booking(){let n=0;const s=st.svc;let out=`<div id="book" class="bk-title"><h2>Book online</h2><p>${P.live?'Pick a service to see live openings.':'Pick a service to explore the sample schedule.'}</p></div>`;
 out+=step(++n,P.words.service,`<div class="grid">${P.services.map((x,i)=>`<button class="card ${s&&s.i===i?'on':''}" data-svc="${i}" aria-pressed="${!!(s&&s.i===i)}"><b>${x.name}</b><span class="d">${x.desc}</span><span class="m">${durTxt(x.min)} · ${x.price?money(x.price):'Free'}</span><em>${x.deposit?'Deposit '+money(x.deposit):x.price?'Pay at visit':'No payment'}</em></button>`).join('')}</div>`,!!s);
 if(!s)return out;
 const adds=P.addons.map((a,i)=>({a,i})).filter(x=>!x.a.svcs||x.a.svcs.includes(s.i));
 if(adds.length)out+=step(++n,'Add-ons <small>optional</small>',`<div class="grid">${adds.map(({a,i})=>`<button class="card sm ${st.add.has(i)?'on':''}" data-add="${i}" aria-pressed="${st.add.has(i)}"><b>${st.add.has(i)?'✓ ':'+ '}${a.name}</b><span class="m">${a.price?'+'+money(a.price):'Included'}${a.min?' · +'+a.min+' min':''}</span></button>`).join('')}</div>`,st.add.size>0);
 if(P.zone)out+=step(++n,'Do we come to you?',`<form id="zf" class="zip"><label>Your ZIP code<input id="zi" inputmode="numeric" maxlength="5" autocomplete="postal-code" value="${st.zip}" placeholder="e.g. ${P.zone.eg}"></label><button class="btn pri">Check</button></form>${st.zipTried?(st.zipOk?`<p class="good">✓ Yes, ${st.zip} is inside our ${P.zone.label}.</p>`:`<p class="bad">Sorry, ${st.zip||'that ZIP'} is outside our ${P.zone.label}. We serve: ${P.zone.zips.join(', ')}.</p>`):`<p class="hn">We serve ${P.zone.zips.length} ZIP codes. Try ${P.zone.eg}.</p>`}`,st.zipOk);
 if(P.zone&&!st.zipOk)return out;
 if(P.prospect&&P.recurring)out+=step(++n,'How often?',`<div class="pills">${[['once','Just once'],['weekly','Weekly'],['biweekly','Every 2 weeks'],['monthly','Monthly']].map(([k,l])=>`<button class="pill ${st.freq===k?'on':''}" data-freq="${k}" aria-pressed="${st.freq===k}">${l}</button>`).join('')}</div>${st.freq!=='once'?'<p class="hn">Same crew each visit. Skip or pause with 48 hours notice. (Sample: 10% off recurring.)</p>':''}`,true);
 const sf=staffFor(s.i);
 out+=step(++n,P.words.staff,`<div class="grid">${sf.length>1?`<button class="card sm ${st.staff==='any'?'on':''}" data-staff="any" aria-pressed="${st.staff==='any'}"><b>First available</b><span class="m">Soonest opening with anyone</span></button>`:''}${sf.map(x=>`<button class="card sm ${st.staff===x.name?'on':''}" data-staff="${esc(x.name)}" aria-pressed="${st.staff===x.name}"><b>${esc(x.name)}</b><span class="m">${x.role}</span></button>`).join('')}</div>`,!!st.staff);
 if(!st.staff)return out;
 out+=step(++n,'Pick a day & time'+(P.live?' · '+esc(P.tz):''),calendar(),st.time!=null);
 if(st.time==null)return out;
 out+=step(++n,P.words.intake+' & payment',form(),false);return out}
function calendar(){const base=new Date(today.getFullYear(),today.getMonth()+st.month,1),first=base.getDay(),dim=new Date(base.getFullYear(),base.getMonth()+1,0).getDate();let cells='';
 for(let i=0;i<first;i++)cells+='<span></span>';
 for(let d=1;d<=dim;d++){const dt=new Date(base.getFullYear(),base.getMonth(),d),ds=dayState(dt),k=key(dt),sel=st.day===k;
  const why=ds.ok?(ds.open==null?'Open':`${ds.open} openings`):(ds.why==='past'?'Past':ds.why);
  cells+=`<button class="day ${ds.ok?(ds.open!=null&&ds.open<=3?'few':'avail'):'off'} ${sel?'on':''}" ${ds.ok?'':'disabled'} data-day="${k}" aria-label="${dlong(dt)}: ${why}" title="${why}"><b>${d}</b>${ds.ok?'<i></i>':ds.why==='past'?'':'<em>'+(ds.why.includes('(closed)')?'Hol.':ds.why==='Closed'?'Off':'Full')+'</em>'}</button>`}
 let sl='';if(st.day){const d=new Date(st.day+'T00:00:00'),list=slotsFor(d),L=P.live&&st.avail[st.day];
  sl=`<h4 class="sd">${dlong(d)}</h4>`+(P.live&&!L?'<p class="hn">Loading open times…</p>':P.live&&L.error?`<p class="hn bkerr" role="alert">${esc(L.error)}</p>`:P.live&&!list.length?`<p class="hn">${esc(L.note||'No open times left this day. Pick another day.')}</p>`:
  `<div class="slots">${list.map(x=>`<button class="pill ${x.free?'':'taken'} ${st.time===x.m?'on':''}" ${x.free?'':'disabled'} data-time="${x.m}">${fmt(x.m)}</button>`).join('')}</div><p class="hn">${P.live?'These times are open right now.':'Struck-through times are already booked.'} This appointment takes ${durTxt(dur())}.</p>`)}
 return`${st.bookingError?'<p class="bkerr" role="alert">'+esc(st.bookingError)+'</p>':''}<div class="cal"><div class="calh"><button class="nav" data-m="-1" ${st.month<1?'disabled':''} aria-label="Previous month">‹</button><b>${MS[base.getMonth()]} ${base.getFullYear()}</b><button class="nav" data-m="1" ${st.month>=2?'disabled':''} aria-label="Next month">›</button></div><div class="dow">${['S','M','T','W','T','F','S'].map(x=>`<span>${x}</span>`).join('')}</div><div class="dgrid">${cells}</div><p class="legend"><span class="dotl a"></span>Open <span class="dotl f"></span>Almost full <span class="dotl x"></span>Off / holiday / full</p></div>${sl}`}
const slotWho=()=>{const d=new Date(st.day+'T00:00:00'),x=slotsFor(d).find(z=>z.m===st.time);return x&&x.who||P.staff[0].name};
/* live pages: open times for the chosen day from the API (service, add-ons and person included) */
function loadTimes(day){if(!P.live||!st.svc||!day)return;const want=JSON.stringify([day,st.svc.i,[...st.add],st.staff]);st.want=want;delete st.avail[day];
 const qs=new URLSearchParams({date:day,service:st.svc.id,staff:st.staff==='any'?'any':st.staff,addons:[...st.add].map(i=>P.addons[i].id).join(',')});
 fetch(API+'/api/shops/'+P.shop+'/availability?'+qs).then(async r=>{const j=await r.json().catch(()=>({}));if(st.want!==want)return;st.avail[day]=r.ok?j:{error:j.error||'Could not load open times. Try again.'};render()})
  .catch(()=>{if(st.want!==want)return;st.avail[day]={error:'Could not load available times. Please try again.'};render()})}
function bfee(d){return d?Math.max(0.5,Math.round(d)/100):0}
function form(){const s=st.svc,due=s.deposit||0,bf=P.live?0:bfee(due);
 const fld=q=>q.type==='check'?`<label class="chk"><input type="checkbox" required> <span>${q.opts}</span></label>`:`<label>${q.q}${q.type==='select'?`<select>${q.opts.map(o=>`<option>${o}</option>`).join('')}</select>`:q.type==='area'?'<textarea rows="2"></textarea>':q.type==='file'?'<input type="file" accept="image/*" disabled>':'<input>'}</label>`;
 const add=[...st.add].map(i=>`<div><span>${P.addons[i].name}</span><b>${P.addons[i].price?money(P.addons[i].price):'Included'}</b></div>`).join('');
 return`<form id="f" autocomplete="off">${P.live?`<div class="two"><label>Full name<input required autocomplete="name"></label><label>Phone<input type="tel" required autocomplete="tel"></label></div><label>Email<input type="email" required autocomplete="email"></label>${P.intake.map(fld).join('')}`:'<p>This preview uses sample customer details.</p>'}
 <div class="sum"><h4>Your appointment</h4><p><b>${s.name}</b> with ${esc(st.staff==='any'?'First available':st.staff)}<br>${dlong(new Date(st.day+'T00:00:00'))} at ${fmt(st.time)} · ${durTxt(dur())}${st.freq!=='once'?'<br>Repeats '+({weekly:'every week',biweekly:'every 2 weeks',monthly:'every month'})[st.freq]:''}</p><div><span>${s.name}</span><b>${s.price?money(s.price):'Free'}</b></div>${add}<div class="tot"><span>Total</span><b>${total()?money(total()):'Free'}</b></div>${due?`<div><span>Deposit</span><b>${money(due)}</b></div>${P.live?'':`<div><span>Booking fee (1%, min $0.50)</span><b>${money(bf)}</b></div>`}`:''}${P.live?'':`<div class="due"><span>Sample total due</span><b>${due?money(due+bf):'$0'}</b></div>`}</div>
 ${P.live?(due?`<p class="hn">The deposit due for this booking is ${money(due)}. ${P.biz} will tell you how to pay it.</p>`:''):due?`<div class="pay"><p class="hn">Sample deposit only. Nothing is charged.</p></div>`:''}
 <p class="policy"><b>Cancellation policy:</b> ${P.policy}</p><button class="go">${P.live?'Confirm booking':P.prospect?'Preview booking':'Save sample booking'}</button></form>`}
function turnon(){return`<section class="turnon" id="turnon"><div><b>This is a booking preview for ${P.biz}.</b><span>Clients can choose an appointment and see the deposit due. We set it up for you.</span></div><button class="btn pri big" data-turnon>Turn this on for my shop</button><form class="tform" hidden><label>Best email or phone to reach you<input name="c" required maxlength="120" autocomplete="email" placeholder="you@yourshop.com or 555 123 4567"></label><button class="btn pri" type="submit">Send</button></form><p class="tdone" hidden>Got it. We will email you today to get it live. Nothing is charged.</p></section>`}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-turnon]');if(!b)return;const sec=$('#turnon');if(!sec)return;sec.scrollIntoView({behavior:'smooth',block:'center'});sec.querySelector('.tform').hidden=false;b.hidden=b.closest('#turnon')===sec;const i=sec.querySelector('input');i&&i.focus()});
document.addEventListener('submit',async e=>{
 const f=e.target.closest?.('.tform');if(!f)return;e.preventDefault();
 const button=f.querySelector('button'),message=f.parentNode.querySelector('.tdone');if(button.disabled)return;
 const id=(location.pathname.match(/\/p\/([a-f0-9]{10})\//)||[])[1];button.disabled=true;message.hidden=true;
 try{
   const r=await fetch(API+'/api/demo-view',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,ev:'turnon',contact:f.c.value.trim(),own:localStorage.getItem('bs_own')?1:0})});
   if(r.status===204){message.textContent='Request submitted. For confirmation, email '+CONTACT+'.';return}
   if(!r.ok||!(await r.json()).received)throw new Error();
   f.hidden=true;message.textContent='Request received. The Booked Solid team will follow up.';
 }catch{message.textContent='Could not confirm your request. Try again or email '+CONTACT+'.'}
 finally{button.disabled=false;message.hidden=false}
});
function liveCalendar(R){
 const utc=ms=>new Date(ms).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
 const text=v=>String(v||'').replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/[,;]/g,c=>'\\'+c);
 return 'data:text/calendar;charset=utf-8,'+encodeURIComponent(['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Booked Solid//EN','BEGIN:VEVENT',
 'UID:'+R.id+'@bookedsolidapp.com','DTSTAMP:'+utc(Date.now()),...(Number.isFinite(R.startMs)?['DTSTART:'+utc(R.startMs),'DTEND:'+utc(R.startMs+60000*R.duration)]:['DTSTART;TZID='+(P.tz||'America/Los_Angeles')+':'+R.start.replace(/[-:]/g,'')+'00','DURATION:PT'+Number(R.duration)+'M']),
 'SUMMARY:'+text(R.service+' at '+(P.bizText||P.biz)),'LOCATION:'+text(P.addrText||P.addr),'END:VEVENT','END:VCALENDAR'].join('\r\n'));
}
function confirmation(){
 if(P.prospect||!st.result)return `<section class="done"><h2>Booking preview complete</h2><p>No appointment was reserved or charged.</p><button class="btn" data-restart>Try another booking</button></section>`;
 const R=st.result||{};
 if(R.start){const start=String(R.start).split('T'),day=new Date(start[0]+'T12:00:00'),[h,m]=start[1].split(':');
 return `<section class="done"><div class="check" aria-hidden="true">✓</div><h2>You're booked!</h2><p class="big">${esc(R.service)}${R.staff?' with '+esc(R.staff):''}<br>${dlong(day)} at ${fmt(+h*60+ +m)} · ${esc(P.tz||'America/Los_Angeles')}</p><p>Booking reference <b>${esc(R.id)}</b>.</p><p>${R.deposit?(P.live?money(R.deposit)+' deposit due. '+P.biz+' will tell you how to pay it. ':'Sample deposit '+money(R.deposit)+'. Nothing was charged. '):''}${R.email==='sent'?'We emailed your confirmation.':P.live?'':'Demo only. No confirmation by email or payment.'} ${P.addr||''}</p><div class="acts c"><a class="btn pri" download="appointment.ics" href="${liveCalendar(R)}">Add to calendar</a><button class="btn" data-restart>Book another</button></div></section>`}
 return `<section class="done"><h2>Booking saved</h2><p>Booking reference <b>${esc(R.id)}</b>. Contact the shop for appointment details.</p></section>`}
function owner(){const o=P.owner,wk=[420,640,310,780,950,520,160],m=Math.max(...wk);
 return`<section class="sec own"><h2>Today <small>${today.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'})} · sample data</small></h2><div class="stats">${o.stats.map(s=>`<div class="stat"><span>${s[0]}</span><b>${s[1]}</b></div>`).join('')}</div>
 ${P.prospect?'':'<h3>Bookings saved in this demo <small>live</small></h3><div class="sched" id="live"><p class="hn">Loading…</p></div><p class="hn">Every booking made on the customer view of this demo is stored here for real.</p>'}
 <h3>Schedule</h3><div class="sched">${o.rows.map(r=>`<div class="row"><b class="t">${r[0]}</b><div><b>${r[1]}</b><span>${r[2]} · ${r[3]}</span></div><em class="tag">${r[4]}</em></div>`).join('')}</div>
 <h3>Deposits collected this week</h3><div class="bars" role="img" aria-label="Bar chart of deposits collected per day this week, sample data">${wk.map((v,i)=>`<div><b>$${v}</b><i style="height:${Math.round(v/m*100)}%"></i><span>${'MTWTFSS'[i]}</span></div>`).join('')}</div>
 <h3>Reminders <small>automatic</small></h3><p class="hn">Clients who provide an email address can receive a day-before reminder. Your cancellation policy is shown when clients book.</p>
 <h3>AI receptionist call log <span class="addon">Optional add-on · preview</span></h3><div class="sched">${o.calls.map(c=>`<div class="row"><b class="t">${c[0]}</b><div><b>${c[1]}</b><span>${c[2]}</span></div><em class="tag">${c[3]}</em></div>`).join('')}</div><p class="hn">Preview with invented calls. A linked client line uses its shop’s booking calendar. The sample phone number has its own demo calendar.</p></section>
 ${P.hideActivation?'':`<section class="sec cta"><h2>Want this for your business?</h2><p>We set it up with your services, staff and hours. Clients book from your link and see the deposit amount you set.</p>${P.prospect?'<button class="btn pri" data-turnon>Turn this on for my shop</button>':'<a class="btn pri" href="/">See Booked Solid</a>'}</section>`}`}
async function loadLive(){const el=$('#live');if(!el)return;try{const r=await fetch(API+'/api/shops/demo-'+window.IND+'/bookings'),j=await r.json(),b=(j.bookings||[]).filter(x=>x.status!=='cancelled').sort((a,c)=>String(a.start).localeCompare(String(c.start))).slice(0,8);
 el.innerHTML=b.length?b.map(x=>`<div class="row"><b class="t">${esc(String(x.start).replace('T',' '))}</b><div><b>${esc(x.service||'Demo booking')}</b><span>${esc(x.staff||'')}</span></div><em class="tag">${x.status==='cancelled'?'Cancelled':+x.deposit?'$'+esc(+x.deposit)+' deposit':'Booked'}</em></div>`).join(''):'<p class="hn">No bookings yet. Book one on the customer view and it appears here.</p>'}catch(e){el.innerHTML='<p class="hn">Could not load bookings.</p>'}}
const esc=t=>String(t??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
const foot=()=>(P.live?`Online booking by <a href="/">Booked Solid</a>`:P.prospect?`Demo page made for ${P.biz} by <a href="/">Booked Solid</a>. Sample appointments are previews. If you request activation, we save the contact details you submit.`:`Demo with invented sample data. Bookings made here are saved to the demo owner view; nothing is charged. · Powered by <a href="/">Booked Solid</a>`)+` · <a href="/privacy.html">Privacy</a> · Contact: <a href="mailto:${CONTACT}">${CONTACT}</a>`;
function render(){
 const tabs=P.live?'':`<nav class="top"><span>Booked Solid demo · sample data</span><div class="seg" role="tablist"><button role="tab" aria-selected="${st.view==='customer'}" data-view="customer">Customer view</button><button role="tab" aria-selected="${st.view==='owner'}" data-view="owner">Owner view</button></div></nav>`;
 let main;if(st.view==='owner')main=owner();else if(st.done)main=confirmation();else main=business()+gallery()+staffCards()+`<section class="sec bk">${booking()}</section>`+reviews();
 $('#app').innerHTML=tabs+'<main>'+receiptNotice()+main+'</main><footer>'+foot()+'</footer>';
 bind();if(st.view==='owner')loadLive()}
const q=new URLSearchParams(location.search),auto=q.has('auto');
function bind(){
 const check=$('[data-check]');if(check)check.onclick=resume;
 const ack=$('[data-ack]');if(ack)ack.onclick=()=>{
   const cancelled=new Set((st.receipts||[]).map(receipt=>receipt.cancelledRequest).filter(Boolean));
   for(const entry of pendingList()){
     if(cancelled.has(entry.id)){
       forgetReceipt(entry.id,entry.key);
       if(st.requestId===entry.id)st.lastSelection=null;
     }else rememberReceipt({...entry,checked:true});
   }
   st.receipts=null;st.bookingError='';render();
 };
 $$('[data-view]').forEach(b=>b.onclick=()=>{st.view=b.dataset.view;render();scrollTo(0,0)});
 $$('[data-svc]').forEach(b=>b.onclick=()=>{const i=+b.dataset.svc;st.svc={...P.services[i],i};st.add=new Set();if(st.staff&&st.staff!=='any'&&!staffFor(i).some(x=>x.name===st.staff))st.staff=null;st.day=null;st.time=null;st.avail={};render()});
 $$('[data-add]').forEach(b=>b.onclick=()=>{const i=+b.dataset.add;st.add.has(i)?st.add.delete(i):st.add.add(i);st.time=null;st.avail={};render();loadTimes(st.day)});
 $$('[data-staff]').forEach(b=>b.onclick=()=>{st.staff=b.dataset.staff;st.day=null;st.time=null;st.avail={};render()});
 $$('[data-pick]').forEach(b=>b.onclick=()=>{const x=P.staff.find(y=>y.name===b.dataset.pick);if(!st.svc||!x.svcs.includes(st.svc.i)){const i=x.svcs[0];st.svc={...P.services[i],i};st.add=new Set()}st.staff=x.name;st.day=null;st.time=null;st.avail={};render();$('#book').scrollIntoView({behavior:'smooth'})});
 $$('[data-freq]').forEach(b=>b.onclick=()=>{st.freq=b.dataset.freq;render()});
 $$('[data-m]').forEach(b=>b.onclick=()=>{st.month+=+b.dataset.m;render()});
 $$('[data-day]').forEach(b=>b.onclick=()=>{st.day=b.dataset.day;st.time=null;render();loadTimes(st.day)});
 $$('[data-time]').forEach(b=>b.onclick=()=>{st.time=+b.dataset.time;st.bookingError='';render();const f=$('#f');if(f)f.scrollIntoView({behavior:'smooth',block:'start'})});
 $$('[data-restart]').forEach(b=>b.onclick=()=>{Object.assign(st,{receipts:null,svc:null,add:new Set(),staff:null,day:null,time:null,done:false,freq:'once',avail:{},result:null});render();scrollTo(0,0)});
 const zf=$('#zf');if(zf)zf.onsubmit=e=>{e.preventDefault();st.zip=$('#zi').value.trim();st.zipTried=true;st.zipOk=P.zone.zips.includes(st.zip);render()};
 const f=$('#f');if(f)f.onsubmit=async e=>{e.preventDefault();window.__bsPing&&window.__bsPing('book');const i=f.querySelectorAll('input:not([type=checkbox])'),w=st.staff==='any'?slotWho():st.staff;
  const fin=()=>{st.done=true;render();scrollTo(0,0)};
  if(P.prospect)return fin();
  const btn=f.querySelector('button.go'),say=t=>{let p=f.querySelector('.bkerr');if(!p){p=document.createElement('p');p.className='bkerr hn';p.setAttribute('role','alert');f.appendChild(p)}p.textContent=t};if(st.saving||st.recovering){say('Checking the previous booking. Please wait.');return}st.saving=true;if(btn)btn.disabled=true;
  const start=st.day+'T'+String(Math.floor(st.time/60)).padStart(2,'0')+':'+String(st.time%60).padStart(2,'0');
  /* live pages send only what the client chose: the API takes price, deposit and length from the shop's own setup */
  const body=P.live?{name:i[0].value,contact:i[1].value+' '+i[2].value,serviceId:st.svc.id,addons:[...st.add].map(k=>P.addons[k].id),staff:st.staff==='any'?'any':st.staff,start,
    notes:[...f.querySelectorAll('label')].slice(3).map(l=>{const x=l.querySelector('input,select,textarea');return x&&x.type!=='checkbox'&&x.value?l.firstChild.textContent.trim()+': '+x.value:''}).filter(Boolean).join('\n')}
   :{name:'Sample visitor',contact:'',service:st.svc.name+[...st.add].map(k=>' + '+P.addons[k].name).join(''),staff:w,start,duration:dur(),price:total(),deposit:st.svc.deposit||0};
  const chosen=JSON.stringify([P.shop||window.IND,body]);
  if(st.lastSelection!==chosen){st.lastSelection=chosen;st.requestId=crypto.randomUUID()}
  let receiptKey;
  try{const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(chosen));
    receiptKey='bs-pending-'+Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('');
    if(pendingList().some(x=>x.key!==receiptKey&&!x.checked)){
      st.saving=false;btn.disabled=false;say('Check your previous booking before submitting a different appointment.');return;
    }
    st.requestId=sessionStorage.getItem(receiptKey)||st.requestId;sessionStorage.setItem(receiptKey,st.requestId);rememberReceipt({id:st.requestId,key:receiptKey});
  }catch{}
  body.requestId=st.requestId;const submittedId=body.requestId;
  fetch(API+'/api/shops/'+(P.live?P.shop:'demo-'+window.IND)+'/bookings',{method:'POST',signal:AbortSignal.timeout(8000),headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
   .then(async r=>{const j=await r.json().catch(()=>({}));if(r.ok&&j.id){try{forgetReceipt(submittedId,receiptKey)}catch{}st.lastSelection=null;st.result={...(!P.live?{start:body.start,service:body.service,staff:body.staff,duration:body.duration,deposit:body.deposit}:{}),...j};return fin()}
    if([400,404,409].includes(r.status)&&!String(j.error||'').includes('request already used')){
      forgetReceipt(submittedId,receiptKey);
    }else{throw new Error('Unconfirmed')}
    say(j.error||'Could not save this booking. Try again.');if(btn)btn.disabled=false;if(P.live&&r.status===409){st.bookingError=j.error||'That time was taken. Pick another time.';st.time=null;loadTimes(st.day)}})
   .catch(()=>{st.receipts=[{message:'Could not confirm whether this appointment was saved. Check again or contact the shop before making another booking.'}];st.bookingError=st.receipts[0].message;render()}).finally(()=>{st.saving=false;})};
 $$('.ba').forEach(fig=>{const r=fig.querySelector('input'),a=fig.querySelector('.ba-after'),l=fig.querySelector('.ba-line');r.oninput=()=>{a.style.clipPath=`inset(0 0 0 ${r.value}%)`;l.style.left=r.value+'%'}})}
if(q.get('view')==='owner'&&!P.live)st.view='owner';
if(auto&&!P.live){const i=+(q.get('svc')||1);st.svc={...P.services[i],i};if(q.has('add'))q.get('add').split(',').forEach(k=>st.add.add(+k));
 if(P.zone){st.zip=P.zone.eg;st.zipOk=st.zipTried=true}if(P.prospect&&q.get('freq'))st.freq=q.get('freq');
 st.staff=q.get('staff')==='any'?'any':staffFor(i)[0].name;
 for(let d=1;d<60;d++){const dt=new Date(today);dt.setDate(today.getDate()+d);if(dayState(dt).ok){st.day=key(dt);st.month=(dt.getFullYear()-today.getFullYear())*12+dt.getMonth()-today.getMonth();break}}
 const free=slotsFor(new Date(st.day+'T00:00:00')).filter(x=>x.free);if(q.get('auto')!=='cal'&&free.length)st.time=free[Math.min(+(q.get('t')||2),free.length-1)].m;
 if(q.get('auto')==='done')st.done=true}
const shopId=P.live?P.shop:'demo-'+window.IND,pendingReceipt='bs-receipt-'+shopId;
function pendingList(){
 try{const value=JSON.parse(sessionStorage.getItem(pendingReceipt)||'[]');return (Array.isArray(value)?value:[value]).filter(x=>x&&typeof x.id==='string')}catch{return []}
}
function rememberReceipt(entry){
 const pending=pendingList().filter(x=>x.id!==entry.id);pending.push(entry);
 sessionStorage.setItem(pendingReceipt,JSON.stringify(pending));
}
function forgetReceipt(id,key){
 const rest=pendingList().filter(x=>x.id!==id);
 if(rest.length)sessionStorage.setItem(pendingReceipt,JSON.stringify(rest));else sessionStorage.removeItem(pendingReceipt);
 if(key)sessionStorage.removeItem(key);
}
function receiptNotice(){
 if(st.view==='owner'||!st.receipts?.length)return '';
 const rows=st.receipts.map(x=>'<li>'+esc(x.message)+(x.reference?' Reference <b>'+esc(x.reference)+'</b>.':'')+'</li>').join('');
 return '<section aria-live="polite"><h2>Previous booking requests</h2><ul>'+rows+'</ul>'+(st.recovering?'':'<button class="btn" type="button" data-check>Check again</button> <button class="btn" type="button" data-ack>I checked with the shop</button>')+'</section>';
}
async function resume(){
 const pending=pendingList();
 if(!pending.length||P.prospect||st.view==='owner'){render();return}
 st.recovering=true;st.receipts=pending.map(()=>({message:'Checking your previous booking…'}));render();
 await Promise.all(pending.map(async(entry,index)=>{
   let message='Could not confirm this booking. Check again or contact the shop before booking another time.';
   try{
     const response=await fetch(API+'/api/shops/'+shopId+'/booking-receipt',{method:'POST',signal:AbortSignal.timeout(6000),headers:{'Content-Type':'application/json'},body:JSON.stringify({requestId:entry.id})});
     const saved=await response.json();
     if(response.ok&&saved.id){
       st.receipts[index]={message:'Booking saved.',reference:saved.id};
       if(pending.length===1){st.result=saved;st.done=true;forgetReceipt(entry.id,entry.key)}
       return;
     }
     if(response.status===409&&saved.id){st.receipts[index]={message:saved.error||'Contact the shop about this appointment.',reference:saved.id,cancelledRequest:saved.status==='cancelled'?entry.id:null};return}
     if(response.status===404)message='No saved appointment found for this request. Check again or retry the original selection.';
   }catch{}
   st.receipts[index]={message};
 }));
 st.recovering=false;render();
}
resume();
})();
