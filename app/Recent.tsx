import {useState} from "react";
import {FileText} from "lucide-react";
import {Formula} from "./Reading";
import {groups, type Entry, type Group} from "./model";
import sources from "./recent.json";

const papers=sources;
const years=[...new Set(papers.map(p=>p.date.slice(0,4)))];
const format=new Intl.DateTimeFormat("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"});
const display=(s:string)=>format.format(new Date(s));
const normalize=(v:string)=>v.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f’'\\$]/g,"");

export function recentPapers(entries:Entry[],query:string,year:string,group?:Group){
  const byId=new Map(entries.map(e=>[e.id,e]));
  const words=normalize(query).trim().split(/\s+/);
  return papers.filter(p=>{
    if(!p.date.startsWith(year))return false;
    const links=Object.entries(p.locators).filter(([id])=>byId.has(id)&&(!group||byId.get(id)?.group===group));
    if(!links.length)return false;
    const terms=[p.title,p.authors,p.date,p.note,"arXiv:"+p.arxiv,...links.map(([id,loc])=>[id,loc,byId.get(id)?.title].join(" "))];
    const text=normalize(terms.join(" "));
    return words.every(word=>text.includes(word));
  });
}
export function Recent({entries,query,clear,group}:{entries:Entry[];query:string;clear:()=>void;group?:Group}){
  const [year,setYear]=useState("");
  const results=recentPapers(entries,query,year,group);
  const byId=new Map(entries.map(e=>[e.id,e]));
  return <section className="recent">
    <div className="bar"><div className="heading"><h2>{results.length} {results.length===1?"paper":"papers"}</h2>
      <a className="definition" href={group?"#alphabet/all/"+group:"#alphabet"} onClick={clear}>A–Z Index</a></div>
      <div className="period" role="group" aria-label="Filter by group">{[undefined,...groups].map(g=>
        <button key={g||"all"} aria-pressed={group===g} onClick={()=>{location.hash=g?"recent-"+g:"recent";}}>{g||"All groups"}</button>)}</div>
      <div className="period" role="group" aria-label="Year of first submission">{["",...years].map(y=>
        <button key={y} aria-pressed={year===y} onClick={()=>setYear(y)}>{y||"All years"}</button>)}</div>
    </div>
    {results.length===0?<div className="blank">No matching papers<button className="secondary" onClick={()=>{setYear("");clear();}}>Clear filters</button></div>:
    <div className="library">{results.map(p=>{
      const base="https://arxiv.org/";
      const labels=Object.entries(p.locators).filter((row):row is [string,string]=>typeof row[1]==="string"&&byId.has(row[0])&&(!group||byId.get(row[0])?.group===group));
      return <article key={p.arxiv} className="ref">
        <div className="dates"><time dateTime={p.date}>{display(p.date)}</time><a href={base+"abs/"+p.arxiv} target="_blank" rel="noopener noreferrer">arXiv:{p.arxiv}</a></div>
        <div className="paperinfo">
          <a className="paper" href={base+"abs/"+p.arxiv} target="_blank" rel="noopener noreferrer"><Formula text={p.title}/></a>
          <p className="muted">{p.authors}</p>
          <div className="edition"><a href={base+"pdf/"+p.arxiv+"v"+p.version} target="_blank" rel="noopener noreferrer"><FileText size={15}/>PDF · v{p.version}</a>{p.version!=="1" && <span>Revised {display(p.updated)}</span>}</div>
          {p.note && <p className="muted">{p.note}</p>}
          <details><summary>{labels.length} {labels.length===1?"property":"properties"}</summary>
            <div className="recentlinks">{labels.map(([id,loc])=>{
              const entry=byId.get(id);
              return entry && <a key={id} href={"#"+id}><b>{id}</b><span><Formula text={entry.title}/><small className="location"><Formula text={loc}/></small></span></a>;
            })}</div>
          </details>
        </div>
      </article>;
    })}</div>}
    <div className="end">Selected preprints through 21 December 2026. Dates refer to the first arXiv submission in UTC.</div>
  </section>;
}
