import { env } from "cloudflare:workers";
import { getChatGPTUser } from "./chatgpt-auth";
import { seeds } from "./records";
import { type Entry, type Proposal, type View, guest } from "./model";

export async function actor(){
  const user=await getChatGPTUser();
  const ownerMail=env.ATLAS_OWNER_EMAIL?.trim().toLowerCase();
  const email=user?.email.trim().toLowerCase();
  const owner=!!email && email===ownerMail;
  const editor=owner || (!!email && !!await env.DB!.prepare("SELECT 1 FROM editors WHERE email = ?").bind(email).first());
  return {user,owner,editor,ownerMail};
}

export async function catalog() {
  const items=new Map(seeds.map(e=>[e.id,e]));
  const {results}=await env.DB!.prepare(`SELECT id,entry,payload FROM proposals AS p
   WHERE status='approved' AND NOT EXISTS
   (SELECT 1 FROM proposals AS newer WHERE newer.entry=p.entry AND newer.status='approved' AND newer.base=p.id)
   ORDER BY decision`).all<{id:string;entry:string;payload:string}>();
  for (const row of results) items.set(row.entry,{indexTerm:items.get(row.entry)?.indexTerm,...JSON.parse(row.payload),id:row.entry,revision:row.id} as Entry);
  return Array.from(items.values());
}
export async function readView():Promise<View>{
  const [entries,{user,owner,editor}]=await Promise.all([catalog(),actor()]);
  if(!user) return {entries,account:guest};
  const db=env.DB!;
  const fields="SELECT id,entry,base,payload,submitted,decision,reason,status FROM proposals ";
  const list = async (q:D1PreparedStatement) => (await q.all<Omit<Proposal,"payload"> & {payload:string}>()).results.map(row=>({...row,payload:JSON.parse(row.payload)}));
  const [mine,queue,editors]=await Promise.all([
    list(db.prepare(fields+"WHERE submitter=? ORDER BY submitted DESC").bind(user.userId)),
    editor?list(db.prepare(fields+"WHERE status='pending' ORDER BY submitted")):[],
    owner?db.prepare("SELECT email FROM editors ORDER BY granted DESC").all<{email:string}>().then(r=>r.results.map(x=>x.email)):[]
  ]);
  return {entries,account:{signed:true,owner,editor,mine,queue,editors}};
}
