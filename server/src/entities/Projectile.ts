import type { ProjectileView, Team, Vec2 } from '@tankforge/shared';
export class Projectile implements ProjectileView {
  readonly kind='bullet' as const; angle:number; health:number;spawnedAt=Date.now();#hitIds=new Set<string>();
  constructor(public id:string,public position:Vec2,public velocity:Vec2,public radius:number,public team:Team,public ownerId:string,public damage:number,public penetration:number,public expiresAt:number){this.angle=Math.atan2(velocity.y,velocity.x);this.health=penetration;}
  hasHit(id:string){return this.#hitIds.has(id);}
  registerHit(id:string){if(this.#hitIds.has(id))return false;this.#hitIds.add(id);this.penetration-=1;this.health=this.penetration;return true;}
}
