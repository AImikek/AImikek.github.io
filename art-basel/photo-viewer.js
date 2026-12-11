// Keep a small window of display images ready. Old requests can finish in any
// order without replacing the photo the visitor most recently selected.
export function createPhotoViewerLoader({photos,preview,full,loading,error,ImageClass=Image,preload=true}) {
  const cache=new Map();
  let selection=0;
  function prepare(index,priority='low') {
    if(index<0 || index>=photos.length)return;
    if(cache.has(index))return cache.get(index);
    const image=new ImageClass();
    const entry={image,ready:false};
    entry.promise=new Promise(resolve=>{
      image.onload=()=>{entry.ready=true;resolve(true);};
      image.onerror=()=>{cache.delete(index);resolve(false);};
    });
    image.decoding='async';image.fetchPriority=priority;image.src=photos[index].src;
    cache.set(index,entry);
    for(const key of cache.keys())if(cache.size>7 && Math.abs(key-index)>1)cache.delete(key);
    return entry;
  }
  return {
    select(index) {
      const token=++selection,photo=photos[index],entry=prepare(index,'high');
      entry.image.fetchPriority='high';
      if(entry.ready){full(photo);loading(false);}
      else {
        preview(photo);loading(true);
        entry.promise.then(ok=>{
          if(token!==selection)return;
          loading(false);
          if(ok)full(photo);else error();
        });
      }
      if(preload){prepare(index+1);prepare(index-1);}
    },
    warm(index){if(preload)prepare(index);},
    close(){selection++;}
  };
}

export function photoNavigationStep(event) {
  if(event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||event.isComposing)return 0;
  if(event.target?.closest?.('input,textarea,select,[contenteditable="true"]'))return 0;
  return event.key==='ArrowRight'?1:event.key==='ArrowLeft'?-1:0;
}
