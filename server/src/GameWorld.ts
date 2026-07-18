import { randomUUID } from 'node:crypto';
import {
  GAME,TANK_CLASSES,circlesOverlap,distanceSq,normalize,statMultiplier,type GameMode,type ParticleView,
  type PlayerView,type ProjectileView,type ShapeKind,type StatKey,type TankClass,type Team,type WorldSnapshot,
} from '@tankforge/shared';
import { BotController } from './BotController.js';
import { SpatialHash } from './SpatialHash.js';
import { Drone } from './entities/Drone.js';
import { Player } from './entities/Player.js';
import { Projectile } from './entities/Projectile.js';
import { Shape } from './entities/Shape.js';
import { bodyDamage,damageXp,grantXp,killReward,projectileDurability,upgradeClass,upgradeStat } from './progression.js';
import { canDamage,resolveCircleCollision,safeSpawn } from './rules.js';

type WorldEntity=Player|Shape|Projectile|Drone;
export interface WorldHooks { death:(playerId:string,killer:string,score:number,survivalMs:number)=>void; notice:(playerId:string,message:string)=>void }

export class GameWorld {
  readonly width=GAME.arena.width;readonly height=GAME.arena.height;
  readonly players=new Map<string,Player>();readonly projectiles=new Map<string,Projectile>();readonly shapes=new Map<string,Shape>();readonly drones=new Map<string,Drone>();readonly bots=new Map<string,BotController>();
  readonly particles:ParticleView[]=[];private readonly spatial=new SpatialHash<WorldEntity>(180);tick=0;
  private lastShapeSpawn=0;
  constructor(readonly mode:GameMode,private readonly hooks:WorldHooks){for(let i=0;i<GAME.targetShapes;i++)this.spawnShape();}
  addPlayer(id:string,name:string,isBot=false){
    const team=this.chooseTeam(),position=safeSpawn([...this.players.values()],this.mode,team),player=new Player(id,name,position,team,isBot);
    this.players.set(id,player);if(isBot)this.bots.set(id,new BotController(player));return player;
  }
  removePlayer(id:string){this.players.delete(id);this.bots.delete(id);for(const [key,p] of this.projectiles)if(p.ownerId===id)this.projectiles.delete(key);for(const [key,d] of this.drones)if(d.ownerId===id)this.drones.delete(key);}
  private chooseTeam():Team {if(this.mode==='ffa')return 'none';let red=0,blue=0;for(const p of this.players.values()){if(p.team==='red')red++;else if(p.team==='blue')blue++;}return red<=blue?'red':'blue';}
  hostile(a:Player,b:Player){return canDamage(a.id,a.team,b.id,b.team,this.mode);}
  setInput(id:string,input:Player['input']){const p=this.players.get(id);if(!p||!p.alive||input.seq<=p.lastInputSeq)return false;p.input=input;return true;}
  requestStat(id:string,stat:StatKey){const p=this.players.get(id);return p?upgradeStat(p,stat):false;}
  requestClass(id:string,tankClass:TankClass){const p=this.players.get(id);return p?upgradeClass(p,tankClass):false;}
  respawn(id:string){const p=this.players.get(id);if(!p||p.alive)return false;const fresh=new Player(p.id,p.name,safeSpawn([...this.players.values()].filter(x=>x.alive),this.mode,p.team),p.team,p.isBot);this.players.set(id,fresh);if(p.isBot)this.bots.set(id,new BotController(fresh));return true;}
  update(dt:number,now=Date.now()){
    this.tick++;for(const bot of this.bots.values())bot.update(this,now);for(const p of this.players.values())p.update(dt,now);
    this.resolvePlayerCollisions(now);this.fireWeapons(now);this.updateDrones(dt,now);for(const s of this.shapes.values())s.update(dt);
    for(const p of this.projectiles.values()){p.position.x+=p.velocity.x*dt;p.position.y+=p.velocity.y*dt;if(now>=p.expiresAt||p.position.x<0||p.position.y<0||p.position.x>this.width||p.position.y>this.height)this.projectiles.delete(p.id);}
    this.rebuildSpatial();this.resolveProjectileHits(now);this.resolveDroneHits(now);
    if(this.shapes.size<GAME.targetShapes&&now-this.lastShapeSpawn>30){this.spawnShape();this.lastShapeSpawn=now;}
    for(let i=this.particles.length-1;i>=0;i--){const q=this.particles[i]!;q.position.x+=q.velocity.x*dt;q.position.y+=q.velocity.y*dt;if(q.expiresAt<=now)this.particles.splice(i,1);}
  }
  private rebuildSpatial(){this.spatial.rebuild([...this.players.values()].filter(p=>p.alive));for(const s of this.shapes.values())this.spatial.insert(s);for(const p of this.projectiles.values())this.spatial.insert(p);for(const d of this.drones.values())this.spatial.insert(d);}
  private resolvePlayerCollisions(now:number){
    const alive=[...this.players.values()].filter(p=>p.alive);const hash=new SpatialHash<Player>(100);hash.rebuild(alive);const shapeHash=new SpatialHash<Shape>(140);shapeHash.rebuild(this.shapes.values());
    for(const p of alive){
      for(const other of hash.queryCircle(p.position,p.radius*2.2))if(other.id>p.id&&circlesOverlap(p.position,p.radius,other.position,other.radius)){
        resolveCircleCollision(p,other);if(this.hostile(p,other)){this.damagePlayer(p,bodyDamage(other)*.35,other,now);this.damagePlayer(other,bodyDamage(p)*.35,p,now);}
      }
      for(const shape of shapeHash.queryCircle(p.position,p.radius+40))if(distanceSq(p.position,shape.position)<(p.radius+shape.radius+5)**2&&circlesOverlap(p.position,p.radius,shape.position,shape.radius)){
        resolveCircleCollision(p,shape,.7);const cfg=GAME.shape[shape.kind];this.damagePlayer(p,cfg.bodyDamage*.22,undefined,now);this.damageShape(shape,bodyDamage(p)*.15,p,now);
      }
    }
  }
  private fireWeapons(now:number){
    for(const p of this.players.values()){
      if(!p.alive||(!p.input.firing&&!p.input.autoFire))continue;const cfg=TANK_CLASSES[p.tankClass];if(cfg.drones&&!cfg.cannons.length)continue;
      const interval=GAME.bullet.reloadMs*cfg.reload/statMultiplier('reload',p.stats.reload);if(now-p.lastFireAt<interval)continue;p.lastFireAt=now;
      const sequential=cfg.cannons.some(c=>c.delay>0);const cannons=sequential?[cfg.cannons[p.cannonIndex++%cfg.cannons.length]!]:cfg.cannons;
      for(const cannon of cannons){
        const angle=p.aim+cannon.angle+(Math.random()-.5)*cannon.spread;const nx=Math.cos(angle),ny=Math.sin(angle),px=-ny,py=nx;
        const position={x:p.position.x+nx*(p.radius+cannon.length*.65)+px*cannon.offset,y:p.position.y+ny*(p.radius+cannon.length*.65)+py*cannon.offset};
        const speed=GAME.bullet.speed*cfg.bulletSpeed*statMultiplier('bulletSpeed',p.stats.bulletSpeed),scale=cannon.scale;
        const id=randomUUID();this.projectiles.set(id,new Projectile(id,position,{x:nx*speed+p.velocity.x*.2,y:ny*speed+p.velocity.y*.2},GAME.bullet.radius*Math.sqrt(scale),p.team,p.id,GAME.bullet.damage*cfg.damage*scale*statMultiplier('bulletDamage',p.stats.bulletDamage),projectileDurability(p)*Math.sqrt(scale),now+GAME.bullet.lifetimeMs*cfg.fov));
        p.velocity.x-=nx*cfg.recoil*14*scale;p.velocity.y-=ny*cfg.recoil*14*scale;
      }
    }
  }
  private updateDrones(dt:number,now:number){
    for(const p of this.players.values()){
      if(!p.alive)continue;const max=TANK_CLASSES[p.tankClass].drones??0;const owned=[...this.drones.values()].filter(d=>d.ownerId===p.id);
      if(owned.length<max&&now-p.spawnedAt>owned.length*650){const id=randomUUID();this.drones.set(id,new Drone(id,p.id,p.team,{...p.position},owned.length));}
    }
    for(const d of this.drones.values()){
      const owner=this.players.get(d.ownerId);if(!owner?.alive){this.drones.delete(d.id);continue;}
      const attacking=owner.input.firing||owner.input.autoFire,orbit=owner.aim+d.slot*(Math.PI*2/Math.max(1,TANK_CLASSES[owner.tankClass].drones??1))+now*.00055;
      const target=attacking?owner.input.cursor:{x:owner.position.x+Math.cos(orbit)*95,y:owner.position.y+Math.sin(orbit)*95};
      const dir=normalize({x:target.x-d.position.x,y:target.y-d.position.y}),speed=attacking?330:260;
      d.velocity.x+=(dir.x*speed-d.velocity.x)*Math.min(1,dt*4);d.velocity.y+=(dir.y*speed-d.velocity.y)*Math.min(1,dt*4);d.position.x+=d.velocity.x*dt;d.position.y+=d.velocity.y*dt;d.angle=Math.atan2(d.velocity.y,d.velocity.x);
    }
  }
  private resolveProjectileHits(now:number){
    for(const bullet of [...this.projectiles.values()]){
      for(const entity of this.spatial.queryCircle(bullet.position,bullet.radius+45)){
        if(!this.projectiles.has(bullet.id)||entity.id===bullet.id||bullet.hasHit(entity.id))continue;
        if(entity instanceof Shape&&circlesOverlap(bullet.position,bullet.radius,entity.position,entity.radius)){const owner=this.players.get(bullet.ownerId);if(owner)this.damageShape(entity,bullet.damage,owner,now);bullet.registerHit(entity.id);}
        else if(entity instanceof Player&&entity.alive&&canDamage(bullet.ownerId,bullet.team,entity.id,entity.team,this.mode)&&circlesOverlap(bullet.position,bullet.radius,entity.position,entity.radius)){
          const owner=this.players.get(bullet.ownerId);this.damagePlayer(entity,bullet.damage,owner,now);if(owner)grantXp(owner,damageXp(bullet.damage));bullet.registerHit(entity.id);
        }
        if(bullet.penetration<=0)this.projectiles.delete(bullet.id);
      }
    }
  }
  private resolveDroneHits(now:number){
    for(const d of this.drones.values())for(const entity of this.spatial.queryCircle(d.position,d.radius+40)){
      const owner=this.players.get(d.ownerId);if(!owner||entity.id===d.id)continue;
      if(entity instanceof Shape&&circlesOverlap(d.position,d.radius,entity.position,entity.radius))this.damageShape(entity,d.damage*.12,owner,now);
      if(entity instanceof Player&&entity.alive&&this.hostile(owner,entity)&&circlesOverlap(d.position,d.radius,entity.position,entity.radius))this.damagePlayer(entity,d.damage*.12,owner,now);
    }
  }
  private damageShape(shape:Shape,damage:number,owner:Player,now:number){shape.health-=damage;shape.flashUntil=now+90;const push=normalize({x:shape.position.x-owner.position.x,y:shape.position.y-owner.position.y});shape.velocity.x+=push.x*25;shape.velocity.y+=push.y*25;if(shape.health<=0){const cfg=GAME.shape[shape.kind];grantXp(owner,cfg.xp);this.explode(shape.position,cfg.color,8);this.shapes.delete(shape.id);}}
  private damagePlayer(target:Player,damage:number,attacker:Player|undefined,now:number){if(now<target.protectedUntil||!target.alive)return;target.health-=damage;target.lastDamageAt=now;target.flashUntil=now+100;if(target.health<=0){target.alive=false;target.health=0;const reward=attacker?killReward(target):0;if(attacker)grantXp(attacker,reward);this.explode(target.position,target.team==='red'?'#ef6673':target.team==='blue'?'#53a8e8':'#50b9a8',18);this.hooks.death(target.id,attacker?.name??'the arena',target.score,now-target.spawnedAt);}}
  private explode(position:{x:number;y:number},color:string,count:number){for(let i=0;i<count;i++){const a=Math.random()*Math.PI*2,s=40+Math.random()*160;this.particles.push({id:randomUUID(),position:{...position},velocity:{x:Math.cos(a)*s,y:Math.sin(a)*s},color,expiresAt:Date.now()+350+Math.random()*400});}}
  private spawnShape(){const r=Math.random();const kind:ShapeKind=r<GAME.shape.square.weight?'square':r<GAME.shape.square.weight+GAME.shape.triangle.weight?'triangle':'pentagon';const shape=new Shape(randomUUID(),kind,{x:100+Math.random()*(this.width-200),y:100+Math.random()*(this.height-200)});this.shapes.set(shape.id,shape);}
  snapshot(selfId:string):WorldSnapshot{
    const self=this.players.get(selfId),fov=(self?TANK_CLASSES[self.tankClass].fov:1),halfW=900*fov,halfH=600*fov;
    const nearby=self?this.spatial.queryRect({x:self.position.x-halfW,y:self.position.y-halfH},{x:self.position.x+halfW,y:self.position.y+halfH}):[];
    const ids=new Set(nearby.map(x=>x.id));if(self)ids.add(self.id);
    const players=[...this.players.values()].filter(p=>p.alive&&ids.has(p.id)).map(p=>({...p,position:{...p.position},velocity:{...p.velocity},input:undefined} as unknown as PlayerView));
    const projectiles:ProjectileView[]=[...[...this.projectiles.values()].filter(p=>ids.has(p.id)),...[...this.drones.values()].filter(d=>ids.has(d.id))].map(p=>({...p,position:{...p.position},velocity:{...p.velocity}}));
    const shapes=[...this.shapes.values()].filter(s=>ids.has(s.id)).map(s=>({...s,position:{...s.position},velocity:{...s.velocity}}));
    const ranked=[...this.players.values()].filter(p=>p.alive).sort((a,b)=>b.score-a.score);const leaderboard=ranked.slice(0,10).map(p=>({id:p.id,name:p.name,score:p.score,team:p.team,level:p.level}));
    const leaderPlayer=ranked[0];const leader=leaderPlayer?{id:leaderPlayer.id,name:leaderPlayer.name,position:{...leaderPlayer.position},velocity:{...leaderPlayer.velocity},team:leaderPlayer.team}:null;
    let red=0,blue=0;for(const p of this.players.values()){if(p.team==='red')red+=p.score;if(p.team==='blue')blue+=p.score;}
    return {tick:this.tick,serverTime:Date.now(),selfId,players,projectiles,shapes,particles:this.particles.map(p=>({...p,position:{...p.position},velocity:{...p.velocity}})),leaderboard,leader,teamScores:{red,blue},arena:{...GAME.arena}};
  }
  debugStats(){return {tick:this.tick,players:this.players.size,shapes:this.shapes.size,projectiles:this.projectiles.size,cells:this.spatial.cellCount()};}
}
