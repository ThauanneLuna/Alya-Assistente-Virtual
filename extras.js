// ===== Voz configurável e tarefas/compromissos por conversa =====
(()=>{
const C=window.AlyaCore,ss=window.speechSynthesis;
const ler=(k,d)=>{try{return localStorage.getItem(k)??d}catch(e){return d}};
const por=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
let voz=ler('alya_voz',''),vel=+ler('alya_vel','1')||1,aparelho=ler('alya_voz_local','0')==='1',vol=+ler('alya_vol','1');
if(ss){const falar=ss.speak.bind(ss);
  ss.speak=u=>{const v=ss.getVoices().find(v=>v.name===voz);if(v){u.voice=v;u.lang=v.lang}u.rate=vel;if(u.volume)u.volume=vol;falar(u)};}
const original=window.speakEL;
window.speakEL=(t,my,end,b64)=>{
  if(aparelho&&ss){const u=new SpeechSynthesisUtterance(t);u.lang='pt-BR';u.onstart=()=>{if(my===tok)falandoAgora()};u.onend=u.onerror=end;window._fala=u;
    clearTimeout(endT);endT=setTimeout(end,t.length*120/vel+4000);ss.speak(u);return}
  return original(t,my,end,b64);
};
const card=document.getElementById('vozbox');
if(card){
  card.insertAdjacentHTML('beforeend','<label class="sl"><span>Volume</span><input type="range" id="x-vol" min="0" max="1" step="0.05"><b id="x-vn"></b></label><label class="sl"><span>Velocidade</span><input type="range" id="x-vel" min="0.8" max="1.4" step="0.1"><b id="x-n"></b></label><button type="button" class="pri" id="x-t">Ouvir um teste</button><p class="note" id="x-av" role="status"></p><details><summary>Voz do aparelho (grátis)</summary><div class="opt"><label for="x-ap">Usar também com a conta</label><input type="checkbox" class="sw" id="x-ap"></div><select id="x-voz" aria-label="Voz do aparelho"></select></details>');
  const q=id=>card.querySelector('#'+id),sel=q('x-voz');
  const encher=()=>{sel.textContent='';sel.add(new Option('Automática',''));
    (ss?ss.getVoices():[]).filter(v=>/^pt/i.test(v.lang)).forEach(v=>sel.add(new Option(v.name+' ('+v.lang+')',v.name)));sel.value=voz;if(sel.selectedIndex<0)sel.value=''};
  encher();ss&&ss.addEventListener?.('voiceschanged',encher);
  q('x-ap').checked=aparelho;q('x-ap').onchange=e=>{aparelho=e.target.checked;por('alya_voz_local',aparelho?'1':'0')};
  sel.onchange=()=>{voz=sel.value;por('alya_voz',voz)};
  const n=()=>q('x-n').textContent=vel.toFixed(1)+'×';q('x-vel').value=vel;n();
  q('x-vel').oninput=e=>{vel=+e.target.value;por('alya_vel',vel);n();if(au)au.playbackRate=vel};
  const nv=()=>q('x-vn').textContent=Math.round(vol*100)+'%';q('x-vol').value=vol;nv();
  q('x-vol').oninput=e=>{vol=+e.target.value;por('alya_vol',vol);nv();if(au)au.volume=vol};
  q('x-t').onclick=()=>{q('x-av').textContent=!speakOn?'Ligue "Falar respostas" para testar.':!logada()?'Sem conta, o teste usa a voz do aparelho. Entre para ouvir a Estela.':'';
    if(speakOn)say('Oi, eu sou a Alya.','feliz',false)};
}
// Tarefas e compromissos ditos naturalmente, sempre com confirmação
const antes=window.AlyaLembrete;
function tarefa(t){
  const s=t.trim().replace(/^al[yý]a[,!]?\s*/i,'');
  const m=s.match(/^(?:(?:cri[ae]r?|adicion[ae]r?|anot[ae]r?)\s+(?:uma\s+)?tarefa(?:\s+(?:de|para|pra|que))?[:\s]+|(?:eu\s+)?preciso\s+(?=.+\s(?:até|ate)\s))(.+)$/i);
  if(!m)return null;
  let resto=m[1].replace(/[.!?]+$/,''),quando=null;
  const d=resto.match(/\s+(?:até|ate|para|pra)\s+((?:o\s+|a\s+)?(?:hoje|amanh[ãa]|depois de amanh[ãa]|segunda|terça|terca|quarta|quinta|sexta|sábado|sabado|domingo|dia \d).*)$/i);
  if(d){const p=window.AlyaParse?.('me lembra '+d[1].replace(/^[oa]\s+/i,'')+' de x');if(p){quando=p.when;resto=resto.slice(0,d.index)}}
  return{titulo:resto.trim().slice(0,200),quando};
}
function confirmar(p){
  document.getElementById('lb-conf')?.remove();
  const b=document.createElement('div');b.id='lb-conf';
  b.style.cssText='position:fixed;left:12px;right:12px;bottom:90px;max-width:420px;margin:auto;z-index:99;background:#140a22;color:#f4eaff;border:1px solid #d68cff;border-radius:14px;padding:14px;display:grid;gap:8px';
  const nota=C.el('p','note','Criar esta tarefa?'),ti=C.el('input'),dt=C.el('input'),pr=C.el('select');
  ti.value=p.titulo;ti.maxLength=200;ti.setAttribute('aria-label','Tarefa');
  dt.type='datetime-local';dt.setAttribute('aria-label','Prazo (opcional)');
  if(p.quando)dt.value=new Date(p.quando-p.quando.getTimezoneOffset()*60000).toISOString().slice(0,16);
  ['baixa','media','alta'].forEach(v=>pr.add(new Option('Prioridade '+(v==='media'?'média':v),v,v==='media',v==='media')));pr.setAttribute('aria-label','Prioridade');
  const ok=C.btn('Salvar',async()=>{if(!ti.value.trim()){nota.textContent='Escreva a tarefa.';return}ok.disabled=true;
    const {error}=await C.sb.from('tasks').insert({title:ti.value.trim(),priority:pr.value,status:'pendente',due_at:dt.value?new Date(dt.value).toISOString():null});
    if(error){nota.textContent=C.emsg(error);ok.disabled=false;return}
    b.remove();C.bus.emit('tasks','extras');addMsg('a','Tarefa salva.')});
  b.append(nota,ti,dt,pr,ok,C.btn('Cancelar',()=>b.remove()));document.body.append(b);
}
window.AlyaLembrete=t=>{
  const c=t.replace(/^\s*(al[yý]a[,!]?\s*)?(marc[ae]r?|agend[ae]r?|cri[ae]r?)\s+(um\s+)?compromisso(\s+(de|para|pra|com))?/i,'me lembra de compromisso $5');
  if(c!==t)return !!antes?.(c);
  const p=C&&tarefa(t);
  if(!p)return !!antes?.(t);
  addMsg('u',t);
  if(!C.session())addMsg('a','Entre na sua conta para eu guardar tarefas.');else confirmar(p);
  return true;
};
})();

// ===== Ver e concluir tarefas pela conversa =====
(()=>{
const C=window.AlyaCore;if(!C)return;
const antes=window.AlyaLembrete;
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
const VER=/^(?:quais (?:sao )?(?:as )?(?:minhas )?tarefas|(?:listar?|liste|mostrar?|mostre|ver) (?:as )?(?:minhas )?tarefas|minhas tarefas|o que (?:eu )?tenho (?:pra|para) fazer)(?: (?:de |pra |para )?(hoje))?[?.! ]*$/;
const FIM=/^(?:conclui|concluir|conclua|finaliza|finalizar|terminei|marca|marcar|marque) (?:a )?tarefa (.+?)(?: como (?:concluida|feita))?[.! ]*$/;
async function tratar(ver,fim){
  const {data,error}=await C.sb.from('tasks').select('id,title,due_at').eq('status','pendente').is('deleted_at',null).order('due_at',{ascending:true});
  if(error){addMsg('e',C.emsg(error));return}
  if(ver){
    const fimDoDia=new Date();fimDoDia.setHours(23,59,59,999);
    const l=ver[1]?data.filter(t=>t.due_at&&new Date(t.due_at)<=fimDoDia):data;
    if(!l.length){say(ver[1]?'Nada com prazo para hoje.':'Você não tem tarefas pendentes.','feliz');return}
    say('Você tem '+l.length+(l.length===1?' tarefa: ':' tarefas: ')+l.slice(0,5).map(t=>t.title).join('; ')+(l.length>5?'; e outras na tela Tarefas.':'.'),'concentracao');return}
  const q=norm(fim[1]),iguais=data.filter(t=>norm(t.title)===q);
  const l=iguais.length?iguais:data.filter(t=>norm(t.title).includes(q));
  if(!l.length){say('Não achei essa tarefa entre as pendentes.','confusao');return}
  if(l.length>1){say('Achei mais de uma: '+l.slice(0,5).map(t=>t.title).join('; ')+'. Diga o nome completo.','curiosidade');return}
  if(!confirm('Concluir a tarefa "'+l[0].title+'"?'))return;
  const r=await C.sb.from('tasks').update({status:'concluida',completed_at:new Date().toISOString()}).eq('id',l[0].id);
  if(r.error){addMsg('e',C.emsg(r.error));return}
  C.bus.emit('tasks','extras');say('Pronto, tarefa concluída.','feliz');
}
window.AlyaLembrete=t=>{
  const n=norm(t).replace(/^alya[,!]?\s*/,''),ver=n.match(VER),fim=n.match(FIM);
  if(!ver&&!fim)return !!antes?.(t);
  addMsg('u',t);
  if(!C.session())addMsg('a','Entre na sua conta para ver suas tarefas.');else tratar(ver,fim);
  return true;
};
})();
