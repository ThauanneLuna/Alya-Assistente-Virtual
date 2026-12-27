// ===== Aplicativo, falta de internet e avisos de lembrete =====
(()=>{
const VAPID='BC78H2JsXFM-RU-b6j-kw-ZQ_PFDlGdwhktJO_tK9ksi4lDoW6xLfW6d4LqjxMO0FKoGytEcZCh4Xz45jtmr9Tw'; // chave pública: pode ficar no site
const C=window.AlyaCore,tela=document.getElementById('s-config');
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x)e.textContent=x;return e};
const faixa=el('p','offline','Sem internet. Posso abrir, mas não responder nem salvar agora.');faixa.setAttribute('role','status');
document.body.insertBefore(faixa,document.getElementById('app'));
const rede=()=>{faixa.hidden=navigator.onLine};addEventListener('online',rede);addEventListener('offline',rede);rede();
if(!('serviceWorker' in navigator))return;
navigator.serviceWorker.register('sw.js').catch(e=>console.error('sw',e));
const card=el('div','card'),nota=el('p','note'),inst=el('button','','Instalar no aparelho'),av=el('button','','Ativar avisos de lembrete');
inst.type=av.type='button';inst.hidden=true;nota.setAttribute('role','status');
card.append(el('h2','','Aplicativo'),inst,av,nota);tela&&tela.prepend(card);
let pedido=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();pedido=e;inst.hidden=false});
addEventListener('appinstalled',()=>{inst.hidden=true;nota.textContent='Alya instalada.'});
inst.onclick=async()=>{if(!pedido)return;await pedido.prompt();pedido=null;inst.hidden=true};
av.onclick=async()=>{
  if(!C||!C.session()){nota.textContent='Entre na sua conta primeiro (tela Memória).';return}
  if(!('PushManager' in window)||!('Notification' in window)){nota.textContent='Este navegador não oferece notificações.';return}
  av.disabled=true;nota.textContent='Ativando…';
  try{
    if(await Notification.requestPermission()!=='granted'){nota.textContent='Notificações bloqueadas. Libere nas permissões do site.';return}
    const reg=await navigator.serviceWorker.ready;
    const chave=Uint8Array.from(atob(VAPID.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
    const s=(await reg.pushManager.getSubscription()||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:chave})).toJSON();
    const {error}=await C.sb.from('push_subscriptions').upsert({endpoint:s.endpoint,p256dh:s.keys.p256dh,auth:s.keys.auth},{onConflict:'endpoint'});
    if(error)throw error;
    nota.textContent='Avisos ativados neste aparelho.';
  }catch(e){console.error(e);nota.textContent='Não consegui ativar os avisos. Tente de novo.'}
  finally{av.disabled=false}
};
})();
