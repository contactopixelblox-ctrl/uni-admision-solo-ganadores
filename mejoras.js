(function(){
"use strict";
var FAC={FIIS:["DE SISTEMAS","DE SOFTWARE","DE INTELIGENCIA ARTIFICIAL","INDUSTRIAL"],FIM:["MECÁNICA","MECATRÓNICA","AEROESPACIAL","NAVAL","MECÁNICA-ELÉCTRICA"],FIC:["CIVIL"],FC:["CIENCIA DE LA COMPUTACIÓN","FÍSICA","INGENIERÍA FÍSICA","MATEMÁTICA","QUÍMICA"],FIEE:["ELÉCTRICA","ELECTRÓNICA","DE TELECOMUNICACIONES","BIOMÉDICA","DE CIBERSEGURIDAD"],FIGMM:["DE MINAS","GEOLÓGICA","METALÚRGICA"],FIQT:["QUÍMICA","TEXTIL"],FIEECS:["ECONÓMICA","ESTADÍSTICA"],FIP:["DE PETRÓLEO Y GAS NATURAL","PETROQUÍMICA"],FIA:["AMBIENTAL","SANITARIA","DE HIGIENE Y SEGURIDAD INDUSTRIAL"],FAUA:["ARQUITECTURA","URBANISMO"]};
function norm(s){return s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toUpperCase().replace(/[^A-Z]/g,"");}
function facultad(name){
  var n=norm(name);
  if(n===norm("QUÍMICA"))return "FC";
  if(n===norm("FÍSICA")||n===norm("INGENIERÍA FÍSICA"))return "FC";
  if(n===norm("INGENIERÍA QUÍMICA"))return "FIQT";
  for(var f in FAC){for(var i=0;i<FAC[f].length;i++){var x=norm(FAC[f][i]);if(n===x||n===norm("INGENIERÍA ")+x)return f;}}
  return "?";
}
function title(s){return s.toLowerCase().replace(/(^|[\s-])(\p{L})/gu,function(m,a,b){return a+b.toUpperCase();}).replace(/ (De|Y|La)(?= )/g,function(m){return m.toLowerCase();});}
function el(id){return document.getElementById(id);}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}

var exams=[],rows={},base="CIENCIA DE LA COMPUTACIÓN",pick="MATEMÁTICA";

function load(s){
  var serie=s.serie_historica.por_proceso;
  var keys=Object.keys(serie).sort().slice(-9);
  var last=s.ciclo_actual.publicaciones["resultados-concurso-admision-2026-2"];
  exams=keys.concat(["2026-2"]);
  var byNorm={};
  function row(name){var k=norm(name);if(!byNorm[k]){byNorm[k]=name;rows[name]={min:{},ing:{}};}return rows[byNorm[k]];}
  Object.keys(last.por_especialidad_ordinario).forEach(function(n){
    var d=last.por_especialidad_ordinario[n];if(!n.trim())return;
    var r=row(n);r.min["2026-2"]=Math.round(d.min);r.ing["2026-2"]=d.ingresantes;
  });
  var arq=s.ciclo_actual.publicaciones["resultados-concurso-admision-2026-2-arquitectura"];
  var ea=(arq&&(arq.por_especialidad_ordinario||arq.por_especialidad))||{};
  Object.keys(ea).forEach(function(n){var d=ea[n];if(!n.trim()||d.min==null)return;var r=row(n);r.min["2026-2"]=Math.round(d.min);r.ing["2026-2"]=d.ingresantes;});
  keys.forEach(function(x){
    var esp=serie[x].por_especialidad||{};
    Object.keys(esp).forEach(function(n){
      if(!n.trim())return;var d=esp[n],r=row(n);
      if(d.nota_min!=null)r.min[x]=Math.round(d.nota_min*90);
      r.ing[x]=d.ingresantes;
    });
  });
}
function special(n){var f=facultad(n);return norm(n)==="ARQUITECTURA";}
function status(n,ex){
  var a=rows[n].min[ex],b=rows[base].min[ex];
  if(a==null||b==null)return["na","sin dato"];
  if(special(n)||special(base))return["na","otra escala"];
  var d=a-b,t=(d>0?"+":"")+d;
  return d>30?["rojo","▲ "+t+" más difícil"]:d< -30?["verde","▼ "+t+" más fácil"]:["ambar","≈ "+t+" parecido"];
}
function options(sel){
  return Object.keys(rows).sort(function(a,b){return a.localeCompare(b,"es");}).map(function(n){
    return '<option value="'+esc(n)+'"'+(n===sel?" selected":"")+">"+esc(title(n))+"</option>";}).join("");
}
function sorted(ex){
  return Object.keys(rows).filter(function(n){return rows[n].min[ex]!=null;}).sort(function(a,b){return (special(a)-special(b))||rows[b].min[ex]-rows[a].min[ex];});
}
function drawList(){
  var ex=el("m-exam").value;
  el("m-list").innerHTML=sorted(ex).map(function(n){
    var st=status(n,ex);
    return '<li class="m-row '+st[0]+(n===base?" m-base":"")+'"><div><b>'+esc(title(n))+"</b><small>"+facultad(n)+" · "+(rows[n].ing[ex]==null?"sin dato":rows[n].ing[ex]+" ingresantes")+"</small></div><div class=\"m-num\"><b>"+rows[n].min[ex]+"</b><small>"+(n===base?"tu carrera":st[1])+"</small></div></li>";
  }).join("");
}
function svgChart(key,label){
  var names=[base,pick],W=340,H=200,L=36,B=36,T=10;
  var vals=[];names.forEach(function(n){exams.forEach(function(x){var v=rows[n][key][x];if(v!=null)vals.push(v);});});
  var lo=key==="min"?Math.min.apply(0,vals)-30:0,hi=Math.max.apply(0,vals)+(key==="min"?30:5);
  function X(i){return L+i*(W-L-16)/(exams.length-1);}
  function Y(v){return T+(H-T-B)*(1-(v-lo)/(hi-lo));}
  var out='<svg viewBox="0 0 '+W+" "+H+'" role="img" aria-label="'+label+'">';
  [0,.5,1].forEach(function(p){var v=Math.round(lo+(hi-lo)*p);out+='<line class="m-grid" x1="'+L+'" x2="'+(W-8)+'" y1="'+Y(v)+'" y2="'+Y(v)+'"/><text x="0" y="'+(Y(v)+4)+'">'+v+"</text>";});
  exams.forEach(function(x,i){out+='<text transform="translate('+X(i)+","+(H-4)+') rotate(-50)">'+x.slice(2)+"</text>";});
  names.forEach(function(n,k){
    var path="",pen="M";
    exams.forEach(function(x,i){var v=rows[n][key][x];if(v==null){pen="M";return;}path+=pen+X(i)+" "+Y(v);pen="L";out+='<circle class="m-s'+k+'" cx="'+X(i)+'" cy="'+Y(v)+'" r="3"><title>'+esc(title(n))+" "+x+": "+v+"</title></circle>";});
    out+='<path class="m-s'+k+' m-line'+'" d="'+path+'"/>';
  });
  return out+"</svg>";
}
function second(){
  var f=facultad(base);
  var l=Object.keys(rows).filter(function(n){return n!==base&&facultad(n)===f;});
  if(!l.length)return "<p>No hay otra carrera de "+f+" en los datos.</p>";
  return "<p>El reglamento permite hasta 2 especialidades de la <b>misma facultad</b> ("+f+"), si la facultad lo ofrece:</p><ul>"+l.map(function(n){var v=rows[n].min["2026-2"];return "<li>"+esc(title(n))+(v==null?"":" — mínimo 2026-2: "+v)+"</li>";}).join("")+"</ul>";
}
function drawDetail(){
  el("m-legend").innerHTML='<span class="m-k0">●</span> '+esc(title(base))+' &nbsp; <span class="m-k1">●</span> '+esc(title(pick));
  el("m-chart-min").innerHTML=svgChart("min","Puntaje mínimo por examen");
  el("m-chart-ing").innerHTML=svgChart("ing","Ingresantes por examen");
  el("m-second").innerHTML=second();
}
function save(name,text,type){
  var a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([text],{type:type}));a.download=name;
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(function(){URL.revokeObjectURL(a.href);},4000);
}
var NOTE="Puntajes sobre 1800. De 2022-1 a 2026-1 el mínimo incluye todas las modalidades; 2026-2 solo el ordinario. Arquitectura usa otra escala. Datos: unimauro/uni-admision-stats. Sin afiliación con la UNI.";
function csv(){
  var head=["Carrera","Facultad"].concat(exams.map(function(x){return "Min "+x;}),exams.map(function(x){return "Ingresantes "+x;}));
  var body=Object.keys(rows).sort().map(function(n){
    return [title(n),facultad(n)].concat(exams.map(function(x){return rows[n].min[x];}),exams.map(function(x){return rows[n].ing[x];}));
  });
  var q=function(v){return '"'+(v==null?"":String(v).replace(/"/g,'""'))+'"';};
  save("cortes-uni.csv","\ufeff"+[head].concat(body,[[NOTE]]).map(function(r){return r.map(q).join(",");}).join("\r\n"),"text/csv");
}
function report(){
  var ex=el("m-exam").value;
  var t=sorted(ex).map(function(n){return "<tr><td>"+esc(title(n))+"</td><td>"+facultad(n)+"</td><td>"+rows[n].min[ex]+"</td><td>"+(n===base?"tu carrera":status(n,ex)[1])+"</td></tr>";}).join("");
  var h=exams.map(function(x){var a=rows[base],b=rows[pick];function v(o,k){return o[k][x]==null?"—":o[k][x];}return "<tr><td>"+x+"</td><td>"+v(a,"min")+"</td><td>"+v(a,"ing")+"</td><td>"+v(b,"min")+"</td><td>"+v(b,"ing")+"</td></tr>";}).join("");
  save("informe-uni.html",'<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Informe de cortes UNI</title><style>body{font:14px/1.5 system-ui,sans-serif;margin:16px}table{border-collapse:collapse;width:100%;margin:8px 0}td,th{border:1px solid #bbb;padding:4px 6px;text-align:left}</style><h1>Informe: '+esc(title(base))+"</h1><h2>Frente a "+esc(title(pick))+"</h2><table><tr><th>Examen</th><th>Mín. tu carrera</th><th>Ingr.</th><th>Mín. comparada</th><th>Ingr.</th></tr>"+h+"</table><h2>Segunda opción</h2>"+second()+"<h2>Todas las carreras, "+ex+"</h2><table><tr><th>Carrera</th><th>Facultad</th><th>Mínimo</th><th>Comparación</th></tr>"+t+"</table><p>"+NOTE+"</p></html>","text/html");
}
function init(){
  el("m-base").innerHTML=options(base);el("m-pick").innerHTML=options(pick);
  el("m-exam").innerHTML=exams.slice().reverse().map(function(x){return "<option>"+x+"</option>";}).join("");
  el("m-base").onchange=function(){base=this.value;drawList();drawDetail();};
  el("m-pick").onchange=function(){pick=this.value;drawDetail();};
  el("m-exam").onchange=drawList;
  el("m-csv").onclick=csv;el("m-report").onclick=report;
  drawList();drawDetail();
}
fetch("data/stats.json",{cache:"no-store"}).then(function(r){return r.json();}).then(function(s){load(s);init();})
.catch(function(e){el("m-list").textContent="No se pudieron cargar los datos: "+e.message;});
})();
