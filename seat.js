const service=window.supabase?.createClient('https://teujuxvhmdiffluxmfca.supabase.co','sb_publishable_SVTcG5ajHA4BaXi1a8TxLg_LjilSFUo',{auth:{flowType:location.hash.includes('access_token=')?'implicit':'pkce',storageKey:'seaticket-session-v2'}})
let signed=false,ready=false,refreshing=false,resetFlow=location.hash.includes('type=recovery'),invitation=new URLSearchParams(location.search).get('invite')
service?.auth.onAuthStateChange?.(event=>{if(event==='PASSWORD_RECOVERY')resetFlow=true})
const originPage='https://revaza10.github.io/seaticket/'
function tip(text){$('demoNotice').textContent=text}
function passwordForm(mode){
let reg=mode==='register',forgot=mode==='forgot',reset=mode==='reset'
let title=reg?'რეგისტრაცია':forgot?'პაროლის აღდგენა':reset?'ახალი პაროლი':'შესვლა'
show(title,'<form id="loginForm">'+(reg?'<label>სახელი<input name=displayName autocomplete=name required maxlength=40 pattern=".*\\S.*"></label>':'')+(reset?'':'<label>ელფოსტა<input name=email type=email autocomplete=email required maxlength=200></label>')+(forgot?'':'<label>პაროლი<input name=password type=password autocomplete="'+(reg||reset?'new-password':'current-password')+'" minlength=8 required placeholder="მინიმუმ 8 სიმბოლო"></label><label class=eye><input type=checkbox onchange="this.form.elements.password.type=this.checked?\'text\':\'password\'"> პაროლის ჩვენება</label>')+'<p id=message role=status></p><button class="go wide">'+title+'</button></form>'+(reset?'':'<div class=loginLinks><button onclick="authForm(\''+(reg||forgot?'login':'register')+'\')">'+(reg||forgot?'შესვლა':'ანგარიშის შექმნა')+'</button><button onclick="authForm(\'forgot\')">დამავიწყდა პაროლი</button></div><p>სატესტო სერვისი · ბილეთი სტადიონზე შესვლის უფლებას არ იძლევა.</p>'))
$('loginForm').onsubmit=async e=>{
e.preventDefault()
let f=e.currentTarget,btn=f.querySelector('button'),msg=$('message'),email=f.elements.email?.value.trim(),password=f.elements.password?.value
btn.disabled=true;msg.textContent='დაელოდე…'
try{
let {data,error}=await (reset?service.auth.updateUser({password}):forgot?service.auth.resetPasswordForEmail(email,{redirectTo:originPage}):reg?service.auth.signUp({email,password,options:{data:{full_name:f.elements.displayName.value.trim()},emailRedirectTo:originPage}}):service.auth.signInWithPassword({email,password}))
if(error){msg.textContent=error.status===429?'ცოტა ხანში სცადე ხელახლა':error.code==='email_not_confirmed'?'დაადასტურე ელფოსტა':mode==='login'?'შეამოწმე ელფოსტა და პაროლი':'მოთხოვნა ვერ შესრულდა. შეამოწმე მონაცემები და სცადე ხელახლა.';return}
if(forgot||reg&&!data.session){msg.textContent='ბმული გახსენი ამავე ბრაუზერში. შეამოწმე ელფოსტა და სპამის საქაღალდე. წერილის მიღების შემთხვევაში გახსენი ბმული.';return}
resetFlow=false;d.close();await connectOnline()
}catch{msg.textContent='კავშირი ვერ დამყარდა. სცადე ხელახლა.'}finally{btn.disabled=false}
}}
async function seatRequest(path,data={}){
if(!service)throw Error('offline')
let r=await service.auth.getSession()
if(r.error)throw r.error
signed=!!r.data.session
if(!signed&&path!=='me')throw Error('signin')
let {data:out,error}=await (signed?service.rpc('seat_api',{op:path,payload:data}):service.rpc('available_seats'))
if(error)throw Error(error.code==='42501'?'signin':'offline')
if(!signed)out.user=null
else if(out?.user&&(!out.user.name||out.user.name.trim()==='ფანი')){
const account=r.data.session.user,meta=account?.user_metadata||{}
const name=[meta.full_name,meta.name,meta.given_name,account?.email?.split('@')[0],out.user.id?.split('@')[0]].find(x=>typeof x==='string'&&x.trim())
out.user.name=name?.trim().slice(0,40)||''
}
return out
}
async function reloadSeats(){
let r=await seatRequest('me')
accept(r);ready=true;renderPage()
tip(signed?'სატესტო ბილეთები · თანხა არ ჩამოგეჭრება':'სატესტო განრიგი · ადგილის დაჯავშნისთვის შედი ანგარიშზე')
if(resetFlow&&signed)authForm('reset')
else if(invitation&&/^[a-f0-9-]{36}$/.test(invitation)){if(!signed)authForm();else await claimSeat(false)}
}
async function logOut(){await service.auth.signOut({scope:'local'});location.replace(location.pathname)}
async function shareSeat(x,action='send'){
let {data,error}=await service.rpc('seat_share',{action,item:x})
if(error||!data.ok)return alert('ადგილის გაზიარება ვერ მოხერხდა')
if(action==='cancel')return cart()
let url=originPage+'?invite='+data.code
show('გაუზიარე მეგობარს','<p>'+desc(unpack(x))+'</p><p>ბმულის პირველი მიმღები მიიღებს ამ ადგილს. ჯავშნის შემთხვევაში თვითონ დაასრულებს სატესტო ყიდვას დარჩენილ დროში. შეძენილი ბილეთის გადაცემისას შენი QR გაუქმდება. ბილეთის ბმული მოქმედებს 10 წუთი.</p><input readonly id=inviteURL value="'+url+'"><button class=go onclick="copyLink(this)">ბმულის კოპირება</button> <button onclick="shareSeat(\''+x+'\',\'cancel\')">ბმულის გაუქმება</button>')
}
async function copyLink(b){try{await navigator.clipboard.writeText($('inviteURL').value);b.textContent='დაკოპირდა'}catch{$('inviteURL').select()}}
async function claimSeat(yes){
let {data,error}=await service.rpc('seat_share',{action:yes?'claim':'preview',item:invitation})
if(error||!data.ok){show('მოწვევა','ბმული მიუწვდომელია, ვადა გაუვიდა ან შენივეა.');return}
if(!yes)return show('მეგობრის მოწვევა',desc(unpack(data.seat))+'<p>'+(data.paid?'სატესტო ბილეთი':'ჯავშანი · გადახდა დარჩენილ დროში')+'</p><button class=go onclick="claimSeat(true)">მიღება</button>')
invitation=null;history.replaceState(null,'',location.pathname);await reloadSeats();data.paid?historyView():cart()
}
function passport(){
let used=u.tickets.filter(t=>t.used),games=new Set(used.map(t=>unpack(t.x).m)),venues=[...games].map(i=>catalog[i].place)
show('გულშემატკივრის პასპორტი',fanStrip()+(fanStats().owned.includes(2)?'<div class="fanHero gold"><span>SEATICKET GOLD</span><strong>'+esc(u.name)+'</strong></div>':'')+'<p>სატესტო QR-ით აღრიცხული დასწრება</p><h2>'+games.size+' მატჩი · '+new Set(venues).size+' სტადიონი</h2>'+catalog.map((v,i)=>'<section>'+(games.has(i)?'✓ ':'○ ')+v.place+'</section>').join('')+'<p>შენახული მატჩები · '+u.saved.length+'</p><button class=go onclick="historyView()">ჩემი ბილეთები</button>')
}
function guestHistory(){
let old=JSON.parse(localStorage.getItem('seaticket.demo.v1')||'null')
show('სტუმრის არქივი','ძველი სატესტო ჩანაწერები ამ მოწყობილობაზე'+(old?.user?.tickets||[]).map(t=>'<section>'+esc(t.id)+' · '+esc(t.x)+'</section>').join(''))
}
function scoreSeat(p){
let z=Math.min((p.k-1)%6,6-(p.k-1)%6)
return Math.max(1,10-z*.85-Math.abs(p.r-(p.t===1?7:3))*.12-(p.t-1)*.45-Math.abs(p.i-(p.m?10.5:18.5))*.025).toFixed(1)
}
function tickGame(){
let node=$('gameTime');if(!node)return
let dt=catalog.find(v=>Date.parse(v.date+'T19:00:00+04:00')>Date.now())
if(!dt){node.textContent='მალე ახალი განრიგი';return}
let h=Math.ceil((Date.parse(dt.date+'T19:00:00+04:00')-Date.now())/3600000)
node.textContent=dt.title+' · '+Math.floor(h/24)+' დღე '+h%24+' სთ'
}
setInterval(tickGame,60000)
setInterval(async()=>{
if(refreshing||!ready||document.hidden||d.open)return
refreshing=true
try{let before=pending;await before;if(before!==pending)return;let r=await seatRequest('me');if(before!==pending)return;if(!!r.user!==!!u||r.user?.id!==u?.id||JSON.stringify(r.locks)!==JSON.stringify(locks)||JSON.stringify(r.sold)!==JSON.stringify(db.sold)||JSON.stringify(r.user?.tickets)!==JSON.stringify(u?.tickets)){if(!d.open)accept(r)}}catch{tip('კავშირი გაწყდა · ადგილები შეიძლება შეიცვალოს')}finally{refreshing=false}
},12000)
function toggleLight(btn){
let night=shopEl.classList.toggle('evening')
btn.setAttribute('aria-pressed',String(night));btn.textContent=night?'☀':'☾'
}
function areaInfo(p){let z=(p.k-1)%6;return z===3?'კარის უკან':z===0?'ცენტრალური ხედი':z===1||z===5?'გვერდითი ხედი':'კუთხის ხედი'}
function goMatch(){
let item=new URLSearchParams(location.search).get('match')
if(item!==null&&/^[0-4]$/.test(item))detailsPage(+item)
}
function shareGame(i){let url=originPage+'?match='+i;show('მატჩის გაზიარება','<p>'+catalog[i].title+'</p><input readonly id=inviteURL value="'+url+'"><button class=go onclick="copyLink(this)">ბმულის კოპირება</button>')}
async function seatReviews(place,write=false){
let p=unpack(place)
show('ხედები ტრიბუნიდან','<b>'+labelSeat(p)+'</b><p id=reviewStatus>იტვირთება…</p><div id=gallery></div>'+(write?'<form id=feedbackForm><label>შენი შეფასება<select name=stars><option>5</option><option>4</option><option>3</option><option>2</option><option>1</option></select></label><label>საკუთარი ფოტო (არასავალდებულო)<input type=file name=photo accept="image/jpeg,image/png,image/webp"></label><p>ფოტო გამოჩნდება შემოწმების შემდეგ. ატვირთე მხოლოდ შენი კადრი პირადი მონაცემების გარეშე. ახალი შეფასება ძველს შეცვლის.</p><button class=go>შეფასების შენახვა</button></form>':'<p>შეფასების დამატება შეგიძლია გამოყენებული ბილეთიდან.</p>'))
let status=$('reviewStatus'),gallery=$('gallery')
async function send(stars=null,image_data=null){
let {data,error}=await service.rpc('seat_feedback',{place,stars,image_data})
if(error||!data){status.textContent='მონაცემები მიუწვდომელია';return}
status.textContent=(stars?'შენახულია · ':'')+(data.votes?data.stars+' / 5 · '+data.votes+' შეფასება':'ჯერ არ შეფასებულა')
gallery.replaceChildren()
for(let src of data.images){if(!src.startsWith('data:image/jpeg;base64,'))continue;let pic=new Image();pic.alt=labelSeat(p);pic.style='width:100%;border-radius:12px';pic.src=src;gallery.append(pic)}
}
if(write)$('feedbackForm').onsubmit=async e=>{
e.preventDefault();let f=e.currentTarget,btn=f.querySelector('button'),file=f.elements.photo.files[0],src=null;btn.disabled=true
try{if(file){if(file.size>12000000||!/^image\/(jpeg|png|webp)$/.test(file.type))throw Error()
let img=await createImageBitmap(file),canvas=document.createElement('canvas'),factor=Math.min(1,750/Math.max(img.width,img.height));canvas.width=img.width*factor;canvas.height=img.height*factor;canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);img.close()
for(let q of [.82,.65,.48,.33]){src=canvas.toDataURL('image/jpeg',q);if(src.length<140000)break}
if(src.length>=140000)throw Error()}
await send(+f.elements.stars.value,src)
}catch{status.textContent='სცადე მცირე ზომის JPG ან PNG ფოტო'}finally{btn.disabled=false}}
await send()
}

const playerImages=["https://api.newvision.ge/media/mmumhltv/mamuchashvili.png?width=1200","https://erovnuliliga.ge/sites/default/files/2026-02/გიორგი%20კოხრეიძე.png"]
function authForm(mode){
const previous=$('loginForm')?.elements.email?.value||''
if(mode){passwordForm(mode);if($('loginForm').elements.email)$('loginForm').elements.email.value=previous;return}
show('შესვლა ან რეგისტრაცია',`<section class="authStart"><p>გააგრძელე ელფოსტით ან აირჩიე ანგარიში</p>
<form id="loginForm"><input aria-label="ელფოსტა" placeholder="ელფოსტა" required type=email autocomplete=email name=email maxlength=200><button class="go wide">გაგრძელება</button></form>
<button class="createLink" onclick="authForm('register')">ახალი ანგარიშის შექმნა</button>
<div class="divider">ან</div><div class="providers">
<button onclick="openProvider('google')" aria-label="Google-ით გაგრძელება"><svg width="23" height="23" viewBox="0 0 24 24"><path fill="#4285f4" d="M23.5 12.3q0-1.2-.2-2.3H12v4.6h6.5q-.5 2.2-2.4 3.5v3h3.8q3.6-3.2 3.6-8.8"/></svg></button>
<button onclick="openProvider('facebook')" aria-label="Facebook-ით გაგრძელება"><svg width="23" height="23" viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#1877f2"/><path fill="white" d="M10 24V14H7v-4h3V8q0-6 7-5v3h-1q-2 0-2 2v2h3l-.6 4H14v10"/></svg></button></div><div id="providerInfo" role=status></div></section>`.replace('"/></svg>','"/><path fill="#34a853" d="M12 24q4.7 0 7.9-2.9l-3.8-3q-1.6 1.2-4.1 1.2-5 0-6.8-5H1.3v3Q4.7 24 12 24"/><path fill="#fbbc05" d="M5.2 14.3q-.8-2.3 0-4.6v-3H1.3q-2.6 5.3 0 10.6z"/><path fill="#ea4335" d="M12 4.7q2.8 0 4.9 1.9l3.5-3.4Q17 0 12 0 4.7 0 1.3 6.7l3.9 3Q7 4.7 12 4.7"/></svg>'))
$('loginForm').onsubmit=e=>{e.preventDefault();authForm('login');$('loginForm').elements.password.focus()}
}
async function openProvider(provider){
const info=$('providerInfo'),popup=window.open('about:blank','_blank','popup,width=520,height=690')
info.textContent='მიმდინარეობს დაკავშირება…'
try{
if(popup){popup.opener=null;popup.sessionStorage.setItem('seatPopup',Date.now())}
const settings=await fetch(service.supabaseUrl+'/auth/v1/settings',{headers:{apikey:service.supabaseKey}}).then(r=>{if(!r.ok)throw Error();return r.json()})
if(!settings.external[provider]){popup?.close();info.textContent=(provider==='google'?'Google':'Facebook')+'-ით შესვლა ჯერ არ არის ჩართული. გამოიყენე ელფოსტა.';return}
const {data,error}=await service.auth.signInWithOAuth({provider,options:{redirectTo:originPage,skipBrowserRedirect:true,queryParams:provider==='google'?{prompt:'select_account'}:{}}})
if(error)throw error
if(!popup)return location.assign(data.url)
popup.location.replace(data.url)
info.textContent='დაასრულე შესვლა გახსნილ ფანჯარაში.'
let tries=0
const timer=setInterval(async()=>{
const {data}=await service.auth.getSession()
if(data.session){clearInterval(timer);if(info.isConnected)d.close();await connectOnline()}
else if(++tries>300||popup.closed&&tries>3){clearInterval(timer);info.textContent='შესვლა არ დასრულდა.'}
},1000)
}catch{popup?.close();info.textContent='დაკავშირება ვერ მოხერხდა. სცადე ხელახლა.'}
}
if(Date.now()-Number(sessionStorage.getItem('seatPopup'))<360000){
sessionStorage.removeItem('seatPopup')
service?.auth.getSession().then(r=>{if(r.data.session)window.close()})
}
function profile(tab=0){
if(!u)return auth()
const panes=[`<label>სახელი<input id=nm maxlength=40 value="${esc(u.name)}"></label><label>ტელეფონი<input type=tel id=phone maxlength=24 value="${esc(u.phone||'')}"></label><button class="go wide" onclick="editUser()">ცვლილებების შენახვა</button>`,
u.saved.filter(j=>catalog[j]).map(j=>'<button class=wide onclick="detailsPage('+j+');d.close()">'+catalog[j].title+'</button>').join('')||'<p>ჯერ არცერთი მატჩი არ შეგინახავს.</p>',
'<p>სატესტო ბარათები · თანხა არ ჩამოგეჭრება</p>'+cards()]
show('ჩემი პროფილი',`<section class="myPanel"><div class="identity"><b>${esc((u.name||'ფ')[0])}</b><div><strong>${esc(u.name)}</strong><br><small>${esc(uid)}</small></div></div>
<button class="go wide" onclick="historyView()">ჩემი ბილეთები · ${u.tickets.length}</button>
${fanStrip()}<button class="wide" onclick="fanShop()">ქულები და ციფრული ჯილდოები</button><nav>${['პროფილი','რჩეულები','ბარათები'].map((t,i)=>'<button aria-pressed="'+(i===tab)+'" onclick="profile('+i+')">'+t+'</button>').join('')}</nav>
<div class="pane">${panes[tab]}</div><footer><button onclick="passport()">პასპორტი</button><button onclick="guestHistory()">სტუმრის არქივი</button><button onclick="logOut()">გასვლა</button></footer></section>`)
}
let posterIndex=0,posterPaused=false,posterNext=0,posterStart
function posters(first){
const slides=[first,...[1,2].map(j=>{
let game=catalog[j]
return `<div class="banner fixturePoster theme${j}"><img alt="" referrerpolicy="no-referrer" src="${playerImages[2-j]}" onerror="this.hidden=true;this.parentElement.classList.add('fallback')"><div class="lead"><div class=tag>ეროვნული ლიგა · 2027</div><h1>${game.teams[0]}<br><span>${game.teams[1]}</span></h1><p>${game.date} · ${game.time}<br>${game.place}</p><button class=primary onclick="buy(${j})">ადგილის არჩევა →</button></div></div>`
})]
return `<section id="posters" aria-label="გამორჩეული მატჩები" ontouchstart="posterStart=event.touches[0].clientX" ontouchend="swipePoster(event)">${slides.map((x,i)=>'<div class="frame" '+(i===posterIndex?'':'inert')+'>'+x+'</div>').join('')}
<button class="prev" aria-label="წინა" onclick="slideTo(posterIndex-1)">‹</button><button class="next" aria-label="შემდეგი" onclick="slideTo(posterIndex+1)">›</button>
<div class="dots">${slides.map((x,i)=>'<button aria-label="სლაიდი '+(i+1)+'" aria-pressed="'+(i===posterIndex)+'" onclick="slideTo('+i+')"></button>').join('')}<button aria-label="ავტომატური გადართვა" aria-pressed="${!posterPaused}" onclick="posterPaused=!posterPaused;this.textContent=posterPaused?'▶':'Ⅱ';this.setAttribute('aria-pressed',!posterPaused)">${posterPaused?'▶':'Ⅱ'}</button></div></section>`
}
function swipePoster(e){let dx=e.changedTouches[0].clientX-posterStart;if(Math.abs(dx)>55)slideTo(posterIndex-Math.sign(dx))}
function slideTo(i){
posterIndex=(i+3)%3;posterNext=Date.now()+6500
document.querySelectorAll('#posters .frame').forEach((x,j)=>{x.toggleAttribute('inert',j!==posterIndex);document.querySelectorAll('#posters .dots button')[j].setAttribute('aria-pressed',j===posterIndex)})
}
posterPaused=matchMedia('(prefers-reduced-motion: reduce)').matches
posterNext=Date.now()+6500
setInterval(()=>{let el=$('posters');if(el&&!posterPaused&&!document.hidden&&!d.open&&shopEl.hidden&&Date.now()>posterNext&&!el.matches(':hover')&&!el.querySelector('.frame:focus-within'))slideTo(posterIndex+1)},500)

function walletKey(){return 'seaticket:practice:'+uid}
function walletRead(){
  const w=JSON.parse(localStorage.getItem(walletKey())||'{"cards":[]}')
  if(w.pending&&w.pending.keys.every(k=>u.tickets.some(t=>t.x===k&&!w.pending.old.includes(t.id)))){
    const c=w.cards.find(c=>c.id===w.pending.id)
    if(c)c.balance-=w.pending.sum
    delete w.pending;walletWrite(w)
  }
  return w
}
function walletWrite(w){localStorage.setItem(walletKey(),JSON.stringify(w))}
function plastic(c){
return `<div class="plastic p${c.skin}"><header><strong>seaticket</strong><small>DEMO · სატესტო</small></header><i></i><span>••••　••••　${c.last}</span><div class="funds">ბალანსი <b>${c.balance} ₾</b></div></div>`
}
function cards(){
if(!u)return ''
let list=walletRead().cards.filter(c=>c.active)
return '<div class="wallet">'+list.map((c,i)=>plastic(c)+'<div class="walletRow">'+(i?'<button onclick="walletChange('+i+',true)">მთავარ ბარათად არჩევა</button>':'<strong>✓ მთავარი ბარათი</strong>')+'<button onclick="walletChange('+i+',false)">მოხსნა</button></div>').join('')+(list.length?'':'<p>მიაბი პირველი ბარათი და მიიღე 200 ₾ სატესტო ბალანსი.</p>')+'<button class="go wide" onclick="pickPlastic()">＋ ბარათის მიბმა</button><small>ბარათები და ბალანსი ინახება ამ ბრაუზერში, შენს პროფილზე.</small></div>'
}
function walletChange(i,primary){
let w=walletRead(),c=w.cards.filter(x=>x.active)[i]
if(!c)return profile(2)
if(primary){w.cards=[c,...w.cards.filter(x=>x!==c)]}
else {if(!confirm('მოვხსნათ ბარათი • '+c.last+'? იგივე კოდით ბალანსს დაიბრუნებ.'))return;c.active=false}
walletWrite(w);profile(2)
}
function pickPlastic(back=false){
show('ბარათის მიბმა',`<form class="wallet" id=linkDemo autocomplete=off>
<div id=sample>${plastic({skin:0,last:'••••',balance:200})}</div>
<p>მოიფიქრე 12-ციფრიანი სატესტო კოდი ან გამოიყენე გენერატორი. არ შეიყვანო ნამდვილი ბარათის მონაცემები.</p>
<label>სატესტო კოდი<input id=demoCode type=text inputmode=numeric autocomplete=off required placeholder="1234 5678 9012"></label>
<button type=button id=generateCode>კოდის გენერირება</button>
<small>ახალი ბარათის საწყისი ბალანსია 200 ₾. ხელახლა მიბმისას ძველი ნაშთი აღდგება. ბალანსი მხოლოდ ამ ბრაუზერში ინახება.</small>
<div role=status id=walletStatus></div>
<button class="wide go">მიბმა</button><button type=button onclick="${back?'checkout()':'profile(2)'}">უკან</button></form>`)
const input=$('demoCode'),form=$('linkDemo'),status=$('walletStatus')
input.oninput=()=>{
let n=input.value.replace(/\s/g,'')
status.textContent=''
if(!/^\d{0,12}$/.test(n)){input.value='';n='';status.textContent='გამოიყენე მხოლოდ 12 სატესტო ციფრი.'}
input.value=n.match(/.{1,4}/g)?.join(' ')||''
$('sample').querySelector('span').textContent='••••　••••　'+n.slice(8).padEnd(4,'•')
}
$('generateCode').onclick=()=>{input.value=Array.from(crypto.getRandomValues(new Uint16Array(3)),x=>String(x%10000).padStart(4,'0')).join('');input.oninput()}
form.onsubmit=async e=>{
e.preventDefault()
let code=input.value.replace(/\s/g,'')
if(!/^\d{12}$/.test(code)){status.textContent='საჭიროა ზუსტად 12 ციფრი.';return}
let ownerKey=walletKey()
let id=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(ownerKey+':'+code))),b=>b.toString(16).padStart(2,'0')).join('')
if(!form.isConnected||!u||walletKey()!==ownerKey)return
let w=walletRead(),c=w.cards.find(x=>x.id===id)
if(c?.active){status.textContent='ეს ბარათი უკვე მიბმულია.';return}
if(!c&&w.cards.some(x=>x.active&&x.last===code.slice(-4))){status.textContent='ბოლო ოთხი ციფრი უკვე გამოყენებულია. აირჩიე სხვა კოდი.';return}
c=c||{id,last:code.slice(-4),balance:200,skin:w.cards.length%2}
c.active=true;w.cards=[c,...w.cards.filter(x=>x.id!==id)]
try{walletWrite(w)}catch{status.textContent='ბრაუზერში შენახვა ვერ მოხერხდა.';return}
input.value=''
back?checkout():profile(2)
}
}
function checkout(){
refresh();if(!u)return auth();if(!basket.length)return cart()
const list=walletRead().cards.filter(c=>c.active)
show('შეკვეთის გაფორმება',`<div class="wallet"><div class="walletRow"><strong>${basket.length} ბილეთი</strong><span>ჯავშანი · <b id=clock>${timer()}</b></span></div>
${basket.map(x=>'<section>'+desc(unpack(x))+'</section>').join('')}
${list.length?'<label>სატესტო ბარათი<select id=card onchange="displayPlastic()">'+list.map(c=>'<option value="'+c.id+'">•••• '+c.last+' · '+c.balance+' ₾</option>').join('')+'</select></label><div id=payPreview></div>':''}
<button onclick="pickPlastic(true)">＋ ბარათის მიბმა</button>
<label>სატესტო მიმღები<input id=recipient maxlength=32 value="DEMO-GE-001" autocomplete=off></label>
<div class="walletRow">საკომისიო <b>0 ₾</b></div><div class="walletRow">სულ <strong>${total()} ₾</strong></div>
<small>თანხა მხოლოდ სატესტო ბალანსს აკლდება. ბილეთი სტადიონზე შესასვლელად არ გამოიყენება.</small>
<div id=payStatus role=status></div><button id=confirmBuy class="wide go" disabled onclick="pay()">სატესტო გადახდა · ${total()} ₾</button><button class=wide onclick="cart()">კალათაში დაბრუნება</button></div>`)
$('confirmBuy').dataset.order=basket.join();displayPlastic()
}
function displayPlastic(){
let c=walletRead().cards.find(x=>x.active&&x.id===$('card')?.value)
if(c)$('payPreview').innerHTML=plastic(c)
$('confirmBuy').disabled=!c||c.balance<total()
$('payStatus').textContent=!c?'გადახდისთვის მიაბი სატესტო ბარათი.':c.balance<total()?'ბალანსი არასაკმარისია. გაკლია '+(total()-c.balance)+' ₾.':'გადახდის შემდეგ დაგრჩება '+(c.balance-total())+' ₾'
}
function pay(){
const btn=$('confirmBuy')
if(!btn||btn.disabled)return
let to=$('recipient').value.trim(),id=$('card').value,expected=btn.dataset.order,sum=total(),store=walletKey()
if(!to||/\d{12}/.test(to.replace(/[ -]/g,''))){$('payStatus').textContent='მიუთითე სატესტო მიმღების სახელი.';return}
btn.disabled=true;$('payStatus').textContent='გადახდა მუშავდება…'
btn.closest('.wallet').querySelectorAll('input,button,select').forEach(e=>e.disabled=true)
return exclusive(async()=>{
async function charge(){
refresh();if(!u||store!==walletKey()||!expected||expected!==basket.join()||total()!==sum)return cart()
let w=walletRead(),c=w.cards.find(x=>x.active&&x.id===id)
if(!c||c.balance<sum)return checkout()
if(w.pending){let fresh=await api('me');accept(fresh);w=walletRead()
if(!w.pending||expected!==basket.join())return cart()
if(w.pending.time>Date.now()-30000){checkout();if($('payStatus'))$('payStatus').textContent='წინა გადახდა მოწმდება. სცადე 30 წამში.';return}}
w.pending={id,sum,time:Date.now(),keys:[...basket],old:u.tickets.filter(t=>basket.includes(t.x)).map(t=>t.id)}
walletWrite(w)
let r=await api('buy',{keys:w.pending.keys,card:'Visa • 4242',to:'•'+c.last+' → '+to})
accept(r)
let latest=JSON.parse(localStorage.getItem(store))
delete latest.pending
if(r.ok)latest.cards.find(x=>x.id===id).balance-=sum
localStorage.setItem(store,JSON.stringify(latest))
if(!r.ok){alert('ჯავშანი შეიცვალა ან ვადა გავიდა. თანხა არ ჩამოჭრილა.');return cart()}
if(!shopEl.hidden)dismiss()
historyView('✓ სატესტო გადახდა · '+sum+' ₾ → '+esc(to)+'<br>•••• '+c.last+' · დარჩა '+(c.balance-sum)+' ₾')
}
return navigator.locks?navigator.locks.request(store,charge):charge()
})
}

const prizes=[
 ['✦','ლურჯი ბილეთი','ახალი დიზაინი ყველა შენი QR ბილეთისთვის',150],
 ['10','ჩემი მაისური','ტელეფონის ფონი შენი სახელით და ნომრით',200],
 ['♛','ოქროს პასპორტი','პროფილის ოქროს ჩარჩო და პერსონალური პასპორტი',350]
]
function fanStats(){
const games=new Map(),groups=new Map(),seen=new Set()
for(const t of u?.tickets||[]){
 if(!t.used||seen.has(t.id))continue
 seen.add(t.id)
 const j=unpack(t.x).m
 if(!catalog[j])continue
 games.set(j,[2,4].includes(j)?200:100)
 if(t.tx){let k=j+'-'+t.tx;groups.set(k,(groups.get(k)||0)+1)}
}
let entries=games.size?[['პირველი დასწრება',100]]:[]
for(let [j,n] of games)entries.push([catalog[j].title,n])
if([...groups.values()].some(n=>n>=3))entries.push(['ერთად ტრიბუნაზე',50])
const earned=entries.reduce((a,b)=>a+b[1],0),key='seaticket-fan-v1:'+uid
let owned=[]
try{owned=JSON.parse(localStorage.getItem(key)||'[]').filter((i,k,l)=>Number.isInteger(i)&&prizes[i]&&l.indexOf(i)===k)}catch{}
return {earned,entries,owned,key,games:games.size,balance:earned-partnerOrders().reduce((s,o)=>s+orderPoints(o),0)-owned.reduce((s,i)=>s+prizes[i][3],0)}
}
function fanStrip(){
let f=fanStats()
return `<button class="fanLink" onclick="market()"><b>✦</b><span>ქულების მაღაზია</span><strong>${u?f.balance+' ქულა':'დააგროვე ქულები'}　›</strong></button>`
}
function fanShop(tab=0,note=''){
const f=fanStats(),level=f.games>=4?'ტრიბუნის ლიდერი':f.games>=2?'ერთგული ქომაგი':'ქომაგი'
const next=prizes.find((p,i)=>!f.owned.includes(i)&&p[3]>f.balance)
const rules=`<details><summary>როგორ ვაგროვებ ქულებს?</summary><p>პირველი დასწრება +100 ბონუსი. თითო მატჩზე პირველი გამოყენებული QR ბილეთი +100, ქუთაისსა და ფოთში კი +200. ერთ მატჩზე ქულები ერთხელ გერიცხება.</p><p>ერთ შეკვეთაში იმავე მატჩის 3 გამოყენებული ბილეთი დამატებით 50 ქულას გაძლევს ერთხელ, მთელი სეზონის განმავლობაში.</p><button onclick="gatePage()">სატესტო QR-ის შემოწმება</button></details>`
const items=prizes.map(([symbol,title,desc,price],i)=>{
let has=f.owned.includes(i),missing=price-f.balance
return `<div class="prize"><div class="emblem e${i}">${symbol}</div><div><strong>${title}</strong><p>${desc}</p><button ${has?'onclick="usePrize('+i+')"':!u?'onclick="auth()"':missing>0?'disabled':'onclick="confirmPrize('+i+')"'}>${has?['ბილეთები','ფონის შექმნა','პასპორტი'][i]:!u?'შესვლა · '+price+' ქულა':missing>0?price+' ქულა · გაკლია '+missing:price+' ქულა · გაცვლა'}</button></div></div>`
}).join('')
const rows=[...f.entries,...partnerOrders().map(o=>[goods[o.i][0],-orderPoints(o)]),...f.owned.map(i=>[prizes[i][1],-prizes[i][3]])].map(([name,n])=>'<div class="pointRow"><span>'+esc(name)+'</span><b>'+(n>0?'+':'')+n+'</b></div>').join('')
show('ერთგულების მაღაზია',`<div class="fans"><div class="fanHero ${f.owned.includes(2)?'gold':''}"><span>SEATICKET　/　2027</span><strong>${f.balance} ქულა</strong><div>${level} · ${f.games} მატჩი</div>${next?'<progress value="'+f.balance+'" max="'+next[3]+'"></progress><small>'+next[0]+' · კიდევ '+(next[3]-f.balance)+' ქულა</small>':''}</div>
${note?'<p role=status>'+esc(note)+'</p>':''}
<button class="marketOpen" onclick="market()">⚽　პარტნიორი მაღაზიები　›<small>ბურთები · მაისურები · აქსესუარები</small></button>${rules}<div class="fanTabs"><button aria-pressed="${!tab}" onclick="fanShop()">ჯილდოები</button><button aria-pressed="${!!tab}" onclick="fanShop(1)">ქულების ისტორია</button></div>
${tab?rows||'<p>პირველი დასწრების შემდეგ ქულები აქ გამოჩნდება.</p>':items}
<small>სატესტო სეზონი · გაცვლილი ჯილდოები ინახება ამ ბრაუზერში. ქულები ფულზე არ იცვლება.</small></div>`)
}
function confirmPrize(i){
let p=prizes[i],f=fanStats()
if(!u||!p||f.owned.includes(i)||f.balance<p[3])return fanShop()
show(p[1],`<div class="fans"><div class="emblem e${i}">${p[0]}</div><p>${p[2]}</p><p>დაიხარჯება ${p[3]} ქულა. დაგრჩება ${f.balance-p[3]} ქულა.</p><button class="go wide" id=redeem>გაცვლის დადასტურება</button><button class=wide onclick="fanShop()">გაუქმება</button></div>`)
$('redeem').onclick=async e=>{
e.currentTarget.disabled=true
const run=()=>{
let current=fanStats()
if(!u||current.key!==f.key||current.balance<p[3]||current.owned.includes(i))return fanShop()
try{localStorage.setItem(f.key,JSON.stringify([...current.owned,i]))}catch{return fanShop(0,'შენახვა ვერ მოხერხდა. ქულები არ დახარჯულა.')}
fanShop(0,'✓ '+p[1]+' მიღებულია')
}
return navigator.locks?navigator.locks.request(f.key,run):run()
}
}
function usePrize(i){
if(!u||!fanStats().owned.includes(i))return fanShop()
if(i===0)return historyView()
if(i===2)return passport()
show('ჩემი მაისური',`<div class="fans"><canvas id=shirt width=1080 height=1920></canvas><label>სახელი<input id=fanName maxlength=16 value="${esc(u.name||'ქომაგი')}"></label><label>ნომერი<input id=fanNumber type=number min=1 max=99 value=10></label><label>კლუბი<select id=fanClub>${clubs.map((x,j)=>'<option value="'+j+'">'+esc(x)+'</option>').join('')}</select></label><button class="go wide" id=fanDownload>ფონის ჩამოტვირთვა · PNG</button><button onclick="fanShop()">← მაღაზია</button></div>`)
let canvas=$('shirt'),ctx=canvas.getContext('2d')
function draw(){
let j=+$('fanClub').value,g=ctx.createLinearGradient(0,0,850,1920)
g.addColorStop(0,'#091325');g.addColorStop(.56,colors[j]);g.addColorStop(1,'#071022')
ctx.fillStyle=g;ctx.fillRect(0,0,1080,1920)
ctx.fillStyle='#ffffff0e';for(let x=0;x<1080;x+=120)ctx.fillRect(x,0,60,1920)
ctx.fillStyle='#ffffff';ctx.textAlign='center'
for(let [size,y,t] of [[48,460,clubs[j]],[88,750,$('fanName').value.toUpperCase()],[490,1210,Math.min(99,Math.max(1,Math.floor(+$('fanNumber').value)||1))],[40,1650,'SEATICKET    /    2027']]){
ctx.font='900 '+size+'px Arial, sans-serif';ctx.fillText(t,540,y,940)
}
}
canvas.parentNode.oninput=draw;draw()
$('fanDownload').onclick=()=>{let a=document.createElement('a');a.href=canvas.toDataURL();a.download='seaticket-2027.png';a.click()}
}
function demoAttendance(id){
const ticket=u?.tickets.find(t=>t.id===id&&!t.used)
if(!ticket)return historyView()
gateId=unpack(ticket.x).m;validate();$('code').value=id
}

const partners=['გოლ სპორტი','ტრიბუნა','მეკარის კუთხე']
const pointsPerGel=40
const legacyPrices=[200,300,150,250,150,350,100,200]
function orderPoints(o){return Number.isSafeInteger(o.points)&&o.points>0?o.points:legacyPrices[o.i]}
const goods=[
 ['ბურთი • Match 05',104,0,'4 5','#1962dc','ბურთები'],
 ['სათამაშო მაისური',99,1,'XS S M L XL XXL','#1557ba','ეკიპირება'],
 ['ქომაგის შარფი',30,1,'','#cb2e44','აქსესუარები'],
 ['მეკარის ხელთათმანები',70,2,'6 7 8 9 10 11','#0f8064','ეკიპირება'],
 ['სავარჯიშო ბურთი',100,0,'3 4 5','#df5325','ბურთები'],
 ['რეტრო მაისური',90,1,'S M L XL XXL','#bb263c','ეკიპირება'],
 ['სპორტული ბოთლი',15,0,'800მლ','#147c91','აქსესუარები'],
 ['სავარჯიშო ჩანთა',26,2,'','#293c66','აქსესუარები']
].map(([name,gel,...fields])=>[name,gel*pointsPerGel,...fields])
function goodsArt(i){
const color=goods[i][4],ball=[0,4].includes(i),shirt=[1,5].includes(i)
let path=ball?`<circle cx="90" cy="65" r="51" fill="white" stroke="#c3d1df"/><g fill="${color}">${[0,72,144,216,288].map(r=>'<g transform="rotate('+r+' 90 65)"><path d="M90 65V23M68 36L90 22 112 36" fill="none" stroke="#b1bfcd" stroke-width="2"/><path d="M73 17Q90 11 107 17L105 26 90 33 75 26Z"/></g>').join('')}<path d="M90 44 110 59 102 82H78L70 59Z"/></g><circle cx="90" cy="65" r="51" fill="url(#shade${i})"/>`:
shirt?`<path d="M69 14L43 23 20 56 47 70 56 56 54 116Q90 121 126 116L124 56 133 70 160 56 137 23 111 14Z"/><path fill="#091b3b" opacity=".4" d="M54 116L56 56 65 114M126 116L124 56 115 114"/><path fill="none" stroke="white" stroke-width="5" d="M70 15Q90 42 110 15M23 52L48 65M157 52L132 65"/><text x="90" y="87" text-anchor="middle" font-size="42" font-weight="900" fill="white">${i===1?10:7}</text>`:
i===2?'<g transform="rotate(-18 90 65)"><path d="M24 40H155V80H24Z"/><path stroke="white" stroke-width="4" d="M26 45H154M26 75H154M41 40V80M138 40V80"/><text fill="white" x="90" y="65" text-anchor="middle" font-size="14" font-weight="bold">SEATICKET</text><path stroke="currentColor" stroke-width="3" stroke-dasharray="3 3" d="M17 40V80M162 40V80"/></g>':
i===3?[0,1].map(j=>'<g transform="'+(j?'translate(180 0) scale(-1 1)':'')+' rotate(-12 55 65)"><path d="M34 108V87L25 62V37Q31 30 36 36V55 25Q42 18 47 25V51 19Q54 12 59 19V52 26Q65 18 71 26V63L79 49Q92 44 87 60L72 87V108Z"/><path stroke="white" stroke-width="5" d="M35 91H72M40 58L53 69 67 58"/></g>').join(''):
i===6?'<rect x="66" y="28" width="48" height="89" rx="12"/><path d="M69 29V19H83V12H97V19H111V29" fill="#1a2b44"/><path d="M67 61H113M67 71H113" stroke="#fff" stroke-width="4"/>':
'<path d="M65 58V35Q90 9 115 35V58" stroke="#203047" stroke-width="8" fill="none"/><rect x="25" y="45" width="130" height="61" rx="17"/><path d="M52 46V106M128 46V106M27 65H153" stroke="#aabbcc" stroke-width="4"/>'
return `<svg aria-hidden="true" viewBox="0 0 180 135" fill="${color}" style="color:${color}"><defs><radialGradient id="shade${i}" cx=".33" cy=".26" r=".8"><stop stop-color="white" stop-opacity=".35"/><stop offset=".66" stop-color="white" stop-opacity="0"/><stop offset="1" stop-color="#071c3c" stop-opacity=".3"/></radialGradient></defs><ellipse cx="90" cy="119" rx="49" ry="6" fill="#153265" opacity=".11"/>${path}</svg>`
}
function partnerOrders(){
if(!u)return []
try{return JSON.parse(localStorage.getItem('partner-v1:'+uid)||'[]').filter(o=>goods[o.i]&&Number.isInteger(o.i))}catch{return []}
}
function market(category='ყველა',shop=-1){
const f=fanStats(),orders=partnerOrders()
const menu=['ყველა','ბურთები','ეკიპირება','აქსესუარები']
show('პარტნიორი მაღაზიები',`<div class="market"><div class="storeHead"><strong>✦ ${f.balance} ქულა</strong><button onclick="orderList()">ჩემი შეკვეთები · ${orders.length}</button></div>
<small>10 ₾ = 400 ქულა · ფასები მსგავსი ნივთების საცალო ღირებულებითაა გამოთვლილი. პარტნიორები პირობითია. ნივთები რეალურად არ გაიცემა.</small>
<select aria-label="პარტნიორი მაღაზია" id=partnerFilter><option value="-1">ყველა მაღაზია</option>${partners.map((x,j)=>'<option value="'+j+'" '+(shop===j?'selected':'')+'>'+x+'</option>').join('')}</select>
<div class="cats">${menu.map((x,j)=>'<button data-filter="'+j+'" aria-pressed="'+(category===x)+'">'+x+'</button>').join('')}</div>
<div class="products">${goods.map(([name,cost,v,size,col,cat],i)=>{
if((category!=='ყველა'&&cat!==category)||(shop!==-1&&shop!==v))return ''
let taken=orders.some(o=>o.i===i)
return `<div class="product">${goodsArt(i)}<small>${partners[v]}</small><strong>${name}</strong><b>✦ ${cost} ქულა</b><button onclick="${taken?'orderList()':'itemPage('+i+')'}">${taken?'შეძენილია':!u?'შესვლა':f.balance>=cost?'არჩევა':'გაკლია '+(cost-f.balance)+' ქულა'}</button></div>`
}).join('')||'<p>ამ კატეგორიაში ნივთი არ არის.</p>'}</div><button onclick="fanShop()">← ქულები და ციფრული ჯილდოები</button></div>`)
$('partnerFilter').onchange=e=>market(category,+e.target.value)
content.querySelectorAll('[data-filter]').forEach(b=>b.onclick=()=>market(menu[b.dataset.filter],shop))
}
function itemPage(i){
if(!u)return auth()
let [name,cost,v,size]=goods[i],f=fanStats()
show(name,`<div class="market single">${goodsArt(i)}<strong>${partners[v]} · ${cost} ქულა</strong>
${size?'<label>აირჩიე '+(i===6?'მოცულობა':'ზომა')+'<select id=variant><option value="">არჩევა</option>'+size.split(' ').map(x=>'<option>'+x+'</option>').join('')+'</select></label>':''}
<p>${cost>f.balance?'გაკლია '+(cost-f.balance)+' ქულა':'შეძენის შემდეგ დაგრჩება '+(f.balance-cost)+' ქულა'}</p>
<small>სატესტო ვაუჩერი · ერთ პროფილზე თითო ნივთი ერთხელ. რეალური გატანა და მიწოდება არ მოქმედებს. შეკვეთა ამ ბრაუზერში ინახება.</small><div role=status id=itemMsg></div>
<button class="go wide" id=orderItem ${cost>f.balance?'disabled':''}>შეძენა · ${cost} ქულა</button><button onclick="market()">უკან</button></div>`)
$('orderItem').onclick=async e=>{
let variant=$('variant')?.value||'',msg=$('itemMsg')
if(size&&!size.split(' ').includes(variant)){msg.textContent='ჯერ აირჩიე ვარიანტი';return}
e.currentTarget.disabled=true
const run=()=>{
if(!u||fanStats().key!==f.key)return auth()
let orders=partnerOrders()
if(orders.some(o=>o.i===i))return orderList()
if(fanStats().balance<cost)return itemPage(i)
const o={i,variant,points:cost,code:'ST-'+crypto.randomUUID().slice(0,8).toUpperCase(),date:new Date().toLocaleDateString('ka-GE')}
try{localStorage.setItem('partner-v1:'+uid,JSON.stringify([o,...orders]))}catch{msg.textContent='ვერ შეინახა. ქულები არ დახარჯულა.';return}
orderList(true)
}
return navigator.locks?navigator.locks.request(f.key,run):run()
}
}
function orderList(done=false){
if(!u)return auth()
show(done?'✓ შეკვეთა მიღებულია':'ჩემი შეკვეთები',`<div class="market"><strong>დარჩა ${fanStats().balance} ქულა</strong>${partnerOrders().map(o=>`<div class="voucher"><small>DEMO · ${partners[goods[o.i][2]]} · ${esc(o.date)}</small><strong>${goods[o.i][0]} ${esc(o.variant)}</strong><span>${orderPoints(o)} ქულა</span><b>${esc(o.code)}</b><small>სატესტო ვაუჩერი · ნივთი არ გაიცემა</small></div>`).join('')||'<p>ჯერ არაფერი შეგიძენია.</p>'}<button class="go wide" onclick="market()">მაღაზიაში დაბრუნება</button></div>`)
}
