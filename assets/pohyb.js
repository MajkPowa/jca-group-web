/* Progresivní animace. Bez skriptu zůstává obsah čitelný. */
;(() => {
  const root = document.documentElement
  const body = document.body
  const motion = matchMedia('(prefers-reduced-motion: no-preference)')
  const wide = matchMedia('(min-width:761px)')
  const header = document.querySelector('header')
  const hero = document.querySelector('.hero')
  const links = [...header.querySelectorAll('nav a:not(.request)')]
  const sections = links.map(a => document.getElementById(a.hash.slice(1)))
  const reveal = [
    '.block .tag','.block h2','.servicephoto','.filter','.service','.story .arc',
    '.story>div','.bio>img','.question','.direct','#poptavka','.includes>div',
    '.includes li','.tip .wrap','.more','.fmain>*','.privacy h2','.privacy p'
  ].join(',')
  if(location.hash || scrollY > 24) body.classList.add('jump')
  let observer
  const active = new WeakSet()
  function introduce(node, order) {
    if(!motion.matches || node.hidden || !node.getClientRects().length || active.has(node)) return
    active.add(node)
    node.style.setProperty('--wait', Math.min(4,order)*74 + 'ms')
    node.classList.add('show-in')
    const clear = e => {
      if(e.target!==node || e.pseudoElement) return
      node.classList.remove('show-in')
      node.removeEventListener('animationend',clear)
    }
    if(!node.matches('.arc,.service,.question')) node.addEventListener('animationend', clear)
  }
  function bindMotion() {
    observer?.disconnect()
    if(!motion.matches || !('IntersectionObserver' in window)){
      document.querySelectorAll('.show-in').forEach(el => el.classList.remove('show-in'))
      return
    }
    observer = new IntersectionObserver(entries => {
      let i=0
      for(const entry of entries){
        if(!entry.isIntersecting) continue
        const node=entry.target
        observer.unobserve(node)
        if(node.id==='poptavka' && location.hash==='#poptavka') continue
        introduce(node,i++)
      }
    },{rootMargin:'0px 0px -3% 0px',threshold:0})
    document.querySelectorAll(reveal).forEach(node => observer.observe(node))
  }
  let queued = false, previous = -1
  function updateScroll() {
    queued=false
    if(!hero) return
    const y = Math.max(0,window.scrollY)
    const length = Math.max(1,root.scrollHeight-innerHeight)
    const progress = Math.min(1,y/length)
    const offset=Math.min(y,hero.clientHeight)
    let current=-1
    sections.forEach((s,i) => {if(s && s.getBoundingClientRect().top<=Math.min(255,innerHeight*.34))current=i})
    if(current!==previous) {
      links.forEach((l,i)=>i===current?l.setAttribute('aria-current','location'):l.removeAttribute('aria-current'))
      previous=current
    }
    if(y>54)header.classList.add('past')
    header.classList.toggle('compact', y>54)
    header.style.setProperty('--progress',progress)
    const delta=motion.matches && wide.matches ? offset : 0
    hero.style.setProperty('--drift', (delta*.14).toFixed(1)+'px')
    hero.style.setProperty('--copy-drift', (delta*.045).toFixed(1)+'px')
  }
  function queueScroll(){ if(!queued){queued=true;requestAnimationFrame(updateScroll)} }
  bindMotion()
  if(hero){
    updateScroll()
    addEventListener('scroll',queueScroll,{passive:true})
    addEventListener('resize',queueScroll)
    addEventListener('pageshow',queueScroll)
    if('ResizeObserver' in window)new ResizeObserver(queueScroll).observe(body)
  }
  motion.addEventListener('change',()=>{bindMotion();queueScroll()})
  const frame=document.querySelector('.servicephoto')
  if(!frame)return
  const lens=frame.querySelector('.lens')
  const caption=frame.querySelector('.preview-caption')
  const items=[...document.querySelectorAll('.service')]
  const initial=lens.querySelector('img')
  const origin=initial.cloneNode()
  let timer=0,version=0,displayed=null
  function selected(){
    return items.find(item=>item.open&&!item.hidden) || null
  }
  function change(item,delay=0){
    clearTimeout(timer)
    const request=++version
    if(displayed===item)return
    timer=setTimeout(async()=>{
      if(request!==version)return
      const next=item?new Image():origin.cloneNode()
      const name=item?.querySelector('summary span:not(.no)')?.textContent || ''
      if(item){
        next.alt=''
        next.src='../assets/'+item.dataset.photo+'-960.webp'
      }
      next.loading='eager'
      try{await next.decode()}catch{if(!next.naturalWidth)return}
      if(request!==version)return
      displayed=item
      const old=lens.lastElementChild
      old.classList.remove('entering')
      for(const sibling of [...lens.children]) if(sibling!==old) sibling.remove()
      lens.append(next)
      caption.textContent=name
      caption.classList.remove('entering')
      frame.classList.toggle('has-preview',!!item)
      items.forEach(el=>el.classList.toggle('previewing', el===item))
      if(motion.matches){
        next.classList.add('entering')
        requestAnimationFrame(()=>caption.classList.add('entering'))
        const finish=()=>{if(next.isConnected)old.remove()}
        next.addEventListener('animationend',finish,{once:true})
        setTimeout(finish,850)
      } else old.remove()
    },delay)
  }
  for(const item of items){
    item.addEventListener('pointermove',ev=>{
      if(ev.pointerType==='mouse' && wide.matches && hovered!==item) {
        hovered=item
        change(item,90)
      }
    })
    item.addEventListener('focusin',()=>change(item))
    item.addEventListener('toggle',()=>{
      if(item.open)change(item)
      else if(!selected())change(hovered&&!hovered.hidden?hovered:null)
    })
  }
  let hovered=null
  const list=document.querySelector('.directory')
  list.addEventListener('pointerleave',()=>{hovered=null;change(selected(),205)})
  list.addEventListener('focusout',e=>{if(!list.contains(e.relatedTarget))change(selected())})
  document.querySelector('.filter').addEventListener('click',()=>{
    hovered=null
    const shown=items.filter(el=>!el.hidden)
    if(motion.matches)shown.forEach((el,i)=>{
      if(active.has(el)&&el.animate)el.animate([{opacity:.18,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:380,delay:Math.min(i,4)*44,easing:'cubic-bezier(.22,1,.36,1)',fill:'backwards'})
    })
    change(selected() || (shown.length===items.length?null:shown[0]))
  })
})()
