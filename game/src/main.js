const cv=document.getElementById('c'),x=cv.getContext('2d');
let AC;function beep(f,d=.15,t='sine',v=.15){try{AC=AC||new AudioContext();let o=AC.createOscillator(),g=AC.createGain();o.type=t;o.frequency.value=f;g.gain.setValueAtTime(v,AC.currentTime);g.gain.exponentialRampToValueAtTime(.001,AC.currentTime+d);o.connect(g).connect(AC.destination);o.start();o.stop(AC.currentTime+d)}catch(e){}}
function drum(){beep(90,.25,'sine',.4);beep(180,.1,'triangle',.2)}
const CARDS=[
{name:'花旦',en:'Huadan',cost:2,atk:3,hp:4,icon:'🌸',type:'Role',desc:'Lead female role'},
{name:'小生',en:'Xiaosheng',cost:2,atk:2,hp:5,icon:'🎭',type:'Role',desc:'Young scholar'},
{name:'老生',en:'Laosheng',cost:3,atk:4,hp:6,icon:'🧔',type:'Role',desc:'Elder statesman'},
{name:'丑角',en:'Chou',cost:1,atk:2,hp:2,icon:'🤡',type:'Role',desc:'Comic relief'},
{name:'花鼓',en:'Flower Drum',cost:1,atk:0,hp:0,icon:'🥁',type:'Instrument',desc:'Deal 2 damage',spell:2},
{name:'锣鼓经',en:'Gong Beat',cost:2,atk:0,hp:0,icon:'🔔',type:'Instrument',desc:'Deal 3 damage',spell:3},
{name:'二胡',en:'Erhu',cost:2,atk:0,hp:0,icon:'🎻',type:'Instrument',desc:'Heal 4',heal:4},
{name:'唱腔·慢板',en:'Slow Aria',cost:3,atk:0,hp:0,icon:'🎤',type:'Aria',desc:'Deal 4, draw 1',spell:4,draw:1},
{name:'唱腔·快板',en:'Fast Aria',cost:1,atk:0,hp:0,icon:'⚡',type:'Aria',desc:'Draw 2',draw:2},
{name:'水袖',en:'Water Sleeves',cost:2,atk:3,hp:3,icon:'💃',type:'Role',desc:'Graceful dancer'},
{name:'净角',en:'Jing',cost:4,atk:6,hp:6,icon:'👹',type:'Role',desc:'Painted face hero'},
{name:'大苏山茶',en:'Dasushan Tea',cost:1,atk:0,hp:0,icon:'🍵',type:'Item',desc:'Heal 3 draw1',heal:3,draw:1},
];
let state='title',level=1,php=30,ehp=24,mana=3,maxMana=3,hand=[],ehand=[],board=[],eboard=[],deck=[],edeck=[],msg='',turn=1,score=0;
function shuffle(a){for(let i=a.length-1;i>0;i--){let j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a}
function makeDeck(){let d=[];CARDS.forEach(c=>{d.push({...c});d.push({...c})});return shuffle(d)}
function start(lv){level=lv;php=30;ehp=16+lv*5;maxMana=3;mana=3;turn=1;deck=makeDeck();edeck=makeDeck();hand=deck.splice(0,4);ehand=edeck.splice(0,4);board=[];eboard=[];state='play';msg='Your turn — click a card, then End Turn';drum()}
function draw(n){for(let i=0;i<n&&deck.length;i++)hand.push(deck.pop())}
function playCard(i){let c=hand[i];if(!c||c.cost>mana){msg='Not enough mana!';beep(160,.2,'square');return}
 mana-=c.cost;hand.splice(i,1);drum();
 if(c.spell){ehp-=c.spell;msg=c.name+' deals '+c.spell+'!';beep(600,.2)}
 if(c.heal){php=Math.min(30,php+c.heal);msg='Heal '+c.heal;beep(880,.3)}
 if(c.draw)draw(c.draw);
 if(c.atk||c.hp){board.push({...c,curHp:c.hp});msg=c.name+' takes the stage!'}
 score+=c.cost*10;checkEnd()}
function attack(){ // board attacks enemy board/hero
 board.forEach(c=>{if(eboard.length){let t=eboard[0];t.curHp-=c.atk;msg=c.name+' hits '+t.name;if(t.curHp<=0)eboard.shift()}else ehp-=c.atk});
}
function enemyTurn(){let em=Math.min(10,2+turn);
 ehand.sort((a,b)=>b.cost-a.cost);
 for(let i=ehand.length-1;i>=0;i--){let c=ehand[i];if(c.cost<=em){em-=c.cost;ehand.splice(i,1);
  if(c.spell)php-=c.spell; if(c.heal)ehp+=c.heal;
  if(c.atk||c.hp)eboard.push({...c,curHp:c.hp});}}
 eboard.forEach(c=>{if(board.length){let t=board[0];t.curHp-=c.atk;if(t.curHp<=0)board.shift()}else php-=c.atk});
 if(edeck.length)ehand.push(edeck.pop());
 turn++;maxMana=Math.min(10,maxMana+1);mana=maxMana;draw(1);msg='Your turn '+turn;beep(440,.15);checkEnd()}
function endTurn(){attack();if(checkEnd())return;setTimeout(enemyTurn,600);msg='Enemy troupe performs...'}
function checkEnd(){if(ehp<=0){state=level>=3?'win':'levelwin';score+=500;beep(1046,.5);return true}
 if(php<=0){state='lose';beep(120,.6,'sawtooth');return true}return false}
function rr(a,b,w,h,r){x.beginPath();x.roundRect(a,b,w,h,r);x.fill()}
function card(c,px,py,face=true){x.fillStyle=face?'#fff8e7':'#7a1f2b';rr(px,py,120,150,12);x.strokeStyle='#d4a017';x.lineWidth=3;x.stroke();
 if(!face){x.font='60px serif';x.fillText('🥁',px+30,py+90);return}
 x.fillStyle='#7a1f2b';x.font='bold 22px serif';x.fillText(c.name,px+10,py+30);
 x.font='13px serif';x.fillStyle='#555';x.fillText(c.en+' · '+c.type,px+10,py+50);
 x.font='52px serif';x.fillText(c.icon,px+34,py+95);
 x.font='12px serif';x.fillStyle='#333';x.fillText(c.desc,px+10,py+118);
 x.fillStyle='#2563eb';x.beginPath();x.arc(px+18,py+134,14,0,7);x.fill();x.fillStyle='#fff';x.font='bold 16px serif';x.fillText(c.cost,px+13,py+140);
 if(c.atk||c.hp){x.fillStyle='#b91c1c';x.font='bold 18px serif';x.fillText('⚔'+c.atk+' ❤'+(c.curHp??c.hp),px+50,py+140)}}
function drawAll(){let g=x.createLinearGradient(0,0,0,800);g.addColorStop(0,'#2b0f1a');g.addColorStop(1,'#5c1a2e');x.fillStyle=g;x.fillRect(0,0,1280,800);
 // lanterns
 for(let i=0;i<8;i++){x.fillStyle=i%2?'#e11d48':'#f59e0b';x.beginPath();x.ellipse(80+i*160,50,28,36,0,0,7);x.fill();x.fillStyle='#fff';x.font='20px serif';x.fillText('福',70+i*160,58)}
 if(state=='title'){x.fillStyle='#ffd700';x.font='bold 72px serif';x.textAlign='center';x.fillText('光山花鼓戏',640,260);
  x.font='40px serif';x.fillText('Huagu Opera Duel',640,330);x.fillStyle='#fff';x.font='24px serif';
  x.fillText('Card battle of roles, drums & arias from Guangshan',640,400);
  x.fillText('Click / SPACE to start · 3 stages · Beat the rival troupe!',640,450);x.textAlign='left';return}
 x.fillStyle='#fff';x.font='bold 26px serif';
 x.fillText('Stage '+level+'/3   Score '+score,30,110);
 x.fillText('Rival Troupe ❤ '+ehp,900,110);
 x.fillText('You ❤ '+php+'   Mana '+'●'.repeat(mana)+'○'.repeat(maxMana-mana),30,760);
 x.font='20px serif';x.fillStyle='#ffd700';x.fillText(msg,400,775);
 ehand.forEach((c,i)=>card(c,400+i*130,105,false));
 eboard.forEach((c,i)=>card(c,400+i*130,265));
 board.forEach((c,i)=>card(c,400+i*130,425));
 hand.forEach((c,i)=>card(c,180+i*130,585));
 // end turn btn (drawn top right area above hand overlap fix: place right)
 x.fillStyle='#d4a017';rr(1120,500,140,60,12);x.fillStyle='#000';x.font='bold 20px serif';x.fillText('End Turn',1140,538);
 if(state=='win'||state=='lose'||state=='levelwin'){x.fillStyle='rgba(0,0,0,.7)';x.fillRect(0,0,1280,800);x.fillStyle='#ffd700';x.font='bold 64px serif';x.textAlign='center';
  x.fillText(state=='win'?'🏆 Grand Finale Won!':state=='lose'?'Curtain Falls...':'Stage Clear!',640,360);
  x.fillStyle='#fff';x.font='28px serif';x.fillText('Score '+score+' · Click to continue',640,440);x.textAlign='left'}}
cv.onclick=e=>{let r=cv.getBoundingClientRect(),mx=(e.clientX-r.left)*1280/r.width,my=(e.clientY-r.top)*800/r.height;
 if(state=='title'){start(1);return}
 if(state=='levelwin'){start(level+1);return}
 if(state=='win'||state=='lose'){state='title';return}
 if(mx>1120&&my>500&&my<560){endTurn();return}
 hand.forEach((c,i)=>{let px=180+i*130;if(mx>px&&mx<px+120&&my>585&&my<735)playCard(i)})};
addEventListener('keydown',e=>{if(e.code=='Space'){if(state=='title')start(1);else if(state=='levelwin')start(level+1);else if(state=='win'||state=='lose')state='title'}
 if(e.key>='1'&&e.key<='9')playCard(+e.key-1); if(e.key=='Enter'&&state=='play')endTurn()});
window.__game={get state(){return state},start,playCard,endTurn,get php(){return php},get ehp(){return ehp},get hand(){return hand},get level(){return level}};
setInterval(drawAll,50);drawAll();
// ===== Four-player party mode =====
let party=null,partyHuman=1;
function startParty(humans){partyHuman=humans;party={cur:0,round:1,msg:'',players:['花旦队','小生队','老生队','丑角队'].map((n,i)=>({name:n,human:i<humans,hp:24,mana:3,maxMana:3,hand:makeDeck().splice(0,4),deck:makeDeck(),board:[],alive:true}))};state='party';party.msg=party.players[0].name+' 出牌';drum()}
function partyNext(){let p=party;do{p.cur=(p.cur+1)%4;if(p.cur==0)p.round++}while(!p.players[p.cur].alive);
 let pl=p.players[p.cur];pl.maxMana=Math.min(10,pl.maxMana+ (p.round>1?1:0));pl.mana=pl.maxMana;if(pl.deck.length)pl.hand.push(pl.deck.pop());
 p.msg=pl.name+(pl.human?' 出牌':' AI思考...');if(!pl.human)setTimeout(partyAI,700)}
function partyPlay(i){let p=party,pl=p.players[p.cur],c=pl.hand[i];if(!c||c.cost>pl.mana)return;
 pl.mana-=c.cost;pl.hand.splice(i,1);drum();
 let targets=p.players.filter((q,j)=>j!=p.cur&&q.alive),t=targets[Math.random()*targets.length|0];
 if(c.spell&&t){t.hp-=c.spell;p.msg=pl.name+' '+c.name+' 打 '+t.name+' -'+c.spell}
 if(c.heal)pl.hp=Math.min(24,pl.hp+c.heal);
 if(c.draw)for(let k=0;k<c.draw&&pl.deck.length;k++)pl.hand.push(pl.deck.pop());
 if(c.atk||c.hp){pl.board.push({...c,curHp:c.hp});p.msg=pl.name+' 上场 '+c.name}
 partyCheck()}
function partyAttack(){let p=party,pl=p.players[p.cur];
 pl.board.forEach(c=>{let ts=p.players.filter((q,j)=>j!=p.cur&&q.alive);if(!ts.length)return;let t=ts[0];
  if(t.board.length){t.board[0].curHp-=c.atk;if(t.board[0].curHp<=0)t.board.shift()}else t.hp-=c.atk});
 partyCheck()}
function partyEnd(){partyAttack();if(state!='party')return;partyNext()}
function partyAI(){if(state!='party')return;let pl=party.players[party.cur];
 for(let i=pl.hand.length-1;i>=0;i--)if(pl.hand[i].cost<=pl.mana)partyPlay(i);
 setTimeout(()=>{if(state=='party')partyEnd()},500)}
function partyCheck(){party.players.forEach(pl=>{if(pl.hp<=0)pl.alive=false});
 let alive=party.players.filter(pl=>pl.alive);
 if(alive.length<=1){state='partywin';party.winner=alive[0]?alive[0].name:'平局';beep(1046,.5)}}
function drawParty(){let g=x.createLinearGradient(0,0,0,800);g.addColorStop(0,'#2b0f1a');g.addColorStop(1,'#5c1a2e');x.fillStyle=g;x.fillRect(0,0,1280,800);
 x.fillStyle='#ffd700';x.font='bold 36px serif';x.fillText('四人聚会 · 光山花鼓戏  第'+party.round+'轮',30,50);
 party.players.forEach((pl,i)=>{let px=30+i*315,py=80;x.fillStyle=i==party.cur?'#ffd700':'#fff';x.font='bold 24px serif';
  x.fillText((i==party.cur?'▶ ':'')+pl.name+(pl.human?'(真人)':'(AI)')+' ❤'+pl.hp+(pl.alive?'':' 出局'),px,py);
  x.font='18px serif';x.fillText('法力 '+'●'.repeat(pl.mana),px,py+30);
  pl.board.forEach((c,j)=>card(c,px,py+50+j*0)); // top board card
  x.fillStyle='#fff';x.font='16px serif';x.fillText('场上'+pl.board.length+' 手牌'+pl.hand.length,px,py+220)});
 let pl=party.players[party.cur];
 x.fillStyle='#ffd700';x.font='22px serif';x.fillText(party.msg,30,360);
 if(pl.human)pl.hand.forEach((c,i)=>card(c,180+i*130,430));
 x.fillStyle='#d4a017';rr(1120,430,140,60,12);x.fillStyle='#000';x.font='bold 20px serif';x.fillText('结束回合',1130,468);
 if(state=='partywin'){x.fillStyle='rgba(0,0,0,.7)';x.fillRect(0,0,1280,800);x.fillStyle='#ffd700';x.font='bold 64px serif';x.textAlign='center';x.fillText('🏆 '+party.winner+' 获胜!',640,400);x.textAlign='left'}}
let _drawAll=drawAll;drawAll=function(){if(state=='party'||state=='partywin'){drawParty();return}_drawAll();
 if(state=='title'){x.fillStyle='#d4a017';rr(340,520,260,60,12);rr(680,520,260,60,12);x.fillStyle='#000';x.font='bold 22px serif';x.fillText('四人:1真人+3AI',370,558);x.fillText('四人:同屏轮流',720,558)}};
cv.addEventListener('click',e=>{let r=cv.getBoundingClientRect(),mx=(e.clientX-r.left)*1280/r.width,my=(e.clientY-r.top)*800/r.height;
 if(state=='title'&&my>520&&my<580){if(mx>340&&mx<600)startParty(1);if(mx>680&&mx<940)startParty(4);return}
 if(state=='partywin'){state='title';return}
 if(state!='party')return;let pl=party.players[party.cur];if(!pl.human)return;
 if(mx>1120&&my>430&&my<490){partyEnd();return}
 pl.hand.forEach((c,i)=>{let px=180+i*130;if(mx>px&&mx<px+120&&my>430&&my<580)partyPlay(i)})});
window.__party={startParty,partyPlay,partyEnd,get party(){return party},get state(){return state}};
