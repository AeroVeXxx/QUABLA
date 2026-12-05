const packs=new Map();
const loading=new Map();

function loadPack(locale,group){
  const key=locale+'/'+group;
  if(packs.has(key))return Promise.resolve();
  if(!loading.has(key)){
    const url=new URL('../content/locales/'+encodeURIComponent(locale)+'/'+group+'.json',import.meta.url);
    loading.set(key,fetch(url).then(response=>{
      if(!response.ok)throw new Error('Не вдалося завантажити переклад');
      return response.json();
    }).then(messages=>{packs.set(key,messages);}).finally(()=>loading.delete(key)));
  }
  return loading.get(key);
}

export function loadContentLocale(locale,groups=['catalog']){
  return locale==='uk'?Promise.resolve():Promise.all(groups.map(group=>loadPack(locale,group)));
}

export function contentTranslation(source,locale,group){
  const entries=packs.get(locale+'/'+group);
  return entries&&Object.hasOwn(entries,source)?entries[source]:undefined;
}
