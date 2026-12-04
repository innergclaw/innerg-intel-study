"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import { Check, Plus, X } from "lucide-react"
import { cn } from "@/lib/utils"

export type WordmarkPreset = "sauce" | "pickle" | "mustard" | "blueberry"
export type WordmarkPalette = {
  ground: string; mark: string; paper: string; ink: string; accent: string; onAccent: string; headline?: string
}
export type WordmarkPaletteInput = Partial<WordmarkPalette>
export type SubscribeData = { email: string; topics: string[]; consent: boolean }
const MESSAGES = {
  required: "Enter your email address.", invalid: "Enter a valid email address.",
  consent: "Check the box to give your consent.",
  failed: "We couldn’t sign you up right now. Try again in a moment.", close: "Close",
}
export type WnsMessagesInput = Partial<typeof MESSAGES>
export type WordmarkNewsletterSignupProps = {
  brand?: string | string[]; successWord?: string | string[]; headline?: string
  description?: React.ReactNode; emailLabel?: string; placeholder?: string; buttonLabel?: string; pendingLabel?: string
  topics?: string[]; defaultTopics?: string[]; topicsLabel?: string; consent?: React.ReactNode | null; requireConsent?: boolean
  proof?: React.ReactNode; successTitle?: string; successCopy?: React.ReactNode | ((email:string) => React.ReactNode)
  resetLabel?: string; messages?: WnsMessagesInput; intro?: "view" | "mount" | false
  successAction?: {label:string; href:string} | null
  onSubscribe?: (data: SubscribeData) => void | Promise<unknown>
  variant?: "section" | "modal" | "band"; open?: boolean; defaultOpen?: boolean; onOpenChange?: (open:boolean) => void
  preset?: WordmarkPreset; palette?: WordmarkPaletteInput; darkPalette?: WordmarkPaletteInput
  theme?: "auto" | "light" | "dark"; height?: number | string; maxLines?: number; crop?: number
  backdrop?: "wordmark" | "dim"; image?: {src:string;alt:string} | null; displayFont?: string; textFont?: string
  ariaLabel?: string; className?: string; style?: React.CSSProperties
  onTopicsChange?: (topics:string[]) => void; collectEmail?: boolean; submitDisabled?: boolean
  confirmation?: React.ReactNode; confirmed?: boolean; afterForm?: React.ReactNode; onReset?: () => void
}

const PRESETS: Record<WordmarkPreset,{light:WordmarkPalette;dark:WordmarkPalette}> = {
  sauce: {light:{ground:"#f6c6b8",mark:"#c4111b",paper:"#ffffff",ink:"#0e0e0e",accent:"#d80f1a",onAccent:"#ffffff"},dark:{ground:"#151212",mark:"#a50c15",paper:"#0b0b0b",ink:"#f3efe9",accent:"#ff4249",onAccent:"#0b0b0b"}},
  pickle: {light:{ground:"#dfe6cf",mark:"#1f6b34",paper:"#ffffff",ink:"#0d1a10",accent:"#1f6b34",onAccent:"#ffffff"},dark:{ground:"#0c1a10",mark:"#2b8a45",paper:"#08110a",ink:"#e9f2e4",accent:"#7fd28f",onAccent:"#08110a"}},
  mustard: {light:{ground:"#141414",mark:"#f2b705",paper:"#ffffff",ink:"#111111",accent:"#f2b705",onAccent:"#111111",headline:"#111111"},dark:{ground:"#0c0c0c",mark:"#e0a800",paper:"#141414",ink:"#f5f1e6",accent:"#f2b705",onAccent:"#141414"}},
  blueberry: {light:{ground:"#c9cfe4",mark:"#2731c8",paper:"#ffffff",ink:"#0b0c1a",accent:"#2731c8",onAccent:"#ffffff"},dark:{ground:"#0b0d22",mark:"#2c37d6",paper:"#070815",ink:"#e8eaff",accent:"#8c95ff",onAccent:"#070815"}},
}
const DISPLAY = '"Helvetica Neue", "Roboto Condensed", "Arial Black", system-ui, sans-serif'
const TEXT = 'system-ui, sans-serif'

export function isEmail(s:string) {
  return s.trim().length <= 254 && /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[^\s@.]{2,}$/.test(s.trim())
}
export function emailFontSize(length:number,max=26,min=14,fits=17) {
  return Math.max(min,Math.min(max,Math.round(max*fits/Math.max(1,length)*10)/10))
}
export function toLines(input:string|string[]):string[]|null {
  if (typeof input === "string" && !input.includes("\n")) return null
  return (Array.isArray(input) ? input : input.split("\n")).map(l=>l.trim().toUpperCase()).filter(Boolean)
}
export function partitions(words:string[],n:number):string[][] {
  if (n===1) return [[words.join(" ")]]
  return words.slice(0,words.length-n+1).flatMap((_,i)=>partitions(words.slice(i+1),n-1).map(rest=>[words.slice(0,i+1).join(" "),...rest]))
}
export function letterOrder(lines:string[]):number[][] {
  let n=0;return lines.map(line=>Array.from(line,g=>g===" " ? -1 : n++))
}
export function contrast(a:string,b:string) {
  const lum=(s:string)=> {
    if (!/^#[0-9a-f]{6}$/i.test(s)) return NaN
    const rgb=[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
    return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]
  }
  const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)
}
export function pickReadable(ground:string,candidates:string[],min=4.5) {
  return candidates.find(c=>contrast(ground,c)>=min) ?? [...candidates].sort((a,b)=>contrast(ground,b)-contrast(ground,a))[0]
}
export type WordmarkLine={text:string;x0:number;y0:number;sx:number;sy:number;xs:number[]}
export type WordmarkOptions={maxLines:number;mode:"fill"|"band";minRatio:number;maxRatio:number;gap:number;padX:number;padY:number;crop:number;balance:number;maxHeight?:number;maxCap?:number}
export type WordmarkLayout={lines:WordmarkLine[];cap:number;height:number;capU:number}
export function layoutWordmark(input:string|string[],box:{w:number;h:number},measure:(s:string)=>number,capU:number,o:WordmarkOptions):WordmarkLayout {
  const words=(Array.isArray(input)?input.join(" "):input).trim().toUpperCase().split(/\s+/).filter(Boolean)
  const fixed=toLines(input)
  const width=Math.max(1,box.w-2*o.padX)
  const capLimit=Math.max(1,o.mode==="fill"?box.h-2*o.padY:o.maxHeight??240)
  const fit=(lines:string[])=>{
    const n=lines.length, widest=Math.max(1,...lines.map(measure))
    let sx=width/widest, sy=Math.min(sx*o.maxRatio,capLimit/(n+(n-1)*o.gap)/capU,(o.maxCap??Infinity)/capU)
    sx=Math.min(sx,sy/o.minRatio)
    return {lines,sx,sy,cap:sy*capU}
  }
  let best=fit(fixed?.length?fixed:[words.join(" ")||" "])
  if (!fixed) for (let i=2;i<=Math.min(o.maxLines,words.length);i++) {
    for (const lines of partitions(words,i)) {
      const spans=lines.map(measure)
      if (Math.min(...spans)/Math.max(...spans)<o.balance) continue
      const next=fit(lines);if(next.cap>best.cap*1.04)best=next
    }
  }
  if(o.mode==="fill"&&best.lines.length===1&&box.h>best.cap*2.4)best={...best,lines:[best.lines[0],best.lines[0]]}
  const {sx,sy,cap}=best
  const natural=(best.lines.length+(best.lines.length-1)*o.gap)*cap+o.padY*2
  const dist=o.mode==="band"?cap*(1+o.gap):Math.max(cap,box.h-2*o.padY-cap+o.crop*cap)/Math.max(1,best.lines.length-1)
  return {cap,capU,height:o.mode==="band"?natural:box.h,lines:best.lines.map((line,i)=>{
    const letters=Array.from(line)
    return {text:line,x0:(box.w-measure(line)*sx)/2,y0:o.padY+i*dist,sx,sy,
      xs:letters.map((g,j)=>j?measure(letters.slice(0,j+1).join(""))-measure(g):0)}
  })}
}

function Wordmark({word,base,intro,band,uid,maxLines,crop}:{word:string|string[];base:string|string[];intro:WordmarkNewsletterSignupProps["intro"];band:boolean;uid:string;maxLines:number;crop:number}) {
  const ref=React.useRef<HTMLDivElement>(null)
  const [box,setBox]=React.useState({w:0,h:0})
  const [inView,setInView]=React.useState(intro!=="view")
  const [motion,setMotion]=React.useState(false)
  const [prev,setPrev]=React.useState<string|string[]|null>(null)
  const last=React.useRef(word)
  const key=JSON.stringify(word),baseKey=JSON.stringify(base)
  React.useEffect(()=>{
    const mq=matchMedia("(prefers-reduced-motion: reduce)")
    const update=()=>setMotion(!mq.matches);update();mq.addEventListener("change",update)
    return()=>mq.removeEventListener("change",update)
  },[])
  React.useLayoutEffect(()=>{
    const el=ref.current;if(!el)return
    const host=el.parentElement ?? el
    const update=()=>{const width=el.clientWidth,height=host.clientHeight;setBox(v=>v.w===width&&v.h===height?v:{w:width,h:height})}
    update()
    const ro=typeof ResizeObserver==="undefined"?null:new ResizeObserver(update);ro?.observe(host)
    window.addEventListener("resize",update)
    return()=>{ro?.disconnect();window.removeEventListener("resize",update)}
  },[])
  React.useEffect(()=>{
    if(intro!=="view")return
    const el=ref.current
    if(!el||typeof IntersectionObserver==="undefined"){setInView(true);return}
    const io=new IntersectionObserver(e=>{if(e.some(v=>v.isIntersecting)){setInView(true);io.disconnect()}},{threshold:.2})
    io.observe(el);return()=>io.disconnect()
  },[intro])
  React.useEffect(()=>{
    if(JSON.stringify(last.current)===key)return
    if(motion)setPrev(last.current)
    last.current=word
    const t=window.setTimeout(()=>setPrev(null),900)
    return()=>window.clearTimeout(t)
  },[key,motion,word])
  const narrow=box.w<850
  const layoutMode=band||narrow?"band":"fill"
  const layout=React.useMemo(()=>{
    if(!box.w||!ref.current)return null
    const ctx=document.createElement("canvas").getContext("2d");if(!ctx)return null
    ctx.font="900 100px "+getComputedStyle(ref.current).fontFamily
    const measure=(s:string)=>ctx.measureText(s).width
    const opt:WordmarkOptions={maxLines,mode:layoutMode,minRatio:1,maxRatio:1.35,gap:.12,padX:16,padY:16,crop,balance:.25,maxHeight:narrow?230:160}
    const capU=ctx.measureText("H").actualBoundingBoxAscent||72
    const wordLayout=(w:string|string[],limit?:number)=>layoutWordmark(w,box,measure,capU,{...opt,maxCap:limit})
    const original=wordLayout(base)
    return {next:wordLayout(word,layoutMode==="band"?original.cap:undefined),out:prev?wordLayout(prev):null,height:original.height}
  },[box,layoutMode,maxLines,crop,narrow,key,baseKey,base,word,prev])
  const paint=(l:WordmarkLayout,layer:string,phase:string)=>{
    const orders=letterOrder(l.lines.map(v=>v.text))
    const flexible=phase==="static"
    return l.lines.map((line,i)=><g key={layer+i} transform={`translate(${line.x0} ${line.y0}) scale(${line.sx} ${line.sy})`}>
      <defs><clipPath id={uid+layer+i}><rect x="-12" y={flexible?-l.capU*.3:0} width={line.text.length*140+50} height={l.capU*(flexible?1.52:1.04)}/></clipPath></defs>
      <g clipPath={`url(#${uid+layer+i})`}>{Array.from(line.text).map((c,j)=>c===" "?null:<text key={j} className={`wns-glyph wns-${phase}`} x={line.xs[j]} y={l.capU} style={{animationDelay:Math.min(orders[i][j]*28,350)+"ms"}}>{c}</text>)}</g>
    </g>)
  }
  const phase=motion&&(prev||intro&&inView)?"incoming":"static"
  return <div className="wns-mark" data-flow={layoutMode==="band"||undefined} ref={ref} aria-hidden="true" style={layout&&layoutMode==="band"?{height:layout.height}:undefined}>
    {layout&&<svg width={box.w} height={layoutMode==="band"?layout.height:box.h} viewBox={`0 0 ${box.w} ${layoutMode==="band"?layout.height:box.h}`}>
      {layout.out&&paint(layout.out,"out","outgoing")}
      <g key={key}>{paint(layout.next,"in",phase)}</g>
    </svg>}
  </div>
}

export default function WordmarkNewsletterSignup({
  brand="Big Sunday Sauce Co.",successWord="See you Sunday",headline="One recipe every Sunday",
  description,emailLabel="Email",placeholder="you@example.com",buttonLabel="Sign me up",pendingLabel="Signing you up",
  topics=[],defaultTopics=[],topicsLabel="Send me",consent="I agree to receive the selected emails. Unsubscribe anytime.",
  requireConsent,proof,successTitle="You’re on the list",successCopy,resetLabel="Use a different email",messages,
  intro="view",successAction,onSubscribe,variant="section",open,defaultOpen=false,onOpenChange,preset="sauce",palette,darkPalette,
  theme="auto",height="min(100svh, 880px)",maxLines=4,crop=.14,backdrop="wordmark",image=null,displayFont=DISPLAY,textFont=TEXT,
  ariaLabel="Newsletter signup",className,style,onTopicsChange,collectEmail=true,submitDisabled=false,confirmation,confirmed=false,afterForm,onReset,
}:WordmarkNewsletterSignupProps) {
  const msg={...MESSAGES,...messages}
  const uid="wns"+React.useId().replace(/[^a-z0-9]/gi,"")
  const [email,setEmail]=React.useState("")
  const [selected,setSelected]=React.useState(defaultTopics)
  const [agreed,setAgreed]=React.useState(false)
  const [status,setStatus]=React.useState<"idle"|"pending"|"done">("idle")
  const [error,setError]=React.useState("")
  const [invalid,setInvalid]=React.useState<"email"|"consent"|null>(null)
  const [modalOpen,setModalOpen]=React.useState(defaultOpen)
  const [mounted,setMounted]=React.useState(false)
  const emailRef=React.useRef<HTMLInputElement>(null)
  const consentRef=React.useRef<HTMLInputElement>(null)
  const doneRef=React.useRef<HTMLHeadingElement>(null)
  const card=React.useRef<HTMLDivElement>(null)
  const isOpen=variant!=="modal"||(open??modalOpen)
  const done=confirmed||status==="done"
  const pending=status==="pending"
  const hasConsent=consent!=null&&consent!==false
  const required=hasConsent&&(requireConsent??true)
  const close=React.useCallback(()=>{if(open===undefined)setModalOpen(false);onOpenChange?.(false)},[open,onOpenChange])
  React.useEffect(()=>setMounted(true),[])
  React.useEffect(()=>{if(done)doneRef.current?.focus({preventScroll:true})},[done])
  React.useEffect(()=>{
    if(variant!=="modal"||!isOpen)return
    const prior=document.activeElement as HTMLElement|null, root=document.documentElement
    const overflow=root.style.overflow;root.style.overflow="hidden"
    const t=setTimeout(()=>card.current?.focus(),30)
    function key(e:KeyboardEvent){
      if(e.key==="Escape"){e.preventDefault();close();return}
      if(e.key!=="Tab"||!card.current)return
      const items=Array.from(card.current.querySelectorAll<HTMLElement>("a[href],button:not(:disabled),input:not(:disabled)")).filter(el=>el.getClientRects().length>0)
      const first=items[0],last=items.at(-1)
      if(e.shiftKey&&(!card.current.contains(document.activeElement)||document.activeElement===first||document.activeElement===card.current)){e.preventDefault();last?.focus()}
      else if(!e.shiftKey&&(document.activeElement===last||!card.current.contains(document.activeElement))){e.preventDefault();first?.focus()}
    }
    document.addEventListener("keydown",key)
    return()=>{clearTimeout(t);document.removeEventListener("keydown",key);root.style.overflow=overflow;prior?.focus()}
  },[variant,isOpen,close])
  const toggle=(topic:string)=>{
    const next=selected.includes(topic)?selected.filter(t=>t!==topic):[...selected,topic]
    setSelected(next);onTopicsChange?.(next);setError("");setInvalid(null)
  }
  const submit=async (ev:React.FormEvent)=>{
    ev.preventDefault()
    if(pending||submitDisabled)return
    const value=email.trim()
    if(!isEmail(value)){setError(value?msg.invalid:msg.required);setInvalid("email");emailRef.current?.focus();return}
    if(required&&!agreed){setError(msg.consent);setInvalid("consent");consentRef.current?.focus();return}
    setError("");setInvalid(null);setStatus("pending")
    try{
      if(!onSubscribe)throw new Error(msg.failed)
      const result=await onSubscribe({email:value,topics:selected,consent:agreed})
      if(result&&typeof result==="object"&&"pendingConfirmation" in result){setStatus("idle");return}
      setStatus("done")
    }catch(e){setStatus("idle");setError(e instanceof Error?e.message:msg.failed);emailRef.current?.focus()}
  }
  const vars:Record<string,string>={"--wns-display":displayFont,"--wns-text":textFont,"--wns-h":typeof height==="number"?height+"px":height}
  for(const [which,colors] of [["light",{...PRESETS[preset].light,...palette}],["dark",{...PRESETS[preset].dark,...darkPalette}]] as const){
    for(const name of ["ground","mark","paper","ink","accent","onAccent"] as const)vars[`--wns-${which}-${name}`]=colors[name]
    vars[`--wns-${which}-headline`]=colors.headline??colors.accent
    vars[`--wns-${which}-ring`]=pickReadable(colors.paper,[colors.accent,colors.ink],3)
  }
  const contents=<>
    {variant!=="modal"||backdrop!=="dim"?<Wordmark word={done?successWord:brand} base={brand} intro={intro} band={variant==="band"} uid={uid} maxLines={maxLines} crop={crop}/>:null}
    {variant==="section"&&image&&<img className="wns-photo" src={image.src} alt={image.alt} loading="lazy" />}
    <div className="wns-card" ref={card} tabIndex={variant==="modal"?-1:undefined}>
      {variant==="modal"&&<button type="button" className="wns-close" onClick={close} aria-label={msg.close}><X aria-hidden="true"/></button>}
      {done?<div className="wns-done">
        <h2 id={uid+"-title"} tabIndex={-1} ref={doneRef}>{successTitle}</h2>
        <p>{typeof successCopy==="function"?successCopy(email):successCopy}</p>
        {successAction&&<a className="wns-action" href={successAction.href}>{successAction.label}</a>}
        <button type="button" className="wns-link" onClick={()=>{setEmail("");setStatus("idle");setAgreed(false);setError("");onReset?.()}}>{resetLabel}</button>
      </div>:<>
        <h2 id={uid+"-title"}>{headline}</h2>
        {description&&<p className="wns-desc">{description}</p>}
        {topics.length>0&&<fieldset className="wns-topics"><legend>{topicsLabel}</legend><div>{topics.map(t=><button key={t} type="button" disabled={pending||submitDisabled} className="wns-chip" aria-pressed={selected.includes(t)} onClick={()=>toggle(t)}>{selected.includes(t)?<Check size={13} aria-hidden="true"/>:<Plus size={13} aria-hidden="true"/>}{t}</button>)}</div></fieldset>}
        {confirmation??(collectEmail&&<form className="wns-form" onSubmit={submit} noValidate aria-labelledby={uid+"-title"}>
          <label className="wns-field" data-invalid={invalid==="email"||undefined}><span>{emailLabel}</span><input ref={emailRef} name="email" type="email" inputMode="email" autoComplete="email" maxLength={254} placeholder={placeholder} value={email} aria-invalid={invalid==="email"||undefined} aria-describedby={error?uid+"-status":undefined} readOnly={pending} style={{fontSize:emailFontSize(Math.max(email.length,placeholder.length),24,16,19)}} onChange={e=>{setEmail(e.target.value);setError("");setInvalid(null)}}/></label>
          {hasConsent&&<label className="wns-consent"><input ref={consentRef} type="checkbox" required={required} checked={agreed} onChange={e=>{setAgreed(e.target.checked);setError("");setInvalid(null)}} aria-invalid={invalid==="consent"||undefined}/><span>{consent}</span></label>}
          <div id={uid+"-status"} className="wns-error" role="status" aria-live="polite">{error}</div>
          <button className="wns-action" disabled={pending||submitDisabled} aria-busy={pending||undefined}>{pending?pendingLabel:buttonLabel}</button>
        </form>)}
      </>}
      {proof&&<p className="wns-proof">{proof}</p>}
      {afterForm}
    </div>
  </>
  const common={className:cn("wns",`wns-${variant}`,className),"data-theme":theme,style:{...vars,...style} as React.CSSProperties}
  if(variant==="modal")return !mounted||!isOpen?null:createPortal(<div {...common} data-backdrop={backdrop} role="dialog" aria-modal="true" aria-labelledby={uid+"-title"} onClick={e=>{if(e.target===e.currentTarget)close()}}>{contents}</div>,document.body)
  return <section {...common} aria-label={ariaLabel} data-done={done||undefined}>{contents}</section>
}
