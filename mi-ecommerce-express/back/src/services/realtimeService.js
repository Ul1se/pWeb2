const {createHmac}=require('node:crypto');
// Notifica al servidor WebSocket externo sin mantener conexiones dentro de Vercel.
async function notifyProductChanged(productId){
 const url=process.env.REALTIME_PUBLISH_URL,key=process.env.REALTIME_SECRET;
 if(!url||!key)return;
 const body=JSON.stringify({type:'products:changed',productId});
 const signature=createHmac('sha256',key).update(body).digest('hex');
 try{await fetch(url,{method:'POST',headers:{'Content-Type':'application/json','x-realtime-signature':signature},body,signal:AbortSignal.timeout(1500)});}catch(e){console.warn('Relay no disponible');}
}
module.exports={notifyProductChanged};
