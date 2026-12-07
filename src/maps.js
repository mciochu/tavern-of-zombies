import {importMap} from './engine.js';
const endpoint='https://overpass-api.de/api/interpreter';
let next=0;
async function request(query){
 const key='toz:osm:v1:'+query;
 try{const item=JSON.parse(localStorage.getItem(key));if(item&&Date.now()-item.time<86400000)return item.data}catch{}
 const now=Date.now();if(now<next)await new Promise(r=>setTimeout(r,next-now));next=Date.now()+2500;
 const response=await fetch(endpoint,{method:'POST',body:new URLSearchParams({data:query}),signal:AbortSignal.timeout(65000)});
 if(!response.ok)throw Error('Serwer map: HTTP '+response.status+'. Spróbuj później.');
 const data=await response.json();if(data.remark)throw Error('Serwer map nie ukończył zapytania. Zmniejsz obszar.');
 try{localStorage.setItem(key,JSON.stringify({time:Date.now(),data}))}catch{}
 return data;
}
const area='area["ISO3166-1"="PL"]["admin_level"="2"]->.pl;';
export async function searchPlaces(name){
 name=name.trim();if(name.length<2||name.length>80||/[\u0000-\u001f]/.test(name))throw Error('Podaj pełną nazwę miejscowości.');
 const quoted=JSON.stringify(name);
 const query='[out:json][timeout:35];'+area+'(nwr["place"~"^(city|town|village|hamlet|isolated_dwelling|suburb|locality)$"]["name"='+quoted+'](area.pl););out center 30;';
 const data=await request(query);
 return data.elements.map(o=>({name:o.tags?.name||name,detail:[o.tags?.place,o.tags?.['addr:province'],o.tags?.['addr:district']].filter(Boolean).join(' · '),lat:o.lat??o.center?.lat,lon:o.lon??o.center?.lon})).filter(p=>Number.isFinite(p.lat)&&Number.isFinite(p.lon));
}
export async function loadPlace(place,km=1.2){
 if(!Number.isFinite(place.lat)||!Number.isFinite(place.lon)||![.6,1.2,2.4].includes(km))throw Error('Nieprawidłowy obszar.');
 const dy=km/222.24,dx=dy/Math.cos(place.lat*Math.PI/180);
 const bbox=[place.lat-dy,place.lon-dx,place.lat+dy,place.lon+dx],b='('+bbox.map(x=>x.toFixed(6)).join(',')+')';
 const q='[out:json][timeout:50];'+area+'(way["building"](area.pl)'+b+';way["highway"](area.pl)'+b+';way["natural"~"^(water|wood)$"](area.pl)'+b+';way["landuse"="forest"](area.pl)'+b+';way["waterway"](area.pl)'+b+';);out geom;';
 const data=await request(q);if(!data.elements.length)throw Error('Nie znaleziono obiektów mapy. Zwiększ obszar lub wybierz inną miejscowość.');
 return importMap(data.elements,bbox,place.name+' · '+km+' km');
}
