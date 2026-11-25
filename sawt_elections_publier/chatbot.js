/* Assistant Sawt : appelle api/chat si un serveur est disponible, sinon répond par règles sur data.js / projection.js (aucune clé API dans ce fichier). */
(function(){
const D=ELECTORAL_DATA, P=(typeof PROJECTION!=='undefined')?PROJECTION:null;
const lang=()=>(typeof currentLang!=='undefined'?currentLang:'fr');
const M={
fr:{src:y=>`Source : data.js, ${y}`,proj:'(donnée projetée)',nodata:"Je n'ai pas cette donnée.",
 seats:(p,y,n,tot)=>`${p} : ${n} sièges en ${y} (sur ${tot} sièges).`,lead:(p,y,n)=>`Parti en tête en sièges en ${y} : ${p} (${n} sièges).`,
 part:(y,v)=>`Participation en ${y} : ${v} %.`,cmp:(a,b)=>`Comparaison ${a} → ${b}`,diff:(d)=>`Écart de participation : ${d>0?'+':''}${d.toFixed(1)} pts.`,
 refuse:"Je ne recommande aucun vote ni aucun parti. Je peux comparer les résultats passés ou expliquer le scrutin.",
 projA:(p,pr,l,h,y)=>`Projection indicative (${y}) : ${p} a la plus forte probabilité estimée d'arriver en tête (≈ ${pr} %), avec une part de voix entre ${l} % et ${h} % (intervalle 80 %).`,
 lim:"Ce n'est pas une prévision : seulement 3 scrutins d'entraînement (2011, 2016, 2021), pas de backtest solide, règles et alliances non modélisées. Test sur 2026 : le modèle s'est trompé (PAM en tête, retour du PJD).",
 psrc:"Source : projection.js (tendance linéaire sur data.js, 2011-2021)",help:"Essayez : « sièges 2021 PAM », « participation 2016 », « comparer 2016 et 2021 », « scrutin », « projection »."},
ar:{src:y=>`المصدر: data.js، ${y}`,proj:'(معطى متوقع)',nodata:'ليست لدي هذه المعطيات.',
 seats:(p,y,n,tot)=>`${p}: ${n} مقعداً سنة ${y} (من ${tot} مقعداً).`,lead:(p,y,n)=>`الحزب المتصدر في المقاعد سنة ${y}: ${p} (${n} مقعداً).`,
 part:(y,v)=>`نسبة المشاركة سنة ${y}: ${v}٪.`,cmp:(a,b)=>`مقارنة ${a} ← ${b}`,diff:(d)=>`فارق المشاركة: ${d>0?'+':''}${d.toFixed(1)} نقطة.`,
 refuse:'لا أوصي بالتصويت لأي حزب. يمكنني مقارنة النتائج السابقة أو شرح نمط الاقتراع.',
 projA:(p,pr,l,h,y)=>`توقع إرشادي (${y}): ${p} له أعلى احتمال مقدّر للتصدر (≈ ${pr}٪) بنسبة أصوات بين ${l}٪ و${h}٪ (مجال 80٪).`,
 lim:'هذا ليس تنبؤاً: ثلاثة اقتراعات فقط للتدريب (2011 و2016 و2021)، دون اختبار رجعي متين، والقواعد والتحالفات غير مدرجة. اختبار 2026: أخطأ النموذج (تصدّر الأصالة والمعاصرة وعودة العدالة والتنمية).',
 psrc:'المصدر: projection.js (اتجاه خطي انطلاقاً من data.js، 2011-2021)',help:'جرّب: «مقاعد 2021»، «المشاركة 2016»، «قارن 2016 و2021»، «الاقتراع»، «التوقع».'}};
const m=(k,...a)=>{const v=(M[lang()]||M.fr)[k]||M.fr[k];return typeof v==='function'?v(...a):v;};
const YEARS=['2011','2016','2021','2026'];
const norm=s=>String(s).toLowerCase().replace(/[٠-٩]/g,c=>'٠١٢٣٤٥٦٧٨٩'.indexOf(c));
const yearsIn=q=>[...norm(q).matchAll(/20(11|16|21|26)/g)].map(x=>x[0]);
function partyIn(q){const t=norm(q);for(const [k,v] of Object.entries(D.partis)){if(new RegExp('(^|[^a-z])'+k.toLowerCase()+'([^a-z]|$)').test(t)||(v.name_ar&&t.includes(v.name_ar))||(v.name_fr&&t.includes(v.name_fr.toLowerCase())))return k;}return null;}
const flag=y=>(D.year_metrics[y]&&D.year_metrics[y].participation_status==='projeté')?' '+m('proj'):'';
function seats(y,p){const s=D.seats_national[y];if(!s)return null;const tot=(D.year_metrics[y]||{}).seats_total||395;
 if(p&&s[p]!=null)return m('seats',p,y,s[p],tot)+flag(y);
 const [lp,ln]=Object.entries(s).sort((a,b)=>b[1]-a[1])[0];return m('lead',lp,y,ln)+flag(y);}
function turnout(y){const v=(D.year_metrics[y]||{}).participation;return v==null?null:m('part',y,v)+flag(y);}
function compare(a,b){const ya=D.year_metrics[a],yb=D.year_metrics[b];if(!ya||!yb)return null;
 const l=[m('cmp',a,b),seats(a),seats(b)].filter(Boolean);
 if(ya.participation!=null&&yb.participation!=null)l.push(m('diff',yb.participation-ya.participation));return l.join('\n');}
function explain(){const e=D.science_insights&&D.science_insights.reforme_2021;if(!e)return null;
 const L=lang();return e['explication_apres_'+L]||e['explication_apres_'+(L==='tz'?'fr':L)]||e.explication_apres||null;}
function projection(h,p){if(!P)return null;h=h||'2031';const arr=Object.entries(P.parties).map(([k,v])=>[k,v[h]]).sort((a,b)=>b[1].p_top-a[1].p_top);
 let lines;if(p&&P.parties[p]){const v=P.parties[p][h];lines=[(lang()==='ar'?`${p} سنة ${h}: احتمال التصدر المقدّر ≈ ${Math.round(v.p_top*100)}٪، ونسبة الأصوات بين ${v.p10}٪ و${v.p90}٪.`:`${p} en ${h} : probabilité estimée d'arriver en tête ≈ ${Math.round(v.p_top*100)} %, part de voix entre ${v.p10} % et ${v.p90} %.`)];}
 else{const [k,v]=arr[0];lines=[m('projA',k,Math.round(v.p_top*100),v.p10,v.p90,h),arr.slice(1,3).map(([k2,v2])=>k2+' ≈ '+Math.round(v2.p_top*100)+(lang()==='ar'?'٪':' %')).join(' · ')];}
 return lines.join('\n')+'\n'+m('lim')+'\n'+m('psrc');}
const KB=[
[/(combien|total|nombre).*(si[eè]ge|d[eé]put)|عدد.*(مقاعد|نواب)|كم.*مقعد/,{fr:"La Chambre des représentants compte 395 sièges : 305 élus dans les circonscriptions locales et 90 sur des listes régionales réservées aux femmes (règle en vigueur depuis 2021).",ar:"يضم مجلس النواب 395 مقعداً: 305 تُنتخب في الدوائر المحلية و90 في اللوائح الجهوية المخصصة للنساء (القاعدة المعمول بها منذ 2021)."},"Lois électorales / elections.ma"],
[/majorit[eé]|198|الأغلبية/,{fr:"La majorité absolue de la Chambre est de 198 sièges sur 395. Aucun parti ne l'obtenant seul d'ordinaire, le gouvernement se forme par coalition.",ar:"الأغلبية المطلقة في مجلس النواب هي 198 مقعداً من أصل 395. ولا يحققها حزب بمفرده عادة، لذلك تتشكل الحكومة بائتلاف."},"Constitution de 2011 / elections.ma"],
[/chef du gouvernement|premier ministre|nomm|رئيس الحكومة|يعين|تعيين/,{fr:"Selon la Constitution de 2011, le Roi nomme le chef du gouvernement au sein du parti arrivé en tête aux élections. Arriver en tête ne suffit pas toujours : il faut ensuite réunir une majorité.",ar:"وفق دستور 2011، يعيّن الملك رئيس الحكومة من الحزب المتصدر للانتخابات. غير أن التصدر لا يكفي دائماً: يجب بعد ذلك تكوين أغلبية."},"Constitution de 2011"],
[/dur[eé]e|mandat|combien d'ann|مدة|ولاية/,{fr:"Les députés sont élus pour un mandat de 5 ans.",ar:"يُنتخب النواب لولاية مدتها 5 سنوات."},"Constitution de 2011"],
[/[aâ]ge pour|majeur|18 ans|سن |عمر/,{fr:"Pour voter, il faut avoir au moins 18 ans et être inscrit sur les listes électorales.",ar:"للتصويت يجب أن يبلغ الشخص 18 سنة على الأقل وأن يكون مسجلاً في اللوائح الانتخابية."},"Lois électorales"],
[/inscri|liste[s]? [eé]lectorale|تسجيل|اللوائح|أسجل/,{fr:"Pour vérifier ou demander votre inscription, utilisez le site officiel listeselectorales.ma. Les dates et procédures changent : consultez toujours elections.ma.",ar:"للتحقق من تسجيلك أو طلبه، استعمل الموقع الرسمي listeselectorales.ma. التواريخ والمساطر تتغير، فراجع دائماً elections.ma."},"Sites officiels"],
[/seuil|عتبة/,{fr:"Avant 2021, une liste devait dépasser un seuil de 3 % des suffrages exprimés. Ce seuil a été supprimé avec la réforme de 2021.",ar:"قبل 2021، كان على اللائحة تجاوز عتبة 3٪ من الأصوات المعبّر عنها. وقد أُلغيت هذه العتبة مع إصلاح 2021."},"data.js (réforme 2021)"],
[/plus fort reste|الباقي الأقوى/,{fr:"Après avoir attribué les sièges au quotient, les sièges restants vont aux listes qui ont les plus forts restes de voix.",ar:"بعد توزيع المقاعد بالقاسم، تُمنح المقاعد المتبقية للوائح ذات أكبر الباقي من الأصوات."},"Méthode du quotient"],
[/abstention|الامتناع|العزوف/,{fr:"L'abstention désigne les inscrits qui ne votent pas. Taux de participation = votants ÷ inscrits.",ar:"الامتناع هو عدم تصويت المسجلين. ونسبة المشاركة = المصوّتون ÷ المسجلون."},"Définition"],
[/gallagher|disproportion/,null,"science_insights.gallagher"],[/pedersen|volatilit|التقلب/,null,"science_insights.pedersen"],[/\bnep\b|nombre effectif|الفعلي/,null,"science_insights.nep"]];
function kb(t){for(const [re,txt,src] of KB){if(!re.test(t))continue;let b=txt&&(txt[lang()]||txt.fr);
 if(!b&&src){const o=D.science_insights&&D.science_insights[src.split('.')[1]];if(o)b=o['description_'+lang()]||o.description;}
 if(b)return b+'\n'+(lang()==='ar'?'المصدر: ':'Source : ')+src;}return null;}
function partyInfo(p){const v=D.partis[p];return v?(lang()==='ar'&&v.name_ar?v.name_ar:v.name_fr)+' ('+p+')':null;}
function answer(q){q=String(q||'').trim();const t=norm(q),ys=yearsIn(q),p=partyIn(q);let body,y=ys[0];
 if(/pour qui|voter pour|vote pour|qui voter|recommand|لمن|أصوت|صوّت|اصوت/.test(t))return m('refuse');
 if(/projection|prévi|prevoi|gagner|gagnant|prochain|probab|توقع|تنبؤ|سيفوز|يفوز|احتمال|المقبل|ⴰⵙⵜⴰⵢ/.test(t))body=projection(ys.find(a=>a==='2026'||a==='2031')||'2031',p);
 else if(/compar|vs |قارن|مقارنة|ⵎⴳⴰⵍ/.test(t)&&ys.length>=1){body=compare(ys[0],ys[1]||(ys[0]==='2021'?'2026':'2021'));y=ys.join('-');}
 else if(/particip|مشاركة|المشاركة|ⵜⴰⵎⵓⵙⵏⵉ/.test(t)&&y)body=turnout(y);
 else if(/si[eè]ge|مقعد|مقاعد|ⵉⵙⵖⵉⵡ/.test(t)&&y)body=seats(y,p);
 else if(/scrutin|quotient|réforme|reforme|explique|اقتراع|القاسم|إصلاح|شرح/.test(t)){body=explain();y='2021';}
 else if(y&&p)body=seats(y,p);else if(y)body=seats(y,null);
 else{const k=kb(t);if(k)return k;if(p&&partyInfo(p))return partyInfo(p)+'\n'+(seats('2021',p)||'');return m('help');}
 return body?body+(/projection|ⴰⵙⵜⴰⵢ|prévi|توقع/.test(t)||body.includes(m('psrc'))?'':'\n'+m('src',y||'—')):m('nodata')+'\n'+m('src',y||'—');}
const CHIPS=[['chat_q1','sièges 2021'],['chat_q2','participation 2021'],['chat_q3','comparer 2016 2021'],['chat_q4','scrutin'],['chat_q5','projection']];
const CHIPQ={ar:{chat_q1:'مقاعد 2021',chat_q2:'المشاركة 2021',chat_q3:'قارن 2016 2021',chat_q4:'الاقتراع',chat_q5:'التوقع'}};
window.SawtBot={answer};
if(typeof document==='undefined')return;
function ui(){
 const el=(h)=>{const d=document.createElement('div');d.innerHTML=h.trim();return d.firstChild;};
 const fab=el('<button id="sb-fab" aria-label="Chat"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg></button>');
 const pan=el('<div id="sb-panel" role="dialog"><div id="sb-head"><span id="sb-title"></span><button id="sb-x" aria-label="x" style="color:#fff;background:none;border:0;font-size:20px;cursor:pointer">×</button></div><div id="sb-log" aria-live="polite"></div><div id="sb-chips"></div><form id="sb-form"><input id="sb-in" autocomplete="off"><button type="submit" id="sb-send"></button></form></div>');
 document.body.append(fab,pan);const log=pan.querySelector('#sb-log'),inp=pan.querySelector('#sb-in');
 const add=(txt,c)=>{const d=document.createElement('div');d.className='sb-m '+c;d.textContent=txt;log.append(d);log.scrollTop=log.scrollHeight;};
 const hist=[];
 const ask=async q=>{add(q,'sb-u');hist.push({role:'user',content:q});const w=document.createElement('div');w.className='sb-m sb-b';w.textContent='…';log.append(w);let r=null;
  try{const x=await fetch('api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:hist.slice(-8),lang:lang()})});if(x.ok)r=(await x.json()).reply;}catch(e){}
  if(!r)r=answer(q);w.textContent=r;hist.push({role:'assistant',content:r});log.scrollTop=log.scrollHeight;};
 function labels(){pan.querySelector('#sb-title').textContent=t('chat_title');inp.placeholder=t('chat_placeholder');pan.querySelector('#sb-send').textContent=t('chat_send');
  pan.setAttribute('dir',lang()==='ar'?'rtl':'ltr');const c=pan.querySelector('#sb-chips');c.innerHTML='';
  CHIPS.forEach(([k,q])=>{const b=document.createElement('button');b.type='button';b.textContent=t(k);b.onclick=()=>ask((CHIPQ[lang()]||{})[k]||q);c.append(b);});}
 fab.onclick=()=>{pan.classList.toggle('open');if(!log.children.length)add(t('chat_hello'),'sb-b');labels();};
 pan.querySelector('#sb-x').onclick=()=>pan.classList.remove('open');
 pan.querySelector('#sb-form').onsubmit=e=>{e.preventDefault();if(inp.value.trim()){ask(inp.value);inp.value='';}};
 const sl=window.setLang;if(sl)window.setLang=function(l){sl(l);labels();};
}
window.renderProjection=function(){if(!P)return;const L=lang(),b=document.getElementById('proj-body');if(!b)return;
 const f=n=>Number(n).toLocaleString(L==='ar'?'ar-MA':'fr-FR',{maximumFractionDigits:1});
 const rows=Object.entries(P.parties).sort((a,c)=>c[1]['2031'].p_top-a[1]['2031'].p_top).map(([k,v])=>{const pi=D.partis[k]||{};
  const cell=h=>`${f(v[h].mean)} % <span class="text-slate-500">[${f(v[h].p10)}–${f(v[h].p90)}]</span>`;
  return `<tr class="border-t border-slate-200"><td class="py-2 pe-3 font-bold"><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${pi.color||'#94A3B8'}"></span> ${k}</td><td>${v.trend>0?'+':''}${f(v.trend)}</td><td>${cell('2026')}</td><td>${cell('2031')}</td><td><b>${Math.round(v['2031'].p_top*100)} %</b></td></tr>`;}).join('');
 b.innerHTML=`<table class="w-full text-sm text-start"><thead><tr class="text-slate-500 text-xs"><th class="text-start">${t('proj_party')}</th><th class="text-start">${t('proj_trend')}</th><th class="text-start">${t('proj_h1')}</th><th class="text-start">${t('proj_h2')}</th><th class="text-start">${t('proj_prob')}</th></tr></thead><tbody>${rows}</tbody></table>`;};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ui);else ui();
})();
