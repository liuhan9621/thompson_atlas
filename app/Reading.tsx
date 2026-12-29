import {useEffect, useRef, useState, type ReactNode} from "react";
import {BookOpen, Check, Copy, FileText, Link2, PencilLine, X, Download} from "lucide-react";
import katex from "katex";
import "katex/dist/katex.min.css";
import {GITHUB_ISSUES_URL} from "./config";
import { groups, groupInfo, baseText, type Group, type Draft, type Entry } from "./model";
import { Diagram } from "./Diagrams";
import { evidence, priorityLabel, priorities, cfpPDF, paperKey } from "./model";

export function Formula({text}:{text:string}){
  return <>{text.split(/(\$[^$\n]+\$)/g).map((s,i)=>{
    if(i%2===0) return s;
    try {
      const html=katex.renderToString(s.slice(1,-1),{throwOnError:true,trust:false,maxExpand:300,maxSize:10,strict:"error"});
      return <span key={i} dangerouslySetInnerHTML={{__html:html}}/>;
    }catch{return <span key={i} className="error" title="Invalid formula">{s}</span>;}
  })}</>;
}
export function Panel({title,close,children}:{title:string; close:()=>void; children:ReactNode}){
  const ref=useRef<HTMLDialogElement>(null);
  useEffect(()=>{const d=ref.current!; d.showModal();document.body.style.overflow="hidden";
    return ()=>{d.close();document.body.style.overflow="";};},[]);
  return <dialog ref={ref} aria-label={title} onCancel={e=>{e.preventDefault();close();}} onClick={e=>{if(e.target===e.currentTarget)close();}}>
    <div className="sheet">
      <div className="paneltop"><b>{title}</b><button className="icon" onClick={close} aria-label="Close"><X size={21}/></button></div>
      <div className="panelbody">{children}</div>
    </div>
  </dialog>;
}
export function CopyButton({label,value,link=false}:{label:string;value:string;link?:boolean}){
  const [status,set]=useState("");
  return <button className="subtle" onClick={async()=>{try{
    await navigator.clipboard.writeText(value);set("Copied");
  }catch{set("Copy failed");}setTimeout(()=>set(""),1800);}}>
    {status==="Copied"?<Check/>:link?<Link2/>:<Copy/>}{status||label}
  </button>;
}
export function GroupNote({g}:{g:Group}){
  return <section className="prose">
    <div className={"groupintro "+g}><div><i className="bigletter">{g}</i><h2>{groupInfo[g].label} action</h2></div><Diagram group={g}/></div>
    <h3>Definition</h3><p>{groupInfo[g].text}</p>
    <h3>Example</h3><p>{groupInfo[g].example}</p>
    <h3>How the groups fit together</h3><p>{baseText}</p>
    <a className="secondary" href={cfpPDF} target="_blank" rel="noopener noreferrer"><BookOpen/>Read the introduction by Cannon, Floyd and Parry</a>
  </section>;
}
export function SourceBlock({e}:{e:Draft}){
  return <div className="source">
    <div className="paper">{e.paper}</div><div className="muted">{e.authors} · {e.published}</div>
    <div className="locator"><Formula text={e.locator}/></div>
    <div className="line"><a href={e.url} target="_blank" rel="noopener noreferrer"><BookOpen/>Source</a>
      {e.fulltext && <a href={e.fulltext} target="_blank" rel="noopener noreferrer"><FileText/>Supporting text</a>}
      <CopyButton label="Copy citation" value={e.authors+". "+e.paper+". "+e.published+". "+e.locator+". "+e.url}/>
    </div>
  </div>;
}
export function RecordBody({e}:{e:Draft}){
  return <article className="prose">
    <div className="tinyline"><span className={"tag gtag "+e.group}>{e.group}</span><span>{e.topic}</span></div>
    <h2><Formula text={e.title}/></h2>
    <p className="statement"><Formula text={e.statement}/></p>
    {e.indexTerm && <p className="muted">A–Z index · <Formula text={e.indexTerm}/></p>}
    <h3>Proof attribution</h3>
    <p><b>{e.by}</b> · {e.note?.startsWith("The year is approximate")?"c. ":""}{e.year} ({e.kind.toLowerCase()})</p>
    <div className="evidenceline"><b>{priorityLabel(e.priority)}</b> · {evidence[e.priority]}</div>
    {e.note && <p className="muted"><Formula text={e.note}/></p>}
    {e.history && <a className="historic" target="_blank" rel="noopener noreferrer" href={e.history}><BookOpen size={16}/> Historical source</a>}
    <h3>Proof and reference</h3><SourceBlock e={e}/>
    <h3>Definitions</h3><p><Formula text={e.definition}/></p>
  </article>;
}
export function Record({e,entries}:{e:Entry;entries:Entry[]}){
  const related=entries.filter(i=>i.id!==e.id && paperKey(i)===paperKey(e)).sort((a,b)=>Number(a.group===e.group)-Number(b.group===e.group));
  return <>
    <RecordBody e={e}/>
    {related.length>0 && <div className="related"><h3>Other results in this paper</h3>{related.map(x=><a key={x.id} href={"#"+x.id}><span className={"tag gtag "+x.group}>{x.group}</span><Formula text={x.title}/></a>)}</div>}
    <div className="bottomline"><a className="secondary" href={"#edit/"+e.id}><PencilLine/>Suggest a revision</a>
    <CopyButton label="Copy link" value={typeof window!=="undefined"?location.origin+location.pathname+"#"+e.id:""} link/></div>
  </>;
}
export function Guide({entries}:{entries:Entry[]}){
  const recordsFor=(group:Group)=>entries.filter(e=>e.group===group);
  function download(group?:Group){
    const url=URL.createObjectURL(new Blob([JSON.stringify(group?recordsFor(group):entries,null,2)],{type:"application/json"}));
    const a=document.createElement("a");a.href=url;a.download=group?"thompson-"+group+".json":"thompson-atlas.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  return <section className="prose">
    <h2>About the atlas</h2>
    <p>This catalogue tracks {entries.length} results about Richard Thompson’s groups across {new Set(entries.map(e=>e.topic)).size} topics. Each group has its own numbered records. Coverage is ongoing.</p>
    <div className="line">{groups.map(g=><a key={g} href={"#alphabet/all/"+g}>{g} · {recordsFor(g).length} properties</a>)}</div>
    <p>Select a group diagram to filter the catalogue. Select it again or choose <strong>All groups</strong> to see F, T and V together. Switch to <strong>By Topic</strong> or <strong>By Year</strong> to browse the full titles, search by author or year, or turn on <strong>Show statements</strong>. Open a record for definitions, proof attribution and references.</p>
    <p>The <a href="#alphabet">A–Z Index</a> lists each term once. When several groups share a property, select its record number to open the result for that group. For example, <a href="#alphabet/H">Haagerup property</a> has separate records for F, T and V. Select a group to narrow the index.</p>
    <h3>How we date results</h3>
    <p>Each record gives the earliest documented date located for the result, where available. It may refer to a manuscript, talk, announcement or preprint. The reference gives the date of the cited edition. Check the edition in the citation. A theorem can have different numbers in different versions.</p>
    <p>Where only a later account survives, the record identifies it. Preprint dates establish a public timeline. They rarely settle the priority of independent discoveries.</p>
    <h3>Evidence for priority</h3>
    <p>These labels concern the history of a proof. A gap in the historical record can remain even when the mathematical result has an accessible proof. A supporting text may be a later proof or a restatement. The notes identify such cases.</p>
    {priorities.map(p=><p key={p}><strong>{priorityLabel(p)} ({entries.filter(e=>e.priority===p).length})</strong> · {evidence[p]}</p>)}
    <p>For a deduction from several papers, the record names the results used. The year can refer to the last input needed for the deduction. For an unnumbered result, follow the section and page cited in the record.</p>
    <h3>Contribute or correct a record</h3>
    <p>Submit one result at a time using <a href="#submit">Contribute</a> or “Suggest a revision” on an existing record. Both open a pre-filled public <a href={GITHUB_ISSUES_URL} target="_blank" rel="noopener noreferrer">GitHub Issue</a> with your hypotheses, original reference, precise theorem location and priority evidence so maintainers can review and merge it into the JSON catalogue.</p>
    <p>For a property already indexed under another group, reuse its exact index term. If the term is left blank, the title supplies it.</p>
    <h3>Export records</h3><p>Download the current published entries with their source links as JSON.</p>
    <div className="line"><button className="primary" onClick={()=>download()}><Download/>All groups · JSON</button>
    {groups.map(g=><button key={g} className="secondary" onClick={()=>download(g)}><Download/>{g} only · JSON</button>)}</div>
  </section>;
}
