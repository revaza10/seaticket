const service=window.supabase?.createClient('https://teujuxvhmdiffluxmfca.supabase.co','sb_publishable_SVTcG5ajHA4BaXi1a8TxLg_LjilSFUo',{auth:{storageKey:'seaticket-session-v2'}})
let signed=false,ready=false,refreshing=false,resetFlow=location.hash.includes('type=recovery'),invitation=new URLSearchParams(location.search).get('invite')
const originPage='https://revaza10.github.io/seaticket/'
function tip(text){$('demoNotice').textContent=text}
function authForm(mode='login'){
let reg=mode==='register',forgot=mode==='forgot',reset=mode==='reset'
let title=reg?'რეგისტრაცია':forgot?'პაროლის აღდგენა':reset?'ახალი პაროლი':'შესვლა'
show(title,'<form id="loginForm">'+(reset?'':'<label>ელფოსტა<input name=email type=email autocomplete=email required maxlength=200></label>')+(forgot?'':'<label>პაროლი<input name=password type=password autocomplete="'+(reg||reset?'new-password':'current-password')+'" minlength=8 required placeholder="მინიმუმ 8 სიმბოლო"></label><label class=eye><input type=checkbox onchange="this.form.elements.password.type=this.checked?\'text\':\'password\'"> პაროლის ჩვენება</label>')+'<p id=message role=status></p><button class="go wide">'+title+'</button></form>'+(reset?'':'<div class=loginLinks><button onclick="authForm(\''+(reg||forgot?'login':'register')+'\')">'+(reg||forgot?'შესვლა':'ანგარიშის შექმნა')+'</button><button onclick="authForm(\'forgot\')">დამავიწყდა პაროლი</button></div><p>სატესტო სერვისი · ბილეთი სტადიონზე შესვლის უფლებას არ იძლევა.</p>'))
$('loginForm').onsubmit=async e=>{
e.preventDefault()
let f=e.currentTarget,btn=f.querySelector('button'),msg=$('message'),email=f.elements.email?.value.trim(),password=f.elements.password?.value
btn.disabled=true;msg.textContent='დაელოდე…'
try{
let {data,error}=await (reset?service.auth.updateUser({password}):forgot?service.auth.resetPasswordForEmail(email,{redirectTo:originPage}):reg?service.auth.signUp({email,password,options:{emailRedirectTo:originPage}}):service.auth.signInWithPassword({email,password}))
if(error){msg.textContent=error.status===429?'ცოტა ხანში სცადე ხელახლა':error.code==='email_not_confirmed'?'დაადასტურე ელფოსტა':mode==='login'?'შეამოწმე ელფოსტა და პაროლი':'მოთხოვნა ვერ შესრულდა. შეამოწმე მონაცემები და სცადე ხელახლა.';return}
if(forgot||reg&&!data.session){msg.textContent='შეამოწმე ელფოსტა და სპამის საქაღალდე. წერილის მიღების შემთხვევაში გახსენი ბმული.';return}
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
show('გულშემატკივრის პასპორტი','<p>სატესტო QR-ით აღრიცხული დასწრება</p><h2>'+games.size+' მატჩი · '+new Set(venues).size+' სტადიონი</h2>'+catalog.map((v,i)=>'<section>'+(games.has(i)?'✓ ':'○ ')+v.place+'</section>').join('')+'<p>შენახული მატჩები · '+u.saved.length+'</p><button class=go onclick="historyView()">ჩემი ბილეთები</button>')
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
try{let r=await seatRequest('me');if(!!r.user!==!!u||r.user?.id!==u?.id||!shopEl.hidden||JSON.stringify(r.user?.tickets)!==JSON.stringify(u?.tickets)){if(!d.open)accept(r)}}catch{tip('კავშირი გაწყდა · ადგილები შეიძლება შეიცვალოს')}finally{refreshing=false}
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
