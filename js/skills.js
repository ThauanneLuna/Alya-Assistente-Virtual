// Papéis (modos) e habilidades da Alya
(()=>{
const C=window.AlyaCore;if(!C)return;
const MODOS={assistente:'Assistente',escrita:'Escrita',estudo:'Estudos',planejar:'Planejamento'};
let modo='assistente';try{const m=localStorage.getItem('alya_modo');if(MODOS[m])modo=m}catch(e){}
window.AlyaModo=()=>modo;
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/^alya[,!]?\s*/,'').replace(/[?.! ]+$/,'');
const abrir=()=>{if($('s-inicio').classList.contains('solo'))$('tg').click()};
const box=document.createElement('section');box.className='hoje';box.setAttribute('aria-label','Modos da Alya');
function pintar(){
  box.textContent='';box.append(C.el('h3','','Modos'),C.btn('Resumo do dia',()=>{drawer(false);go('inicio');pedir('Resumo do dia')}));
  for(const[k,n]of Object.entries(MODOS))box.append(C.btn((k===modo?'● ':'')+n,()=>{drawer(false);go('inicio');trocar(k)}));
  $('lema').textContent=modo==='assistente'?'Pronta quando você estiver.':'Modo '+MODOS[modo];
}
function trocar(k){
  modo=k;try{localStorage.setItem('alya_modo',k)}catch(e){}
  pintar();abrir();
  say(k==='assistente'?'Voltei ao modo assistente.':'Modo '+MODOS[k]+' ligado.'+(k==='escrita'?' Me diga o que vamos escrever ou cole o trecho.':''),'feliz');
}
// Sem conta: tarefas e lembretes ficam só neste aparelho.
const local=()=>{try{return JSON.parse(localStorage.getItem('alya_local'))||[]}catch(e){return[]}};
const guardar=l=>{try{localStorage.setItem('alya_local',JSON.stringify(l));return true}catch(e){return false}};
function semConta(t){
  const s=t.trim().replace(/^al[yý]a[,!]?\s*/i,''),n=norm(t);
  if(/^(?:(?:ver|mostrar?|mostre|listar?|liste) )?(?:as )?(?:minhas )?(?:tarefas|lembretes)$/.test(n))
    return()=>say(local().length?'Anotado neste aparelho:\n'+local().map(x=>x.titulo).join('\n'):'Não há nada anotado neste aparelho.','concentracao');
  const fim=n.match(/^(?:conclui|concluir|conclua|terminei|apagar?|apague) (?:a )?(?:tarefa|lembrete) (.+)$/);
  if(fim)return()=>{const l=local(),i=l.findIndex(x=>norm(x.titulo).includes(fim[1]));if(i<0){say('Não achei essa anotação.','confusao');return}
    if(!confirm('Apagar "'+l[i].titulo+'"?'))return;l.splice(i,1);guardar(l);say('Pronto, apaguei.','feliz')};
  const tar=s.match(/^(?:cri[ae]r?|adicion[ae]r?|anot[ae]r?)\s+(?:uma\s+)?tarefa(?:\s+(?:de|para|pra))?[:\s]+(.+)$/i),lem=/^(me\s+lembr|lembr[ae]-me)/i.test(s)&&window.AlyaParse?.(s);
  if(!tar&&!lem)return null;
  return()=>{const item=tar?{titulo:tar[1].slice(0,200),quando:null}:{titulo:String(lem.title||s).slice(0,200),quando:lem.when?new Date(lem.when).toISOString():null};
    say(guardar([...local(),item])?'Anotei neste aparelho: '+item.titulo+'. Sem conta, eu não aviso no horário.':'Não consegui salvar neste navegador.','feliz')};
}
async function resumo(){
  if(!C.session()){
    const h=new Date().toDateString(),l=local().filter(x=>!x.quando||new Date(x.quando).toDateString()===h||new Date(x.quando)<new Date());
    abrir();say('Hoje é '+new Date().toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'})+'.\n'+(l.length?'Anotado neste aparelho: '+l.map(x=>x.titulo).join('; ')+'.':'Nada anotado neste aparelho para hoje.'),'feliz');return}
  const fim=new Date();fim.setHours(23,59,59,999);const ini=new Date();ini.setHours(0,0,0,0);
  const [t,r]=await Promise.all([
    C.sb.from('tasks').select('title,due_at').eq('status','pendente').is('deleted_at',null).order('due_at',{ascending:true}),
    C.sb.from('reminders').select('title,remind_at').is('deleted_at',null).neq('status','cancelado').gte('remind_at',ini.toISOString()).lte('remind_at',fim.toISOString()).order('remind_at',{ascending:true})]);
  if(t.error||r.error){addMsg('e',C.emsg(t.error||r.error));return}
  const atras=t.data.filter(x=>x.due_at&&new Date(x.due_at)<ini),hoje=t.data.filter(x=>x.due_at&&new Date(x.due_at)>=ini&&new Date(x.due_at)<=fim);
  const hora=d=>new Date(d).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});
  const lista=a=>a.slice(0,5).join('; ')+(a.length>5?'; e mais '+(a.length-5):'');
  const h=new Date().getHours(),p=[(h<12?'Bom dia':h<18?'Boa tarde':'Boa noite')+'! Hoje é '+new Date().toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'})+'.'];
  if(atras.length)p.push('Atrasadas: '+lista(atras.map(x=>x.title))+'.');
  if(hoje.length)p.push('Para hoje: '+lista(hoje.map(x=>x.title))+'.');
  if(r.data.length)p.push('Lembretes: '+lista(r.data.map(x=>x.title+' às '+hora(x.remind_at)))+'.');
  if(p.length===1)p.push('Nada com prazo nem lembrete para hoje.');
  const semPrazo=t.data.filter(x=>!x.due_at).length;if(semPrazo)p.push('Tarefas pendentes sem prazo: '+semPrazo+'.');
  abrir();say(p.join('\n'),'feliz');
}
const antes=window.AlyaLembrete;
window.AlyaLembrete=t=>{
  const n=norm(t);
  const res=/^(?:(?:me (?:da|de) )?(?:o )?resumo do (?:meu )?dia|como (?:esta|ta) (?:o )?meu dia)$/.test(n);
  const m=n.match(/^(?:(?:ativar?|ative|ligar?|ligue|entrar? no|entre no|voltar? ao|volte ao) )?(?:o )?modo (escrita|escritora|estudos?|planejamento|assistente|normal)$/);
  const sc=!res&&!m&&!C.session()&&semConta(t);
  if(sc){addMsg('u',t);abrir();sc();return true}
  if(!res&&!m)return !!antes?.(t);
  addMsg('u',t);
  if(res)resumo();else trocar(m[1].startsWith('escrit')?'escrita':m[1].startsWith('estud')?'estudo':m[1]==='planejamento'?'planejar':'assistente');
  return true;
};
function pedir(t){$('txt').value=t;$('bar').requestSubmit()}
// No modo escrita: sem pesquisa automática e texto longo não é lido em voz alta.
const busca=window.pesquisar;window.pesquisar=t=>modo==='escrita'&&!/^\s*(alya\b[,!:]?\s*)?pesquis/i.test(t)?Promise.resolve(null):busca(t);
const falar=window.say;window.say=(t,ex,log=true,b64=null)=>{
  if(modo!=='escrita'||t.length<=300)return falar(t,ex,log,b64);
  if(log)addMsg('a',t);abrir();idle();
};
$('hoje').before(box);pintar();
})();
