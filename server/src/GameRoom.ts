import type { Server, Socket } from 'socket.io';
import { sanitizeName, type GameMode, type InputIntent, type ServerEvent, type StatKey, type TankClass } from '@tankforge/shared';
import { GameWorld } from './GameWorld.js';

export class GameRoom {
  readonly world:GameWorld;private tickTimer?:NodeJS.Timeout;private snapshotTimer?:NodeJS.Timeout;
  private readonly socketIds=new Set<string>();private botCounter=0;
  constructor(readonly id:string,readonly mode:GameMode,readonly capacity:number,private readonly io:Server,botCount:number,private readonly tickRate:number,private readonly snapshotRate:number){
    this.world=new GameWorld(mode,{death:(id,killer,score,survivalMs)=>this.emitEvent(id,{type:'death',killer,score,survivalMs}),notice:(id,message)=>this.emitEvent(id,{type:'notice',message})});
    for(let i=0;i<botCount;i++)this.addBot();this.start();
  }
  get humanCount(){return this.socketIds.size;}
  get isFull(){return this.humanCount>=this.capacity;}
  join(socket:Socket,name:string){this.socketIds.add(socket.id);socket.join(this.id);const player=this.world.addPlayer(socket.id,sanitizeName(name));return player;}
  leave(socketId:string){this.socketIds.delete(socketId);this.world.removePlayer(socketId);}
  setInput(id:string,input:InputIntent){return this.world.setInput(id,input);}
  upgradeStat(id:string,stat:StatKey){return this.world.requestStat(id,stat);}
  upgradeClass(id:string,tankClass:TankClass){return this.world.requestClass(id,tankClass);}
  respawn(id:string){return this.world.respawn(id);}
  addBot(){if(this.world.players.size>=this.capacity+12)return;const id=`bot-${this.id}-${this.botCounter++}`;this.world.addPlayer(id,['Rivet','Copper','Atlas','Nova','Sprocket','Ember'][this.botCounter%6]!,true);}
  stop(){if(this.tickTimer)clearInterval(this.tickTimer);if(this.snapshotTimer)clearInterval(this.snapshotTimer);}
  private start(){this.tickTimer=setInterval(()=>this.world.update(1/this.tickRate),1000/this.tickRate);this.snapshotTimer=setInterval(()=>{for(const id of this.socketIds)this.io.to(id).emit('snapshot',this.world.snapshot(id));},1000/this.snapshotRate);}
  private emitEvent(id:string,event:ServerEvent){this.io.to(id).emit('event',event);}
}
