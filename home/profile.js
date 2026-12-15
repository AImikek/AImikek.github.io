'use strict';
const athlete = document.body.classList.contains('athlete');
const canonical = document.querySelector('[rel="canonical"]').href;
const local = ['127.0.0.1', 'localhost'].includes(location.hostname);

const menu = document.querySelector('.menu');
const header = document.querySelector('header');
function toggleMenu(open) {
  menu.setAttribute('aria-expanded',String(open));
  header.classList.toggle('open',open);
}
menu.onclick = () => toggleMenu(!header.classList.contains('open'));
document.addEventListener('click',e => {
  if (!menu.contains(e.target)) toggleMenu(false);
});
document.addEventListener('keydown',e => {
  if (e.key==='Escape' && header.classList.contains('open')) {toggleMenu(false);menu.focus()}
});

const inquiry = document.getElementById('inquiry');
for (const button of document.querySelectorAll('.connect')) {
  button.onclick = () => inquiry.showModal();
}
for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('.close').onclick = () => dialog.close();
  dialog.addEventListener('click', e => {
    if (e.target!==dialog) return;
    const r=dialog.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
  });
}
const form = inquiry.querySelector('form');
form.onsubmit = async e => {
  e.preventDefault();
  const status = inquiry.querySelector('[role=status]');
  const button = form.querySelector('button');
  if (local) {
    status.textContent = 'Preview only. Your message has not been sent.';
    return;
  }
  if (button.disabled) return;
  const fields = new URLSearchParams(new FormData(form));
  const reason='entry.1391928046';
  if (athlete) fields.set(reason,'[Pickleball sponsorship] '+fields.get(reason));
  button.disabled=true;
  status.textContent='Sending…';
  try {
    await fetch(form.action,{method:'POST',mode:'no-cors',body:fields});
    form.reset();
    form.hidden=true;
    status.textContent='Message submitted. Thank you for reaching out.';
  } catch {
    status.textContent='Unable to send. Check your connection and try again.';
  } finally {
    button.disabled=false;
  }
};
inquiry.onclose = () => {
  form.hidden=false;
  inquiry.querySelector('[role=status]').textContent='';
};
const share = document.querySelector('.share');
share.onclick=async()=>{
  const url=local?location.href:canonical;
  try {
    if(navigator.share){await navigator.share({title:document.title,url});return}
    await navigator.clipboard.writeText(url);
    share.textContent='Copied!';
    setTimeout(()=>share.textContent='Share',1800);
  } catch(e) {
    if(e.name!=='AbortError')window.prompt('Copy link',url);
  }
};

const viewer=document.querySelector('#viewer');
if(viewer){
  const photos=[...document.querySelectorAll('.shot')];
  let current=0;
  function show(i){
    current=(i+photos.length)%photos.length;
    const source=photos[current];
    const frame=source.querySelector('.frame').cloneNode(true);
    frame.querySelector('img').loading='eager';
    viewer.querySelector('.slide').replaceChildren(frame);
    viewer.querySelector('.controls span').textContent=(current+1)+' / '+photos.length+' · '+source.querySelector('img').alt;
  }
  photos.forEach((shot,i)=>shot.onclick=()=>{show(i);viewer.showModal()});
  const [prev,next]=viewer.querySelectorAll('.controls button');
  prev.onclick=()=>show(current-1);
  next.onclick=()=>show(current+1);
  viewer.onkeydown=e=>{
    if(e.key==='ArrowLeft')prev.click();
    if(e.key==='ArrowRight')next.click();
  };
}
