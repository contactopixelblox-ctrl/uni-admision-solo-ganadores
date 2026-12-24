(function(){
"use strict";

var FAC={
  FIIS:["DE SISTEMAS","DE SOFTWARE","DE INTELIGENCIA ARTIFICIAL","INDUSTRIAL"],
  FIM:["MECÁNICA","MECATRÓNICA","AEROESPACIAL","NAVAL","MECÁNICA-ELÉCTRICA"],
  FIC:["CIVIL"],
  FC:["CIENCIA DE LA COMPUTACIÓN","FÍSICA","INGENIERÍA FÍSICA","MATEMÁTICA","QUÍMICA"],
  FIEE:["ELÉCTRICA","ELECTRÓNICA","DE TELECOMUNICACIONES","BIOMÉDICA","DE CIBERSEGURIDAD"],
  FIGMM:["DE MINAS","GEOLÓGICA","METALÚRGICA"],
  FIQT:["QUÍMICA","TEXTIL"],
  FIEECS:["ECONÓMICA","ESTADÍSTICA"],
  FIP:["DE PETRÓLEO Y GAS NATURAL","PETROQUÍMICA"],
  FIA:["AMBIENTAL","SANITARIA","DE HIGIENE Y SEGURIDAD INDUSTRIAL"],
  FAUA:["ARQUITECTURA","URBANISMO"]
};
var COLORS=["#2a78d6","#eb6834","#1baf7a","#7564c8","#d45b88","#c58a13"];
var MAX_CAREERS=6;
var exams=[],rows={},base="CIENCIA DE LA COMPUTACIÓN",picks=["MATEMÁTICA"];

function norm(s){
  return String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toUpperCase().replace(/[^A-Z]/g,"");
}
function facultad(name){
  var n=norm(name);
  if(n===norm("QUÍMICA"))return "FC";
  if(n===norm("FÍSICA")||n===norm("INGENIERÍA FÍSICA"))return "FC";
  if(n===norm("INGENIERÍA QUÍMICA"))return "FIQT";
  for(var f in FAC){
    for(var i=0;i<FAC[f].length;i++){
      var x=norm(FAC[f][i]);
      if(n===x||n===norm("INGENIERÍA ")+x)return f;
    }
  }
  return "?";
}
function title(s){
  return s.toLowerCase().replace(/(^|[\s-])(\p{L})/gu,function(m,a,b){return a+b.toUpperCase();}).replace(/ (De|Y|La)(?= )/g,function(m){return m.toLowerCase();});
}
function el(id){return document.getElementById(id);}
function esc(s){
  return String(s==null?"":s).replace(/[&<>"']/g,function(c){
    return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];
  });
}
function rowFor(name,byNorm){
  var k=norm(name);
  if(!byNorm[k]){
    byNorm[k]=name;
    rows[name]={min:{},ing:{},vac:{}};
  }
  return rows[byNorm[k]];
}
function load(s,v){
  rows={};
  var serie=(s.serie_historica&&s.serie_historica.por_proceso)||{};
  var keys=Object.keys(serie).sort().slice(-9);
  var last=s.ciclo_actual.publicaciones["resultados-concurso-admision-2026-2"];
  exams=keys.concat(["2026-2"]);
  var byNorm={};

  Object.keys(last.por_especialidad_ordinario||{}).forEach(function(n){
    if(!n.trim())return;
    var d=last.por_especialidad_ordinario[n],r=rowFor(n,byNorm);
    if(d.min!=null)r.min["2026-2"]=Math.round(d.min);
    r.ing["2026-2"]=d.ingresantes;
  });

  var arq=s.ciclo_actual.publicaciones["resultados-concurso-admision-2026-2-arquitectura"];
  var ea=(arq&&(arq.por_especialidad_ordinario||arq.por_especialidad))||{};
  Object.keys(ea).forEach(function(n){
    var d=ea[n];
    if(!n.trim()||d.min==null)return;
    var r=rowFor(n,byNorm);
    r.min["2026-2"]=Math.round(d.min);
    r.ing["2026-2"]=d.ingresantes;
  });

  keys.forEach(function(x){
    var esp=serie[x].por_especialidad||{};
    Object.keys(esp).forEach(function(n){
      if(!n.trim())return;
      var d=esp[n],r=rowFor(n,byNorm);
      if(d.nota_min!=null)r.min[x]=Math.round(d.nota_min*90);
      r.ing[x]=d.ingresantes;
    });
  });

  var vacancyRows=v&&v.processes&&v.processes["2026-2"]&&v.processes["2026-2"].careers||[];
  vacancyRows.forEach(function(c){
    var r=rowFor(c.name,byNorm);
    if(c.modalities&&c.modalities.examen_general!=null){
      r.vac["2026-2"]=Number(c.modalities.examen_general);
    }
  });

  if(!rows[base])base=Object.keys(rows).find(function(n){return norm(n)===norm("CIENCIA DE LA COMPUTACIÓN");})||Object.keys(rows)[0];
  picks=picks.filter(function(n){return rows[n]&&n!==base;}).slice(0,MAX_CAREERS-1);
}
function special(n){return norm(n)==="ARQUITECTURA";}
function status(n,ex){
  var a=rows[n].min[ex],b=rows[base].min[ex];
  if(a==null||b==null)return["na","sin dato"];
  if(special(n)!==special(base))return["na","otra escala"];
  var d=a-b,t=(d>0?"+":"")+d;
  return d>30?["rojo","▲ "+t+" más difícil"]:d< -30?["verde","▼ "+t+" más fácil"]:["ambar","≈ "+t+" parecido"];
}
function options(sel){
  return Object.keys(rows).sort(function(a,b){return a.localeCompare(b,"es");}).map(function(n){
    return '<option value="'+esc(n)+'"'+(n===sel?" selected":"")+">"+esc(title(n))+"</option>";
  }).join("");
}
function sorted(ex){
  return Object.keys(rows).filter(function(n){return rows[n].min[ex]!=null;}).sort(function(a,b){
    return (special(a)-special(b))||rows[b].min[ex]-rows[a].min[ex];
  });
}
function selectedNames(){return [base].concat(picks.filter(function(n){return n!==base&&rows[n];}));}
function drawList(){
  var ex=el("m-exam").value;
  el("m-list").innerHTML=sorted(ex).map(function(n){
    var st=status(n,ex),v=rows[n].vac[ex];
    var meta=facultad(n)+" · "+(rows[n].ing[ex]==null?"sin dato":rows[n].ing[ex]+" ingresantes");
    if(v!=null)meta+=" · "+v+" vacantes Examen General";
    return '<li class="m-row '+st[0]+(n===base?" m-base":"")+'"><div><b>'+esc(title(n))+"</b><small>"+esc(meta)+"</small></div><div class=\"m-num\"><b>"+rows[n].min[ex]+"</b><small>"+(n===base?"tu carrera":st[1])+"</small></div></li>";
  }).join("");
}
function drawPickOptions(){
  var host=el("m-picks"),query=norm(el("m-filter").value);
  host.innerHTML="";
  var names=Object.keys(rows).filter(function(n){
    return n!==base&&(!query||norm(title(n)).indexOf(query)>=0);
  }).sort(function(a,b){return a.localeCompare(b,"es");});
  names.forEach(function(n){
    var checked=picks.indexOf(n)>=0;
    var label=document.createElement("label");
    label.className="m-pick-option"+(checked?" selected":"");
    var input=document.createElement("input");
    input.type="checkbox";input.checked=checked;
    input.disabled=!checked&&picks.length>=MAX_CAREERS-1;
    input.addEventListener("change",function(){
      if(this.checked){
        if(picks.length<MAX_CAREERS-1)picks.push(n);
      }else{
        picks=picks.filter(function(x){return x!==n;});
      }
      drawPickOptions();drawDetail();
    });
    var span=document.createElement("span");
    span.textContent=title(n);
    label.appendChild(input);label.appendChild(span);
    host.appendChild(label);
  });
  if(!names.length){
    var empty=document.createElement("p");empty.className="m-note";empty.textContent="No hay carreras que coincidan con la búsqueda.";
    host.appendChild(empty);
  }
  el("m-pick-count").textContent="Seleccionadas: "+(picks.length+1)+" de "+MAX_CAREERS+" carreras. La carrera principal siempre está incluida.";
}
function makeChartFrame(svg){
  var outer=document.createElement("div");outer.className="m-chart-scroll";
  var inner=document.createElement("div");inner.className="m-chart-wide";
  inner.appendChild(svg);outer.appendChild(inner);return outer;
}
function svgChart(key,label){
  var names=selectedNames().filter(function(n){return key!=="min"||special(n)===special(base);});
  var vals=[];
  names.forEach(function(n){exams.forEach(function(x){var v=rows[n][key][x];if(v!=null)vals.push(Number(v));});});
  if(!vals.length)return null;
  var lo=Math.min.apply(Math,vals),hi=Math.max.apply(Math,vals);
  if(lo===hi){lo=Math.max(0,lo-10);hi=hi+10;}
  else{var pad=(hi-lo)*.12;lo=Math.max(0,lo-pad);hi+=pad;}
  var W=820,H=290,L=58,R=20,T=22,B=48,plotH=H-T-B,plotW=W-L-R;
  function X(i){return exams.length===1?L+plotW/2:L+(i/(exams.length-1))*plotW;}
  function Y(v){return T+plotH-(v-lo)/(hi-lo)*plotH;}
  var NS="http://www.w3.org/2000/svg";
  function svgEl(tag,attrs){
    var node=document.createElementNS(NS,tag);
    Object.keys(attrs||{}).forEach(function(k){node.setAttribute(k,attrs[k]);});
    return node;
  }
  var svg=svgEl("svg",{viewBox:"0 0 "+W+" "+H,role:"img","aria-label":label,preserveAspectRatio:"xMinYMin meet"});
  var ticks=5;
  for(var j=0;j<=ticks;j++){
    var v=lo+(hi-lo)*j/ticks,y=Y(v);
    svg.appendChild(svgEl("line",{x1:L,x2:W-R,y1:y,y2:y,class:"m-grid"}));
    var tx=svgEl("text",{x:L-10,y:y+4,"text-anchor":"end"});tx.textContent=Math.round(v).toLocaleString("es-PE");svg.appendChild(tx);
  }
  exams.forEach(function(ex,i){
    var tx=svgEl("text",{x:X(i),y:H-17,"text-anchor":"middle",class:"m-x-label"});
    tx.textContent=ex.slice(2);svg.appendChild(tx);
  });
  names.forEach(function(n,k){
    var color=COLORS[k%COLORS.length],path="",drawing=false;
    exams.forEach(function(ex,i){
      var value=rows[n][key][ex];
      if(value==null){drawing=false;return;}
      path+=(drawing?" L":" M")+X(i)+" "+Y(Number(value));drawing=true;
    });
    if(path){
      svg.appendChild(svgEl("path",{d:path,fill:"none",stroke:color,"stroke-width":3,"stroke-linecap":"round","stroke-linejoin":"round"}));
    }
    exams.forEach(function(ex,i){
      var value=rows[n][key][ex];if(value==null)return;
      var circle=svgEl("circle",{cx:X(i),cy:Y(Number(value)),r:5,fill:color,stroke:"var(--surface)","stroke-width":2});
      var tip=svgEl("title",{});tip.textContent=title(n)+" · "+ex+": "+Number(value).toLocaleString("es-PE");circle.appendChild(tip);
      svg.appendChild(circle);
    });
  });
  return makeChartFrame(svg);
}
function renderLegend(){
  var host=el("m-legend");host.innerHTML="";
  selectedNames().forEach(function(n,k){
    var span=document.createElement("span");span.className="m-legend-item";
    var sw=document.createElement("i");sw.style.background=COLORS[k%COLORS.length];
    var text=document.createTextNode(title(n));
    span.appendChild(sw);span.appendChild(text);host.appendChild(span);
  });
  if(selectedNames().some(function(n){return special(n)!==special(base);})){
    var note=document.createElement("span");note.className="m-scale-note";
    note.textContent="Arquitectura usa otra escala y no se mezcla en el mismo gráfico de puntajes.";
    host.appendChild(note);
  }
}
function vacancyBars(ex){
  var host=el("m-chart-vac");host.innerHTML="";
  var note=el("m-vac-note");
  var names=selectedNames().filter(function(n){return rows[n]&&rows[n].vac[ex]!=null;});
  if(!names.length){
    note.textContent=ex==="2026-2"
      ?"No hay cifras oficiales verificadas para las carreras seleccionadas en este proceso."
      :"No se ha integrado un cuadro oficial verificable de vacantes para "+ex+". No se muestran cifras.";
    return;
  }
  note.textContent="Vacantes de la modalidad Examen General según el cuadro oficial 2026-2. No incluye CEPRE ni otras modalidades.";
  names.sort(function(a,b){return rows[b].vac[ex]-rows[a].vac[ex];});
  var max=Math.max.apply(Math,names.map(function(n){return rows[n].vac[ex];}).concat([1]));
  names.forEach(function(n){
    var item=document.createElement("div");item.className="m-vac-row"+(n===base?" is-base":"");
    var head=document.createElement("div");head.className="m-vac-head";
    var name=document.createElement("span");name.textContent=title(n);
    var count=document.createElement("strong");count.textContent=rows[n].vac[ex]+" vacantes";
    head.appendChild(name);head.appendChild(count);
    var track=document.createElement("div");track.className="m-vac-track";
    var fill=document.createElement("span");fill.style.width=(100*rows[n].vac[ex]/max)+"%";
    fill.style.background=COLORS[selectedNames().indexOf(n)%COLORS.length];
    track.appendChild(fill);item.appendChild(head);item.appendChild(track);host.appendChild(item);
  });
}
function median(values){
  if(!values.length)return 0;
  var a=values.slice().sort(function(x,y){return x-y;}),m=Math.floor(a.length/2);
  return a.length%2?a[m]:(a[m-1]+a[m])/2;
}
function forecastFor(n){
  if(!rows[n]||special(n))return null;
  var values=exams.map(function(ex){return {exam:ex,value:rows[n].min[ex]};})
    .filter(function(x){return x.value!=null;});
  if(values.length<3)return {insufficient:true,n:values.length};
  var tail=values.slice(-6);
  var diffs=[];
  for(var i=1;i<tail.length;i++)diffs.push(tail[i].value-tail[i-1].value);
  var recent=diffs.slice(-5);
  var delta=median(recent);
  var mad=median(recent.map(function(x){return Math.abs(x-delta);}));
  var margin=Math.max(25,1.4826*mad);
  var last=values[values.length-1].value;
  var projected=Math.max(0,Math.min(1800,last+delta));
  var lower=Math.max(0,projected-margin);
  var upper=Math.min(1800,projected+margin);
  return {
    insufficient:false,last:last,lastExam:values[values.length-1].exam,
    projected:projected,change:projected-last,lower:lower,upper:upper,
    n:values.length,coverage:values.length>=8?"alta":values.length>=5?"media":"limitada"
  };
}
function drawForecast(){
  var host=el("m-forecast");
  var note=el("m-forecast-note");
  var names=selectedNames();
  var body=names.map(function(n){
    var f=forecastFor(n);
    if(!f)return "<tr><td>"+esc(title(n))+"</td><td colspan=\"6\">No se proyecta: Arquitectura utiliza otra escala de puntaje.</td></tr>";
    if(f.insufficient)return "<tr><td>"+esc(title(n))+"</td><td colspan=\"6\">Datos insuficientes ("+f.n+" procesos con puntaje).</td></tr>";
    var delta=(f.change>0?"+":"")+Math.round(f.change);
    return "<tr><td>"+esc(title(n))+"</td><td>"+Math.round(f.last).toLocaleString("es-PE")+"</td><td><b>"+Math.round(f.projected).toLocaleString("es-PE")+"</b></td><td>"+delta+"</td><td>"+Math.round(f.lower)+"–"+Math.round(f.upper)+"</td><td>"+f.n+"</td><td>"+f.coverage+"</td></tr>";
  }).join("");
  host.innerHTML='<div class="m-table-scroll"><table class="m-forecast-table"><thead><tr><th>Carrera</th><th>Último mínimo</th><th>Proyección</th><th>Variación</th><th>Rango orientativo</th><th>Procesos</th><th>Cobertura</th></tr></thead><tbody>'+body+'</tbody></table></div>';
  note.textContent="Estimación exploratoria para el siguiente proceso comparable: mediana de los cambios recientes entre mínimos, usando hasta 6 procesos. El rango refleja la dispersión de esos cambios; no es un intervalo probabilístico ni predice futuras vacantes o demanda. Los mínimos 2022-1 a 2026-1 incluyen todas las modalidades y 2026-2 solo Ordinario, por lo que la serie no es completamente homogénea.";
}
function allocateTargets(scores,total){
  var targets=scores.slice(),current=scores.reduce(function(a,b){return a+b;},0);
  var gap=Math.max(0,total-current),active=[0,1,2],guard=0;
  while(gap>0.01&&active.length&&guard<5){
    guard++;
    var weights=active.map(function(i){return Math.max(0.08,(600-targets[i])/600);});
    var weightSum=weights.reduce(function(a,b){return a+b;},0),used=0,next=[];
    active.forEach(function(i,k){
      var capacity=600-targets[i];
      var share=gap*weights[k]/weightSum;
      var add=Math.min(capacity,share);
      targets[i]+=add;used+=add;
      if(capacity-add>0.01)next.push(i);
    });
    if(used<=0.01)break;
    gap-=used;active=next;
  }
  return targets.map(function(x){return Math.min(600,Math.round(x));});
}
function drawTargets(){
  var host=el("m-targets");
  if(special(base)){
    host.textContent="La recomendación por tres pruebas no se aplica directamente a Arquitectura, que utiliza una escala y evaluación vocacional diferenciadas.";
    return;
  }
  var ids=["m-score-aa","m-score-math","m-score-fq"];
  var scores=ids.map(function(id){
    var value=el(id).value;
    return value===""?null:Number(value);
  });
  if(scores.some(function(x){return x==null||!Number.isFinite(x)||x<0||x>600;})){
    host.textContent="Completa los tres promedios (entre 0 y 600) para calcular una distribución de objetivos.";
    return;
  }
  var forecast=forecastFor(base);
  if(!forecast||forecast.insufficient){
    host.textContent="Aún no hay suficientes mínimos históricos comparables para calcular un objetivo total personalizado para esta carrera.";
    return;
  }
  var current=scores.reduce(function(a,b){return a+b;},0);
  var safety=Math.max(30,forecast.projected*0.03);
  var recommended=Math.min(1800,Math.ceil((forecast.projected+safety)/5)*5);
  var targetTotal=Math.max(current,recommended);
  var targets=allocateTargets(scores,targetTotal);
  var labels=["Aptitud Académica y Humanidades","Matemática","Física y Química"];
  var html='<p class="m-target-summary">Promedio actual: <b>'+Math.round(current)+' / 1800</b> · Objetivo de preparación: <b>'+Math.round(targetTotal)+' / 1800</b></p>';
  html+='<div class="m-target-list">';
  targets.forEach(function(value,i){
    html+='<div class="m-target-row"><div class="m-target-head"><span>'+labels[i]+'</span><b>'+value+' / 600</b></div><div class="m-target-track"><span style="width:'+(100*value/600)+'%"></span></div><small>Promedio actual: '+Math.round(scores[i])+' / 600</small></div>';
  });
  html+='</div><p class="m-note">El objetivo total suma un margen de preparación del 3% sobre la proyección (mínimo 30 puntos). El reparto asigna una mayor parte de la mejora a las pruebas con menor promedio y respeta el máximo de 600. Es una guía de estudio, no un puntaje oficial ni una garantía de ingreso.</p>';
  if(current>=recommended)html+='<p class="m-note"><b>Vas por encima del objetivo estimado:</b> la recomendación es mantener tus promedios y evitar descuidar ninguna prueba.</p>';
  host.innerHTML=html;
}

function percentileScores(items, getter, lowerIsBetter){
  var valid=items.filter(function(x){return Number.isFinite(getter(x));});
  var vals=valid.map(function(x){return getter(x);}).sort(function(a,b){return a-b;});
  valid.forEach(function(x){
    var v=getter(x),less=vals.filter(function(z){return lowerIsBetter?z>=v:z<=v;}).length;
    x._parts=x._parts||{};x._parts[getter.key]=vals.length<=1?50:Math.round(100*(less-1)/(vals.length-1));
  });
}
function medianOf(a){
  if(!a.length)return null;
  var s=a.slice().sort(function(x,y){return x-y;}),m=Math.floor(s.length/2);
  return s.length%2?s[m]:(s[m-1]+s[m])/2;
}
function incomeCandidates(){
  var windowValue=el("m-income-window").value,includeVac=el("m-income-vac").value==="yes";
  var requested=windowValue==="all"?exams.length:Number(windowValue);
  var careers=Object.keys(rows).map(function(n){
    var vals=exams.filter(function(ex){return rows[n].min[ex]!=null;}).map(function(ex){return {exam:ex,value:Number(rows[n].min[ex])};});
    if(windowValue!=="all")vals=vals.slice(-requested);
    var scores=vals.map(function(x){return x.value;}),med=medianOf(scores);
    var deviations=med==null?[]:scores.map(function(x){return Math.abs(x-med);});
    var mad=medianOf(deviations);
    var vacancies=rows[n].vac["2026-2"];
    var availableExams=vals.map(function(x){return x.exam;});
    var latest=availableExams.length?availableExams[availableExams.length-1]:null;
    var coverage=exams.length?vals.length/Math.min(requested,exams.length):0;
    var quality=vals.length>=5&&coverage>=.8?"Buena":vals.length>=3?"Limitada":"Baja";
    return {name:n,values:vals,median:med,mad:mad,n:vals.length,vacancies:vacancies,architecture:special(n),availableExams:availableExams,latest:latest,coverage:coverage,quality:quality,requested:Math.min(requested,exams.length)};
  }).filter(function(x){return x.median!=null&&x.n>=Math.min(3,requested);});
  var comparable=careers.filter(function(x){return !x.architecture;});
  percentileScores(comparable,Object.assign(function(x){return x.median;},{key:"scoreMin"}),true);
  percentileScores(comparable,Object.assign(function(x){return x.mad==null?null:x.mad;},{key:"scoreStability"}),true);
  if(includeVac)percentileScores(comparable,Object.assign(function(x){return x.vacancies==null?null:x.vacancies;},{key:"scoreVac"}),false);
  comparable.forEach(function(x){
    var parts=x._parts||{},weights=includeVac&&x.vacancies!=null?{scoreMin:.6,scoreStability:.2,scoreVac:.2}:{scoreMin:.75,scoreStability:.25};
    var total=0,weight=0;
    Object.keys(weights).forEach(function(k){if(parts[k]!=null){total+=parts[k]*weights[k];weight+=weights[k];}});
    x.score=weight?Math.round(total/weight):null;
    x.reasons=[];
    x.reasons.push("Mediana de "+Math.round(x.median)+" puntos en "+x.n+" procesos");
    x.reasons.push(x.mad==null?"variación no calculable":"variación mediana absoluta de "+Math.round(x.mad)+" puntos");
    if(includeVac)x.reasons.push(x.vacancies==null?"sin vacantes oficiales verificadas":"vacantes oficiales 2026-2: "+x.vacancies);
    x.reasons.push("cobertura "+Math.round(x.coverage*100)+" %");
  });
  comparable.sort(function(a,b){return (b.score||0)-(a.score||0)||(a.median-b.median)||(a.name.localeCompare(b.name,"es"));});
  var arch=careers.filter(function(x){return x.architecture;});
  return {ranked:comparable,architecture:arch,includeVac:includeVac,requested:requested};
}
function drawIncome(){
  var host=el("m-income-rows");if(!host)return;
  var data=incomeCandidates(),top=data.ranked.slice(0,10);
  host.innerHTML=top.map(function(x,i){
    var vac=x.vacancies==null?"No disponible":String(x.vacancies);
    var stability=x.mad==null?"Sin datos suficientes":("MAD "+Math.round(x.mad)+" pts");
    return '<tr'+(i===0?' class="primero"':'')+'><td class="rank">'+(i+1)+'</td><td>'+esc(title(x.name))+'</td><td class="num">'+(x.score==null?"—":x.score+"/100")+'</td><td class="num">'+Math.round(x.median)+'</td><td class="num">'+x.n+'/'+x.requested+'</td><td class="num">'+esc(vac)+'</td><td>'+esc(stability)+'</td><td><span class="m-income-quality q-'+x.quality.toLowerCase()+'">'+esc(x.quality)+'</span></td></tr>';
  }).join("")||'<tr><td colspan="8">No hay suficientes datos históricos para ordenar carreras.</td></tr>';
  var first=data.ranked[0],win=el("m-income-window").value==="all"?"todos los procesos disponibles":"los últimos "+el("m-income-window").value+" procesos con dato";
  el("m-income-summary").innerHTML=first
    ?'<p><b>Mejor resultado comparativo actual:</b> '+esc(title(first.name))+' <span class="m-income-score">'+first.score+'/100</span></p><p class="m-note">Ordenado con '+esc(win)+'. Mediana histórica: '+Math.round(first.median)+' puntos; variación mediana absoluta: '+(first.mad==null?"no disponible":Math.round(first.mad)+" puntos")+'; procesos con dato: '+first.availableExams.map(esc).join(", ")+'; vacantes oficiales 2026-2: '+(first.vacancies==null?"no disponibles":first.vacancies)+'. Esto no equivale a una probabilidad de ingreso.</p>'
    :'<p>No hay datos comparables suficientes para recomendar una carrera.</p>';
  if(data.architecture.length)el("m-income-summary").innerHTML+='<p class="m-note"><b>Arquitectura:</b> se excluye del ranking principal porque usa una escala de puntaje distinta. No se compara directamente con las demás carreras.</p>';
  var compare=data.ranked.slice(0,3);
  el("m-income-compare").innerHTML=compare.length?'<h3>Comparación rápida de las mejores opciones</h3><div class="m-income-compare-grid">'+compare.map(function(x,i){
    return '<article class="m-income-compare-card"><small>Opción '+(i+1)+'</small><b>'+esc(title(x.name))+'</b><strong>'+x.score+'/100</strong><p>Mediana: '+Math.round(x.median)+' puntos</p><p>Procesos con dato: '+x.n+'/'+x.requested+'</p><p>Estabilidad: '+(x.mad==null?"sin dato":Math.round(x.mad)+" pts MAD")+'</p><p>Vacantes oficiales 2026-2: '+(x.vacancies==null?"no disponibles":x.vacancies)+'</p></article>';
  }).join("")+'</div>':'';
  el("m-income-evidence").innerHTML='<h3>¿Por qué queda cada carrera en ese lugar?</h3>'+data.ranked.slice(0,10).map(function(x,i){
    var evidence=x.values.map(function(v){return esc(v.exam)+": "+Math.round(v.value)+" pts";}).join(" · ");
    return '<details class="m-income-detail"><summary><b>'+(i+1)+'. '+esc(title(x.name))+'</b><span>'+esc(x.quality)+' · '+x.n+'/'+x.requested+' procesos</span></summary><p><b>Motivos:</b> '+esc(x.reasons.join(" · "))+'.</p><p><b>Puntajes usados:</b> '+evidence+'.</p><p><b>Vacantes:</b> '+(x.vacancies==null?"no hay dato oficial verificado para esta carrera en el conjunto disponible":x.vacancies+" vacantes oficiales de Examen General en 2026-2")+'.</p></details>';
  }).join("");
}
function printIncomeReport(){
  var data=incomeCandidates(),top=data.ranked.slice(0,15);
  var rowsHtml=top.map(function(x,i){return '<tr><td>'+(i+1)+'</td><td>'+esc(title(x.name))+'</td><td>'+(x.score==null?"—":x.score+"/100")+'</td><td>'+Math.round(x.median)+'</td><td>'+(x.vacancies==null?"No disponible":x.vacancies)+'</td><td>'+(x.mad==null?"No disponible":Math.round(x.mad)+" pts")+'</td><td>'+x.n+'/'+x.requested+'</td><td>'+esc(x.quality)+'</td></tr>';}).join("");
  var w=window.open("","_blank");
  if(!w){alert("Permite ventanas emergentes para imprimir o guardar Tu Ingreso como PDF.");return;}
  w.document.write('<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Tu Ingreso · UNI</title><style>@page{size:A4 portrait;margin:14mm}*{box-sizing:border-box}body{font:11px/1.45 Arial,sans-serif;color:#172333;margin:0}h1{font-size:23px;margin:0 0 4px;color:#14365c}h2{font-size:15px;color:#14365c;margin:18px 0 7px}.sub{color:#5b6674;margin:0 0 12px}.summary{border-left:4px solid #7d1c35;background:#f5f7fa;padding:10px 12px;margin:12px 0}.summary p{margin:4px 0}table{width:100%;border-collapse:collapse;font-size:10px;margin-top:10px}th,td{border:1px solid #d5dce5;padding:6px;text-align:left}th{background:#edf2f7}tr{break-inside:avoid}.note{font-size:9px;color:#5b6674;margin-top:14px;border-top:1px solid #d5dce5;padding-top:8px}.toolbar{padding:8px;background:#edf2f7;margin-bottom:12px;border-radius:6px}.toolbar button{background:#14365c;color:white;border:0;border-radius:5px;padding:7px 12px;font-weight:bold}@media print{.toolbar{display:none}thead{display:table-header-group}tr{break-inside:avoid}a{color:inherit;text-decoration:none}}</style></head><body><div class="toolbar">Usa el botón para imprimir o elige “Guardar como PDF”. <button onclick="window.print()">Imprimir / guardar PDF</button></div><h1>Tu Ingreso · UNI</h1><p class="sub">Ranking comparativo sin afinidad personal · Generado '+new Date().toLocaleDateString("es-PE")+'</p><div class="summary"><b>Primera recomendación:</b> '+(data.ranked[0]?esc(title(data.ranked[0].name))+" · índice "+data.ranked[0].score+"/100":"No hay datos suficientes")+'<p>El índice no es una probabilidad de ingreso. Compara la mediana de puntajes mínimos históricos, estabilidad y vacantes oficiales verificadas cuando están disponibles.</p></div><h2>Top 15 por accesibilidad histórica comparativa</h2><table><thead><tr><th>#</th><th>Carrera</th><th>Índice</th><th>Mediana mínimo</th><th>Vacantes oficiales</th><th>Variación (MAD)</th><th>Procesos</th><th>Calidad</th></tr></thead><tbody>'+rowsHtml+'</tbody></table><h2>Comparación de las tres primeras</h2><table><thead><tr><th>Carrera</th><th>Mediana</th><th>Procesos</th><th>Estabilidad (MAD)</th><th>Vacantes oficiales</th></tr></thead><tbody>'+data.ranked.slice(0,3).map(function(x){return '<tr><td>'+esc(title(x.name))+'</td><td>'+Math.round(x.median)+'</td><td>'+x.n+'/'+x.requested+'</td><td>'+(x.mad==null?"—":Math.round(x.mad))+'</td><td>'+(x.vacancies==null?"No disponible":x.vacancies)+'</td></tr>';}).join("")+'</tbody></table><h2>Metodología y límites</h2><p>El índice prioriza menor mediana de puntaje mínimo y menor variación histórica; si se activa el componente de vacantes, solo utiliza vacantes oficiales del Examen General para 2026-2. Si no hay dato de vacantes, no se imputa cero y se recalculan los pesos con los componentes disponibles.</p><p>Los datos históricos de 2022-1 a 2026-1 pueden combinar modalidades; 2026-2 corresponde al Ordinario. Por ello, la serie no es completamente homogénea y el ranking es orientativo, no una garantía.</p><p>Vacantes oficiales: <a href="https://admision.uni.edu.pe/wp-content/uploads/2026/06/CUADRO-VACANTES-2026-2.pdf">Cuadro UNI 2026-2</a>. Puntajes: <a href="https://puntajes.admision.uni.edu.pe/">Dirección de Admisión UNI</a>. Proyecto independiente, sin afiliación con la UNI.</p><script>window.onload=function(){setTimeout(function(){window.print()},350)};<\/script></body></html>');
  w.document.close();
}

function drawDetail(){
  renderLegend();
  var minChart=svgChart("min","Evolución de puntaje mínimo por carrera");
  var ingChart=svgChart("ing","Evolución de ingresantes por carrera");
  el("m-chart-min").innerHTML="";
  el("m-chart-ing").innerHTML="";
  if(minChart)el("m-chart-min").appendChild(minChart);
  else el("m-chart-min").textContent="No hay puntajes comparables disponibles para esta selección y escala.";
  if(ingChart)el("m-chart-ing").appendChild(ingChart);
  else el("m-chart-ing").textContent="No hay datos de ingresantes comparables para esta selección.";
  vacancyBars(el("m-exam").value);
  drawForecast();
  drawTargets();
  drawAlternatives();
}
var INTERESTS={
  computacion:["programacion","algoritmos","software","computacion","ia","datos","redes"],
  ambiente:["ambiente","sostenibilidad","territorio","agua","quimica"],
  ciencias:["matematica","ciencias","modelado","investigacion","analisis"],
  ingenieria:["tecnologia","diseno","hardware","mecanica","electronica","infraestructura"],
  gestion:["industria","gestion","economia","optimizacion","datos"]
};
var CAREER_TAGS={
  "ARQUITECTURA":["diseno","construccion","territorio"],"URBANISMO":["territorio","diseno","ciudad","sostenibilidad"],
  "FISICA":["ciencias","matematica","modelado","investigacion"],"MATEMATICA":["matematica","algoritmos","datos","ciencias"],
  "QUIMICA":["quimica","ciencias","materiales","laboratorio"],"INGENIERIA FISICA":["fisica","matematica","modelado","tecnologia"],
  "CIENCIA DE LA COMPUTACION":["computacion","programacion","algoritmos","software","datos"],
  "INGENIERIA SANITARIA":["agua","ambiente","salud","infraestructura"],
  "INGENIERIA DE HIGIENE Y SEGURIDAD INDUSTRIAL":["seguridad","salud","industria","gestion"],
  "INGENIERIA AMBIENTAL":["ambiente","sostenibilidad","territorio","quimica"],
  "INGENIERIA CIVIL":["infraestructura","construccion","estructuras","territorio"],
  "INGENIERIA ECONOMICA":["economia","gestion","datos","optimizacion"],
  "INGENIERIA ESTADISTICA":["datos","matematica","analisis","algoritmos"],
  "INGENIERIA ELECTRICA":["energia","hardware","electronica","tecnologia"],
  "INGENIERIA ELECTRONICA":["hardware","electronica","programacion","tecnologia"],
  "INGENIERIA DE TELECOMUNICACIONES":["redes","telecom","hardware","tecnologia"],
  "INGENIERIA DE CIBERSEGURIDAD":["seguridad","redes","computacion","software"],
  "INGENIERIA BIOMEDICA":["salud","hardware","electronica","tecnologia"],
  "INGENIERIA GEOLOGICA":["territorio","recursos","ciencias","ambiente"],
  "INGENIERIA METALURGICA":["materiales","quimica","industria","recursos"],
  "INGENIERIA DE MINAS":["recursos","territorio","industria","geologia"],
  "INGENIERIA INDUSTRIAL":["industria","gestion","optimizacion","datos"],
  "INGENIERIA DE SISTEMAS":["sistemas","software","gestion","computacion"],
  "INGENIERIA DE SOFTWARE":["software","programacion","algoritmos","computacion"],
  "INGENIERIA DE INTELIGENCIA ARTIFICIAL":["ia","algoritmos","programacion","matematica","datos"],
  "INGENIERIA MECANICA":["mecanica","diseno","maquinas","industria"],
  "INGENIERIA MECANICA ELECTRICA":["mecanica","energia","electrica","hardware"],
  "INGENIERIA NAVAL":["mecanica","diseno","maritimo","infraestructura"],
  "INGENIERIA MECATRONICA":["mecanica","hardware","electronica","programacion"],
  "INGENIERIA AEROESPACIAL":["aeroespacial","mecanica","fisica","matematica"],
  "INGENIERIA DE PETROLEO Y GAS NATURAL":["energia","recursos","quimica","industria"],
  "INGENIERIA PETROQUIMICA":["quimica","materiales","industria","energia"],
  "INGENIERIA QUIMICA":["quimica","materiales","industria","ciencias"],
  "INGENIERIA TEXTIL":["materiales","diseno","industria","quimica"]
};
function tagsFor(n){return CAREER_TAGS[norm(n)]||[];}
function interestTags(){
  var key=el("m-interest").value;
  return key==="auto"?tagsFor(base):(INTERESTS[key]||[]);
}
function affinityFor(n){
  var wanted=interestTags(),candidate=tagsFor(n);
  if(!wanted.length||!candidate.length)return 0;
  var hits=wanted.filter(function(t){return candidate.indexOf(t)>=0;}).length;
  return Math.round(100*hits/wanted.length);
}
function clamp(v,lo,hi){return Math.max(lo,Math.min(hi,v));}
function recommendationFor(n,ex){
  var affinity=affinityFor(n),baseMin=rows[base].min[ex],candidateMin=rows[n].min[ex],feasibility=50;
  if(baseMin!=null&&candidateMin!=null&&special(base)===special(n)){
    feasibility=clamp(50+(baseMin-candidateMin)*0.25,0,100);
  }
  var vacancies=ex==="2026-2"?rows[n].vac["2026-2"]:null,vacancyScore=50;
  if(vacancies!=null)vacancyScore=clamp(25+vacancies*1.5,0,100);
  return {score:Math.round(affinity*0.55+feasibility*0.30+vacancyScore*0.15),affinity:affinity,feasibility:Math.round(feasibility),vacancies:vacancies,min:candidateMin,baseMin:baseMin,sameScale:special(base)===special(n)};
}
function recommendationCards(candidates,ex){
  if(!candidates.length)return "<p>No hay alternativas comparables con datos suficientes en "+esc(ex)+".</p>";
  return '<p class="m-rec-caveat">El índice orientativo combina afinidad temática (55 %), compatibilidad estadística de puntajes cuando la escala coincide (30 %) y vacantes oficiales disponibles (15 %). No representa probabilidad de ingreso ni reemplaza la elección personal. Si no hay vacantes oficiales para el proceso, el componente de vacantes es neutro.</p><div class="m-rec-list">'+candidates.slice(0,3).map(function(n,i){
    var r=recommendationFor(n,ex),reasons=["Afinidad temática "+r.affinity+"/100","Compatibilidad estadística "+r.feasibility+"/100"];
    if(r.vacancies!=null)reasons.push(r.vacancies+" vacantes oficiales de Examen General en 2026-2");
    else reasons.push("vacantes no disponibles para el proceso seleccionado");
    var diff=!r.sameScale?"no comparable por escala distinta":(r.min!=null&&r.baseMin!=null?(r.min-r.baseMin>0?"+":"")+(r.min-r.baseMin)+" pts frente a la carrera principal":"mínimo no disponible");
    var minText=r.min==null?"—":(r.sameScale?Math.round(r.min)+" pts":"escala distinta");
    return '<article class="m-rec-card"><div class="m-rec-head"><b>'+(i+1)+'. '+esc(title(n))+'</b><strong>Índice orientativo '+r.score+'/100</strong></div><p>'+esc(reasons.join(" · "))+'</p><small>Mínimo '+esc(ex)+': '+minText+" · Diferencia: "+esc(diff)+'</small></article>';
  }).join("")+'</div>';
}
function drawAlternatives(){
  var ex=el("m-exam").value,faculty=facultad(base);
  var all=Object.keys(rows).filter(function(n){return n!==base&&rows[n].min[ex]!=null;});
  var formal=all.filter(function(n){return facultad(n)===faculty;});
  var other=all.filter(function(n){return facultad(n)!==faculty;});
  formal.sort(function(a,b){return recommendationFor(b,ex).score-recommendationFor(a,ex).score;});
  other.sort(function(a,b){return recommendationFor(b,ex).score-recommendationFor(a,ex).score;});
  el("m-second").innerHTML='<p class="m-note">Solo se muestran carreras de '+esc(faculty)+', porque el artículo 43 del Reglamento limita las prioridades a especialidades de una misma facultad.</p>'+recommendationCards(formal,ex);
  el("m-third").innerHTML='<p class="m-note">Alternativas académicas para explorar fuera de '+esc(faculty)+'. No representan una tercera prioridad de inscripción.</p>'+recommendationCards(other,ex);
}

function save(name,text,type){
  var a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([text],{type:type}));a.download=name;
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(function(){URL.revokeObjectURL(a.href);},4000);
}
var NOTE="Puntajes sobre 1800. De 2022-1 a 2026-1 el mínimo incluye todas las modalidades; 2026-2 solo el ordinario. Arquitectura usa otra escala. Las vacantes se muestran únicamente para procesos con cuadro oficial verificado. Datos de puntajes: unimauro/uni-admision-stats. Sin afiliación con la UNI.";
function csv(){
  var head=["Carrera","Facultad"].concat(
    exams.map(function(x){return "Minimo "+x;}),
    exams.map(function(x){return "Ingresantes "+x;}),
    exams.map(function(x){return "Vacantes Examen General "+x;}),
    ["Proyeccion siguiente proceso","Rango inferior proyeccion","Rango superior proyeccion","Procesos usados","Cobertura de datos"]
  );
  var body=Object.keys(rows).sort().map(function(n){
    var values=[title(n),facultad(n)]
      .concat(exams.map(function(x){return rows[n].min[x];}))
      .concat(exams.map(function(x){return rows[n].ing[x];}))
      .concat(exams.map(function(x){return rows[n].vac[x];}));
    var forecast=forecastFor(n);
    values.push(
      forecast&&!forecast.insufficient?Math.round(forecast.projected):null,
      forecast&&!forecast.insufficient?Math.round(forecast.lower):null,
      forecast&&!forecast.insufficient?Math.round(forecast.upper):null,
      forecast&&!forecast.insufficient?forecast.n:null,
      forecast&&!forecast.insufficient?forecast.coverage:null
    );
    return values;
  });
  var q=function(v){return '"'+(v==null?"":String(v).replace(/"/g,'""'))+'"';};
  save("comparativa-uni.csv","\ufeff"+[head].concat(body,[[NOTE]]).map(function(r){return r.map(q).join(",");}).join("\r\n"),"text/csv");
}
function report(){
  var ex=el("m-exam").value;
  var names=selectedNames();
  var table=names.map(function(n){
    var d=rows[n],s=status(n,ex);
    return "<tr><td>"+esc(title(n))+"</td><td>"+esc(facultad(n))+"</td><td>"+(d.min[ex]==null?"—":d.min[ex])+"</td><td>"+(d.ing[ex]==null?"—":d.ing[ex])+"</td><td>"+(d.vac[ex]==null?"—":d.vac[ex])+"</td><td>"+(n===base?"Carrera base":esc(s[1]))+"</td></tr>";
  }).join("");
  var minSvg=el("m-chart-min").querySelector("svg");
  var ingSvg=el("m-chart-ing").querySelector("svg");
  var legendHtml=el("m-legend").innerHTML;
  var forecastHtml=el("m-forecast").innerHTML;
  var targetsHtml=el("m-targets").innerHTML;
  var secondHtml=el("m-second").innerHTML;
  var thirdHtml=el("m-third").innerHTML;
  var incomeData=incomeCandidates();
  var incomeHtml=incomeData.ranked.slice(0,10).map(function(x,i){return "<tr><td>"+(i+1)+"</td><td>"+esc(title(x.name))+"</td><td>"+(x.score==null?"—":x.score+"/100")+"</td><td>"+Math.round(x.median)+"</td><td>"+(x.vacancies==null?"No disponible":x.vacancies)+"</td><td>"+(x.mad==null?"—":Math.round(x.mad))+"</td></tr>";}).join("");
  var minHtml=minSvg?minSvg.outerHTML:"<p>No hay puntajes comparables disponibles.</p>";
  var ingHtml=ingSvg?ingSvg.outerHTML:"<p>No hay datos de ingresantes disponibles.</p>";
  var vacHtml=el("m-chart-vac").innerHTML||"<p>No hay vacantes verificadas para este proceso.</p>";
  var page='<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Informe UNI - '+esc(title(base))+'</title><style>'+
    '@page{size:A4 portrait;margin:13mm}*{box-sizing:border-box}body{font:12px/1.45 Arial,sans-serif;color:#172333;margin:0;background:#fff}h1{font-size:25px;margin:0;color:#14365c}h2{font-size:16px;margin:16px 0 7px;color:#14365c;break-after:avoid}h3{font-size:14px;margin:10px 0 6px}.muted{color:#59697b}.head{border-bottom:3px solid #7d1c35;padding-bottom:12px}.kpis{display:flex;gap:10px;margin:14px 0}.kpi{border:1px solid #d9e0e8;border-radius:8px;padding:9px 12px;min-width:145px}.kpi b{display:block;font-size:18px}.method{border:1px solid #d9e0e8;border-left:4px solid #7d1c35;border-radius:6px;padding:9px 12px;margin:12px 0;background:#f8fafc;break-inside:avoid}.method h2{margin:0 0 5px}.method p{margin:4px 0}.chart-grid{display:grid;grid-template-columns:1fr;gap:12px}.chart{border:1px solid #d9e0e8;border-radius:8px;padding:10px;break-inside:avoid;overflow:hidden}.chart svg{width:100%;height:auto;max-height:105mm}.chart svg text{font-size:12px;fill:#5d6875}.chart svg .m-grid{stroke:#dce3eb;stroke-width:1}.m-legend{display:flex;flex-wrap:wrap;gap:7px 13px;margin:5px 0 10px}.m-legend-item{display:inline-flex;align-items:center;gap:6px;font-size:10px;color:#465466}.m-legend-item i{display:inline-block;width:9px;height:9px;border-radius:50%}.m-vac-row{margin:8px 0}.m-vac-head{display:flex;justify-content:space-between;gap:10px;font-size:11px;margin-bottom:4px}.m-vac-track{height:10px;background:#e6eaf0;border-radius:20px;overflow:hidden}.m-vac-track span{display:block;height:100%;border-radius:20px}.m-target-summary{font-size:12px}.m-target-list{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.m-target-row{border:1px solid #d9e0e8;border-radius:7px;padding:8px}.m-target-head{display:flex;justify-content:space-between;gap:8px;font-size:10px}.m-target-track{height:9px;background:#e6eaf0;border-radius:20px;overflow:hidden;margin:7px 0}.m-target-track span{display:block;height:100%;background:#2a78d6;border-radius:20px}.m-table-scroll{overflow:visible}.m-forecast-table{min-width:0;font-size:9px}.m-rec-list{display:grid;gap:7px}.m-rec-card{border:1px solid #d9e0e8;border-radius:7px;padding:8px;margin:6px 0}.m-rec-head{display:flex;justify-content:space-between;gap:10px;font-size:11px}.m-rec-head strong{color:#245fa4}.m-rec-card p,.m-rec-card small{font-size:10px;color:#536273}table{border-collapse:collapse;width:100%;margin:8px 0 14px;font-size:11px}th,td{border:1px solid #cbd3dc;padding:6px;text-align:left}th{background:#edf2f7}tr{break-inside:avoid}thead{display:table-header-group}.chart-grid,.chart,.method,.kpi{break-inside:avoid}.note{font-size:10px;color:#536273;border-top:1px solid #d9e0e8;padding-top:8px}.toolbar{margin:0 0 14px;padding:10px;background:#eef3f8;border-radius:8px;display:flex;justify-content:space-between;align-items:center;gap:10px}.toolbar button{border:0;border-radius:7px;background:#14365c;color:#fff;padding:9px 14px;font-weight:700}@media print{.toolbar{display:none}.chart,.kpi,tr,.method{break-inside:avoid}h2,h3{break-after:avoid}table{page-break-inside:auto}thead{display:table-header-group}a{color:inherit;text-decoration:none}}'+
    '</style></head><body><div class="toolbar"><span>Para guardar el informe, selecciona <b>Guardar como PDF</b> en el destino de impresión.</span><button onclick="window.print()">Guardar como PDF</button></div>'+
    '<header class="head"><h1>Mi ruta UNI · Informe comparativo</h1><div class="muted">Carrera principal: <b>'+esc(title(base))+'</b> · Proceso seleccionado: <b>'+esc(ex)+'</b> · Generado: '+new Date().toLocaleDateString("es-PE")+'</div></header>'+
    '<div class="kpis"><div class="kpi"><span class="muted">Carreras comparadas</span><b>'+names.length+'</b></div><div class="kpi"><span class="muted">Procesos históricos</span><b>'+exams.length+'</b></div><div class="kpi"><span class="muted">Vacantes oficiales disponibles</span><b>'+Object.keys(rows).filter(function(n){return rows[n].vac[ex]!=null;}).length+'</b></div></div>'+
    '<section class="method"><h2>Cómo leer este informe</h2><p><b>Dato histórico:</b> un guion indica que no hay un dato incorporado y verificado; no equivale a cero.</p><p><b>Vacantes:</b> solo se muestran cuando hay una fuente oficial disponible para el proceso seleccionado. No se extrapolan entre convocatorias.</p><p><b>Proyección:</b> orientación basada en variaciones históricas, no una probabilidad de ingreso ni un puntaje garantizado. Las convocatorias pueden no ser directamente comparables.</p><p><b>Recomendaciones:</b> apoyo exploratorio, no reemplaza la normativa oficial de admisión.</p></section>'+
    '<h2>Resumen del proceso seleccionado</h2><table><tr><th>Carrera</th><th>Facultad</th><th>Puntaje mínimo</th><th>Ingresantes</th><th>Vacantes Examen General</th><th>Comparación</th></tr>'+table+'</table>'+
    '<div class="chart-grid"><section class="chart"><h2>Evolución del puntaje mínimo</h2><div class="m-legend">'+legendHtml+'</div>'+minHtml+'</section><section class="chart"><h2>Ingresantes por proceso</h2><div class="m-legend">'+legendHtml+'</div>'+ingHtml+'</section></div>'+
    '<section class="chart" style="margin-top:14px"><h2>Vacantes del Examen General</h2>'+vacHtml+'</section><section class="chart" style="margin-top:14px"><h2>Proyección del siguiente proceso comparable</h2><p>'+esc(el("m-forecast-note").textContent)+'</p>'+forecastHtml+'</section><section class="chart" style="margin-top:14px"><h2>Objetivo personalizado por prueba</h2>'+targetsHtml+'</section>'+
    '<section class="chart" style="margin-top:14px"><h2>Tu Ingreso · ranking sin afinidad personal</h2><p>Índice comparativo, no probabilidad real de ingreso. Ordenado por mediana de mínimos históricos, estabilidad y vacantes oficiales verificadas cuando existen.</p><table><thead><tr><th>#</th><th>Carrera</th><th>Índice</th><th>Mediana mínimo</th><th>Vacantes oficiales</th><th>MAD</th></tr></thead><tbody>'+incomeHtml+'</tbody></table><p>Los puntajes históricos pueden mezclar modalidades; Arquitectura se excluye por usar otra escala.</p></section><section class="chart" style="margin-top:14px"><h2>Segunda prioridad formal</h2>'+secondHtml+'</section><section class="chart" style="margin-top:14px"><h2>Plan C · alternativa académica</h2>'+thirdHtml+'</section>'+
    '<p class="note">'+esc(NOTE)+'<br>Vacantes 2026-2: <a href="https://admision.uni.edu.pe/wp-content/uploads/2026/06/CUADRO-VACANTES-2026-2.pdf">Cuadro oficial de Vacantes UNI 2026-2</a>. Las vacantes de otros procesos no se muestran porque no se ha incorporado un cuadro oficial verificable.<br>Reglamento de Admisión (art. 43): <a href="https://cdnuni.uni.edu.pe/dn/laravel/storage/app/archivos_dn/R.R.%20N%C2%B01993-2025-UNI-DN.pdf">documento oficial</a>. El Plan C no es una tercera prioridad formal.<br>Proyecto independiente, sin afiliación con la UNI.</p>'+
    '<script>window.onload=function(){setTimeout(function(){try{window.focus();window.print();}catch(e){}},500)};<\/script></body></html>';
  var win=window.open("","_blank");
  if(!win){
    alert("El navegador bloqueó la ventana del informe. Permite ventanas emergentes para generar el PDF.");
    return;
  }
  win.document.open();win.document.write(page);win.document.close();
}
function init(){
  el("m-base").innerHTML=options(base);
  el("m-exam").innerHTML=exams.slice().reverse().map(function(x){
    return '<option value="'+esc(x)+'">'+esc(x)+"</option>";
  }).join("");
  el("m-base").value=base;
  el("m-base").addEventListener("change",function(){
    base=this.value;
    picks=picks.filter(function(n){return n!==base;});
    drawPickOptions();drawList();drawDetail();drawIncome();
  });
  el("m-exam").addEventListener("change",function(){drawList();drawDetail();});
  el("m-income-window").addEventListener("change",drawIncome);
  el("m-income-vac").addEventListener("change",drawIncome);
  el("m-income-report").addEventListener("click",printIncomeReport);
  el("m-filter").addEventListener("input",drawPickOptions);
  el("m-interest").addEventListener("change",drawAlternatives);
  el("m-csv").addEventListener("click",csv);
  el("m-report").addEventListener("click",report);
  ["m-score-aa","m-score-math","m-score-fq"].forEach(function(id){
    var input=el(id),key="mi-ruta-uni-"+id;
    try{var saved=localStorage.getItem(key);if(saved!==null)input.value=saved;}catch(e){}
    input.addEventListener("input",function(){
      try{localStorage.setItem(key,input.value);}catch(e){}
      drawTargets();
    });
  });
  drawPickOptions();drawList();drawDetail();drawIncome();
}
fetch("data/stats.json",{cache:"no-store"})
  .then(function(r){if(!r.ok)throw new Error("No se pudieron cargar las estadísticas");return r.json();})
  .then(function(s){
    return fetch("data/vacantes.json",{cache:"no-store"})
      .then(function(r){return r.ok?r.json():{};})
      .catch(function(){return {};})
      .then(function(v){load(s,v);init();});
  })
  .catch(function(e){el("m-list").textContent="No se pudieron cargar los datos: "+e.message;});
})();