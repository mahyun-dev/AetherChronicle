import http from 'node:http';
import {randomUUID} from 'node:crypto';
import {WebSocketServer,WebSocket} from 'ws';
import {normalizePresence,canAdvance} from './presence.mjs';

const port=Number(process.env.PORT||8082);
const allowed=new Set((process.env.ALLOWED_ORIGINS||'http://localhost:8081,http://127.0.0.1:8081').split(',').map(x=>x.trim()).filter(Boolean));
const clients=new Map();
const server=http.createServer((req,res)=>{
 if(req.url==='/health'){res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify({ok:true,mode:'presence-preview',connections:clients.size}));return;}
 res.writeHead(404);res.end();
});
const wss=new WebSocketServer({noServer:true,maxPayload:2048,perMessageDeflate:false});
server.on('upgrade',(req,socket,head)=>{
 if(req.url!=='/ws'||!allowed.has(req.headers.origin)||clients.size>=64){socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');return;}
 wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws));
});
wss.on('connection',ws=>{
 const state={id:randomUUID(),presence:null,lastAccepted:0,lastMessage:0,alive:true,connectedAt:Date.now()};
 clients.set(ws,state);
 ws.send(JSON.stringify({type:'welcome',id:state.id}));
 ws.on('error',()=>ws.terminate());
 ws.on('pong',()=>{state.alive=true});
 ws.on('close',()=>clients.delete(ws));
 ws.on('message',(raw,isBinary)=>{
  const now=Date.now();if(isBinary||now-state.lastMessage<60)return;state.lastMessage=now;
  let input;try{input=JSON.parse(raw.toString())}catch{return}
  const next=normalizePresence(input);
  if(!next||!canAdvance(state.presence,next,now-state.lastAccepted))return;
  state.presence=next;state.lastAccepted=now;
 });
});
const snapshots=setInterval(()=>{
 const rooms=new Map();
 for(const state of clients.values()){
  if(!state.presence)continue;
  const room=rooms.get(state.presence.map)||[];
  room.push({id:state.id,...state.presence});rooms.set(state.presence.map,room);
 }
 for(const [ws,state] of clients){
  if(!state.presence||ws.readyState!==WebSocket.OPEN||ws.bufferedAmount>65536)continue;
  ws.send(JSON.stringify({type:'snapshot',players:rooms.get(state.presence.map).filter(x=>x.id!==state.id)}));
 }
},100);
const heartbeat=setInterval(()=>{
 for(const [ws,state] of clients){
  if(!state.alive||Date.now()-Math.max(state.connectedAt,state.lastAccepted)>30000){ws.terminate();continue}
  state.alive=false;ws.ping();
 }
},15000);
server.listen(port,process.env.HOST||'127.0.0.1',()=>console.log('Presence preview listening on '+port));
function shutdown(){clearInterval(snapshots);clearInterval(heartbeat);for(const ws of clients.keys())ws.terminate();wss.close();server.close();}
process.once('SIGTERM',shutdown);process.once('SIGINT',shutdown);
