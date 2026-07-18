import 'dotenv/config';
import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname,join } from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import { Server } from 'socket.io';
import type { ServerEvent } from '@tankforge/shared';
import { RoomManager } from './RoomManager.js';
import { RateLimiter,parseMessage } from './validation.js';

const numberEnv=(key:string,fallback:number)=>{const n=Number(process.env[key]);return Number.isFinite(n)&&n>0?n:fallback;};
const port=numberEnv('PORT',3001),origin=process.env.CLIENT_ORIGIN??'http://localhost:5173';
const app=express();app.disable('x-powered-by');app.use(cors({origin,credentials:true}));app.use(express.json({limit:'16kb'}));
const server=createServer(app);const io=new Server(server,{cors:{origin,credentials:true},maxHttpBufferSize:16_384,pingInterval:10_000,pingTimeout:8_000});
const rooms=new RoomManager(io,{capacity:numberEnv('ROOM_CAPACITY',24),maxPlayers:numberEnv('MAX_PLAYERS',96),bots:numberEnv('BOT_COUNT',6),tickRate:numberEnv('TICK_RATE',30),snapshotRate:numberEnv('SNAPSHOT_RATE',15)});

app.get('/api/health',(_req,res)=>res.json({ok:true,rooms:rooms.list(),players:rooms.list().reduce((n,r)=>n+r.players,0)}));
app.get('/api/rooms',(_req,res)=>res.json(rooms.list()));

const clientDist=join(dirname(fileURLToPath(import.meta.url)),'../../client/dist');
if(process.env.NODE_ENV==='production'&&existsSync(clientDist)){app.use(express.static(clientDist));app.get('*',(_req,res)=>res.sendFile(join(clientDist,'index.html')));}

io.on('connection',socket=>{
  const messageLimit=new RateLimiter(90),joinLimit=new RateLimiter(4,10_000);
  socket.on('message',(raw:unknown)=>{
    if(!messageLimit.allow()){socket.disconnect(true);return;}const message=parseMessage(raw);if(!message){socket.emit('event',{type:'notice',message:'Malformed request ignored'} satisfies ServerEvent);return;}
    if(message.type==='join'){
      if(!joinLimit.allow())return;const joined=rooms.join(socket,message.name,message.mode);if(!joined){socket.emit('event',{type:'notice',message:'All arenas are currently full'} satisfies ServerEvent);return;}const {room,player}=joined;socket.emit('event',{type:'joined',playerId:player.id,roomId:room.id,mode:room.mode} satisfies ServerEvent);return;
    }
    if(message.type==='ping'){socket.emit('event',{type:'pong',nonce:message.nonce} satisfies ServerEvent);return;}
    const room=rooms.roomFor(socket.id);if(!room)return;
    if(message.type==='input')room.setInput(socket.id,message.input);
    else if(message.type==='statUpgrade'&&!room.upgradeStat(socket.id,message.stat))socket.emit('event',{type:'notice',message:'Upgrade unavailable'} satisfies ServerEvent);
    else if(message.type==='classUpgrade'&&!room.upgradeClass(socket.id,message.tankClass))socket.emit('event',{type:'notice',message:'Class unavailable'} satisfies ServerEvent);
    else if(message.type==='respawn')room.respawn(socket.id);
  });
  if(process.env.NODE_ENV!=='production'&&process.env.ENABLE_DEV_CONTROLS==='true')socket.on('dev',(action:unknown)=>{const room=rooms.roomFor(socket.id);if(!room||typeof action!=='string')return;if(action==='xp'){const p=room.world.players.get(socket.id);if(p){p.xp+=5000;p.level=Math.min(45,p.level+10);p.refreshDerived();}}else if(action==='bot')room.addBot();});
  socket.on('disconnect',()=>rooms.leave(socket.id));
});

server.listen(port,()=>console.log(`TankForge Arena listening on http://localhost:${port}`));
const shutdown=()=>{rooms.stop();io.close();server.close(()=>process.exit(0));};process.on('SIGTERM',shutdown);process.on('SIGINT',shutdown);
