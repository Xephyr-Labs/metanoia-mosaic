import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {createChatbot} from '../packages/core/dist/index.js';
import {fitToolOutput,searchToolOutput} from '../packages/core/dist/tools.js';
const originalFetch=globalThis.fetch;

// Runs one turn where the model calls every named tool in one round, and returns the tool messages it got back.
async function toolTurn(content,tools,names,extra={}){
 const dir=await mkdtemp(`${tmpdir()}/chat-toolbudget-`);let calls=0,seen;
 globalThis.fetch=async(_,init)=>{const body=JSON.parse(init.body);if(body.stream===false)return Response.json({choices:[{message:{content:'t'}}]});
  calls++;if(calls===2)seen=body.messages.filter(m=>m.role==='tool').map(m=>m.content);
  const chunk=calls===1?{choices:[{delta:{tool_calls:names.map((name,index)=>({index,id:`c${index}`,type:'function',function:{name,arguments:'{}'}}))},finish_reason:'tool_calls'}]}:{choices:[{delta:{content:'done'}}]};
  return new Response(`data: ${JSON.stringify(chunk)}\n\ndata: [DONE]\n\n`,{headers:{'content-type':'text/event-stream'}});};
 const bot=createChatbot({provider:{baseUrl:'https://mock.test/v1/',apiKey:'test',model:'test'},identity:()=>({userId:'u'}),storage:{filename:`${dir}/db.sqlite`},tools,...extra});
 try{await bot.ready;const call=(path,init={})=>bot.handle(new Request(`http://app.test${path}`,init));
  const id=(await(await call('/conversations',{method:'POST'})).json()).conversation.id;
  await(await call(`/conversations/${id}/messages`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({content})})).text();
  return seen;
 }finally{await bot.close();globalThis.fetch=originalFetch;await rm(dir,{recursive:true,force:true});}
}
// Over 20,000 chars (the per-call cap), so it is always trimmed.
const orders=Array.from({length:600},(_,i)=>({id:`order-${i}`,status:'shipped',note:'standard ground delivery, nothing unusual about this one'}));
orders[520]={id:'order-520',status:'delayed',note:'stuck at customs in Rotterdam awaiting the paperwork'};
const tool=(name,result)=>({name,description:name,parameters:{type:'object',properties:{}},execute:async()=>result});

test('an oversized tool result keeps the items that match the question, not only its head',async()=>{
 const [result]=await toolTurn('Why is my order stuck at customs?',[tool('orders',orders)],['orders']);
 assert.ok(result.length<=800*3.7,`result is ${result.length} chars`);
 assert.match(result,/Rotterdam/);
 assert.match(result,/kept \d+ of 600 items/);
});

test('calls in one round share the tool budget instead of the first one taking all of it',async()=>{
 const big='x'.repeat(30_000);
 const results=await toolTurn('hi',[tool('a',big),tool('b',big)],['a','b']);
 assert.equal(results.length,2);
 for(const result of results)assert.ok(result.length>=700,`result is ${result.length} chars`);
 assert.doesNotMatch(results[1],/omitted/);
});

test('fitToolOutput keeps JSON valid, keeps wrapper fields, and passes small output through',()=>{
 assert.equal(fitToolOutput('small',100,'q').text,'small');
 assert.equal(fitToolOutput('small',100,'q').trimmed,false);
 const wrapped=JSON.stringify({total:60,results:orders});
 const fitted=fitToolOutput(wrapped,1000,'customs').text;
 const json=JSON.parse(fitted.slice(0,fitted.lastIndexOf('\n[')));
 assert.equal(json.total,60);assert.ok(json.results.some(o=>o.id==='order-520'));
 assert.ok(fitted.length<=1000);
 const text=Array.from({length:100},(_,i)=>i===77?'error: disk full on node-7':`line ${i} ok`).join('\n');
 assert.match(fitToolOutput(text,300,'why disk full').text,/disk full/);
 assert.equal(fitToolOutput('y'.repeat(500),100,'q').text,'y'.repeat(100));
});

test('searchToolOutput returns only unseen matches and moves on with each search',()=>{
 const fitted=fitToolOutput(JSON.stringify(orders),600,'shipped');
 assert.doesNotMatch(fitted.text,/Rotterdam/);
 const stash=[{name:'orders',parts:fitted.parts,shown:fitted.shown}];
 assert.match(searchToolOutput(stash,'customs Rotterdam',2000),/^orders: .*Rotterdam/);
 assert.match(searchToolOutput(stash,'customs Rotterdam',2000),/No unseen matches/);
 const first=searchToolOutput(stash,'shipped',400),second=searchToolOutput(stash,'shipped',400);
 assert.match(first,/unseen matches shown/);
 const ids=out=>out.match(/order-\d+/g);
 assert.ok(ids(second).every(id=>!ids(first).includes(id)));
});

// Scripted provider: each round returns the next reply; records the tools and tool messages each round was sent.
async function scriptedTurn(content,tools,rounds){
 const dir=await mkdtemp(`${tmpdir()}/chat-toolsearch-`);const sent=[];
 globalThis.fetch=async(_,init)=>{const body=JSON.parse(init.body);if(body.stream===false)return Response.json({choices:[{message:{content:'t'}}]});
  sent.push({tools:(body.tools??[]).map(t=>t.function?.name),toolMessages:body.messages.filter(m=>m.role==='tool').map(m=>m.content)});
  const next=rounds[sent.length-1];
  const chunk=next?{choices:[{delta:{tool_calls:[{index:0,id:`c${sent.length}`,type:'function',function:{name:next.name,arguments:JSON.stringify(next.args??{})}}]},finish_reason:'tool_calls'}]}:{choices:[{delta:{content:'done'}}]};
  return new Response(`data: ${JSON.stringify(chunk)}\n\ndata: [DONE]\n\n`,{headers:{'content-type':'text/event-stream'}});};
 const bot=createChatbot({provider:{baseUrl:'https://mock.test/v1/',apiKey:'test',model:'test'},identity:()=>({userId:'u'}),storage:{filename:`${dir}/db.sqlite`},tools});
 try{await bot.ready;const call=(path,init={})=>bot.handle(new Request(`http://app.test${path}`,init));
  const id=(await(await call('/conversations',{method:'POST'})).json()).conversation.id;
  const reply=await(await call(`/conversations/${id}/messages`,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({content})})).text();
  return {sent,reply};
 }finally{await bot.close();globalThis.fetch=originalFetch;await rm(dir,{recursive:true,force:true});}
}

test('after a result is trimmed the model can search what was cut, within this turn',async()=>{
 const {sent,reply}=await scriptedTurn('List my orders',[tool('orders',orders)],[{name:'orders'},{name:'search_tool_output',args:{query:'customs'}}]);
 assert.ok(!sent[0].tools.includes('search_tool_output'),'not offered before anything is trimmed');
 assert.match(sent[1].toolMessages[0],/Call search_tool_output/);
 assert.ok(sent[1].tools.includes('search_tool_output'));
 assert.doesNotMatch(sent[1].toolMessages[0],/Rotterdam/);
 assert.match(sent[2].toolMessages[1],/^orders: .*Rotterdam/);
 assert.match(reply,/done/);
});

test('the search tool is not offered when nothing was trimmed, and is capped at two per turn',async()=>{
 const small=await scriptedTurn('hi',[tool('small','ok')],[{name:'small'}]);
 assert.ok(!small.sent[1].tools.includes('search_tool_output'));
 const search={name:'search_tool_output',args:{query:'shipped'}};
 const capped=await scriptedTurn('List my orders',[tool('orders',orders)],[{name:'orders'},search,search,search]);
 assert.match(capped.sent[4].toolMessages[3],/tool_limit_reached/);
});

test('a host tool named search_tool_output keeps its name and no built-in is added',async()=>{
 const {sent}=await scriptedTurn('List my orders',[tool('orders',orders),tool('search_tool_output','host result')],[{name:'orders'},{name:'search_tool_output',args:{}}]);
 assert.doesNotMatch(sent[1].toolMessages[0],/Call search_tool_output/);
 assert.equal(sent[1].tools.filter(name=>name==='search_tool_output').length,1);
 assert.equal(sent[2].toolMessages[1],'host result');
});

test('a tool called in a later round still gets room after an oversized first result',async()=>{
 const {sent}=await scriptedTurn('List my orders',[tool('orders',orders),tool('details','x'.repeat(5000))],[{name:'orders'},{name:'details'}]);
 assert.ok(sent[1].toolMessages[0].length<=800*3.7/2+1,`first result is ${sent[1].toolMessages[0].length} chars`);
 assert.ok(sent[2].toolMessages[1].length>=700,`later result is ${sent[2].toolMessages[1].length} chars`);
});

test('a single result that fits the reserve is kept whole, not trimmed to half',async()=>{
 const medium=Array.from({length:50},(_,i)=>`row ${i}: ${'v'.repeat(40)}`).join('\n');
 assert.ok(medium.length>1480&&medium.length<2960);
 const [result]=await toolTurn('hi',[tool('medium',medium)],['medium']);
 assert.equal(result,medium);
});


test('ranking prefers rare query words, and matches short tokens and plurals',()=>{
 // Old overlap scoring picked the short "server ok" lines; the one rare word "timeout" should win.
 const logs=[...Array.from({length:50},(_,i)=>`server ${i} ok`),'request failed with timeout after waiting thirty long seconds for upstream'].join('\n');
 assert.match(fitToolOutput(logs,200,'server timeout').text,/timeout/);
 const nodes=Array.from({length:40},(_,i)=>`node ${i} ${i===7?'down':'up'}`).join('\n');
 // Only "7" tells the lines apart; the old scoring ignored words under 3 letters and kept the head.
 assert.match(fitToolOutput(nodes,120,'node 7').text,/node 7 down/);
 const stash=[{name:'t',parts:['order 5 failed','invoice 6 paid'],shown:new Set()}];
 assert.match(searchToolOutput(stash,'orders',500),/order 5 failed/);
});

test('searches share the tool reserve and exhausted search disappears from the request',async()=>{
 const search={name:'search_tool_output',args:{query:'shipped'}};
 const {sent}=await scriptedTurn('List orders',[tool('orders',orders)],[{name:'orders'},search,search]);
 const last=sent.at(-1);
 assert.ok(last.toolMessages.join('').length<=800*3.7);
 assert.match(last.toolMessages[1],/shipped/);
 assert.match(last.toolMessages[2],/shipped/);
 assert.deepEqual(last.tools,['orders']);
});
