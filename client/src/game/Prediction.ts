import { GAME,clamp,statMultiplier,type InputIntent,type PlayerView,type Vec2 } from '@tankforge/shared';
interface Pending {input:InputIntent;dt:number}
export class Prediction {
  position:Vec2={x:0,y:0};velocity:Vec2={x:0,y:0};private pending:Pending[]=[];private initialized=false;private moveSpeedPoints=0;
  push(input:InputIntent,dt=1/30){this.pending.push({input,dt});this.simulate(input,dt);if(this.pending.length>120)this.pending.shift();}
  reconcile(server:PlayerView){this.position={...server.position};this.velocity={...server.velocity};this.moveSpeedPoints=server.stats.moveSpeed;this.initialized=true;this.pending=this.pending.filter(p=>p.input.seq>server.lastInputSeq);for(const p of this.pending)this.simulate(p.input,p.dt);}
  private simulate(input:InputIntent,dt:number){if(!this.initialized)return;const movementMultiplier=statMultiplier('moveSpeed',this.moveSpeedPoints),drag=Math.exp(-GAME.player.drag*dt),acceleration=GAME.player.acceleration*movementMultiplier;this.velocity.x=(this.velocity.x+input.movement.x*acceleration*dt)*drag;this.velocity.y=(this.velocity.y+input.movement.y*acceleration*dt)*drag;const max=GAME.player.maxSpeed*movementMultiplier,s=Math.hypot(this.velocity.x,this.velocity.y);if(s>max){this.velocity.x=this.velocity.x/s*max;this.velocity.y=this.velocity.y/s*max;}this.position.x=clamp(this.position.x+this.velocity.x*dt,GAME.player.radius,GAME.arena.width-GAME.player.radius);this.position.y=clamp(this.position.y+this.velocity.y*dt,GAME.player.radius,GAME.arena.height-GAME.player.radius);}
}
