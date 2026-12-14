'use strict';
const one=s=>document.querySelector(s)
const switcher=one('.switch'),nav=one('nav'),menu=one('.menu')
const setMenu=open=>{nav.classList.toggle('open',open);menu.setAttribute('aria-expanded',String(open))}
menu.addEventListener('click',()=>{setMenu(!nav.classList.contains('open'));if(nav.classList.contains('open')) nav.querySelector('a').focus()})
document.addEventListener('click',e=>{
 if(!switcher.contains(e.target))switcher.open=false
 if(!menu.contains(e.target))setMenu(false)
})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){
  if(switcher.open){switcher.open=false;switcher.firstElementChild.focus()}
  if(nav.classList.contains('open')){setMenu(false);menu.focus()}
 }
})
document.addEventListener('focusin',e=>{
 if(!switcher.contains(e.target))switcher.open=false
 if(!nav.contains(e.target)&&!menu.contains(e.target))setMenu(false)
})
matchMedia('(max-width:900px)').addEventListener('change',()=>setMenu(false))
const filters=one('.filter')
if(filters){
 filters.hidden=false
 filters.addEventListener('click',e=>{
  const button=e.target.closest('button')
  if(!button)return
  const value=button.dataset.category
  filters.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)))
  document.querySelectorAll('.service').forEach(row=>{
   row.hidden=value!=='-1'&&row.dataset.group!==value
   if(row.hidden)row.open=false
  })
 })
 const restore=()=>{
  const row=document.getElementById(location.hash.slice(1))
  if(row?.classList.contains('service')){
   if(row.hidden) filters.firstElementChild.click()
   row.open=true
   row.scrollIntoView({behavior:'instant'})
  }
 }
 window.addEventListener('hashchange',restore)
 window.addEventListener('load',restore)
}
const form=one('form')
if(form){
 form.hidden=false
 const el=form.elements,send=form.querySelector('button[type="submit"]'),status=form.querySelector('[role=status]')
 const key=new URLSearchParams(location.search).get('sluzba')
 const emailOnly=location.protocol==='file:'||location.hostname.endsWith('.github.io')||document.documentElement.dataset.delivery==='email'
 if(key&&Array.from(el.service.options).some(o=>o.value===key))el.service.value=key
 if(emailOnly){
  send.querySelector('span').textContent='Připravit e-mail'
  form.querySelector('.note').prepend('Nejprve si zprávu zkontrolujete. Odešlete ji až ve své e-mailové aplikaci. ')
 }
 for(const field of [el.name,el.message])field.addEventListener('input',()=>{
  field.setCustomValidity(field.value.trim().length<field.minLength?`Zadejte alespoň ${field.minLength} znaků bez okrajových mezer.`:'')
 })
 const mailDraft=(data)=>{
  const subject='Poptávka – '+el.service.selectedOptions[0].text
  const body=data.message.trim()+'\n\n'+data.name.trim()+'\n'+data.email.trim()
  const href='mailto:'+form.dataset.mail+'?subject='+encodeURIComponent(subject)+'&body='+encodeURIComponent(body.replaceAll('\n','\r\n'))
  return {subject,body,href}
 }
 function showPreview(data){
  const draft=mailDraft(data)
  const heading=form.parentElement.querySelector('h3')
  const preview=document.createElement('section')
  preview.className='mailPreview'
  preview.setAttribute('aria-labelledby','mailTitle')
  preview.innerHTML=`
   <div class="mailHead">
    <h3 id="mailTitle" tabindex="-1" aria-describedby="mailHelp">Náhled e-mailu</h3>
    <button type="button" class="mailEdit">Upravit poptávku</button>
   </div>
   <p id="mailHelp">Zprávu odešlete až ve své e-mailové aplikaci. Pokud se neotevře, zkopírujte text a pošlete ho na uvedenou adresu.</p>
   <div class="mailSheet">
    <dl><div><dt>Komu</dt><dd class="mailTo"></dd></div>
        <div><dt>Předmět</dt><dd class="mailSubject"></dd></div></dl>
    <textarea readonly aria-label="Text e-mailu" rows="6" spellcheck="false"></textarea>
   </div>
   <div class="mailActions">
    <a class="pill" aria-describedby="mailHelp"><span>Otevřít e-mail</span></a>
    <button type="button" class="mailCopy">Zkopírovat text</button>
   </div>
   <p class="mailFeedback" role="status" aria-live="polite"></p>`
  const field=preview.querySelector('textarea')
  const open=preview.querySelector('a')
  const feedback=preview.querySelector('[role=status]')
  preview.querySelector('.mailTo').textContent=form.dataset.mail
  preview.querySelector('.mailSubject').textContent=draft.subject
  field.value=draft.body
  open.href=draft.href
  if(draft.href.length>1800){
   preview.querySelector('#mailHelp').textContent='Delší zprávu může e-mailová aplikace zkrátit. Zkopírujte si celý text a před odesláním ho zkontrolujte.'
  }
  const icon=send.querySelector('i')
  if(icon)open.append(icon.cloneNode(true))
  open.addEventListener('click',()=>{
   feedback.textContent='Před odesláním zkontrolujte, že se do e-mailu přenesla celá zpráva.'
  })
  preview.querySelector('.mailCopy').addEventListener('click',async()=>{
   try{
    await navigator.clipboard.writeText(draft.body)
    feedback.textContent='Text e-mailu je ve schránce.'
   }catch{
    if(!preview.isConnected)return
    field.focus()
    field.select()
    field.setSelectionRange(0,field.value.length)
    let copied=false
    try{copied=document.execCommand('copy')}catch{}
    feedback.textContent=copied?'Text e-mailu je ve schránce.':'Text jsme označili. Použijte volbu Kopírovat nebo klávesy Ctrl+C či ⌘C.'
   }
  })
  function edit(){
   preview.remove()
   heading.hidden=false
   form.hidden=false
   el.service.focus({preventScroll:true})
   heading.scrollIntoView({block:'start',behavior:'instant'})
  }
  preview.querySelector('.mailEdit').addEventListener('click',edit)
  preview.addEventListener('keydown',e=>{if(e.key==='Escape')edit()})
  form.hidden=true
  heading.hidden=true
  form.after(preview)
  preview.querySelector('h3').focus({preventScroll:true})
  preview.scrollIntoView({block:'start',behavior:'instant'})
 }
 form.addEventListener('submit',async e=>{
  e.preventDefault()
  const data={site:form.dataset.site,...Object.fromEntries(new FormData(form))}
  if(emailOnly){
   showPreview(data)
   return
  }
  status.textContent='Odesíláme poptávku…'
  send.disabled=true
  try{
   const response=await fetch('/api/poptavka',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(14000)})
   const result=await response.json()
   if(response.status!==201||!result.id)throw Error(result.error||'Příjem poptávky se nepodařilo potvrdit.')
   status.textContent='Děkujeme. Vaši poptávku jsme zaevidovali pod číslem '+result.id+'.'
   form.reset()
  }catch(err){
   status.textContent=(err.name==='Error'?err.message:'Příjem poptávky se nepodařilo potvrdit.')+' '
   const link=document.createElement('a')
   link.href=mailDraft(data).href;link.textContent='Připravit zprávu v e-mailu';link.className='textLink';status.append(link)
  }finally{send.disabled=false}
 })
}
