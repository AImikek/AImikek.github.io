import {createPhotoViewerLoader,photoNavigationStep} from './photo-viewer.js';
const photos=JSON.parse(document.querySelector('#gallery-data').textContent);
const cards=[...document.querySelectorAll('.art-card')];
const dialog=document.querySelector('.lightbox'),large=dialog.querySelector('[data-large]'),status=dialog.querySelector('.viewer-status');
let order=photos.map((_,i)=>i),selected=0,trigger=null,touch=null;
const announce=(message)=>{status.textContent=message;status.hidden=!message;};
const loader=createPhotoViewerLoader({photos,preview:p=>{large.src=p.thumb;},full:p=>{large.src=p.src;},loading:busy=>{large.setAttribute('aria-busy',String(busy));announce(busy?'Loading full artwork…':'');},error:()=>announce('Full image unavailable. Showing the preview.'),preload:!navigator.connection?.saveData});
function show(index,updateUrl=true){if(index<0||index>=order.length)return;selected=index;const photo=photos[order[index]];large.alt=photo.alt;dialog.querySelector('.viewer-title').textContent=photo.title;dialog.querySelector('[data-position]').textContent=(index+1)+' / '+order.length+' · '+photo.category;dialog.querySelector('.viewer-prev').disabled=index===0;dialog.querySelector('.viewer-next').disabled=index===order.length-1;loader.select(order[index]);if(!dialog.open){dialog.showModal();document.body.classList.add('viewer-open');}if(updateUrl)history.replaceState(null,'',location.pathname+location.search+'#study-'+photo.id);}
function openHash(){const id=location.hash.replace(/^#study-/,'');const index=photos.findIndex(p=>p.id===id);if(index>=0){if(!order.includes(index))filter('All');trigger=cards[index].querySelector('a');show(order.indexOf(index),false);}}
cards.forEach((card,index)=>{const link=card.querySelector('a');link.addEventListener('click',e=>{if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0)return;e.preventDefault();trigger=link;show(order.indexOf(index));});link.addEventListener('pointerenter',()=>loader.warm(index),{once:true});link.addEventListener('focus',()=>loader.warm(index),{once:true});});
function filter(category){order=[];cards.forEach((card,index)=>{const visible=category==='All'||photos[index].category===category;card.hidden=!visible;if(visible)order.push(index);});document.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===category)));document.querySelector('.count').textContent=order.length+' '+(order.length===1?'study':'studies');document.querySelector('.empty').hidden=order.length>0;}
document.querySelectorAll('[data-filter]').forEach(b=>b.addEventListener('click',()=>filter(b.dataset.filter)));
document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>{document.querySelector('.gallery').classList.toggle('focus-view',b.dataset.view==='focus');document.querySelectorAll('[data-view]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));}));
dialog.querySelector('.viewer-close').addEventListener('click',()=>dialog.close());
dialog.querySelector('.viewer-prev').addEventListener('click',()=>show(selected-1));
dialog.querySelector('.viewer-next').addEventListener('click',()=>show(selected+1));
dialog.addEventListener('close',()=>{loader.close();large.removeAttribute('src');document.body.classList.remove('viewer-open');if(location.hash.startsWith('#study-'))history.replaceState(null,'',location.pathname+location.search);trigger?.focus({preventScroll:true});announce('');});
document.addEventListener('keydown',e=>{if(!dialog.open)return;const step=photoNavigationStep(e);if(step){e.preventDefault();show(selected+step);}});
const stage=dialog.querySelector('.viewer-stage');
stage.addEventListener('touchstart',e=>{touch=e.touches.length===1?{x:e.touches[0].clientX,y:e.touches[0].clientY}:null;},{passive:true});
stage.addEventListener('touchend',e=>{if(!touch||e.changedTouches.length!==1)return;const dx=e.changedTouches[0].clientX-touch.x,dy=e.changedTouches[0].clientY-touch.y;touch=null;if(Math.abs(dx)>65&&Math.abs(dx)>Math.abs(dy)*1.5)show(selected+(dx<0?1:-1));},{passive:true});
large.addEventListener('error',()=>announce('This image could not load. Try another study.'));
const shareDialog=document.querySelector('.share-dialog'),shareUrl=document.querySelector('#share-url'),copyFeedback=document.querySelector('.copy-feedback'),shareFeedback=document.querySelector('.share-feedback');
let returnFromShare=null,feedbackTimer;
function shareMessage(message){shareFeedback.textContent=message;shareFeedback.hidden=false;clearTimeout(feedbackTimer);feedbackTimer=setTimeout(()=>{shareFeedback.hidden=true;},3500);}
function manualShare(url,button){returnFromShare=button;shareUrl.value=url;copyFeedback.textContent='';shareDialog.showModal();shareUrl.focus();shareUrl.select();}
let shareTitle='';
function shareLink(title,url,button){shareTitle=title;document.querySelector('.native-share').hidden=!navigator.share;manualShare(url,button);}
document.querySelector('.native-share').addEventListener('click',async()=>{try{await navigator.share({title:shareTitle,url:shareUrl.value});}catch(error){if(error.name!=='AbortError')copyFeedback.textContent='Sharing is unavailable here. Use Copy link instead.';}});
document.querySelector('[data-share-gallery]').addEventListener('click',e=>shareLink('My Vision of Art Basel 2026','https://mikek.ai/art-basel/',e.currentTarget));
dialog.querySelector('.viewer-share').addEventListener('click',e=>{const photo=photos[order[selected]];shareLink(photo.title+' · My Vision of Art Basel 2026','https://mikek.ai/art-basel/#study-'+photo.id,e.currentTarget);});
document.querySelector('.copy-link').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(shareUrl.value);copyFeedback.textContent='Link copied!';shareMessage('Link copied!');}catch{shareUrl.focus();shareUrl.select();copyFeedback.textContent='Press and hold the selected link, then choose Copy.';}});
shareDialog.addEventListener('close',()=>returnFromShare?.focus({preventScroll:true}));
window.addEventListener('hashchange',openHash);openHash();
