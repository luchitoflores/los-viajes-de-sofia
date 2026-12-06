// El orden coincide con las filas de la hoja de sprites.
const phases = [
 {row:0,duration:.75,speed:0},
 {row:1,duration:1.15,speed:.62},
 {row:2,duration:1.7,speed:1.65},
 {row:3,duration:.85,speed:.35},
 {row:4,duration:.95,speed:0,impact:.48,reach:140,height:72},
 {row:5,duration:1.35,speed:0,impact:.78,reach:190,height:53},
 {row:6,duration:1.05,speed:0},
 {row:7,duration:1.05,speed:0,impact:.58,reach:114,height:95},
 {row:10,duration:1.05,speed:.48},
 {row:11,duration:1.45,speed:0,impact:.75},
];
const cycle=phases.reduce((sum,phase)=>sum+phase.duration,0);

export function chainedShadowPhase(time:number){
 let elapsed=time%cycle;
 for(const phase of phases){
  if(elapsed<phase.duration)return {...phase,elapsed};
  elapsed-=phase.duration;
 }
 return {...phases[0],elapsed:0};
}
