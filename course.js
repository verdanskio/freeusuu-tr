'use strict';
const $=s=>document.querySelector(s),app=$('#app'),testing=location.search==='?test',saved=(()=>{try{return JSON.parse(localStorage.getItem('taalstudio-course-tr')||'{}')}catch{return {}}})();
function syncResume(){
 if(testing||!document.querySelector('#list'))return;
 try{
  const fresh=JSON.parse(localStorage.getItem('taalstudio-course-tr'));
  if(!fresh||!Number.isInteger(fresh.last)||!lessons[fresh.last]||JSON.stringify(fresh)===JSON.stringify(saved))return;
  for(const k of Object.keys(saved))delete saved[k];
  Object.assign(saved,fresh);li=saved.last;level=lessons[li].level;ch=lessons[li].chapter;showList();
 }catch{}
}
window.addEventListener('pageshow',syncResume);
window.addEventListener('storage',e=>{if(e.key==='taalstudio-course-tr')syncResume()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)syncResume()});
if(!testing&&saved.last===0&&!saved.resumeVersion){
 const active=lessons.findLastIndex((l,i)=>saved[i]&&!saved[i].finished&&saved[i].pos>0&&saved[i].pos<l.tasks.length);
 if(active>0&&!saved[0]?.pos){saved.last=active;saved.resumeVersion=1;save()}
}
window.report=s=>{document.body.innerText=s;document.title='Test klaar'};let li=saved.last||0,idx=0,ch=lessons[li].chapter,search='',audio=new Audio(),done=false,answer=null,solution='',activeField,autoTest=false;
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const fmt=s=>esc(s).replace(/&lt;(\/?(?:i|b|u)|br\s*\/?)&gt;/gi,'<$1>').replace(/\n/g,'<br>').replace(/\[([kh])\](.*?)\[\/\1\]/gs,(_,k,t)=>'<b>'+t.split('|')[0].trim()+'</b>');
const d=k=>D[k]||{},raw=(k,l='en')=>d(k)[l]||d(k)[l==='en'?'ru':'en']||'',tx=(k,l)=>fmt(raw(k,l)),ru=k=>tx(k,'ru');
const plain=s=>String(s||'').replace(/<[^>]+>|\[\/?[kh]\]/gi,'').trim(),norm=s=>plain(s).normalize('NFC').toLowerCase().replace(/ё/g,'е').replace(/[\u0301.,!?:;«»"“”]/g,'').replace(/\s+/g,' ').trim();
const mix=a=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const gaps=/\[k\]([\s\S]*?)\[\/k\]/gi;
const btn=(label,fn,cls='',p=null)=>{const b=document.createElement('button');b.innerHTML=label;b.className=cls;b.onclick=fn;if(p)p.append(b);return b};
const state=i=>saved[i]??={pos:0,results:{},notes:{}};
function save(){if(!testing)try{localStorage.setItem('taalstudio-course-tr',JSON.stringify(saved))}catch{$('#count').textContent='Opslaan geblokkeerd'}}
function stop(){audio.pause();document.querySelectorAll('video').forEach(v=>v.pause())}
function update(){ $('#count').innerHTML='<span class="dot"></span> ✓ &nbsp; · &nbsp; '+lessons.filter((l,i)=>saved[i]?.finished).length+' / '+lessons.length+' afgerond'}
let level=lessons[li].level, tips=false;
function showList(){
 stop();update();window.scrollTo(0,0);
 app.innerHTML='<div class="layout"><aside><input type="search" class="search" placeholder="Zoek in alle niveaus" aria-label="Zoek in alle niveaus"><div class="levels"></div><div class="tag">Hoofdstukken</div><div id="chapters"></div></aside><section id="list"></section></div>';
 const inp=$('.search');inp.value=search;inp.oninput=()=>{search=inp.value;list()};
 for(const v of new Set(lessons.map(l=>l.level)))btn(v,()=>{level=v;ch=lessons.find(l=>l.level===v).chapter;search='';tips=false;showList()},level===v&&!tips?'active':'',$('.levels'));
 for(const n of new Set(lessons.filter(l=>l.level===level).map(l=>l.chapter))){
 let group=lessons.filter(l=>l.level===level&&l.chapter===n),nd=group.filter(l=>saved[lessons.indexOf(l)]?.finished).length;
 let el=btn('Hoofdstuk '+n+'<span>'+nd+'/'+group.length+'</span>',()=>{ch=n;search='';tips=false;inp.value='';showList()},'', $('#chapters'));el.dataset.ch=n}
 list();$('aside #chapters .active')?.scrollIntoView({block:'nearest'});
}
function list(){
 $('#tips').classList.toggle('selected',tips);
 document.querySelectorAll('#chapters button').forEach(b=>b.classList.toggle('active',!search&&!tips&&+b.dataset.ch===ch));
 const s=$('#list'),resume=saved.last??0,l=lessons[resume],find=search.trim().toLowerCase();
 s.innerHTML='<div class="banner"><div><div class="tag">'+(saved.last==null?'Start hier':'Laatst geopend')+' &nbsp; / &nbsp; '+l.level+' · Les '+(resume+1)+(saved.last==null?'':' · Oefening '+((saved[resume]?.pos??0)+1)+' / '+l.tasks.length)+'</div><h2>'+esc(l.name)+'</h2><p>'+fmt(l.desc)+'</p></div></div><div class="line"><h2>'+(tips?'Uitleg en grammatica':find?'Zoekresultaten':level+' · Hoofdstuk '+ch)+'</h2><small id="hits"></small></div>';
 btn(saved.last==null?'Begin →':'Verder →',()=>openLesson(resume,saved[resume]?.pos??0),'',$('.banner'));
 let n=0;
 lessons.forEach((l,i)=>{
 const text=(l.level+' '+(i+1)+' '+l.name+' '+l.desc).toLowerCase();
 if(tips){
 l.tasks.forEach((q,j)=>{if(!q.kind.startsWith('tip'))return;
 if(find&&!(text+' '+raw(q.instructions)+' '+raw(q.text)).toLowerCase().includes(find))return;
 btn('<span class="tile">'+l.level+'</span><span class="title"><span class="tag">Les '+(i+1)+' · '+esc(l.name)+'</span><br><b>'+tx(q.instructions,'en')+'</b><small>'+esc(plain(raw(q.text)).slice(0,110))+'…</small></span><span>›</span>',()=>openLesson(i,j),'lesson',s);n++});return}
 if(find?!text.includes(find):l.chapter!==ch||l.level!==level)return;
 const st=saved[i],img=l.pic||l.tasks.flatMap(q=>[q.entity,q.solution,q.sentence,q.question]).map(k=>d(k).i).find(Boolean);
 const pic=img?'<img loading="lazy" alt="" src="'+img+'">':'<div class="tile">'+l.level+'</div>';
 btn(pic+'<span class="title"><span class="tag">'+l.level+' · Les '+(i+1)+' · '+l.tasks.length+' oefeningen</span><br><b>'+esc(l.name)+'</b><small>'+fmt(l.desc)+'</small></span><span class="status '+(st?.finished?'complete':'')+'">'+(st?.finished?'✓ Klaar':st?.pos?'Verder':'Start')+' ›</span>',()=>openLesson(i),'lesson',s);n++});
 $('#hits').textContent=n+(tips?' uitlegkaarten':n===1?' les':' lessen');
 if(!n)s.insertAdjacentHTML('beforeend','<p class="note">Geen resultaat. Probeer een lesnummer of een Engelse titel.</p>')
}
$('#home').onclick=()=>{search='';tips=false;showList()};
$('#tips').onclick=()=>{search='';tips=true;showList()};
function openLesson(i,j){li=i;level=lessons[i].level;ch=lessons[i].chapter;saved.last=i;idx=j??(state(i).finished?0:state(i).pos);save();render()}

const snd=k=>d(k).a?'<button type="button" class="play" data-sound="'+d(k).a+'">▶ Luister</button>':'';
function media(k,mode='all'){
 const {a,i,v}=d(k);if((mode==='none'&&!v)||testing)return '';
 const visual=mode!=='audio',sound=mode!=='image';
 const h=(v?'<video controls preload="metadata" playsinline src="'+v+'" '+(i?'poster="'+i+'"':'')+'></video>':i&&visual?'<img alt="" src="'+i+'">':'')+(a&&sound?snd(k):'');
 return h?'<div class="media">'+h+'</div>':''
}
document.addEventListener('click',e=>{let b=e.target.closest('[data-sound]');if(!b)return;stop();audio.src=b.dataset.sound;audio.play().catch(()=>{b.textContent='Audio niet beschikbaar'})});
const labels={'23i':'Waar of niet waar','23':'Waar of niet waar',multipleChoiceQuestion:'Meerkeuze',tip:'Uitleg',tip_table:'Overzicht',singleEntity:'Woordkaart',speech_rec:'Uitspraak',writing:'Schrijven',matchUpEntity:'Combineren','28':'Woorden kiezen','24':'Zinsvolgorde',dialogue:'Dialoog',review_34:'Dialoog aanvullen',comprehension_text:'Lezen',comprehension_video:'Kijken en luisteren','fill-gap-typing':'Spellen'};
function render(){
 stop();update();done=false;answer=null;solution='';activeField=null;
 const l=lessons[li],q=l.tasks[idx],k=q.kind,st=state(li);st.pos=idx;saved.last=li;saved.resumeVersion=1;save();
 app.innerHTML='<div class="stage"><div class="line"><div><div class="tag">'+l.level+' · Hoofdstuk '+ch+' &nbsp; / &nbsp; Les '+(li+1)+'</div><h2>'+esc(l.name)+'</h2></div><small>'+(idx+1)+' / '+l.tasks.length+'</small></div><div class="progress" style="margin-top:13px"><div style="width:'+100*(idx+1)/l.tasks.length+'%"></div></div><section class="panel"><div class="tag">'+(labels[k]||'Vul aan')+'</div><h1>'+tx(q.instructions,'en')+'</h1><div id="body"></div></section><div id="msg" aria-live="polite"></div><footer><div class="row"><button id="back">‹ Vorige</button><button id="skip">Overslaan</button></div><button id="go" class="primary">Volgende →</button></footer></div>';
 const body=$('#body'),go=$('#go'),add=(h,cls='')=>{let el=document.createElement('div');el.className=cls;el.innerHTML=h;body.append(el);return el};
 const choice=(items,correct)=>{
 let p=add('','opts'),picked;go.disabled=true;
 for(let option of mix(items)){let b=btn(option.label,()=>{p.querySelectorAll('button').forEach(x=>x.classList.remove('selected'));b.classList.add('selected');picked=option;go.disabled=false},'',p);b.dataset.good=option.ok?'yes':'no'}
 answer=()=>!!picked?.ok;solution=correct
 };
 function insertKeys(){
 let pad=add('<summary>Toetsenbord</summary><div class="keys"></div>');pad.outerHTML='<details>'+pad.innerHTML+'</details>';
 let keys=$('.keys');for(let c of [...'abcçdefgğhıijklmnoöprsştuüvyz','Spatie','⌫'])btn(c,()=>{let f=activeField||body.querySelector('input,textarea');if(!f||done)return;let a=f.selectionStart,b=f.selectionEnd;f.setRangeText(c==='⌫'?'':c==='Spatie'?' ':c,c==='⌫'&&a===b?Math.max(0,a-1):a,b,'end');f.focus();f.dispatchEvent(new Event('input',{bubbles:true}))},'',keys)
 }
 if(k==='singleEntity'||k==='speech_rec'||k.startsWith('comprehension')){
 let key=q.entity||q.question;add(media(key)+'<div class="phrase">'+ru(key)+'</div>'+(d(key).p?'<p>'+fmt(d(key).p)+'</p>':'')+(d(key).en&&d(key).ru&&d(key).en!==d(key).ru?'<details><summary>Vertaling tonen</summary><p>'+tx(key)+'</p></details>':''),k==='comprehension_text'?'':'center');
 if(k==='speech_rec')add('Luister, spreek hardop na en vergelijk zelf. Je stem wordt niet opgenomen.','note')
 }else if(k==='tip'||k==='tip_table'){
 add(tx(q.text));if(k==='tip_table')add('<table>'+q.examples.map(row=>'<tr>'+row.map(z=>'<td>'+tx(z)+' '+snd(z)+'</td>').join('')+'</tr>').join('')+'</table>');
 else for(let z of q.examples)add(tx(z)+' '+snd(z),'quote');
 }else if(k==='writing'){
 add((q.images||[]).filter(Boolean).map(u=>'<img alt="" src="'+u+'">').join(''),'media');
 let area=add('<textarea rows="4" placeholder="Schrijf hier je antwoord…"></textarea>').firstChild;area.value=st.notes[idx]||'';area.oninput=()=>{st.notes[idx]=area.value;save()};insertKeys();if(q.hint)add('<details><summary>Voorbeeld</summary>'+ru(q.hint)+'</details>');add('Je tekst blijft op deze pc. Beoordeel je antwoord zelf.','note')
 }else if(k==='23'||k==='23i'){
 add(media(q.question));if(d(q.question).ru)add(ru(q.question),'phrase');add(tx(q.title),'quote');
 choice([{label:'Waar',ok:q.answer},{label:'Niet waar',ok:!q.answer}],(q.answer?'Waar':'Niet waar')+' · '+tx(q.question))
 }else if(k==='multipleChoiceQuestion'){
 let z=q.solution,lang=q.answersDisplayLanguage==='course'?'ru':'en';
 add(media(z,q.questionMedia));let opts=[z,...q.distractors].map(v=>({label:(q.answersDisplayImage&&d(v).i&&!testing?'<img src="'+d(v).i+'" alt="">':'')+tx(v,lang),ok:v===z}));
 choice(opts,tx(z,lang))
 }else if(k==='matchUpEntity'){
 const lang=q.matchingEntitiesLanguage==='course'?'ru':'en';let left=-1,matched=new Set(),pairs=[],cols=add('<div></div><div></div>','stack');
 const a=q.entities.map((z,i)=>btn(ru(z),()=>{if(done)return;left=i;a.forEach((b,j)=>b.classList.toggle('selected',i===j))},'',cols.firstChild));
 for(let j of mix(q.entities.map((_,i)=>i))){let b=btn(tx(q.matchingEntities[j],lang),()=>{if(left<0||done)return;let i=left;left=-1;a[i].classList.remove('selected');a[i].disabled=b.disabled=true;pairs.push([i,j]);matched.add(i);a[i].innerHTML=pairs.length+'. '+a[i].innerHTML;b.innerHTML=pairs.length+'. '+b.innerHTML;go.disabled=matched.size!==a.length},'',cols.lastChild);b.dataset.pair=j}
 go.disabled=true;btn('Opnieuw koppelen',render,'',body);answer=()=>pairs.every(([i,j])=>i===j||tx(q.matchingEntities[i],lang)===tx(q.matchingEntities[j],lang));solution=q.entities.map((z,i)=>ru(z)+' → '+tx(q.matchingEntities[i],lang)).join('<br>')
 }else if(k==='28'){
 let parts=[],selected=new Set();for(let z of q.sentences){
 let p=add('','opts');for(let m of raw(z,'ru').matchAll(/\[h\]([\s\S]*?)\[\/h\]|[^\s]+?(?=\s|$|\[h\])/gi)){
 let i=parts.length;parts.push({ok:m[1]!=null,t:fmt(m[1]||m[0])});let b=btn(parts[i].t,()=>{b.classList.toggle('selected');if(selected.has(i))selected.delete(i);else selected.add(i);go.disabled=!selected.size},'',p);b.dataset.good=parts[i].ok?'yes':'no'}}
 go.disabled=true;answer=()=>parts.every((o,i)=>o.ok===selected.has(i));solution=parts.filter(o=>o.ok).map(o=>o.t).join(' · ')
 }else if(k==='dialogue'){
 for(let row of q.script)add('<b>'+tx(q.characters[row.character_id]?.name)+'</b> '+snd(row.line)+'<p>'+ru(row.line)+'</p><div class="muted">'+tx(row.line)+'</div>','quote')
 }else{
 let key=q.sentence||q.entity;
 let lines=k==='review_34'?q.script.map(r=>raw(q.characters[r.character_id]?.name)+': '+raw(r.line,'ru')):[raw(key,'ru')];
 if(key)add(media(key,k==='26a_img'||k==='27a_img'?'image':k==='26a'?'none':'all'));
 let values=[];let typing=k.startsWith('27')||k==='fill-gap-typing'||k==='review_34';
 for(let line of lines){
 let h='',last=0;
 for(let m of line.matchAll(gaps)){let v=m[1].split('|').map(s=>plain(s));values.push(v);h+=fmt(line.slice(last,m.index))+(typing?'<input class="gap" autocomplete="off" aria-label="Invulvak '+values.length+'" size="'+Math.min(18,Math.max(5,v[0].length+1))+'">':'<span class="blank">…</span>');last=m.index+m[0].length}
 add(h+fmt(line.slice(last)),'slots')}
 solution=lines.map(fmt).join('<br>');if(key&&d(key).en)solution+='<br>'+tx(key);
 if(q.hint)add('<details><summary>Hint</summary>'+tx(q.hint)+'</details>');
 go.disabled=true;
 if(typing){
 let inputs=[...body.querySelectorAll('input')];inputs.forEach(f=>{f.onfocus=()=>activeField=f;f.oninput=()=>go.disabled=inputs.some(x=>!x.value.trim())});insertKeys();
 answer=()=>inputs.every((f,i)=>values[i].some(v=>norm(v)===norm(f.value)))
 }else{
 let bank=add('','opts'),stack=[],blanks=[...body.querySelectorAll('.blank')];
 function paint(){blanks.forEach((b,i)=>b.textContent=stack[i]?.t??'…');go.disabled=stack.length!==values.length}
 let words=values.map(v=>v[0]).concat((q.distractors||[]).map(z=>plain(raw(z,'ru'))));
 for(let t of mix(words)){let b=btn(esc(t),()=>{if(stack.length===values.length){if(values.length===1)stack.pop().b.disabled=false;else return}stack.push({t,b});b.disabled=true;paint()},'',bank);b.dataset.piece=t}
 btn('Ongedaan maken',()=>{if(stack.length)stack.pop().b.disabled=false;paint()},'',body);
 answer=()=>stack.length===values.length&&stack.every((s,i)=>values[i].includes(s.t))
 }
 if(!values.length)throw Error('Geen invulvakken '+li+' '+idx);
 }
 if(answer)go.textContent='Controleren';
 $('#back').disabled=idx===0;$('#back').onclick=()=>{idx--;render()};
 $('#skip').onclick=()=>forward();
 go.onclick=()=>{
 if(!answer||done){if(!answer)st.results[idx]=true;forward();return}
 done=true;let ok=answer();st.results[idx]=ok;if(!ok)st.finished=false;save();
 body.querySelectorAll('button:not(.play),input').forEach(b=>b.disabled=true);
 const feedback=tx(q.correctAnswer);$('#msg').className=ok?'good':'bad';$('#msg').innerHTML='<b>'+(ok?'Goed gedaan!':'Bekijk het antwoord')+'</b><div>'+solution+'</div>'+(feedback?'<p>'+feedback+'</p>':'');
 if(!ok)btn('Nog eens',render,'',$('#msg'));go.textContent='Volgende →';$('#skip').hidden=true;if(!testing)go.scrollIntoView({block:'nearest'})
 };
 if(!testing)window.scrollTo(0,0);
}
function forward(){
 stop();let l=lessons[li],st=state(li);
 if(idx<l.tasks.length-1){idx++;render();return}
 let missed=l.tasks.map((_,i)=>i).filter(i=>st.results[i]!==true);
 st.finished=!missed.length;st.pos=missed[0]??0;save();update();app.innerHTML='<div class="stage"><div class="panel center"><div class="tag">Les '+(li+1)+'</div><h1>'+esc(l.name)+'</h1><p>'+(missed.length?missed.length+' oefeningen om te herhalen':'Alle oefeningen afgerond')+'</p><div class="opts" style="justify-content:center"></div></div></div>';
 let p=$('.opts');if(missed.length)btn('Herhalen',()=>{idx=missed[0];render()},'primary',p);if(li+1<lessons.length)btn('Volgende les →',()=>openLesson(li+1),'primary',p);btn('Overzicht',showList,'',p);window.scrollTo(0,0)
}
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&!['BUTTON','TEXTAREA','SUMMARY','VIDEO'].includes(e.target.tagName)&&$('#go')){e.preventDefault();$('#go').click()}});

const dialog=$('#transfer');
$('#progress').onclick=()=>dialog.showModal();
$('#close').onclick=()=>dialog.close();
$('#download').onclick=()=>{
 const link=document.createElement('a');link.download='tr-progress.json';
 link.href=URL.createObjectURL(new Blob([JSON.stringify({versie:1,course:'tr',saved})],{type:'application/json'}));link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)
};
$('#upload').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return;
 try{
 if(file.size>5000000)throw Error();
 const input=JSON.parse((await file.text()).replace(/^\uFEFF/,'')),win=input.pos&&input.results,src=win?input:input.versie===1?input.saved:null;
 if(win||!src||(input.course&&input.course!=='tr'))throw Error();
 const next={last:src.last??0};
 if(!Number.isInteger(next.last)||!lessons[next.last])throw Error();
 for(let [i,l] of lessons.entries()){
 const pos=win?src.pos[i]:src[i]?.pos;if(pos==null)continue;
 const entry={pos:Number.isInteger(pos)&&pos>=0&&pos<l.tasks.length?pos:0,results:{},notes:{}};
 for(let j=0;j<l.tasks.length;j++){
 const k=i+'-'+j,ok=win?src.results[k]:src[i].results?.[j],note=win?src.notes?.[k]:src[i].notes?.[j];
 if(typeof ok==='boolean')entry.results[j]=ok;
 if(typeof note==='string')entry.notes[j]=note.slice(0,10000);
 }
 entry.finished=l.tasks.every((_,j)=>entry.results[j]===true);next[i]=entry
 }
 if(!confirm('Je huidige browservoortgang vervangen door die van '+file.name+'?'))return;
 localStorage.setItem('taalstudio-course-tr',JSON.stringify(next));location.reload()
 }catch{$('#transferError').textContent='Importeren lukt niet. Kies een geldig voortgangsbestand en controleer of je browser opslag toestaat.'}
};

async function test(){
 let n=0,problems=[];
 try{
 showList();document.querySelector('.lesson').click();
 for(let i=0;i<lessons.length;i++){
  li=i;ch=lessons[i].chapter;
  for(let j=0;j<lessons[i].tasks.length;j++){
    idx=j;let q=lessons[i].tasks[j];
    try{
     render();if(!$('#body').textContent.trim()&&!['comprehension_video','writing'].includes(q.kind)&&!$('#body').querySelector('button,input,textarea'))throw Error('empty');
     if(answer){
      if(!solution)throw Error('empty answer');
      if(['23i','23','multipleChoiceQuestion','28'].includes(q.kind)){
       let a=[...document.querySelectorAll('[data-good=yes]')];if(!a.length)throw Error('no good button');for(let b of a)b.click();
      }else if(q.kind==='matchUpEntity'){
        const left=[...document.querySelectorAll('.stack>div:first-child button')],right=[...document.querySelectorAll('.stack>div:last-child button')];
        left.forEach((b,k)=>{b.click();right.find(t=>!t.disabled&&t.dataset.pair==k).click()});
      }else{
       let a=(q.kind==='review_34'?q.script.map(r=>raw(r.line,'ru')):[raw(q.entity||q.sentence,'ru')]).flatMap(t=>[...t.matchAll(gaps)].map(m=>plain(m[1].split('|')[0])));
       if($('#body input')){
        document.querySelectorAll('#body input').forEach((e,k)=>{e.value=a[k];e.oninput()})
       }else for(let t of a){let b=[...document.querySelectorAll('[data-piece]')].find(x=>x.dataset.piece===t&&!x.disabled);if(!b)throw Error('piece '+t);b.click()}
      }
      if($('#go').disabled||!answer())throw Error('invalid correct response');
      $('#go').click();if(!done||!$('#msg.good'))throw Error('no feedback')
     }
     if(!$('#body').innerHTML.includes('undefined'))n++;else throw Error('undefined');
    }catch(e){problems.push([i+1,j+1,q.kind,String(e)])}
  }
  if(i%8===0)await new Promise(r=>setTimeout(r,1));
 }
 let result=[];
 for(let [kind,field] of [['audio','a'],['video','v'],['img','i']]){
  let el=document.createElement(kind);let src=Object.values(D).find(o=>o[field])?.[field];if(!src)continue;
  let outcome=await new Promise(resolve=>{el.onloadedmetadata=el.onload=()=>resolve('ok');el.onerror=()=>resolve('error '+(el.error?.message||''));el.src=src;setTimeout(()=>resolve('timeout'),45000)});
  result.push([kind,outcome]);if(outcome!=='ok')problems.push([kind,outcome])
 }
 window.report((problems.length?'FAIL ':'OK ')+JSON.stringify({n,result,total:problems.length,problems:problems.slice(0,20)}));
 }catch(e){window.report('FAIL '+e.stack)}
}
$('#courses').onclick=()=>$('#chooser').showModal();$('#dismiss').onclick=()=>$('#chooser').close();
for(const [id,names] of Object.entries({...{ru:['Russisch','Russian'],'tr':["Turks", "Turkish"]},...window.courseDirectory})){
 if(!/^[a-z]{2}$/.test(id))continue;
 const a=document.createElement('a');a.textContent=(id==='tr'?'✓ ':'')+names[0];a.href='https://verdanskio.github.io/freeusuu'+(id==='ru'?'':'-'+id)+'/index.html';$('#catalog').append(a);
}
const starter=document.createElement('a');starter.href='https://verdanskio.github.io/freeusuu/taalstudio.html';starter.textContent='Taalstudio · NL';$('#catalog').append(starter);
if(testing)test();else showList();

