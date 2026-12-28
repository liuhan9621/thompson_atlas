import { env } from "cloudflare:workers";
import { z } from "zod";
import { actor, catalog, readView } from "../../repository";
import { groups, topics, types, priorities } from "../../model";

export const dynamic="force-dynamic";
const headers={"Cache-Control":"private, no-store"};
const fail=(error:string,status=400)=>Response.json({error},{status,headers});
const line=(max:number)=>z.string().trim().min(1).max(max);
const link=line(1100).url().refine(s=>{
  try{const u=new URL(s);return u.protocol==="https:" && !u.username && !u.password;}catch{return false;}
});
const year=z.number().int().min(1900).max(new Date().getFullYear()+1);
const draft=z.object({
  group:z.enum(groups),topic:z.enum(topics),kind:z.enum(types),title:line(130),statement:line(3000),definition:line(1800),
  indexTerm:z.string().trim().max(110).optional(),
  by:line(230),year,paper:line(400),authors:line(350),published:year,url:link,locator:line(270),
  priority:z.enum(priorities).default("Source located"),history:z.union([z.literal(""),link]).default(""),
  fulltext:z.union([z.literal(""),link]),note:z.string().trim().max(1500)
});
const action=z.discriminatedUnion("action",[
  z.object({action:z.literal("submit"),payload:draft,entry:z.string().max(50),base:z.string().max(50)}),
  z.object({action:z.literal("review"),id:line(50),approve:z.boolean(),reason:z.string().trim().max(700)}),
  z.object({action:z.literal("editor"),email:line(254).email().toLowerCase(),grant:z.boolean()})
]);

export async function GET(){return Response.json(await readView(),{headers});}
export async function POST(req:Request){
  if(!req.headers.get("content-type")?.startsWith("application/json") || req.headers.get("x-atlas")!=="1" || req.headers.get("sec-fetch-site")==="cross-site")return fail("Submit the form from this site.",403);
  const {user,owner,editor,ownerMail}=await actor();
  if(!user) return fail("Sign in to submit.",401);
  if(Number(req.headers.get("content-length"))>50000)return fail("This submission is too long.",413);
  const parsed=action.safeParse(await req.json().catch(()=>null));
  if(!parsed.success)return fail("Check required fields, dates, length limits and HTTPS links.");
  const data=parsed.data,db=env.DB!,now=Date.now();
  if(data.action==="submit"){
    const items=await catalog();
    const target=items.find(e=>e.id===data.entry);
    if(data.entry && (!target || target.group!==data.payload.group || target.revision!==data.base))
      return fail("This record has changed. Reload it and revise the latest version.",409);
    if(items.some(e=>e.group===data.payload.group && e.id!==data.entry && e.title===data.payload.title))
      return fail("A record with this title already exists in this group. Open it to propose a revision.",409);
    const id=crypto.randomUUID();
    const entry=target?.id || data.payload.group+"-"+id.slice(0,12);
    const inserted=await db.prepare(`INSERT INTO proposals(id,entry,base,payload,submitter,submitted)
      SELECT ?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM proposals WHERE submitter=? AND submitted>?) < 40
      AND NOT EXISTS(SELECT 1 FROM proposals WHERE submitter=? AND status='pending' AND payload=?)`)
      .bind(id,entry,target?.revision || "new",JSON.stringify(data.payload),user.userId,now,user.userId,now-3600000,user.userId,JSON.stringify(data.payload)).run();
    if(!inserted.meta.changes)return fail("This submission is already pending or the 40 submissions per hour limit has been reached.",429);
  }else if(data.action==="review"){
    if(!editor)return fail("Editor access is required.",403);
    if(!data.approve && !data.reason)return fail("Describe the changes needed.");
    const res=await db.prepare(`UPDATE proposals SET status=?,reason=?,decision=?,reviewer=?
      WHERE id=? AND status='pending' AND (?=0 OR NOT EXISTS(
        SELECT 1 FROM proposals AS prev WHERE prev.entry=proposals.entry AND prev.status='approved' AND prev.base=proposals.base
      ))`).bind(data.approve?"approved":"returned",data.reason,now,user.userId,data.id,data.approve?1:0).run();
    if(!res.meta.changes)return fail("Already reviewed or superseded. Refresh and return any outdated revision for changes.",409);
  }else{
    if(!owner)return fail("Only the owner can manage editors.",403);
    if(data.email===ownerMail)return fail("The owner already has editorial access.");
    await db.prepare(data.grant?"INSERT OR IGNORE INTO editors(email,granted) VALUES (?,?)":"DELETE FROM editors WHERE email=?")
      .bind(...(data.grant?[data.email,now]:[data.email])).run();
  }
  return Response.json({ok:true},{headers});
}
