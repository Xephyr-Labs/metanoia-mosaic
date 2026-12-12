import { ChatbotError } from "./errors.js";
import type { ChatbotTool, ChatbotToolContext } from "./types.js";

export function providerTools(tools:ChatbotTool[]){
  return tools.map(tool=>({type:"function",function:{name:tool.name,description:tool.description,parameters:tool.parameters}}));
}

function matchesType(value:unknown,type:unknown):boolean{
  if(Array.isArray(type))return type.some(item=>matchesType(value,item));
  switch(type){
    case "object":return !!value&&typeof value==="object"&&!Array.isArray(value);
    case "array":return Array.isArray(value);
    case "string":return typeof value==="string";
    case "integer":return typeof value==="number"&&Number.isInteger(value);
    case "number":return typeof value==="number"&&Number.isFinite(value);
    case "boolean":return typeof value==="boolean";
    case "null":return value===null;
    default:return true;
  }
}

function validateValue(schema:Record<string,unknown>,value:unknown,depth=0):boolean{
  if(depth>8||!matchesType(value,schema.type))return false;
  if(Array.isArray(schema.enum)&&!schema.enum.some(item=>JSON.stringify(item)===JSON.stringify(value)))return false;
  if(typeof value==="string"){
    if(typeof schema.maxLength==="number"&&value.length>schema.maxLength)return false;
    if(typeof schema.minLength==="number"&&value.length<schema.minLength)return false;
  }
  if(typeof value==="number"){
    if(typeof schema.maximum==="number"&&value>schema.maximum)return false;
    if(typeof schema.minimum==="number"&&value<schema.minimum)return false;
  }
  if(Array.isArray(value)&&schema.items&&typeof schema.items==="object"){
    if(typeof schema.maxItems==="number"&&value.length>schema.maxItems)return false;
    if(typeof schema.minItems==="number"&&value.length<schema.minItems)return false;
    if(!value.every(item=>validateValue(schema.items as Record<string,unknown>,item,depth+1)))return false;
  }
  if(value&&typeof value==="object"&&!Array.isArray(value)){
    const object=value as Record<string,unknown>,properties=(schema.properties&&typeof schema.properties==="object"?schema.properties:{}) as Record<string,Record<string,unknown>>;
    const required=Array.isArray(schema.required)?schema.required.filter((key):key is string=>typeof key==="string"):[];
    if(required.some(key=>!Object.prototype.hasOwnProperty.call(object,key)))return false;
    if(schema.additionalProperties===false&&Object.keys(object).some(key=>!Object.prototype.hasOwnProperty.call(properties,key)))return false;
    for(const [key,propertySchema] of Object.entries(properties))if(Object.prototype.hasOwnProperty.call(object,key)&&!validateValue(propertySchema,object[key],depth+1))return false;
  }
  return true;
}

export function parseToolArguments(raw:string,schema:Record<string,unknown>){
  if(raw.length>16_000)throw new ChatbotError("invalid_tool_arguments","Tool arguments are too large.",502);
  let value:unknown;try{value=JSON.parse(raw);}catch{throw new ChatbotError("invalid_tool_arguments","Tool arguments were not valid JSON.",502);}
  if(!value||typeof value!=="object"||Array.isArray(value)||!validateValue(schema,value))throw new ChatbotError("invalid_tool_arguments","Tool arguments did not match the registered schema.",502);
  return value as Record<string,unknown>;
}

export async function executeTool(tool:ChatbotTool,args:Record<string,unknown>,context:ChatbotToolContext,timeoutMs:number){
  const controller=new AbortController(),signal=AbortSignal.any([context.signal,controller.signal]);
  let timer:ReturnType<typeof setTimeout>|undefined;
  try{
    const timeout=new Promise<never>((_,reject)=>{timer=setTimeout(()=>{controller.abort(new Error("Tool timed out"));reject(new Error("Tool timed out"));},timeoutMs);});
    const result=await Promise.race([Promise.resolve(tool.execute(args,{...context,signal})),timeout]);
    let content:string;
    try{content=typeof result==="string"?result:JSON.stringify(result)??"null";}catch{content="null";}
    return content;
  }finally{if(timer)clearTimeout(timer);}
}

// Letters and digits only, any length (so "7" counts); a trailing plural "s" is dropped so "orders" matches "order".
const tokens=(text:string)=>text.toLocaleLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean).map(word=>word.length>3&&word.endsWith("s")&&!word.endsWith("ss")?word.slice(0,-1):word);
// BM25 (k1 1.2, b 0.75): rare query words weigh more, and a long part cannot win just by containing more words.
// shortcut: words only, no synonyms or meaning; use embeddings if tools return prose that users paraphrase.
const rank=(parts:string[],query:string)=>{
  const terms=[...new Set(tokens(query))];
  const docs=parts.map(part=>{const list=tokens(part),counts=new Map<string,number>();for(const word of list)counts.set(word,(counts.get(word)??0)+1);return {counts,length:list.length};});
  const average=docs.reduce((sum,doc)=>sum+doc.length,0)/(docs.length||1)||1;
  const idf=new Map(terms.map(term=>{const n=docs.filter(doc=>doc.counts.has(term)).length;return [term,Math.log(1+(docs.length-n+.5)/(n+.5))];}));
  return docs.map((doc,index)=>{
    let score=0;
    for(const term of terms){const frequency=doc.counts.get(term);if(frequency)score+=idf.get(term)!*frequency*2.2/(frequency+1.2*(.25+.75*doc.length/average));}
    return {index,score};
  }).sort((a,b)=>b.score-a.score||a.index-b.index);
};

/** The full output of a trimmed tool result, kept for the rest of the turn so the model can search it. */
export type ToolOutputStash={name:string;parts:string[];shown:Set<number>};

// Cuts an oversized result to the items or lines that best match the request, so the answer is not lost just because it sits past the head.
export function fitToolOutput(content:string,limit:number,query:string,hint=""):{text:string;parts:string[];shown:Set<number>;trimmed:boolean}{
  if(content.length<=limit)return {text:content,parts:[],shown:new Set(),trimmed:false};
  let parsed:unknown;try{parsed=JSON.parse(content);}catch{/* not JSON: fit it line by line */}
  let list:unknown[]|undefined,wrap=(items:unknown[])=>JSON.stringify(items);
  if(Array.isArray(parsed))list=parsed;
  else if(parsed&&typeof parsed==="object"){
    // A wrapper such as {total, results:[...]}: trim its largest array and keep the other fields.
    const object=parsed as Record<string,unknown>,key=Object.keys(object).filter(k=>Array.isArray(object[k])).sort((a,b)=>JSON.stringify(object[b]).length-JSON.stringify(object[a]).length)[0];
    if(key){list=object[key] as unknown[];wrap=items=>JSON.stringify({...object,[key]:items});}
  }
  // shortcut: JSON with no array, or one very long line, is a single part, so it can only be cut by length; split it further if tools return that shape.
  const parts=list?list.map(item=>JSON.stringify(item)??"null"):content.split("\n");
  const note=(kept:number)=>`\n[Output trimmed to fit: kept ${kept} of ${parts.length} ${list?"items":"lines"}, those most relevant to the request.${hint}]`;
  const room=limit-note(parts.length).length-(list?wrap([]).length:0);
  const chosen:number[]=[];let used=0;
  for(const {index} of rank(parts,query)){const cost=parts[index]!.length+1;if(used+cost>room)continue;chosen.push(index);used+=cost;}
  if(!chosen.length)return {text:content.slice(0,limit),parts,shown:new Set(),trimmed:true};
  chosen.sort((a,b)=>a-b);
  return {text:(list?wrap(chosen.map(index=>list![index])):chosen.map(index=>parts[index]).join("\n"))+note(chosen.length),parts,shown:new Set(chosen),trimmed:true};
}

// Returns matching parts the model has not seen yet, best first, and marks them seen so a repeat search moves on.
export function searchToolOutput(stash:ToolOutputStash[],query:string,limit:number){
  const matches=stash.flatMap(entry=>rank(entry.parts,query).filter(({index,score})=>score>0&&!entry.shown.has(index)).map(({index,score})=>({entry,index,score}))).sort((a,b)=>b.score-a.score);
  if(!matches.length)return "No unseen matches for that query in this turn's tool output.";
  const lines:string[]=[];let used=0;
  for(const {entry,index} of matches){const line=`${entry.name}: ${entry.parts[index]}`;if(used+line.length+1>limit-80)continue;lines.push(line);used+=line.length+1;entry.shown.add(index);}
  if(!lines.length)return "Matches were found but each is too large to return; try a narrower query.";
  return lines.join("\n")+(lines.length<matches.length?`\n[${lines.length} of ${matches.length} unseen matches shown; search again for more.]`:"");
}
