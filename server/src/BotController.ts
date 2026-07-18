import { STAT_KEYS, TANK_CLASSES, distanceSq, eligibleClasses, normalize, type Vec2 } from '@tankforge/shared';
import type { GameWorld } from './GameWorld.js';
import type { Player } from './entities/Player.js';

export type BotState='farm'|'chase'|'flee'|'reposition';
export class BotController {
  state:BotState='farm';private target:Vec2={x:0,y:0};private decisionAt=0;
  constructor(readonly player:Player){}
  update(world:GameWorld,now:number){
    if(!this.player.alive)return;
    if(now>=this.decisionAt){this.decide(world,now);this.decisionAt=now+250+Math.random()*250;}
    const danger=[...world.projectiles.values()].filter(p=>p.ownerId!==this.player.id&&distanceSq(p.position,this.player.position)<230**2).sort((a,b)=>distanceSq(a.position,this.player.position)-distanceSq(b.position,this.player.position))[0];
    if(danger){const away=normalize({x:this.player.position.x-danger.position.x,y:this.player.position.y-danger.position.y});this.player.input.movement=away;this.player.input.aim=Math.atan2(-away.y,-away.x);this.player.input.firing=false;return;}
    const direction=normalize({x:this.target.x-this.player.position.x,y:this.target.y-this.player.position.y});
    this.player.input.movement=this.state==='flee'?{x:-direction.x,y:-direction.y}:direction;
    this.player.input.aim=Math.atan2(this.target.y-this.player.position.y,this.target.x-this.player.position.x);
    this.player.input.cursor=this.target;this.player.input.firing=this.state==='farm'||this.state==='chase';this.player.input.seq++;
    if(this.player.statPoints>0)world.requestStat(this.player.id,STAT_KEYS[Math.floor(Math.random()*STAT_KEYS.length)]!);
    const choices=eligibleClasses(this.player.tankClass,this.player.level);if(choices.length)world.requestClass(this.player.id,choices[Math.floor(Math.random()*choices.length)]!);
  }
  private decide(world:GameWorld,now:number){
    const enemies=[...world.players.values()].filter(p=>p.alive&&p.id!==this.player.id&&world.hostile(this.player,p));
    const close=enemies.filter(p=>distanceSq(p.position,this.player.position)<700**2).sort((a,b)=>distanceSq(a.position,this.player.position)-distanceSq(b.position,this.player.position))[0];
    if(this.player.health<this.player.maxHealth*.28&&close){this.state='flee';this.target=close.position;return;}
    if(close&&close.level<=this.player.level+3){this.state='chase';this.target=close.position;return;}
    const shape=[...world.shapes.values()].sort((a,b)=>distanceSq(a.position,this.player.position)-distanceSq(b.position,this.player.position))[0];
    if(shape){this.state='farm';this.target=shape.position;return;}
    this.state='reposition';this.target={x:300+Math.random()*(world.width-600),y:300+Math.random()*(world.height-600)};
    void now;void TANK_CLASSES;
  }
}
