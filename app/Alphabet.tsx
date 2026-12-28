import {useMemo} from "react";
import {Search} from "lucide-react";
import {propertyTerm, type Group, type Entry} from "./model";
import {Formula} from "./Reading";

const letters=Array.from("ABCDEFGHIJKLMNOPQRSTUVWXYZ");
const collator=new Intl.Collator("en",{sensitivity:"base",numeric:true});
export type IndexRoute={letter:string;group?:Group};
export function parseIndex(hash:string):IndexRoute|null{
  const match=/^alphabet(?:\/(all|[A-Z])(?:\/([FTV]))?)?$/.exec(hash);
  if(!match)return null;
  return {letter:match[1] && match[1]!=="all"?match[1]:"",group:match[2] as Group|undefined};
}
export function indexHash({letter,group}:IndexRoute){
  return "alphabet"+(letter||group?"/"+(letter||"all"):"")+(group?"/"+group:"");
}

function normalize(text:string){
  return text.normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[\s\p{P}$]/gu,"");
}
function row(entry:Entry){
  const term=propertyTerm(entry);
  const key=normalize(term);
  const letter=key.match(/[a-z]/)?.[0].toUpperCase() || entry.topic[0];
  return {term,letter,entry,search:normalize([term,entry.title,entry.id].join(" "))};
}
function matchQuery(query:string){
  const words=query.trim().split(/\s+/).map(normalize);
  return (r:ReturnType<typeof row>)=>words.every(w=>r.search.includes(w));
}
export function groupIndex(entries:Entry[],query:string,letter:string,group?:Group){
  const matches=matchQuery(query);
  const available=!group||!letter||entries.some(e=>{
    if(e.group!==group)return false;
    const r=row(e);
    return r.letter===letter&&matches(r);
  });
  return indexHash({group,letter:available?letter:""});
}
type TermRow={term:string;letter:string;records:Entry[]};
function groupTerms(matches:ReturnType<typeof row>[]){
  const terms=new Map<string,TermRow>();
  for(const {term,letter,entry} of matches){
    // Search ignores punctuation and case. Grouping must preserve distinctions like F and F′.
    const shared=terms.get(term);
    if(shared)shared.records.push(entry);
    else terms.set(term,{term,letter,records:[entry]});
  }
  return Array.from(terms.values());
}
function countLabel(n:number){return n===1?"1 term":n+" terms";}

function TermLinks({term,records}:TermRow){
  const first=records[0];
  if(records.length===1)return <a href={"#"+first.id} className={"index-link "+first.group} aria-haspopup="dialog" title={first.title}>
    <span><Formula text={term}/></span>
    <span className="index-code">{first.id}</span>
  </a>;
  const label="term-"+first.id;
  return <div className="index-link shared-term">
    <span id={label}><Formula text={term}/></span>
    <span className="index-codes">{records.map(entry=>
      <a key={entry.id} href={"#"+entry.id} className={"index-code "+entry.group}
        aria-describedby={label} aria-haspopup="dialog" title={entry.title}>{entry.id}</a>
    )}</span>
  </div>;
}

export function Alphabet({entries,selection,query,clear}:{
  entries:Entry[];selection:IndexRoute;query:string;clear:()=>void;
}){
  const {group,letter}=selection;
  const sorted=useMemo(()=>entries.map(row).sort((a,b)=>
    collator.compare(a.term,b.term)||collator.compare(a.entry.id,b.entry.id)),[entries]);
  const matches=matchQuery(query);
  const filtered=groupTerms(sorted.filter(r=>(!group||r.entry.group===group)&&matches(r)));
  const sections=letters.map(key=>({key,rows:filtered.filter(r=>r.letter===key)}));
  const visible=sections.filter(s=>s.rows.length&&(!letter||letter===s.key));
  const total=visible.reduce((n,s)=>n+s.rows.length,0);
  return <section className="alphabet" aria-label="Index of properties">
    <div className="index-letters" role="group" aria-label="Filter by initial letter">
      <a className="index-all" href={"#"+indexHash({letter:"",group})} aria-label="All letters"
        aria-current={!letter?"true":undefined}>All</a>
      {sections.map(({key,rows})=>rows.length||key===letter?
        <a key={key} href={"#"+indexHash({letter:key,group})} aria-current={key===letter?"true":undefined}
          title={countLabel(rows.length)}>{key}</a>:
        <span key={key} aria-disabled="true">{key}</span>)}
    </div>
    <div role="status" className="index-status">{countLabel(total)}{letter?" under "+letter:""}{group?" in "+group:""}</div>
    {!total?<div className="blank"><Search/>No matching properties
      <a className="secondary" href={"#"+indexHash({letter:"",group})} onClick={clear}>Clear filters</a></div>:
      visible.map(({key,rows})=><section key={key} className="index-section" aria-labelledby={"initial-"+key}>
        <h2 id={"initial-"+key}>{key}<small>{rows.length}</small></h2>
        <ul>{rows.map(r=><li key={r.term}><TermLinks {...r}/></li>)}</ul>
      </section>)}
  </section>;
}
