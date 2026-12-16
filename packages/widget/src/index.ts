import { renderMarkdown } from "./render/markdown.js";
import { seriesColors } from "./render/chart.js";
import type { RichOptions } from "./render/util.js";
export type { RichOptions } from "./render/util.js";
/** accentText: text and icons drawn on accent surfaces (send, launcher, user messages, chosen choices). */
export type WidgetColors = Partial<Record<"accent" | "accentText" | "panel" | "text" | "muted" | "userMessage" | "assistantMessage" | "border", string>>;
export type WidgetLabels = Partial<Record<
  | "openChat" | "closeChat" | "assistant" | "hereToHelp" | "chatTools" | "history" | "newChat" | "settings"
  | "messagePlaceholder" | "send" | "attachImage" | "recordVoice" | "voiceUnavailable" | "transcribing"
  | "reviewTranscription" | "transcriptionFailed" | "microphoneDenied" | "assistantResponding" | "nextSteps"
  | "responseComplete" | "startFailed" | "uploadFailed" | "networkFailed" | "useSuggestion" | "listen" | "stopAudio"
  | "audioUnavailable" | "unavailable" | "back" | "conversation" | "preferencesTitle" | "savePreferences" | "saved"
  | "invalidJson" | "rememberedTitle" | "memoryPlaceholder" | "remember" | "save" | "remove"
  | "assistantChat" | "message" | "preferencesJson" | "addMemory" | "imageAttachment" | "describeImage" | "toolWorking" | "toolComplete"
  | "saveFailed" | "removeFailed" | "responseInterrupted" | "noConversations" | "stop" | "responseStopped" | "notSent" | "retry" | "copyCode" | "copied" | "renderFailed" | "rendering" | "sendChoices" | "illustration" | "diagram"
  | "attachFile" | "readFile" | "removeAttachment" | "shared" | "links" | "media" | "files" | "rename" | "chatName" | "cancel" | "noLinks" | "noMedia" | "noFiles" | "sentImage" | "cannotAttach",
  string
>>;
export type ConversationStore = { load():string|undefined|Promise<string|undefined>; save(id:string):void|Promise<void>; clear?():void|Promise<void> };
export type WidgetOptions = {
 endpoint:string; headers?:HeadersInit|(()=>HeadersInit|Promise<HeadersInit>); credentials?:RequestCredentials; fetch?:typeof fetch;
 conversationStore?:ConversationStore; labels?:WidgetLabels; locale?:string; dir?:"ltr"|"rtl"|"auto";
 name?:string; avatarUrl?:string; theme?:"light"|"dark"|"system"; placement?:"bottom-right"|"bottom-left";
 width?:number; height?:number; accent?:string; colors?:WidgetColors; font?:string;
 launcher?:"bubble"|"button"; greeting?:string; suggestedPrompts?:string[];
 /** Render the chat inside the host element, always open: no launcher, no close, no floating panel. The host sets the size. */
 inline?:boolean;
 rich?:RichOptions;
 /** Called when the user presses a button that hands an action to the host page (an `actions` or `cards` button with `host`). */
 onAction?:(event:{action:string;params:Record<string,unknown>})=>void;
 /** Extra tabs in the Shared view for links the host recognizes, e.g. {label:"Journeys",match:url=>url.pathname.startsWith("/journey")}. Matched links leave the plain Links tab. */
 linkGroups?:Array<{label:string;match:(url:URL)=>boolean}>;
};
const labelDefaults:Required<WidgetLabels>={openChat:"Open chat",closeChat:"Close chat",assistant:"Assistant",hereToHelp:"Here to help",chatTools:"Chat tools",history:"History",newChat:"New chat",settings:"Settings",messagePlaceholder:"Message…",send:"Send",attachImage:"Attach image",recordVoice:"Record voice message",voiceUnavailable:"Voice input is unavailable in this browser.",transcribing:"Transcribing…",reviewTranscription:"Review the transcription, then send it.",transcriptionFailed:"Voice transcription failed.",microphoneDenied:"Microphone permission was not granted.",assistantResponding:"Assistant is responding…",nextSteps:"Finding useful next steps…",responseComplete:"Assistant response complete.",startFailed:"Unable to start a conversation.",uploadFailed:"One or more images could not be uploaded.",networkFailed:"Could not reach the assistant. Try again.",useSuggestion:"Use suggestion",listen:"Listen",stopAudio:"Stop audio",audioUnavailable:"Audio unavailable",unavailable:"Chat is unavailable",back:"Back",conversation:"Conversation",preferencesTitle:"Your preferences",savePreferences:"Save preferences",saved:"Saved",invalidJson:"Invalid JSON",rememberedTitle:"Remembered about you",memoryPlaceholder:"A detail you want remembered",remember:"Remember",save:"Save",remove:"Remove",assistantChat:"Assistant chat",message:"Message",preferencesJson:"Preferences JSON",addMemory:"Add a memory",imageAttachment:"Image attachment",describeImage:"Describe this image.",toolWorking:"Working…",toolComplete:"complete",saveFailed:"Unable to save. Try again.",removeFailed:"Unable to remove. Try again.",responseInterrupted:"The response was interrupted.",noConversations:"No conversations yet.",stop:"Stop",responseStopped:"Response stopped.",notSent:"Not sent",retry:"Retry",copyCode:"Copy",copied:"Copied",renderFailed:"Couldn't render this block.",rendering:"Rendering…",sendChoices:"Send selection",illustration:"Illustration",diagram:"Diagram",attachFile:"Attach file",readFile:"Take a look at this file.",removeAttachment:"Remove attachment",shared:"Shared",links:"Links",media:"Media",files:"Files",rename:"Rename",chatName:"Chat name",cancel:"Cancel",noLinks:"Links from your chats will appear here.",noMedia:"Images you send will appear here.",noFiles:"Files you attach will appear here.",sentImage:"Sent image",cannotAttach:"Can't attach"};
type Config={branding:{name:string;greeting:string;theme:string;placement:string;width:number;height:number;avatarUrl?:string;colors?:Record<string,string>;font?:string;locale?:string;suggestedPrompts?:string[];launcher?:"bubble"|"button"};capabilities:{images:boolean;documents?:boolean;documentTypes?:string[];voiceInput:boolean;voiceOutput:boolean;suggestions:boolean;suggestionCount?:number;voiceInputMaxSeconds?:number}};
type Conversation={id:string;title:string;updated_at?:string};type SharedSource={conversationId:string;conversationTitle:string};type Shared={links:Array<SharedSource&{url:string;title:string}>;media:Array<SharedSource&{id:string}>;files:Array<SharedSource&{id:string;name:string}>};
/** A stored user message is the typed text, then one block per attached file (see fileBlock in core); the files draw as chips. */
const FILE_START="\n\n<attached-file name=\"";
function splitFiles(content:string){const names:string[]=[];let at=content.indexOf(FILE_START);const typed=at<0?content:content.slice(0,at);while(at>=0){const start=at+FILE_START.length,end=content.indexOf("\">",start);if(end<0)break;names.push(content.slice(start,end));at=content.indexOf(FILE_START,end);}return {typed,names};}
const EXTENSIONS:Record<string,string>={"application/pdf":".pdf","application/vnd.openxmlformats-officedocument.wordprocessingml.document":".docx","text/plain":".txt","text/markdown":".md","text/csv":".csv"};type Message={id:string;role:string;content:string;status:string;suggestions?:string[];mediaIds?:string[]};
const css=`
:host{
  all:initial;
  --omni-accent:#2f5d62;
  --omni-bg:#fdfdfc;
  --omni-fg:#191a22;
  --omni-muted:#6b6d79;
  --omni-ring:var(--omni-accent);
  --omni-link:var(--omni-accent);
  --omni-danger:#b42318;
  --omni-border:#e8e8ee;
  --omni-field-border:color-mix(in srgb,var(--omni-fg) 50%,var(--omni-bg));
  --omni-user-bg:var(--omni-accent);
  --omni-assistant-bg:#f4f4f7;
  --omni-font:ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;
  --omni-ease:cubic-bezier(.2,.8,.2,1);
  color:var(--omni-fg);
  font-family:var(--omni-font);
  font-synthesis:none;
  text-rendering:optimizeLegibility;
}
*{box-sizing:border-box}
button,textarea,input{font:inherit}
button{ -webkit-tap-highlight-color:transparent }
button:disabled{opacity:.6;cursor:wait}
.launcher{
  position:fixed;z-index:2147483000;bottom:24px;width:58px;height:58px;
  border:0;border-radius:20px;background:var(--omni-accent);color:var(--omni-on-accent,#fff);
  display:grid;place-items:center;box-shadow:0 8px 28px #17152e38;cursor:pointer;
  transition:transform .18s var(--omni-ease),box-shadow .18s var(--omni-ease);
}
.launcher:hover{transform:translateY(-2px);box-shadow:0 12px 32px #17152e45}
.launcher:active{transform:scale(.96)}
.launcher:focus-visible,.panel button:focus-visible,.compose textarea:focus-visible,.settings input:focus-visible,.settings textarea:focus-visible{outline:2px solid var(--omni-ring);outline-offset:2px}
.launcher svg,.utility-button svg{width:22px;height:22px;pointer-events:none}
.launcher.button{display:block;width:auto;max-width:min(260px,calc(100vw - 48px));min-height:52px;border-radius:16px;padding:0 19px;font-size:14px;font-weight:650;letter-spacing:-.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.right{right:24px}.left{left:24px}
.panel{
  position:fixed;z-index:2147483000;bottom:94px;container-type:size;
  width:min(var(--omni-width,390px),calc(100vw - 28px));
  height:min(var(--omni-height,650px),calc(100dvh - 112px));
  background:var(--omni-bg);color:var(--omni-fg);
  border:1px solid var(--omni-border);border-radius:22px;
  box-shadow:0 24px 72px #17152e2b,0 3px 10px #17152e12;
  display:flex;flex-direction:column;overflow:hidden;
  animation:omni-enter .2s cubic-bezier(.2,.8,.2,1) both;
}
@keyframes omni-enter{from{opacity:0;transform:translateY(8px) scale(.985)}to{opacity:1;transform:translateY(0) scale(1)}}
.right.panel{right:24px}.left.panel{left:24px}.hidden{display:none!important}
.head{
  min-height:76px;background:var(--omni-bg);color:var(--omni-fg);
  display:flex;align-items:center;gap:12px;padding:15px 18px;
  border-bottom:1px solid var(--omni-border);
}
.avatar{width:42px;height:42px;flex:0 0 42px;border-radius:15px;object-fit:cover;background:color-mix(in srgb,var(--omni-accent) 12%,var(--omni-bg))}
.head .identity{min-width:0;display:flex;flex-direction:column;gap:3px}
.head .title{font-size:15px;font-weight:680;letter-spacing:-.025em;overflow-wrap:anywhere}
.head .presence{font-size:11px;color:var(--omni-muted);display:flex;align-items:center;gap:6px}
.head .presence:before{content:"";width:6px;height:6px;border-radius:50%;background:#36a879}
.head button{margin-inline-start:auto;width:34px;height:34px;flex:0 0 34px;color:var(--omni-muted);background:transparent;border:0;border-radius:11px;font-size:21px;cursor:pointer}
.head button:hover,.toolbar button:hover{background:color-mix(in srgb,var(--omni-fg) 6%,transparent);color:var(--omni-fg)}
.toolbar{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));align-items:center;gap:5px;padding:9px 13px;border-bottom:1px solid var(--omni-border)}
.toolbar button{display:flex;align-items:center;justify-content:center;min-width:0;min-height:34px;border:0;border-radius:10px;padding:0 7px;background:transparent;color:var(--omni-muted);font-size:12px;font-weight:600;white-space:nowrap;cursor:pointer;transition:background .15s var(--omni-ease),color .15s var(--omni-ease)}
.toolbar button:first-child{margin-left:0}
.toolbar button:hover{background:var(--omni-assistant-bg);color:var(--omni-fg)}
.messages{padding:20px 18px;overflow:auto;overscroll-behavior:contain;flex:1;display:flex;flex-direction:column;align-items:flex-start;gap:12px;scrollbar-width:thin;scrollbar-color:var(--omni-border) transparent}
.msg{width:fit-content;max-width:min(88%,520px);white-space:pre-wrap;overflow-wrap:anywhere;padding:12px 15px;border-radius:5px 16px 16px 16px;background:var(--omni-assistant-bg);line-height:1.58;font-size:13px;letter-spacing:.002em}
.msg.rich{white-space:normal}
.msg.rich p,.msg.rich li{white-space:pre-wrap;margin:0}
.msg.rich p+p,.msg.rich p+ul,.msg.rich p+ol,.msg.rich ul+p,.msg.rich ol+p,.msg.rich pre+p,.msg.rich p+pre{margin-top:.65em}
.msg.rich :is(.code-block,.table-wrap,blockquote,hr,.math-display,pre,.chart,.diagram,.illustration,.choices)+:is(p,ul,ol,.code-block,.table-wrap,blockquote){margin-top:.65em}
.msg.rich .heading{font-weight:680}
.msg.rich ul,.msg.rich ol{margin:0;padding-inline-start:1.25em}
.msg.rich li+li{margin-top:.3em}
.msg.rich code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:.92em;padding:1px 4px;border-radius:5px;background:color-mix(in srgb,var(--omni-fg) 7%,transparent)}
.msg.rich pre{margin:.65em 0 0;padding:10px 12px;border-radius:9px;overflow:auto;white-space:pre;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;background:color-mix(in srgb,var(--omni-fg) 6%,transparent)}
.msg.rich a{color:var(--omni-link);text-underline-offset:2px}
.msg.rich a.cta{display:inline-block;margin-top:.2em;padding:9px 16px;border-radius:999px;background:var(--omni-accent);color:var(--omni-on-accent,#fff);font-weight:600;text-decoration:none}
.msg.rich:has(.table-wrap,.code-block,.chart,.diagram,.illustration,.math-display){width:min(88%,520px)}
.msg.rich .table-wrap{margin-top:.65em;max-width:100%;overflow:auto;border:1px solid var(--omni-border);border-radius:9px}
.msg.rich .table-wrap:focus-visible{outline:2px solid var(--omni-ring);outline-offset:2px}
.msg.rich table{border-collapse:collapse;min-width:100%;font-size:12px}
.msg.rich th,.msg.rich td{padding:6px 9px;border-bottom:1px solid var(--omni-border);text-align:start;vertical-align:top}
.msg.rich tbody tr:last-child td{border-bottom:0}
.msg.rich th{font-weight:650;background:color-mix(in srgb,var(--omni-fg) 4%,transparent)}
.msg.rich blockquote{margin:.65em 0 0;padding-inline-start:10px;border-inline-start:3px solid var(--omni-border);color:var(--omni-muted)}
.msg.rich hr{border:0;border-top:1px solid var(--omni-border);margin:.8em 0}
.msg.rich li.task{list-style:none;margin-inline-start:-1.2em}
.msg.rich img.inline-image{display:block;max-width:100%;height:auto;margin-top:.65em;border-radius:9px}
.msg.rich .code-block{margin-top:.65em;border-radius:9px;overflow:hidden;background:color-mix(in srgb,var(--omni-fg) 6%,transparent)}
.msg.rich .code-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:3px 5px 0 12px;font-size:11px;color:var(--omni-muted)}
.msg.rich .code-bar .copy{min-height:26px;padding:0 8px;border:0;border-radius:7px;background:transparent;color:var(--omni-muted);font-size:11px;cursor:pointer}
.msg.rich .code-bar .copy:hover{background:color-mix(in srgb,var(--omni-fg) 8%,transparent);color:var(--omni-fg)}
.msg.rich .code-block pre{margin:0;background:transparent}
.msg.rich .render-note{margin:0;padding:0 12px 8px;font-size:11px;color:var(--omni-muted)}
.msg.rich .render-pending{margin-top:.65em;padding:14px 12px;border-radius:9px;font-size:12px;color:var(--omni-muted);background:color-mix(in srgb,var(--omni-fg) 4%,transparent)}
.msg.rich .math-display{margin-top:.65em;overflow-x:auto;text-align:center}
.msg.rich pre.math-source{white-space:pre-wrap}
.msg.rich .chart{margin:.65em 0 0}
.msg.rich .chart figcaption{font-weight:650;margin-bottom:4px}
.msg.rich .chart svg{display:block;width:100%;height:auto;overflow:visible}
.chart .tick{font-size:9px;fill:var(--omni-muted)}
.chart .grid{stroke:var(--omni-border);stroke-width:.6}.chart .axis{stroke:var(--omni-muted);stroke-width:.8}
.chart .bar,.chart .slice,.chart .dot{fill:var(--c)}
.chart .slice,.chart .dot.ring{stroke:var(--omni-assistant-bg);stroke-width:2}
.chart .line{fill:none;stroke:var(--c);stroke-width:2;stroke-linejoin:round;stroke-linecap:round}
.chart .area{fill:var(--c);opacity:.16}
.chart .bar:hover,.chart .slice:hover,.chart .dot:hover{opacity:.8}
.series-1{--c:var(--omni-series-1)}.series-2{--c:var(--omni-series-2)}.series-3{--c:var(--omni-series-3)}.series-4{--c:var(--omni-series-4)}.series-5{--c:var(--omni-series-5)}.series-6{--c:var(--omni-series-6)}.series-7{--c:var(--omni-series-7)}.series-8{--c:var(--omni-series-8)}
.chart .legend{display:flex;flex-wrap:wrap;gap:4px 12px;list-style:none;margin:6px 0 0;padding:0;font-size:11px;color:var(--omni-muted)}
.chart .legend li{display:flex;align-items:center;gap:5px;margin:0}
.chart .swatch{width:9px;height:9px;border-radius:3px;background:var(--c)}
.msg.rich .choices{margin-top:.75em}
.msg.rich .actions{margin-top:.75em}
.msg.rich .choice.primary{background:var(--omni-accent);border-color:var(--omni-accent);color:var(--omni-on-accent,#fff);font-weight:650}
.msg.rich .choice.primary:hover:not(:disabled){background:color-mix(in srgb,var(--omni-accent) 88%,#000)}
.msg.rich .actions-heading{font-weight:650;margin-bottom:6px}
.msg.rich .cards{display:grid;gap:8px;margin-top:.75em}
.msg.rich .card{display:flex;gap:10px;padding:10px;border:1px solid var(--omni-field-border);border-radius:12px;background:var(--omni-bg)}
.msg.rich .card-image{width:44px;height:44px;flex:none;border-radius:50%;object-fit:cover;margin:0}
.msg.rich .card-body{min-width:0;flex:1}
.msg.rich .card-title{font-weight:650;margin:0}
.msg.rich .card-subtitle{margin:1px 0 0;font-size:12px;color:var(--omni-muted)}
.msg.rich .card-facts{display:flex;flex-wrap:wrap;gap:2px 10px;list-style:none;margin:5px 0 0;padding:0;font-size:12px;color:var(--omni-muted)}
.msg.rich .card-fact{margin:0}
.msg.rich .card-actions{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.msg.rich .choices-question{font-weight:650;margin-bottom:6px}
.msg.rich .choice-list{display:flex;flex-wrap:wrap;gap:6px}
.msg.rich .choice{min-height:34px;padding:7px 12px;border:1px solid var(--omni-field-border);border-radius:999px;background:var(--omni-bg);color:var(--omni-fg);font-size:12px;line-height:1.35;text-align:start;cursor:pointer;transition:border-color .15s var(--omni-ease),background .15s var(--omni-ease)}
.msg.rich .choice:hover:not(:disabled){border-color:var(--omni-accent);background:color-mix(in srgb,var(--omni-accent) 6%,var(--omni-bg))}
.msg.rich .choice[aria-pressed=true],.msg.rich .choice.chosen{background:var(--omni-accent);border-color:var(--omni-accent);color:var(--omni-on-accent,#fff)}
.msg.rich .choices button:disabled,.msg.rich .actions button:disabled,.msg.rich .cards button:disabled{cursor:default;opacity:.55}.msg.rich .choice.chosen:disabled{opacity:1}
.msg.rich .choice-send{margin-top:8px;min-height:34px;padding:0 14px;border:0;border-radius:10px;background:var(--omni-accent);color:var(--omni-on-accent,#fff);font-size:12px;font-weight:650;cursor:pointer}
.msg.rich img.illustration,.msg.rich img.diagram{display:block;max-width:100%;height:auto;margin-top:.65em;border-radius:9px}
.msg.rich img.illustration{background:#fff;padding:6px}
.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.msg.user{align-self:flex-end;margin-inline-start:auto;background:var(--omni-user-bg);color:var(--omni-on-accent,#fff);border-radius:16px 5px 16px 16px}
.sources{display:flex;flex-wrap:wrap;gap:7px;max-width:100%;font-size:11px;margin:0 0 2px 3px}
.sources a{max-width:100%;overflow-wrap:anywhere;color:var(--omni-link);text-decoration:none;border:1px solid var(--omni-border);border-radius:999px;padding:5px 9px}
.sources a:hover{text-decoration:underline}
.prompts{display:flex;flex-wrap:wrap;gap:7px;max-width:100%;margin-top:4px}
.prompts button{max-width:100%;min-height:34px;background:var(--omni-bg);border:1px solid var(--omni-border);border-radius:999px;padding:7px 11px;color:var(--omni-fg);font-size:12px;line-height:1.35;text-align:start;overflow-wrap:anywhere;cursor:pointer;transition:border-color .15s var(--omni-ease),background .15s var(--omni-ease)}
.prompts button:hover{border-color:var(--omni-accent);background:color-mix(in srgb,var(--omni-accent) 6%,var(--omni-bg))}
.prompts button:disabled{opacity:.55;cursor:wait}
.welcome{width:min(100%,420px);align-self:center;margin-block:auto;padding-block:10px}
.welcome h2{font-size:23px;line-height:1.23;letter-spacing:-.035em;text-wrap:balance;overflow-wrap:anywhere;text-align:center;margin:0 auto 22px;max-width:26ch}
.welcome .prompts{justify-content:center}
.welcome .prompts button{text-align:center;text-wrap:balance}
@media(max-width:520px),(pointer:coarse){
  /* Extend the tap area into the gap without enlarging the visible pill. */
  .prompts{gap:12px 8px}
  .prompts button{position:relative;min-width:44px}
  .prompts button::after{content:"";position:absolute;inset:-6px -1px}
}
.panel:has(.compose textarea:not(:placeholder-shown),.attachments:not(:empty)) .welcome .prompts{display:none}
.messages>.prompts{width:100%}.followups{width:100%;margin-top:-3px}
.status{min-height:20px;padding:0 17px 7px;color:var(--omni-muted);font-size:12px}
.status.error,.field-error{color:var(--omni-danger)}
.field-error{margin:6px 0 0;font-size:12px}
.msg.user.failed{opacity:.7}
.failed-note{align-self:flex-end;display:flex;align-items:center;gap:8px;margin-top:-6px;font-size:12px;color:var(--omni-danger)}
.failed-note .ghost{margin:0}
.compose{margin:0 14px 14px;border:1px solid var(--omni-field-border);border-radius:18px;padding:10px;display:flex;flex-direction:column;align-items:stretch;gap:8px;background:var(--omni-bg)}
.compose:focus-within{border-color:var(--omni-ring);box-shadow:0 0 0 1px var(--omni-ring)}
.compose textarea{font:inherit;resize:none;width:100%;field-sizing:content;max-height:min(124px,20dvh);min-height:32px;border:0;padding:5px;color:var(--omni-fg);background:transparent;font-size:14px;line-height:1.45}
.panel .compose textarea:focus{outline:0}
.compose textarea::placeholder{color:var(--omni-muted)}
.compose input[type=file]{display:none}
.compose-controls{display:flex;align-items:center;gap:8px;width:100%;min-height:38px}
.compose button,.action{min-height:40px;background:var(--omni-accent);color:var(--omni-on-accent,#fff);border:0;border-radius:11px;padding:0 15px;font-size:12px;font-weight:650;cursor:pointer;transition:filter .15s var(--omni-ease),transform .15s var(--omni-ease)}
.compose .utility-button{display:grid;place-items:center;width:38px;height:38px;min-height:38px;flex:0 0 38px;padding:0;background:var(--omni-bg);border:1px solid var(--omni-border);border-radius:11px;color:var(--omni-muted);font-size:17px;line-height:1}
.panel.dropping{outline:2px dashed var(--omni-accent);outline-offset:-6px}.compose .attach{position:relative}.compose .attach[data-count]::after{content:attr(data-count);position:absolute;top:-6px;inset-inline-end:-6px;min-width:18px;height:18px;padding:0 5px;border-radius:9px;background:var(--omni-accent);color:var(--omni-on-accent,#fff);font-size:11px;font-weight:650;line-height:18px}
.compose .utility-button.recording{color:var(--omni-danger);border-color:currentColor}
.compose .utility-button:hover{background:var(--omni-assistant-bg);color:var(--omni-fg);filter:none}
.compose .send-button{min-width:76px;min-height:38px;margin-inline-start:auto}
.compose .send-button.stopping{background:var(--omni-bg);color:var(--omni-fg);border:1px solid var(--omni-field-border)}
.compose button:hover,.action:hover{filter:brightness(1.08)}
.compose button:active,.action:active{transform:scale(.97)}
.subhead{display:flex;align-items:center;padding:10px 13px;border-bottom:1px solid var(--omni-border)}
.subhead .back{min-height:34px;background:transparent;color:var(--omni-fg);border:1px solid var(--omni-border);padding:0 12px;font-size:12px}
.subhead .back:hover{background:var(--omni-assistant-bg);filter:none}
.ghost{min-height:32px;margin-top:8px;margin-inline-end:6px;padding:0 11px;border:1px solid var(--omni-border);border-radius:9px;background:var(--omni-bg);color:var(--omni-fg);font-size:12px;font-weight:600;cursor:pointer}
.ghost:hover{background:var(--omni-assistant-bg)}
.msg .ghost{display:block;margin-top:10px}
.empty{padding:20px 16px;color:var(--omni-muted);font-size:13px}
.list{display:flex;flex:1;flex-direction:column;gap:4px;padding:12px;overflow:auto}
.list button{border:0;background:transparent;text-align:start;padding:11px 12px;border-radius:11px;color:var(--omni-fg);cursor:pointer}
.list button:hover{background:var(--omni-assistant-bg)}
.list .row{display:grid;grid-template-columns:minmax(0,1fr) auto auto;align-items:center;column-gap:4px;border-radius:12px}
.list .row:has([aria-current]){background:color-mix(in srgb,var(--omni-accent) 10%,var(--omni-bg))}
.list .row button[aria-current]{font-weight:650}
.list .row:has(.when)>button:first-child{grid-column:1/3;grid-row:1/3;padding-bottom:29px}
.list .row .when{grid-column:1/3;grid-row:2;align-self:end;padding:0 12px 8px;pointer-events:none}
.list .row:has(.when) .ghost{grid-column:3;grid-row:1/3;margin-inline-end:6px}.list .row>button:first-child{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.list .row .ghost{margin:0;flex:0 0 auto;border:1px solid var(--omni-border)}.list .row .ghost.save{background:var(--omni-accent);border-color:var(--omni-accent);color:var(--omni-on-accent,#fff)}
.list .row input:focus{border-color:var(--omni-accent);outline:0}.list .row input:focus-visible{outline:2px solid var(--omni-ring);outline-offset:1px}.list .row input{width:100%;flex:1;min-width:0;font-size:13px;padding:9px 10px;border:1px solid var(--omni-field-border);border-radius:10px;color:var(--omni-fg);background:var(--omni-bg)}
.attachments{max-height:min(96px,15dvh);overflow:auto;display:flex;flex-wrap:wrap;gap:6px}.attachments:empty{display:none}
.chip{display:inline-flex;align-items:center;gap:4px;max-width:100%;min-height:28px;padding:3px 4px 3px 10px;border:1px solid var(--omni-border);border-radius:999px;font-size:12px;color:var(--omni-fg);background:var(--omni-bg)}
.chip span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.compose .chip button{min-height:22px;width:22px;padding:0;border-radius:50%;background:transparent;color:var(--omni-muted);font-size:15px}
.msg.user .files{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.msg.user .files:first-child{margin-top:0}
.msg.user .chip{padding-inline-end:10px;border-color:color-mix(in srgb,currentColor 35%,transparent);background:transparent;color:inherit}
.msg.user .shots{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.msg.user .shots:first-child{margin-top:0}
.msg.user .shots img{display:block;width:96px;height:96px;object-fit:cover;border-radius:10px;background:color-mix(in srgb,currentColor 15%,transparent)}
.chip img{width:22px;height:22px;object-fit:cover;border-radius:5px;margin-inline-start:-6px;flex:0 0 22px}
.msg.user .kind{color:inherit;background:color-mix(in srgb,currentColor 20%,transparent)}
.kind{flex:0 0 auto;padding:1px 5px;border-radius:5px;font-size:10px;font-weight:700;letter-spacing:.02em;text-transform:uppercase;color:var(--omni-muted);background:color-mix(in srgb,var(--omni-fg) 7%,transparent)}
.subhead .subtitle{margin-inline-start:12px;font-size:14px;font-weight:650}
.list .row .when{flex:0 0 auto;font-size:11px;color:var(--omni-muted)}
.shared-item .host{font-size:11px;color:var(--omni-muted);overflow-wrap:anywhere}
.shared-item .file{display:flex;align-items:center;gap:8px}
.tabs{display:flex;gap:4px;padding:9px 13px 0;overflow-x:auto}
.tabs button{min-height:32px;padding:0 12px;border:1px solid var(--omni-border);border-radius:999px;background:transparent;color:var(--omni-muted);font-size:12px;font-weight:600;white-space:nowrap;cursor:pointer}
.tabs button[aria-selected=true]{background:var(--omni-accent);border-color:var(--omni-accent);color:var(--omni-on-accent,#fff)}
.shared{display:flex;flex:1;flex-direction:column;gap:2px;padding:10px 12px;overflow:auto}
.shared-item{display:flex;flex-direction:column;gap:2px;padding:9px 10px;border-radius:11px}
.shared-item:hover{background:var(--omni-assistant-bg)}
.shared-item a,.shared-item .name{font-size:13px;color:var(--omni-link);overflow-wrap:anywhere;text-underline-offset:2px}.shared-item .name{color:var(--omni-fg);text-align:start}
.shared-item .from,.shared-item .name{border:0;padding:0;background:transparent;font-size:11px;color:var(--omni-muted);text-align:start;cursor:pointer}.shared-item .name{font-size:13px;color:var(--omni-fg)}
.shared-item .from{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.shared-item .from:hover{text-decoration:underline}
.media-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.media-grid button{aspect-ratio:1;padding:0;border:1px solid var(--omni-border);border-radius:10px;overflow:hidden;background:var(--omni-assistant-bg);cursor:pointer}
.media-grid img{width:100%;height:100%;object-fit:cover;display:block}
.settings{padding:16px;overflow:auto;flex:1}.settings .action{margin-top:8px}.settings h3{font-size:13px;letter-spacing:-.01em}
.settings label{display:block;margin:10px 0;font-size:13px}
.settings input,.settings textarea{width:100%;font-size:13px;padding:10px;margin-top:4px;border:1px solid var(--omni-field-border);border-radius:10px;color:var(--omni-fg);background:var(--omni-bg)}
.settings textarea{min-height:84px}.settings .memory{padding:9px 0;border-bottom:1px solid var(--omni-border);overflow-wrap:anywhere}
@media(max-width:520px){
  .panel{inset:0;top:var(--sheet-top,0);width:100%;height:var(--sheet-height,100dvh);max-height:none;border:0;border-radius:0;padding-bottom:env(safe-area-inset-bottom)}
  .right.panel,.left.panel{right:0;left:0}
  .compose textarea,.settings input,.settings textarea,.list .row input{font-size:16px}
  .compose .chip button{width:32px;min-height:32px}.chip{min-height:36px}.list .row .ghost{min-height:38px}
  .compose .utility-button,.compose .send-button,.toolbar button,.head button{min-height:44px}
  .compose .utility-button,.head button{width:44px;flex-basis:44px}
  .launcher{bottom:16px}.right{right:16px}.left{left:16px}
}
@container (max-height:480px){
 .head{min-height:46px;padding-block:2px}.toolbar{padding-block:0}.compose{margin-bottom:5px;padding:5px;gap:3px}
 .compose textarea{max-height:60px}.attachments{max-height:44px}.status:empty{display:none}
}
.inline.panel{position:relative;inset:auto;z-index:auto;width:100%;height:100%;max-height:none;border:0;border-radius:0;box-shadow:none;animation:none;padding-bottom:0}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{scroll-behavior:auto!important;animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}}
`;;
const svg=(body:string)=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
const icons={chat:svg('<path d="M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.2A8 8 0 1 1 20 12Z"/>'),attach:svg('<path d="m20 11.5-8.2 8.2a5 5 0 0 1-7.1-7.1l8.5-8.5a3.3 3.3 0 0 1 4.7 4.7l-8.5 8.5a1.7 1.7 0 0 1-2.4-2.4l7.8-7.8"/>'),mic:svg('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'),stop:svg('<rect x="7" y="7" width="10" height="10" rx="1.5" fill="currentColor"/>')};
export function mount(target:Element,options:WidgetOptions){
 let current=options,config:Config|undefined,conversationId:string|undefined,abort:AbortController|undefined,recorder:MediaRecorder|undefined,recordingTimer:ReturnType<typeof setTimeout>|undefined,submitting=false,destroyed=false,isDark=false;const mediaControllers=new Set<AbortController>(),audioPlayers=new Set<HTMLAudioElement>();const selectedFiles:File[]=[],objectUrls:string[]=[],mediaUrls=new Map<string,string>();const root=target.shadowRoot??target.attachShadow({mode:"open"}),style=document.createElement("style");style.textContent=css;root.replaceChildren(style);
 const label=(key:keyof WidgetLabels)=>current.labels?.[key]??labelDefaults[key];
 const launcher=document.createElement("button");launcher.className="launcher right";launcher.part.add("launcher");launcher.setAttribute("aria-label",label("openChat"));launcher.innerHTML=icons.chat;const panel=document.createElement("section");const inline=!!options.inline;panel.className=inline?"panel inline":"panel right hidden";if(!inline)panel.setAttribute("role","dialog");panel.setAttribute("aria-label",label("assistant"));panel.part.add("panel");if(inline){(target as HTMLElement).style.display="block";root.append(panel);}else root.append(launcher,panel);
 const api=async(path:string,init:RequestInit={})=>{const base=new URL(current.endpoint,location.href);if(!base.pathname.endsWith("/"))base.pathname+="/";const configured=typeof current.headers==="function"?await current.headers():current.headers,headers=new Headers(configured);new Headers(init.headers).forEach((value,key)=>headers.set(key,value));return (current.fetch??fetch)(new URL(path.replace(/^\//,""),base),{...init,credentials:current.credentials??"same-origin",headers});};
 async function persistConversation(id:string|undefined){try{if(id)await current.conversationStore?.save(id);else await current.conversationStore?.clear?.();}catch{/* host persistence must not break a chat turn */}}

 async function mediaRequest<T>(path:string,init:RequestInit,consume:(response:Response)=>Promise<T>){const controller=new AbortController();mediaControllers.add(controller);try{return await consume(await api(path,{...init,signal:controller.signal}));}finally{mediaControllers.delete(controller);}}
 const mk=(tag:string,cls?:string)=>{const node=document.createElement(tag);if(cls)node.className=cls;return node;};
 // Follow the stream only when the reader is already at (or within 40px of) the bottom; never pull them down from what they scrolled up to read.
 const atBottom=(el:HTMLElement)=>el.scrollHeight-el.scrollTop-el.clientHeight<=40;
 const draw=(host:HTMLElement,text:string,streaming=false,interactive=false)=>renderMarkdown(host,text,{rich:current.rich??{},streaming,interactive,dark:isDark,send:sendChoice,tap:sendTap,host:(action,params)=>current.onAction?.({action,params}),label});
 // A button's tap rides on the next message body; submit() takes it, so a typed message never carries one.
 let pendingTap:string|undefined;
 function sendTap(label:string,value:string){pendingTap=value;if(sendChoice(label))return true;pendingTap=undefined;return false;}
 function sendChoice(text:string){const area=panel.querySelector<HTMLTextAreaElement>(".compose textarea");if(submitting||destroyed||!area?.form)return false;area.value=text;area.form.requestSubmit();return true;}
 const color=(value:unknown,fallback:string)=>typeof value==="string"&&value.length<100&&!/[;{}<>]/.test(value)&&CSS.supports("color",value)?value:fallback;
 const font=(value:unknown,fallback:string)=>typeof value==="string"&&value.length<120&&!/[;{}<>\n\r]/.test(value)&&CSS.supports("font-family",value)?value:fallback;
 // On a phone the panel is a full-screen sheet: the page behind must not scroll, and focusing the
 // field on open would pop the keyboard over the greeting before the user chose to type.
 const phone=()=>matchMedia("(max-width:520px)").matches;let pageOverflow:string|undefined;
 // Mobile keyboards can shrink the visual viewport without changing CSS viewport units.
 const viewport=window.visualViewport;
 function fitSheet(){
  if(!viewport)return;
  if(viewport.scale===1&&viewport.height>0){
   panel.style.setProperty("--sheet-height",viewport.height+"px");
   panel.style.setProperty("--sheet-top",viewport.offsetTop+"px");
  }else{
   panel.style.removeProperty("--sheet-height");
   panel.style.removeProperty("--sheet-top");
  }
 }
 function unlockPage(){
  viewport?.removeEventListener("resize",fitSheet);
  viewport?.removeEventListener("scroll",fitSheet);
  if(pageOverflow!==undefined){document.documentElement.style.overflow=pageOverflow;pageOverflow=undefined;}}
 function close(){if(inline)return;panel.classList.add("hidden");unlockPage();launcher.focus();}function open(){panel.classList.remove("hidden");if(inline){root.querySelector<HTMLTextAreaElement>("textarea")?.focus();return;}viewport?.addEventListener("resize",fitSheet);
  viewport?.addEventListener("scroll",fitSheet);
  fitSheet();
  if(phone()){if(pageOverflow===undefined){pageOverflow=document.documentElement.style.overflow;document.documentElement.style.overflow="hidden";}panel.querySelector<HTMLButtonElement>("header button[aria-label]")?.focus();}else root.querySelector<HTMLTextAreaElement>("textarea")?.focus();}
 function translateComposer(form:HTMLFormElement){
  const area=form.querySelector("textarea");
  if(area){area.placeholder=label("messagePlaceholder")||" ";area.setAttribute("aria-label",label("message"));}
  const send=form.querySelector(".send-button");if(send)send.textContent=label(submitting?"stop":"send");
  const picker=form.querySelector<HTMLInputElement>('input[type="file"]');
  const attachLabel=label(config?.capabilities.documents?"attachFile":"attachImage");
  if(picker){picker.setAttribute("aria-label",attachLabel);picker.previousElementSibling?.setAttribute("aria-label",attachLabel);}
  const mic=form.querySelector(".utility-button:not(.attach)");
  mic?.setAttribute("aria-label",label("recordVoice"));
  for(const pill of panel.querySelectorAll<HTMLButtonElement>(".prompts button"))pill.setAttribute("aria-label",`${label("useSuggestion")}: ${pill.textContent}`);
 }
 function paint(preserve=true){if(!config||destroyed)return;const previous=preserve?{messages:panel.querySelector<HTMLElement>(".messages"),status:panel.querySelector<HTMLElement>(".status"),form:panel.querySelector<HTMLFormElement>("form")}:undefined;const wasOpen=!panel.classList.contains("hidden"),b=config.branding,place=(current.placement??b.placement)==="bottom-left"?"left":"right",theme=current.theme??b.theme,dark=theme==="dark"||(theme==="system"&&matchMedia("(prefers-color-scheme: dark)").matches),hostColors={...b.colors,...current.colors},palette=dark&&theme==="system"?{accent:hostColors.accent}:hostColors,accent=color(current.accent??palette.accent,"#2f5d62"),panelColor=color(palette.panel,dark?"#191a20":"#fdfdfc"),foreground=color(palette.text,dark?"#f5f5f8":"#191a22"),muted=color(palette.muted,dark?"#a2a3af":"#6b6d79"),hostStyle=(root.host as HTMLElement).style;isDark=dark;seriesColors(dark).forEach((c,i)=>hostStyle.setProperty(`--omni-series-${i+1}`,c));panel.replaceChildren();panel.className=inline?"panel inline":`panel ${place}${wasOpen?"":" hidden"}`;const launcherStyle=current.launcher??b.launcher??"bubble";launcher.className=`launcher ${place} ${launcherStyle}`;if(launcherStyle==="button")launcher.textContent=current.name??b.name??"Chat";else launcher.innerHTML=icons.chat;launcher.setAttribute("aria-label",`${label("openChat")} ${current.name??b.name??label("assistant")}`);panel.setAttribute("aria-label",`${current.name??b.name??label("assistant")} ${label("assistantChat")}`);hostStyle.setProperty("--omni-accent",accent);hostStyle.setProperty("--omni-ring",dark?`color-mix(in srgb,${accent} 45%,#fff)`:accent);hostStyle.setProperty("--omni-link",dark?`color-mix(in srgb,${accent} 45%,#fff)`:accent);hostStyle.setProperty("--omni-danger",dark?"#ff8f86":"#b42318");hostStyle.setProperty("--omni-width",`${Math.min(900,Math.max(280,current.width??b.width))}px`);hostStyle.setProperty("--omni-height",`${Math.min(1200,Math.max(360,current.height??b.height))}px`);hostStyle.setProperty("--omni-bg",panelColor);hostStyle.setProperty("--omni-fg",foreground);hostStyle.setProperty("--omni-muted",muted);hostStyle.setProperty("--omni-border",color(palette.border,dark?"#34353e":"#e8e8ee"));hostStyle.setProperty("--omni-on-accent",color(palette.accentText,"#fff"));hostStyle.setProperty("--omni-user-bg",color(palette.userMessage,accent));hostStyle.setProperty("--omni-assistant-bg",color(palette.assistantMessage,dark?"#292a32":"#f4f4f7"));hostStyle.setProperty("--omni-font",font(current.font??b.font,"ui-sans-serif,system-ui,-apple-system,\"Segoe UI\",sans-serif"));const locale=current.locale??b.locale??"en";(root.host as HTMLElement).lang=locale;const rtl=/^(ar|fa|he|ur|ps|sd|ug|yi)(-|$)/i.test(locale);hostStyle.direction=current.dir&&current.dir!=="auto"?current.dir:rtl?"rtl":"ltr";panel.dir=hostStyle.direction;
 const header=makeHeader();
 const toolbar=mk("nav","toolbar");toolbar.setAttribute("aria-label",label("chatTools"));for(const [title,action] of [[label("history"),history],[label("shared"),shared],[label("newChat"),newChat],[label("settings"),settings]] as const){const btn=mk("button") as HTMLButtonElement;btn.type="button";btn.textContent=title;btn.onclick=()=>{void action().catch(()=>showNotice(label("networkFailed")));};toolbar.append(btn);}
 const messages=mk("div","messages");messages.addEventListener("click",e=>{if(!inline&&phone()&&(e.target as Element).closest?.("a[href]"))close();});messages.setAttribute("role","log");messages.setAttribute("aria-live","off");const status=mk("div","status");status.setAttribute("aria-live","polite");panel.onkeydown=e=>{if(e.key==="Escape")close();else if(!inline&&e.key==="Tab"&&matchMedia("(max-width:520px)").matches)trapFocus(e);};const form=mk("form","compose"),controls=mk("div","compose-controls"),area=mk("textarea") as HTMLTextAreaElement;area.rows=1;area.placeholder=label("messagePlaceholder")||" ";area.setAttribute("aria-label",label("message"));area.onkeydown=e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.isComposing){e.preventDefault();if(!submitting)(form as HTMLFormElement).requestSubmit();}};
 const attachments=mk("div","attachments");
 if(config.capabilities.images||config.capabilities.documents){const attachLabel=label(config.capabilities.documents?"attachFile":"attachImage"),types=config.capabilities.documents?config.capabilities.documentTypes??[]:[];const picker=mk("input") as HTMLInputElement;picker.type="file";picker.accept=[...(config.capabilities.images?["image/png","image/jpeg","image/webp"]:[]),...types,...types.map(type=>EXTENSIONS[type]).filter(Boolean)].join(",");picker.multiple=true;picker.setAttribute("aria-label",attachLabel);const attach=mk("button") as HTMLButtonElement;attach.type="button";attach.className="utility-button attach";attach.innerHTML=icons.attach;attach.setAttribute("aria-label",attachLabel);attach.onclick=()=>picker.click();picker.onchange=()=>{selectedFiles.push(...Array.from(picker.files??[]));showAttachments();picker.value="";};controls.append(attach,picker);const accepts=(file:File)=>{const ext=`.${file.name.split(".").pop()?.toLowerCase()??""}`;return picker.accept.split(",").some(a=>a===file.type||a===ext);};const withFiles=(e:DragEvent)=>Array.from(e.dataTransfer?.types??[]).includes("Files");let depth=0;panel.ondragenter=e=>{if(!withFiles(e))return;e.preventDefault();depth++;panel.classList.add("dropping");};panel.ondragover=e=>{if(!withFiles(e))return;e.preventDefault();if(e.dataTransfer)e.dataTransfer.dropEffect="copy";};panel.ondragleave=e=>{if(!withFiles(e))return;depth=Math.max(0,depth-1);if(!depth)panel.classList.remove("dropping");};panel.ondrop=e=>{if(!withFiles(e))return;e.preventDefault();depth=0;panel.classList.remove("dropping");const files=Array.from(e.dataTransfer?.files??[]),bad=files.filter(file=>!accepts(file));selectedFiles.push(...files.filter(accepts));showAttachments();status.classList.toggle("error",bad.length>0);status.textContent=bad.length?`${label("cannotAttach")}: ${bad.map(file=>file.name).join(", ")}`:"";};}
 if(config.capabilities.voiceInput){const mic=mk("button") as HTMLButtonElement;mic.type="button";mic.className="utility-button";mic.innerHTML=icons.mic;mic.setAttribute("aria-label",label("recordVoice"));mic.onclick=async()=>{if(recorder?.state==="recording"){recorder.stop();return;}if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){status.textContent=label("voiceUnavailable");return;}try{const media=await navigator.mediaDevices.getUserMedia({audio:true});if(destroyed){media.getTracks().forEach(t=>t.stop());return;}recorder=new MediaRecorder(media);const activeRecorder=recorder;const chunks:Blob[]=[];recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};recorder.onstop=async()=>{if(recordingTimer)clearTimeout(recordingTimer);recordingTimer=undefined;media.getTracks().forEach(t=>t.stop());mic.innerHTML=icons.mic;mic.classList.remove("recording");if(destroyed)return;const type=(activeRecorder.mimeType||"audio/webm").split(";")[0]!,extension=({"audio/mp4":"m4a","audio/mpeg":"mp3","audio/ogg":"ogg","audio/wav":"wav"} as Record<string,string>)[type]??"webm",blob=new Blob(chunks,{type}),data=new FormData();data.append("file",blob,`voice.${extension}`);status.textContent=label("transcribing");try{const transcription=await mediaRequest("/transcriptions",{method:"POST",body:data},async r=>{if(!r.ok)throw Error();return await r.json() as {text:string};});area.value=transcription.text;area.focus();status.textContent=label("reviewTranscription");}catch{status.textContent=label("transcriptionFailed");}};recorder.start();mic.innerHTML=icons.stop;mic.classList.add("recording");recordingTimer=setTimeout(()=>{if(activeRecorder.state==="recording")activeRecorder.stop();},(config?.capabilities.voiceInputMaxSeconds??60)*1000);}catch{status.textContent=label("microphoneDenied");}};controls.append(mic);}
 const send=mk("button","send-button") as HTMLButtonElement;send.textContent=label("send");send.type="submit";controls.append(send);form.append(attachments,area,controls);form.onsubmit=e=>{e.preventDefault();if(destroyed)return;if(submitting){abort?.abort();return;}const controller=new AbortController();abort=controller;submitting=true;send.textContent=label("stop");send.classList.add("stopping");status.classList.remove("error");void submit(area,messages,status,controller).catch(()=>{if(controller.signal.aborted)status.textContent=label("responseStopped");else{status.textContent=label("networkFailed");status.classList.add("error");}}).finally(()=>{submitting=false;abort=undefined;if(!destroyed){send.textContent=label("send");send.classList.remove("stopping");}});};if(previous?.messages&&previous.status&&previous.form){panel.append(header,toolbar,previous.messages,previous.status,previous.form);if(!conversationId||previous.messages.querySelector(".welcome")){previous.messages.replaceChildren();welcome(previous.messages);}translateComposer(previous.form);}else{panel.append(header,toolbar,messages,status,form);void loadMessages(messages);}showAttachments();}
 function makeHeader(){const b=config!.branding,header=mk("header","head"),avatar=current.avatarUrl??b.avatarUrl;if(avatar){const img=mk("img","avatar") as HTMLImageElement;img.src=avatar;img.alt="";header.append(img);}const identity=mk("div","identity"),title=mk("span","title");title.textContent=current.name??b.name??label("assistant");const presence=mk("span","presence");presence.textContent=label("hereToHelp");identity.append(title,presence);header.append(identity);if(!inline){const x=mk("button") as HTMLButtonElement;x.type="button";x.textContent="×";x.setAttribute("aria-label",label("closeChat"));x.onclick=close;header.append(x);}return header;}
 function subview(origin:number,title?:string){
  const chat=Array.from(panel.children),messages=panel.querySelector(".messages"),scroll=messages?.scrollTop??0;
  panel.replaceChildren();const bar=mk("div","subhead"),back=mk("button","action back") as HTMLButtonElement;back.type="button";back.textContent=label("back");back.onclick=()=>{panel.replaceChildren(...chat);if(messages)messages.scrollTop=scroll;panel.querySelectorAll<HTMLButtonElement>(".toolbar button")[origin]?.focus();};bar.append(back);if(title){const heading=mk("h2","subtitle");heading.textContent=title;bar.append(heading);}panel.append(makeHeader(),bar);back.focus();}
 function trapFocus(e:KeyboardEvent){const items=Array.from(panel.querySelectorAll<HTMLElement>("button:not(:disabled),textarea,input:not([type=file]),a[href]")),first=items[0],last=items[items.length-1];if(!first||!last)return;const active=root.activeElement;if(e.shiftKey&&(active===first||!panel.contains(active))){e.preventDefault();last.focus();}else if(!e.shiftKey&&(active===last||!panel.contains(active))){e.preventDefault();first.focus();}}
 function fieldNote(after:HTMLElement,text=""){let note=after.nextElementSibling as HTMLElement|null;if(!note?.classList.contains("field-error")){if(!text)return;note=mk("p","field-error");note.setAttribute("role","alert");after.after(note);}if(text)note.textContent=text;else note.remove();}
 function flash(button:HTMLButtonElement,text:string,restore:string){button.textContent=text;setTimeout(()=>{if(button.isConnected)button.textContent=restore;},2000);}
 function showNotice(text:string){const notice=panel.querySelector<HTMLElement>(".status")??mk("div","status");notice.setAttribute("aria-live","polite");notice.textContent=text;if(!notice.isConnected)panel.append(notice);}
 /** The files picked for the next message, each removable, plus the count badge on the attach button. */
 function showAttachments(){const host=panel.querySelector<HTMLElement>(".attachments"),attach=panel.querySelector<HTMLElement>(".attach");if(attach){if(selectedFiles.length)attach.dataset.count=String(selectedFiles.length);else delete attach.dataset.count;}if(!host)return;host.replaceChildren(...selectedFiles.map((file,index)=>{const item=chip(file.name,file.type.startsWith("image/")?localUrl(file):undefined),remove=mk("button") as HTMLButtonElement;remove.type="button";remove.textContent="×";remove.setAttribute("aria-label",`${label("removeAttachment")}: ${file.name}`);remove.onclick=()=>{selectedFiles.splice(index,1);showAttachments();};item.append(remove);return item;}));}
 function chip(name:string,preview?:string){const item=mk("span","chip"),text=mk("span");text.textContent=name;item.title=name;if(preview){const img=mk("img") as HTMLImageElement;img.src=preview;img.alt="";item.append(img);}else{const ext=name.includes(".")?name.split(".").pop()!.slice(0,4):"";if(ext){const kind=mk("span","kind");kind.textContent=ext;item.append(kind);}}item.append(text);return item;}
 /** The user's message: their text, then thumbnails of images they sent, then chips for files. */
 function userBubble(text:string,files:string[],images:string[]=[]){const el=mk("div","msg user");if(text){const body=mk("div");body.textContent=text;el.append(body);}if(images.length){const shots=mk("div","shots");for(const src of images){const img=mk("img") as HTMLImageElement;img.alt=label("sentImage");img.src=src;shots.append(img);}el.append(shots);}if(files.length){const row=mk("div","files");row.append(...files.map(name=>chip(name)));el.append(row);}return el;}
 const localUrls=new WeakMap<File,string>(),localUrl=(file:File)=>{let url=localUrls.get(file);if(!url){url=URL.createObjectURL(file);objectUrls.push(url);localUrls.set(file,url);}return url;};
 /** A stored image's object URL, fetched once per id. */
 async function mediaUrl(id:string){const cached=mediaUrls.get(id);if(cached)return cached;return mediaRequest(`/media/${encodeURIComponent(id)}`,{},async response=>{if(!response.ok)throw Error();const url=URL.createObjectURL(await response.blob());objectUrls.push(url);mediaUrls.set(id,url);return url;});}
 function openConversation(id:string){conversationId=id;void persistConversation(id);paint();if(!phone())root.querySelector<HTMLTextAreaElement>("textarea")?.focus();}
 function appendSuggestions(messages:HTMLElement,prompts:unknown[]){if(!config?.capabilities.suggestions)return;const followups=mk("div","prompts followups");for(const prompt of prompts){if(typeof prompt!=="string"||!prompt.trim())continue;const pill=mk("button") as HTMLButtonElement;pill.type="button";pill.textContent=prompt;pill.setAttribute("aria-label",`${label("useSuggestion")}: ${prompt}`);pill.onclick=()=>{const area=root.querySelector<HTMLTextAreaElement>("textarea");if(area){area.value=prompt;area.focus();}};followups.append(pill);}if(followups.childElementCount)messages.append(followups);}
 function requestId(){if(typeof crypto.randomUUID==="function")return crypto.randomUUID();const bytes=crypto.getRandomValues(new Uint8Array(16));bytes[6]=(bytes[6]!&15)|64;bytes[8]=(bytes[8]!&63)|128;const hex=Array.from(bytes,b=>b.toString(16).padStart(2,"0")).join("");return `${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;}
 function welcome(host:HTMLElement){
  const section=mk("div","welcome"),greeting=mk("h2");
  greeting.textContent=current.greeting??config?.branding.greeting??"Hi! How can I help?";
  if(greeting.textContent)section.append(greeting);
  const suggestions=current.suggestedPrompts??config?.branding.suggestedPrompts??[];
  if(suggestions.length){
   const prompts=mk("div","prompts");
   for(const prompt of suggestions.slice(0,4)){
    const button=mk("button") as HTMLButtonElement;
    button.type="button";button.textContent=prompt;
    button.setAttribute("aria-label",`${label("useSuggestion")}: ${prompt}`);
    button.onclick=()=>{const input=panel.querySelector<HTMLTextAreaElement>(".compose textarea");if(input){input.value=prompt;input.focus();}};
    prompts.append(button);
   }
   section.append(prompts);
  }
  host.append(section);
 }
 async function loadMessages(host:HTMLElement){if(!conversationId)return welcome(host);try{const r=await api(`/conversations/${encodeURIComponent(conversationId)}`);if(!r.ok)return;const d=await r.json() as {messages:Message[]};if(host.childElementCount)return;if(!d.messages.length)return welcome(host);for(const m of d.messages){if(m.role==="assistant"&&!m.content)continue;let el:HTMLElement;if(m.role==="user"){const parts=splitFiles(m.content),ids=m.mediaIds??[];el=userBubble(parts.typed.replace(/ \[\d+ images? attached\]$/,"").trim(),parts.names,ids.map(()=>""));el.querySelectorAll<HTMLImageElement>(".shots img").forEach((img,i)=>{void mediaUrl(ids[i]!).then(url=>{img.src=url;},()=>img.remove());});}else{el=mk("div","msg rich");draw(el,m.content);}host.append(el);if(m===d.messages.at(-1)&&m.role==="assistant"&&m.suggestions?.length)appendSuggestions(host,m.suggestions);}host.scrollTop=host.scrollHeight;}catch{/* errors appear on next send */}}
 async function newChat(){const r=await api("/conversations",{method:"POST"});if(!r.ok){showNotice(label("startFailed"));return;}conversationId=(await r.json() as {conversation:Conversation}).conversation.id;void persistConversation(conversationId);paint(false);open();}
 async function history(){const r=await api("/conversations");if(!r.ok)throw Error();const d=await r.json() as {conversations:Conversation[]};if(destroyed)return;subview(0,label("history"));const list=mk("div","list");if(!d.conversations.length){const empty=mk("p","empty");empty.textContent=label("noConversations");list.append(empty);}for(const c of d.conversations)list.append(historyRow(c));panel.append(list);}
 /** A History entry: open it, or rename it in place (Enter saves, Escape cancels). */
 function historyRow(c:Conversation){
  const row=mk("div","row"),b=mk("button") as HTMLButtonElement,edit=mk("button","ghost") as HTMLButtonElement;
  b.type="button";b.textContent=c.title||label("conversation");b.title=b.textContent;if(c.id===conversationId)b.setAttribute("aria-current","true");b.onclick=()=>{
   if(c.id===conversationId)panel.querySelector<HTMLButtonElement>(".back")?.click();
   else openConversation(c.id);
  };
  edit.type="button";edit.textContent=label("rename");edit.setAttribute("aria-label",`${label("rename")}: ${b.textContent}`);
  edit.onclick=()=>{
   const input=mk("input") as HTMLInputElement,save=mk("button","ghost save") as HTMLButtonElement;input.value=c.title;input.maxLength=120;input.setAttribute("aria-label",label("chatName"));save.type="button";save.textContent=label("save");
   const done=(title?:string)=>{if(title)c.title=title;if(row.nextElementSibling?.classList.contains("field-error"))row.nextElementSibling.remove();const next=historyRow(c);row.replaceWith(next);next.querySelector<HTMLButtonElement>(".ghost")?.focus();};
   save.onclick=async()=>{const title=input.value.replace(/\s+/g," ").trim();if(!title||title===c.title){done();return;}save.disabled=true;try{const response=await api(`/conversations/${encodeURIComponent(c.id)}`,{method:"PATCH",headers:{"content-type":"application/json"},body:JSON.stringify({title})});if(!response.ok)throw Error();done(title);}catch{save.disabled=false;fieldNote(row,label("saveFailed"));}};
   input.onkeydown=e=>{if(e.key==="Enter"&&!e.isComposing){e.preventDefault();save.click();}else if(e.key==="Escape"){e.preventDefault();e.stopPropagation();if(!save.disabled)done();}};
   const cancel=mk("button","ghost") as HTMLButtonElement;cancel.type="button";cancel.textContent=label("cancel");cancel.onclick=()=>{if(!save.disabled)done();};
   row.replaceChildren(input,save,cancel);input.focus();input.select();
  };
  const when=c.updated_at?new Date(c.updated_at):undefined;if(when&&!isNaN(+when)){const stamp=mk("span","when");stamp.textContent=when.toDateString()===new Date().toDateString()?when.toLocaleTimeString(current.locale,{hour:"numeric",minute:"2-digit"}):when.toLocaleDateString(current.locale,{month:"short",day:"numeric"});row.append(b,stamp,edit);}else row.append(b,edit);return row;
 }
 /** Links, images, and files from every chat, by tab; each item leads back to the chat it came from. */
 async function shared(){
  const r=await api("/shared");if(!r.ok)throw Error();const d=await r.json() as Shared;if(destroyed)return;subview(1,label("shared"));
  const groups=current.linkGroups??[],parse=(url:string)=>{try{return new URL(url);}catch{return undefined;}};
  const inGroup=(url:string,group:{match:(url:URL)=>boolean})=>{const parsed=parse(url);try{return !!parsed&&group.match(parsed);}catch{return false;}};
  const tabs=[...groups.map(group=>({name:group.label,draw:()=>links(d.links.filter(link=>inGroup(link.url,group)))})),{name:label("links"),draw:()=>links(d.links.filter(link=>!groups.some(group=>inGroup(link.url,group))))},{name:label("media"),draw:()=>media(d.media)},{name:label("files"),draw:()=>files(d.files)}];
  const bar=mk("div","tabs"),body=mk("div","shared");bar.setAttribute("role","tablist");body.setAttribute("role","tabpanel");
  const from=(item:SharedSource)=>{const open=mk("button","from") as HTMLButtonElement;open.type="button";open.textContent=item.conversationTitle||label("conversation");open.onclick=()=>openConversation(item.conversationId);return open;};
  const empty=(key:"noLinks"|"noMedia"|"noFiles")=>{const note=mk("p","empty");note.textContent=label(key);return [note];};
  function links(items:Shared["links"]){return items.length?items.map(item=>{const row=mk("div","shared-item"),a=mk("a") as HTMLAnchorElement;a.href=item.url;a.target="_blank";a.rel="noopener noreferrer";a.textContent=item.title;a.onclick=()=>{if(phone())close();};const host=mk("span","host");host.textContent=parse(item.url)?.hostname.replace(/^www\./,"")??"";row.append(a,host,from(item));return row;}):empty("noLinks");}
  function files(items:Shared["files"]){return items.length?items.map(item=>{const row=mk("div","shared-item"),name=mk("button","name") as HTMLButtonElement;name.type="button";name.textContent=item.name;name.onclick=()=>openConversation(item.conversationId);const line=mk("div","file"),ext=item.name.includes(".")?item.name.split(".").pop()!.slice(0,4):"";if(ext){const kind=mk("span","kind");kind.textContent=ext;line.append(kind);}line.append(name);row.append(line,from(item));return row;}):empty("noFiles");}
  function media(items:Shared["media"]){
   if(!items.length)return empty("noMedia");const grid=mk("div","media-grid");
   for(const item of items.slice(0,60)){const open=mk("button") as HTMLButtonElement,img=mk("img") as HTMLImageElement;open.type="button";open.setAttribute("aria-label",item.conversationTitle||label("conversation"));img.alt="";open.append(img);open.onclick=()=>openConversation(item.conversationId);grid.append(open);void mediaUrl(item.id).then(url=>{img.src=url;},()=>{});}
   return [grid];
  }
  const buttons=tabs.map((tab,index)=>{const button=mk("button") as HTMLButtonElement;button.type="button";button.textContent=tab.name;button.setAttribute("role","tab");button.onclick=()=>select(index);return button;});
  function select(index:number){buttons.forEach((button,i)=>button.setAttribute("aria-selected",String(i===index)));body.replaceChildren(...tabs[index]!.draw());}
  bar.append(...buttons);panel.append(bar,body);select(0);
 }
 async function settings(){
  try{
   const [pr,mr]=await Promise.all([api("/preferences"),api("/memories")]);
   if(destroyed)return;
   if(!pr.ok||!mr.ok)throw Error();
   const prefs=(await pr.json() as {preferences:Record<string,unknown>}).preferences??{};
   const memories=(await mr.json() as {memories:Array<{id:string;content:string}>}).memories??[];
   subview(3,label("settings"));
   const box=mk("div","settings"),h=mk("h3");h.textContent=label("preferencesTitle");box.append(h);
   const input=mk("textarea") as HTMLTextAreaElement;input.value=JSON.stringify(prefs,null,2);input.setAttribute("aria-label",label("preferencesJson"));
   const save=mk("button","action") as HTMLButtonElement;save.textContent=label("savePreferences");
   save.onclick=async()=>{
    let preferences:unknown;
    try{preferences=JSON.parse(input.value);}catch{input.setAttribute("aria-invalid","true");fieldNote(save,label("invalidJson"));return;}input.removeAttribute("aria-invalid");fieldNote(save);
    save.disabled=true;
    try{const response=await api("/preferences",{method:"PUT",headers:{"content-type":"application/json"},body:JSON.stringify({preferences})});if(!response.ok)throw Error();flash(save,label("saved"),label("savePreferences"));}
    catch{fieldNote(save,label("saveFailed"));}finally{save.disabled=false;}
   };
   box.append(input,save);
   const mh=mk("h3");mh.textContent=label("rememberedTitle");box.append(mh);
   const memoryInput=mk("input") as HTMLInputElement;memoryInput.placeholder=label("memoryPlaceholder");memoryInput.setAttribute("aria-label",label("addMemory"));
   const add=mk("button","action") as HTMLButtonElement;add.textContent=label("remember");
   add.onclick=async()=>{
    const content=memoryInput.value.trim();if(!content)return;add.disabled=true;
    try{const response=await api("/memories",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({content})});if(!response.ok)throw Error();memoryInput.value="";await settings();panel.querySelector<HTMLInputElement>(".settings input")?.focus();}
    catch{fieldNote(add,label("saveFailed"));}finally{add.disabled=false;}
   };
   box.append(memoryInput,add);
   for(const m of memories){
    const row=mk("div","memory"),edit=mk("input") as HTMLInputElement;edit.value=m.content;edit.setAttribute("aria-label",label("memoryPlaceholder"));
    const saveMemory=mk("button","ghost") as HTMLButtonElement;saveMemory.textContent=label("save");
    saveMemory.onclick=async()=>{
     saveMemory.disabled=true;
     try{const response=await api(`/memories/${encodeURIComponent(m.id)}`,{method:"PATCH",headers:{"content-type":"application/json"},body:JSON.stringify({content:edit.value})});fieldNote(del);if(!response.ok)throw Error();flash(saveMemory,label("saved"),label("save"));}
     catch{fieldNote(del,label("saveFailed"));}finally{saveMemory.disabled=false;}
    };
    const del=mk("button","ghost") as HTMLButtonElement;del.textContent=label("remove");
    del.onclick=async()=>{
     del.disabled=true;
     try{const response=await api(`/memories/${encodeURIComponent(m.id)}`,{method:"DELETE"});if(!response.ok)throw Error();row.remove();}
     catch{fieldNote(del,label("removeFailed"));}finally{del.disabled=false;}
    };
    row.append(edit,saveMemory,del);box.append(row);
   }
   panel.append(box);
  }catch{
   if(destroyed)return;
   showNotice(label("networkFailed"));
  }
 }
 async function submit(area:HTMLTextAreaElement,messages:HTMLElement,status:HTMLElement,controller:AbortController){const text=area.value.trim();const tap=pendingTap;pendingTap=undefined;if(!text&&!selectedFiles.length)return;if(!conversationId){const r=await api("/conversations",{method:"POST",signal:controller.signal});if(!r.ok){status.textContent=label("startFailed");return;}conversationId=(await r.json() as {conversation:Conversation}).conversation.id;void persistConversation(conversationId);}const mediaIds:string[]=[],documentIds:string[]=[],fileNames:string[]=[],sending=[...selectedFiles];try{for(const file of sending){const data=new FormData();data.append("file",file);data.append("conversationId",conversationId);const upload=await api("/media",{method:"POST",body:data,signal:controller.signal});const result=await upload.json().catch(()=>({})) as {mediaId?:string;kind?:string;name?:string;error?:{message?:string}};if(!upload.ok||!result.mediaId)throw Error(result.error?.message?`${file.name}: ${result.error.message}`:undefined);if(result.kind==="document"){documentIds.push(result.mediaId);fileNames.push(result.name??file.name);}else mediaIds.push(result.mediaId);}for(const file of sending){const index=selectedFiles.indexOf(file);if(index>=0)selectedFiles.splice(index,1);}showAttachments();}catch(error){status.textContent=controller.signal.aborted?label("responseStopped"):(error instanceof Error&&error.message)||label("uploadFailed");if(!controller.signal.aborted)status.classList.add("error");return;}area.value="";messages.querySelectorAll(".welcome,.followups").forEach(node=>node.remove());for(const button of messages.querySelectorAll<HTMLButtonElement>(".choices button,.actions button,.cards button"))button.disabled=true;const user=userBubble(text,fileNames,sending.filter(file=>file.type.startsWith("image/")).map(localUrl));messages.append(user);const answer=mk("div","msg rich"),sources=mk("div","sources");let raw="";messages.append(answer,sources);messages.scrollTop=messages.scrollHeight;
 // ponytail: Retry resends the text only; attachments from a failed turn must be re-added.
 const fail=(message:string)=>{const follow=atBottom(messages);status.textContent=message;status.classList.add("error");if(raw){draw(answer,raw);return;}answer.remove();sources.remove();user.classList.add("failed");const note=mk("div","failed-note"),why=mk("span"),retry=mk("button","ghost") as HTMLButtonElement;why.textContent=label("notSent");retry.type="button";retry.textContent=label("retry");retry.onclick=()=>{if(submitting)return;user.remove();note.remove();area.value=text;pendingTap=tap;area.form?.requestSubmit();};note.append(why,retry);user.after(note);if(follow)messages.scrollTop=messages.scrollHeight;if(!area.value.trim())area.value=text;};status.textContent=label("assistantResponding");try{const r=await api(`/conversations/${encodeURIComponent(conversationId)}/messages`,{method:"POST",signal:controller.signal,headers:{"content-type":"application/json"},body:JSON.stringify({content:text||label(documentIds.length?"readFile":"describeImage"),mediaIds,...(documentIds.length?{documentIds}:{}),...(tap?{tap}:{}),requestId:requestId()})});if(!r.ok||!r.body)throw Error();const reader=r.body.getReader(),decoder=new TextDecoder();controller.signal.addEventListener("abort",()=>void reader.cancel().catch(()=>{}),{once:true});let buffer="",finished=false;while(true){const{done,value}=await reader.read();if(done)break;const follow=atBottom(messages);buffer+=decoder.decode(value,{stream:true});const frames=buffer.split("\n\n");buffer=frames.pop()??"";for(const frame of frames){const event=frame.match(/^event: (.+)$/m)?.[1],data=frame.match(/^data: (.+)$/m)?.[1];if(!data)continue;const payload=JSON.parse(data) as {text?:string;message?:string;label?:string;status?:string;code?:string;url?:string;title?:string;prompts?:unknown};if(event==="citation"&&payload.url&&/^https?:\/\//i.test(payload.url)){const link=mk("a") as HTMLAnchorElement;link.href=payload.url;link.target="_blank";link.rel="noopener noreferrer";link.textContent=payload.title??payload.url;sources.append(link);}if(event==="suggestions"&&config?.capabilities.suggestions&&Array.isArray(payload.prompts)){appendSuggestions(messages,payload.prompts);}if(event==="delta"){raw+=payload.text??"";draw(answer,raw,true);}if(event==="status"&&payload.message)status.textContent=payload.code==="suggestions"?label("nextSteps"):payload.message;if(event==="tool")status.textContent=payload.status==="running"?`${payload.label??label("assistant")}…`:payload.status==="complete"?`${payload.label??label("assistant")} ${label("toolComplete")}.`:label("toolWorking");if(event==="error"){finished=true;fail(label("responseInterrupted"));}if(event==="done"){finished=true;draw(answer,raw,false,true);status.textContent=label("responseComplete");answer.setAttribute("aria-live","polite");if(config?.capabilities.voiceOutput){const s=answer.cloneNode(true) as HTMLElement;s.querySelectorAll(".code-bar,.chart,.choices,.actions,.cards,.render-pending,.render-note,.math,.math-display,.math-source,.diagram,.illustration").forEach(n=>n.remove());const spoken=s.textContent?.trim();if(spoken)answer.append(listenButton(spoken));}}}if(follow)messages.scrollTop=messages.scrollHeight;}if(controller.signal.aborted)throw Error();if(!finished)fail(label("responseInterrupted"));}catch{if(controller.signal.aborted){if(!raw){answer.remove();sources.remove();}else draw(answer,raw);status.textContent=label("responseStopped");return;}fail(label("networkFailed"));}}
 function listenButton(text:string){
  const play=mk("button","ghost") as HTMLButtonElement;play.type="button";play.textContent=label("listen");let audio:HTMLAudioElement|undefined;
  const reset=()=>{if(audio){audio.pause();audioPlayers.delete(audio);}play.textContent=label("listen");};
  play.onclick=async()=>{
   if(audio&&!audio.paused){reset();return;}
   play.disabled=true;
   try{
    if(!audio){const blob=await mediaRequest("/speech",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({text})},async speech=>{if(!speech.ok)throw Error();return await speech.blob();});if(destroyed)return;const url=URL.createObjectURL(blob);objectUrls.push(url);audio=new Audio(url);audio.onended=reset;}
    audio.currentTime=0;audioPlayers.add(audio);await audio.play();play.textContent=label("stopAudio");
   }catch{play.textContent=label("audioUnavailable");}finally{play.disabled=false;}
  };
  return play;
 }
 launcher.onclick=open;const ready=api("/config").then(async r=>{if(!r.ok)throw Error();config=await r.json() as Config;if(current.conversationStore){try{const saved=await current.conversationStore.load();if(saved){const existing=await api(`/conversations/${encodeURIComponent(saved)}`);if(existing.ok)conversationId=saved;else if(existing.status===404)await current.conversationStore.clear?.();}}catch{/* restore is optional; allow a fresh chat */}}paint(false);}).catch(()=>{if(destroyed)return;launcher.title=label("unavailable");showNotice(label("unavailable"));});
 return {ready,send:sendChoice,update(next:Partial<WidgetOptions>){if(Object.keys(next).every(key=>current[key as keyof WidgetOptions]===next[key as keyof WidgetOptions]))return;current={...current,...next};if(config)paint();},open,close,destroy(){destroyed=true;unlockPage();abort?.abort();for(const controller of mediaControllers)controller.abort();if(recordingTimer)clearTimeout(recordingTimer);recorder?.stop();for(const audio of audioPlayers){audio.pause();audio.src="";}audioPlayers.clear();for(const url of objectUrls)URL.revokeObjectURL(url);root.replaceChildren();}};
}
