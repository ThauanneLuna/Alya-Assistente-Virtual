// Pedidos livres (function "agir") e chamada pelo nome.
(()=>{
const C=window.AlyaCore;if(!C)return;
const URL_AGIR=CFG.proxy.replace(/alya$/,'agir');
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const fala=(t,e='feliz')=>({fala:t,expressao:e});

function confirmar(a){
  document.getElementById('lb-conf')?.remove();
  const lem=a.acao==='criar_lembrete',b=C.el('div'),n=C.el('p','note',lem?'Criar este lembrete?':'Criar esta tarefa?'),ti=C.el('input'),dt=C.el('input');
  b.id='lb-conf';b.style.cssText='position:fixed;left:12px;right:12px;bottom:90px;max-width:420px;margin:auto;z-index:99;background:#140a22;color:#f4eaff;border:1px solid #d68cff;border-radius:14px;padding:14px;display:grid;gap:8px';
  ti.value=a.titulo;ti.maxLength=200;ti.setAttribute('aria-label','Título');dt.type='datetime-local';dt.value=a.quando;dt.setAttribute('aria-label','Data e hora');
  const ok=C.btn('Salvar',async()=>{
    const title=ti.value.trim(),d=dt.value?new Date(dt.value):null;
    if(!title||(lem&&!(d>new Date()))){n.textContent='Preencha o título e um horário futuro.';return}
    ok.disabled=true;
    try{
      if(lem){
        const e=await C.sb.from('events').insert({title,starts_at:d.toISOString()}).select('id').single();if(e.error)throw e.error;
        const r=await C.sb.from('reminders').insert({title,remind_at:d.toISOString(),event_id:e.data.id});
        if(r.error){await C.sb.from('events').update({deleted_at:new Date().toISOString()}).eq('id',e.data.id);throw r.error}
      }else{
        const r=await C.sb.from('tasks').insert({title,priority:'media',status:'pendente',due_at:d?d.toISOString():null});if(r.error)throw r.error;
        C.bus.emit('tasks','extras');
      }
      b.remove();addMsg('a',lem?'Lembrete salvo. Ele aparece na Agenda ao recarregar.':'Tarefa salva.');
    }catch(x){n.textContent=C.emsg(x);ok.disabled=false}
  });
  b.append(n,ti,dt,ok,C.btn('Cancelar',()=>b.remove()));document.body.append(b);
}
async function executar(a){
  if(a.acao.startsWith('criar_')){confirmar(a);return fala('Confira e toque em Salvar.','curiosidade')}
  const {data,error}=await C.sb.from('tasks').select('id,title').eq('status','pendente').is('deleted_at',null).order('due_at',{ascending:true});
  if(error)return fala(C.emsg(error),'tristeza');
  if(a.acao==='listar_tarefas')return fala(data.length?'Pendentes: '+data.slice(0,5).map(t=>t.title).join('; ')+(data.length>5?'; e outras.':'.'):'Você não tem tarefas pendentes.');
  const l=data.filter(t=>a.titulo&&norm(t.title).includes(norm(a.titulo)));
  if(l.length!==1)return fala(l.length?'Achei mais de uma. Diga o nome completo.':'Não achei essa tarefa entre as pendentes.','confusao');
  if(!confirm('Concluir a tarefa "'+l[0].title+'"?'))return fala('Certo, deixei como está.');
  const r=await C.sb.from('tasks').update({status:'concluida',completed_at:new Date().toISOString()}).eq('id',l[0].id);
  if(r.error)return fala(C.emsg(r.error),'tristeza');
  C.bus.emit('tasks','extras');return fala('Pronto, tarefa concluída.');
}
const busca=window.pesquisar;
window.pesquisar=async t=>{
  if(C.session()&&window.AlyaModo?.()!=='escrita'){
    try{
      const r=await fetch(URL_AGIR,{method:'POST',headers:{'Content-Type':'application/json',...window.AlyaAuth.hdr()},signal:AbortSignal.timeout(12000),
        body:JSON.stringify({pergunta:t,agora:new Date().toLocaleString('pt-BR',{dateStyle:'full',timeStyle:'short'})})});
      const a=r.ok&&await r.json();
      if(a&&a.acao)return await executar(a);
    }catch(e){console.warn('[agir]',e)}
  }
  return busca(t);
};

// Chamada pelo nome: só com a página aberta e visível.
let on=pref('alya_nome','0')==='1',w=null;
const opt=C.el('div','opt'),txt=C.el('span','','Atender por "Alya"'),sw=C.el('button','sw');
txt.append(C.el('small','','Microfone ligado enquanto a página está aberta'));
sw.type='button';sw.setAttribute('aria-label','Atender pelo nome');sw.setAttribute('aria-pressed',on);opt.append(txt,sw);
$('spk').closest('.opt').after(opt);
const parar=()=>{const r=w;w=null;try{r&&r.abort()}catch(e){}};
const desligar=()=>{on=false;guardar('alya_nome','0');sw.setAttribute('aria-pressed',false);parar()};
sw.onclick=()=>{if(!SR){txt.lastChild.textContent='Este navegador não reconhece voz.';return}if(on)return desligar();on=true;guardar('alya_nome','1');sw.setAttribute('aria-pressed',true)};
$('mic').addEventListener('click',parar,true);
function vigiar(){
  const pode=on&&SR&&!document.hidden&&!busy&&mode==='idle';
  if(!pode){parar();return}
  if(w)return;
  const r=w=new SR();r.lang='pt-BR';r.continuous=true;r.interimResults=false;
  r.onresult=e=>{
    if(w!==r)return;
    const m=e.results[e.results.length-1][0].transcript.match(/(?:^|\s)(?:al[iy]a|ália|alha)(?=$|[\s,.!?])[\s,.!?]*(.*)$/i);
    if(!m)return;
    parar();
    if(m[1]){viaMic=true;conversa=true;ask(m[1])}else listen();
  };
  r.onerror=e=>{if(['not-allowed','service-not-allowed','audio-capture'].includes(e.error))desligar()};
  r.onend=()=>{if(w===r)w=null};
  try{r.start()}catch(e){w=null}
}
setInterval(vigiar,800);
})();
