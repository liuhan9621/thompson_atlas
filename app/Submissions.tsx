import {useState} from "react";
import {Check, FilePenLine, LogIn, RefreshCw, ShieldCheck, Trash2} from "lucide-react";
import {type Account,type Draft, type Entry, type Group, type Proposal, groups,topics,types,priorities,priorityLabel,empty} from "./model";
import { RecordBody, Formula } from "./Reading";

export type Send=(action:Record<string,unknown>,message:string,to?:string)=>Promise<boolean>;
export function SignIn({login}:{login:string}){
  return <div className="prose"><h2>Sign in to contribute</h2><p>Use your ChatGPT account to submit a new result, suggest a correction or follow the review of your work. An editor checks each submission before publication.</p>
    <a className="primary" href={login} target="_top"><LogIn/>Sign in with ChatGPT</a></div>;
}

export function Submission({group,previous,retry,send,busy}:{group:Group;previous?:Entry;retry?:Proposal;send:Send;busy:boolean}){
  const [draft,set]=useState<Draft>(()=>retry?.payload || previous || {...empty,group});
  const [preview,show]=useState(false);
  function setValue(name:keyof Draft,v:string){set(prev=>({...prev,[name]:name==="year"||name==="published"?Number(v):v}));}
  function field(name:keyof Draft,label:string,max:number,placeholder="",rows=0,type="text",optional=false){
    const attrs={value:draft[name]||"",maxLength:max,required:!optional,placeholder,name,onChange:(e:{target:{value:string}})=>setValue(name,e.target.value)};
    return <label>{label}{optional?" (optional)":""}{rows?<textarea {...attrs} rows={rows}/>:<input {...attrs} type={type} min={type==="number"?1900:undefined} max={type==="number"?new Date().getFullYear()+1:undefined}/>}</label>;
  }
  function select(name:"group"|"topic"|"kind"|"priority",label:string,options:readonly string[]){
    return <label>{label}<select disabled={!!previous && name==="group"} name={name} value={draft[name]} onChange={e=>setValue(name,e.target.value)}>{options.map(g=><option key={g} value={g}>{name==="priority"?priorityLabel(g as Draft["priority"]):g}</option>)}</select></label>;
  }
  return <>
    {retry?.reason && <p className="notice">Editor's feedback · {retry.reason}</p>}
    <form className="compose" onSubmit={async e=>{
      e.preventDefault();
      await send({action:"submit",payload:draft,entry:previous?.id||"",base:previous?.revision||""},"Submitted for review.","mine");
    }}>
    <p className="muted">{previous?"Edit the existing record and document what changed. ":"Submit one result at a time. "} Write in English. Enclose inline LaTeX in single dollar signs.</p>
    <div className="pair">{select("group","Group",groups)}{select("topic","Topic",topics)}</div>
    {field("title","Property",130,"State the result in one sentence")}
    {field("indexTerm","A–Z index term",110,"Short English phrase, e.g. Soficity",0,"text",true)}
    {field("statement","Precise statement",3000,"Include all hypotheses, quantifiers and conclusions",4)}
    {field("definition","Definitions",1800,"Define the terms and notation used above",3)}
    <h3>Attribution</h3>
    {field("by","Proof credited to",230,"e.g. Brown & Geoghegan")}
    <div className="pair">{field("year","Earliest year",4,"",0,"number")}{select("kind","Date refers to",types)}</div>
    {select("priority","Priority evidence",priorities)}<h3>Source</h3>
    {field("paper","Original paper or manuscript title",400)}
    {field("authors","Source authors",350)}
    <div className="pair">{field("published","Edition year",4,"",0,"number")}{field("locator","Theorem number and page",270,"e.g. Theorem 4.1, p. 228")}</div>
    {field("url","Source URL",1100,"https://doi.org/…",0,"url")}
    {field("fulltext","Supporting text URL",1100,"https://arxiv.org/…",0,"url",true)}
    {field("history","Historical evidence URL",1100,"https://…",0,"url",true)}{field("note","History, attribution and revisions",1500,"Distinguish earlier manuscripts, public announcements, preprints and journal publication. This note will be public.",3,"text",true)}
    <div className="bottomline"><button type="button" className="secondary" onClick={()=>show(!preview)}>{preview?"Hide preview":"Preview"}</button><button disabled={busy} className="primary" type="submit"><FilePenLine/>{busy?"Sending…":"Submit for review"}</button></div>
    </form>
    {preview && <div className="preview"><RecordBody e={draft}/></div>}
  </>;
}
const dates=(x:number)=>new Date(x).toISOString().slice(0,10);
export function MySubmissions({account}:{account:Account}){
  return <>
    <div className="line"><p>Submissions ({account.mine.length})</p><a className="secondary" href="#submit">New submission</a></div>
    {account.mine.length===0 && <p className="muted">No submissions yet. Your review history will appear here.</p>}
    {account.mine.map(p=><div className="myitem" key={p.id}>
      <div className="tinyline"><span className={"tag "+p.status}>{{pending:"Pending",approved:"Published",returned:"Changes requested"}[p.status]}</span> {dates(p.submitted)} · {p.payload.group} · {p.base==="new"?"New":"Revision"}</div>
      <h3><Formula text={p.payload.title}/></h3>
      {p.reason && <p>Review · {p.reason}</p>}
      {p.status==="approved"?<a href={"#"+p.entry}>View record</a>:p.status==="returned"?<a href={"#retry/"+p.id}>Revise and resubmit</a>:<details><summary>View submission</summary><RecordBody e={p.payload}/></details>}
    </div>)}
  </>;
}
function ReviewItem({p,entries,send,busy}:{p:Proposal;entries:Entry[];send:Send;busy:boolean}){
  const [reason,set]=useState("");
  const orig=entries.find(e=>e.id===p.entry);
  const stale=orig && orig.revision!==p.base;
  const review=(approve:boolean)=>send({action:"review",approve,id:p.id,reason},approve?"Published in the index.":"Returned to the contributor with feedback.");
  return <details className="reviewitem">
    <summary>{p.payload.group} · {p.base==="new"?"New":"Revision"} · <Formula text={p.payload.title}/></summary>
    <p className="muted">{dates(p.submitted)} · Submitted</p>
    {orig && <details><summary>Compare with the current record</summary><RecordBody e={orig}/></details>}
    {stale && <p className="error">A newer version exists. Return this proposal for revision against the current record.</p>}
    <RecordBody e={p.payload}/>
    <label>Feedback<textarea value={reason} maxLength={700} onChange={e=>set(e.target.value)} placeholder="Required when requesting changes" rows={3}/></label>
    <div className="bottomline"><button className="secondary" disabled={busy||!reason.trim()} onClick={()=>review(false)}>Request changes</button>
    <button className="primary" disabled={busy||!!stale} onClick={()=>review(true)}><Check/>Approve and publish</button></div>
  </details>;
}
export function Desk({account,entries,send,busy,reload}:{account:Account;entries:Entry[];send:Send;busy:boolean;reload:()=>void}){
  const [tab,setTab]=useState(0);
  const [email,setEmail]=useState("");
  return <>
    <div className="tabs">
      <button className={tab===0?"active":""} onClick={()=>setTab(0)}>Pending ({account.queue.length})</button>
      {account.owner && <button className={tab===1?"active":""} onClick={()=>setTab(1)}>Manage editors</button>}
      <button className="icon" aria-label="Refresh queue" onClick={reload}><RefreshCw size={17}/></button>
    </div>
    {!tab?<><p className="muted">Check the hypotheses, credit, date and theorem location. Approval publishes the record immediately.</p>
      {account.queue.length===0 && <div className="blank"><ShieldCheck size={30}/>No submissions pending</div>}
      {account.queue.map(p=><ReviewItem key={p.id} {...{entries,p,send,busy}}/>)}</>:<>
      <p>Editors can review submissions, request changes and publish results. Site access is managed separately. Granting this role sends no invitation.</p>
      <form className="addeditor" onSubmit={async e=>{e.preventDefault();if(await send({action:"editor",email,grant:true},"Editorial access updated."))setEmail("");}}>
        <label>Editor sign-in email<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="editor@example.edu"/></label>
        <button disabled={busy} className="primary" type="submit">Grant access</button>
      </form>
      {account.editors.map(email=><div className="editorline" key={email}>{email}<button className="subtle" disabled={busy} onClick={()=>send({action:"editor",email,grant:false},"Editorial access removed.")}><Trash2/>Revoke</button></div>)}
    </>}
  </>;
}
