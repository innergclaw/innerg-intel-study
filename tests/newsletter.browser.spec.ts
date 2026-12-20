import {expect,test} from "@playwright/test"
import {readFile} from "node:fs/promises"
import {resolve} from "node:path"
const apex="https://innergintel.study"
test.use({viewport:{width:390,height:844},reducedMotion:"reduce",launchOptions:{executablePath:process.env.PLAYWRIGHT_BROWSER_EXECUTABLE}})
test.beforeEach(async ({page})=>{
  await page.route(apex+"/**",async route=>{
    const p=new URL(route.request().url()).pathname
    const file=resolve(p==="/"?"index.html":p.slice(1))
    const ext=file.split(".").at(-1)
    const types:Record<string,string>={html:"text/html",js:"text/javascript",css:"text/css",webp:"image/webp"}
    await route.fulfill({body:await readFile(file),contentType:types[ext??""]??"application/octet-stream"})
  })
  await page.route("https://pulse.innergintel.study/newsletter-bridge/",r=>r.fulfill({contentType:"text/html",body:`<!doctype html><script>
    addEventListener("message", e => {
      if(e.origin!=="https://innergintel.study" || e.source!==parent) return;
      const m=e.data;
      const status=m.action==="subscribe"&&m.consent===true?"code_sent":m.action==="confirm"&&m.code==="12345678"?"confirmed":"invalid_code";
      parent.postMessage({protocol:m.protocol,id:m.id,status},e.origin);
    });</script>`}))
  await page.route("https://innergintelligence.substack.com/embed",r=>r.fulfill({contentType:"text/html",body:"<title>Substack test fixture</title><label>Email for Substack <input type=email></label>"}))
  await page.addInitScript(()=>{sessionStorage.setItem("innerg_entry_unlocked","1")})
  await page.goto(apex)
})
test("Pulse and newsletter can both be chosen; success waits on the Pulse code",async({page})=>{
  const panel=page.locator("#newsletter")
  await expect(panel.getByRole("heading",{name:"Stay informed."})).toBeVisible()
  expect(await page.locator("body").evaluate(el=>el.scrollWidth)).toBeLessThanOrEqual(390)
  await panel.getByRole("button",{name:"INNERG Pulse",exact:true}).click()
  await panel.getByRole("button",{name:"INNERG Newsletter",exact:true}).click()
  await expect(panel.frameLocator('iframe[title*="Substack"]').getByLabel("Email for Substack")).toBeVisible()
  await panel.getByRole("button",{name:"Send Pulse code"}).click()
  await expect(panel.getByRole("status")).toHaveText("Enter your email address.")
  await panel.getByLabel("Email address").fill("reader@example.test")
  await panel.getByRole("checkbox").check()
  await panel.getByRole("button",{name:"Send Pulse code"}).click()
  await expect(panel.getByRole("heading",{name:"Pulse signup confirmed"})).toHaveCount(0)
  await panel.getByLabel("Pulse confirmation code").fill("22222222")
  await panel.getByRole("button",{name:"Confirm Pulse signup"}).click()
  await expect(panel.getByRole("status")).toContainText("wrong or expired")
  await panel.getByLabel("Pulse confirmation code").fill("12345678")
  await panel.getByRole("button",{name:"Confirm Pulse signup"}).click()
  await expect(panel.getByRole("heading",{name:"Pulse signup confirmed"})).toBeVisible()
  await expect(panel.getByText("This step is separate from Pulse confirmation.",{exact:false})).toBeVisible()
})
test("newsletter-only readers are not asked for a second email on the homepage",async({page})=>{
  await page.setViewportSize({width:1280,height:800})
  const panel=page.locator("#newsletter")
  await panel.getByRole("button",{name:"INNERG Newsletter",exact:true}).click()
  await expect(panel.getByLabel("Email address",{exact:true})).toHaveCount(0)
  await expect(panel.frameLocator('iframe[title*="Substack"]').getByLabel("Email for Substack")).toBeVisible()
  await expect(panel.getByRole("link",{name:"Open Substack signup"})).toHaveAttribute("href","https://innergintelligence.substack.com/subscribe")
})
