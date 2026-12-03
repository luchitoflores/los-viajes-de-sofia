import type {WorldDefinition} from './schema';
import {characterAsset} from './templates.ts';

/** Only textures used by this room. Library entries are not preload instructions. */
export function sceneAssetIds(w:WorldDefinition,scene:string|null){
 const ids=new Set<string>();
 const add=(id:string|undefined)=>{if(id&&w.assets[id])ids.add(id)};
 const room=scene?w.interiors[scene]:undefined;
 add(room?.background??w.terrain);
 if(room?.template==='elevator')add('platform');
 for(const item of room?.items??w.surface.objects)add(characterAsset(w,item));
 for(const enemy of room?.encounters??[])add(enemy.asset);
 const companion=w.journey?.companion;
 if(scene&&companion?.scenes.includes(scene))add(w.characters?.[companion.characterId]?.spriteId);
 return [...ids];
}

export interface SceneVisualPack {
 world:string;
 rooms:Record<string,{background:string;asset:WorldDefinition['assets'][string];replaces:string[];ground:number}>;
}
/** Upgrade recognized shipped art in older drafts; leave custom art and all story data intact. */
export function restoreSceneVisuals(w:WorldDefinition,pack:SceneVisualPack){
 if(w.id!==pack.world)return w;
 for(const [id,visual] of Object.entries(pack.rooms)){
  const room=w.interiors[id];if(!room)continue;
  const current=w.assets[room.background];
  if(room.background!==visual.background&&!visual.replaces.includes(current?.src))continue;
  // A custom replacement saved under the new ID also remains the author's image.
  if(room.background===visual.background&&current?.src!==visual.asset.src&&!visual.replaces.includes(current?.src))continue;
  w.assets[visual.background]=structuredClone(visual.asset);
  room.background=visual.background;room.backgroundGround=visual.ground;
 }
 return w;
}
