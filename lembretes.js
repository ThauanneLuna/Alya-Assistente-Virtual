// ===== Lembretes e agenda =====
(()=>{
const C=window.AlyaCore,sec=document.getElementById('s-agenda');if(!C||!sec)return;
const {sb,el,btn,emsg}=C;let list=[],msg='';
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const fmt=d=>new Date(d).toLocaleString('pt-BR',{weekday:'short',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
const local=d=>new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,16);
function parse(t,now=new Date()){
  let s=t.normalize('NFC').replace(/^\s*alya[,!]?\s*/i,''),n=norm(s);
  if(!/\bme (lembr[ae]r?|avis[ae]r?)\b|\blembr[ae]-me\b/.test(n))return null;
  const d=new Date(now);d.setSeconds(0,0);let m,day=false,hour=false,weak=false,cut=[];
  const find=re=>{const r=n.match(re);if(r)cut.push([r.index,r[0].length]);return r};
  if(m=find(/\b(daqui a|em) (\d+) (minutos?|horas?)\b/)){d.setMinutes(d.getMinutes()+ +m[2]*(m[3][0]==='h'?60:1));day=hour=true}
  else{
    if(find(/\bdepois de amanha\b/)){d.setDate(d.getDate()+2);day=true}
    else if(find(/\bamanha\b/)){d.setDate(d.getDate()+1);day=true}
    else if(find(/\bhoje\b/))day=true;
    else if(m=find(/\b(?:n[ao] |proxim[ao] )?(domingo|segunda|terca|quarta|quinta|sexta|sabado)(?:-feira)?\b/)){
      const w=['domingo','segunda','terca','quarta','quinta','sexta','sabado'].indexOf(m[1]);
      d.setDate(d.getDate()+((w-d.getDay()+7)%7||7));day=true}
    else if(m=find(/\b(?:no )?dia (\d{1,2})(?:\/(\d{1,2}))?\b/)){
      if(m[2])d.setMonth(m[2]-1,+m[1]);else d.setDate(+m[1]);
      if(d<now){if(m[2])d.setFullYear(d.getFullYear()+1);else d.setMonth(d.getMonth()+1)}day=true}
    if(!day&&find(/\b(?:na )?semana que vem\b/)){d.setDate(d.getDate()+7);day=weak=true}
    if(m=find(/\b(?:ao |a )?(meio[- ]dia|meia[- ]noite)\b/)){d.setHours(m[1].startsWith('meio')?12:0,0);hour=true;if(!m[1].startsWith('meio'))weak=true}
    else if(m=find(/\b(?:(?:as? )?(\d{1,2})(?:h(\d{2})?|:(\d{2}))(?![a-z0-9])|as (\d{1,2})\b)(?: horas?)?(?: da (manha|tarde|noite))?/)){
      let h=+(m[1]||m[4]);if((m[5]==='tarde'||m[5]==='noite')&&h<12)h+=12;else if((m[5]==='manha'||m[5]==='noite')&&h===12)h=0;
      d.setHours(h,+(m[2]||m[3]||0));hour=true}
    else d.setHours(9,0);
    if(!day&&(!hour||d<=now))d.setDate(d.getDate()+1);
  }
  // Remove data e hora do título (norm mantém o mesmo tamanho do texto composto)
  s=s.normalize('NFC');cut.sort((a,b)=>b[0]-a[0]).forEach(([i,l])=>{s=s.slice(0,i)+s.slice(i+l)});
  const title=s.replace(/^.*?(?:me (?:lembr[ae]r?|avis[ae]r?)|lembr[ae]-me)\s*/i,'').replace(/^(?:de|que|para|pra)\s+/i,'').replace(/\s+/g,' ').replace(/[\s,.!?]+$/,'').trim();
  return{title:(title||'Lembrete').slice(0,200),when:d,sure:day&&hour&&!weak};
}
const box=()=>{const b=el('div','');b.style.cssText='position:fixed;left:12px;right:12px;bottom:90px;max-width:420px;margin:auto;z-index:99;background:#140a22;color:#f4eaff;border:1px solid #d68cff;border-radius:14px;padding:14px;display:grid;gap:8px';document.body.appendChild(b);return b};
function confirmar(p){
  document.getElementById('lb-conf')?.remove();const b=box();b.id='lb-conf';
  const ti=el('input');ti.value=p.title;ti.maxLength=200;ti.setAttribute('aria-label','Lembrete');
  const dt=el('input');dt.type='datetime-local';dt.value=local(p.when);dt.setAttribute('aria-label','Data e hora');
  const er=el('p','note',p.sure?'Confirme o lembrete.':'Confira a data e a hora antes de salvar.');
  const ok=btn('Salvar',async()=>{
    const when=new Date(dt.value),title=ti.value.trim();
    if(!title||!(when>new Date())){er.textContent='Escreva o lembrete e escolha um horário futuro.';return}
    ok.disabled=true;
    try{
      const e=await sb.from('events').insert({title,starts_at:when.toISOString()}).select('id').single();if(e.error)throw e.error;
      const r=await sb.from('reminders').insert({title,remind_at:when.toISOString(),event_id:e.data.id});
      if(r.error){await sb.from('events').update({deleted_at:new Date().toISOString()}).eq('id',e.data.id);throw r.error}
      b.remove();msg='Lembrete salvo.';await load();window.addMsg?.('a','Pronto, lembrete salvo para '+fmt(when)+'.');
    }catch(x){er.textContent=emsg(x);ok.disabled=false}
  });
  b.append(er,ti,dt,ok,btn('Cancelar',()=>b.remove()));
}
window.AlyaParse=parse;window.AlyaLembrete=t=>{
  const p=parse(t);if(!p)return false;
  window.addMsg?.('u',t);
  if(!C.session()){window.addMsg?.('a','Entre na sua conta para eu guardar lembretes.');return true}
  confirmar(p);return true;
};
const gcal=r=>{const f=d=>d.toISOString().replace(/[-:]|\.\d{3}/g,''),a=new Date(r.remind_at);
  return'https://calendar.google.com/calendar/render?action=TEMPLATE&text='+encodeURIComponent(r.title)+'&dates='+f(a)+'/'+f(new Date(+a+1800000))};
function render(){
  sec.textContent='';
  if(!C.session()){sec.append(el('p','note','Entre na conta (tela Memória) para ver seus lembretes.'));return}
  sec.append(el('p','note',msg||'Com a Alya aberta, ela avisa no horário.'),btn('Novo lembrete',()=>confirmar({title:'',when:new Date(Date.now()+3600000),sure:true})));
  list.forEach(r=>{const k=el('div','card');k.append(el('h3','',r.title),el('p','',fmt(r.remind_at)+(r.status==='entregue'?' · avisado':'')));
    const a=el('a','','Adicionar ao Google Agenda');a.href=gcal(r);a.target='_blank';a.rel='noopener';
    k.append(a,btn('Excluir',()=>excluir(r)));sec.append(k)});
}
async function load(){
  if(!C.session()){list=[];render();return}
  const {data,error}=await sb.from('reminders').select('id,title,remind_at,status,event_id').is('deleted_at',null).neq('status','cancelado').order('remind_at',{ascending:false}).limit(50);
  if(error)msg=emsg(error);else list=data.reverse();
  render();check();
}
async function excluir(r){
  if(!window.AlyaLembreteDel||window.AlyaLembreteDel!==r.id){window.AlyaLembreteDel=r.id;msg='Toque em Excluir de novo para confirmar.';render();return}
  const x={deleted_at:new Date().toISOString(),status:'cancelado'};
  const a=await sb.from('reminders').update(x).eq('id',r.id);
  if(!a.error&&r.event_id)await sb.from('events').update(x.deleted_at?{deleted_at:x.deleted_at,status:'cancelado'}:x).eq('id',r.event_id);
  msg=a.error?emsg(a.error):'Lembrete excluído.';await load();
}
function check(){
  // Só avisa com a Alya livre: não interrompe resposta, escuta ou fala. Um aviso por vez.
  if(typeof busy!=='undefined'&&(busy||(mode!=='idle'&&mode!=='falha')))return;
  list.filter(r=>r.status==='agendado'&&new Date(r.remind_at)<=new Date()).slice(0,1).forEach(async r=>{
    r.status='entregue';
    const b=box(),f='Lembrete: '+r.title;b.append(el('p','',f),btn('Ok',()=>b.remove()));
    window.say?.(f,'surpresa');
    await sb.from('reminders').update({status:'entregue'}).eq('id',r.id);render();
  });
}
setInterval(check,10000);C.onAuth(load);
})();
