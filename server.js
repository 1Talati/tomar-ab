const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto'),{WebSocketServer}=require('ws');
const rnd=n=>Math.random()*n|0,shuf=a=>{for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const C={madi:['مادی‌سالار','🌊','یک بار، وقتی میراب هستی، فرمان سرجوی را وتو کن.'],kad:['کدخدا','🏘️','اگر اهل انباشت باشی و پس از ۴ فرمان انباشت سرجوی شوی، جناحت برنده است.'],qas:['قاصد','🐎','یک بار، کارت اقبال (کارت بالای دسته) را عوض کن.'],div:['نماینده دیوان','📜','اگر پس از ۸ فرمان میراب شوی، جناحت برنده است.'],kesh:['کشاورز','🌾','قدرت ویژه ندارد؛ سلاحت زبان توست.'],baz:['معتمد بازار','⚖️','یک بار، کارت حذف‌شده سرجوی را ببین و اعلام کن.']};
const chars=n=>['madi','kad','qas','div','kesh','baz','kesh','baz'].slice(0,n),NB={5:2,6:2,7:3,8:3},nm=c=>c=='T'?'طومار':'انباشت',BOTS=['رستم','گلناز','اصغر','پروین','بهرام','ترنج','نصرالله','ماهرخ'];

let S=null; // room being processed (all rule calls are synchronous)
/* ---------- rules (run by host only) ---------- */
const P=i=>S.players[i],say=t=>{S.log.unshift(t);S.log.length=Math.min(S.log.length,30)},go=p=>{S.phase=p;S.step++},fx=t=>{S.fx=[t,(S.fx?S.fx[1]:0)+1]};
function start(n){const hum=S.players,free=chars(n);hum.forEach(p=>{const k=free.indexOf(p.c);p.c=k<0?null:free.splice(k,1)[0]});shuf(free);hum.forEach(p=>p.c=p.c||free.pop());const names=shuf([...BOTS]);while(hum.length<n)hum.push({id:'b'+hum.length,name:names.pop(),c:free.pop(),bot:1});
const f=shuf([...Array(n)].map((_,i)=>i<NB[n]?'A':'T'));shuf(hum).forEach((p,i)=>p.f=f[i]);
Object.assign(S,{deck:shuf([...'TTTTTTAAAAAAAAAAA']),disc:[],hand:[],T:0,A:0,water:2,rej:0,dis:0,used:{},peek:{},dropped:null,mi:rnd(n),sj:null,last:null,votes:{},sus:Array(n).fill(0),log:[]});say('مجلس آب آغاز شد.');go('nom')}
function draw(){if(!S.deck.length){S.deck=shuf(S.disc);S.disc=[]}return S.deck.shift()}
function win(f,why){S.win=f;S.why=why;go('end');fx('اهل '+nm(f)+' پیروز شدند')}
function next(){S.last=S.sj;S.sj=null;S.mi=(S.mi+1)%S.players.length;S.votes={};go('nom')}
function enact(c){S[c]++;S.water=Math.max(0,S.water+(c=='T'?1:-1));if(c=='A'){S.sus[S.mi]+=2;if(S.sj!=null)S.sus[S.sj]+=2}else if(S.sj!=null){S.sus[S.mi]--;S.sus[S.sj]--}
say('فرمان '+nm(c)+' جاری شد.');fx('فرمان '+nm(c)+' 💧');
if(S.T>=5)win('T','۵ فرمان طومار تصویب شد.');else if(S.water>=5)win('T','آب رود به ۵ رسید.');else if(S.A>=6)win('A','۶ فرمان انباشت تصویب شد.');else return 1}
function tally(){const n=S.players.length,y=Object.values(S.votes).filter(v=>v).length;say('مُهرها: '+y+' موافق، '+(n-y)+' مخالف');
if(y*2>n){S.rej=0;const s=P(S.sj),m=P(S.mi);
if(s.c=='kad'&&s.f=='A'&&S.A>=4)return win('A','کدخدای اهل انباشت سرجوی شد.');
if(m.c=='div'&&S.T+S.A>=8)return win(m.f,'نماینده دیوان پس از ۸ فرمان میراب شد.');
S.hand=[draw(),draw(),draw()];fx('مُهر شد ✅');go('mirab')}
else{fx('رد فرمان ❌');if(++S.rej>=3){S.rej=0;if(++S.dis>=2)return win('A','اعتماد آبادی‌ها برای بار دوم فرو ریخت.');say('فتنه آب! کارت اقبال رو شد.');S.sj=null;if(!enact(draw()))return}next()}}
const eligible=i=>i!=S.mi&&i!=S.last;
function apply(i,m){const p=S.phase,c=P(i).c;
if(m.k=='say'){say(P(i).name+': '+String(m.v).slice(0,80));return}
if(m.k=='qas'&&c=='qas'&&!S.used[i]&&(p=='nom'||p=='vote')){S.used[i]=1;draw&&!S.deck.length&&(S.deck=shuf(S.disc),S.disc=[]);S.deck.push(S.deck.shift());say('قاصد کارت اقبال را عوض کرد.')}
else if(m.k=='peek'&&c=='baz'&&!S.used[i]&&S.dropped){S.used[i]=1;S.peek={[i]:S.dropped}}
else if(m.k=='tell'&&S.peek[i]){say('معتمد بازار: سرجوی یک فرمان '+nm(S.peek[i])+' را حذف کرد!');S.peek={}}
else if(m.step!==S.step)return;
else if(p=='nom'&&m.k=='nom'&&i==S.mi&&P(m.v)&&eligible(m.v)){S.sj=m.v;S.votes={};say(P(i).name+'، '+P(m.v).name+' را نامزد سرجویی کرد.');go('vote')}
else if(p=='vote'&&m.k=='vote'&&!(i in S.votes)){S.votes[i]=m.v?1:0;if(Object.keys(S.votes).length==S.players.length)tally()}
else if(p=='mirab'&&m.k=='drop'&&i==S.mi&&S.hand[m.v]){S.disc.push(...S.hand.splice(m.v,1));go('sarjou')}
else if(p=='sarjou'&&m.k=='keep'&&i==S.sj&&S.hand[m.v]){S.keep=S.hand.splice(m.v,1)[0];S.dropped=S.hand[0];S.disc.push(S.hand.pop());S.peek={};
if(P(S.mi).c=='madi'&&!S.used[S.mi])go('veto');else if(enact(S.keep))next()}
else if(p=='veto'&&m.k=='veto'&&i==S.mi){if(m.v){S.used[i]=1;S.disc.push(S.keep);say('مادی‌سالار فرمان را وتو کرد!');fx('وتو 🚫');next()}else if(enact(S.keep))next()}}
function bot(){const p=S.phase,act=(i,k,v)=>apply(i,{k,v,step:S.step});
const like=(i,j)=>(P(i).f=='A'?(P(j).f=='A'?6:0):-S.sus[j])+Math.random()*2;
if(p=='vote'){const i=S.players.findIndex((x,i)=>x.bot&&!(i in S.votes));if(i>=0){const f=P(i).f,v=S.rej==2&&f=='T'||(like(i,S.sj)+like(i,S.mi))/2>(f=='A'?1.5:-.3)||Math.random()<.2;act(i,'vote',v)}return i>=0}
const a=p=='sarjou'?S.sj:S.mi;if(p=='end'||p=='lobby'||!P(a).bot)return;const f=P(a).f,bad=f=='T'?'A':'T';
if(p=='nom'){const o=S.players.map((_,j)=>j).filter(eligible).sort((x,y)=>like(a,y)-like(a,x));act(a,'nom',o[0])}
if(p=='mirab')act(a,'drop',Math.max(0,S.hand.indexOf(bad)));
if(p=='sarjou')act(a,'keep',Math.max(0,S.hand.indexOf(f)));
if(p=='veto')act(a,'veto',S.keep==bad);return 1}


/* ---------- server ---------- */
const rooms=new Map(),page=path.join(__dirname,'public','index.html');
const server=http.createServer((q,r)=>{r.writeHead(200,{'content-type':'text/html; charset=utf-8'});fs.createReadStream(page).pipe(r)});
const wss=new WebSocketServer({server,maxPayload:2000});
const tx=(ws,o)=>ws.readyState==1&&ws.send(JSON.stringify(o));
// each player only receives what they are allowed to see
function view(R,id){const s=R.S,i=s.players.findIndex(p=>p.id==id),u=s.players[i],end=s.phase=='end',ph=s.phase;
const v={phase:ph,step:s.step,n:s.n,log:s.log,fx:s.fx,T:s.T,A:s.A,water:s.water,rej:s.rej,dis:s.dis,mi:s.mi,sj:s.sj,last:s.last,win:s.win,why:s.why,dropped:!!s.dropped,
players:s.players.map((p,j)=>({id:j==i?id:'',name:p.name,c:p.c,f:end||j==i||(u&&u.f=='A'&&p.f=='A')?p.f:null})),
used:s.used&&{[i]:s.used[i]},peek:s.peek&&s.peek[i]?{[i]:s.peek[i]}:{},votes:Object.fromEntries(Object.keys(s.votes||{}).map(k=>[k,0]))};
if((ph=='mirab'&&i==s.mi)||(ph=='sarjou'&&i==s.sj))v.hand=s.hand;if(ph=='veto'&&i==s.mi)v.keep=s.keep;return v}
function broadcast(R){for(const[id,ws]of R.socks)tx(ws,{t:'state',code:R.code,host:id==R.host,S:view(R,id)})}
function leave(ws){const R=ws.room;ws.room=null;if(!R||R.socks.get(ws.pid)!=ws)return;R.socks.delete(ws.pid);R.seen=Date.now();
const s=R.S,p=s.players.find(p=>p.id==ws.pid);if(!p)return;
if(s.phase=='lobby'){s.players=s.players.filter(x=>x!=p);if(R.host==ws.pid&&s.players[0])R.host=s.players[0].id;broadcast(R)}else p.gone=Date.now()}
wss.on('connection',ws=>{ws.alive=true;ws.on('pong',()=>ws.alive=true);ws.on('close',()=>leave(ws));
ws.on('message',buf=>{try{const m=JSON.parse(buf);if(typeof m.token!='string'||m.token.length<16)return;
const name=String(m.name||'میهمان').slice(0,14),c=Object.hasOwn(C,m.c)?m.c:null;
if(m.t=='create'){leave(ws);if(rooms.size>=200)return;let code;do code=String(crypto.randomInt(1000,10000));while(rooms.has(code));
let n=[5,6,7,8].includes(m.n)?m.n:5;if(c=='baz'&&n<6)n=6;
const R={code,host:m.token,socks:new Map([[m.token,ws]]),S:{phase:'lobby',step:0,n,log:[],players:[{id:m.token,name,c}]},seen:Date.now()};
rooms.set(code,R);ws.room=R;ws.pid=m.token;S=R.S;if(m.solo)start(n);return broadcast(R)}
if(m.t=='join'){leave(ws);const R=rooms.get(String(m.code));if(!R)return tx(ws,{t:'err',msg:'اتاقی با این کد پیدا نشد',home:1});
const s=R.S;let p=s.players.find(p=>p.id==m.token);
if(!p){if(s.phase!='lobby'||s.players.length>=s.n)return tx(ws,{t:'err',msg:'مجلس پر است یا شروع شده',home:1});
const taken=c&&c!='kesh'&&c!='baz'&&s.players.some(x=>x.c==c);s.players.push(p={id:m.token,name,c:taken?null:c})}
if(p.gone!==undefined){delete p.gone;p.bot=0}R.socks.set(m.token,ws);ws.room=R;ws.pid=m.token;return broadcast(R)}
const R=ws.room;if(!R)return;S=R.S;
if(m.t=='leave')return leave(ws);
if(m.t=='start'&&ws.pid==R.host&&S.phase=='lobby')start(S.n);
else if(m.t=='move'&&S.phase!='lobby'){const i=S.players.findIndex(p=>p.id==ws.pid);if(i<0)return;
if(m.k=='say'){const now=Date.now();if(now-(ws.said||0)<1000)return;ws.said=now}
apply(i,{k:m.k,v:m.k=='say'?m.v:Number(m.v),step:m.step})}else return;
broadcast(R)}catch(e){console.error(e)}})});
// bots move; a player absent for 45s is replaced by a bot until they return
setInterval(()=>{for(const[code,R]of rooms){if(!R.socks.size){if(Date.now()-R.seen>18e5)rooms.delete(code);continue}S=R.S;if(S.phase=='lobby')continue;
for(const p of S.players)if(p.gone&&Date.now()-p.gone>45000)p.bot=1;if(bot())broadcast(R)}},+process.env.TICK||1100);
setInterval(()=>wss.clients.forEach(w=>{if(!w.alive)return w.terminate();w.alive=false;w.ping()}),30000);
server.listen(process.env.PORT||3000,()=>console.log('http://localhost:'+(process.env.PORT||3000)));
