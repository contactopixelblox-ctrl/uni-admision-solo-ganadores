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
  el("m-second").innerHTML=second();
}
function second(){
  var f=facultad(base);
  var list=Object.keys(rows).filter(function(n){return n!==base&&facultad(n)===f;});
  if(!list.length)return "<p>No hay otra carrera de "+esc(f)+" en los datos.</p>";
  return "<p>La segunda opción formal debe respetar el reglamento y pertenecer a la misma facultad ("+esc(f)+"). Carreras de la facultad disponibles en este conjunto de datos:</p><ul>"+list.map(function(n){
    var v=rows[n].min["2026-2"],vac=rows[n].vac["2026-2"];
    return "<li>"+esc(title(n))+(v==null?"":" — mínimo 2026-2: "+v)+(vac==null?"":" · "+vac+" vacantes de Examen General")+"</li>";
  }).join("")+"</ul>";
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
    exams.map(function(x){return "Vacantes Examen General "+x;})
  );
  var body=Object.keys(rows).sort().map(function(n){
    return [title(n),facultad(n)]
      .concat(exams.map(function(x){return rows[n].min[x];}))
      .concat(exams.map(function(x){return rows[n].ing[x];}))
      .concat(exams.map(function(x){return rows[n].vac[x];}));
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
  var h='<tr><th>Carrera</th><th>Facultad</th><th>Mínimo</th><th>Ingresantes</th><th>Vacantes Examen General</th><th>Comparación</th></tr>'+table;
  var note=esc(NOTE);
  save("informe-uni.html",'<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Informe de comparación UNI</title><style>body{font:14px/1.5 system-ui,sans-serif;margin:24px;color:#182234}table{border-collapse:collapse;width:100%;margin:12px 0}td,th{border:1px solid #bbb;padding:7px;text-align:left}th{background:#eef2f7}h1{color:#12365a}</style><h1>Informe comparativo UNI</h1><h2>Carrera base: '+esc(title(base))+'</h2><p>Proceso seleccionado: '+esc(ex)+'</p><table>'+h+'</table><p>'+note+'</p></html>','text/html');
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
    drawPickOptions();drawList();drawDetail();
  });
  el("m-exam").addEventListener("change",function(){drawList();drawDetail();});
  el("m-filter").addEventListener("input",drawPickOptions);
  el("m-csv").addEventListener("click",csv);
  el("m-report").addEventListener("click",report);
  drawPickOptions();drawList();drawDetail();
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