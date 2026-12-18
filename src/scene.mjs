import * as T from '../vendor/three.module.min.js';
import {lights,clear} from './forge.mjs';
import {Optics,View} from './lens.mjs';
import {MAPS} from './net.mjs';
import {ITEMS} from './catalog.mjs';
import {createTerrain} from './terrain.mjs';
import {Overlay,pick} from './hud.mjs';
import {Actors,Sparks,Routes,Area} from './visuals.mjs';

export class Theater{
  constructor(canvas,hud){
    this.lens=new Optics(canvas);this.view=new View();
    this.overlay=new Overlay(hud,this.view);
    this.canvas=canvas;this.low=false;
  }
  resize(w,h,u,exporting=false){
    this.w=w;this.h=h;this.u=u;
    this.lens.resize(w,h,this.low&&!exporting);this.view.resize(w,h,u);this.overlay.resize(w,h);
  }
  reset(){
    if(this.stage){
      this.sun.shadow.dispose();clear(this.stage);
    }
    this.stage=new T.Scene();
  }
  use(map){
    this.reset();
    this.map=map;this.sun=lights(this.stage,map.index,true);
    this.view.setMap(map);
    this.env=createTerrain(this.stage,map);
    const world=this.env.world;
    this.actors=new Actors(world);this.view.actors=this.actors.models;this.routes=new Routes(world);this.area=new Area(world);this.fx=new Sparks(world);
  }
  draw(game,ui,time=game.time){
    const v=this.view,p=ui.preview;
    this.env.update(time,game);
    this.actors.populate(game,ui,time);
    this.routes.update(game,p,time);
    this.fx.paint(game,ui,time,this.actors.models);
    const q=p?.type==='slow'&&p.tile?{...p.tile,type:'slow',s:ITEMS.slow}:p?.ghost||ui.selected;
    this.area.set(q,time);
    this.lens.draw(this.stage,v.camera,v.scale,.84);
    this.overlay.paint(game,ui,time);
  }
  pick(g,x,y,tool,ignoreUnits=false){
    if(!tool&&!ignoreUnits){
      const o=this.overlay.healthAt(x,y);
      if(o&&!o.dead)return {k:o.k??null,obj:o,pos:this.view.ground(x,y)};
    }
    const k=this.overlay.tagAt(x,y);
    if(k!=null&&!(tool==='turn'||tool==='sell'))return {k,obj:g.map.tiles.get(k),pos:this.view.ground(x,y)};
    return pick(this.view,g,x,y,tool,ignoreUnits);
  }
}
