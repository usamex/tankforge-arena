import type { Vec2 } from '@tankforge/shared';

export interface SpatialItem { id:string; position:Vec2; radius:number }

export class SpatialHash<T extends SpatialItem> {
  private readonly cells = new Map<string, Set<T>>();
  constructor(readonly cellSize=160) {}
  clear(){ this.cells.clear(); }
  private key(x:number,y:number){ return `${x},${y}`; }
  insert(item:T){
    const minX=Math.floor((item.position.x-item.radius)/this.cellSize), maxX=Math.floor((item.position.x+item.radius)/this.cellSize);
    const minY=Math.floor((item.position.y-item.radius)/this.cellSize), maxY=Math.floor((item.position.y+item.radius)/this.cellSize);
    for(let x=minX;x<=maxX;x++) for(let y=minY;y<=maxY;y++){
      const key=this.key(x,y); let cell=this.cells.get(key); if(!cell){cell=new Set();this.cells.set(key,cell);} cell.add(item);
    }
  }
  rebuild(items:Iterable<T>){this.clear(); for(const item of items)this.insert(item);}
  queryCircle(position:Vec2,radius:number){
    const result=new Set<T>();
    const minX=Math.floor((position.x-radius)/this.cellSize), maxX=Math.floor((position.x+radius)/this.cellSize);
    const minY=Math.floor((position.y-radius)/this.cellSize), maxY=Math.floor((position.y+radius)/this.cellSize);
    for(let x=minX;x<=maxX;x++) for(let y=minY;y<=maxY;y++) for(const item of this.cells.get(this.key(x,y))??[]) result.add(item);
    return [...result];
  }
  queryRect(min:Vec2,max:Vec2){
    const result=new Set<T>();
    for(let x=Math.floor(min.x/this.cellSize);x<=Math.floor(max.x/this.cellSize);x++)
      for(let y=Math.floor(min.y/this.cellSize);y<=Math.floor(max.y/this.cellSize);y++)
        for(const item of this.cells.get(this.key(x,y))??[]) result.add(item);
    return [...result];
  }
  cellCount(){return this.cells.size;}
}
