// Deterministic limits, not an LLM summarizer or a billing meter.
import {parisDay,periods} from './usage.mjs';
export const PROFILES=Object.freeze({
 eco:Object.freeze({max_chars:2500,limit:5,excerpt_chars:240,per_type:1,tags:5,document_chars:1200}),
 intelligent:Object.freeze({max_chars:8000,limit:12,excerpt_chars:600,per_type:3,tags:12,document_chars:6000}),
 deep:Object.freeze({max_chars:20000,limit:30,excerpt_chars:1200,per_type:5,tags:30,document_chars:12000})
});
const defaultMode='eco',enc=new TextEncoder();
const absent=e=>/no such table|does not exist/i.test(String(e));
export const bytes=s=>enc.encode(s).length;
export const jsonChars=value=>JSON.stringify(value).length;
export function clip(text,limit){
 const v=String(text??'');if(v.length<=limit)return v;
 // Never split a surrogate pair.
 const end=v.charCodeAt(limit-1);return v.slice(0,limit-(end>=0xd800&&end<=0xdbff?1:0));
}
export async function optimizerSettings(env){
 try{const row=await env.DB.prepare('SELECT mode FROM token_optimizer_settings WHERE id=1').bind().first();
 return {mode:Object.hasOwn(PROFILES,row?.mode)?row.mode:defaultMode,available:!!row};}
 catch(e){if(absent(e))return {mode:defaultMode,available:false};throw e;}
}
export async function setOptimizerMode(env,mode){
 if(!Object.hasOwn(PROFILES,mode))throw new Error('Invalid mode');
 await env.DB.prepare('UPDATE token_optimizer_settings SET mode=? WHERE id=1').bind(mode).run();
 return optimizerSettings(env);
}
export async function policyFor(env,args={}){
 const setting=args.mode?{mode:args.mode}:await optimizerSettings(env);
 const mode=Object.hasOwn(PROFILES,setting.mode)?setting.mode:defaultMode;
 return {mode,...PROFILES[mode],...(args.max_chars!==undefined?{max_chars:args.max_chars}:{}),...(args.limit!==undefined?{limit:args.limit}:{}),offset:args.offset??0};
}
export function compactNode(n,p){
 const content=clip(n.content,p.excerpt_chars),tags=(n.tags||[]).slice(0,p.tags);
 return {...n,content,content_truncated:!!n.content_truncated||content.length<n.content.length,tags,...(tags.length<(n.tags||[]).length?{tags_truncated:true}:{})};
}
export function compactRelation(r,p){
 const justification=clip(r.justification,p.excerpt_chars);
 return {...r,justification,...(justification.length<r.justification.length?{justification_truncated:true}:{})};
}
// Fill, in rank order, without dropping or silently jumping over a later row.
export function packRows(rows,budget,wrap=x=>x){
 const result=[];
 for(const row of rows){result.push(row);if(jsonChars(wrap(result))>budget){result.pop();break;}}
 return result;
}
export function revisionResponse(node,known){
 return known!==undefined&&node.revision===known?{id:node.id,type:node.type,revision:node.revision,unchanged:true}:node;
}
export async function recordToolUsage(env,{tool,mode,input,output,conditional_saved_bytes=0},date=new Date()){
 await env.DB.prepare(`INSERT INTO mcp_tool_usage_daily(day,tool,mode,calls,input_bytes,output_bytes,conditional_saved_bytes) VALUES(?,?,?,1,?,?,?)
 ON CONFLICT(day,tool,mode) DO UPDATE SET calls=calls+1,input_bytes=input_bytes+excluded.input_bytes,output_bytes=output_bytes+excluded.output_bytes,conditional_saved_bytes=conditional_saved_bytes+excluded.conditional_saved_bytes`).bind(parisDay(date),tool,mode,bytes(input),bytes(output),conditional_saved_bytes).run();
}
export async function optimizerStatus(env,date=new Date()){
 const settings=await optimizerSettings(env),p=periods(date);
 let tools=[],tracking_available=settings.available;
 try{tools=(await env.DB.prepare('SELECT tool,mode,sum(calls) AS calls,sum(input_bytes) AS input_bytes,sum(output_bytes) AS output_bytes,sum(conditional_saved_bytes) AS conditional_saved_bytes FROM mcp_tool_usage_daily WHERE day>=? AND day<=? GROUP BY tool,mode ORDER BY output_bytes DESC,tool,mode').bind(p.month,p.day).all()).results;}
 catch(e){if(!absent(e))throw e;tracking_available=false;}
 const total=tools.reduce((a,t)=>({calls:a.calls+t.calls,input_bytes:a.input_bytes+t.input_bytes,output_bytes:a.output_bytes+t.output_bytes,conditional_saved_bytes:a.conditional_saved_bytes+t.conditional_saved_bytes}),{calls:0,input_bytes:0,output_bytes:0,conditional_saved_bytes:0});
 return {...settings,tracking_available,profiles:PROFILES,period:{from:p.month,through:p.day,timezone:'Europe/Paris'},total,tools,notice:'Octets MCP mesurés depuis activation du suivi. Économies conditionnelles : différence avec la même fiche complète, pas toute la consommation ChatGPT.'};
}
