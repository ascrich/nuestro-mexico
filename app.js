import {CONFIG,PLACES} from './data.js';
import {initializeApp} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';
import {getAuth,GoogleAuthProvider,signInWithPopup,signOut,onAuthStateChanged} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js';
import {initializeFirestore,persistentLocalCache,persistentMultipleTabManager,collection,doc,setDoc,deleteDoc,addDoc,onSnapshot} from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js';
const $=s=>document.querySelector(s),auth=getAuth(initializeApp(CONFIG)),db=initializeFirestore(auth.app,{localCache:persistentLocalCache({tabManager:persistentMultipleTabManager()})});
const allow=['aredondoesc@gmail.com','salazarperezesther@gmail.com'],key='nuestro-mexico-v7';
let s={start:'2026-12-07',end:'2027-01-13',rate:21.5438,out:'2026-12-29',back:'2027-01-03',fare:0,agenda:[],todos:[],memories:[]};try{s={...s,...JSON.parse(localStorage.getItem(key)||'{}')}}catch(e){}
let user=null,done=new Set(),expenses=[],unsubs=[],files=[],previewUrls=[],position=null;
const save=()=>localStorage.setItem(key,JSON.stringify(s)),maps=n=>'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(n+' México');
function el(tag,text){const x=document.createElement(tag);if(text!==undefined)x.textContent=text;return x}
function btn(text,fn){const b=el('button',text);b.type='button';b.onclick=fn;return b}
function link(href,text){const a=el('a',text);a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a}
function row(title,detail,href,remove){const r=el('div');r.className='row';const top=el('div');top.className='flex';const n=el('span',title);n.className='grow';top.append(n);if(href)top.append(link(href,'📍 Abrir'));if(remove)top.append(btn('Quitar',remove));r.append(top);if(detail)r.append(el('p',detail));return r}
const sections=[['inicio','🏠 Inicio'],['sitios','📍 Sitios'],['rutas','🗺️ Rutas'],['agenda','📅 Agenda'],['gastos','💰 Gastos'],['cambio','💱 Cambio'],['cancun','🎆 Cancún'],['album','📸 Fotos'],['util','❤️ Útil'],['datos','⚙️ Datos']];
for(const [id,title]of sections){const b=btn(title,()=>{for(const [k]of sections)$('#'+k).hidden=k!==id;for(const n of $('#nav').children)n.classList.toggle('active',n.dataset.id===id)});b.dataset.id=id;$('#nav').append(b)}$('#nav button').classList.add('active');
const utc=x=>new Date(x+'T12:00:00Z'),days=(a,b)=>Math.round((utc(b)-utc(a))/86400000);function today(){return new Intl.DateTimeFormat('en-CA',{timeZone:'America/Mexico_City',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date())}
function renderDays(){const total=days($('#start').value,$('#end').value)+1,elapsed=days($('#start').value,today());if(!Number.isFinite(total)||total<2||total>366){$('#counter').textContent='Revisa las fechas';return}$('#counter').textContent=elapsed<0?'Faltan '+(-elapsed)+' días':elapsed>=total?'Viaje terminado':'Día '+(elapsed+1)+' de '+total;$('#remaining').textContent=Math.max(0,days(today(),$('#end').value))+' días hasta el regreso';$('#dayprogress').value=Math.min(100,Math.max(0,(elapsed+1)/total*100));s.start=$('#start').value;s.end=$('#end').value;save()}
for(const id of ['start','end']){$('#'+id).value=s[id];$('#'+id).onchange=renderDays}renderDays();
const zones=['Todas',...new Set(PLACES.map(x=>x.zone))];for(const z of zones){for(const id of ['zone','photoZone','memoryZone']){const o=el('option',z);$('#'+id).append(o)}}
function renderPlaces(){const root=$('#places');root.replaceChildren();for(const x of PLACES.filter(x=>$('#zone').value==='Todas'||x.zone===$('#zone').value)){const r=el('div');r.className='row';const top=el('div');top.className='flex';const cb=document.createElement('input');cb.type='checkbox';cb.checked=done.has(x.id);cb.disabled=!user;cb.onchange=async()=>{try{const ref=doc(db,'trips','nuestro-mexico','visits',x.id);if(cb.checked)await setDoc(ref,{visited:true,updatedBy:user.email,updatedAt:Date.now()});else await deleteDoc(ref)}catch(e){$('#status').textContent=e.message;cb.checked=!cb.checked}};const n=el('strong',x.name);n.className='grow';top.append(cb,n);r.append(top,el('p',x.zone+' · '+x.kind),link(maps(x.name),'📍 Google Maps'));root.append(r)}$('#visitcount').textContent=done.size+' lugares visitados'}$('#zone').onchange=renderPlaces;renderPlaces();
for(const route of [['Centro Histórico','Zócalo','Templo Mayor','Bellas Artes'],['Roma y Condesa','Parque México','Contramar'],['Chapultepec y Polanco','Museo de Antropología','Castillo de Chapultepec'],['Coyoacán','Casa Azul Frida Kahlo','Mercado de Coyoacán'],['Puebla y Cholula','Puebla','Cholula'],['Querétaro y San Miguel','Querétaro','San Miguel de Allende']]){const c=el('div');c.className='card';c.append(el('h3',route[0]));for(const n of route.slice(1))c.append(row(n,'',maps(n)));$('#routes').append(c)}
function list(id,key,fn){const root=$('#'+id);root.replaceChildren();for(const x of s[key])root.append(fn(x,()=>{s[key]=s[key].filter(v=>v.id!==x.id);save();list(id,key,fn)}))}
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2);
function agenda(){list('agendaList','agenda',(x,del)=>row(x.date+' · '+x.title,'',null,del))}$('#agendaDate').value=s.start;$('#agendaForm').onsubmit=e=>{e.preventDefault();s.agenda.push({id:uid(),date:$('#agendaDate').value,title:$('#agendaTitle').value.trim()});save();e.target.reset();agenda()};agenda();
function renderExpenses(){const sums={MXN:0,EUR:0};$('#expenses').replaceChildren();for(const x of expenses){if(x.currency in sums)sums[x.currency]+=x.amount;$('#expenses').append(row(x.concept+' · '+x.amount+' '+x.currency,x.category,null,async()=>{try{await deleteDoc(doc(db,'trips','nuestro-mexico','expenses',x.id))}catch(e){$('#status').textContent=e.message}}))}$('#totals').textContent=sums.MXN.toFixed(2)+' MXN · '+sums.EUR.toFixed(2)+' EUR'}$('#expenseForm').onsubmit=async e=>{e.preventDefault();if(!user){$('#status').textContent='Inicia sesión';return}const amount=Number($('#amount').value);if(!Number.isFinite(amount)||amount<=0||amount>1e7)return;try{await addDoc(collection(db,'trips','nuestro-mexico','expenses'),{concept:$('#concept').value.trim(),amount,currency:$('#currency').value,category:$('#category').value,createdBy:user.email,createdAt:Date.now()});e.target.reset()}catch(err){$('#status').textContent=err.message}};renderExpenses();
function convert(from){const rate=Number($('#rate').value),v=Number($('#'+from).value);if(!Number.isFinite(rate)||rate<=0||!Number.isFinite(v))return;if(from==='mxn')$('#eur').value=(v/rate).toFixed(2);else $('#mxn').value=(v*rate).toFixed(2);s.rate=rate;save()}$('#rate').value=s.rate;$('#rate').oninput=()=>convert('mxn');$('#mxn').oninput=()=>convert('mxn');$('#eur').oninput=()=>convert('eur');convert('mxn');
function cancun(){for(const id of ['out','back','fare'])s[id]=$('#'+id).value;const n=days(s.out,s.back),f=Number(s.fare);$('#estimate').textContent=n>0&&n<=38&&Number.isFinite(f)&&f>=0?'Estancia: '+n+' noches · vuelos para dos: '+(f*2).toLocaleString('es-ES')+' MXN (importe introducido manualmente)':'Revisa las fechas';save()}for(const id of ['out','back','fare']){$('#'+id).value=s[id];$('#'+id).onchange=cancun}cancun();
function photoPlaces(){const z=$('#photoZone').value;$('#photoPlace').replaceChildren();for(const x of PLACES.filter(x=>z==='Todas'||x.zone===z)){const o=el('option',x.name);$('#photoPlace').append(o)}const other=el('option','Otro lugar (escribir en comentario)');$('#photoPlace').append(other)}$('#photoZone').onchange=photoPlaces;photoPlaces();
let photoStage=1;
function renderPhotoSteps(){
 const n=files.length;
 if(n===0)photoStage=1;
 const s1=$('#step1'),s2=$('#step2'),s3=$('#step3');
 s1.classList.toggle('complete',n>0);
 s2.classList.toggle('locked',n===0);
 s2.classList.toggle('ready',n>0&&photoStage===2);
 s3.classList.toggle('locked',photoStage<3);
 s3.classList.toggle('ready',photoStage===3);
 $('#nextShare').disabled=n===0;
 $('#sharePhotos').disabled=n===0||photoStage<3;
 $('#photoStepLabel').textContent=photoStage===1?'PASO 1 DE 3 · SELECCIONAR':photoStage===2?'PASO 2 DE 3 · ETIQUETAR':'PASO 3 DE 3 · COMPARTIR';
 $('#shareInstruction').textContent=photoStage===1?'Selecciona fotografías. Todavía no se han subido.':photoStage===2?'✅ '+n+' fotos seleccionadas. Elige zona y lugar y pulsa Continuar a compartir.':'✅ Fotos preparadas. Ahora pulsa Compartir fotos en iOS, elige Añadir a álbum compartido y confirma.';
}
function clearPhotos(){for(const u of previewUrls)URL.revokeObjectURL(u);previewUrls=[];files=[];$('#photos').value='';$('#previews').replaceChildren();$('#photoCount').textContent='Ninguna fotografía seleccionada.';photoStage=1;renderPhotoSteps()}
$('#clearPhotos').onclick=clearPhotos;
$('#photos').onchange=e=>{
 const selected=Array.from(e.target.files||[]);
 clearPhotos();
 files=selected.filter(f=>f.type.startsWith('image/')).slice(0,30);
 $('#photoCount').textContent=files.length+' fotografías seleccionadas';
 for(const f of files){const u=URL.createObjectURL(f);previewUrls.push(u);const img=document.createElement('img');img.src=u;img.alt='Vista previa '+f.name;$('#previews').append(img)}
 photoStage=files.length?2:1;
 renderPhotoSteps();
 if(files.length)$('#step2').scrollIntoView({behavior:'smooth',block:'nearest'});
};
$('#nextShare').onclick=()=>{if(!files.length)return;photoStage=3;renderPhotoSteps();$('#step3').scrollIntoView({behavior:'smooth',block:'nearest'})};
renderPhotoSteps();
$('#gps').onclick=()=>{if(!navigator.geolocation){$('#gpsStatus').textContent='Ubicación no disponible';return}$('#gpsStatus').textContent='Solicitando permiso...';navigator.geolocation.getCurrentPosition(pos=>{position={lat:pos.coords.latitude,lng:pos.coords.longitude};$('#gpsStatus').textContent='Ubicación obtenida. Confirma el lugar manualmente.';$('#gpsStatus').append(link('https://www.google.com/maps/search/?api=1&query='+position.lat+','+position.lng,' 📍 Ver mapa'))},err=>$('#gpsStatus').textContent='No se pudo obtener la ubicación: '+err.message,{timeout:10000})};
function showShareFollowup(){ $('#afterShare').hidden=false; $('#afterShare').scrollIntoView({behavior:'smooth',block:'nearest'}); }
$('#sharePhotos').onclick=async()=>{
 if(photoStage!==3||!files.length){$('#photoStatus').textContent='Completa los pasos 1 y 2 antes de compartir.';return}
 if(!navigator.share||!navigator.canShare||!navigator.canShare({files})){
  $('#photoStatus').textContent='Este navegador no permite compartir estos archivos directamente. Abre Fotos de Apple y usa Compartir → Añadir a álbum compartido.';
  return;
 }
 try{
  await navigator.share({files});
  $('#photoStatus').textContent='Has cerrado el menú de iOS. Confirma abajo si las fotos se añadieron al álbum.';
  showShareFollowup();
 }catch(e){
  if(e.name==='AbortError')$('#photoStatus').textContent='Compartir cancelado. Puedes intentarlo de nuevo.';
  else $('#photoStatus').textContent='No se pudo compartir: '+e.message;
 }
};
$('#confirmShared').onclick=()=>{
 clearPhotos();
 $('#photoZone').selectedIndex=0;
 photoPlaces();
 $('#photoNote').value='';
 position=null;
 $('#gpsStatus').textContent='';
 $('#afterShare').hidden=true;
 $('#photoStatus').textContent='✅ Gracias por confirmarlo. Formulario limpio y listo para nuevas fotos.';
 $('#step1').scrollIntoView({behavior:'smooth',block:'nearest'});
};
$('#retryShared').onclick=()=>{
 $('#afterShare').hidden=true;
 $('#photoStatus').textContent='Las fotos siguen seleccionadas. Pulsa Compartir fotos en iOS para intentarlo de nuevo.';
 $('#step3').scrollIntoView({behavior:'smooth',block:'nearest'});
};
$('#exitPhotos').onclick=()=>{
 $('#afterShare').hidden=true;
 const home=Array.from($('#nav').querySelectorAll('button')).find(x=>x.dataset.id==='inicio');
 if(home)home.click();
};
function memories(){const z=$('#memoryZone').value;$('#memories').replaceChildren();for(const x of s.memories.filter(x=>z==='Todas'||x.zone===z))$('#memories').append(row(x.date+' · '+x.place,x.note,x.coords?'https://www.google.com/maps/search/?api=1&query='+x.coords.lat+','+x.coords.lng:null,()=>{s.memories=s.memories.filter(y=>y.id!==x.id);save();memories()}))}$('#memoryZone').onchange=memories;$('#saveMemory').onclick=()=>{const place=$('#photoPlace').value,zone=$('#photoZone').value,note=$('#photoNote').value.trim();s.memories.push({id:uid(),date:today(),place,zone,note,coords:position});save();memories();$('#photoStatus').textContent='Ficha guardada localmente. Las fotos originales siguen en Apple Fotos.'};memories();
function todos(){list('todos','todos',(x,del)=>row(x.title,'',null,del))}$('#todoForm').onsubmit=e=>{e.preventDefault();s.todos.push({id:uid(),title:$('#todo').value.trim()});save();e.target.reset();todos()};todos();
$('#login').onclick=async()=>{try{await signInWithPopup(auth,new GoogleAuthProvider())}catch(e){$('#authstatus').textContent='Error: '+e.message}};$('#logout').onclick=()=>signOut(auth);
onAuthStateChanged(auth,async u=>{unsubs.forEach(f=>f());unsubs=[];user=null;done=new Set();expenses=[];if(!u){$('#authstatus').textContent='Inicia sesión para compartir visitas y gastos';$('#login').hidden=false;$('#logout').hidden=true;renderPlaces();renderExpenses();return}if(!u.emailVerified||!allow.includes((u.email||'').toLowerCase())){await signOut(auth);return}user=u;$('#authstatus').textContent='Conectado: '+u.email;$('#login').hidden=true;$('#logout').hidden=false;unsubs.push(onSnapshot(collection(db,'trips','nuestro-mexico','visits'),snap=>{done=new Set(snap.docs.filter(d=>d.data().visited).map(d=>d.id));renderPlaces();$('#syncstatus').textContent=snap.metadata.fromCache?'Visitas en caché':'Visitas sincronizadas'},e=>$('#status').textContent=e.message));unsubs.push(onSnapshot(collection(db,'trips','nuestro-mexico','expenses'),snap=>{expenses=snap.docs.map(d=>({id:d.id,...d.data()}));renderExpenses()},e=>$('#status').textContent=e.message))});
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
