import * as db from './data.js?v=20261217passes1';
const icons={
 desk:'M3 4h18v16H3zM10 4v16M5 8h3M5 12h3',
 compare:'M3 4h18v16H3zM3 10h18M3 15h18M10 4v16',
 guide:'M3 10v6q0 3 3 3h2v-8H3a9 9 0 0 1 18 0h-5v8h2q3 0 3-3v-5M18 19q0 3-6 3',
 home:'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-8H9v8H4a1 1 0 0 1-1-1Z',
 copyright:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0M15 9a4.3 4.3 0 1 0 0 6',
 brief:'M3 5q4-2.5 9 0 5-2.5 9 0v15q-4-2.5-9 0-5-2.5-9 0ZM12 5v15',
 plus:'M12 5v14M5 12h14',
 arrow:'M4 12h16m-7-7 7 7-7 7',
 back:'M20 12H4m7-7-7 7 7 7',
 down:'m6 9 6 6 6-6',
 next:'m9 5 7 7-7 7',
 prev:'m15 5-7 7 7 7',
 x:'M6 6l12 12M6 18 18 6',
 flag:'M5 21V4c5-4 9 4 15 0v10c-6 4-10-4-15 0',
 phone:'M7 3H4a2 2 0 0 0-2 2C3 14 10 21 19 22a2 2 0 0 0 2-2v-3.5c0-.8-.4-1.4-1.3-1.6l-3.4-.8c-.8-.2-1.2 0-1.7.5L13 16a15 15 0 0 1-6-6l1.6-1.7c.5-.5.6-1 .4-1.7L8.3 4A1.3 1.3 0 0 0 7 3Z',
 mail:'M4 5h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM3 7l9 6 9-6',
 sent:'M11 20H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5M3 7l9 6 9-6M14 18l3 3 5-6',
 sort:'M7 20V4M3 8l4-4 4 4M17 4v16m4-4-4 4-4-4',
 filter:'M3 7h4m4 0h10M3 17h10m4 0h4M7 5h4v4H7zM13 15h4v4h-4z',
 search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0ZM16 16l5 5',
 more:'M4 12h.1m7.9 0h.1m7.9 0h.1',
 edit:'m4 15 12-12q1.5-1.5 3 0l2 2q1.5 1.5 0 3L9 20l-6 1ZM14 5l5 5',
 user:'M19 21v-2a5 5 0 0 0-5-5h-4a5 5 0 0 0-5 5v2M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 clipboard:'M9 5H5a1 1 0 0 0-1 1v15h16V6a1 1 0 0 0-1-1h-4M9 3h6v4H9zM8 12h8M8 16h5',
 list:'M9 6h12M9 12h12M9 18h12M3 6h1m-1 6h1m-1 6h1',
 check:'M4 12l5 5L20 6',
 clear:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM7 12l3 3 6-6',
 circle:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0Z',
 hold:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9.5 8v8m5-8v8',
 pass:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM8 12h8',
 priority:'m5 16 7-7 7 7m-14-6 7-7 7 7',
 target:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM7 12h10m-4-4 4 4-4 4',
 note:'M4 3h16v12l-6 6H4ZM14 21v-6h6M8 8h8M8 12h4',
 copy:'M8 8h13v13H8zM4 16H3V3h13v1',
 upload:'M12 16V3m-5 5 5-5 5 5M3 16v5h18v-5',
 exit:'M10 4H4v16h6m-1-8h13m-5-5 5 5-5 5',
 trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15m-8 5v6m4-6v6',
 expand:'M7 8l5-5 5 5M7 16l5 5 5-5',
 collapse:'m7 3 5 5 5-5M7 21l5-5 5 5',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 6v6l4 2',
 shield:'M12 2 3 6v5q0 7 9 11 9-4 9-11V6ZM8 12l3 3 5-6'
};
const e=v=>String(v??'').replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[c]));
const I=(k,c='')=>k?`<svg aria-hidden="true" viewBox="0 0 24 24" class="ic ${c}"><path d="${icons[k]||icons.circle}" ${k==='more'?'style="stroke-width:4"':k==='none'?'stroke-dasharray="3 4"':''}/>${k==='vet'?'<path fill="currentColor" d="M12 5a7 7 0 0 1 0 14Z"/>':k==='fl'?'<path fill="currentColor" d="M5 4c5-4 9 4 15 0v10c-6 4-10-4-15 0Z"/>':''}</svg>`:'';
icons.fl=icons.flag;
const B=(a,label,icon,cls='',tip='',extra='')=>`<button type="button" data-act="${e(a)}" class="${cls}" ${tip?'aria-label="'+e(tip)+'" title="'+e(tip)+'"':''} ${extra}>${I(icon)}${label}</button>`;
const iconBtn=(a,k,t,c='',extra='')=>B(a,'',k,'sq '+c,t,extra);
const press=b=>`aria-pressed="${!!b}"`;
const tiny=(t,cl='desktop')=>`<span class="${cl}">${t}</span>`;
const brand=`<span class="mark" aria-label="Lawyer Call Tracker"><svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M2 9 16 2l14 7v2H2zm3 4h5v12H5zm8.5 0h5v12h-5zM22 13h5v12h-5zM2 27h28v3H2z"/></svg>LTC</span>`;
const decisions=['No decision','Priority','Vetting','Hold','Hire','Pass'],emblems=['none','priority','vet','hold','clear','pass'];
const sorts=['Tracker order','Vetting first','No decision first','Hold first','Recently updated','Oldest update','Name A–Z'];
const pill=d=>`<span class="pill ${[1,4].includes(d)?'active':''}">${I(emblems[d])}${decisions[d]}</span>`;
const phase=['Opening & conflicts','Questions','Wrap up'];
const matter=['Tenant','Copyright'];
const nl=String.fromCharCode(10);
const qsets=[
[
 ['Experience','How many tenants and landlords have you represented in the past three years?'],
 ['Track record','Have you sued a landlord yourself? How did the case end and how much was recovered?'],
 ['Other parties','Have you brought a claim against a broker, agent or escrow holder? What happened?'],
 ['Results','What’s the most you’ve recovered for a tenant, and what kind of case was it?'],
 ['Fees & terms','Would you take this case on contingency or a hybrid fee? What would I owe if we lose?'],
 ['Eviction defense','Have you stopped or reversed an eviction? Which defense or negotiation worked?'],
 ['Notice','How have you handled a three-day notice when the tenant had already paid or escrowed the money?'],
 ['Repairs','What results have you achieved for tenants in Chapter 83 maintenance or habitability cases?'],
 ['Escrow','Have you handled a deposit or escrow dispute? What did the tenant recover?'],
 ['Occupancy','How have you handled disputes over occupants, subleasing or advertising?'],
 ['Case team','Who would lead my case? Have they taken a lease dispute to verdict?'],
 ['Damages','What damages would you pursue beyond escrow? Which costs would I have to bear?'],
 ['Conflicts','Can you clear the landlord, brokers, escrow holder and listing agents for conflicts?'],
 ['Availability','Can you act before the next confirmed deadline? What would you do first?']
],[
 ['Experience','How many copyright cases have you defended in the last three years? How many involved photos?'],
 ['Track record','For similar photo demands, how did the amount requested compare with the settlement?'],
 ['Registration','Were these photos registered in time? How do registration dates affect damages and fees?'],
 ['Defenses','How would you evaluate innocent infringement, fair use and minimal use here?'],
 ['License','Could the listing agreement cover this use? Who would be the proper defendant?'],
 ['Settlement','What settlement range is realistic? Could a release cover all six images and all past uses?'],
 ['Fees & terms','What would it cost to respond? Can you cap the fee, and what if the case goes to court?'],
 ['Court experience','Have you defended a case in the Southern District of Florida? How did it end?'],
 ['Takedowns','Have you handled takedowns? What effect does removal have, and what should I preserve?'],
 ['Conflicts','Can you check the photographer, opposing counsel, landlord, listing team and advertiser for conflicts?'],
 ['Case team','Who would personally handle my case? Have they tried a copyright dispute to verdict?'],
 ['Availability','Can you act by the next confirmed deadline? What would your first step be?']
]];
const intros=[
 'Hi, I’m looking for counsel for a Miami-Dade residential lease and escrow dispute. Do you represent tenants? Could we check for conflicts before I explain the case?',
 'Hi, I’m looking for a Miami attorney to respond to a demand about six listing photos. Could you run a conflict check before we discuss the details?'
];
const parties=['Check the landlord and Mendola Corp, Roca Gonzalez PA, Douglas Elliman and its listing agents, LoKation and The Closing Team.','Check the photographer and opposing attorney on the demand letter, the landlord and Mendola Corp, Douglas Elliman and its listing agents, and LiveWorkMiami.'];
const opt=(v,t,sel)=>`<option value="${e(v)}" ${v===sel?'selected':''}>${e(t)}</option>`;
const options=(arr,sel)=>arr.map((t,i)=>opt(i,t,sel)).join('');
const sel=(what,label,opts,c='box')=>`<select aria-label="${e(label)}" class="${c}" data-pick="${what}">${opts}</select>`;
const opts=(what,label,content,choices,c='')=>`<label class="pick ${c}">${content}${sel(what,label,choices,'')}${I('down','mini')}</label>`;
const status=(p,c='lit')=>opts('decision:'+p.id,'Decision for '+p.name,pill(p.d),options(decisions,p.d),c);
const passKinds={fit:'Not a fit',availability:'Not available'};
const reopened=p=>p.d===2&&!!p.reopenedAt;
function decisionDate(raw){
 if(!raw)return '';
 const time=new Date(/^\d{4}-\d\d-\d\d$/.test(raw)?raw+'T12:00:00':raw);
 if(!Number.isFinite(time.getTime()))return '';
 return time.toLocaleDateString('en-US',{month:'short',day:'numeric',...(time.getFullYear()===new Date().getFullYear()?{}:{year:'numeric'})})
}
function decisionNote(p,compact=false){
 const back=reopened(p);
 if(p.d!==5&&!back)return '';
 const when=decisionDate(p.passedAt),why=p.passReason||'No reason recorded';
 const tag=back?['Reopened',decisionDate(p.reopenedAt)].filter(Boolean).join(' '):passKinds[p.passKind]||'';
 const copy=back?['Passed'+(when?' '+when:''),why].join(' · '):why;
 return `<span class="decisionNote${back?' reopened':''}${compact?' compact':''}${p.passReason?'':' missing'}">${tag?'<span class="decisionTag">'+e(tag)+'</span> ':''}<span class="decisionCopy">${e(copy)}</span></span>`
}
function decisionActions(p){
 if(p.d!==5&&!reopened(p))return '';
 const edit=B('editPass:'+p.id,p.passReason?'Edit reason':'Add reason','','textlink');
 const reopen=p.d===5?B('reopen:'+p.id,'Reopen in Vetting','vet','textlink'):'';
 return `<div class="decisionActions">${edit}${reopen}</div>`
}
const decisionBlock=p=>decisionNote(p)+decisionActions(p);
const check=(what,label,yes)=>`<label class="check"><input type="checkbox" data-check="${what}" ${yes?'checked':''}>${label}</label>`;
const input=(p,key,label,placeholder='',rows=0,cls='',type='text')=>{
 const attr=`data-k="${key}" data-id="${p.id}" placeholder="${e(placeholder)}" class="box ${cls}" aria-label="${e(label)}"`;
 return rows?`<textarea rows="${rows}" ${attr}>${e(p[key])}</textarea>`:`<input type="${type}" ${attr} value="${e(p[key])}">`
};
const field=(p,k,name,pl='',rows=0,type)=>`<label class="field"><span class="lbl">${name}</span>${input(p,k,name,pl,rows,'',type)}</label>`;
const duo=p=>`<div class="pair">${field(p,'spoke','Spoke to','Name or role')}${field(p,'fee','Fee / retainer','Rate or fee')}</div>`;
const count=p=>Object.values(p.answers).filter(s=>s.trim()).length;
const progress=p=>`<span data-progress="${p.id}">${count(p)}/${qsets[p.m].length}</span>`;
const flag=p=>iconBtn('flag:'+p.id,p.flag?'fl':'flag',p.flag?'Flagged for Mike · Unflag':'Flag for Mike',p.flag?'lit':'faint',press(p.flag));
const markers=p=>`<span class="flags">${p.flag?'<span role="img" aria-label="Flagged for Mike" title="Flagged for Mike" class="fl">'+I('fl')+'</span>':''}${p.sent?'<span role="img" aria-label="Email sent" title="Email sent">'+I('sent')+'</span>':''}</span>`;
const more=p=>iconBtn('more:'+p.id,'more','More attorney actions','faint');
const visibleNotes=p=>p.notes.filter(n=>n!==p.typing && n.body.trim());
// Older entries contain a month, day and time but no year. Preserve their
// original labels. A date-only marker must not display an invented clock time.
function activityDate(raw,anchor){
 const s=String(raw||'');
 if(!s||s==='Earlier note')return {time:0,text:'Undated'};
 const day=/^\d{4}-\d\d-\d\d$/.test(s);
 const legacy=/^[A-Za-z]{3} \d{1,2}, /.test(s);
 const date=new Date(day?s+'T00:00:00':legacy?s.replace(', ',' '+anchor.getFullYear()+' '):s);
 if(!Number.isFinite(date.getTime()))return {time:0,text:s};
 if(legacy&&date.getTime()>anchor.getTime()+86400000)date.setFullYear(date.getFullYear()-1);
 return {time:date.getTime(),text:legacy?s:date.toLocaleString('en-US',{month:'short',day:'numeric',...(day?{year:'numeric'}:{hour:'numeric',minute:'2-digit'})})}
}
function activities(p,letters=[]){
 const items=[],anchor=new Date(Math.max(Date.now(),p.time||0));
 const add=(kind,title,at,by,body='',extra={})=>{
  const {time,text}=activityDate(at,anchor);
  items.push({kind,title,body,time,meta:[text,by].filter(Boolean).join(' · '),...extra})
 };
 p.notes.forEach((n,i)=>{
  if(n!==p.typing&&n.body.trim())add('note','Note',n.t,n.by,n.body,{index:i})
 });
 p.nextHistory.forEach(n=>{
  if(n.body.trim())add('target','Previous next step',n.t,n.by,n.body)
 });
 // Retain the precision of the original timestamps. Group answers entered
 // together so the conversation stays easy to scan.
 const answers=new Map();
 for(const [q,value] of Object.entries(p.answers)){
  if(!value.trim())continue;
  const stamp=p.stamps[q]||'';
  if(!answers.has(stamp))answers.set(stamp,[]);
  answers.get(stamp).push(qsets[p.m][q][0])
 }
 for(const [stamp,group] of answers){
  const [t,by]=stamp.split(' · ');
  add('list',group.length===1?'Answered · '+group[0]:group.length+' questions answered',t,by)
 }
 for(const ev of [...(p.events||[])].reverse()){
  if(ev.kind==='decision'&&(ev.reasonEdited||ev.value==='pass'||ev.value==='vetting'&&ev.reopenedAt)){
   const reopened=ev.value==='vetting'&&ev.reopenedAt;
   const title=ev.reasonEdited?'Pass reason updated':reopened?'Reopened · Vetting':'Decision · Pass';
   const prior=reopened?['Passed',decisionDate(ev.passedAt)].filter(Boolean).join(' '):'';
   add('check',title,ev.at,ev.by,[prior,passKinds[ev.passKind],ev.passReason].filter(Boolean).join(' · '));
   continue
  }
  const label={
   sent:ev.value?'Marked email sent':'Removed email sent mark',
   flag:ev.value?'Flagged for Mike':'Flag removed',
   cleared:ev.value?'Conflicts cleared':'Conflict clearance removed',
   decision:'Decision · '+(ev.value?String(ev.value)[0].toUpperCase()+String(ev.value).slice(1):'No decision')
  }[ev.kind];
  if(typeof label==='string')add(({sent:'mail',flag:'flag',cleared:'shield',decision:'check'})[ev.kind],label,ev.at,ev.by)
 }
 for(const letter of letters)add('message','Email',letter.at,'','',{letter});
 return items.sort((a,b)=>b.time-a.time)
}
function messageRow(m,meta,opened){
 const preview=m.body.replace(/\s+/g,' ').trim();
 const subject=m.subject.trim()||'(No subject)';
 const party=m.sent?'To '+m.to:'From '+m.from;
 const cc=m.cc?' · Cc '+m.cc:'';
 const title=m.sent?'Email sent':'Email received';
 // No HTML, remote images, tracking pixels or sender-supplied links.
 return `<li class="activityItem mailItem">
   <span class="eventIcon">${I(m.sent?'sent':'mail','mini')}</span>
   <div class="h between"><div class="h wrap g6"><strong>${title}</strong><span class="noteMeta">${e(meta)}</span></div>
    <a class="mailOriginal" href="${e(m.url)}" target="_blank" rel="noopener noreferrer" aria-label="Open original in Gmail · ${e(subject)}">${m.attachment?'Attachments · ':''}Gmail ↗</a></div>
   <details class="mailContent" data-letter="${e(m.id)}" ${opened?'open':''}>
    <summary><span class="mailSubject">${e(subject)}</span><span class="mailParty">${e(party+cc)}</span>
     <span class="mailPreview">${e(preview.slice(0,160))}${preview.length>160?'…':''}</span></summary>
    <div class="mailBody">${opened?e(m.body):''}</div>
   </details>
  </li>`
}
function timeline(p,mail={}){
 const letters=mail.items||[],filter=mail.filter||'all';
 const items=activities(p,letters),notes=items.filter(n=>n.kind==='note');
 const tabs=letters.length||mail.status==='ready'?`<nav class="mailFilters h g4" aria-label="Activity filter">${[
   ['all','All'],['notes','Notes ('+notes.length+')'],['email','Emails ('+letters.length+')']
  ].map(([key,label])=>B('feed:'+key,label,'','mailJump','',press(filter===key))).join('')}</nav>`:
  `<span class="minor faint">${notes.length} ${notes.length===1?'note':'notes'} · Newest first</span>`;
 const status=mail.status==='error'?`<div role="alert" class="mailStatus error">Couldn’t load email. ${B('retryMail','Retry','','textlink')}</div>`:
  mail.status==='loading'?`<div class="mailStatus" role="status">${navigator.onLine?'Loading email…':'Connect to load email.'}</div>`:'';
 const searchMail=letters.length>6&&filter==='email'?`<label class="searchbox mailSearch">${I('search')}<input type="search" data-search-mail aria-label="Search this file’s emails" placeholder="Search this file’s emails…" value="${e(mail.query)}"></label>`:'';
 const rows=items.filter(n=>filter==='email'?n.letter:filter==='notes'?n.kind==='note':true).map(n=>{
   if(n.letter)return messageRow(n.letter,n.meta,mail.open?.has(n.letter.id));
   const control=n.kind==='note'?B('editnote:'+p.id+':'+n.index,'Edit','','textlink','Edit note · '+n.meta):
      n.kind==='list'?B('answers:'+p.id,'Review','','textlink','Review answers'):'';
   return `<li class="activityItem ${n.kind==='note'?'isNote':''}">
    <span class="eventIcon">${I(n.kind,'mini')}</span>
    <div class="h between"><div class="h wrap g6"><strong>${e(n.title)}</strong><span class="noteMeta">${e(n.meta)}</span></div>${control}</div>
    ${n.body?`<p>${e(n.body)}</p>`:''}
   </li>`
 }).join('');
 return `<div class="h between wrap"><h3>Activity</h3>${tabs}</div>${status}${searchMail}
  ${rows?`<ol class="activityList">${rows}</ol>`:status?'':`<p class="minor faint">${filter==='notes'?'No notes yet.':filter==='email'?'No email has been imported for this file.':'No activity recorded yet.'}</p>`}
  ${searchMail?'<p hidden class="minor faint" data-empty-mail>No matching emails.</p>':''}`
}
const saved=p=>`<div class="h between save"><span class="h g4" data-save="${p.id}" role="status">${I('check','mini')} ${p.edited?'Saved':'Updated '+e([p.when,p.by].filter(Boolean).join(' · '))}</span>${check('sent:'+p.id,'Email sent',p.sent)}</div>`;
const blank=()=>({q:'',d:-1,kind:'',phone:false,email:false,flag:false,passed:false,sort:0});
const now=()=>new Date().toLocaleString('en-US',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
function create(app){
 let desk=true,table=false,guide=false,index=0, signed=false, ready=false, account=null;
 let rows=[],m=0,f=blank(),id=-1,tab=0,pane='',undoPane='',mobileList=false,expanded=[],newOne={},drafts={},noteN=0,timer,resumeId=null;
 let passDraft=null,decisionSaving=false;
 let originalContact={},activeEdit,newId=null, previousRecord=-1, prevMode, prevPane='', prevTab=0, onCall=null;
 const scroll={}, viewNames=['desk','ledger','guide'];
 const current=()=>rows.find(p=>p.id===id), all=()=>rows.filter(p=>p.m===m),get=id=>rows.find(p=>p.id===Number(id));
 let mailbox;
 const mailFor=p=>mailbox&&mailbox.dbId===p.dbId&&mailbox.m===p.m?mailbox:undefined;
 const activity=p=>`<section aria-label="Activity history" class="activity" data-activity="${p.id}">${timeline(p,mailFor(p))}</section>`;
 function clearMailbox(){
  const old=mailbox;
  mailbox=undefined;
  old?.stop?.()
 }
 function loadMailbox(p){
  if(!p||!signed||!ready||!p.dbId||mailFor(p))return;
  clearMailbox();
  const state=mailbox={dbId:p.dbId,m:p.m,filter:'all',query:'',status:'loading',open:new Set(),items:[]};
  const complete=(items,status)=>{
   const active=current();
   if(!signed||!active||state!==mailFor(active))return;
   state.items=items;state.status=status;
   if(!items.length)state.filter='all';
   refreshActivity(active)
  };
  const fail=()=>complete([],'error');
  try{state.stop=db.watchMail(p.dbId,p.m?'copyright':'tenant',items=>complete(items,'ready'),fail)}
  catch{fail()}
 }
 app.addEventListener('toggle',event=>{
  const details=event.target;
  if(!details.matches('details[data-letter]')||!details.isConnected||!mailbox)return;
  const key=details.dataset.letter;
  const letter=mailbox.items.find(m=>m.id===key);
  if(!letter)return;
  if(details.open)mailbox.open.add(key);else mailbox.open.delete(key);
  details.querySelector('.mailBody').textContent=details.open?letter.body:''
 },true);
 const num=d=>all().filter(p=>p.d===d).length;
 const search=()=>f.q.trim().toLowerCase();
 const filtered=()=>f.d!==-1||f.phone||f.email||f.flag||f.passed;
 function list(){
  const q=search(),arr=all().filter(p=>{
   if(q)return [p.name,p.firm,p.city,p.phone,p.email,p.fit,decisions[p.d],p.d===5||reopened(p)?p.passReason:'',p.d===5?passKinds[p.passKind]:'',reopened(p)?'Reopened':'',p.next,p.entry,p.spoke,p.fee,...p.notes.map(n=>n.body),...p.nextHistory.map(n=>n.body),...Object.values(p.answers)].join(' ').toLowerCase().includes(q)||(/^[\d ()+-]+$/.test(q)&&q.replace(/\D/g,'')&&p.phone.replace(/\D/g,'').includes(q.replace(/\D/g,'')));
   return (f.d===-1||p.d===f.d)&&(!f.kind||p.d===5&&p.passKind===f.kind)&&(p.d!==5||f.passed||f.d===5)&&(!f.phone||!!p.phone)&&(!f.email||!!p.email)&&(!f.flag||p.flag)
  });
  const rank=d=>d===[0,2,0,3][f.sort]?-1:[4,1,2,0,3,5].indexOf(d);
  return arr.sort((a,b)=>(f.sort===6?a.name.localeCompare(b.name):f.sort===5?a.time-b.time:f.sort===4?b.time-a.time:f.sort?rank(a.d)-rank(b.d):0)||a.order-b.order)
 }
 const nav=()=>`<nav class="nav" aria-label="Case">${matter.map((x,i)=>B('case:'+i,x,i?'copyright':'home','','',press(i===m))).join('')}</nav>`;
 const caseInfo=()=>B('brief',tiny('Case brief'),'brief','','Case brief and deadlines');
 const how=()=>B('how',tiny('Call guide'),'clipboard','','Call guide');
 const add=()=>B('add',tiny('Add attorney'),'plus','outline','Add attorney');
 const acct=()=>B('account','MK','','acct','Mike · Account and updates');
 function header(){
  return `<header class="bar">${brand}${nav()}<div class="fill"></div><div class="h tools g12">${caseInfo()}${table?how():add()}${acct()}</div></header>
    <div class="viewbar"><nav class="seg modes" aria-label="Workspace">${['Call desk','Compare','Guided call'].map((name,i)=>B('mode:'+i,'<span>'+name+'</span>',['desk','compare','guide'][i],'','',press(index===i))).join('')}</nav><button type="button" class="sync" data-act="sync" aria-live="polite"></button></div>`
 }
 const info=()=>search()?'All '+matter[m]+' records · Filters paused':filtered()?[f.d===-1?'':decisions[f.d],passKinds[f.kind],f.phone?'Phone':'',f.email?'Email':'',f.flag?'Flagged':'',f.passed&&f.d!==5?'Incl. passed':''].filter(Boolean).join(' · '):'';
 const summary=()=>info()?`<div class="h between g4 accent micro filterLine"><span>${info()}</span>${B('clear','Clear','','textlink')}</div>`:'';
 const finder=()=>`<label class="searchbox">${I('search')}<input type="search" data-query aria-label="Search ${matter[m]} attorneys and notes" placeholder="Search attorneys…" value="${e(f.q)}">${f.q?iconBtn('clear','x','Clear search'):''}</label>`;
 const sortButton=()=>iconBtn('sort','sort','Sort · '+sorts[f.sort],f.sort?'lit':'faint');
 const filterButton=()=>iconBtn('filters','filter','Filters',filtered()?'lit':'faint');
 const noResults=()=>`<div class="empty">${I('search')}<strong>No matching attorneys</strong>${B('reset','Clear search and filters','','outline')}</div>`;
 const person=p=>B('select:'+p.id,`<span class="fill"><span class="ell pname" title="${e(p.name)}">${e(p.name)}</span><span class="ell org" title="${e(p.firm)}">${e(p.firm||p.city||'No firm listed')}</span>${decisionNote(p,true)}</span><span class="pmeta">${pill(p.d)}${p.flag||p.sent?markers(p):''}</span>`,'','person','',press(id===p.id));
 const recordNav=()=>{
  const a=callList(),i=a.findIndex(p=>p.id===id);
  return `<div class="h g4">${iconBtn('prev','prev','Previous attorney','',i<=0?'disabled':'')}<span class="micro">${i<0?'–':i+1} / ${a.length}</span>${iconBtn('next','next','Next attorney','',i===a.length-1?'disabled':'')}</div>`
 };
 const rail=()=>`<aside class="rail ${mobileList||!list().length?'':'desktop'}"><div class="railHead"><div class="h between"><div class="h"><h2>Attorneys</h2><span class="count">${all().length}</span></div><div class="h g4">${sortButton()}${filterButton()}</div></div>${finder()}</div>${summary()}${list().map(person).join('')||noResults()}<div class="h between railEnd"><span>${num(2)} vetting · ${num(5)} passed</span>${B('passed',f.passed||f.d===5?'Hide passed':'Show passed','','textlink')}</div></aside>`;
 const phone=(p,cls='solid')=>B((p.phone?'call:':'edit:')+p.id,p.phone?'Call '+e(p.phone):'Add phone','phone',cls);
 const email=(p,small=false)=>B('mail:'+p.id,small?tiny('Draft email','notNarrow')+tiny('Email','shortMail'):'Draft email',p.sent?'sent':'mail','outline');
 const callOps=p=>`<div class="h wrap ops">${phone(p)}${email(p,true)}${B('begin:'+p.id,'Call guide','clipboard','faint','Open the guided call')}</div>`;
 const noteField=p=>`<div class="v g6"><div class="h between"><label class="lbl">Add a note</label>${pane!=='history'?B('history:'+p.id,'History','clock','textlink'):''}</div>${input(p,'entry','Call notes','Log a call, email or follow-up…',2)}</div>`;
 const step=p=>`<div class="stepBox">${I('target')}<label class="fill"><div class="cap">Next step<span class="tinyTime" data-timestamp="${p.id}">${e(p.nextTime)}</span></div><textarea data-step rows="1" data-k="next" data-id="${p.id}" aria-label="Next step" placeholder="Add the next action…">${e(p.next)}</textarea></label>${iconBtn('editstep','edit','Edit next step')}</div>`;
 const review=p=>count(p)?B('answers:'+p.id,`Review answers <span class="count">${count(p)}</span>`,'list','textlink reviewLink'):'';
 const log=p=>`<div class="v log">${step(p)}${review(p)}${duo(p)}${noteField(p)}</div>${saved(p)}${activity(p)}`;
 const contact=p=>`<div class="v">${field(p,'phone','Phone','Phone',0,'tel')}${field(p,'email','Email address','Email',0,'email')}${field(p,'site','Website','Website')}<div class="h wrap">${p.site?B('site','Website ↗','','textlink'):''}${p.linkedin?B('linkedin','LinkedIn ↗','','textlink'):''}</div>${field(p,'fit','Why this attorney','Practice and experience',2)}<div class="h wrap">${B('edit:'+p.id,'Edit full record','edit','outline')}${B('plain:'+p.id,'Blank email','mail','outline')}</div></div>`;
 function file(p,mode=tab){
  if(!p)return `<div class="empty desktop">${I('user')}Choose an attorney</div>`;
  return `<main class="file ${mobileList?'desktop':''}"><div class="mobile backbar h between">${B('roster','Attorneys','back','textlink')}${recordNav()}</div><div class="h between hero"><div class="fill"><h1>${e(p.name)}</h1></div><div class="h tools">${status(p)}${flag(p)}${more(p)}</div></div><p class="byline">${e([p.firm,p.city].filter(Boolean).join(' · '))}</p>${decisionBlock(p)}${callOps(p)}<nav class="localnav">${['Call log','Questions '+`<span class="count">${progress(p)}</span>`,'Contact'].map((t,i)=>B('tab:'+i,t,'','','',press(i===mode))).join('')}</nav>${mode===0?log(p):mode===1?question(p):contact(p)+saved(p)}</main>`;
 }
 function rosterTable(){
  const a=list(),full=a.length&&a.every(p=>expanded.includes(p.id)),total=all().length,
   quick=[['Active',total-num(5)],['Vetting',num(2)],['Flagged',all().filter(p=>p.flag).length],['Passed',num(5)]],
   fast=search()||f.phone||f.email||(f.passed&&f.d!==5)||f.flag&&f.d!==-1?-1:f.flag?2:f.d===2?1:f.d===5?3:f.d===-1?0:-1;
  const row=p=>{
   const open=expanded.includes(p.id);
   return `<div class="tr ${open?'open':''} ${p.id===id?'marked-row':''}" data-rec="${p.id}" role="row">
    ${B('row:'+p.id,`<span class="fill"><span class="h g4"><strong class="ell">${e(p.name)}</strong>${p.flag?'<span class="flags fl">'+I('fl')+'</span>':''}</span><span class="ell org" title="${e(p.firm)}">${e(p.firm||p.city||'—')}</span>${decisionNote(p,true)}</span>`,open?'down':'next','rec','',`aria-expanded="${open}"`)}
    ${status(p,'')}
    <span class="money fitText">${e(p.fee||'—')}</span>
    ${B('detail:'+p.id,e(p.next||'Add next step…'),'','twoline')}
    <span class="faint micro updated" data-updated="${p.id}">${e(p.short)}</span>
    <div class="h end g4">${iconBtn(p.phone?'call:'+p.id:'edit:'+p.id,'phone',p.phone?'Call '+p.name+' · '+p.phone:'Add phone for '+p.name,'faint')}${iconBtn('mail:'+p.id,p.sent?'sent':'mail',(p.sent?'Email sent · Draft again for ':'Draft email for ')+p.name,p.sent?'accent':'faint')}</div>
    </div>${open?`<div class="moreBody v">${decisionActions(p)}<div class="pair"><div class="v g6"><div class="h between"><b>Experience & fit</b><span class="faint micro">${e(p.city)}</span></div><p>${e(p.fit||'No details yet.')}</p><p class="minor faint">${e(p.spoke?'Spoke to '+p.spoke:'No contact yet')}</p></div><div class="v g6"><b>Last call note</b><p>${e(p.entry||visibleNotes(p)[0]?.body||'No call notes yet.')}</p></div></div><div class="h between wrap"><div class="h">${flag(p)}${check('sent:'+p.id,'Email sent',p.sent)}</div><div class="h wrap">${B('questions:'+p.id,'Questions '+progress(p),'list','small')}${B('detail:'+p.id,'Open file '+I('next','mini'),'','outline small')}</div></div></div>`:''}`
  };
  return `<main class="sheet"><div class="topline"><div class="h g12"><h1>Attorneys</h1><span class="count">${total}</span></div>${B('add','Add attorney','plus','solid')}</div>
   <div class="toolsLine"><nav class="seg" aria-label="Quick filters">${quick.map(([t,n],i)=>B('quick:'+i,t+' <em>'+n+'</em>','','','',press(fast===i))).join('')}</nav>
   <div class="h g6 searchtools">${finder()}${filterButton()}${sortButton()}${iconBtn(full?'collapse':'expand',full?'collapse':'expand',full?'Collapse all':'Expand all','faint')}</div></div>
   ${fast===-1?summary():''}${f.d===5&&!search()?passFilter():''}
   <div class="tableBox" role="table" aria-label="${matter[m]} attorneys"><div class="tr hd" role="row">${B('byname','Attorney '+I('sort','mini'),'','','Sort by name')}<span>Decision</span><span>Fee</span><span>Next step</span>${B('bydate','Updated '+I('sort','mini'),'','updated','Sort by last edit')}<span style="text-align:right">Contact</span></div>${a.map(row).join('')||noResults()}</div>
   <div class="h between tfoot"><span>${a.length} of ${total} attorneys</span>${B(full?'collapse':'expand',full?'Collapse all':'Expand all',full?'collapse':'expand','small')}</div></main>`
 }
 function firstAction(p){
  if(count(p))return B('answers:'+p.id,'Review answers','list','outline');
  return guide?B('stage:0','Opening','prev','outline'):B('tab:0','Call log','prev','outline')
 }
 function question(p){
  const qs=qsets[p.m],k=p.q,[topic,t]=qs[k],has=p.answers[k]?.trim(),end=k===qs.length-1;
  return `<div class="question">
   <div class="v g12"><div class="h between wrap"><span class="kicker">${e(topic)}</span>${B('questions:'+p.id,'All questions '+progress(p),'list','small lit')}</div>
   <div class="progressRow" aria-hidden="true">${qs.map((x,i)=>`<span data-segment="${i}" class="${i===k?'now':p.answers[i]?.trim()?'done':''}"></span>`).join('')}</div></div>
   <div class="v g6" aria-live="polite"><span class="minor faint">Question ${k+1} of ${qs.length}</span><h2>${e(t)}</h2></div>
   <label class="field" style="flex:0 0 auto"><span class="h between"><span class="lbl">Answer</span><span class="micro faint" data-save="${p.id}">${p.stamps[k]?e(p.stamps[k]):has?'Recorded':'Autosaves'}</span></span>
    <textarea data-k="answer" data-q="${k}" data-id="${p.id}" aria-label="Answer to question ${k+1}" placeholder="Type what they say…" class="box" rows="${guide?4:3}">${e(p.answers[k])}</textarea></label>
    <div class="h between actionrow">${k?B('qprev','Previous','prev','outline'):`<span data-first-action>${firstAction(p)}</span>`}${B('qnext',(end?'Wrap up':'Next question')+I('arrow'),'','solid')}</div>
   </div>`;
 }
 function opener(p){
  return `<div class="v g20"><div class="kicker">Opening script</div><p class="excerpt">“${intros[p.m]}”</p><div class="minirow v g6"><h3>Conflict check</h3><p>${parties[p.m]}</p><div class="h wrap">${check('clearance:'+p.id,'Firm confirmed no conflicts',p.cleared)}</div></div><p class="notice">${p.m?'Call first. Share the demand letter only after clearance.':'Share the brief and its access details separately after clearance.'}</p><div class="h wrap ${count(p)?'between':'end'}">${review(p)}${B('stage:1','Go to questions '+I('arrow'),'','solid')}</div></div>`
 }
 const outcome=p=>`<div class="v"><div class="h between"><h2>Wrap up</h2>${status(p)}</div>${review(p)}${duo(p)}${field(p,'next','Next step','What happens next?',2)}${noteField(p)}${saved(p)}<div class="h between wrap">${B('history:'+p.id,'Full history','clock','textlink')}${B('finish','Finish call '+I('check'),'','solid')}</div>${activity(p)}</div>`;
 function coaching(p){
  if(!p)return `<div class="h between" style="padding:16px">${B('queue','Call queue','list','outline')}</div>${noResults()}`;
  return `<main class="coach"><aside class="side"><div class="h between"><div>${B('queue','Call queue','list','jump')}</div>${recordNav()}</div>
   <div><h1>${e(p.name)}</h1><p class="firm">${e(p.firm)}${p.city?' · '+e(p.city):''}</p>${decisionBlock(p)}</div>
   <div class="v g6"><div class="h"><div class="fill" style="display:grid">${phone(p,'solid call')}</div><div class="mobile h g4">${iconBtn('mail:'+p.id,p.sent?'sent':'mail','Draft an email')}${more(p)}</div></div>
    <div class="h desktop g6">${B('mail:'+p.id,p.sent?'Email sent':'Draft email',p.sent?'sent':'mail','fill outline')}${flag(p)}${more(p)}</div></div>
   <nav class="toc"><span class="cap faint desktop" style="margin:0 10px 8px">Call guide</span>${phase.map((t,i)=>B('stage:'+i,(i===0?tiny(t)+tiny('Opening','mobile'):t)+(i===1?'<span class="n desktop">'+progress(p)+'</span>':''),['shield','list','clear'][i],'','',press(i===p.phase))).join('')}</nav>
   <div class="under"><div class="h between"><span class="faint minor">Decision</span>${status(p,'')}</div><div class="h between">${B('history:'+p.id,'Call notes','note','jump')}<span class="micro faint">${visibleNotes(p).length}</span></div></div>
   </aside><div class="sheetQ">${p.phase===0?opener(p):p.phase===1?question(p):outcome(p)}
    ${p.phase===2?'':`<div style="height:20px"></div><div class="underQ">${I('target')}<div class="fill"><div class="cap faint">Next step</div><p>${e(p.next||'No follow-up yet.')}</p></div>${B('history:'+p.id,'Notes','note','outline small')}</div>`}
   </div></main>`
 }
 const close=()=>iconBtn('close','x','Close','faint');
 const foot=(label,action,ic='',c='solid')=>`<div class="dfoot">${B('close','Cancel','','faint')}${B(action,label,ic,c)}</div>`;
 const heading=(t,sub='',back='')=>`<div class="h between dhead">${back?iconBtn(back,'back','Back'):''}<div class="fill"><h2>${e(t)}</h2>${sub?'<p class="byline">'+e(sub)+'</p>':''}</div>${close()}</div>`;
 const choose=(action,label,i,yes=false,cl='')=>B(action,label+'<span class="fill"></span>'+I(yes?'check':'next','mini'),i,'choice '+cl+(yes?' lit':''),'',yes?press(true):'');
 function contactEditor(p,isNew){
  return `${heading(isNew?'Add attorney':'Edit attorney',matter[m]+' · PH4910')}<div class="pair">${field(p,'name','Full name *','First and last name')}${field(p,'firm','Firm','Firm name')}</div><div class="pair">${field(p,'phone','Phone','(305) 555-0100',0,'tel')}${field(p,'email','Email','name@firm.example',0,'email')}</div><div class="pair">${field(p,'site','Website','https://')}${field(p,'city','City','Miami')}</div>${field(p,'fit','Why this attorney','Relevant experience or referral',2)}${field(p,'linkedin','LinkedIn','Optional profile URL')}<div role="alert" class="warn"></div>${foot(isNew?'Add attorney':'Save changes','commit','check')}`
 }
 function topicList(p){
  const qs=qsets[p.m], answered=count(p), only=pane==='answers'&&answered>0;
  const filters=answered?`<nav aria-label="Show questions" class="seg qaFilters">
    ${B('questions:'+p.id,'All questions <em>'+qs.length+'</em>','','','',press(!only))}
    ${B('answers:'+p.id,'Answered <em>'+answered+'</em>','','','',press(only))}
   </nav>`:'';
  const items=qs.map(([topic,prompt],i)=>{
   const answer=p.answers[i], filled=!!answer?.trim();
   if(only&&!filled)return '';
   const label=filled?'Edit':'Answer';
   return `<article class="qaItem">
     <div class="h between"><span class="kicker">${i+1} · ${e(topic)}</span>
      ${B('go:'+i,label,filled?'edit':'next','textlink',label+' question '+(i+1)+' · '+topic)}</div>
     <h3>${e(prompt)}</h3>
     ${filled?`<p class="qaText">${e(answer)}</p>${p.stamps[i]?`<p class="micro faint">${e(p.stamps[i])}</p>`:''}`:'<p class="minor faint">Not answered</p>'}
    </article>`
  }).join('');
  return `<div class="dhead qaHead v g12"><div class="h between"><div><h2>Questions &amp; answers</h2><p class="byline">${e(p.name)} · ${matter[p.m]}</p></div>${close()}</div>${filters}</div>
   <div class="qaList">${items}</div>${B('stage:0','Opening & conflict check','shield','outline')}`
 }
 function brief(){
  return `${heading(m?'Copyright · Photo demand':'Tenant · Lease & escrow','PH4910  /  Case brief')}<div class="v g6"><h3>Case snapshot</h3><p class="smallBody">${m?'A demand concerns six listing photos. Review the registration dates, permission to use the images and the scope of any release with counsel.':'The lease dispute concerns a payment held in escrow, use of the unit and two notices. Check the receipt and the landlord’s confirmation before describing the payment as settled.'}</p></div>
  <div class="settings v g12"><b>Past deadlines · 2026</b>${m?'<div class="h g12"><b>Nov 6</b> Response to photo demand</div>':'<div class="h g12"><b>Oct 28</b> Pay or vacate notice</div><div class="h g12"><b>Oct 30</b> Cure notice</div>'}<span class="minor faint">No new deadline confirmed.</span></div>
  <div class="v g6"><h3>Intake documents</h3><p>${m?'Demand letter, photo licenses, listing history, removal evidence and revenue records.':'Lease, notices, escrow receipt, listing correspondence and the payment timeline.'}</p></div>
  <div class="dfoot">${m?'':'<a href="/4910/" class="textlink" target="_blank" rel="noopener noreferrer">Open private brief ↗</a>'}${B('how','Call guide','clipboard','outline')}${B('close','Done','check','solid')}</div>`
 }
 function draft(p){
  if(!drafts[p.id])drafts[p.id]={id:'draft',subject:p.m?'Consultation request — photo licensing demand':'Consultation request — PH4910 lease dispute',
   body:['Hi '+p.name.trim().split(/\s+/)[0]+',','',p.m?'I’m looking for counsel to review a demand concerning six listing photos. Could we schedule a 15-minute call to discuss your availability and fees?':'I’m looking for a Miami-Dade tenant attorney for a lease and escrow dispute. Could we schedule a 15-minute call to discuss next steps and fees?','',p.cleared?(p.m?'I can share the demand letter separately.':'The case brief is at https://mikek.ai/4910/. I’ll share access separately.'):'Please let me know what you need to complete a conflict check.','','Thanks,','Mike'].join(nl)};
  return drafts[p.id]
 }
 function mail(p){
  const d=draft(p),cp=(label,key)=>iconBtn('copy:'+key,'copy','Copy '+label,'outline');
  return `${heading('Draft email',matter[m]+' · '+(p.m?'Call first. Share the letter separately after clearance.':p.cleared?'Conflicts cleared. Share brief access separately.':'Wait for conflict clearance before sharing the brief.'))}
   <div class="v g6"><div class="h between"><b>To</b>${opts('to','Recipient',`<span class="ell">${e(p.name)}</span>`,all().map(a=>opt(a.id,a.name,p.id)).join(''))}</div><div class="h">${p.email?`<input aria-label="Email address" readonly class="box fill" data-copy="address" value="${e(p.email)}">${cp('address','address')}`:B('edit:'+p.id,'Add an email address','plus','outline')}</div></div>
   <div class="v g6"><span class="lbl">Subject</span><div class="h">${input(d,'subject','Subject')}${cp('subject','subject')}</div></div>
   ${field(d,'body','Message','Type your email…',7)}<div class="h between">${B('resetdraft','Reset draft','','textlink')}<span class="faint minor">Draft stays in this tab</span></div>
   <div class="h wrap">${B('copy:body','Copy message','copy','outline')}${B('compose','Open in email app','mail','solid','',p.email?'':'disabled')}</div>
   <div class="minirow v g6">${check('sent:'+p.id,'Mark email sent',p.sent)}<p class="minor faint">The email app opens with the recipient and subject. Paste the copied message, send it there, then mark it sent here.</p></div>`
 }
 function passFilter(){
  return `<div class="passFilter" role="group" aria-label="Pass reason">${[['','All'],...Object.entries(passKinds)].map(([kind,label])=>
   B('passFilter:'+kind,label,'','','',press(f.kind===kind))).join('')}</div>`
 }
 function passBox(p){
  const {editing,kind,reason}=passDraft;
  const title=editing?(p.passReason?'Edit pass reason':'Add pass reason'):'Pass on this attorney?';
  const choices=Object.entries(passKinds).map(([k,label])=>B('pickKind:'+k,'<strong>'+label+'</strong><small>'+
   (k==='fit'?'Practice area, experience or fees':'Timing, trial or caseload')+'</small>','','passKind','',press(kind===k))).join('');
  return `${heading(title,p.name)}
   ${!editing&&reopened(p)?decisionNote(p):''}
   <div class="v g6"><span class="lbl" id="kind-label">Why pass?</span><div class="passKinds" role="group" aria-labelledby="kind-label">${choices}</div></div>
   <label class="field"><span class="h between"><span class="lbl">One-line reason</span><span class="passCounter">${reason.length} / 160</span></span>
   <input class="box passReasonBox" data-reason aria-label="One-line reason" aria-describedby="pass-error" required maxlength="160" autocomplete="off" placeholder="e.g. Handles closings only" value="${e(reason)}"></label>
   <div class="passError warn" role="alert" id="pass-error"></div>
   ${foot(editing?'Save reason':'Confirm pass','confirmPass',editing?'check':'pass')}`
 }
 function showPass(p,editing=false){
  if(!p||editing&&p.d!==5&&!reopened(p))return;
  id=p.id;undoPane=pane;
  passDraft={id:p.id,editing,kind:editing?p.passKind||'':'',reason:editing?p.passReason||'':''};
  pane='pass';draw();
  app.querySelector(editing?'.passReasonBox':'.passKind')?.focus({preventScroll:true})
 }
 // Decisions are confirmed by the server before changing the visible status.
 // A rejected save leaves the dialog and its unsaved reason intact.
 async function recordDecision(p,d,details){
  if(working||!p)return;
  const token=generation,editing=details?.editing,back=p.d===5&&d===2;
  const row={...p,id:p.dbId,d},keys=editing?[]:['d'];
  if(details){
   row.passReason=details.reason.trim();row.passKind=details.kind;
   keys.push('passReason','passKind')
  }
  const dialog=app.querySelector('.dialog');
  const locked=app.querySelectorAll('select[data-pick^="decision:"],.passKind,.passReasonBox,[data-act="confirmPass"],[data-act="confirmHire"],[data-act^="reopen:"]');
  const submit=dialog?.querySelector('[data-act="confirmPass"],[data-act="confirmHire"]');
  const label=submit?.innerHTML;
  working=true;decisionSaving=true;
  if(submit)submit.textContent='Saving…';
  locked.forEach(el=>el.disabled=true);showStatus();
  try{
   const history=await db.save(row,keys);
   if(generation!==token)return;
   const live=get(p.id);
   if(!live)throw Error('This file is no longer available.');
   Object.assign(live,{d,time:Date.now(),short:now(),when:'Today',by:'MK'},history?.pass);
   if(history?.events)live.events=history.events;
   if(pane==='pass'||pane==='hire'){pane=undoPane;passDraft=null}
   if(table&&!pane)match();
   renderDone(editing?'Pass reason saved':back?'Reopened · Now in Vetting':'Decision recorded · '+decisions[d])
  }catch(err){
   if(generation!==token)return;
   if(submit)submit.innerHTML=label;
   if(pane!=='pass'&&pane!=='hire')draw();
   failure(err)
  }finally{
   locked.forEach(el=>el.disabled=false);
   working=false;decisionSaving=false;showStatus()
  }
 }
 function dialog(p){
  switch(pane){
   case 'add':case 'edit':return contactEditor(newOne,pane==='add');
   case 'questions':case 'answers':return topicList(p);
   case 'brief':return brief();
   case 'how':return `${heading(matter[m]+' call guide','PH4910 · Before you share documents')}
    <div class="v g6"><h3>Opening script</h3><p class="excerpt">“${intros[m]}”</p></div><div class="v g6"><h3>Conflict check</h3><p>${parties[m]}</p>${p?check('clearance:'+p.id,'Cleared by '+e(p.name),p.cleared):''}</div>
    <div class="v g6"><h3>Ask every firm</h3><p>${m?'Ask about registration, defenses, license scope, settlement range and the cost of a response.':'Ask about tenant defense, timing, who handles the case, fees and documents needed today.'}</p></div><div class="notice">${m?'Call before emailing. Share the demand letter after clearance.':'Share the brief privately after the conflict check.'}</div>
    <div class="dfoot">${B('brief','Case brief','brief','outline')}${p?B('questions:'+p.id,'Questions '+progress(p),'list','solid'):''}</div>`;
   case 'queue':return `${heading('Call queue',matter[m]+' · '+all().length+' attorneys · '+num(2)+' vetting · '+num(5)+' passed')}<div class="h"><div class="fill">${finder()}</div>${sortButton()}${filterButton()}</div>${summary()}<div>${list().map(person).join('')||noResults()}</div>`;
   case 'filters':return `${heading('Filter attorneys',matter[m]+' · '+list().length+' matches')}${search()?'<div class="notice">Search is active. Clear it to apply filters.</div>':''}
   <div class="v g6"><span class="lbl">Decision</span>${sel('fd','Filter by decision',opt(-1,'All decisions',f.d)+options(decisions,f.d))}</div>
   ${f.d===5?'<div class="v g6"><span class="lbl">Pass reason</span>'+passFilter()+'</div>':''}
   ${check('filter:phone','Has phone',f.phone)}${check('filter:email','Has email',f.email)}${check('filter:flag','Flagged for Mike',f.flag)}${f.d===5?'':check('filter:passed','Include passed attorneys',f.passed)}
    <div class="dfoot">${B('reset','Clear all','','outline')}${B('okay',search()?'Clear search & apply':'Show results','check','solid')}</div>`;
   case 'sort':return `${heading('Sort attorneys',matter[m])}<div class="stack">${sorts.map((t,i)=>choose('sortby:'+i,t,'',f.sort===i)).join('')}</div>`;
   case 'detail':return `${heading(p.name,[p.firm,p.city].filter(Boolean).join(' · '))}${decisionBlock(p)}<div class="portrait"><div class="h">${phone(p)}${email(p,true)}</div><div class="h tools">${status(p)}${flag(p)}${more(p)}</div></div>
    <div class="h wrap">${B('questions:'+p.id,'Questions '+progress(p),'list','outline')}${B('desk:'+p.id,'Open in call desk','desk','outline')}${B('edit:'+p.id,'Contact & fit','user','outline')}</div>${log(p)}`;
   case 'more':return `${heading(p.name,p.firm)}<div class="stack">${choose('edit:'+p.id,'Edit contact & fit','edit')}${p.site?choose('site','Firm website','brief'):''}${p.linkedin?choose('linkedin','LinkedIn profile','user'):''}${choose('flag:'+p.id,p.flag?'Unflag for Mike':'Flag for Mike','flag',p.flag)}${choose('history:'+p.id,'Correspondence log','note')}${choose('questions:'+p.id,'Questions '+progress(p),'list')}${choose('plain:'+p.id,'Start blank email','mail')}${choose('delete','Delete attorney','trash',false,'red')}</div>`;
   case 'history':return `${heading('Correspondence log',p.name)}${decisionBlock(p)}${step(p)}${noteField(p)}${saved(p)}${activity(p)}`;
   case 'editnote':return `${heading('Edit call note',p.name+' · '+[p.notes[noteN].t,p.notes[noteN].by].filter(Boolean).join(' · '))}${field(newOne,'body','Call outcome','Notes',5)}${foot('Save note','savenote','check')}`;
   case 'mail':return mail(p);
   case 'delete':return `${heading('Delete '+p.name+'?','Permanently delete this attorney and their call history? Choose Pass instead to keep the file.')}${foot('Delete attorney','remove','trash','outline red')}`;
   case 'pass':return passBox(p);
   case 'hire':return `${heading('Confirm hire','Has Mike confirmed the decision to hire '+p.name+'?')}${foot('Confirm hire','confirmHire','check')}`;
   case 'account':return `${heading('Your account',account.email)}<div class="stack">${choose('updates','Apply tracker updates','upload')}${choose('signout','Sign out','exit')}</div>`;
   case 'updates':return `${heading('Apply tracker updates','Owner only')}<div class="v g6"><p>Choose an updates file. Review the matched attorneys and fields before applying changes.</p><label class="field">JSON file<input type="file" accept=".json,application/json" class="box" id="updates-file"></label><p role="alert" class="warn"></p></div>${foot('Review updates','merge','upload')}`
  }
  return ''
 }
 const userScreen=()=>`<main class="login"><form class="login-box v" id="signin">
 ${brand}<div><h1>Lawyer Call Tracker</h1><p class="faint">Sign in to open your case files.</p></div>
 <label class="field"><span class="lbl">Email</span><input class="box" name="email" type="email" autocomplete="username" autocapitalize="none" required></label>
 <label class="field"><span class="lbl">Password</span><input class="box" name="password" type="password" autocomplete="current-password" required></label>
 <div role="alert" class="warn" id="auth-message"></div>
 <button type="submit" class="solid">Sign in ${I('arrow')}</button>${B('forgot','Forgot password?','','textlink')}
 </form></main>`;
 function draw(){
  const p=current(),changed=previousRecord!==id,switched=prevMode!==index;
  if(!p&&pane&&!['queue','brief','how','sort','filters','add','updates','account'].includes(pane))pane='';
  for(const c of ['rail','file','sheet','side','sheetQ','shade','coach']){
   const old=app.querySelector('.'+c);
   if(old&&old.offsetWidth)scroll[c]=old.scrollTop
  }
  if(changed||prevTab!==tab)scroll.file=scroll.sheetQ=scroll.coach=0;
  if(prevPane!==pane)scroll.shade=0;
  app.className='lt '+viewNames[index];
  if(!p||!signed||!mailFor(p))clearMailbox();
  if(!signed){app.innerHTML=userScreen();return}
  if(p&&((desk&&tab===0)||(guide&&p.phase===2)||pane==='detail'||pane==='history'))loadMailbox(p);
  const overlay=pane?`<div class="shade"><div role="dialog" aria-modal="true" aria-label="${pane==='pass'?'Pass reason':['questions','answers'].includes(pane)?'Questions and answers':e(pane)}" class="dialog ${['detail','history','questions','answers','mail','edit','add'].includes(pane)?'wide':''}">${dialog(p)}</div></div>`:'';
  const content=!ready?`<div class="empty" role="status">${readError?'Could not load the tracker. Check your connection and try again.':'Opening case files…'}${readError?B('reload','Retry','','outline'):''}</div>`:desk?`<div class="work">${rail()}${file(p)}</div>`:table?rosterTable():coaching(p);
  app.innerHTML=`<div class="screen" ${overlay?'inert':''}>${header()}${content}</div>${overlay}<div class="toast" role="status"></div>`;
  fitStep();showStatus();filterMail();
  for(const c of Object.keys(scroll)){
   const el=app.querySelector('.'+c);if(el&&el.offsetWidth)el.scrollTop=scroll[c]
  }
  if(switched||changed){
   const selected=app.querySelector('.rail .person[aria-pressed=true],.tr.marked-row');
   if(!pane&&selected?.offsetWidth&&!(document.activeElement?.hasAttribute('data-query')))selected.scrollIntoView({block:'nearest'})
  }
  previousRecord=id;prevMode=index;prevTab=tab;prevPane=pane
 }
 function fitStep(){
  app.querySelectorAll('[data-step]').forEach(el=>{if(!el.clientWidth)return;el.style.height='auto';el.style.height=(el.scrollHeight+2)+'px'})
 }
 const signal=t=>{
  const box=app.querySelector('.toast');if(!box)return;
  box.textContent=t;clearTimeout(timer);timer=setTimeout(()=>{box.textContent=''},2400)
 };
 function pickOne(val){
  id=val;tab=0;pane='';mobileList=false;
 }
 function match(){
  const a=list();if(!a.some(p=>p.id===id)){id=a[0]?.id??-1;tab=0}if(!a.length)mobileList=true
 }
 function reset(){f=blank();expanded=[];match()}
 function changeCase(i){
  if(m===i)return;
  m=i;f=blank();pickOne(list()[0]?.id??-1);expanded=[]
 }
 function setMode(i){
  index=i;desk=i===0;table=i===1;guide=i===2;pane='';mobileList=false;
  if(!current())match()
 }
 function callList(){
  const a=list(),p=current();
  if(!p||a.includes(p))return a;
  const target=a.findIndex(x=>x.id===onCall?.next);
  a.splice(target<0?Math.max(0,Math.min(a.length,onCall?.offset||0)):target,0,p);
  return a
 }
 function rememberNext(p){
  const a=list(),k=a.indexOf(p);
  if(k>=0)onCall={id:p.id,offset:k,next:a[k+1]?.id}
 }
 function beforeClose(){
  if(pane==='hire'||pane==='pass'){passDraft=null;pane=undoPane;return}
  if((pane==='mail'||pane==='edit')&&resumeId!=null){id=resumeId;resumeId=null}
  if(pane==='filters'&&savedFilters){f=savedFilters;savedFilters=null}
  pane='';if(!current())match()
 }
 function stage(p,i){
  p.phase=i;
  if(i===1&&desk&&['questions','answers'].includes(pane)){tab=1;pane='';mobileList=false;return}
  if(!guide)rememberNext(p);
  setMode(2);scroll.sheetQ=0;scroll.coach=0
 }
 async function promptCopy(key){
  const target=app.querySelector('.dialog [data-copy="'+key+'"],.dialog [data-k="'+key+'"]');
  if(!target)return false;
  try{await navigator.clipboard.writeText(target.value)}
  catch{
   target.focus();target.select();
   try{if(!document.execCommand('copy'))throw Error()}catch{signal('Text selected. Copy it manually.');return false}
  }
  signal('Copied '+(key==='body'?'message':key));return true
 }
 function openSite(value){
  if(!value)throw Error('Add a website first.');
  const url=new URL(/^https?:\/\//i.test(value)?value:'https://'+value);
  if(!['http:','https:'].includes(url.protocol)||url.username||url.password)throw Error('Check the website address.');
  window.open(url.href,'_blank','noopener,noreferrer')
 }
 function authMessage(msg){
  const out=app.querySelector('#auth-message');if(out)out.textContent=msg
 }
 function failure(err){
  const msg=err?.message||'Could not complete that action.';
  const box=app.querySelector('.dialog .warn');
  if(box)box.textContent=msg;else if(!signed)authMessage(msg);else signal(msg);
 }
 function filterMail(){
  if(mailbox?.filter!=='email')return;
  const query=mailbox.query.trim().toLowerCase();
  const hits=new Set(mailbox.items.filter(m=>!query||[m.subject,m.from,m.to,m.cc,m.body].some(t=>t.toLowerCase().includes(query))).map(m=>m.id));
  app.querySelectorAll('details[data-letter]').forEach(el=>el.closest('li').hidden=!hits.has(el.dataset.letter));
  app.querySelectorAll('[data-empty-mail]').forEach(el=>el.hidden=hits.size>0)
 }
 function refreshActivity(p){
  const targets=app.querySelectorAll('[data-activity="'+p.id+'"]');
  if(!targets.length)return;
  const html=timeline(p,mailFor(p));
  targets.forEach(box=>{
   if(box.innerHTML!==html)box.innerHTML=html
  });
  filterMail()
 }
 function renderDone(msg){draw();if(msg)signal(msg)}
 let savedFilters=null,working=false;
 app.addEventListener('submit',async evt=>{
  evt.preventDefault();
  if(evt.target.id!=='signin')return;
  const form=evt.target,submit=form.querySelector('[type=submit]');
  submit.disabled=true;authMessage('Signing in…');
  try{await db.login(form.elements.email.value,form.elements.password.value)}
  catch(err){
   authMessage(err.code==='auth/network-request-failed'?'Could not connect. Check your internet connection.':err.code==='auth/too-many-requests'?'Too many attempts. Wait a moment and try again.':'Check your email and password, or use Forgot password.')
  }finally{submit.disabled=false}
 });
 app.addEventListener('click',async evt=>{
  if(working)return;
  const button=evt.target.closest('[data-act]');
  if(!button&&evt.target.classList.contains('shade')){beforeClose();renderDone();return}
  if(!button)return;
  const [act,arg,arg2]=button.dataset.act.split(':'), n=Number(arg),p=current(),a=callList();
  const previous=button.dataset.act,navIndex=a.indexOf(p);
  let msg='';
  if(!signed){
   if(act==='forgot'){
    const field=app.querySelector('input[type=email]');
    if(!field.reportValidity())return;
    button.disabled=true;
    try{await db.forgot(field.value);authMessage('Check your inbox for a reset link.')}
    catch{authMessage('Could not request a reset link. Check the address and try again.')}
    finally{button.disabled=false}
   }
   return
  }
  if(!ready&&!['sync','reload','account','signout','close'].includes(act))return;
  if(['call','begin','desk','plain','mail','more','detail','history','questions','answers','edit','editnote'].includes(act)&&get(n)){
   if(act==='mail')resumeId=id;
   id=n
  }
  if(['merge','commit','signout','remove'].includes(act)){working=true;button.disabled=true;button.textContent='Working…'}
  try{
  switch(act){
   case 'feed':
    if(p&&mailFor(p)&&['all','email','notes'].includes(arg)){
     mailbox.filter=arg;mailbox.query='';refreshActivity(p);
     if(evt.detail===0)(app.querySelector('.dialog .mailJump[aria-pressed=true]')||app.querySelector('.mailJump[aria-pressed=true]'))?.focus({preventScroll:true})
    }
    return;
   case 'retryMail':clearMailbox();loadMailbox(p);if(p)refreshActivity(p);return;
   case 'reload':location.reload();return;
   case 'sync':
    if(readError){if(!pending())location.reload();else signal('Copy unsaved edits before reloading.');return}
    if(failures.size){for(const key of failures.keys())flush(key);signal('Retrying changes…');return}
    signal(!navigator.onLine||cached?'Waiting for the network. Keep this tab open.':pending()?'Saving edits. Keep this tab open.':'All changes saved to your tracker.');return;
   case 'mode':if(n===1)match();if(n===2&&!guide&&p)rememberNext(p);setMode(n);break;
   case 'desk':setMode(0);tab=0;break;
   case 'begin':stage(current(),0);break;
   case 'case':changeCase(n);onCall=null;break;
   case 'add':newOne={id:'temp'};pane='add';break;
   case 'edit':newOne={...current(),id:'temp'};originalContact={...newOne};pane='edit';break;
   case 'commit':{
    const name=(newOne.name||'').trim(),existing=rows.find(x=>(pane==='add'||x.id!==id)&&x.name.trim().toLowerCase()===name.toLowerCase());
    if(!name)throw Error('Enter a full name.');
    if(existing){
     if(pane==='edit')throw Error('An attorney with this name already exists.');
     changeCase(existing.m);reset();if(existing.d===5)f.passed=true;pickOne(existing.id);pane=table?'detail':'';msg='Existing attorney opened in '+matter[m];break
    }
    newOne.name=name;
    if(pane==='edit'){
     const keys=['name','firm','phone','email','site','city','fit','linkedin'].filter(k=>newOne[k]!==originalContact[k]);
     for(const k of keys)p[k]=newOne[k].trim();
     if(keys.length)update(p,...keys);
     pane=table?'detail':'';if(resumeId!=null)pane='mail';
    }else{
     const created=await db.add({...newOne,m});
     reset();pickOne(uiId(created));if(!current())newId=id;pane=table?'detail':'';msg='Attorney added to '+matter[m]
    }break
   }
   case 'flag':{const person=get(n);person.flag=!person.flag;update(person,'flag');msg=person.flag?'Flagged for Mike':'Flag removed';if(table&&!pane)match();break}
   case 'delete':pane='delete';break;
   case 'remove':
    if(jobs.has(id))throw Error('Wait until this attorney is saved before deleting.');
    await db.remove(p.dbId);rows=rows.filter(r=>r.id!==id);delete drafts[id];beforeClose();match();msg='Attorney deleted';break;
   case 'confirmHire':await recordDecision(p,4);return;
   case 'editPass':showPass(get(n),true);return;
   case 'reopen':{
    const rec=get(n);if(!rec||rec.d!==5)return;
    id=n;rememberNext(rec);await recordDecision(rec,2);return
   }
   case 'pickKind':{
    if(pane!=='pass'||!passDraft||!Object.hasOwn(passKinds,arg))return;
    passDraft.kind=arg;
    app.querySelectorAll('.passKind').forEach(el=>el.setAttribute('aria-pressed',String(el===button)));
    app.querySelector('.passError').textContent='';
    const input=app.querySelector('.passReasonBox');
    input.placeholder=arg==='fit'?'e.g. Handles closings only':'e.g. In trial until January';
    input.focus();return
   }
   case 'confirmPass':{
    const d=passDraft;
    if(pane!=='pass'||!d||d.id!==p?.id)return;
    const input=app.querySelector('.passReasonBox'),err=app.querySelector('.passError');
    d.reason=input.value;
    if(!Object.hasOwn(passKinds,d.kind)){
     err.textContent='Choose Not a fit or Not available.';
     app.querySelector('.passKind').focus();return
    }
    if(!d.reason.trim()||d.reason.length>160||/[\r\n\u2028\u2029]/.test(d.reason)){
     err.textContent='Enter a one-line reason of up to 160 characters.';
     input.setAttribute('aria-invalid','true');input.focus();return
    }
    await recordDecision(p,d.editing?p.d:5,d);return
   }
   case 'passFilter':
    if(f.d!==5||arg&&!Object.hasOwn(passKinds,arg))return;
    f.kind=arg;if(!pane)match();break;
   case 'row':expanded=expanded.includes(n)?expanded.filter(x=>x!==n):[...expanded,n];id=n;break;
   case 'expand':expanded=a.map(p=>p.id);break;
   case 'collapse':expanded=[];break;
   case 'byname':f.sort=f.sort===6?0:6;break;
   case 'bydate':f.sort=f.sort===4?5:4;break;
   case 'sortby':f.sort=n;pane=guide?'queue':'';break;
   case 'quick':f=blank();if(n===1)f.d=2;if(n===2)f.flag=true;if(n===3)f.d=5;match();break;
   case 'passed':f.kind='';if(f.passed||f.d===5){f.passed=false;f.d=-1}else{f.d=-1;f.passed=true}f.q='';match();break;
   case 'clear':if(search()||f.q)f.q='';else reset();match();break;
   case 'filters':savedFilters={...f};pane='filters';break;
   case 'reset':reset();savedFilters=null;pane=guide?'queue':'';break;
   case 'okay':f.q='';savedFilters=null;pane=guide?'queue':'';match();break;
   case 'select':pickOne(n);rememberNext(current());break;
   case 'prev':case 'next':pickOne(a[navIndex+(act==='prev'?-1:1)]?.id??id);rememberNext(current());break;
   case 'tab':tab=n;break;
   case 'roster':mobileList=true;break;
   case 'editstep':{const el=app.querySelector('.dialog [data-step]')||app.querySelector('[data-step]');el.focus();el.select();return}
   case 'editnote':noteN=Number(arg2);newOne={id:'temp',body:current().notes[noteN].body};activeEdit=current().notes[noteN];pane='editnote';break;
   case 'savenote':
    if(!newOne.body.trim())throw Error('Please enter a note.');
    if(p.notes[noteN]!==activeEdit)throw Error('This record changed. Reopen the note first.');
    p.notes[noteN].body=newOne.body;update(p,'notes');pane='history';break;
   case 'stage':stage(p,n);break;
   case 'go':p.q=n;stage(p,1);break;
   case 'qprev':p.q=Math.max(0,p.q-1);break;
   case 'qnext':if(p.q<qsets[p.m].length-1)p.q++;else stage(p,2);break;
   case 'call':{
    const rec=current(),num=rec.phone.split(/(?:\bext\.?|\bx|[,;])/i)[0].replace(/[^0-9+]/g,'');
    if(!num)throw Error('Check the phone number in Contact.');
    if(!guide)stage(rec,0);
    renderDone();location.href='tel:'+num;return
   }
   case 'finish':{
    flush(p.id);p.phase=0;pane='';tab=0;
    const next=get(onCall?.id===p.id?onCall.next:null);
    const nxt=(next&&list().includes(next)?next:a[navIndex+1]);
    if(nxt){pickOne(nxt.id);rememberNext(nxt)}else{match();pane='queue'}
    msg='Call finished';break
   }
   case 'copy':await promptCopy(arg);return;
   case 'site':case 'linkedin':openSite(p[act]);return;
   case 'plain':
    if(!current().email){newOne={...current(),id:'temp'};originalContact={...newOne};pane='edit';break}
    location.href='mailto:'+encodeURIComponent(current().email.trim());return;
   case 'resetdraft':if(confirm('Replace the draft with the original template?'))delete drafts[p.id];break;
   case 'compose':
    if(!p.email||!p.email.includes('@'))throw Error('Please add a valid email address first.');
    if(await promptCopy('body')){
     signal('Paste the copied message into your mail app.');
     location.href='mailto:'+encodeURIComponent(p.email.trim())+'?subject='+encodeURIComponent(draft(p).subject.replace(/[\r\n]/g,' '))
    }
    return;
   case 'signout':
    if(pending())throw Error('Wait for changes to save before signing out.');
    await db.logout();return;
   case 'merge':{
    if(pending())throw Error('Wait for unsaved edits to finish first.');
    const n=await db.importUpdates(app.querySelector('#updates-file').files[0],t=>confirm(t));
    if(n){msg='Applied '+n+' updates';pane=''}break
   }
   case 'close':beforeClose();break;
   default:pane=act
  }
  renderDone(msg);
  const questionControl=app.querySelector('.question');
  if(questionControl&&['go','qprev','qnext','stage'].includes(act)){
   questionControl.scrollIntoView({block:'nearest'});
   if(act==='go')questionControl.querySelector('textarea').focus({preventScroll:true})
  }
  const control=app.querySelector('.qaFilters [aria-pressed=true]')||app.querySelector('.dialog button')||[...app.querySelectorAll('[data-act]')].find(b=>b.dataset.act===previous&&b.offsetWidth>0);
  if(act==='add')app.querySelector('.dialog input')?.focus({preventScroll:true});
  else if(evt.detail===0&&act!=='go')control?.focus({preventScroll:true})
  }catch(err){failure(err)}
  finally{if(working&&button.isConnected){button.disabled=false;button.textContent=({commit:pane==='add'?'Add attorney':'Save changes',remove:'Delete attorney',merge:'Review updates',signout:'Sign out'})[act]}working=false}
 });
 app.addEventListener('change',evt=>{
  const t=evt.target;
  if(t.dataset.pick){
   const [key,num]=t.dataset.pick.split(':'),v=Number(t.value);
   if(key==='fd'){f.d=v;f.kind='';if(v===5)f.passed=false}
   if(key==='to')id=v;
   if(key==='decision'){
    const rec=get(num);id=rec.id;rememberNext(rec);
    if(working||rec.d===v)return;
    t.value=String(rec.d);
    if(v===5){showPass(rec);return}
    if(v===4){undoPane=pane;pane='hire'}
    else {void recordDecision(rec,v);return}
   }
   renderDone();return
  }
  if(!t.dataset.check)return;
  const [key,num]=t.dataset.check.split(':'),p=get(num);
  if(key==='filter')f[num]=t.checked;
  if(key==='sent'){p.sent=t.checked;update(p,'sent')}
  if(key==='clearance'){
   p.cleared=t.checked;update(p,'cleared');
   if(!p.cleared||!drafts[p.id]?.dirty)delete drafts[p.id]
  }
  renderDone(key==='sent'?(t.checked?'Marked sent · MK':'Sent mark removed'):'')
 });
 app.addEventListener('input',evt=>{
  const el=evt.target;
  if(el.hasAttribute('data-reason')&&passDraft){
   passDraft.reason=el.value;
   el.removeAttribute('aria-invalid');
   app.querySelector('.passError').textContent='';
   app.querySelector('.passCounter').textContent=el.value.length+' / 160';return
  }
  if(el.hasAttribute('data-search-mail')&&mailbox){
   mailbox.query=el.value;filterMail();return
  }
  if(el.hasAttribute('data-query')){
   const k=el.selectionStart;
   f.q=el.value;match();draw();
   const newSearch=app.querySelector('.dialog [data-query]')||app.querySelector('[data-query]');
   newSearch.focus({preventScroll:true});newSearch.setSelectionRange(k,k);
   return
  }
  if(!el.dataset.k)return;
  const k=el.dataset.k,key=el.dataset.id;
  if(key==='temp'){newOne[k]=el.value;return}
  if(key==='draft'){const d=draft(current());d[k]=el.value;d.dirty=true;return}
  const p=get(key); if(!p)return;
  el.dataset.modified='1';
  let field=k;
  if(k==='answer'){
   const q=Number(el.dataset.q),wasEmpty=!count(p);
   p.answers[q]=el.value;field='answers.'+q;
   if(!el.value.trim())delete p.stamps[q];
   const first=app.querySelector('[data-first-action]');
   if(first&&wasEmpty!==(!count(p)))first.innerHTML=firstAction(p);
   app.querySelectorAll('[data-progress="'+key+'"]').forEach(out=>out.textContent=count(p)+'/'+qsets[p.m].length)
  }else if(k==='entry'){
   p.entry=el.value;
   if(!p.typing&&p.entry.trim()){
    p.typing={t:now(),by:'MK',body:p.entry};p.notes.unshift(p.typing)
   }
   if(!p.typing)return;
   p.typing.body=p.entry;field='notes'
  }else{
   if(k==='next'&&!el.dataset.editingStep){
    p.stepEdit={};el.dataset.editingStep='1'
   }
   p[k]=el.value
  }
  schedule(p,[field],750);if(k==='next')fitStep()
 });
 app.addEventListener('focusout',evt=>{
  const el=evt.target,k=el.dataset.k,p=get(el.dataset.id);
  if(!k||!p||!el.dataset.modified)return;
  delete el.dataset.modified;
  if(k==='entry'&&p.typing){
   if(!p.entry.trim()&&p.typing._prefix===undefined&&!jobs.get(p.id)?.running){
    p.notes=p.notes.filter(n=>n!==p.typing)
   }
   if(p.entry.trim()&&mailFor(p)?.filter==='email')mailbox.filter='all';
   p.entry='';p.typing=null;el.value='';
   refreshActivity(p);
  }
  if(k==='answer'&&el.value.trim())p.stamps[el.dataset.q]=now()+' · MK';
  if(k==='next'){delete el.dataset.editingStep;p.nextTime=now()+' · MK';app.querySelectorAll('[data-timestamp="'+p.id+'"]').forEach(t=>t.textContent=p.nextTime)}
  flush(p.id);
 });
 app.addEventListener('keydown',evt=>{
  if(evt.key==='Enter'&&!evt.isComposing&&pane==='pass'&&evt.target.hasAttribute('data-reason')){
   evt.preventDefault();app.querySelector('[data-act="confirmPass"]')?.click();return
  }
  if(evt.key==='Escape'&&pane&&!working){evt.preventDefault();beforeClose();renderDone()}
  if(evt.key==='Enter'&&evt.target.hasAttribute('data-query')){evt.preventDefault();if(list().length){pickOne(list()[0].id);pane=table?'detail':'';renderDone()}}
 });
 // Numeric handles keep document names out of element selectors and delegated actions.
 const handles=new Map(),jobs=new Map(),failures=new Map();
 let seq=0,cached=false,pendingSnapshot=false,readError=null,generation=0;
 function uiId(dbId){if(!handles.has(dbId))handles.set(dbId,++seq);return handles.get(dbId)}
 const pending=()=>decisionSaving||jobs.size>0||pendingSnapshot;
 function showStatus(){
  const bar=app.querySelector('.sync');if(!bar)return;
  const error=!!(failures.size||readError),offline=!navigator.onLine||cached;
  bar.classList.toggle('error',error);
  const label=error?'Retry':offline?'Offline':pending()?'Saving…':!ready?'Loading…':'Saved';
  bar.innerHTML=I(error?'x':offline||pending()?'clock':'check')+'<span>'+label+'</span>';
  bar.title=error?'Save or sync failed. Click to retry.':offline?'Waiting for the network. Keep this tab open.':'Automatic cloud saves';
  app.querySelectorAll('[data-save]').forEach(el=>{
   const key=Number(el.dataset.save);
   if(failures.has(key))el.textContent='Save failed · Use Retry';
   else if(jobs.has(key))el.textContent='Saving…';
   else if(offline)el.textContent='Waiting for connection…';
   else if(el.dataset.changed||/Saving|Waiting for|Save failed/.test(el.textContent))el.textContent='Saved · '+now()+' · MK'
  })
 }
 function update(p,...fields){schedule(p,fields,0)}
 function schedule(p,fields,delay){
  let job=jobs.get(p.id);
  if(!job){job={p,dirty:new Set(),running:false,token:generation};jobs.set(p.id,job)}
  p.edited=true;p.time=Date.now();p.short=now();p.by='MK';p.when='Today';
  for(const k of fields)job.dirty.add(k);
  clearTimeout(job.timer);
  if(delay)job.timer=setTimeout(()=>flush(p.id),delay);
  else flush(p.id);
  showStatus()
 }
 async function flush(key){
  const job=jobs.get(key);if(!job||job.running||!job.dirty.size)return;
  job.running=true;clearTimeout(job.timer);failures.delete(key);
  const p=job.p,keys=[...job.dirty];job.dirty.clear();showStatus();
  try{
   const edit=p.stepEdit;
   const history=await db.save({...p,id:p.dbId},keys);
   if(generation!==job.token)return;
   job.running=false;
   if(history?.events)p.events=history.events;
   if(history?.steps&&edit===p.stepEdit&&!job.dirty.has('next')){
    p.nextHistory=history.steps.nextHistory;p.nextTime=history.steps.nextTime;
    app.querySelectorAll('[data-timestamp="'+key+'"]').forEach(t=>t.textContent=p.nextTime)
   }
   if(history?.notes&&!p.typing&&!job.dirty.has('notes')&&!(pane==='editnote'&&id===key)){
    p.notes=history.notes
   }
   if(history)refreshActivity(p);
   if(job.dirty.size){flush(key);return}
   jobs.delete(key)
  }catch(err){
   if(generation!==job.token)return;
   for(const k of keys)job.dirty.add(k);
   job.running=false;failures.set(key,err);signal('Could not save '+p.name+'. Keep this tab open and choose Retry.')
  }
  showStatus()
 }
 function receive(items,meta={}){
  if(!signed)return;
  const first=!ready;
  ready=true;cached=!!meta.fromCache;pendingSnapshot=!!meta.pending;
  readError=null;
  const active=document.activeElement;
  const busy=!!active?.closest('.lt input,.lt select,.lt textarea,.dialog')||!!pane;
  const before=rows;
  const next=items.map(item=>{
   const num=uiId(item.id),local=get(num);
   if(local&&(jobs.has(num)||local.typing||busy&&local.id===id))return local;
   const p={...item,dbId:item.id,id:num};
   if(local&&local.m===p.m){p.q=local.q;p.phase=local.phase;p.entry=local.entry}
   return p
  });
  for(const old of before)if(jobs.has(old.id)&&!next.some(r=>r.id===old.id))next.push(old);
  const changed=first||next.length!==before.length||next.some((p,i)=>p!==before[i]&&(p.time!==before[i]?.time||p.id!==before[i]?.id));
  rows=next;
  if(newId&&get(newId)){
   pickOne(newId);newId=null;pane=table?'detail':'';draw();return
  }
  if(mailbox&&(!current()||!mailFor(current()))){
   clearMailbox();app.querySelectorAll('.mailItem').forEach(node=>node.remove())
  }
  if(!current()&&!busy)match();
  if(first||(!busy&&!working&&changed&&!pendingSnapshot)){draw()}
  else showStatus()
 }
 const flushAll=()=>{for(const id of jobs.keys())flush(id)};
 window.addEventListener('beforeunload',evt=>{if(pending()){flushAll();evt.preventDefault();evt.returnValue=''}});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)flushAll()});
 window.addEventListener('offline',showStatus);
 window.addEventListener('online',()=>{flushAll();showStatus()});
 db.subscribe({
  onAuth(user){
   clearMailbox();generation++;signed=!!user;account=user;ready=false;readError=null;cached=false;pendingSnapshot=false;
   for(const j of jobs.values())clearTimeout(j.timer);
   jobs.clear();failures.clear();handles.clear();
   rows=[];newId=null;passDraft=null;decisionSaving=false;m=0;id=-1;pane='';f=blank();expanded=[];drafts={};tab=0;newOne={};activeEdit=null;resumeId=null;onCall=null;originalContact={};setMode(0);
   draw()
  },
  onRows:receive,
  onError(err){
   readError=err;
   if(!signed){authMessage('Could not sign in. Check your account or refresh to retry.');return}
   if(!ready)draw();else{showStatus();signal('Connection lost. Check unsaved changes and refresh to reconnect.')}
  }
 });
 new ResizeObserver(fitStep).observe(app);
}
create(document.getElementById('tracker'));
