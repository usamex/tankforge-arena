import { randomUUID } from 'node:crypto';
import type { Server, Socket } from 'socket.io';
import type { GameMode, RoomInfo } from '@tankforge/shared';
import { GameRoom } from './GameRoom.js';

export interface RoomConfig { capacity:number;maxPlayers:number;bots:number;tickRate:number;snapshotRate:number }
export class RoomManager {
  readonly rooms=new Map<string,GameRoom>();private readonly socketRooms=new Map<string,string>();
  constructor(private readonly io:Server,private readonly config:RoomConfig){}
  join(socket:Socket,name:string,mode:GameMode){
    this.leave(socket.id);if(this.totalHumans>=this.config.maxPlayers)return null;let room=[...this.rooms.values()].filter(r=>r.mode===mode&&!r.isFull).sort((a,b)=>b.humanCount-a.humanCount)[0];
    if(!room){room=new GameRoom(`${mode}-${randomUUID().slice(0,8)}`,mode,this.config.capacity,this.io,this.config.bots,this.config.tickRate,this.config.snapshotRate);this.rooms.set(room.id,room);}
    const player=room.join(socket,name);this.socketRooms.set(socket.id,room.id);return {room,player};
  }
  get totalHumans(){return [...this.rooms.values()].reduce((total,room)=>total+room.humanCount,0);}
  leave(socketId:string){const id=this.socketRooms.get(socketId);if(!id)return;const room=this.rooms.get(id);room?.leave(socketId);this.socketRooms.delete(socketId);if(room?.humanCount===0){room.stop();this.rooms.delete(id);}}
  roomFor(socketId:string){const id=this.socketRooms.get(socketId);return id?this.rooms.get(id):undefined;}
  list():RoomInfo[]{return [...this.rooms.values()].map(r=>({id:r.id,mode:r.mode,players:r.humanCount,capacity:r.capacity}));}
  stop(){for(const room of this.rooms.values())room.stop();this.rooms.clear();}
}
