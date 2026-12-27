// ===== Histórico permanente de conversas =====
(()=>{
const C=window.AlyaCore,LS='alya_conversas_visitante',add=window.addMsg;
let dono,timer=0,pend=new Set();
const sb=()=>C&&C.session()?C.sb:null;
const titulo=c=>c.title||(c.msgs.find(m=>m.r==='u')||{t:'Conversa'}).t.slice(0,60);
const aviso=t=>add('e','Histórico: '+t,false,false);
const local=()=>{try{localStorage.setItem(LS,JSON.stringify(convs.slice(0,20)))}catch(e){}};
async function gravar(){
  const l=[...pend];pend.clear();
  if(!sb()){local();return}
  for(const c of l){
    c.id=c.id||crypto.randomUUID();
    const {error}=await sb().from('conversations').upsert({id:c.id,title:titulo(c),msgs:c.msgs.slice(-200),updated_at:new Date().toISOString()});
    if(error){pend.add(c);aviso('não consegui salvar agora.');break}
  }
}
function salvar(c){if(!c)return;pend.add(c);clearTimeout(timer);timer=setTimeout(gravar,600)}
window.addMsg=function(r,t,rt,store=true){const e=add(r,t,rt,store);if(store&&(r==='u'||r==='a'))salvar(cc);return e};
function abrir(c){cc=c;$('log').textContent='';c.msgs.forEach(m=>mostrarFontes(add(m.r,m.t,null,false),m))}
async function carregar(){
  const u=C&&C.session()?C.session().user.id:null;if(u===dono)return;
  const trocou=dono!==undefined;dono=u;
  if(trocou){stop();pend.clear();cc=null;convs.length=0;$('log').textContent=''}
  let l=[];
  if(u){const {data,error}=await C.sb.from('conversations').select('id,title,msgs').order('updated_at',{ascending:false}).limit(50);
    if(error){aviso('não consegui carregar as conversas.');dono=undefined;return}l=data}
  else{try{l=JSON.parse(localStorage.getItem(LS))||[]}catch(e){}}
  convs.push(...l.filter(c=>!convs.some(x=>x.id&&x.id===c.id)));
  if(!cc&&l.length&&!$('log').children.length)abrir(l[0]);
}
window.renderConvs=function(){
  const box=$('cl');box.textContent='';
  const el=(t,c,x)=>{const e=document.createElement(t);e.className=c;e.textContent=x||'';return e};
  const bt=(x,f)=>{const b=el('button','',x);b.type='button';b.onclick=f;return b};
  if(!convs.length){box.append(el('p','note','Nenhuma conversa salva.'));return}
  convs.forEach(c=>{
    const k=el('div','card'),linha=el('div','row');
    const ren=bt('Renomear',()=>{const i=el('input','');i.value=titulo(c);i.maxLength=60;i.setAttribute('aria-label','Nome da conversa');
      linha.textContent='';linha.append(i,bt('Salvar',()=>{c.title=i.value.trim()||titulo(c);salvar(c);window.renderConvs()}));i.focus()});
    let certeza=false;
    const del=bt('Excluir',async()=>{
      if(!certeza){certeza=true;del.textContent='Confirmar exclusão';return}
      if(sb()&&c.id){const {error}=await sb().from('conversations').delete().eq('id',c.id);if(error){del.textContent='Falhou, tente de novo';return}}
      pend.delete(c);convs.splice(convs.indexOf(c),1);if(cc===c){stop();cc=null;$('log').textContent=''}
      if(!sb())local();window.renderConvs()});
    linha.append(bt('Abrir',()=>{stop();abrir(c);go('inicio')}),ren,del);
    k.append(el('h3','',titulo(c)),linha);box.append(k)});
};
if(C)C.onAuth(carregar);
setTimeout(()=>{if(dono===undefined&&!(C&&C.sb))carregar()},1500);
})();
