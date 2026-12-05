import * as React from "react"
import { createRoot } from "react-dom/client"
import WordmarkNewsletterSignup, {type SubscribeData} from "@/components/ui/wordmark-newsletter-signup"
import { PULSE_BRIDGE, PULSE_SIGNUP, SUBSTACK_EMBED, SUBSTACK_SIGNUP, newPulseError, requestPulse, validPulseCode } from "@/lib/pulse-signup"
import "./assets/newsletter.css"

const pulse="INNERG Pulse"
const newsletter="INNERG Newsletter"
const topics=[pulse,newsletter]
const palette={ground:"#1E1414",mark:"#9E2B25",paper:"#F3EBDD",ink:"#1E1414",accent:"#9E2B25",onAccent:"#ffffff",headline:"#9E2B25"}

function InnergSignup(){
  const [selected,setSelected]=React.useState<string[]>([])
  const [challenge,setChallenge]=React.useState("")
  const [code,setCode]=React.useState("")
  const [busy,setBusy]=React.useState(false)
  const [verified,setVerified]=React.useState(false)
  const [notice,setNotice]=React.useState("")
  const [bridgeReady,setBridgeReady]=React.useState(false)
  const bridge=React.useRef<HTMLIFrameElement>(null)
  const codeRef=React.useRef<HTMLInputElement>(null)
  const wantsPulse=selected.includes(pulse)
  const wantsNewsletter=selected.includes(newsletter)
  React.useEffect(()=>{if(challenge)codeRef.current?.focus()},[challenge])

  async function start({email,topics,consent}:SubscribeData){
    if(!consent||!topics.includes(pulse))throw new Error("Select INNERG Pulse and give consent first.")
    if(!bridgeReady)throw new Error("Pulse is still connecting. Try again, or use the Pulse signup link below.")
    const result=await requestPulse(bridge.current?.contentWindow??null,{action:"subscribe",email,consent})
    if(result!=="code_sent")throw newPulseError(result,"subscribe")
    setChallenge(email);setCode("");setNotice("Code sent. Check your email.")
    return {pendingConfirmation:true}
  }

  async function confirm(ev:React.FormEvent<HTMLFormElement>){
    ev.preventDefault()
    if(busy)return
    if(!validPulseCode(code)){setNotice("Enter the eight-digit code from your Pulse email.");codeRef.current?.focus();return}
    setBusy(true);setNotice("")
    try{
      const result=await requestPulse(bridge.current?.contentWindow??null,{action:"confirm",email:challenge,code:code.trim()})
      if(result!=="confirmed")throw newPulseError(result,"confirm")
      setVerified(true);setChallenge("");setCode("")
    }catch(e){setNotice(e instanceof Error?e.message:"Couldn’t confirm the code.");codeRef.current?.focus()}
    finally{setBusy(false)}
  }

  const confirmation=challenge&&wantsPulse&&!verified?<form className="wns-form" onSubmit={confirm} noValidate aria-label="Confirm INNERG Pulse">
    <p className="verify-copy">Enter the eight-digit code sent to <strong>{challenge}</strong> to finish joining Pulse.</p>
    <label className="wns-field"><span>Pulse confirmation code</span><input ref={codeRef} autoComplete="one-time-code" inputMode="numeric" maxLength={8} value={code} readOnly={busy} onChange={e=>setCode(e.target.value.replace(/\D/g,""))} placeholder="00000000" aria-describedby="pulse-notice"/></label>
    <p id="pulse-notice" className="wns-error" role="status">{notice}</p>
    <button className="wns-action" disabled={busy}>{busy?"Checking…":"Confirm Pulse signup"}</button>
    <div className="verify-links"><button type="button" className="wns-link" disabled={busy} onClick={()=>{setChallenge("");setCode("");setNotice("")}}>Use a different email</button><button type="button" className="wns-link" disabled={busy} onClick={async()=>{
      setBusy(true);setNotice("")
      try{
        const result=await requestPulse(bridge.current?.contentWindow??null,{action:"subscribe",email:challenge,consent:true})
        if(result!=="code_sent")throw newPulseError(result,"subscribe")
        setNotice("New code sent. Use the most recent email.");setCode("");codeRef.current?.focus()
      }catch(e){setNotice(e instanceof Error?e.message:"Couldn’t resend the code.")}
      finally{setBusy(false)}
    }}>Resend code</button></div>
  </form>:null

  return <>
    <iframe title="Pulse signup service" src={PULSE_BRIDGE} ref={bridge} className="signup-bridge" aria-hidden="true" tabIndex={-1} sandbox="allow-scripts allow-same-origin" onLoad={()=>setBridgeReady(true)} />
    <WordmarkNewsletterSignup
      variant="section" brand={["INNERG","INTEL"]} successWord={["STAY","INFORMED"]} height="470px" palette={palette} theme="light"
      headline="Stay informed." description="Market news from INNERG Pulse. Longer reads from the INNERG Newsletter. Pick one or both."
      topics={topics} defaultTopics={[]} topicsLabel="Choose your emails" emailLabel="Email address" placeholder="you@example.com"
      buttonLabel="Send Pulse code" pendingLabel="Sending your code…" consent="I agree to receive INNERG Pulse emails. I can unsubscribe anytime."
      collectEmail={wantsPulse} onTopicsChange={v=>{setSelected(v);if(!v.includes(pulse)){setChallenge("");setCode("");setNotice("")}}}
      onSubscribe={start} confirmed={verified} confirmation={confirmation} submitDisabled={busy}
      resetLabel="Use a different email" onReset={()=>{setVerified(false);setChallenge("");setCode("");setNotice("")}}
      successTitle="Pulse signup confirmed" successCopy="You’re on the INNERG Pulse list."
      afterForm={<>
        {!selected.length&&<p className="signup-fallback">Choose an option above to open its signup form.</p>}
        {verified&&!wantsNewsletter&&<button className="wns-link" type="button" onClick={()=>setSelected([pulse,newsletter])}>Also subscribe to the newsletter</button>}
        {wantsPulse&&!verified&&<p className="signup-fallback">Having trouble? <a href={PULSE_SIGNUP}>Sign up on the Pulse site</a>.</p>}
        {wantsNewsletter&&<div className="substack-box">
          <h3>INNERG Newsletter</h3><p>Subscribe separately on Substack. {wantsPulse?"This step is separate from Pulse confirmation.":""}</p>
          <iframe src={SUBSTACK_EMBED} title="Subscribe to the INNERG Newsletter on Substack" width="480" height="320" loading="lazy" referrerPolicy="strict-origin-when-cross-origin"/>
          <a className="substack-open" href={SUBSTACK_SIGNUP}>Open Substack signup<svg className="ext" width="9" height="9" viewBox="0 0 10 10" aria-hidden="true" focusable="false"><path d="M2 8 8 2M3.5 2H8v4.5" fill="none" stroke="currentColor" strokeWidth="1.4"/></svg></a>
        </div>}
      </>}
    />
  </>
}

const app=document.getElementById("newsletter-root")
if(app)createRoot(app).render(<InnergSignup/>)
