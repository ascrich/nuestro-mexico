(()=>{
'use strict';
const $=s=>document.querySelector(s);
const input=$('#photos'),previews=$('#previews'),count=$('#photoCount'),step1=$('#step1'),step2=$('#step2'),step3=$('#step3'),next=$('#nextShare'),share=$('#sharePhotos'),clear=$('#clearPhotos'),status=$('#photoStatus'),instruction=$('#shareInstruction'),label=$('#photoStepLabel');
if(!input||!previews||!step2||!share)return;
let stage=1;
// v7's original file handler clears input.value after capturing File objects.
// Therefore input.files is empty even though the images are loaded in memory.
// The previews rendered by the original handler are the reliable selection signal.
function selected(){return previews.querySelectorAll('img').length}
function update(){const n=selected();if(n===0)stage=1;else if(stage===1)stage=2;
step1.classList.toggle('complete',n>0);
step2.classList.toggle('locked',n===0);
step2.classList.toggle('ready',n>0&&stage===2);
step3.classList.toggle('locked',stage<3);
step3.classList.toggle('ready',stage===3);
next.disabled=n===0;share.disabled=n===0||stage<3;
label.textContent=stage===1?'PASO 1 DE 3 · SELECCIONAR':stage===2?'PASO 2 DE 3 · ETIQUETAR':'PASO 3 DE 3 · COMPARTIR';
if(stage===1)instruction.textContent='Selecciona fotografías. Todavía no se han subido.';
else if(stage===2)instruction.textContent='✅ '+n+' foto(s) seleccionada(s). Elige zona y lugar y pulsa «Continuar a compartir».';
else instruction.textContent='✅ Fotos y etiquetas preparadas. AHORA pulsa «🍎 Compartir fotos en iOS». En el menú elige «Añadir a álbum compartido», selecciona vuestro álbum y confirma.';
}
// Observe DOM updates regardless of the order in which the app's listeners run.
const observer=new MutationObserver(()=>{const before=stage;update();if(before===1&&stage===2)step2.scrollIntoView({behavior:'smooth',block:'nearest'})});
observer.observe(previews,{childList:true});
input.addEventListener('change',()=>setTimeout(update,0));
next.addEventListener('click',()=>{if(!selected())return;stage=3;update();step3.scrollIntoView({behavior:'smooth',block:'nearest'})});
share.addEventListener('click',()=>{if(stage!==3)return;status.textContent='Se abre el menú de iOS. Elige «Añadir a álbum compartido», selecciona el álbum y confirma. Esta app no puede verificar la subida.'});
clear.addEventListener('click',()=>{stage=1;setTimeout(update,0)});
update();
})();
