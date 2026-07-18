import type { ProjectileView, Team, Vec2 } from '@tankforge/shared';
export class Drone implements ProjectileView {
  readonly kind='drone' as const;radius=12;angle=0;health=36;velocity={x:0,y:0};damage=16;spawnedAt=Date.now();
  constructor(public id:string,public ownerId:string,public team:Team,public position:Vec2,public slot:number){}
}
