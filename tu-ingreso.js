(function(){"use strict";const $=id=>document.getElementById(id);let data=null,step=1;const MAX_SCORE=1845;
const finiteNumber=value=>{if(value===null||value===undefined||value==="")return null;const n=Number(value);return Number.isFinite(n)?n:null;};
function norm(s){return String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim().replace(/^ing(?:enieria)?\s+/,"ingenieria ");}
function title(s){return String(s||"").toLowerCase().replace(/(^|\s)\S/g,m=>m.toUpperCase()).replace(/ De /g," de ").replace(/ Y /g," y ");}
function fixed(value,digits){const n=value===null||value===undefined||value===""?NaN:Number(value);return Number.isFinite(n)?n.toFixed(digits):"—";}
function median(a){if(!a.length)return null;const s=a.slice().sort((x,y)=>x-y),m=Math.floor(s.length/2);return s.length%2?s[m]:(s[m-1]+s[m])/2;}
function historical(s,name){const all=s.serie_historica&&s.serie_historica.por_proceso||{},keys=Object.keys(all).sort().filter(k=>k>="2022-1"&&k<="2026-1"),values=[];for(const k of keys){const map=all[k].por_especialidad||{},key=Object.keys(map).find(n=>norm(n)===norm(name));if(key&&map[key].nota_min!=null){const val=Number(map[key].nota_min);if(Number.isFinite(val))values.push({process:k,value:val});}}return {n:values.length,median:median(values.map(x=>x.value)),values};}
function rankMap(items,key,low){const sorted=items.filter(x=>Number.isFinite(x[key])).slice().sort((a,b)=>low?a[key]-b[key]:b[key]-a[key]),map=new Map();sorted.forEach((x,i)=>map.set(x.name,sorted.length<2?50:100*(sorted.length-1-i)/(sorted.length-1)));return map;}
function calculate(s,v){const result=s.ciclo_actual&&s.ciclo_actual.publicaciones&&s.ciclo_actual.publicaciones["resultados-concurso-admision-2026-2"];if(!result)throw Error("No encontramos los resultados del Ordinario 2026-2.");const ordinary=result.por_especialidad_ordinario||{},vacancies=(v.processes&&v.processes["2026-2"]&&v.processes["2026-2"].careers)||[],vm=new Map(vacancies.map(x=>[norm(x.name),x]));const careers=Object.keys(ordinary).filter(n=>n.trim()).map(name=>{const x=ordinary[name],vr=vm.get(norm(name));const min=finiteNumber(x&&x.min),rawVac=vr&&vr.modalities?finiteNumber(vr.modalities.examen_general):null;return {name,display:title(name),faculty:vr&&vr.faculty?vr.faculty:null,min,vig:min==null?null:min/MAX_SCORE*20,vac:rawVac,hist:historical(s,name)};});const comparable=careers.filter(x=>Number.isFinite(x.min)&&norm(x.name)!=="arquitectura"),mp=rankMap(comparable,"min",true),vp=rankMap(comparable.filter(x=>x.vac!=null),"vac",false);comparable.forEach(x=>{let n=0,w=0;if(mp.has(x.name)){n+=mp.get(x.name)*.7;w+=.7;}if(vp.has(x.name)){n+=vp.get(x.name)*.3;w+=.3;}x.baseIndex=w?Math.round(n/w):null;});const total=vacancies.reduce((a,x)=>a+(Number(x.modalities&&x.modalities.examen_general)||0),0);return {careers,ranked:comparable,architecture:careers.filter(x=>norm(x.name)==="arquitectura"),vacancies,total,stats:s};}
function metric(a,b,c){return '<div class="stat"><span>'+a+'</span><b>'+b+'</b><small>'+c+'</small></div>';}
function bars(items,key,fmt,descending,primaryName){
 const sorted=items.filter(x=>Number.isFinite(x[key])).slice().sort((a,b)=>descending?b[key]-a[key]:a[key]-b[key]);
 const chosen=primaryName?sorted.find(x=>x.name===primaryName):null;
 let list=sorted.slice(0,8);
 if(chosen&&!list.some(x=>x.name===chosen.name))list=list.slice(0,7).concat(chosen);
 if(chosen)list.sort((a,b)=>a.name===chosen.name?-1:b.name===chosen.name?1:(descending?b[key]-a[key]:a[key]-b[key]));
 const max=Math.max(1,...list.map(x=>x[key]));
 return list.map(x=>'<div class="bar-row'+(primaryName&&x.name===primaryName?' selected-career':'')+'"><span class="bar-name">'+(primaryName&&x.name===primaryName?'★ ':'')+x.display+'</span><div class="bar-track"><div class="bar-fill" style="width:'+Math.max(2,x[key]/max*100)+'%"></div></div><span class="bar-value">'+fmt(x)+'</span></div>').join("")||'<p class="micro">No hay datos disponibles.</p>';
}
function selected(){return $("primary-career").value;}
function rankForPrimary(){const main=data.careers.find(x=>x.name===selected());if(!main)return [];const candidates=data.ranked.filter(x=>x.name!==main.name&&main.faculty&&x.faculty===main.faculty);const gaps=candidates.map(x=>({...x,gap:main.min-x.min}));const ease=rankMap(gaps,"gap",false),vac=rankMap(gaps.filter(x=>x.vac!=null),"vac",false);gaps.forEach(x=>{let score=0,w=0;if(ease.has(x.name)){score+=ease.get(x.name)*.65;w+=.65;}if(vac.has(x.name)){score+=vac.get(x.name)*.35;w+=.35;}x.index=w?Math.round(score/w):null;});return gaps.sort((a,b)=>(b.index??-1)-(a.index??-1)||(b.gap-a.gap)||((b.vac??-1)-(a.vac??-1)));}
function render(){
 const d=data,previous=selected(),valid=d.careers.filter(x=>Number.isFinite(x.min)&&norm(x.name)!=="arquitectura"),mins=valid.map(x=>x.min),hist=valid.filter(x=>x.hist.n),histCount=hist.reduce((a,x)=>a+x.hist.n,0);
 const picker=$("primary-career");
 picker.innerHTML='<option value="">Selecciona tu primera opción…</option>'+valid.slice().sort((a,b)=>a.display.localeCompare(b.display,"es")).map(x=>'<option value="'+x.name.replace(/&/g,"&amp;").replace(/"/g,"&quot;")+'">'+x.display+'</option>').join("");
 if(previous&&valid.some(x=>x.name===previous))picker.value=previous;
 picker.disabled=false;
 $("score-stats").innerHTML=metric("Carreras con mínimo",valid.length,"Ordinario 2026-2")+metric("Mínimo más bajo",fixed(Math.min(...mins),1),"Puntos publicados")+metric("Mediana de mínimos",fixed(median(mins),1),"Entre carreras comparables");
 $("score-bars").innerHTML=bars(valid,"min",x=>fixed(x.min,1),false,selected());
 $("vigesimal-bars").innerHTML=bars(valid,"vig",x=>fixed(x.vig,2)+"/20",false,selected());
 $("history-note").innerHTML='<b>Datos históricos por separado:</b> hay observaciones antiguas para '+hist.length+' carreras y '+histCount+' registros carrera-proceso. No influyen en el ranking porque la modalidad histórica no está identificada de forma consistente.';renderHistorical();
 const w=d.vacancies.filter(x=>x.modalities&&x.modalities.examen_general!=null);
 $("vac-stats").innerHTML=metric("Especialidades en el cuadro",w.length,w.length?"Vacantes verificadas":"No disponible")+metric("Total Examen General",d.vacancies.length?d.total:"No disponible",d.vacancies.length?"Suma de columna oficial":"No se pudo cargar el archivo de vacantes")+metric("Más vacantes",w.length?w.slice().sort((a,b)=>b.modalities.examen_general-a.modalities.examen_general)[0].name:"No disponible","Solo Examen General");
 $("vac-bars").innerHTML=bars(d.careers.filter(x=>x.vac!=null),"vac",x=>String(x.vac),true,selected());
 renderRanking();
}
function renderHistorical(){
 const el=$("history-bars"); if(!el||!data)return;
 const career=data.careers.find(x=>x.name===selected());
 if(!career){el.innerHTML='<p class="micro">Elige tu carrera principal para ver su historial.</p>';return;}
 const values=career.hist.values||[];
 if(!values.length){el.innerHTML='<p class="micro">No hay mínimos históricos verificables para '+career.display+' en los procesos disponibles.</p>';return;}
 const max=Math.max(1,...values.map(x=>x.value));
 el.innerHTML=values.map(x=>'<div class="bar-row history-bar-row"><span class="bar-name">'+x.process+'</span><div class="bar-track"><div class="bar-fill" style="width:'+Math.max(2,x.value/max*100)+'%"></div></div><span class="bar-value">'+fixed(x.value,1)+'</span></div>').join('');
}
function mockComparison(){
 const scores=[1,2,3].map(i=>finiteNumber($("mock-"+i).value)).filter(x=>x!==null&&x>=0);
 if(!scores.length)return null;
 const avg=scores.reduce((a,b)=>a+b,0)/scores.length;
 const main=data&&data.careers.find(x=>x.name===selected());
 return {avg,main,gap:main&&main.min!=null?avg-main.min:null};
}
function updateMockInsight(){
 const el=$("mock-insight");if(!el)return;const c=mockComparison();
 if(!c){el.textContent="Tu promedio se comparará con el mínimo publicado de la carrera que elijas.";return;}
 if(c.avg>MAX_SCORE){el.textContent="Ojo: el promedio supera la escala de referencia de "+MAX_SCORE+" puntos. Verifica que tus simulacros usen la misma escala que los puntajes UNI.";return;}
 if(!c.main||c.main.min==null){el.textContent="Tu promedio es "+fixed(c.avg,2)+" puntos. No hay un mínimo publicado verificable para compararlo con esta carrera.";return;}
 const gap=c.avg-c.main.min;
 el.textContent="Comparación orientativa con "+c.main.display+": tu promedio está "+(gap>=0?fixed(gap,2)+" puntos por encima":fixed(Math.abs(gap),2)+" puntos por debajo")+" del mínimo publicado de "+fixed(c.main.min,2)+". No es una probabilidad de ingreso ni garantiza el mismo resultado en otro examen.";
}
function renderRanking(){if(!data||!selected())return;const main=data.careers.find(x=>x.name===selected()),ranked=rankForPrimary();$("primary-summary").innerHTML='<div class="primary-summary-head"><span>Tu primera opción</span><h3>'+main.display+'</h3></div><div class="primary-summary-stats"><div><span>Mínimo publicado</span><b>'+fixed(main.min,1)+' puntos</b></div><div><span>Equivalencia orientativa</span><b>'+fixed(main.vig,2)+'/20</b></div><div><span>Vacantes Examen General</span><b>'+(main.vac==null?"No disponible":main.vac)+'</b></div></div><p>Las alternativas se comparan con este mínimo. Un diferencial positivo significa que el mínimo histórico de la alternativa fue menor.</p>';const top=ranked.slice(0,3);const medals=["🥇","🥈","🥉"];$("top-three").innerHTML=top.map((x,i)=>'<article class="top-card podium-card rank-'+(i+1)+'"><span class="podium-medal" aria-hidden="true">'+medals[i]+'</span><span class="label">'+(i===0?"MEJOR POSICIONADA":i===1?"SEGUNDA ALTERNATIVA":"TERCERA ALTERNATIVA")+'</span><h3>'+x.display+'</h3><strong>'+x.index+'<small>/100</small></strong><p>Mínimo: '+fixed(x.min,1)+' puntos ('+fixed(x.vig,2)+'/20)<br>Vacantes: '+(x.vac==null?"No disponible":x.vac)+'<br>Diferencia vs. primera: '+(x.gap>=0?"+":"")+fixed(x.gap,1)+' puntos</p><span class="podium-foot">'+(i===0?"Puesto 1":i===1?"Puesto 2":"Puesto 3") +'</span></article>').join("")||'<p>No hay suficientes datos para formar el podio.</p>';$("second-choice-bars").innerHTML=bars(top,"index",x=>x.index+"/100",true);const best=top[0],withVac=ranked.filter(x=>x.vac!=null),maxVac=withVac.slice().sort((a,b)=>b.vac-a.vac)[0];const mockInfo=mockComparison(),mockAverage=mockInfo?mockInfo.avg:null;const strengths=Array.from(document.querySelectorAll("input[name=\"strength\"]:checked")).map(x=>x.value);const weaknesses=Array.from(document.querySelectorAll("input[name=\"weakness\"]:checked")).map(x=>x.value);$("doc-final-analysis").classList.remove("hidden");$("doc-final-analysis").innerHTML='<div class="doc-final-head"><div class="doc-mini-avatar" aria-hidden="true">🦉</div><div><span class="doc-kicker">EL INFORME FINAL DE DOC</span><h3>¿Qué nos dicen los datos?</h3></div></div><p>Tu primera opción es <b>'+main.display+'</b>, con un mínimo publicado de <b>'+fixed(main.min,1)+' puntos</b> (equivalencia orientativa: '+fixed(main.vig,2)+'/20). '+(best?'Según la comparación de mínimos y vacantes, la alternativa mejor posicionada es <b>'+best.display+'</b>, con índice relativo de '+best.index+'/100 y una diferencia de '+(best.gap>=0?"+":"")+fixed(best.gap,1)+' puntos frente a tu primera opción.':'No hay suficientes datos para ordenar alternativas con confianza.')+'</p><p><b>Tu simulacro:</b> '+(mockAverage===null?"no registraste puntajes":("promedio de "+fixed(mockAverage,2)+" en "+mockScores.length+" simulacro(s)"))+'</p><p><b>Fortalezas:</b> '+(strengths.length?strengths.join(", "):"sin seleccionar")+'</p><p><b>Debilidades por reforzar:</b> '+(weaknesses.length?weaknesses.join(", "):"sin seleccionar")+'</p><ul><li><b>Vacantes:</b> '+(main.vac==null?"no hay un dato verificado para tu primera opción":'la tabla oficial registra '+main.vac+' vacantes de Examen General para tu primera opción')+'.</li><li><b>Contexto:</b> '+(best&&best.gap>0?"la alternativa líder tuvo un mínimo menor en este proceso; eso es una señal comparativa, no una garantía.":best&&best.gap===0?"la alternativa líder tuvo el mismo mínimo publicado que tu primera opción.":best?"la alternativa líder tuvo un mínimo mayor; su posición se explica también por los indicadores de vacantes.":"faltan datos comparables para extraer una conclusión.")+' '+(maxVac?maxVac.display+' tiene el mayor número de vacantes entre las alternativas con dato disponible ('+maxVac.vac+').':"No hay datos de vacantes suficientes para comparar todas las alternativas.")+'</li><li><b>Qué haría Doc:</b> usa este podio como una lista corta; revisa los planes de estudio y elige una segunda opción que de verdad aceptarías estudiar.</li></ul><p class="doc-disclaimer">Este análisis usa datos del Ordinario 2026-2. No representa las vacantes del IEN 2027-1 ni calcula una probabilidad personal de ingreso. La nota /20 es solo una conversión orientativa.</p>';if(step===4)updateDoc(4);$("ranking-body").innerHTML=ranked.map((x,i)=>'<tr><td>'+(i+1)+'</td><td>'+x.display+'</td><td><b>'+x.index+'/100</b></td><td>'+fixed(x.min,1)+'</td><td>'+fixed(x.vig,2)+'</td><td>'+(x.vac==null?"No disponible":x.vac)+'</td><td>'+(x.gap>=0?"+":"")+fixed(x.gap,1)+'</td><td>'+(x.hist.n?x.hist.n+" procesos":"Sin dato")+'</td></tr>').join("");}
function updateDoc(n){const msg=$("doc-message"),tip=$("doc-tip");if(!msg||!tip)return;if(n===1){msg.textContent="Primero elegiremos tu carrera principal. Esa será la referencia para comparar las alternativas; si cambias la elección, cambia también el ranking.";tip.textContent="Consejo de Doc: elige la carrera que de verdad quieres, no la que parece más fácil."; }else if(n===2){msg.textContent="Los mínimos muestran el puntaje del último ingresante reportado para cada carrera en el Ordinario 2026-2. La mediana resume el centro de los mínimos y evita que un valor extremo cuente toda la historia. La nota /20 solo ayuda a visualizar la escala.";tip.textContent="Recuerda: un mínimo menor no significa que una carrera sea mejor ni que entrar sea fácil."; }else if(n===3){msg.textContent="Las vacantes son plazas de Examen General del cuadro oficial 2026-2. Más vacantes puede ampliar las plazas disponibles, pero también importan cuántas personas postulan y sus puntajes. “No disponible” significa que no encontramos un valor verificable.";tip.textContent="No confundas estas vacantes del Ordinario con las vacantes del IEN."; }else{msg.textContent="Ya comparé tu primera opción con las demás carreras. El podio ordena las alternativas con los mínimos y vacantes verificables; debajo tienes el razonamiento, las limitaciones y qué conviene revisar antes de elegir.";tip.textContent="Elige una segunda opción que te gustaría estudiar de verdad: los números orientan, pero la decisión es tuya.";}}
function show(n){step=Math.max(1,Math.min(4,n));for(let i=1;i<=4;i++)$("step-"+i).classList.toggle("hidden",i!==step);$("step-label").textContent="Paso "+step+" de 4";$("progress-pct").textContent=(step*25)+" %";$("progress-fill").style.width=(step*25)+"%";updateDoc(step);window.scrollTo({top:0,behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});}
async function getJSON(path){
 let response=await fetch(path,{cache:"no-store"});
 if(!response.ok)response=await fetch("./"+path,{cache:"no-store"});
 if(!response.ok)throw Error("No se pudo cargar "+path+" (HTTP "+response.status+").");
 return response.json();
}
async function load(){
 const b=$("start-analysis"),status=$("load-status"),picker=$("primary-career");
 b.disabled=true;b.textContent="Cargando datos…";status.textContent="Cargando resultados y vacantes oficiales…";
 $("error-box").classList.add("hidden");
 try{
  const stats=await getJSON("data/stats.json");
  let vacanciesData=null,vacancyWarning="";
  try{vacanciesData=await getJSON("data/vacantes.json");}
  catch(e){vacanciesData={processes:{}};vacancyWarning=" No se pudo cargar el cuadro de vacantes; se mostrarán como no disponibles, sin inventar cifras.";}
  data=calculate(stats,vacanciesData);
  if(data.careers.filter(x=>Number.isFinite(x.min)&&norm(x.name)!=="arquitectura").length===0)throw Error("El archivo de resultados se cargó, pero no contiene mínimos comparables.");
  if(data.vacancies.length&&(data.vacancies.length!==34||data.total!==641)){
   $("error-box").classList.remove("hidden");$("error-box").textContent="Advertencia: los datos de vacantes no coinciden con el cuadro oficial esperado (34 especialidades y 641 vacantes de Examen General). Revisa la fuente antes de usar esas cifras.";
  }
  try{render();}catch(renderError){picker.disabled=false;$("error-box").classList.remove("hidden");$("error-box").textContent="La lista de carreras se cargó, pero una estadística no pudo mostrarse: "+renderError.message+". Puedes elegir tu carrera mientras corregimos ese detalle.";}
  status.textContent="Datos listos. Elige tu carrera principal; la segunda opción se limitará a su misma facultad y el ranking se recalculará."+vacancyWarning;
  b.textContent="Continuar con mi primera opción →";b.disabled=false;
 }catch(e){
  data=null;picker.disabled=true;
  $("error-box").classList.remove("hidden");
  $("error-box").textContent=e.message+" No se habilitó el selector porque no tenemos una lista de carreras fiable. Recarga la página o vuelve a intentarlo.";
  status.textContent="No se pudo cargar la lista de carreras.";
  b.disabled=false;b.textContent="Reintentar carga de datos →";
 }
}

$("start-analysis").addEventListener("click",()=>{if(!data){load();return;}if(!selected()){$("load-status").textContent="Selecciona primero tu carrera principal para calcular la segunda opción."; $("primary-career").focus();return;}renderRanking();show(2);});$("primary-career").addEventListener("change",()=>{if(!data)return;const choice=selected();renderHistorical();updateMockInsight();$("score-bars").innerHTML=bars(data.careers.filter(x=>Number.isFinite(x.min)&&norm(x.name)!=="arquitectura"),"min",x=>fixed(x.min,1),false,choice);$("vigesimal-bars").innerHTML=bars(data.careers.filter(x=>Number.isFinite(x.min)&&norm(x.name)!=="arquitectura"),"vig",x=>fixed(x.vig,2)+"/20",false,choice);$("vac-bars").innerHTML=bars(data.careers.filter(x=>x.vac!=null),"vac",x=>String(x.vac),true,choice);if(choice)renderRanking();updateDoc(1);});[1,2,3].forEach(i=>$("mock-"+i).addEventListener("input",updateMockAverage));function updateMockAverage(){const scores=[1,2,3].map(i=>finiteNumber($("mock-"+i).value)).filter(x=>x!==null&&x>=0);$("mock-average").textContent=scores.length?"Promedio: "+fixed(scores.reduce((a,b)=>a+b,0)/scores.length,2)+" ("+scores.length+" simulacro(s))":"Promedio: añade al menos un puntaje.";updateMockInsight();if(step===4&&data&&selected())renderRanking();}document.querySelectorAll(".next").forEach(b=>b.addEventListener("click",()=>{if(step===3&&!selected()){show(1);$("load-status").textContent="Elige tu carrera principal para personalizar la comparación.";return;}if(step===3)renderRanking();show(step+1);}));document.querySelectorAll(".prev").forEach(b=>b.addEventListener("click",()=>show(step-1)));$("print-report").addEventListener("click",()=>window.print());updateDoc(1);load();
})();