import { io,type Socket } from 'socket.io-client';
import { STAT_KEYS,type GameMode,type ServerEvent,type StatKey,type TankClass,type WorldSnapshot } from '@tankforge/shared';
import { AudioManager } from './AudioManager.js';
import { InputManager } from './InputManager.js';
import { Prediction } from './Prediction.js';
import { Renderer,type RenderSettings } from './Renderer.js';

export interface ClientCallbacks {snapshot:(snapshot:WorldSnapshot)=>void;event:(event:ServerEvent)=>void;connection:(connected:boolean)=>void;autoFire:(enabled:boolean)=>void;tree:()=>void}
export class GameClient {
  readonly audio=new AudioManager();readonly prediction=new Prediction();private socket:Socket|undefined;private input:InputManager|undefined;private renderer:Renderer|undefined;private timer:number|undefined;private latest:WorldSnapshot|undefined;private older:WorldSnapshot|undefined;ping=0;
  constructor(private readonly callbacks:ClientCallbacks,private readonly settings:()=>RenderSettings){}
  connect(canvas:HTMLCanvasElement,name:string,mode:GameMode){
    this.disconnect();const url=import.meta.env.VITE_SERVER_URL as string|undefined;this.socket=io(url||undefined,{transports:['websocket','polling'],reconnection:true});
    this.socket.on('connect',()=>{this.callbacks.connection(true);this.send({type:'join',name,mode});this.measurePing();});this.socket.on('disconnect',()=>this.callbacks.connection(false));
    this.socket.on('snapshot',(snapshot:WorldSnapshot)=>{const previous=this.latest,oldSelf=previous?.players.find(p=>p.id===previous.selfId),self=snapshot.players.find(p=>p.id===snapshot.selfId);if(previous&&self){if(snapshot.projectiles.some(p=>p.kind==='bullet'&&p.ownerId===self.id&&!previous.projectiles.some(old=>old.id===p.id)))this.audio.play('shoot');if(oldSelf&&self.health<oldSelf.health)this.audio.play('damage');if(oldSelf&&self.level>oldSelf.level)this.audio.play('level');if(snapshot.shapes.some(s=>{const old=previous.shapes.find(x=>x.id===s.id);return old&&s.health<old.health;}))this.audio.play('impact');if(previous.shapes.some(s=>!snapshot.shapes.some(next=>next.id===s.id)))this.audio.play('shapeBreak');}this.older=previous;this.latest=snapshot;if(self)this.prediction.reconcile(self);this.callbacks.snapshot(snapshot);});
    this.socket.on('event',(event:ServerEvent)=>{if(event.type==='pong')this.ping=Math.round(performance.now()-event.nonce);if(event.type==='death')this.audio.play('death');this.callbacks.event(event);});
    this.renderer=new Renderer(canvas,()=>({older:this.older,latest:this.latest}),this.prediction,this.settings,()=>mode);
    this.input=new InputManager(canvas,()=>this.renderer!.camera.screenToWorld(this.input!.pointer,canvas.clientWidth,canvas.clientHeight),input=>{this.prediction.push(input);this.send({type:'input',input});},i=>this.upgradeStat(STAT_KEYS[i]!),()=>this.callbacks.tree());
    this.timer=window.setInterval(()=>{this.input?.tick();this.callbacks.autoFire(this.input?.autoFire??false);},1000/30);
  }
  disconnect(){if(this.timer)clearInterval(this.timer);this.timer=undefined;this.input?.dispose();this.renderer?.dispose();this.socket?.disconnect();this.input=undefined;this.renderer=undefined;this.socket=undefined;this.latest=undefined;this.older=undefined;}
  upgradeStat(stat:StatKey){this.send({type:'statUpgrade',stat});}
  upgradeClass(tankClass:TankClass){this.send({type:'classUpgrade',tankClass});this.audio.play('upgrade');}
  respawn(){this.send({type:'respawn'});}
  dev(action:'xp'|'bot'){this.socket?.emit('dev',action);}
  private send(message:unknown){this.socket?.emit('message',message);}
  private measurePing(){const nonce=performance.now();this.send({type:'ping',nonce});window.setTimeout(()=>this.socket?.connected&&this.measurePing(),2000);}
}
