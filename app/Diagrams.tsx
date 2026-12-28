import type { Group } from "./model";

function dot(x:number,y:number,r=3.2,key=0,solid=false) {
  return <circle key={key} cx={x} cy={y} r={r} fill={solid?"currentColor":"var(--paper,white)"} stroke="currentColor" strokeWidth={1.7}/>;
}
function graph(){
  return <>
    <g stroke="currentColor" strokeWidth=".75" opacity=".28">
      {Array.from({length:9},(_,i)=><path key={i} d={`M${26+i*12} 11v96 M26 ${11+i*12}h96`}/>)}
    </g>
    <path d="M26 107 L74 83 98 59 122 11 122 107Z" fill="currentColor" opacity=".072"/>
    <path d="M26 6V107H128" stroke="currentColor" opacity=".68" strokeWidth="1.3"/>
    <path d="M26 107L122 11" stroke="currentColor" strokeDasharray="3.5 3.5" opacity=".58"/>
    <path d="M26 107L74 83 98 59 122 11" stroke="currentColor" strokeWidth="2.6"/>
    {[[26,107],[74,83],[98,59],[122,11]].map(([x,y],i)=>dot(x,y,3.4,i,i===0||i===3))}
    <g fill="currentColor" fontFamily="Georgia" fontSize="11"><text x="14" y="117">0</text><text x="120" y="119">1</text><text x="14" y="15">1</text></g>
  </>;
}
function circle(){
  return <g transform="translate(74 60)">
    <circle r="48" stroke="currentColor" strokeWidth="1.8"/>
    {Array.from({length:64},(_,i)=><path key={i} d={i%4?"M0-51v-2":"M0-51v-5"} opacity={i%4?".32":".68"} stroke="currentColor" transform={`rotate(${i*5.625})`}/>)}
    <path d="M-48 0H48M0-48V48" stroke="currentColor" opacity=".55" strokeDasharray="3 3"/>
    <g stroke="currentColor">
      {[0,90,180,270].map((a,i)=><g transform={`rotate(${a})`} key={i}>
        <path d="M0-48 Q0 0 48 0 A48 48 0 0 0 0 -48" strokeWidth="1.4" fill="currentColor" fillOpacity={i%2?".035":".12"}/>
        <path d="M0-48 Q1-27 33.94 -33.94 Q27-1 48 0" strokeWidth="1" opacity=".57"/>
        {dot(33.94,-33.94,2.6,0)}
        {dot(0,-48,3.2,1,true)}
      </g>)}
    </g>{dot(0,0,2,0,true)}
  </g>;
}
function tree(){
  const points=(n:number)=>Array.from({length:2**n},(_,i)=>[6+(i+.5)*136/(2**n),12+n*27]);
  return <>
    {[0,1,2].map(n=>points(n).map(([x,y],i)=>{
      const delta=34/(2**n);
      return <path key={n+"-"+i} d={`M${x-delta} ${y+27}L${x} ${y}l${delta} 27`} stroke="currentColor" strokeWidth={2.1-.28*n} strokeLinejoin="round"/>;
    }))}
    {[0,1,2,3].map(n=><g key={n}>{points(n).map(([x,y],i)=>dot(x,y,4.3-.42*n,i,n===0 || n===3))}</g>)}
    {points(3).map(([x],i)=><path key={i} d={`M${x-5} 106h10 M${x-5} 111h3 m4 0h3`} strokeWidth="2" opacity=".65" stroke="currentColor"/>)}
  </>;
}
export function Diagram({group}:{group:Group}){
  return <svg aria-hidden="true" className="diagram" viewBox="0 0 148 122" fill="none" strokeLinecap="round">{group==="F"?graph():group==="T"?circle():tree()}</svg>;
}
