"use client";
import {memo, useState, useEffect, useRef} from "react";
import {ArrowDownWideNarrow, ArrowLeft, BookOpen, Check, ChevronDown, FileText, ListFilter, Plus, Search, ShieldCheck, X, Menu, LibraryBig, RefreshCw} from "lucide-react";
import {groups, groupInfo, topics, priorities, priorityLabel, paperKey, propertyTerm, type Entry, type View, type Group} from "./model";
import {Recent} from "./Recent";
import {Alphabet, groupIndex, indexHash, parseIndex, type IndexRoute} from "./Alphabet";
import {Diagram} from "./Diagrams";
import {Formula, Guide, GroupNote, Panel, Record} from "./Reading";
import {Desk, MySubmissions, SignIn, Submission, type Send} from "./Submissions";

const modes={alphabet:"A–Z Index",topics:"By Topic",year:"By Year"} as const;
type Mode=keyof typeof modes;
type Page=IndexRoute & {mode:Mode|"library"|"recent"};
function parsePage(name:string):Page|null{
  const index=parseIndex(name);
  if(index)return {...index,mode:"alphabet"};
  if(name==="library")return {mode:name,letter:""};
  const recent=/^recent(?:-([FTV]))?$/.exec(name);
  if(recent)return {mode:"recent",group:recent[1] as Group|undefined,letter:""};
  if(groups.includes(name as Group))return {mode:"topics",letter:"",group:name as Group};
  const match=/^(topics|year)(?:\/([FTV]))?$/.exec(name);
  return match?{mode:match[1] as Mode,group:match[2] as Group|undefined,letter:""}:null;
}
function browseHash(mode:Mode,group?:Group){
  return mode==="alphabet"?indexHash({group,letter:""}):mode+(group?"/"+group:"");
}

function clean(text:string){return text.normalize("NFKD").toLowerCase().replace(/[\u0300-\u036f\s,，·.\[\]$\\]/g,"");}
function matches(e:Entry,q:string){
  if(!q) return true;
  const flat=clean(Object.values(e).join(" "));
  return q.trim().split(/\s+/).every(k=>flat.includes(clean(k)));
}
const PropertyRow=memo(function PropertyRow({entry,expanded}:{entry:Entry;expanded:boolean}){
  return <li>
    <a className="property" href={"#"+entry.id} aria-haspopup="dialog">
      <span className="property-id">{entry.id}</span>
      <strong className="property-title"><Formula text={entry.title}/></strong>
      <span className={"tag t"+topics.indexOf(entry.topic)}>{entry.topic}</span>
      {expanded && <span className="property-statement"><Formula text={entry.statement}/></span>}
    </a>
  </li>;
});
function PropertyList({items,mode,expanded,order}:{items:Entry[];mode:"topics"|"year";expanded:boolean;order:string}){
  const sections=new Map<string,Entry[]>();
  for(const entry of items){
    const key=mode==="year"?String(entry.year):order==="id"?"":entry.topic;
    if(!sections.has(key))sections.set(key,[]);
    sections.get(key)!.push(entry);
  }
  const labels=Array.from(sections.keys());
  if(mode==="topics")labels.sort((a,b)=>a.localeCompare(b,"en"));
  return <div className="property-sections">{labels.map(label=><section key={label}>
    {label&&<h3>{label} <small>{sections.get(label)!.length}</small></h3>}
    <ul className="property-list" aria-label={label||"Properties by ID"}>
      {sections.get(label)!.map(e=><PropertyRow key={e.id} entry={e} expanded={expanded}/>)}
    </ul>
  </section>)}</div>;
}
function Library({items}:{items:Entry[]}){
  const papers=new Map<string,Entry[]>();
  for(const e of items)papers.set(paperKey(e),[...(papers.get(paperKey(e))||[]),e]);
  return <div className="library">
    {Array.from(papers.values()).map(list=>{
      const ref=list[0];
      return <article className="ref" key={paperKey(ref)}>
        <FileText/><div><a className="paper" href={ref.url} target="_blank" rel="noopener noreferrer">{ref.paper}</a>
        <p className="muted">{ref.authors} · {ref.published}</p>
        <details><summary>Related properties ({list.length})</summary><div className="related">{list.map(e=><a key={e.id} href={"#"+e.id}><span className={"tag gtag "+e.group}>{e.group}</span><Formula text={e.title}/></a>)}</div></details>
        </div>
      </article>;
    })}
  </div>;
}
export default function Atlas({initial,login}:{initial:View;login:string}){
  const [{entries,account},view]=useState(initial);
  const [hash,route]=useState("alphabet");
  const [home,setHome]=useState("alphabet");
  const page=parsePage(home)!;
  const {mode,group:selected}=page;
  const lib=mode==="library",recent=mode==="recent";
  const alpha=mode==="alphabet"?page:null;
  const [q,query]=useState("");
  const [proof,setProof]=useState("");
  const [filter,setFilter]=useState("");
  const [order,sort]=useState("");
  const [statements,showStatements]=useState(false);
  const [busy,setBusy]=useState(false);
  const [toast,say]=useState("");
  const [error,warn]=useState("");
  const [menu,toggle]=useState(false);
  const search=useRef<HTMLInputElement>(null);
  const keywords=q.trim();
  const papers=new Set(entries.map(paperKey)).size;
  const reset=()=>{setProof("");query("");setFilter("");sort("");};
  async function reload(){
    try{
      const res=await fetch("/api/atlas",{cache:"no-store"});
      if(!res.ok)throw Error();
      view(await res.json());warn("");
    }catch{warn("Unable to refresh. Check your connection and try again.");}
  }
  useEffect(()=>{
    let first=true;
    let previousHome="alphabet";
    function update(){
      const name=location.hash.slice(1)||"alphabet";
      const next=parsePage(name);
      toggle(false);warn("");
      if(next){
        const previous=parsePage(previousHome)!;
        if(first||name!==previousHome){
          if(next.mode!==previous.mode){
            if(!(next.mode in modes && previous.mode in modes)){
              query("");window.scrollTo(0,0);
            }
            sort("");
          }
          if(next.mode!==previous.mode||next.group!==previous.group){setProof("");setFilter("");}
          if(groups.includes(name as Group))sort("id");
          if(!first&&next.mode==="alphabet"&&previous.mode==="alphabet"&&next.letter!==previous.letter&&next.group===previous.group){
            requestAnimationFrame(()=>{
              const bar=document.querySelector(".browse-bar");
              const letters=document.querySelector(".index-letters");
              if(bar&&letters&&(bar.getBoundingClientRect().top<0||letters.getBoundingClientRect().bottom>window.innerHeight-180))bar.scrollIntoView();
            });
          }
        }
        previousHome=name;setHome(name);
      }else if(first && /^[FTV]-/.test(name)){
        previousHome=browseHash("alphabet",name[0] as Group);setHome(previousHome);
      }
      route(name);first=false;
      if(name==="mine"||name==="desk")void reload();
    }
    function keyboard(e:KeyboardEvent){
      if(e.key==="/"&&!document.querySelector("dialog[open]")&&e.target!==search.current && !(e.metaKey||e.ctrlKey)){
        e.preventDefault();search.current?.focus();
      }
      if(e.key==="Escape")toggle(false);
    }
    update();window.addEventListener("hashchange",update);window.addEventListener("keydown",keyboard);
    return ()=>{window.removeEventListener("hashchange",update);window.removeEventListener("keydown",keyboard);};
  },[]);
  useEffect(()=>{if(toast){const id=setTimeout(()=>say(""),3500);return ()=>clearTimeout(id);}},[toast]);
  const send:Send=async(data,message,to)=>{
    if(busy)return false;
    setBusy(true);warn("");
    try{
      const res=await fetch("/api/atlas",{method:"POST",headers:{"content-type":"application/json","x-atlas":"1"},body:JSON.stringify(data)});
      if(!res.ok){warn((await res.json() as {error:string}).error||"The request did not complete.");return false;}
      await reload();say(message);if(to)location.hash=to;return true;
    }catch{warn("No confirmation received. Refresh to check the submission status.");return false;}
    finally{setBusy(false);}
  };
  function close(){history.replaceState(null,"","#"+home);route(home);warn("");}
  function showHome(){reset();toggle(false);window.scrollTo(0,0);}
  function choose(g?:Group){
    if(lib||recent)return;
    location.hash=mode==="alphabet"?groupIndex(entries,q,page.letter,g):browseHash(mode,g);
  }
  const here=entries.find(e=>e.id===hash);
  const retry=hash.startsWith("retry/")?account.mine.find(p=>p.id===hash.slice(6)):undefined;
  const previous=entries.find(e=>e.id===(retry?.entry||hash.split("/")[1]));
  const isSubmit=hash==="submit"||hash.startsWith("edit/")||!!retry;
  const definition=hash.startsWith("definition/")?groups.find(g=>hash.endsWith("/"+g)):undefined;
  const open=hash!==home;
  const modalTitle=here?"Property   /   "+here.id:hash==="guide"?"About":hash==="desk"?"Review":hash==="mine"?"My submissions":isSubmit?(previous?"Suggest a revision":"Submit a property"):definition?"Definition":"Record unavailable";
  const eligible=alpha||recent?[]:entries.filter(e=>(!selected||e.group===selected) && matches(e,keywords));
  const items=eligible.filter(e=>(!filter||e.topic===filter) && (!proof||e.priority===proof));
  if(lib)items.sort((a,b)=>(order==="up"?1:-1)*(a.published-b.published));
  else if(mode==="year")items.sort((a,b)=>(order==="down"?-1:1)*(a.year-b.year));
  else if(order==="id")items.sort((a,b)=>a.id.localeCompare(b.id,"en",{numeric:true}));
  const nav=<>
    <a className={!lib&&!recent?"active":""} href="#alphabet" onClick={showHome}>Properties</a>
    <a href="#library" className={lib?"active":""} onClick={()=>{reset();toggle(false);}}>Bibliography</a>
    <a href="#recent" className={recent?"active":""} onClick={()=>{reset();toggle(false);}}>Recent arXiv</a>
    <a href="#guide">About</a>
  </>;
  const tools=<>
    {account.signed && <a href="#mine" className="actionlink"><FileText/>My submissions</a>}
    {account.editor && <a href="#desk" className="actionlink"><ShieldCheck/>Review{account.queue.length>0 && <small>{account.queue.length}</small>}</a>}
  </>;
  const message=<>{error && <div className="notice bad" role="alert">{error}<button className="icon" onClick={()=>warn("")}><X size={17}/></button></div>}
    {toast && <div className="notice" role="status">{toast}</div>}</>;
  return <>
    <header><div className="wrap headerline">
      <a href="#alphabet" className="brand" onClick={showHome}><img src="/favicon.svg?v=3" width="35" height="35" alt=""/>Thompson Atlas</a>
      <nav>{nav}</nav>
      <div className="right">{tools}<a className="primary" href="#submit"><Plus/>Contribute</a>
      <button aria-label="Navigation" aria-expanded={menu} className="hamburger icon" onClick={()=>toggle(!menu)}>{menu?<X/>:<Menu/>}</button></div>
      {menu && <div className="mobilemenu">{nav}{tools}</div>}
    </div></header>
    <main className="wrap">
      <section className="intro">
        <div><h1>{recent?"Recent arXiv papers":lib?"Bibliography":"Thompson’s groups"}</h1>
          <p>{recent?"Selected preprints on F, T and V, newest first.":lib?<>Browse papers and their results. · <a href="#recent" onClick={reset}>Recent arXiv papers</a></>:
            <><b>{new Set(entries.map(propertyTerm)).size}</b> terms · <b>{entries.length}</b> records · <a href="#library" onClick={reset}>{papers} sources</a></>}</p>
        </div>
        <label className="search"><Search size={20}/><input aria-label={alpha?"Search the A–Z Index":recent?"Search recent papers":lib?"Search bibliography":selected?"Search properties of "+selected:"Search all groups"} ref={search} value={q} placeholder={alpha?(alpha.letter?"Search within "+alpha.letter+"…":"Search terms or property IDs…"):recent?"Search papers, authors or arXiv IDs…":lib?"Search papers, authors, years…":"Search properties, authors or sources…"} onKeyDown={e=>{if(e.key==="Escape"){query("");setFilter("");}}} onChange={e=>{query(e.target.value);setFilter("");setProof("");}}/>
        {q?<button className="icon" aria-label="Clear search" onClick={()=>{query("");setFilter("");}}><X size={17}/></button>:<kbd>/</kbd>}</label>
      </section>
      {!lib&&!recent && <>
      <div className="cards" role="group" aria-label="Filter properties by group">{groups.map(g=><button className={"card "+g} key={g} aria-pressed={g===selected} onClick={()=>choose(g===selected?undefined:g)}>
        <div className="caption"><i className="bigletter">{g}</i><div className="space">{groupInfo[g].label} <span>{groupInfo[g].space}</span></div>
        <span className="count">{entries.filter(e=>e.group===g).length} properties</span></div>
        <Diagram group={g}/>
      </button>)}</div>
      <div className="browse-bar">
        <div className="browse-modes" role="group" aria-label="Browse properties">
          {(Object.keys(modes) as Mode[]).map(m=><a key={m} aria-current={mode===m?"page":undefined}
            href={"#"+browseHash(m,selected)}>{modes[m]}</a>)}
        </div>
        <div className="browse-scope">
          {selected&&<a className="group-definition" href={"#definition/"+selected}><BookOpen size={16}/>Definition of <i>{selected}</i></a>}
          <button className="all-groups" aria-pressed={!selected} onClick={()=>choose()}>
            {selected?<ArrowLeft size={15}/>:<Check size={15}/>}All groups
          </button>
        </div>
      </div>
      </>}
      {alpha?<Alphabet entries={entries} selection={alpha} query={q} clear={reset}/>:recent?<Recent entries={entries} group={selected} query={q} clear={reset}/>:
      <section className={"catalog"+(lib?"":" browse-catalog")}>
        <div className="bar"><div className="heading">
          {lib?<h2><LibraryBig size={22}/> {new Set(items.map(paperKey)).size} sources</h2>:
            <h2>{items.length} {items.length===1?"property":"properties"}{selected&&<> of <i>{selected}</i></>}</h2>}
        </div>
        <div className="filters">
          {!lib && <label className="show-statements">
            <input type="checkbox" checked={statements} onChange={e=>showStatements(e.target.checked)}/>
            Show statements
          </label>}
          <label className="select"><ListFilter/><select aria-label="Filter by topic" value={filter} onChange={e=>setFilter(e.target.value)}>
          <option value="">All topics</option>{topics.filter(t=>eligible.some(e=>e.topic===t)).map(t=><option key={t}>{t}</option>)}</select><ChevronDown/></label>
          <label className="select"><ShieldCheck/><select aria-label="Filter by priority evidence" value={proof} onChange={e=>setProof(e.target.value)}>
          <option value="">All evidence</option>{priorities.map(t=><option key={t} value={t}>{priorityLabel(t)}</option>)}</select><ChevronDown/></label>
          <label className="select"><ArrowDownWideNarrow/><select aria-label="Sort" value={order} onChange={e=>sort(e.target.value)}>
          {mode==="topics"?<><option value="">Group by topic</option><option value="id">Property ID</option></>:
            lib?<><option value="">Newest first</option><option value="up">Oldest first</option></>:
            <><option value="">Oldest first</option><option value="down">Newest first</option></>}</select><ChevronDown/></label>
        </div></div>
        {!items.length?<div className="blank"><Search/>No matching records<button className="secondary" onClick={reset}>Clear filters</button></div>:lib?<Library items={items}/>:
          <PropertyList items={items} mode={mode==="year"?"year":"topics"} order={order} expanded={statements}/>}
        {items.length>0 && <div className="end">{lib?new Set(items.map(paperKey)).size+" sources":items.length+" properties"}<a href="#guide">How we date results</a></div>}
      </section>}
    </main>
    <footer><div className="wrap"><span>Thompson Atlas</span><a href="#guide">Editorial notes and data export</a></div></footer>
    {open?<Panel key={hash} title={modalTitle} close={close}>
      {message}
      {here?<Record e={here} entries={entries}/>:definition?<GroupNote g={definition}/>:hash==="guide"?<Guide entries={entries}/>:
        isSubmit?(account.signed?<Submission group={selected||"F"} {...{previous,retry,send,busy}}/>:<SignIn login={login}/>):
        hash==="mine"?(account.signed?<><button className="subtle" onClick={reload}><RefreshCw/>Refresh</button><MySubmissions account={account}/></>:<SignIn login={login}/>):
        hash==="desk"?(account.editor?<Desk {...{account,entries,send,busy,reload}}/>:<p>Only the owner and authorized editors can review submissions.</p>):<p>This record could not be found. Check the link or return to the index.</p>}
    </Panel>:message}
  </>;
}
