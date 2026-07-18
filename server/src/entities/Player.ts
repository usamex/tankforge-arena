import { GAME, TANK_CLASSES, availableStatPoints, clamp, emptyStats, statMultiplier, type InputIntent, type PlayerView, type StatKey, type TankClass, type Team, type Vec2 } from '@tankforge/shared';

export class Player implements PlayerView {
  velocity={x:0,y:0};aim=0;radius:number=GAME.player.radius;health:number=GAME.player.baseHealth;maxHealth:number=GAME.player.baseHealth;
  level=1;xp=0;score=0;tankClass:TankClass='basic';stats=emptyStats();statPoints=0;alive=true;protectedUntil=0;opacity:number=1;lastInputSeq=0;flashUntil=0;
  input:InputIntent={seq:0,movement:{x:0,y:0},aim:0,cursor:{x:0,y:0},firing:false,autoFire:false,clientTime:0};
  lastFireAt=0;spawnedAt=Date.now();lastMovedAt=Date.now();cannonIndex=0;lastDamageAt=0;
  constructor(public id:string,public name:string,public position:Vec2,public team:Team,public isBot=false){this.protectedUntil=Date.now()+GAME.player.spawnProtectionMs;}
  refreshDerived(){this.maxHealth=GAME.player.baseHealth*statMultiplier('maxHealth',this.stats.maxHealth);this.health=Math.min(this.health,this.maxHealth);this.statPoints=availableStatPoints(this.level,this.stats);}
  update(dt:number,now:number){
    if(!this.alive)return;
    const move=this.input.movement,magnitude=Math.hypot(move.x,move.y)||1,movementMultiplier=statMultiplier('moveSpeed',this.stats.moveSpeed),accel=GAME.player.acceleration*movementMultiplier;
    this.velocity.x+=move.x/magnitude*accel*dt;this.velocity.y+=move.y/magnitude*accel*dt;
    const propulsion=TANK_CLASSES[this.tankClass].propulsion??0;if(propulsion&&this.input.firing){this.velocity.x+=Math.cos(this.aim)*accel*propulsion*dt;this.velocity.y+=Math.sin(this.aim)*accel*propulsion*dt;}
    const drag=Math.exp(-GAME.player.drag*dt);this.velocity.x*=drag;this.velocity.y*=drag;
    const max=GAME.player.maxSpeed*statMultiplier('moveSpeed',this.stats.moveSpeed),speed=Math.hypot(this.velocity.x,this.velocity.y);
    if(speed>max){this.velocity.x=this.velocity.x/speed*max;this.velocity.y=this.velocity.y/speed*max;}
    this.position.x=clamp(this.position.x+this.velocity.x*dt,this.radius,GAME.arena.width-this.radius);
    this.position.y=clamp(this.position.y+this.velocity.y*dt,this.radius,GAME.arena.height-this.radius);
    if(speed>8)this.lastMovedAt=now;
    const stealth=TANK_CLASSES[this.tankClass].stealth;this.opacity=stealth?clamp(.18+(now-this.lastMovedAt)/4000,0.18,1):1;
    if(now-this.lastDamageAt>3500)this.health=Math.min(this.maxHealth,this.health+GAME.player.regenPerSecond*statMultiplier('regen',this.stats.regen)*dt);
    this.aim=this.input.aim;this.lastInputSeq=this.input.seq;
  }
  canUpgrade(stat:StatKey){return this.alive&&this.statPoints>0&&this.stats[stat]<GAME.maxStat;}
}
