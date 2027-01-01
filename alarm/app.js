const $=id=>document.getElementById(id)
const pad=x=>String(x).padStart(2,'0')
const hhmm=d=>pad(d.getHours())+':'+pad(d.getMinutes())
const local=d=>[d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-')+'T'+hhmm(d)
const fmt=d=>d.toLocaleString(undefined,{weekday:'short',hour:'numeric',minute:'2-digit'})
function draw(){
  const d=new Date()
  $('zone').textContent=Intl.DateTimeFormat().resolvedOptions().timeZone.replaceAll('_',' ')
  $('today').textContent=d.toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'}).toUpperCase()
  const m=d.getMinutes()+d.getSeconds()/60
  for(const [id,deg] of [['hour',30*d.getHours()+m/2],['minute',6*m],['second',d.getSeconds()*6]])$(id).setAttribute('transform','rotate('+deg+' 90 90)')
}
for(let n=0;n<60;n++){
  const l=document.createElementNS('http://www.w3.org/2000/svg','path')
  for(const [k,v] of Object.entries({d:'M90 20v'+(n%5?4:10),stroke:n%5?'#568588':'#b3dcd4','stroke-width':n%5?1:2,'stroke-linecap':'round',transform:'rotate('+n*6+' 90 90)'}))l.setAttribute(k,v)
  $('ticks').append(l)
}
draw();if(!matchMedia('(prefers-reduced-motion: reduce)').matches)setInterval(draw,1000)
function notice(s){$('notice').hidden=false;$('notice').textContent=s}
function panel(privateMode){
  $('calendarPane').hidden=privateMode;$('manualPane').hidden=!privateMode
  $('automatic').setAttribute('aria-pressed',String(!privateMode));$('manual').setAttribute('aria-pressed',String(privateMode))
  $('notice').hidden=true
  if(privateMode)update()
}
$('automatic').onclick=()=>panel(false);$('manual').onclick=()=>panel(true)
function setup(quick=false){
  $('guide').showModal()
  document.querySelector('.scroll').scrollTop=quick?$('privateSetup').offsetTop:0
}
$('done').onclick=()=>$('guide').close()
$('getStarted').onclick=$('help').onclick=()=>setup()
$('getQuick').onclick=()=>setup(true)
$('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText('[alarm]');notice('Copied [alarm]. Paste it in the meeting title or notes.')}
  catch{notice('Select and copy this tag: [alarm]')}
}
$('start').value=local(new Date(Math.ceil((Date.now()+30*60000)/900000)*900000))
function update(){
  const now=Date.now(),start=new Date($('start').value),fire=new Date(start.getTime()-300000)
  const ok=Number.isFinite(+fire)&&+fire>now+15000&&+start<now+86400000&&local(start)===$('start').value
  $('ringTime').textContent=ok?fmt(fire):'—'
  $('error').hidden=ok
  $('error').textContent=ok?'':'Choose a meeting at least 6 minutes away and less than 24 hours from now.'
  $('quick').setAttribute('aria-disabled',String(!ok))
  if(ok)$('quick').href='shortcuts://run-shortcut?name=Quick%20Meeting%20Alarm&input=text&text='+encodeURIComponent(hhmm(fire))
  else $('quick').removeAttribute('href')
  return ok
}
$('start').oninput=()=>{$('notice').hidden=true;update()}
$('quick').onclick=e=>{if(!update())e.preventDefault();else notice('Check Clock for “Meeting in 5 minutes” at '+$('ringTime').textContent+'.')}
$('syncNow').onclick=()=>notice('Look in Clock for alarms labeled MK5. If Shortcuts can’t find Google Meeting Alarm, open Setup.')
$('test').onclick=()=>{
  $('guide').close();$('start').value=local(new Date(Date.now()+7*60000));panel(true)
  notice('Tap Create in Clock, then check the alarm in Clock. The test uses a meeting seven minutes from now.')
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden){draw();update()}})
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{})
