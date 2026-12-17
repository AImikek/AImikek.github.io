// Same project, collection and document IDs as the original tracker.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged, sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { getFirestore, collection, doc, deleteDoc, onSnapshot, serverTimestamp, updateDoc, runTransaction, writeBatch } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBF7M6yz7bpEfXWOai5uKYhkKz3u19bFFs",
  authDomain: "ph4910-lawyer-tracker.firebaseapp.com",
  projectId: "ph4910-lawyer-tracker",
  storageBucket: "ph4910-lawyer-tracker.firebasestorage.app",
  messagingSenderId: "904928341738",
  appId: "1:904928341738:web:106824414b7ebc76827193"
};
const VERIFIED_LINKEDIN = {
  carlson: "https://www.linkedin.com/company/lscarlsonlaw/",
  salcines: "https://www.linkedin.com/company/law-offices-of-jacqueline-a-salcines-pa"
};
const ownerDigest = "71c460b3254003f3f89617a18cbf7f1edb6b5283e62da3ad936dd55e8f1ed61c";
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const attorneys = collection(db, 'lawyers');
const decisions = ['', 'priority', 'vetting', 'hold', 'hire', 'pass'];
const fields = {
  name:'name', firm:'firm', phone:'phone', email:'email', city:'city',
  site:'website', linkedin:'linkedin', fit:'fit', spoke:'spokeTo', fee:'feeRetainer'
};
const str = v => String(v ?? '');
const ref = id => doc(attorneys, id);
const source = new Map();
let activeUser;

// This check keeps the owner's address off the public login page.
// Authorization for all reads and writes is enforced by Firestore rules.
async function isOwner(email) {
  const normalized = new TextEncoder().encode(str(email).trim().toLowerCase());
  const digest = await crypto.subtle.digest('SHA-256', normalized);
  return Array.from(new Uint8Array(digest), x=>x.toString(16).padStart(2,'0')).join('') === ownerDigest;
}
function owner() {
  if (!activeUser || auth.currentUser?.uid !== activeUser.uid) throw new Error('Sign in to your tracker first.');
  return activeUser.email;
}
const stamp = () => ({updatedBy:owner(), updatedAt:serverTimestamp()});
const today = () => new Date().toISOString().slice(0,10);
function initials(email) {
  if (!email) return '';
  if (str(email).toLowerCase() === activeUser?.email?.toLowerCase()) return 'MK';
  return str(email).split('@')[0].replace(/[^a-z]/gi,'').slice(0,2).toUpperCase();
}
function dateTime(date = new Date()) {
  const day = date.toLocaleDateString('en-US', {month:'short',day:'numeric'});
  const hour = date.toLocaleTimeString('en-US', {hour:'numeric',minute:'2-digit'});
  return day + ', ' + hour;
}
function updated(value) {
  const time = value?.toMillis?.() ?? (value?.seconds != null ? value.seconds*1000 : Date.parse(value));
  if (!Number.isFinite(time)) return {time:0, when:'—', short:'—'};
  const date = new Date(time);
  const [day,hour] = dateTime(date).split(', ');
  const current = date.toDateString() === new Date().toDateString();
  return {time, when:(current?'Today':day)+' · '+hour, short:current?hour:day};
}
const prefix = () => dateTime()+' · MK — ';

// Keep the original plain-text format. An entry can contain arbitrary line breaks,
// and text predating timestamped notes must survive the first edit unchanged.
const stampPattern = /^([A-Za-z]{3} \d{1,2}, \d{1,2}:\d{2}[ \u202f\xa0][AP]M) · ([A-Z?]{1,2}) — /gm;
function entries(text) {
  const all = str(text);
  if (!all) return [];
  const starts = Array.from(all.matchAll(stampPattern));
  if (starts[0]?.index !== 0) starts.unshift(Object.assign(['','Earlier note',''], {index:0}));
  return starts.map((match, i) => {
    let end = starts[i+1]?.index ?? all.length;
    const sep = i ? (all[match.index-2] === '\r' ? '\r\n' : '\n') : '';
    if (starts[i+1]) end -= all[end-2] === '\r' ? 2 : 1;
    const body = all.slice(match.index+match[0].length, end);
    return {t:match[1], by:match[2], body, _prefix:match[0], _original:body, _sep:sep};
  });
}
const joinEntries = items => items.map((n,i)=>(i ? n._sep || '\n' : '')+n._prefix+n.body).join('');
const displayStamp = n => n?._prefix ? n.t+' · '+n.by : '';

function stepFields(value) {
  const steps=entries(value), current=steps.pop();
  return {next:current?.body ?? '',nextTime:displayStamp(current),nextHistory:steps.reverse()};
}

// Before a history existed these two markers carried only a date.
// Retain that date even if the marker is subsequently cleared.
function activityEvents(data) {
  const events=Array.isArray(data.activityEvents) ? data.activityEvents.filter(e=>e&&typeof e.at==='string') : [];
  for (const [kind,enabled,field] of [['sent',data.emailSent,'emailSent'],['flag',data.flaggedTomorrow,'flagged']]) {
    const at=data[field+'At'];
    if (enabled && at && !events.some(e=>e.kind===kind)) {
      events.push({kind,at:str(at),by:initials(data[field+'By']),value:true});
    }
  }
  return events;
}

// Only the decision itself establishes a pass date. A note edit, reason
// correction or unrelated updatedAt must never make an old pass look new.
function isoDate(value) {
  return typeof value==='string' && /^\d{4}-\d\d-\d\d(?:T\d\d:\d\d.*)?$/.test(value)
    && Number.isFinite(Date.parse(value)) ? value : '';
}
function decisionState(data) {
  let passedAt='', reopenedAt='', previous='';
  for (const event of Array.isArray(data.activityEvents) ? data.activityEvents : []) {
    if (event?.kind!=='decision' || event.reasonEdited) continue;
    if (event.value==='pass') {
      passedAt=isoDate(event.passedAt)||isoDate(event.at);
      reopenedAt='';
    } else if (event.value==='vetting' && previous==='pass') {
      reopenedAt=isoDate(event.reopenedAt)||isoDate(event.at);
    }
    previous=event.value;
  }
  return {
    decision:data.decision||'',
    passReason:typeof data.passReason==='string'?data.passReason.trim():'',
    passKind:['fit','availability'].includes(data.passKind)?data.passKind:'',
    passedAt:isoDate(data.passedAt)||passedAt,
    reopenedAt:data.decision==='pass'?'':isoDate(data.reopenedAt)||reopenedAt
  };
}

// Prepare one immutable intent before Firestore can retry the transaction.
// Only the two descriptive fields are user input. Dates come from the tracker.
function prepareDecision(original,input,at) {
  const base={...original};
  const {decision:before,...prior}=base;
  const value=input.decision??before;
  const changed=before!==value, passing=changed&&value==='pass';
  const reopening=before==='pass'&&value==='vetting';
  const editing='passReason' in input || 'passKind' in input;
  let pass;
  if (passing || reopening || editing) {
    pass={...prior};
    const reason=typeof input.passReason==='string'?input.passReason.trim():'';
    const kind=input.passKind;
    const blankReopen=reopening&&!prior.passReason&&!reason&&!kind;
    if (passing || (editing&&!blankReopen)) {
      if (!passing && before!=='pass' && !(before==='vetting'&&prior.reopenedAt)) {
        throw Error('Only a passed or reopened attorney can have a pass reason.');
      }
      if (!reason || reason.length>160 || /[\r\n\u2028\u2029]/.test(reason)) {
        throw Error('Enter a one-line pass reason of up to 160 characters.');
      }
      if (!['fit','availability'].includes(kind)) throw Error('Choose fit or availability for the pass.');
      pass.passReason=reason;
      pass.passKind=kind;
    }
    if (passing) { pass.passedAt=at; pass.reopenedAt=''; }
    if (reopening) pass.reopenedAt=at;
  }
  const edited=pass && (pass.passReason!==prior.passReason || pass.passKind!==prior.passKind);
  const event=changed||edited
    ? {kind:'decision',value,at,by:'MK',...pass,...(!changed?{reasonEdited:true}:{})}
    : null;
  return {base,value,pass,event};
}

function applyDecision(change,data,patch,events) {
  const latest=decisionState(data);
  if (Object.keys(change.base).some(k=>change.base[k]!==latest[k])) {
    throw Error('This decision or pass reason changed elsewhere. Reload the file before trying again.');
  }
  patch.decision=change.value;
  if (change.pass) Object.assign(patch,change.pass);
  if (change.event) events.push(change.event);
}

function asRow(id, data) {
  const m = data.category === 'copyright' ? 1 : 0;
  const baseline=decisionState(data);
  const {decision,...pass}=baseline;
  const row = {
    id, m, order:Number(data.order) || 99, d:Math.max(0,decisions.indexOf(decision)),
    ...pass, _decisionBase:baseline,
    ...updated(data.updatedAt), by:initials(data.updatedBy),
    sent:!!data.emailSent, sentBy:initials(data.emailSentBy), sentAt:str(data.emailSentAt),
    flag:!!data.flaggedTomorrow, flagBy:initials(data.flaggedBy), flagAt:str(data.flaggedAt),
    cleared:data.conflictCleared === true, phase:0, entry:'',
    notes:entries(data.additionalNotes).reverse(), answers:{}, stamps:{},
    ...stepFields(data.nextStep), events:activityEvents(data)
  };
  for (const [k,path] of Object.entries(fields)) row[k]=str(data[path]);
  row.linkedin ||= Object.hasOwn(VERIFIED_LINKEDIN,id) ? VERIFIED_LINKEDIN[id] : '';
  const size=m ? 12 : 14;
  for (let q=0; q<size; q++) {
    const raw=str(data.callAnswers?.[q]);
    const parts=entries(raw);
    if (!parts.length) continue;
    // Multi-entry answers keep the historic stamps in the text area verbatim.
    row.answers[q]=parts.length===1 ? parts[0].body : raw;
    row.stamps[q]=displayStamp(parts.at(-1));
  }
  row.q=Array.from({length:size},(_,i)=>i).find(i=>!row.answers[i]?.trim()) ?? 0;
  return row;
}

export const login = (email,password) => signInWithEmailAndPassword(auth, email.trim(), password);
export const forgot = email => sendPasswordResetEmail(auth, email.trim());
export const logout = () => signOut(auth);

// Correspondence stays out of shared roster documents. Don't render a
// cached message until this session has received an authorized server read.
export function watchMail(id,category,receive,fail) {
  owner();
  if (!source.has(id) || !activeUser.emailVerified) throw Error('Email access unavailable.');
  const uid=activeUser.uid;
  const mailbox=collection(db,'ltcMail',uid,'byLawyer',id,'messages');
  let stopped=false;
  const current=()=>!stopped && auth.currentUser?.uid===uid && activeUser?.uid===uid && source.has(id);
  const stop=onSnapshot(mailbox,{includeMetadataChanges:true},snap=>{
    if (!current() || snap.metadata.fromCache || snap.metadata.hasPendingWrites) return;
    const messages=[];
    for(const doc of snap.docs){
      const msg=doc.data();
      if(msg.category!==category || !Number.isFinite(Date.parse(msg.at))
        || !['sent','received'].includes(msg.direction) || !/^[0-9a-f]{8,30}$/i.test(msg.gmailId)) continue;
      messages.push({id:doc.id,at:msg.at,sent:msg.direction==='sent',from:str(msg.from),to:str(msg.to),
        cc:str(msg.cc),subject:str(msg.subject),body:str(msg.body),attachment:msg.attachment==='yes',
        url:'https://mail.google.com/mail/u/?authuser='+encodeURIComponent(str(msg.account))+'#all/'+msg.gmailId});
    }
    receive(messages);
  },()=>{if(current())fail();});
  return ()=>{stopped=true;stop();};
}

// Keep the private mail matcher independent of notes, names and tracker order.
// A blank address keeps the record available for private, ID-based aliases.
function rosterContact([id,raw]) {
  const address=typeof raw.email==='string'?raw.email.trim().toLowerCase():'';
  const valid=address.length<=254 && /^[a-z0-9_+%'-]+(?:\.[a-z0-9_+%'-]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(address);
  return {id,em:valid?address:'',m:raw.category||'tenant'};
}

function rosterMirror(current) {
  let latest, committed, writing=false;
  return async ()=>{
    if (!current()) return;
    const contacts=Array.from(source,rosterContact).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
    const key=JSON.stringify(contacts);
    if (latest?.key===key) return;
    latest={contacts,key};
    if (writing) return;
    writing=true;
    // Coalesce rapid edits. Recheck account and revision after every async read,
    // including transaction retries, before staging a write.
    while (current() && latest.key!==committed) {
      const batch=latest;
      try {
        const target=doc(db,'ltcSyncConfig','roster');
        const ok=await runTransaction(db, async tx=>{
          const existing=(await tx.get(target)).data()?.contacts;
          if (!current() || batch!==latest) return false;
          const same=Array.isArray(existing) && existing.length===batch.contacts.length &&
            existing.every((v,i)=>v?.id===batch.contacts[i].id && v.em===batch.contacts[i].em && v.m===batch.contacts[i].m);
          if (!same) tx.set(target,{contacts:batch.contacts,updatedAt:serverTimestamp()});
          return true;
        });
        if (ok) committed=batch.key;
      } catch {
        // A mirror failure must never block a tracker save. A future confirmed
        // snapshot can retry without spinning or logging private addresses.
        if (latest===batch) { latest=null; break; }
      }
    }
    writing=false;
  };
}

export function subscribe({onAuth,onRows,onError}) {
  let stopRows, generation=0;
  function clear() {
    ++generation;
    stopRows?.();
    activeUser=null;
    source.clear();
  }
  const stopAuth=onAuthStateChanged(auth, async user=>{
    const hadAccount=!!activeUser;
    clear();
    const token=generation;
    if (!user) {onAuth(null); return;}
    if (hadAccount) onAuth(null);
    try {
      const ok=await isOwner(user.email);
      if (generation!==token) return;
      if (!ok) {
        await signOut(auth);
        onError(new Error('This account does not have access to the tracker.'));
        return;
      }
      activeUser=user;
      onAuth(user);
      const mirror=rosterMirror(()=>generation===token && activeUser?.uid===user.uid &&
        activeUser.emailVerified && auth.currentUser?.uid===user.uid && auth.currentUser.emailVerified);
      stopRows=onSnapshot(attorneys, {includeMetadataChanges:true}, snap=>{
        if (generation!==token) return;
        source.clear();
        const rows=snap.docs.map(item=>{
          const raw=item.data({serverTimestamps:'estimate'});
          source.set(item.id,raw);
          return asRow(item.id,raw);
        });
        rows.sort((a,b)=>a.m-b.m || a.order-b.order || a.name.localeCompare(b.name));
        onRows(rows,{pending:snap.metadata.hasPendingWrites,fromCache:snap.metadata.fromCache});
        if (snap.metadata.fromCache===false && snap.metadata.hasPendingWrites===false) void mirror();
      },onError);
    } catch (error) { onError(error); }
  },onError);
  return ()=>{clear();stopAuth();};
}

// A focus session produces one entry, even if autosave runs several times.
// If another device changed the action, append to its version as well.
function serializeSteps(row, previous) {
  const session=row.stepEdit||{}, raw=str(previous);
  const continuing=session.written===raw;
  let base=continuing?session.base:raw;
  const before=entries(base), last=before.at(-1);
  if ((last?.body??'')===row.next) return {base,written:base};
  // An empty tail represents a cleared current action, not an older action.
  if (last && !last.body.trim()) base=joinEntries(before.slice(0,-1));
  const written=base+(base?'\n':'')+(session.stamp||prefix())+str(row.next);
  return {base,written};
}
function serializeAnswer(answer, previous) {
  const old=entries(previous);
  if (old.length===1 && old[0].body===answer) return previous;
  const parts=entries(answer);
  if (!parts.length) return '';
  if (parts.length>1) return answer;
  return prefix()+parts[0].body;
}
function setFlags(patch,row,key) {
  const flagged=key==='flag', on=!!row[key];
  const field=flagged?'flagged':'emailSent';
  patch[flagged?'flaggedTomorrow':'emailSent']=on;
  patch[field+'By']=on?owner():null;
  patch[field+'At']=on?today():null;
}

// Keep history changes separate from unrelated autosaves. If another device added
// a note in the meantime, append to the latest text instead of losing that note.
function noteChanges(notes) {
  const chronological=[...notes].reverse();
  const existing=chronological.filter(n=>n._prefix!==undefined);
  const appended=chronological.filter(n=>n._prefix===undefined && str(n.body).trim());
  const oldText=joinEntries(existing.map(n=>({...n,body:n._original})));
  const newText=joinEntries(existing);
  const originals=existing.map(n=>n.body);
  const additions=appended.map(n=>({body:str(n.body),_prefix:prefix()}));
  return {
    merge(text) {
      const raw=str(text);
      if (oldText!==newText && !raw.startsWith(oldText)) {
        throw new Error('This note changed on another device. Reload before editing it again.');
      }
      const base=oldText===newText ? raw : newText+raw.slice(oldText.length);
      if (!additions.length) return base;
      const suffix=joinEntries(additions);
      // Two fast saves of the same pending append can race. Retain a second
      // intentional note if the first one was already part of the original list.
      if (base.length>newText.length && (base===suffix || base.endsWith('\n'+suffix))) return base;
      return base+(base?'\n':'')+suffix;
    },
    done() {
      existing.forEach((n,i)=>{n._original=originals[i]});
      appended.forEach((n,i)=>{
        const saved=additions[i];
        n._prefix=saved._prefix;
        n._original=saved.body;
        n.t=saved._prefix.split(' · ')[0];
        n.by='MK';
      });
    }
  };
}

export async function save(row,keys) {
  const patch=stamp(), raw=source.get(row.id);
  const answers={};
  let notes, steps=false;
  const events=[], dirty=new Set(keys), at=new Date().toISOString();
  let decision;
  for (const k of dirty) {
    if (Object.hasOwn(fields,k)) patch[fields[k]]=str(row[k]);
    else if (k==='d'||k==='passReason'||k==='passKind') {
      if (decision) continue;
      const base=row._decisionBase||decisionState(raw||{});
      const value=dirty.has('d')?decisions[row.d]:base.decision;
      if (!decisions.includes(value)) throw new Error('Choose a valid decision.');
      const input={decision:value};
      if (dirty.has('passReason') || dirty.has('passKind') || (value==='pass'&&base.decision!=='pass')) {
        input.passReason=row.passReason;
        input.passKind=row.passKind;
      }
      decision=prepareDecision(base,input,at);
      events.push(['decision']);
    }
    else if (k==='flag'||k==='sent') {
      setFlags(patch,row,k);
      events.push([k,k==='flag'?'flaggedTomorrow':'emailSent',!!row[k]]);
    }
    else if (k==='cleared') {
      patch.conflictCleared=!!row.cleared;
      events.push([k,'conflictCleared',patch.conflictCleared]);
    }
    else if (k==='notes') notes=noteChanges(row.notes);
    else if (k==='next') steps=true;
    else if (/^answers?(\.\d+)?$/.test(k)) {
      const q=Number(k.split('.')[1] ?? row.q);
      if (!Number.isInteger(q) || q<0 || q>=(row.m?12:14)) throw new Error('Invalid question.');
      answers[q]=serializeAnswer(str(row.answers[q]),raw?.callAnswers?.[q]);
    }
    else throw new Error('Unknown tracker field: '+k);
  }
  if (!notes && !steps && !events.length && Object.keys(patch).length===2 && !Object.keys(answers).length) return;
  const legacyAnswers=Array.isArray(raw?.callAnswers) || raw?.callAnswers===null;
  for (const [q,v] of Object.entries(answers)) patch['callAnswers.'+q]=v;
  const target=ref(row.id);
  if (!notes && !steps && !events.length && !(legacyAnswers && Object.keys(answers).length)) {
    return updateDoc(target,patch);
  }
  if (steps && row.stepEdit) row.stepEdit.stamp ||= prefix();
  const result=await runTransaction(db,async tx=>{
    const latest=await tx.get(target);
    if (!latest.exists()) throw new Error('Attorney no longer exists.');
    const data=latest.data(), merged={...patch};
    const history={};
    if (notes) {
      merged.additionalNotes=notes.merge(data.additionalNotes);
      history.notes=entries(merged.additionalNotes).reverse();
    }
    if (steps) {
      history.stepEdit=serializeSteps(row,data.nextStep);
      merged.nextStep=history.stepEdit.written;
      history.steps=stepFields(merged.nextStep);
    }
    if (events.length) {
      const previous=activityEvents(data);
      for (const [kind,field,value] of events) {
        if (kind==='decision') {
          applyDecision(decision,data,merged,previous);
          if (decision.pass) history.pass=decision.pass;
        } else if ((data[field]??false)!==value) previous.push({kind,value,at,by:'MK'});
      }
      history.events=merged.activityEvents=previous;
    }
    if ((Array.isArray(data.callAnswers)||data.callAnswers===null) && Object.keys(answers).length) {
      for (const q of Object.keys(answers)) delete merged['callAnswers.'+q];
      merged.callAnswers={...data.callAnswers,...answers};
    }
    tx.update(target,merged);
    return history;
  });
  notes?.done();
  // The editor saves shallow copies. Advance its baseline only after commit.
  if (decision && row._decisionBase) {
    Object.assign(row._decisionBase,{decision:decision.value},decision.pass);
  }
  if (steps && row.stepEdit) Object.assign(row.stepEdit,result.stepEdit);
  return result;
}

export async function add(row) {
  const name=str(row.name).trim();
  if (!name) throw new Error('Enter a full name.');
  const category=row.m?'copyright':'tenant';
  const existing=[...source.values()];
  if (existing.some(r=>str(r.name).trim().toLowerCase()===name.toLowerCase())) {
    throw new Error('An attorney with this name is already in the tracker.');
  }
  const order=1+Math.max(0,...existing.filter(r=>(r.category || 'tenant')===category).map(r=>Number(r.order)||0));
  const data={...stamp(),name,category,order,decision:'',nextStep:'',additionalNotes:'',
    callAnswers:{},emailSent:false,flaggedTomorrow:false};
  for (const [field,path] of Object.entries(fields)) {
    if (field!=='linkedin'||row.linkedin) data[path]=str(row[field]).trim();
  }
  const base=name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,120)||'lawyer';
  // A new attorney with the same name must not inherit a deleted file's mail.
  const id=base+'-'+doc(attorneys).id;
  const target=ref(id);
  await runTransaction(db, async tx=>{
    if ((await tx.get(target)).exists()) throw new Error('Attorney already exists. Refresh your list.');
    tx.set(target,data);
  });
  return id;
}
export async function remove(id) {
  owner();
  if (!source.has(id)) throw new Error('Attorney no longer exists.');
  await deleteDoc(ref(id));
}

const textFields = new Set([...Object.values(fields),'nextStep','additionalNotes','emailSentBy','emailSentAt','flaggedBy','flaggedAt']);
const switches = new Set(['emailSent','flaggedTomorrow','conflictCleared']);
function importPatch(record,current) {
  const patch={};
  for (const [key,value] of Object.entries(record)) {
    if (['id','updatedBy','updatedAt'].includes(key)) continue;
    if (key==='callAnswers' && value && typeof value==='object') {
      if (Array.isArray(current.callAnswers) || current.callAnswers===null) {
        throw new Error('Edit this attorney’s answers in the tracker first, then retry.');
      }
      for (const [q,answer] of Object.entries(value)) {
        if (!/^(?:[0-9]|1[0-3])$/.test(q) || typeof answer!=='string') throw new Error('Invalid answer in update file.');
        patch['callAnswers.'+q]=answer;
      }
    }
    else if ((textFields.has(key) && (typeof value==='string' || value===null)) ||
        (switches.has(key) && typeof value==='boolean') ||
        (key==='decision' && decisions.includes(value)) ||
        (['passReason','passKind'].includes(key) && typeof value==='string') ||
        (key==='category' && ['tenant','copyright'].includes(value)) ||
        (key==='order' && Number.isInteger(value) && value>0)) patch[key]=value;
    else throw new Error('Unsupported field or value in update file: '+key);
  }
  if (!Object.keys(patch).length) throw new Error('An update has no fields.');
  if ('name' in patch && !patch.name?.trim()) throw new Error('The name cannot be blank.');
  return patch;
}
export async function importUpdates(file,confirmCallback) {
  owner();
  if (!file) throw new Error('Choose a JSON update file.');
  const {lawyers}=JSON.parse(await file.text());
  if (!Array.isArray(lawyers) || !lawyers.length || lawyers.length>500) throw new Error('Expected 1–500 attorney updates.');
  const updates=new Map(), changes=new Map(), summary=[];
  const at=new Date().toISOString();
  for (const record of lawyers) {
    const id=record?.id, current=source.get(id);
    if (!current) throw new Error('No matching attorney for '+str(id)+'. Nothing was applied.');
    if (updates.has(id)) throw new Error('The file lists '+id+' more than once.');
    const patch=importPatch(record,current);
    if ('decision' in patch || 'passReason' in patch || 'passKind' in patch) {
      changes.set(id,prepareDecision(decisionState(current),patch,at));
    }
    updates.set(id,patch);
    summary.push(current.name+' — '+Object.keys(patch).join(', '));
  }
  const prompt='Apply updates to '+updates.size+' attorney'+(updates.size===1?'':'s')+'?\n\n'+summary.join('\n');
  if (!(await confirmCallback(prompt))) return 0;
  // Imports changing decisions use the same checks as the editor. Read all
  // affected records before writing so a conflict aborts the whole import.
  if (changes.size) {
    await runTransaction(db,async tx=>{
      const checked=new Map();
      await Promise.all(Array.from(changes,async ([id,change])=>{
        const snapshot=await tx.get(ref(id));
        if (!snapshot.exists()) throw Error('Attorney no longer exists.');
        const data=snapshot.data(), patch={...updates.get(id)}, events=activityEvents(data);
        applyDecision(change,data,patch,events);
        patch.activityEvents=events;
        checked.set(id,patch);
      }));
      for (const [id,patch] of updates) tx.update(ref(id),{...(checked.get(id)||patch),...stamp()});
    });
    return updates.size;
  }
  const batch=writeBatch(db);
  for (const [id,patch] of updates) batch.update(ref(id), {...patch,...stamp()});
  await batch.commit();
  return updates.size;
}
