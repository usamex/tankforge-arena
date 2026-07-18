import { GAME, type ShapeKind, type ShapeView, type Vec2 } from '@tankforge/shared';
export class Shape implements ShapeView {
  velocity={x:0,y:0};rotation=Math.random()*Math.PI*2;flashUntil=0;
  readonly radius:number;readonly maxHealth:number;health:number;
  constructor(public id:string,public kind:ShapeKind,public position:Vec2){const c=GAME.shape[kind];this.radius=c.radius;this.maxHealth=c.health;this.health=c.health;}
  update(dt:number){this.position.x+=this.velocity.x*dt;this.position.y+=this.velocity.y*dt;this.velocity.x*=Math.exp(-2.2*dt);this.velocity.y*=Math.exp(-2.2*dt);this.rotation+=dt*(this.kind==='triangle'?.38:.18);}
}
