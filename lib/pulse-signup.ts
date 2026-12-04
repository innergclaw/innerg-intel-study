export const PULSE_ORIGIN = "https://pulse.innergintel.study"
export const PULSE_BRIDGE = PULSE_ORIGIN + "/newsletter-bridge/"
export const PULSE_SIGNUP = PULSE_ORIGIN + "/#signup-panel"
export const SUBSTACK_SIGNUP = "https://innergintelligence.substack.com/subscribe"
export const SUBSTACK_EMBED = "https://innergintelligence.substack.com/embed"
export const protocol = "innerg-pulse-signup-v1"
export const validPulseCode = (value:string) => /^\d{8}$/.test(value.trim())
export type PulseInput = {action:"subscribe";email:string;consent:boolean}|{action:"confirm";email:string;code:string}
export const newPulseError = (status:string,stage:PulseInput["action"]) => new Error(
  status==="rate_limited"?"Too many attempts. Give it a moment and try again."
    :status==="invalid_email"?"Enter a valid email address."
    :status==="invalid_code"?"That Pulse code is wrong or expired. Check the latest email or request a new code."
    :stage==="subscribe"?"Pulse couldn’t send your code. Try again or sign up on the Pulse site."
    :"Pulse couldn’t confirm the code. Try again or use the Pulse site."
)
export function requestPulse(frame:Window|null,input:PulseInput,host:Window=window):Promise<string>{
  if(!frame)return Promise.reject(newPulseError("unavailable",input.action))
  const id=host.crypto.randomUUID()
  return new Promise((resolve,reject)=>{
    const cleanup=()=>{host.removeEventListener("message",onMessage);host.clearTimeout(timeout)}
    const onMessage=(ev:MessageEvent)=>{
      if(ev.origin!==PULSE_ORIGIN||ev.source!==frame||ev.data?.protocol!==protocol||ev.data?.id!==id||typeof ev.data?.status!=="string")return
      cleanup();resolve(ev.data.status)
    }
    const timeout=host.setTimeout(()=>{cleanup();reject(newPulseError("unavailable",input.action))},28000)
    host.addEventListener("message",onMessage)
    try { frame.postMessage({protocol,id,...input},PULSE_ORIGIN) }
    catch { cleanup();reject(newPulseError("unavailable",input.action)) }
  })
}
