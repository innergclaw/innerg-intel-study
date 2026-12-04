import assert from "node:assert/strict"
import test from "node:test"
import { emailFontSize,isEmail,letterOrder,toLines,layoutWordmark } from "../components/ui/wordmark-newsletter-signup"
import {PULSE_ORIGIN,protocol,requestPulse,validPulseCode} from "../lib/pulse-signup"

test("formats and lays out the supplied wordmark",()=>{
 assert.deepEqual(toLines("innerg\nintel"),["INNERG","INTEL"])
 assert.deepEqual(letterOrder(["A B","CD"]),[[0,-1,1],[2,3]])
 const lay=layoutWordmark(["INNERG","INTEL"],{w:320,h:450},s=>s.length*54,72,{maxLines:4,mode:"fill",minRatio:1,maxRatio:1.35,gap:.12,padX:16,padY:16,crop:.14,balance:.3})
 assert.equal(lay.lines.length,2)
 assert(lay.lines[0].x0>=16)
 assert(emailFontSize(45)<emailFontSize(13))
})
test("validates email and the Pulse provider's eight-digit code",()=>{
 assert(isEmail("reader@example.com"))
 assert(!isEmail("reader@@example.com"))
 assert(validPulseCode("01234567"))
 assert(!validPulseCode("123456"))
})
test("only accepts a reply from the intended Pulse window, origin, and request",async()=>{
 let listener:((e:MessageEvent)=>void)|undefined
 let sent: {id:string;protocol:string;consent:boolean}|undefined
 let target=""
 const frame={postMessage(msg:typeof sent,origin:string){sent=msg;target=origin}} as unknown as Window
 const host={crypto:{randomUUID:()=>"request-1"},setTimeout:()=>12,clearTimeout:()=>{},addEventListener:(_:string,cb:typeof listener)=>listener=cb,removeEventListener:()=>{listener=undefined}} as unknown as Window
 const pending=requestPulse(frame,{action:"subscribe",email:"reader@example.com",consent:true},host)
 assert.equal(target,PULSE_ORIGIN)
 assert.equal(sent?.protocol,protocol)
 assert.equal(sent?.consent,true)
 const reply={data:{protocol,id:"request-1",status:"code_sent"},origin:PULSE_ORIGIN,source:frame}
 listener?.({...reply,origin:"https://another.example"} as MessageEvent);assert(listener)
 listener?.({...reply,source:null} as MessageEvent);assert(listener)
 listener?.({...reply,data:{...reply.data,id:"wrong-request"}} as MessageEvent);assert(listener)
 listener?.(reply as MessageEvent)
 assert.equal(await pending,"code_sent")
 assert.equal(listener,undefined)
})
