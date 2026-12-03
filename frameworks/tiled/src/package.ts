import {tiledDefaults} from './defaults.ts';
import type {TiledMap} from './tiled.ts';
// ZIP STORE keeps the portable Tiled package dependency-free; PNGs are already compressed.
const table=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0});
const crc=(b:Uint8Array)=>{let n=0xffffffff;for(const x of b)n=table[(n^x)&255]^(n>>>8);return(n^0xffffffff)>>>0};
export function zipFiles(files:{name:string;data:Uint8Array}[]):Blob{
 const parts:Uint8Array[]=[],central:Uint8Array[]=[];let offset=0;
 for(const file of files){const name=new TextEncoder().encode(file.name),sum=crc(file.data),header=new Uint8Array(30+name.length),h=new DataView(header.buffer);h.setUint32(0,0x04034b50,true);h.setUint16(4,20,true);h.setUint16(6,0x800,true);h.setUint32(14,sum,true);h.setUint32(18,file.data.length,true);h.setUint32(22,file.data.length,true);h.setUint16(26,name.length,true);header.set(name,30);parts.push(header,file.data);
  const entry=new Uint8Array(46+name.length),e=new DataView(entry.buffer);e.setUint32(0,0x02014b50,true);e.setUint16(4,20,true);e.setUint16(6,20,true);e.setUint16(8,0x800,true);e.setUint32(16,sum,true);e.setUint32(20,file.data.length,true);e.setUint32(24,file.data.length,true);e.setUint16(28,name.length,true);e.setUint32(42,offset,true);entry.set(name,46);central.push(entry);offset+=header.length+file.data.length;
 }
 const size=central.reduce((n,e)=>n+e.length,0),end=new Uint8Array(22),e=new DataView(end.buffer);e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,size,true);e.setUint32(16,offset,true);return new Blob([...parts,...central,end].map(part=>new Uint8Array(part).buffer),{type:'application/zip'});
}
export async function tiledPackage(source:TiledMap){const map=tiledDefaults(structuredClone(source)),files:{name:string;data:Uint8Array}[]=[];const seen=new Map<string,string>();
 for(const set of map.tilesets)for(const tile of set.tiles??[]){if(!tile.image)continue;let name=seen.get(tile.image);if(!name){name='imagenes/tile-'+seen.size+'.png';seen.set(tile.image,name);const r=await fetch(tile.image);if(!r.ok)throw Error('No se pudo empaquetar '+tile.image);files.push({name,data:new Uint8Array(await r.arrayBuffer())})}tile.image=name}
 files.push({name:'escenario.tmj',data:new TextEncoder().encode(JSON.stringify(map,null,2))},{name:'LEEME.txt',data:new TextEncoder().encode('Abrir escenario.tmj en Tiled. Mantener la carpeta imagenes. Los materiales Kenney son CC0; los personajes y fondos propios de Sofia conservan su autoria. Este paquete es una prueba de terreno, no modifica la aventura ni sus dialogos.\n')});return zipFiles(files);
}
