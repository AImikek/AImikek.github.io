import {pncEventsUI} from './pnc-events.js?v=20261023-events';
import {route} from './dashboard.js?v=20261022-dashboard';
import {pncUI} from './pnc.js?v=20261022-dashboard2';
import {formsUI} from './forms.js?v=20261022-dashboard';
import {networkUI} from './network.js?v=20261022-dashboard';
import {initializeApp} from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js';
import {getAuth,onAuthStateChanged,GoogleAuthProvider,signInWithPopup,signOut} from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js';
import {getDatabase,ref,onValue,query,orderByChild,limitToLast} from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js';
const API='https://us-central1-referrals-55bee.cloudfunctions.net/hub';
const app=initializeApp(window.TASKS_FIREBASE_CONFIG),auth=getAuth(app),db=getDatabase(app);
const $=s=>document.querySelector(s),el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
let user=null,state=null,dirty=false,editing=null,upload='',analytics=null,profiles={},feedback={},activity={referrals:[],audit:[]},unsub=[],epoch=0,pickleLoaded=false;
const owners=['michaelkrilivsky@gmail.com','m@mikek.ai'];
const sections={'4910':['PRIVATE ACCESS','4910 access'],forms:['FROM INTEREST TO ACTION','Forms & signatures.'],overview:['ALL YOUR SITES','Dashboard'],pnc:['EVENTS & COMMUNITY','Pups N Chill'],links:['MAKE IT YOURS','Your homepage links.'],analytics:['AUDIENCE & ACTIVITY','Analytics'],tasks:['YOUR PRODUCTIVITY APP','Tasks activity.'],pickleball:['YOUR PICKLEBALL COMMUNITY','Pickleball admin.'],house:['YOUR HOUSEHOLD','House Manager.'],favorites:['YOUR RECOMMENDATIONS','Favorites & partners.'],referrals:['YOUR BUSINESS INBOX','Referrals & applications.']};
function notice(text,error=false){$('#notice').hidden=!text;$('#notice').textContent=text;$('#notice').classList.toggle('error',error);}
function changed(){dirty=true;$('#publish').textContent='Publish changes •';preview();}
async function api(path,options={}){if(!user)throw Error('Sign in first.');const id=epoch;const token=await user.getIdToken();const r=await fetch(API+path,{...options,headers:{'Content-Type':'application/json',Authorization:'Bearer '+token,...options.headers}});const d=await r.json();if(id!==epoch)throw Error('Session changed.');if(!r.ok)throw Error(d.error||'Request failed');return d;}
$('#login').onclick=async()=>{try{$('#login-error').textContent='';await signInWithPopup(auth,new GoogleAuthProvider());}catch(e){$('#login-error').textContent=e.code==='auth/popup-blocked'?'Please allow the Google sign-in popup.':e.code==='auth/unauthorized-domain'?'Sign in on mikek.ai/a. This preview address is not authorized for Google sign-in.':e.code||'Sign-in failed. Try again.';}};
$('#signout').onclick=()=>{if(dirty&&!confirm('Sign out and discard unpublished changes?'))return;signOut(auth);};
const access4910=briefAccessPanel();
onAuthStateChanged(auth,async u=>{
 access4910.clear();
 const id=++epoch;unsub.forEach(f=>f());unsub=[];user=null;state=null;profiles={};feedback={};activity={referrals:[],audit:[]};analytics=null;dirty=false;pickleLoaded=false;houseActivity=[];$('#pickle-frame').replaceChildren();
 for(const sel of ['#house-metrics','#house-activity','#activity','#task-members','#task-feedback','#metrics','#task-metrics','#pickle-metrics','#link-rows','#link-preview','#top-links','#sources','#devices','#daily-chart','#hour-chart'])$(sel).replaceChildren();
 networkUI.clear();formsUI.clear();pncUI.clear();pncEventsUI.clear();$('#ticket-feed-key').value='';$('#ticket-key-wrap').hidden=true;$('#copy-ticket-key').hidden=true;pncActivity=[];eventActivity=[];$('#edit-dialog').close();$('#app').hidden=true;$('#gate').hidden=false;
 if(!u)return;
 if(!u.emailVerified||!owners.includes((u.email||'').toLowerCase())){$('#login-error').textContent='Use your verified Tasks admin Google account.';return;}
 user=u;$('#account-name').textContent=u.email;$('#gate').hidden=true;$('#app').hidden=false;showTab();
 try{await loadState();if(id!==epoch)return;connectTasks();await Promise.allSettled([loadActivity(),loadAnalytics(),loadReferrals(),loadForms(),loadPNC(),loadPNCEvents()]);}catch(e){notice(e.message,true);}
});
async function loadState(){state=await api('/admin/state');dirty=false;$('#publish').textContent='Publish changes';$('#followers').value=state.followers;$('#house-open').href=state.houseUrl||'https://housemanager-kappa.vercel.app';$('#homepage-status').textContent=state.links.filter(l=>!l.hidden).length+' live links';renderLinks();}
function showTab(){window.scrollTo(0,0);const {section,params}=route();let name=section;if(!sections[name])name='overview';document.querySelectorAll('.panel').forEach(n=>n.hidden=n.id!==name);document.querySelectorAll('[data-tab]').forEach(a=>a.classList.toggle('active',a.dataset.tab===name));$('#section-label').textContent=sections[name][0];$('#page-title').textContent=sections[name][1];
 $('#range').hidden=name==='4910';
 access4910.route(name);
 if(name==='referrals'||name==='favorites')networkUI.route(params);if(name==='forms')formsUI.route(params);if(name==='pnc'){pncUI.route(params);pncEventsUI.route(params);}if(name==='analytics'&&user){const site=params.get('site')||'all';if([...$('#site-range').options].some(o=>o.value===site)&&$('#site-range').value!==site){$('#site-range').value=site;loadAnalytics();}const target=params.get('detail');if(target)requestAnimationFrame(()=>$(target==='clicks'?'#click-breakdown':'#site-breakdown').scrollIntoView({block:'start'}));}
 if(name==='pickleball'&&user&&!pickleLoaded){const f=el('iframe');f.title='Pickleball admin dashboard';f.src='/pbt/?p=admin&hub=1&v=20261022b';f.addEventListener('load',()=>f.contentWindow.postMessage({type:'mikek-hub-summary'},location.origin));$('#pickle-frame').append(f);pickleLoaded=true;}}
addEventListener('hashchange',showTab);document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(a&&a.hash===location.hash){e.preventDefault();showTab();}});addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});
function safeImage(src){return typeof src==='string'&&(/^(https:\/\/|\/(?!\/))/.test(src)||/^data:image\/(png|jpeg|webp);base64,/.test(src));}
function image(src){if(!safeImage(src))return el('span','app-icon','☆');const n=el('img');n.src=src;n.alt='';return n;}
function preview(){if(!state)return;$('#preview-followers').textContent=state.followers;$('#link-preview').replaceChildren(...state.links.filter(l=>!l.hidden).map(l=>{const row=el('div','mini-card'),copy=el('div');if(l.header)copy.append(el('small','',l.header));copy.append(el('strong','',l.title),el('p','',l.description));row.append(image(l.logo),copy);return row;}));}
function move(id,delta){const i=state.links.findIndex(l=>l.id===id),j=i+delta;if(j<0||j>=state.links.length)return;[state.links[i],state.links[j]]=[state.links[j],state.links[i]];changed();renderLinks();}
let houseWindow=null,houseActivity=[],pncActivity=[],eventActivity=[];
$('#connect-house').onclick=()=>{houseWindow=window.open('https://housemanager-kappa.vercel.app/admin/hub','mikek-house-connection','popup,width=700,height=800');if(!houseWindow)notice('Please allow the House Manager popup to connect.',true);};
let dragged=null;
function renderLinks(){if(!state)return;$('#link-rows').replaceChildren(...state.links.map((l,i)=>{
 const row=el('div','edit-row');row.dataset.id=l.id;row.draggable=true;const handle=el('button','drag-handle','⠿');handle.type='button';handle.setAttribute('aria-label','Drag '+l.title+' to reorder');
 const copy=el('div','copy');copy.append(el('strong','',l.title+(l.hidden?' · Hidden':'')),el('small','',l.href));const actions=el('div','row-actions');
 for(const [label,fn,aria] of [['↑',()=>move(l.id,-1),'Move '+l.title+' up'],['↓',()=>move(l.id,1),'Move '+l.title+' down'],['Edit',()=>openEditor(l.id),'Edit '+l.title]]){const b=el('button','',label);b.type='button';b.setAttribute('aria-label',aria);b.onclick=fn;if((label==='↑'&&i===0)||(label==='↓'&&i===state.links.length-1))b.disabled=true;actions.append(b);}
 row.append(handle,image(l.logo),copy,actions);row.addEventListener('dragstart',e=>{dragged=l.id;e.dataTransfer.setData('text/plain',l.id);e.dataTransfer.effectAllowed='move';row.classList.add('dragging');});row.addEventListener('dragend',()=>{dragged=null;row.classList.remove('dragging');});row.addEventListener('dragover',e=>{if(dragged)e.preventDefault();});row.addEventListener('drop',e=>{e.preventDefault();if(!dragged||dragged===l.id)return;const from=state.links.findIndex(x=>x.id===dragged),to=state.links.findIndex(x=>x.id===l.id);const [item]=state.links.splice(from,1);state.links.splice(to,0,item);changed();renderLinks();});return row;}));preview();}
$('#followers').addEventListener('input',e=>{if(state){state.followers=e.target.value;changed();}});
$('#add-link').onclick=()=>{if(!state)return;editing=null;openEditor(null);};
function openEditor(id){editing=id;upload='';const l=state.links.find(l=>l.id===id)||{header:'',title:'',description:'',href:'',logo:'',hidden:false};const f=$('#edit-form');for(const k of ['header','title','description','href','logo'])f.elements[k].value=k==='logo'&&l.logo.startsWith('data:')?'':l[k]||'';f.elements.hidden.checked=l.hidden;$('#logo-file').value='';$('#logo-status').textContent=l.logo.startsWith('data:')?'Uploaded logo saved. Choose another to replace it.':'PNG, JPG or WebP. Optimized automatically.';$('#edit-error').textContent='';$('#edit-heading').textContent=id?'Edit link':'Add a link';$('#edit-dialog').showModal();}
$('#close-edit').onclick=()=>$('#edit-dialog').close();
$('#logo-file').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>10000000)throw Error('Choose a PNG, JPG or WebP under 10 MB.');const bitmap=await createImageBitmap(f);const c=document.createElement('canvas');const scale=Math.min(1,128/Math.max(bitmap.width,bitmap.height));c.width=Math.max(1,Math.round(bitmap.width*scale));c.height=Math.max(1,Math.round(bitmap.height*scale));c.getContext('2d').drawImage(bitmap,0,0,c.width,c.height);bitmap.close();upload=c.toDataURL('image/webp',.9);$('#logo-status').textContent='Logo ready ✓';$('#edit-error').textContent='';}catch(e){$('#edit-error').textContent=e.message;}};
function safeDestination(s){try{if(s.startsWith('/')&&!s.startsWith('//')&&!s.includes('\\')&&!/[\x00-\x20]/.test(s))return true;const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password;}catch{return false;}}
$('#edit-form').onsubmit=e=>{e.preventDefault();const f=e.target,old=state.links.find(l=>l.id===editing),href=f.elements.href.value.trim(),logo=upload||f.elements.logo.value.trim()||(old?.logo.startsWith('data:')?old.logo:'');if(!safeDestination(href)||logo&&!safeImage(logo)){$('#edit-error').textContent='Use an https:// link or a site path starting with /.';return;}const next={...(old||{}),id:editing||crypto.randomUUID(),header:f.elements.header.value.trim(),title:f.elements.title.value.trim(),description:f.elements.description.value.trim(),href,logo,hidden:f.elements.hidden.checked,icon:old&&logo===old.logo?old.icon:'image',badge:old?.badge||'',featured:old?.featured||false};if(old)state.links[state.links.indexOf(old)]=next;else state.links.push(next);changed();renderLinks();$('#edit-dialog').close();};
$('#reload-links').onclick=async()=>{if(dirty&&!confirm('Discard your unpublished changes and load the live links?'))return;try{await loadState();notice('Loaded the live homepage.');}catch(e){notice(e.message,true);}};
$('#publish').onclick=async()=>{if(!state)return;const b=$('#publish');b.disabled=true;try{const next=await api('/admin/links',{method:'PUT',body:JSON.stringify(state)});state=next;dirty=false;b.textContent='Publish changes';$('#homepage-status').textContent=state.links.filter(l=>!l.hidden).length+' live links';notice('Published. Your homepage updates within 30 seconds.');await loadActivity();}catch(e){notice(e.message,true);}finally{b.disabled=false;}};
function metric(container,items){container.replaceChildren(...items.map(([value,label])=>{const n=el('div','metric');n.append(el('strong','',String(value)),el('span','',label));return n;}));}
function when(at){return at?new Date(at).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):'Date unavailable';}
function feed(container,rows,empty='No activity yet.'){container.replaceChildren(...(rows.length?rows.map(r=>{const n=el('div','activity-row'),copy=el('div');copy.append(el('strong','',r.title),el('p','',r.detail||''));n.append(copy,el('time','',when(r.at)));return n;}):[el('p','muted',empty)]));}
function connectTasks(){for(const [path,sort,callback] of [['profiles','lastActive',v=>profiles=v],['feedback','createdAt',v=>feedback=v]]){unsub.push(onValue(query(ref(db,path),orderByChild(sort),limitToLast(1000)),s=>{callback(s.val()||{});renderTasks();},e=>{$('#tasks-status').textContent='Connection needs attention';$('#task-feedback').textContent='Tasks access was denied or unavailable. Open Tasks admin to check your sign-in.';notice('Could not load Tasks activity: '+e.code,true);}));}}
function renderTasks(){if(!user)return;const ps=Object.values(profiles),fs=Object.values(feedback).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));const week=Date.now()-7*86400000;$('#tasks-status').textContent=ps.length+' members · '+fs.length+' feedback items';metric($('#task-metrics'),[[ps.length,'Members (up to 1,000)'],[ps.filter(p=>p.lastActive>week).length,'Active in last 7 days'],[ps.reduce((a,p)=>a+(Number(p.taskCount)||0),0),'Tasks reported by members'],[fs.length,'Feedback items (up to 1,000)']]);feed($('#task-feedback'),fs.slice(0,50).map(f=>({title:(f.kind||'Feedback')+' · '+(f.name||'Member'),detail:f.text,at:f.createdAt})));feed($('#task-members'),ps.sort((a,b)=>(b.lastActive||0)-(a.lastActive||0)).slice(0,30).map(p=>({title:p.name||p.email||'Member',detail:(p.taskCount||0)+' tasks · '+(p.standalone?'Installed app':'Browser'),at:p.lastActive})));renderActivity();}
async function loadActivity(){try{activity=await api('/admin/activity');renderActivity();}catch(e){$('#activity').textContent=e.message;}}
function renderActivity(){if(!user)return;const rows=[...eventActivity,...pncActivity,...houseActivity,...activity.referrals.map(r=>({title:r.business||'Referral',detail:'New submission · '+(r.name||'Guest'),at:r.createdAt})),...activity.audit.map(r=>({title:r.action,detail:r.detail,at:r.at})),...Object.values(feedback).map(f=>({title:'Tasks · '+(f.kind||'Feedback'),detail:f.text,at:f.createdAt}))].sort((a,b)=>(b.at||0)-(a.at||0)).slice(0,35);feed($('#activity'),rows);}
function stats(container,entries){container.replaceChildren(...(entries.length?entries.map(([label,value])=>{const r=el('div','stat-row');r.append(el('span','',label),el('strong','',value));return r;}):[el('p','muted','No data yet.')]));}
function bars(container,entries){const max=Math.max(1,...entries.map(x=>x[1]));container.replaceChildren(...entries.map(([label,value])=>{const c=el('div','bar-column'),bar=el('div','bar');bar.style.height=(value/max*150)+'px';bar.title=label+': '+value+' clicks';c.setAttribute('aria-label',bar.title);c.append(bar,el('small','',label));return c;}));}
let analyticsRequest=0;
async function loadAnalytics(){const request=++analyticsRequest;try{$('#analytics-status').textContent='Loading…';const data=await api('/admin/analytics?days='+$('#range').value+'&site='+$('#site-range').value);if(request!==analyticsRequest)return;analytics=data;networkUI.analytics(data);if(route().section==='analytics'&&route().params.has('site')&&data.perSite.some(s=>s.id===route().params.get('site'))&&$('#site-range').value!==route().params.get('site')){showTab();return;}const t=data.totals;metric($('#metrics'),[[t.views,'Page visits'],[t.visitors,'Unique browsers (estimated)'],[t.clicks,'Clicks & actions'],[t.clickRate.toFixed(1)+'%','Visits with a click'],[Math.round(t.averageActiveSeconds)+'s','Average active time'],[Math.round(t.averageFirstClickSeconds)+'s','Average time to first click'],[Math.round(t.averageScroll)+'%','Average scroll depth'],[data.days,'Days in this report']]);$('#analytics-status').textContent=t.views?(data.capped?'Showing the latest 10,000 visits in this period.':'Measured activity for the selected sites and dates.'):'No visits recorded in this period yet. Data starts when tracking goes live.';bars($('#daily-chart'),Object.entries(data.byDay).sort(([a],[b])=>a.localeCompare(b)).map(([d,v])=>[d.slice(5),v.clicks]));bars($('#hour-chart'),Array.from({length:24},(_,i)=>[String(i).padStart(2,'0'),data.byHour[String(i).padStart(2,'0')]||0]));stats($('#top-links'),data.byLink.map(l=>[l.title,l.clicks]));stats($('#sources'),Object.entries(data.sources).sort((a,b)=>b[1]-a[1]));stats($('#devices'),Object.entries(data.devices));}catch(e){if(request===analyticsRequest)$('#analytics-status').textContent=e.message;}}
$('#range').onchange=()=>Promise.allSettled([loadAnalytics(),loadForms(),loadPNC(),loadPNCEvents()]);$('#site-range').onchange=()=>{location.hash='analytics?site='+$('#site-range').value;loadAnalytics();};
async function loadReferrals(){try{networkUI.referrals(await api('/admin/referrals'));}catch(e){networkUI.error(e.message);}}
$('#refresh-referrals').onclick=loadReferrals;
let pncRequest=0;async function loadPNC(){const request=++pncRequest;try{const data=await api('/admin/pnc?days='+$('#range').value);if(request!==pncRequest)return;pncUI.render(data);pncActivity=(data.website?.rows||[]).slice(0,10).map(r=>({title:'Pups N Chill · '+r.form,detail:r.answers?.name||r.answers?.company||'New application',at:r.at}));renderActivity();}catch(e){if(request===pncRequest)pncUI.error(e.message);}}
let eventRequest=0;async function loadPNCEvents(){const request=++eventRequest;try{const data=await api('/admin/pnc-events?days='+$('#range').value);if(request===eventRequest){pncEventsUI.render(data);eventActivity=[...data.sweatpals.history.rows,...data.sponsorship.history.rows].sort((a,b)=>b.updatedAt-a.updatedAt).slice(0,10).map(r=>({title:r.source==='sponsorship'?'Sponsorship · '+r.status:r.kind==='ticket'?'Sweatpals · '+(r.checkedIn?'Check-in':r.status+' ticket'):'Sweatpals · '+r.status+' order',detail:r.eventName+' · '+(r.name||r.tier||r.id),at:r.updatedAt}));renderActivity();$('#connect-ticket-feed').disabled=data.sweatpals.configured;$('#ticket-connection-note').textContent=data.sweatpals.configured?'Receiving key exists. Finish connecting the automation to start receiving records.':'';}}catch(e){if(request===eventRequest)pncEventsUI.error(e.message);}}
$('#refresh-pnc').onclick=()=>Promise.allSettled([loadPNC(),loadPNCEvents()]);
let formsRequest=0;
async function loadForms(){const request=++formsRequest;try{const data=await api('/admin/forms?days='+$('#range').value);if(request===formsRequest)formsUI.render(data);}catch(e){if(request===formsRequest)formsUI.error(e.message);}}
$('#refresh-forms').onclick=loadForms;
$('#refresh').onclick=()=>Promise.allSettled([loadActivity(),loadAnalytics(),loadReferrals(),loadForms(),loadPNC(),loadPNCEvents()]);
$('#export').onclick=()=>{if(!analytics)return;const quote=s=>'"'+String(s).replace(/"/g,'""')+'"';const rows=[['Report','Label','Value'],...Object.entries(analytics.totals).map(([k,v])=>['Totals',k,v]),...Object.entries(analytics.byDay).map(([k,v])=>['Daily clicks',k,v.clicks]),...analytics.byLink.map(l=>['Clicks & actions',l.title,l.clicks]),...Object.entries(analytics.sources).map(([k,v])=>['Source views',k,v]),...Object.entries(analytics.devices).map(([k,v])=>['Device views',k,v]),...analytics.perSite.flatMap(s=>[['Site visits',s.name,s.views],['Site clicks & actions',s.name,s.clicks]]),...analytics.favorites.flatMap(f=>[['Favorite opens',f.name,f.opens],['Favorite outbound clicks',f.name,f.outbound]])];const a=el('a');a.href=URL.createObjectURL(new Blob([rows.map(r=>r.map(v=>quote(/^[=+@-]/.test(String(v))?"'"+v:v)).join(',')).join('\n')],{type:'text/csv'}));a.download='mikek-analytics.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);};
addEventListener('message',e=>{const frame=$('#pickle-frame iframe');if(!user||!frame||e.source!==frame.contentWindow||e.origin!==location.origin||e.data?.type!=='mikek-pickleball-summary')return;const d=e.data;if(d.error){$('#pickle-metrics').replaceChildren();$('#pickle-status').textContent='Uses your Pickleball sign-in';$('#pickle-message').textContent=d.error;return;}if(!Number.isFinite(d.players))return;metric($('#pickle-metrics'),[[d.players,'Registered players'],[d.tournaments,'Tournaments'],[d.feedback,'Feedback items'],[d.courtSubmissions,'Court submissions']]);$('#pickle-status').textContent=d.players+' players · '+d.tournaments+' tournaments';$('#pickle-message').textContent='Connected through your existing Pickleball admin sign-in.';});

addEventListener('message',e=>{
 if(!user||!houseWindow||e.source!==houseWindow||e.origin!=='https://housemanager-kappa.vercel.app'||e.data?.type!=='mikek-house-summary')return;
 const d=e.data;if(d.error){houseActivity=[];$('#house-metrics').replaceChildren();$('#house-activity').replaceChildren();$('#house-message').textContent=String(d.error);$('#house-status').textContent='Sign in to House Manager';renderActivity();return;}
 if(![d.employees,d.openShifts,d.submittedShifts,d.pendingTasks].every(n=>Number.isFinite(n)&&n>=0&&n<=100))return;
 metric($('#house-metrics'),[[d.employees,'Active employees'],[d.openShifts,'Open / planned shifts'],[d.submittedShifts,'Submitted shifts'],[d.pendingTasks,'Tasks awaiting approval']]);
 houseActivity=(Array.isArray(d.activity)?d.activity:[]).slice(0,8).map(r=>({title:String(r.title).slice(0,150),detail:String(r.detail).slice(0,50),at:Number(r.at)||0}));
 feed($('#house-activity'),houseActivity);$('#house-status').textContent=d.openShifts+' open / planned shifts';$('#house-message').textContent='Connected · updated '+when(d.at)+'. Keep the House Manager connection window open for updates.';renderActivity();
});

$('#connect-ticket-feed').onclick=async()=>{const b=$('#connect-ticket-feed');b.disabled=true;try{const d=await api('/admin/pnc-events/connect',{method:'POST',body:JSON.stringify({source:'sweatpals'})});$('#ticket-feed-key').value=d.key;$('#ticket-key-wrap').hidden=false;$('#copy-ticket-key').hidden=false;$('#ticket-connection-note').textContent='Key created. Copy it into the automation Authorization header; it will not be displayed again after leaving this page.';}catch(e){$('#ticket-connection-note').textContent=e.message;b.disabled=false;}};
$('#copy-ticket-key').onclick=async()=>{try{await navigator.clipboard.writeText($('#ticket-feed-key').value);$('#ticket-connection-note').textContent='Receiving key copied.';}catch{$('#ticket-feed-key').select();$('#ticket-connection-note').textContent='Select and copy the receiving key.';}};

// Private reader activity stays out of the public site analytics and overview feed.
function briefAccessPanel(){
 const base='https://us-central1-referrals-55bee.cloudfunctions.net/briefAccess/admin';
 const panel=$('.access-panel'), report=$('#access-report'), form=$('#access-form'), search=$('#access-search');
 const calendar=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',second:'2-digit',timeZoneName:'short'});
 const pageSize=20;
 let snapshot=null,timer=null,request=null,pages={};
 function note(selector,text=''){
  const node=$(selector);node.textContent=text;node.hidden=!text;
 }
 function stamp(at){
  if(!at||!Number.isFinite(at))return '—';
  const t=el('time','',calendar.format(at));t.dateTime=new Date(at).toISOString();return t;
 }
 function duration(value){
  const seconds=Math.max(0,Math.floor(Number(value)||0)),h=Math.floor(seconds/3600),m=Math.floor(seconds/60)%60,s=seconds%60;
  return h?h+'h '+m+'m':m?m+'m '+s+'s':s+'s';
 }
 function actionButton(action,label,email,id){
  const b=el('button',action==='approve'?'primary':'outline',label);
  b.type='button';b.dataset.action=action;b.setAttribute('aria-label',label+' for '+email);
  b.onclick=()=>apply(action,email,id);
  return b;
 }
 function buttons(...items){
  const div=el('div','access-controls');div.append(...items);return div;
 }
 function table(key,headers,records,create,empty){
  const target=$('#access-'+key);
  if(!records.length){
   target.replaceChildren(el('p','muted access-empty',search.value.trim()?'No matching records.':empty));
   return;
  }
  const t=el('table','report-table'),head=t.createTHead().insertRow(),body=t.createTBody();
  t.setAttribute('aria-label',({sessions:'Current sessions',history:'Past sessions',pending:'Pending requests',events:'Access log',approved:'Approved accounts',revoked:'Revoked access'})[key]);
  for(const title of headers){const th=el('th','',title);th.scope='col';head.append(th);}
  const limit=(pages[key]||1)*pageSize;
  for(const row of records.slice(0,limit)){
   const tr=body.insertRow();
   create(row).forEach((value,i)=>{
    const td=tr.insertCell();td.dataset.label=headers[i];if(value!=null)td.append(value);
   });
  }
  target.replaceChildren(t);
  if(records.length>limit){
   const more=el('button','text-button','Show more · '+(records.length-limit)+' remaining');
   more.type='button';more.onclick=()=>{pages[key]=(pages[key]||1)+1;render();};target.append(more);
  }
 }
 function render(){
  if(!snapshot||!user)return;
  const {now,people,sessions,events,truncated}=snapshot;
  const q=search.value.trim().toLowerCase(),matches=r=>!q||String(r.email||'').toLowerCase().includes(q);
  const active=r=>r.lastSeen>0&&now-r.lastSeen<=90000;
  const open=r=>!r.endedAt&&r.expiresAt>now;
  const ended=r=>r.endedAt||r.expiresAt;
  const signed=sessions.filter(open).sort((a,b)=>b.lastSeen-a.lastSeen);
  const past=sessions.filter(r=>!open(r)).sort((a,b)=>ended(b)-ended(a));
  const byEmail=(a,b)=>a.email.localeCompare(b.email);
  const approved=people.filter(r=>r.status==='approved').sort(byEmail);
  const pending=people.filter(r=>r.status==='pending').sort((a,b)=>b.requestedAt-a.requestedAt);
  const revoked=people.filter(r=>r.status==='revoked').sort((a,b)=>b.updatedAt-a.updatedAt);
  const count=rows=>new Set(rows.map(r=>r.email)).size;
  metric($('#access-metrics'),[[count(signed.filter(active)),'Active people'],[count(signed),'People signed in'],[approved.length,'Approved accounts'],[pending.length,'Pending requests']]);
  $('#access-limited').hidden=!truncated;
  $('#access-updated').replaceChildren('Updated ',stamp(now));
  table('sessions',['Email','Status','Signed in','Last seen','Active time','Actions'],signed.filter(matches),r=>[
   r.email,active(r)?el('span','pill access-active','Active'):el('span','pill','Idle'),stamp(r.startedAt),stamp(r.lastSeen),duration(r.activeSeconds),buttons(actionButton('end','End session',r.email,r.id))
  ],'No one is signed in.');
  table('pending',['Email','Requested','Actions'],pending.filter(matches),r=>[
   r.email,stamp(r.requestedAt),buttons(actionButton('approve','Approve',r.email),actionButton('dismiss','Dismiss',r.email))
  ],'No pending requests.');
  table('approved',['Email','Role','Last sign-in','Last seen','Actions'],approved.filter(matches),r=>{
   const role=el('div','',r.role==='owner'?'Owner':'Reader');
   if(r.role!=='owner'&&r.updatedAt){
    const updated=el('small');updated.append('Updated ',stamp(r.updatedAt));role.append(updated);
   }
   return [r.email,role,stamp(r.lastLogin),stamp(r.lastSeen),r.role==='owner'?null:buttons(actionButton('revoke','Revoke',r.email))];
  },'No approved accounts.');
  table('revoked',['Email','Revoked','Last sign-in','Actions'],revoked.filter(matches),r=>[
   r.email,stamp(r.updatedAt),stamp(r.lastLogin),r.role==='owner'?null:buttons(actionButton('approve','Restore',r.email))
  ],'No revoked accounts.');
  function readable(s){return String(s||'').replace(/[_-]+/g,' ').replace(/^./,c=>c.toUpperCase());}
  table('history',['Email','Signed in','Last seen','Ended','Active time'],past.filter(matches),r=>{
   const end=el('div');end.append(stamp(ended(r)),el('small','',readable(r.reason)||(r.endedAt?'Ended':'Expired')));
   return [r.email,stamp(r.startedAt),stamp(r.lastSeen),end,duration(r.activeSeconds)];
  },'No past sessions recorded.');
  table('events',['Email','Event','Time','By'],events.filter(matches).sort((a,b)=>b.at-a.at),r=>[
   r.email,readable(r.action),stamp(r.at),r.actor||'—'
  ],'No access events recorded.');
  report.hidden=false;
 }
 function resetData(){
  snapshot=null;pages={};report.hidden=true;$('#access-updated').replaceChildren();
  for(const key of ['sessions','approved','pending','revoked','history','events','metrics'])$('#access-'+key).replaceChildren();
 }
 function busy(working){
  $('#access-refresh').disabled=working;
  for(const b of panel.querySelectorAll('button[data-action],#access-form button,#access-email'))b.disabled=working;
 }
 function clear(){
  clearTimeout(timer);request?.abort();request=null;resetData();busy(false);
  form.reset();search.value='';note('#access-message');note('#access-error');
 }
 function visible(){return user&&!panel.hidden&&!document.hidden;}
 function schedule(){
  clearTimeout(timer);
  if(visible())timer=setTimeout(()=>refresh(),30000);
 }
 async function refresh(change){
  if(!user||panel.hidden||request||(!change&&document.hidden))return;
  clearTimeout(timer);
  const controller=new AbortController(),account=user,version=epoch;
  request=controller;
  const current=()=>request===controller&&account===user&&epoch===version;
  const deadline=setTimeout(()=>controller.abort(),20000);
  let saved=false;
  busy(true);note('#access-error');
  if(!snapshot)$('#access-updated').textContent='Loading access records…';
  if(change)note('#access-message');
  try{
   const token=await account.getIdToken();
   if(!current())return;
   if(controller.signal.aborted)throw new Error('Authentication timed out');
   async function send(command){
    const opts={signal:controller.signal,cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',headers:{Authorization:'Bearer '+token}};
    if(command){opts.method='POST';opts.headers['Content-Type']='application/json';opts.body=JSON.stringify(command);}
    const response=await fetch(base+(command?'/action':''),opts);
    if(!response.ok)throw Object.assign(new Error('Access request failed'),{status:response.status});
    return response.json();
   }
   if(change){
    const result=await send(change);
    if(!current())return;
    if(!result.ok)throw new Error('Action failed');
    saved=true;
    if(change.action==='approve'&&$('#access-email').value.trim().toLowerCase()===change.email)form.reset();
    const labels={approve:'Reader approved. They can now request a link. No email was sent.',revoke:'Reader access revoked.',end:'Session ended.',dismiss:'Request dismissed.'};
    note('#access-message',labels[change.action]);
   }
   const data=await send();
   if(!current())return;
   if(!Number.isFinite(data.now)||![data.people,data.sessions,data.events].every(Array.isArray))throw new Error('Invalid access report');
   snapshot=data;render();
  }catch(e){
   if(!current())return;
   const denied=e.status===401||e.status===403;
   resetData();
   if(denied){
    note('#access-message');form.reset();search.value='';
    note('#access-error','4910 access is restricted to the designated owner. Sign out and use Michael’s verified personal Gmail account.');
   }else{
    const hint=saved?'Change saved. ':change?'Change unconfirmed. Check the latest records before retrying. ':'';
    note('#access-error',hint+'Could not load 4910 access. Refresh to try again.');
   }
  }finally{
   clearTimeout(deadline);
   if(current()){request=null;busy(false);schedule();}
  }
 }
 function apply(action,email,id){
  if(!user||panel.hidden||request||!snapshot)return;
  const prompts={
   approve:'Allow '+email+' to read 4910? They can request a sign-in link. This does not send an email.',
   revoke:'Revoke access for '+email+' and end their 4910 sessions?',
   end:'End this 4910 session for '+email+'? They can sign in again if approved.',
   dismiss:'Dismiss the pending request for '+email+'?'
  };
  if(!confirm(prompts[action]))return;
  refresh({action,email,...(action==='end'?{id}:{})});
 }
 form.addEventListener('submit',e=>{
  e.preventDefault();
  const email=$('#access-email').value.trim().toLowerCase();
  if(snapshot?.people.some(r=>r.email.toLowerCase()===email&&r.status==='approved')){
   note('#access-message','This address already has access.');return;
  }
  if(email)apply('approve',email);
 });
 search.addEventListener('input',()=>{pages={};render();busy(!!request);});
 $('#access-refresh').onclick=()=>refresh();
 document.addEventListener('visibilitychange',()=>{if(visible())refresh();else clearTimeout(timer);});
 function revealTab(){
  if(!user||panel.hidden)return;
  const nav=$('#navigation'),tab=$('[data-tab="4910"]');
  if(nav.scrollWidth>nav.clientWidth)nav.scrollLeft+=tab.getBoundingClientRect().left-nav.getBoundingClientRect().left-(nav.clientWidth-tab.offsetWidth)/2;
 }
 matchMedia('(max-width:750px)').addEventListener('change',revealTab);
 return {clear,route(name){
  if(name!=='4910'){clear();return;}
  revealTab();
  if(visible())refresh();
 }};
}
