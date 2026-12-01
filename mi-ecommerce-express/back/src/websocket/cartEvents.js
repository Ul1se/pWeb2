const {WebSocketServer,WebSocket}=require('ws');
const {ServerResponse}=require('node:http');
const sessions=require('../services/sessionService');
const clients=new Map();
// Las conexiones se agrupan por sesión, nunca se envía un carrito a todos los usuarios.
function attach(server){const wss=new WebSocketServer({noServer:true,maxPayload:1024});
 server.on('upgrade',(req,socket,head)=>{const url=new URL(req.url,'http://localhost');if(url.pathname!=='/ssr/ws')return;const origin=req.headers.origin;try{if(!origin||new URL(origin).host!==req.headers.host)throw Error();}catch{socket.destroy();return;}sessions.middleware(req,new ServerResponse(req),err=>{if(err||!req.session?.csrf){socket.destroy();return;}wss.handleUpgrade(req,socket,head,ws=>{const id=req.sessionID;if(!clients.has(id))clients.set(id,new Set());clients.get(id).add(ws);ws.on('error',()=>ws.close());ws.on('close',()=>{clients.get(id)?.delete(ws);if(!clients.get(id)?.size)clients.delete(id);});});});});
 return wss;
}
function emitCart(sessionId,summary){const message=JSON.stringify({type:'cartUpdated',payload:{items:summary.count,total:summary.total}});for(const ws of clients.get(sessionId)||[])if(ws.readyState===WebSocket.OPEN)ws.send(message);}
module.exports={attach,emitCart};
