// ===== Voz configurável e tarefas/compromissos por conversa =====
(()=>{
const C=window.AlyaCore,ss=window.speechSynthesis;
const ler=(k,d)=>{try{return localStorage.getItem(k)??d}catch(e){return d}};
const por=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
let voz=ler('alya_voz',''),vel=+ler('alya_vel','1')||1,aparelho=ler('alya_aparelho','0')==='1';
if(ss){const falar=ss.speak.bind(ss);
  ss.speak=u=>{const v=ss.getVoices().find(v=>v.name===voz);if(v){u.voice=v;u.lang=v.lang}u.rate=vel;falar(u)};}
const original=window.speakEL;
window.speakEL=(t,my,end,b64)=>{
  if(aparelho&&ss){const u=new SpeechSynthesisUtterance(t);u.lang='pt-BR';u.onend=u.onerror=end;window._fala=u;
    clearTimeout(endT);endT=setTimeout(end,t.length*120/vel+4000);ss.speak(u);return}
  player=player||new Audio();player.defaultPlaybackRate=vel;return original(t,my,end,b64);
};
const sec=document.getElementById('s-config');
if(sec){
  const card=document.createElement('div');card.className='card';
  card.innerHTML='<h3>Escolha da voz</h3><p><label><input type="checkbox" id="x-ap"> Usar a voz do aparelho também com a conta (grátis)</label></p><p><label for="x-voz">Voz do aparelho</label><br><select id="x-voz" style="max-width:100%;min-height:44px"></select></p><p><label for="x-vel">Velocidade</label><br><input type="range" id="x-vel" min="0.8" max="1.4" step="0.1"> <span id="x-n"></span></p><button type="button" id="x-t">Testar voz do aparelho</button>';
  sec.prepend(card);
  const q=id=>card.querySelector('#'+id),sel=q('x-voz');
  const encher=()=>{sel.textContent='';sel.add(new Option('Automática',''));
    (ss?ss.getVoices():[]).filter(v=>/^pt/i.test(v.lang)).forEach(v=>sel.add(new Option(v.name+' ('+v.lang+')',v.name)));sel.value=voz;if(sel.selectedIndex<0)sel.value=''};
  encher();ss&&ss.addEventListener?.('voiceschanged',encher);
  q('x-ap').checked=aparelho;q('x-ap').onchange=e=>{aparelho=e.target.checked;por('alya_aparelho',aparelho?'1':'0')};
  sel.onchange=()=>{voz=sel.value;por('alya_voz',voz)};
  const n=()=>q('x-n').textContent=vel.toFixed(1)+'×';q('x-vel').value=vel;n();
  q('x-vel').oninput=e=>{vel=+e.target.value;por('alya_vel',vel);n()};
  q('x-t').onclick=()=>{if(!ss)return;ss.cancel();const u=new SpeechSynthesisUtterance('Oi, eu sou a Alya.');u.lang='pt-BR';ss.speak(u)};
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
