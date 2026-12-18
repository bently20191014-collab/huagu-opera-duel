const cv=document.getElementById('c'),x=cv.getContext('2d');
// ===== 戏曲乐队: WebAudio 合成板鼓/花鼓/锣/钹/二胡/唢呐/笛子 + 五声音阶花鼓调 BGM (M 静音) =====
let AC,masterBus,musicBus,sfxBus,noiseBuf,bgmTimer=null,bgmStep=0,bgmNext=0,bgmLoop=0,muted=false;
function audio(){try{if(!AC){const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx)return null;AC=new Ctx();
 const comp=AC.createDynamicsCompressor();comp.threshold.value=-18;comp.knee.value=18;comp.ratio.value=6;comp.connect(AC.destination);
 masterBus=AC.createGain();masterBus.gain.value=muted?0:.9;masterBus.connect(comp);
 musicBus=AC.createGain();musicBus.gain.value=.52;musicBus.connect(masterBus);
 sfxBus=AC.createGain();sfxBus.gain.value=.9;sfxBus.connect(masterBus);
 noiseBuf=AC.createBuffer(1,AC.sampleRate*1.2,AC.sampleRate);let d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
 if(AC.state==='suspended')AC.resume().catch(()=>{});return AC}catch(e){return null}}
function tone(type,f0,f1,t,dur,vol,bus=musicBus){if(!AC)return;let o=AC.createOscillator(),g=AC.createGain();o.type=type;
 o.frequency.setValueAtTime(Math.max(20,f0),t);if(f1&&f1!==f0)o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+Math.min(dur,.18));
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,vol),t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
 o.connect(g).connect(bus);o.start(t);o.stop(t+dur+.03);return o}
function noiseHit(t,dur,vol,type,freq,q=1,bus=musicBus){if(!AC)return;let s=AC.createBufferSource();s.buffer=noiseBuf;s.loop=true;
 let f=AC.createBiquadFilter();f.type=type;f.frequency.value=freq;f.Q.value=q;let g=AC.createGain();
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,vol),t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
 s.connect(f).connect(g).connect(bus);s.start(t);s.stop(t+dur+.03)}
function beep(f,d=.15,t='sine',v=.15){if(audio())tone(t,f,f,AC.currentTime,d,v,sfxBus)}
// --- 打击乐 ---
function banGu(t,vol=.32,bus=musicBus){noiseHit(t,.055,vol*.55,'bandpass',2150,7,bus);tone('triangle',940,540,t,.07,vol*.5,bus);tone('sine',1520,900,t,.035,vol*.16,bus)} // 板鼓:清脆"哒"
function huaGu(t,vol=.5,bus=musicBus){tone('sine',185,68,t,.28,vol,bus);tone('triangle',320,150,t,.12,vol*.35,bus);noiseHit(t,.09,vol*.22,'lowpass',900,1,bus)} // 花鼓:低沉"咚"
function gongHit(t,big=false,vol=.3,bus=musicBus){let base=big?82:118;[1,1.48,2,2.66,3.9].forEach((m,i)=>tone('triangle',base*m,base*m*.985,t,big?1.5:.9,vol*(.55-i*.09),bus));
 noiseHit(t,big?1.1:.6,vol*.28,'bandpass',big?650:950,1.4,bus)} // 锣:泛音列+余韵
function boHit(t,vol=.16,long=false,bus=musicBus){noiseHit(t,long?.7:.28,vol,'highpass',5200,1,bus);
 [5230,7110,8930].forEach((f,i)=>tone('square',f,f*.97,t,long?.5:.2,vol*.10/(i+1),bus))} // 钹:金属"锵"
// --- 旋律乐器 ---
function melodic(kind,f,t,dur,vol,bus=musicBus,fromF=0){if(!AC)return;
 let type=kind==='dizi'?'sine':'sawtooth',o=AC.createOscillator(),g=AC.createGain(),flt=AC.createBiquadFilter();
 o.type=type;o.frequency.setValueAtTime(fromF||f,t);if(fromF)o.frequency.exponentialRampToValueAtTime(f,t+(kind==='erhu'?.11:.06));
 flt.type=kind==='suona'?'bandpass':'lowpass';flt.frequency.value=kind==='suona'?1450:kind==='erhu'?1750:4200;flt.Q.value=kind==='suona'?1.1:.5;
 let atk=kind==='erhu'?.075:kind==='suona'?.028:.04;
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+atk);
 g.gain.setValueAtTime(vol,Math.max(t+atk,t+dur-.07));g.gain.exponentialRampToValueAtTime(.0001,t+dur);
 o.connect(flt).connect(g).connect(bus);o.start(t);o.stop(t+dur+.03);
 let h=AC.createOscillator(),hg=AC.createGain();h.type=kind==='suona'?'square':'triangle';h.frequency.value=f*2;
 hg.gain.setValueAtTime(.0001,t);hg.gain.exponentialRampToValueAtTime(vol*(kind==='suona'?.34:.2),t+atk);hg.gain.exponentialRampToValueAtTime(.0001,t+dur);
 h.connect(hg).connect(bus);h.start(t);h.stop(t+dur+.03);
 let vib=AC.createOscillator(),vg=AC.createGain();vib.frequency.value=kind==='suona'?6.2:5.4;vg.gain.value=f*(kind==='suona'?.009:.005);
 vib.connect(vg).connect(o.frequency);vib.start(t+.07);vib.stop(t+dur+.03);
 if(kind==='dizi')noiseHit(t,dur,vol*.14,'bandpass',f*2,6,bus); // 笛子气声
 if(kind==='erhu')noiseHit(t,dur,vol*.05,'highpass',2600,1,bus)} // 二胡弓毛声
function erhuNote(f,t,dur,vol=.07,bus=musicBus,fromF=0){melodic('erhu',f,t,dur,vol,bus,fromF)}
function suonaNote(f,t,dur,vol=.045,bus=musicBus){melodic('suona',f,t,dur,vol,bus,f*.93)}
function diziNote(f,t,dur,vol=.075,bus=musicBus){melodic('dizi',f,t,dur,vol,bus,f*1.02)}
// --- 五声音阶花鼓调旋律 (D宫: 宫商角徵羽, 原创循环乐句) ---
const PENT=[0,2,4,7,9];
function pentFreq(deg,base=293.66){let oct=Math.floor(deg/5),semi=PENT[((deg%5)+5)%5]+oct*12;return base*Math.pow(2,semi/12)}
const MELODY={};{let s=0;[[4,2],[5,1],[4,1],[3,2],[2,2],[3,1],[4,1],[5,2],[4,1],[3,1],[2,2],[1,2],[2,1],[3,1],[4,3],[3,1],
 [2,2],[1,2],[0,4],[5,2],[7,1],[5,1],[4,2],[5,2],[4,1],[3,1],[4,2],[2,1],[3,1],[1,2],[2,2],[3,1],[4,1],[5,3],[4,1],[3,2],[2,2],[0,4]]
 .forEach(([deg,len])=>{MELODY[s]=[deg,len];s+=len})}
const STEP_DUR=60/140/2; // 140 BPM 八分音符
function scheduleStep(step,t){let bs=step%8,bar=step>>3,full=state!=='title'&&state!=='win'&&state!=='lose';
 // 锣鼓经打击乐型: 板鼓领奏、花鼓垫底、锣钹点缀、乐句末加花
 if(!full){if(bs===0)banGu(t,.16);if(bs===4){banGu(t,.14);huaGu(t,.2)}if(bs===6)boHit(t,.05)}
 else{
  if(bs===0){banGu(t,.34);huaGu(t,.42);if(bar%4===0)gongHit(t,false,.16)}
  if(bs===1)banGu(t,.13);
  if(bs===2){huaGu(t,.3);banGu(t,.18)}
  if(bs===3){banGu(t,.24);boHit(t,.09)}
  if(bs===4){banGu(t,.32);huaGu(t,.4)}
  if(bs===5)banGu(t,.13);
  if(bs===6){huaGu(t,.34);boHit(t,.13)}
  if(bs===7){banGu(t,.27);if(bar===7){banGu(t+STEP_DUR/2,.3);boHit(t+STEP_DUR/2,.16,true)}}
 }
 if(bs===0)erhuNote(pentFreq(bar%2?-2:-5),t,STEP_DUR*7,.032); // 低音二胡托腔
 let note=MELODY[step];if(!note)return;let[deg,len]=note,dur=len*STEP_DUR*.96,f=pentFreq(deg),mode=bgmLoop%4;
 if(!full){diziNote(f,t,dur,.055);erhuNote(pentFreq(deg-2),t,dur,.03)}
 else if(mode===2&&bar%2===0){suonaNote(f,t,dur,.04);erhuNote(f,t,dur,.032)} // 唢呐领奏乐句
 else if(mode===1){diziNote(f,t,dur,.072);erhuNote(pentFreq(deg-2),t,dur,.036)} // 笛子主奏+二胡和声
 else{erhuNote(f,t,dur,.068);if(deg>=3)diziNote(f,t+STEP_DUR*2,Math.min(dur,STEP_DUR*2),.03); // 二胡主奏+笛子回声
  if(mode===3&&len>=2)diziNote(pentFreq(deg+1),t+dur*.58,STEP_DUR*.8,.04)}} // 加花装饰音
function scheduleBGM(){if(!AC||muted)return;
 if(AC.state!=='running'){bgmNext=AC.currentTime+.08;return}
 while(bgmNext<AC.currentTime+.3){scheduleStep(bgmStep,bgmNext);bgmNext+=STEP_DUR;bgmStep=(bgmStep+1)%64;if(bgmStep===0)bgmLoop++}}
function startBGM(){if(!audio()||muted)return;if(bgmTimer)return;bgmNext=AC.currentTime+.06;scheduleBGM();bgmTimer=setInterval(scheduleBGM,90)}
function stopBGM(){if(bgmTimer)clearInterval(bgmTimer);bgmTimer=null}
function toggleMute(){muted=!muted;if(audio())masterBus.gain.setTargetAtTime(muted?0:.9,AC.currentTime,.03);
 if(muted)stopBGM();else startBGM();return muted}
addEventListener('pointerdown',()=>startBGM());
addEventListener('keydown',e=>{if(e.key==='m'||e.key==='M')toggleMute();else startBGM()});
window.__music={start:startBGM,stop:stopBGM,toggleMute,get playing(){return !!bgmTimer},get muted(){return muted},get step(){return bgmStep},get loop(){return bgmLoop}};
// --- 分型音效 ---
function drum(){if(!audio())return;let t=AC.currentTime;banGu(t,.4,sfxBus);huaGu(t,.52,sfxBus)}
function gong(big){if(!audio())return;let t=AC.currentTime;gongHit(t,!!big,big?.42:.3,sfxBus);boHit(t,big?.24:.14,!!big,sfxBus)}
function drumPattern(){if(!audio())return;let t=AC.currentTime; // 锣鼓经: 仓才仓才仓才令
 [0,.17,.34,.51].forEach(o=>{banGu(t+o,.34,sfxBus);gongHit(t+o,false,.2,sfxBus);boHit(t+o,.13,false,sfxBus)});
 banGu(t+.72,.42,sfxBus);gongHit(t+.72,true,.34,sfxBus);boHit(t+.72,.22,true,sfxBus)}
function ariaMelody(fast=false){if(!audio())return;let t=AC.currentTime,dt=fast?.11:.17;
 [4,5,7,5,4,3,4].forEach((deg,i)=>{diziNote(pentFreq(deg),t+i*dt,dt*1.7,.085,sfxBus);erhuNote(pentFreq(deg-2),t+i*dt,dt*1.7,.04,sfxBus)})}
function erhuSlide(){if(!audio())return;let t=AC.currentTime;
 erhuNote(pentFreq(3),t,.42,.085,sfxBus,pentFreq(1));erhuNote(pentFreq(4),t+.34,.55,.085,sfxBus,pentFreq(3))}
function suonaPhrase(){if(!audio())return;let t=AC.currentTime;
 [5,7,5,4,5].forEach((deg,i)=>suonaNote(pentFreq(deg),t+i*.13,.24,.065,sfxBus));banGu(t,.3,sfxBus);boHit(t+.52,.16,false,sfxBus)}
function turnCue(){if(!audio())return;let t=AC.currentTime;banGu(t,.34,sfxBus);banGu(t+.13,.26,sfxBus);boHit(t+.13,.08,false,sfxBus)}
function fanfare(){if(!audio())return;let t=AC.currentTime;
 for(let i=0;i<6;i++)banGu(t+i*.07,.3+i*.03,sfxBus);huaGu(t,.55,sfxBus);
 [0,2,4,5,7].forEach((deg,i)=>{suonaNote(pentFreq(deg),t+.1+i*.14,.34,.06,sfxBus);diziNote(pentFreq(deg),t+.1+i*.14,.34,.07,sfxBus)});
 gongHit(t+.72,true,.4,sfxBus);boHit(t+.72,.24,true,sfxBus)}
function lament(){if(!audio())return;let t=AC.currentTime;
 [4,3,2,0].forEach((deg,i)=>erhuNote(pentFreq(deg),t+i*.26,.5,.08,sfxBus,pentFreq(deg+1)));gongHit(t+1.05,true,.22,sfxBus)}
function cardSfx(c){if(!audio())return;let t=AC.currentTime,n=c.name;
 if(n==='花鼓'){[0,.14,.28].forEach(o=>huaGu(t+o,.55,sfxBus));banGu(t,.34,sfxBus);boHit(t+.28,.15,false,sfxBus);return}
 if(n==='锣鼓经'){drumPattern();return}
 if(n==='大锣'){gong(true);huaGu(t,.45,sfxBus);return}
 if(n==='司鼓'){for(let i=0;i<7;i++)banGu(t+i*.065,.26+i*.035,sfxBus);huaGu(t+.46,.55,sfxBus);boHit(t+.46,.15,false,sfxBus);return}
 if(n==='二胡'){erhuSlide();return}
 if(n==='唢呐'){suonaPhrase();return}
 if(c.type==='Aria'){if(n.includes('快板'))ariaMelody(true);
  else if(n.includes('慢板')){diziNote(pentFreq(4),t,.7,.08,sfxBus);erhuNote(pentFreq(5),t+.3,.8,.07,sfxBus,pentFreq(4))}
  else if(n.includes('夫妻'))suonaPhrase();else ariaMelody();return}
 if(c.type==='Item'){[2,4,5].forEach((deg,i)=>diziNote(pentFreq(deg),t+i*.12,.34,.07,sfxBus));return}
 // 行当登场亮相: 板鼓+锣钹, 各行当再加标志音
 banGu(t,.36,sfxBus);huaGu(t,.42,sfxBus);boHit(t+.12,.11,false,sfxBus);
 if(n==='净角')gongHit(t+.08,true,.3,sfxBus);
 else if(n==='武生'){for(let i=0;i<4;i++)banGu(t+.1+i*.06,.3,sfxBus)}
 else if(n==='丑角'){diziNote(pentFreq(7),t+.1,.18,.07,sfxBus);diziNote(pentFreq(2),t+.26,.3,.07,sfxBus)}
 else if(['花旦','水袖','彩旦'].includes(n))diziNote(pentFreq(7),t+.1,.42,.075,sfxBus);
 else if(n==='老生'||n==='老旦')erhuNote(pentFreq(0),t+.1,.55,.07,sfxBus,pentFreq(2));
 else if(n==='小生')diziNote(pentFreq(5),t+.1,.42,.07,sfxBus)}
let parts=[],floaters=[],shake=0,T=0,flyers=[],bigFx=null,banner=null;
function flyCard(c,x1,y1,x2,y2){flyers.push({c,x:x1,y:y1,x2,y2,t:0})}
function skillFx(txt,col='#ffd700',lyric=''){bigFx={txt,col,t:0,lyric};shake=Math.max(shake,6)}
function turnBanner(txt){banner={txt,t:0};turnCue()}
function burst(px,py,col,n=26){for(let i=0;i<n;i++){let a=Math.random()*6.28,v=1+Math.random()*4;parts.push({x:px,y:py,vx:Math.cos(a)*v,vy:Math.sin(a)*v-2,life:1,col,r:2+Math.random()*4})}}
function floater(txt,px,py,col='#ffd700'){floaters.push({txt,x:px,y:py,life:1,col})}
function fx(){parts=parts.filter(q=>q.life>0);parts.forEach(q=>{q.x+=q.vx;q.y+=q.vy;q.vy+=.12;q.life-=.02;x.globalAlpha=q.life;x.fillStyle=q.col;x.beginPath();x.arc(q.x,q.y,q.r,0,7);x.fill()});x.globalAlpha=1;
 floaters=floaters.filter(q=>q.life>0);floaters.forEach(q=>{q.y-=1.2;q.life-=.015;x.globalAlpha=q.life;x.font='bold 34px serif';x.fillStyle=q.col;x.strokeStyle='#000';x.lineWidth=4;x.strokeText(q.txt,q.x,q.y);x.fillText(q.txt,q.x,q.y)});x.globalAlpha=1;
 flyers=flyers.filter(f=>f.t<1);flyers.forEach(f=>{f.t+=.045;let e=1-Math.pow(1-f.t,3),px=f.x+(f.x2-f.x)*e,py=f.y+(f.y2-f.y)*e-Math.sin(f.t*3.14)*90;
  x.save();x.translate(px+60,py+75);x.rotate(Math.sin(f.t*6)*.18);let sc=1+Math.sin(f.t*3.14)*.25;x.scale(sc,sc);card(f.c,-60,-75);x.restore();
  if(Math.random()<.7)parts.push({x:px+60,y:py+75,vx:(Math.random()-.5)*2,vy:1,life:.7,col:'#ffd700',r:3})});
 if(banner){banner.t+=.034;let bt=banner.t;if(bt>=1)banner=null;else{let a=bt<.15?bt/.15:bt>.8?(1-bt)/.2:1,off=(1-Math.min(1,bt*3))*500;
  x.save();x.globalAlpha=a;x.translate(-off+ (bt>.8?(bt-.8)*1200:0),0);
  let bg=x.createLinearGradient(0,330,0,420);bg.addColorStop(0,'rgba(120,10,40,.92)');bg.addColorStop(1,'rgba(60,5,25,.92)');x.fillStyle=bg;x.fillRect(290,332,700,84);
  x.strokeStyle='#ffd700';x.lineWidth=3;x.strokeRect(290,332,700,84);
  x.fillStyle='#ffd700';x.font='bold 44px serif';x.textAlign='center';x.fillText('🥁 '+banner.txt+' 🥁',640,390);x.textAlign='left';x.restore()}}
 if(bigFx){bigFx.t+=.028;let bt=bigFx.t;if(bt>=1)bigFx=null;else{let sc=bt<.2? .5+bt*3.2 : 1.14-Math.max(0,bt-.7)*.4, a=bt>.75?(1-bt)/.25:1;
  x.save();x.globalAlpha=a;x.translate(640,242);x.scale(sc,sc);x.rotate(-.04);
  x.font='bold 76px serif';x.textAlign='center';x.lineWidth=12;x.strokeStyle='#5c0e24';x.strokeText(bigFx.txt,0,0);
  let tg=x.createLinearGradient(0,-60,0,20);tg.addColorStop(0,'#fff7cc');tg.addColorStop(.5,bigFx.col);tg.addColorStop(1,'#b8860b');x.fillStyle=tg;x.fillText(bigFx.txt,0,0);
  x.font='40px serif';x.fillText('✨ 🥁 ✨',0,58);if(bigFx.lyric){x.font='italic bold 30px serif';x.fillStyle='rgba(0,0,0,.72)';x.beginPath();x.roundRect(-300,78,600,46,10);x.fill();x.strokeStyle='#ffd700';x.lineWidth=1.6;x.stroke();x.fillStyle='#ffeaa7';x.fillText('唱词: '+bigFx.lyric,0,110)}x.textAlign='left';x.restore()}}}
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
{name:'老旦',en:'Laodan',cost:3,atk:3,hp:7,icon:'👵',type:'Role',desc:'Steady matriarch'},
{name:'武生',en:'Wusheng',cost:3,atk:5,hp:4,icon:'🤺',type:'Role',desc:'Martial hero'},
{name:'彩旦',en:'Caidan',cost:2,atk:2,hp:3,icon:'🎀',type:'Role',desc:'Draw 1 on play',draw:1},
{name:'司鼓',en:'Drum Master',cost:2,atk:0,hp:0,icon:'🪘',type:'Instrument',desc:'All allies +1 atk',buff:1},
{name:'大锣',en:'Big Gong',cost:3,atk:0,hp:0,icon:'🛎️',type:'Instrument',desc:'2 dmg to all foes',aoe:2},
{name:'唢呐',en:'Suona',cost:2,atk:0,hp:0,icon:'📯',type:'Instrument',desc:'Deal 3, draw 1',spell:3,draw:1},
{name:'花鼓调',en:'Huagu Tune',cost:2,atk:0,hp:0,icon:'🎵',type:'Aria',desc:'Heal 3, shield 3',heal:3,shield:3},
{name:'夫妻观灯',en:'Lantern Night',cost:4,atk:0,hp:0,icon:'🏮',type:'Aria',desc:'Deal 5, heal 3',spell:5,heal:3},
{name:'净居寺银杏',en:'Ginkgo',cost:2,atk:0,hp:0,icon:'🍂',type:'Item',desc:'Shield 5, draw 1',shield:5,draw:1},
{name:'龙山湖月',en:'Dragon Lake Moon',cost:3,atk:0,hp:0,icon:'🌙',type:'Item',desc:'Draw 3',draw:3},
];
const LYRICS={'花旦':'手提花篮去采花~','小生':'十年寒窗盼功名','老生':'须髯飘飘气自华','丑角':'插科打诨逗人笑','花鼓':'咚咚锵!花鼓敲起来','锣鼓经':'仓才仓才仓才令!','二胡':'弦声如诉夜未央','唱腔·慢板':'一字一腔情意长~','唱腔·快板':'快板连珠字字清!','水袖':'水袖轻扬舞蹁跹','净角':'铜锤花脸镇四方','大苏山茶':'大苏山上茶飘香','老旦':'白发慈母盼儿归','武生':'枪挑乾坤少年郎','彩旦':'彩旦登场笑满堂','司鼓':'司鼓一敲全场动','大锣':'大锣一响震山岗','唢呐':'唢呐高亢冲云霄','花鼓调':'花鼓调儿唱光山','夫妻观灯':'夫妻双双去观灯','净居寺银杏':'千年银杏护净居','龙山湖月':'龙山湖上月如钩'};
let busy=false;let state='title',level=1,php=30,ehp=24,pshield=0,eshield=0,hover=-1,mana=3,maxMana=3,hand=[],ehand=[],board=[],eboard=[],deck=[],edeck=[],msg='',turn=1,score=0;
function shuffle(a){for(let i=a.length-1;i>0;i--){let j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a}
function makeDeck(){let d=[];CARDS.forEach(c=>{d.push({...c});d.push({...c})});return shuffle(d)}
function start(lv){busy=false;level=lv;php=30;pshield=0;eshield=0;ehp=11+lv*4;maxMana=4;mana=4;turn=1;deck=makeDeck();edeck=makeDeck();hand=deck.splice(0,5);ehand=edeck.splice(0,4);board=[];eboard=[];state='play';startBGM();msg='点手牌出牌，法力每轮+1，随从结束回合自动攻击';drum();turnBanner('第'+lv+'幕 · 开锣!')}
function draw(n){for(let i=0;i<n&&deck.length&&hand.length<8;i++)hand.push(deck.pop())}
function playCard(i){if(state!='play'||busy)return;let c=hand[i];if(c&&(c.atk||c.hp)&&board.length>=5){msg='舞台已满（5）';return}if(!c||c.cost>mana){msg='法力不足！';beep(160,.2,'square');return}
 mana-=c.cost;hand.splice(i,1);flyCard(c,handX(i,hand.length+1),585,460+board.length*130,c.atk||c.hp?425:265);skillFx(c.name+'!',c.type=='Aria'?'#c084fc':'#ffd700',LYRICS[c.name]||'');cardSfx(c);
 if(c.spell){let d=c.spell;let ab=Math.min(eshield,d);eshield-=ab;d-=ab;ehp-=d;msg=c.name+' deals '+c.spell+'!';beep(600,.2);burst(640,300,'#ff4757',36);floater('-'+c.spell,900,180,'#ff6b81');shake=8}
 if(c.buff){board.forEach(b=>b.atk+=c.buff);skillFx('全队 +'+c.buff+'攻!');drumPattern()} if(c.aoe){eboard.forEach(b=>b.curHp-=c.aoe);eboard=eboard.filter(b=>b.curHp>0);{let d=1,ab=Math.min(eshield,d);eshield-=ab;ehp-=(d-ab)}gong(true);burst(640,340,'#ffa502',60);floater('群伤 -'+c.aoe,560,300,'#ffa502')} if(c.shield){pshield+=c.shield;floater('🛡+'+c.shield,200,680,'#74b9ff');burst(300,650,'#74b9ff',26)} if(c.heal){php=Math.min(30,php+c.heal);msg='Heal '+c.heal;beep(880,.3);burst(300,650,'#2ed573',30);floater('+'+c.heal,180,700,'#7bed9f')}
 if(c.draw)draw(c.draw);
 if(c.atk||c.hp){board.push({...c,curHp:c.hp});msg=c.name+' takes the stage!';burst(460+board.length*130,500,'#ffd700',24);floater(c.icon+' 登场!',460+board.length*130,420)}
 score+=c.cost*10;checkEnd()}
function attack(){ // board attacks enemy board/hero
 if(board.length&&audio()){let t=AC.currentTime;banGu(t,.3,sfxBus);boHit(t+.08,.1,false,sfxBus)}
 board.forEach((c,i)=>{burst(460+i*130,340,'#ffa502',18);if(eboard.length){let t=eboard[0];t.curHp-=c.atk;msg=c.name+' hits '+t.name;floater('-'+c.atk,460,300,'#ff6b81');c.curHp-=t.atk;if(t.curHp<=0){burst(460,340,'#eccc68',40);eboard.shift()}}else{let d=c.atk,ab=Math.min(eshield,d);eshield-=ab;ehp-=(d-ab);floater('-'+c.atk,900,180,'#ff6b81')}});board=board.filter(c=>c.curHp>0);shake=Math.max(shake,5);
}
function enemyTurn(){let em=Math.min(7,1+turn);
 ehand.sort((a,b)=>((ehp<12&&b.heal?99:b.cost+(b.aoe?3:0)+(b.buff?2:0))-((ehp<12&&a.heal?99:a.cost+(a.aoe?3:0)+(a.buff?2:0)))));
 for(let i=0;i<ehand.length;){let c=ehand[i];if(c.cost<=em&&(!(c.atk||c.hp)||eboard.length<5)){em-=c.cost;ehand.splice(i,1);
  if(c.spell){let d=c.spell,ab=Math.min(pshield,d);pshield-=ab;php-=(d-ab);floater('-'+d,180,700,'#ff6b81')} if(c.heal)ehp=Math.min(11+level*4,ehp+c.heal); if(c.buff)eboard.forEach(b=>b.atk+=c.buff); if(c.aoe){board.forEach(b=>b.curHp-=c.aoe);board=board.filter(b=>b.curHp>0);{let d=1,ab=Math.min(pshield,d);pshield-=ab;php-=(d-ab)}gong()} if(c.shield)eshield+=c.shield; if(c.draw&&edeck.length)ehand.push(edeck.pop());
  if(c.atk||c.hp)eboard.push({...c,curHp:c.hp});}else i++}
 eboard.forEach(c=>{if(board.length){let t=board.reduce((m,b)=>b.curHp<m.curHp?b:m,board[0]);t.curHp-=c.atk;burst(520,500,'#ff6b81',14);if(t.curHp<=0)board.splice(board.indexOf(t),1)}else{let d=c.atk,ab=Math.min(pshield,d);pshield-=ab;php-=(d-ab)}});
 if(edeck.length)ehand.push(edeck.pop());
 turn++;maxMana=Math.min(10,maxMana+1);mana=maxMana;draw(1);msg='Your turn '+turn;turnBanner('你的回合 · 第'+turn+'轮');beep(440,.15);checkEnd()}
function endTurn(){if(state!='play'||busy)return;busy=true;attack();if(checkEnd()){busy=false;return}msg='对手戏班登场…';setTimeout(()=>{enemyTurn();busy=false},600)}
function checkEnd(){if(ehp<=0){state=level>=3?'win':'levelwin';score+=500;fanfare();skillFx(level>=3?'大轴压台!':'本幕告捷!');for(let i=0;i<5;i++)burst(250+i*200,300,['#ffd700','#ff6b81','#7bed9f'][i%3],40);return true}
 if(php<=0){state='lose';lament();return true}return false}
function handX(i,n){let sp=Math.min(130,920/Math.max(n,1));return 640-(n-1)*sp/2-60+i*sp}
function rr(a,b,w,h,r){x.beginPath();x.roundRect(a,b,w,h,r);x.fill()}

// ===== 戏曲立绘：脸谱/头面凤冠/水袖/戏服纹样 (Canvas绘制) =====
function robePattern(px,py,w,h,col){x.save();x.beginPath();x.roundRect(px,py,w,h,8);x.clip();
 x.strokeStyle='rgba(255,215,0,.55)';x.lineWidth=1.4;
 for(let i=-2;i<7;i++){x.beginPath();x.arc(px+i*22,py+h-8,13,Math.PI,0);x.stroke();x.beginPath();x.arc(px+i*22+11,py+h-22,13,Math.PI,0);x.stroke()} // 海水江崖纹
 x.fillStyle='rgba(255,215,0,.8)';for(let i=0;i<6;i++){x.beginPath();x.arc(px+14+i*18,py+16+(i%2)*14,3.2,0,7);x.fill()} // 团花
 x.strokeStyle='rgba(255,255,255,.65)';x.beginPath();x.moveTo(px+w/2-16,py+4);x.lineTo(px+w/2,py+34);x.lineTo(px+w/2+16,py+4);x.stroke(); // 交领
 x.restore()}
function waterSleeves(cx,cy,col){[-1,1].forEach(d=>{let wv=Math.sin(T*3+d)*5;x.fillStyle='rgba(255,252,240,.96)';x.strokeStyle=col;x.lineWidth=2;
 x.beginPath();x.moveTo(cx+d*24,cy);x.quadraticCurveTo(cx+d*52,cy+14+wv,cx+d*48,cy+48+wv);x.quadraticCurveTo(cx+d*34,cy+56+wv,cx+d*26,cy+34);x.closePath();x.fill();x.stroke();
 x.fillStyle=col;x.fillRect(cx+d*48-(d>0?5:0),cy+42+wv,5,10)})}
function phoenixCrown(cx,cy,scale=1){x.save();x.translate(cx,cy);x.scale(scale,scale);
 x.strokeStyle='#ffd700';x.lineWidth=3;[-34,-17,0,17,34].forEach((dx,i)=>{x.beginPath();x.moveTo(dx*.5,0);x.quadraticCurveTo(dx,-30-Math.abs(dx)*.2,dx*1.25,-42+Math.abs(dx)*.35);x.stroke();
  x.fillStyle=['#ff2e63','#ffd700','#00c2a8','#ff2e63','#ffd700'][i];x.beginPath();x.arc(dx*1.25,-42+Math.abs(dx)*.35,6,0,7);x.fill();x.strokeStyle='#fff';x.lineWidth=1;x.stroke();x.strokeStyle='#ffd700';x.lineWidth=3});
 x.fillStyle='#8f1239';x.beginPath();x.ellipse(0,-4,30,13,0,Math.PI,0);x.fill();x.stroke();
 x.fillStyle='#ffd700';x.beginPath();x.arc(0,-16,8,0,7);x.fill();x.fillStyle='#e11d48';x.beginPath();x.arc(0,-16,4,0,7);x.fill();
 [-24,-12,12,24].forEach(dx=>{x.strokeStyle='#ffd700';x.beginPath();x.moveTo(dx,2);x.lineTo(dx,18);x.stroke();x.fillStyle='#fff';x.beginPath();x.arc(dx,21,3,0,7);x.fill()}); // 珠帘流苏
 x.restore()}
function operaFace(c,cx,cy){let n=c.name;
 // 戏服身段
 let robe={花旦:'#e11d48',水袖:'#f472b6',老旦:'#7c3aed',彩旦:'#f59e0b',小生:'#2563eb',武生:'#0f766e',老生:'#92400e',净角:'#111827',丑角:'#16a34a'}[n]||'#c9184a';
 x.fillStyle=robe;x.beginPath();x.moveTo(cx-34,cy+58);x.quadraticCurveTo(cx-28,cy+18,cx-13,cy+12);x.lineTo(cx+13,cy+12);x.quadraticCurveTo(cx+28,cy+18,cx+34,cy+58);x.closePath();x.fill();
 robePattern(cx-34,cy+12,68,48,robe);
 if(['花旦','水袖','彩旦','老旦'].includes(n))waterSleeves(cx,cy+22,robe);
 if(n=='武生'){x.strokeStyle='#e5e7eb';x.lineWidth=4;x.beginPath();x.moveTo(cx+28,cy+42);x.lineTo(cx+52,cy-28);x.stroke();x.fillStyle='#e11d48';x.beginPath();x.moveTo(cx+52,cy-28);x.lineTo(cx+38,cy-14);x.lineTo(cx+50,cy-10);x.closePath();x.fill()} // 红缨枪
 // 脸
 let skin=n=='净角'?'#b91c1c':n=='丑角'?'#fff7ed':'#ffe4d6';
 x.fillStyle=skin;x.beginPath();x.ellipse(cx,cy,19,23,0,0,7);x.fill();x.strokeStyle='rgba(90,40,20,.5)';x.lineWidth=1;x.stroke();
 if(n=='净角'){ // 脸谱:黑眉白眼窝金纹
  x.fillStyle='#111';x.beginPath();x.ellipse(cx,cy-13,19,9,0,Math.PI,0);x.fill();
  x.fillStyle='#fff';[-9,9].forEach(dx=>{x.beginPath();x.ellipse(cx+dx,cy-3,7,5,0,0,7);x.fill()});
  x.strokeStyle='#ffd700';x.lineWidth=2.4;x.beginPath();x.moveTo(cx,cy-20);x.lineTo(cx,cy+4);x.stroke();
  x.beginPath();x.arc(cx,cy+12,10,.15*Math.PI,.85*Math.PI);x.stroke();
  [-14,14].forEach(dx=>{x.fillStyle='#111';x.beginPath();x.arc(cx+dx,cy+8,5,0,7);x.fill()});
 } else if(n=='丑角'){ // 豆腐块白鼻梁
  x.fillStyle='#fff';x.beginPath();x.ellipse(cx,cy+1,10,13,0,0,7);x.fill();x.strokeStyle='#111';x.stroke();
  x.fillStyle='#e11d48';x.beginPath();x.arc(cx-13,cy+8,5,0,7);x.arc(cx+13,cy+8,5,0,7);x.fill();
 } else {
  // 行当妆容:胭脂眼影+柳叶眉+樱唇
  x.fillStyle='rgba(244,114,182,.75)';[-9,9].forEach(dx=>{x.beginPath();x.ellipse(cx+dx,cy-5,7,4,-.3*Math.sign(dx),0,7);x.fill()});
  x.strokeStyle='#2b1608';x.lineWidth=2.2;[-1,1].forEach(d=>{x.beginPath();x.moveTo(cx+d*3,cy-10);x.quadraticCurveTo(cx+d*10,cy-14,cx+d*15,cy-9);x.stroke()}); // 眉
  x.fillStyle='rgba(244,114,182,.55)';[-13,13].forEach(dx=>{x.beginPath();x.arc(cx+dx,cy+7,5,0,7);x.fill()}); // 腮红
  x.fillStyle='#be123c';x.beginPath();x.ellipse(cx,cy+13,5,2.6,0,0,7);x.fill(); // 唇
  if(n=='老旦'||n=='老生'){x.strokeStyle='rgba(90,60,40,.7)';x.lineWidth=1;[-1,1].forEach(d=>{x.beginPath();x.moveTo(cx+d*6,cy+8);x.quadraticCurveTo(cx+d*11,cy+11,cx+d*14,cy+9);x.stroke()})} // 法令纹
 }
 // 眼睛(净角已画眼窝)
 x.fillStyle='#111';[-8,8].forEach(dx=>{x.beginPath();x.ellipse(cx+dx,cy-2,2.6,3.4,0,0,7);x.fill()});
 x.strokeStyle='#111';x.lineWidth=1.6;[-1,1].forEach(d=>{x.beginPath();x.moveTo(cx+d*5,cy-5);x.quadraticCurveTo(cx+d*10,cy-7,cx+d*13,cy-4);x.stroke()}); // 眼线吊梢
 // 头面/冠帽/髯口
 if(['花旦','水袖','彩旦'].includes(n))phoenixCrown(cx,cy-18,n=='彩旦'?.82:1);
 else if(n=='老旦'){x.fillStyle='#1f2937';x.beginPath();x.ellipse(cx,cy-17,20,11,0,Math.PI,0);x.fill();x.fillStyle='#e5e7eb';x.beginPath();x.arc(cx,cy-27,8,0,7);x.fill();x.strokeStyle='#ffd700';x.beginPath();x.moveTo(cx-8,cy-24);x.lineTo(cx+10,cy-30);x.stroke()} // 银发髻+簪
 else if(n=='小生'){x.fillStyle='#111827';x.beginPath();x.ellipse(cx,cy-16,20,12,0,Math.PI,0);x.fill();x.fillRect(cx-20,cy-18,40,6);
  [-1,1].forEach(d=>{x.strokeStyle='#f8fafc';x.lineWidth=3;x.beginPath();x.moveTo(cx+d*18,cy-18);x.quadraticCurveTo(cx+d*38,cy-34,cx+d*44,cy-8);x.stroke()})} // 巾+飘带
 else if(n=='武生'){x.fillStyle='#0f766e';x.beginPath();x.ellipse(cx,cy-16,21,12,0,Math.PI,0);x.fill();
  [-1,1].forEach(d=>{x.strokeStyle='#ffd700';x.lineWidth=3;x.beginPath();x.moveTo(cx+d*12,cy-24);x.quadraticCurveTo(cx+d*42,cy-58,cx+d*50,cy-24);x.stroke();
   x.fillStyle='#e11d48';x.beginPath();x.arc(cx+d*50,cy-24,5,0,7);x.fill()})} // 翎子
 else if(n=='净角'||n=='丑角'){x.fillStyle='#111';x.beginPath();x.ellipse(cx,cy-18,21,11,0,Math.PI,0);x.fill();x.fillStyle='#ffd700';x.beginPath();x.arc(cx,cy-25,6,0,7);x.fill()}
 if(n=='老生'||n=='净角'){ // 三绺髯
  x.fillStyle=n=='净角'?'#111':'#d6d3d1';[-11,0,11].forEach(dx=>{x.beginPath();x.moveTo(cx+dx-6,cy+16);x.quadraticCurveTo(cx+dx,cy+52,cx+dx+6,cy+16);x.closePath();x.fill()});
  x.strokeStyle='rgba(0,0,0,.25)';[-6,0,6].forEach(dx=>{x.beginPath();x.moveTo(cx+dx,cy+18);x.lineTo(cx+dx,cy+44);x.stroke()})}
 if(n=='丑角'){x.fillStyle='#111';x.beginPath();x.arc(cx-16,cy-20,7,0,7);x.arc(cx+16,cy-20,7,0,7);x.fill()} // 双髻
}
function operaProp(c,cx,cy){let n=c.name;x.save();x.translate(cx,cy);
 if(n.includes('花鼓')&&c.type=='Instrument'||n=='司鼓'){ // 花鼓+鼓槌
  x.fillStyle='#b91c1c';x.beginPath();x.ellipse(0,8,42,30,0,0,7);x.fill();x.fillStyle='#fff7ed';x.beginPath();x.ellipse(0,2,42,17,0,0,7);x.fill();x.strokeStyle='#92400e';x.lineWidth=3;x.stroke();
  x.fillStyle='#e11d48';for(let i=0;i<8;i++){x.beginPath();x.arc(-35+i*10,20,3,0,7);x.fill()}
  x.strokeStyle='#92400e';x.lineWidth=5;[-1,1].forEach(d=>{x.beginPath();x.moveTo(d*44,-34);x.lineTo(d*12,-4);x.stroke();x.fillStyle='#ffd700';x.beginPath();x.arc(d*44,-34,6,0,7);x.fill()});
 } else if(n.includes('锣')){ // 大锣
  let gg=x.createRadialGradient(-10,-12,5,0,0,46);gg.addColorStop(0,'#fef3c7');gg.addColorStop(.6,'#d4a017');gg.addColorStop(1,'#92400e');x.fillStyle=gg;x.beginPath();x.arc(0,0,44,0,7);x.fill();
  x.strokeStyle='#7c2d12';x.lineWidth=3;[34,24].forEach(r=>{x.beginPath();x.arc(0,0,r,0,7);x.stroke()});
  x.fillStyle='#b45309';x.beginPath();x.arc(0,0,11,0,7);x.fill();x.strokeStyle='#e11d48';x.lineWidth=4;x.beginPath();x.moveTo(-30,-38);x.quadraticCurveTo(0,-56,30,-38);x.stroke();
 } else if(n=='二胡'){x.fillStyle='#7c2d12';x.beginPath();x.ellipse(-18,30,17,13,0,0,7);x.fill();x.strokeStyle='#451a03';x.lineWidth=5;x.beginPath();x.moveTo(-12,24);x.lineTo(28,-42);x.stroke();
  x.strokeStyle='#fde68a';x.lineWidth=1.4;[-3,3].forEach(o=>{x.beginPath();x.moveTo(-18+o,30);x.lineTo(28+o,-42);x.stroke()});
  x.strokeStyle='#e5e7eb';x.lineWidth=2.4;x.beginPath();x.moveTo(-42,-8);x.lineTo(34,38);x.stroke();x.fillStyle='#ffd700';x.beginPath();x.arc(30,-44,6,0,7);x.fill();
 } else if(n=='唢呐'){x.fillStyle='#92400e';x.beginPath();x.moveTo(-42,30);x.lineTo(24,-24);x.lineTo(34,-14);x.lineTo(-24,42);x.closePath();x.fill();
  x.fillStyle='#d4a017';x.beginPath();x.ellipse(-36,34,20,12,.7,0,7);x.fill();x.fillStyle='#111';for(let i=0;i<5;i++){x.beginPath();x.arc(-16+i*11,22-i*10,3,0,7);x.fill()}
  x.strokeStyle='#e11d48';x.lineWidth=3;x.beginPath();x.moveTo(28,-20);x.quadraticCurveTo(46,-6,40,12);x.stroke();
 } else if(c.type=='Aria'){ // 唱腔:水袖人物剪影+曲谱卷轴
  x.fillStyle='#fffbeb';x.fillRect(-46,-38,92,72);x.strokeStyle='#b45309';x.lineWidth=3;x.strokeRect(-46,-38,92,72);
  x.fillStyle='#92400e';[-46,46].forEach(dx=>{x.beginPath();x.ellipse(dx, -2,6,38,0,0,7);x.fill()});
  x.strokeStyle='rgba(120,53,15,.55)';x.lineWidth=1.4;for(let i=0;i<4;i++){x.beginPath();x.moveTo(-36,-24+i*16);x.lineTo(36,-24+i*16);x.stroke()}
  x.fillStyle='#6d28d9';x.font='bold 30px serif';x.textAlign='center';x.fillText('♪',-18,2);x.fillText('♫',16,20);x.textAlign='left';
  x.fillStyle='#be123c';x.font='bold 17px serif';x.textAlign='center';x.fillText(n.replace('唱腔·',''),0,30);x.textAlign='left';
 } else { // 光山物产:茶/银杏/月
  x.font='54px serif';x.textAlign='center';x.fillText(c.icon,0,22);x.textAlign='left';
  x.strokeStyle='rgba(255,215,0,.8)';x.lineWidth=2;x.beginPath();x.arc(0,0,42,0,7);x.stroke();
 }
 x.restore()}

function card(c,px,py,face=true){x.save();x.shadowColor='rgba(0,0,0,.55)';x.shadowBlur=14;x.shadowOffsetY=6;
 let cg=x.createLinearGradient(px,py,px,py+150);if(face){cg.addColorStop(0,'#fffdf4');cg.addColorStop(1,'#ffe9b8')}else{cg.addColorStop(0,'#a4133c');cg.addColorStop(1,'#5c0e24')}
 x.fillStyle=cg;rr(px,py,120,150,12);x.restore();x.strokeStyle='#ffd700';x.lineWidth=3;x.stroke();
 x.strokeStyle='rgba(164,19,60,.5)';x.lineWidth=1;x.beginPath();x.roundRect(px+5,py+5,110,140,9);x.stroke();
 if(!face){operaProp({name:'花鼓',type:'Instrument',icon:'🥁'},px+60,py+72);x.fillStyle='#ffd700';x.font='bold 17px serif';x.fillText('花鼓戏',px+32,py+122);return}
 let band={Role:'#c9184a',Instrument:'#e07a1f',Aria:'#6d28d9',Item:'#15803d'}[c.type]||'#7a1f2b';
 x.fillStyle=band;rr(px+5,py+5,110,26,8);x.fillStyle='#fff';x.font='bold 19px serif';x.fillText(c.name,px+10,py+25);
 x.font='11px serif';x.fillStyle='#555';x.fillText(c.en+' · '+c.type,px+10,py+45);
 let pg=x.createLinearGradient(px,py+48,px,py+112);pg.addColorStop(0,band);pg.addColorStop(1,'#2b0f1a');x.fillStyle=pg;rr(px+8,py+48,104,64,8);
 // 戏台小景:幕布+台板
 x.fillStyle='rgba(120,10,40,.9)';x.fillRect(px+8,py+48,14,64);x.fillRect(px+98,py+48,14,64);
 x.fillStyle='rgba(255,215,0,.85)';for(let i=0;i<5;i++){x.beginPath();x.arc(px+15+i*23,py+52,7,0,3.15);x.fill()}
 x.fillStyle='rgba(90,58,24,.95)';x.fillRect(px+8,py+104,104,8);
 if(c.type=='Role')operaFace(c,px+60,py+72);else operaProp(c,px+60,py+80);
 x.fillStyle='rgba(255,215,0,.9)';x.font='13px serif';x.fillText('✦',px+12,py+64);x.fillText('✦',px+98,py+64);
 x.font='11px serif';x.fillStyle='#333';x.fillText(c.desc,px+10,py+120);
 x.fillStyle='#2563eb';x.beginPath();x.arc(px+18,py+136,14,0,7);x.fill();x.strokeStyle='#fff';x.lineWidth=2;x.stroke();x.fillStyle='#fff';x.font='bold 16px serif';x.fillText(c.cost,px+13,py+142);
 if(c.atk||c.hp){x.fillStyle='#b91c1c';x.font='bold 17px serif';x.fillText('⚔'+c.atk+' ❤'+(c.curHp??c.hp),px+48,py+142)}}
function drawStage(){T+=.03;let g=x.createLinearGradient(0,0,0,800);g.addColorStop(0,'#1c0714');g.addColorStop(.55,'#4a1226');g.addColorStop(1,'#2b0f1a');x.fillStyle=g;x.fillRect(0,0,1280,800);
 // spotlights
 [320,640,960].forEach((lx,i)=>{let sway=Math.sin(T+i*2)*60;let lg=x.createLinearGradient(lx,0,lx+sway,700);lg.addColorStop(0,'rgba(255,230,150,.30)');lg.addColorStop(1,'rgba(255,230,150,0)');x.fillStyle=lg;x.beginPath();x.moveTo(lx-18,0);x.lineTo(lx+18,0);x.lineTo(lx+sway+190,720);x.lineTo(lx+sway-190,720);x.closePath();x.fill()});
 // stage floor
 let fg=x.createLinearGradient(0,640,0,800);fg.addColorStop(0,'#8a5a2b');fg.addColorStop(1,'#5a3a18');x.fillStyle=fg;x.fillRect(0,660,1280,140);
 x.strokeStyle='rgba(0,0,0,.35)';for(let i=0;i<9;i++){x.beginPath();x.moveTo(0,675+i*16);x.lineTo(1280,675+i*16);x.stroke()}
 x.fillStyle='rgba(255,215,0,.16)';x.beginPath();x.ellipse(640,690,430,42,0,0,7);x.fill();
 // backdrop: moon, pagoda （净居寺）, ginkgo, lake
 x.fillStyle='#ffeaa7';x.beginPath();x.arc(1080,150,42,0,7);x.fill();x.fillStyle='rgba(255,234,167,.18)';x.beginPath();x.arc(1080,150,74,0,7);x.fill();
 x.fillStyle='rgba(20,5,18,.75)';[0,1,2,3].forEach(i=>{let w=110-i*22;x.fillRect(150+i*11,470-i*62,w,54);x.beginPath();x.moveTo(138+i*11,472-i*62);x.lineTo(205,438-i*62);x.lineTo(272-i*11,472-i*62);x.closePath();x.fill()});
 x.strokeStyle='rgba(20,5,18,.8)';x.lineWidth=13;x.beginPath();x.moveTo(1030,660);x.quadraticCurveTo(1015,520,1055,430);x.stroke();
 x.fillStyle='rgba(212,160,23,.45)';for(let i=0;i<30;i++){let a=i*2.4,r=18+(i%5)*13;x.beginPath();x.arc(1045+Math.cos(a)*r*1.25,415+Math.sin(a)*r*.62,13+(i%4)*4,0,7);x.fill()}
 x.fillStyle='rgba(116,185,255,.14)';x.beginPath();x.ellipse(640,648,520,26,0,0,7);x.fill();
 x.fillStyle='rgba(255,215,0,.4)';x.font='bold 22px serif';'花鼓声声传光山'.split('').forEach((ch,i)=>x.fillText(ch,112,i*30+190));
 '锣鼓喧天贺丰年'.split('').forEach((ch,i)=>x.fillText(ch,1146,i*30+190));
 // curtains
 [0,1280].forEach((edge,side)=>{for(let i=0;i<4;i++){let px=side?edge-(i+1)*24:i*24;let cg=x.createLinearGradient(px,0,px+24,0);cg.addColorStop(0,'#5c0e24');cg.addColorStop(.5,'#c9184a');cg.addColorStop(1,'#5c0e24');x.fillStyle=cg;x.beginPath();x.moveTo(px,0);x.lineTo(px+24,0);x.quadraticCurveTo(px+11,400,px+(side?3:21),800);x.lineTo(px,800);x.closePath();x.fill()}});
 // valance + banner
 x.fillStyle='#8f1239';x.fillRect(0,0,1280,44);x.fillStyle='#ffd700';for(let i=0;i<32;i++){x.beginPath();x.arc(20+i*40,44,20,0,3.15);x.fillStyle=i%2?'#a4133c':'#c9184a';x.fill()}
 x.fillStyle='#ffd700';x.font='bold 26px serif';x.textAlign='center';x.fillText('🎭 光 山 花 鼓 戏 🎭',640,32);x.textAlign='left';
 // lanterns with glow+sway
 for(let i=0;i<6;i++){let lx=190+i*180+Math.sin(T*1.4+i)*6,ly=82+Math.cos(T+i)*4;
  x.strokeStyle='rgba(255,215,0,.6)';x.beginPath();x.moveTo(lx,44);x.lineTo(lx,ly-34);x.stroke();
  let rg=x.createRadialGradient(lx,ly,4,lx,ly,62);rg.addColorStop(0,'rgba(255,190,60,.55)');rg.addColorStop(1,'rgba(255,190,60,0)');x.fillStyle=rg;x.beginPath();x.arc(lx,ly,62,0,7);x.fill();
  x.fillStyle=i%2?'#e11d48':'#f59e0b';x.beginPath();x.ellipse(lx,ly,21,27,0,0,7);x.fill();x.strokeStyle='#ffd700';x.stroke();
  x.fillStyle='#fff';x.font='20px serif';x.font='16px serif';x.fillText('福',lx-8,ly+6);
  x.strokeStyle='#ffd700';x.beginPath();x.moveTo(lx,ly+27);x.lineTo(lx,ly+44);x.stroke()}
 // 戏台台口:台柱+匾额+上下场门
 [86,1154].forEach(px=>{let pg=x.createLinearGradient(px,44,px+40,44);pg.addColorStop(0,'#7f1d1d');pg.addColorStop(.5,'#dc2626');pg.addColorStop(1,'#7f1d1d');x.fillStyle=pg;x.fillRect(px,44,40,616);
  x.strokeStyle='#ffd700';x.lineWidth=2;x.strokeRect(px+3,47,34,610);
  x.fillStyle='#ffd700';x.font='bold 19px serif';(px<640?'出将':'入相').split('').forEach((ch,i)=>x.fillText(ch,px+10,150+i*28))});
 x.fillStyle='#1c0714';x.strokeStyle='#ffd700';x.lineWidth=3;x.beginPath();x.roundRect(500,52,280,44,8);x.fill();x.stroke();
 x.fillStyle='#ffd700';x.font='bold 28px serif';x.textAlign='center';x.fillText('光山花鼓戏院',640,84);x.textAlign='left';
 // 锣鼓架(舞台两侧)
 [170,1110].forEach((gx,i)=>{x.strokeStyle='#92400e';x.lineWidth=5;x.beginPath();x.moveTo(gx-34,640);x.lineTo(gx,520);x.lineTo(gx+34,640);x.moveTo(gx-38,545);x.lineTo(gx+38,545);x.stroke();
  let gg=x.createRadialGradient(gx-8,575,4,gx,585,42);gg.addColorStop(0,'#fef3c7');gg.addColorStop(1,'#b45309');x.fillStyle=gg;x.beginPath();x.arc(gx,585,40,0,7);x.fill();x.strokeStyle='#7c2d12';x.lineWidth=2;x.stroke();x.beginPath();x.arc(gx,585,14,0,7);x.stroke()});
 // footlights
 for(let i=0;i<12;i++){let lx=90+i*100,rg=x.createRadialGradient(lx,782,2,lx,782,34);rg.addColorStop(0,'rgba(255,220,120,.8)');rg.addColorStop(1,'rgba(255,220,120,0)');x.fillStyle=rg;x.beginPath();x.arc(lx,782,34,0,7);x.fill()}}
function drawAll(){x.save();if(shake>0){x.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);shake*=.85;if(shake<.4)shake=0}drawStage();
 if(state=='title'){x.fillStyle='#ffd700';x.font='bold 72px serif';x.textAlign='center';x.fillText('光山花鼓戏',640,260);
  x.font='40px serif';x.fillText('Huagu Opera Duel',640,330);x.fillStyle='#fff';x.font='24px serif';
  x.fillText('Card battle of roles, drums & arias from Guangshan',640,400);
  x.fillText('点击/空格开始单人3幕 · 下方四人聚会 · 点牌出牌',640,450);x.font='19px serif';x.fillStyle='#ffd700';x.fillText('♪ 戏曲乐队 BGM:板鼓·花鼓·锣·钹·二胡·唢呐·笛子 · M 静音',640,482);x.fillStyle='#fff';x.textAlign='left';
  [0,3,4,10].forEach((ci,i)=>{x.save();x.translate(430+i*140,445);x.rotate((i-1.5)*.09);card(CARDS[ci],-60,0);x.restore()});fx();x.restore();return}
 x.fillStyle='rgba(0,0,0,.45)';rr(105,88,300,44,10);rr(880,88,300,44,10);rr(105,712,430,44,10);
 x.fillStyle='#fff';x.font='bold 24px serif';
 x.fillText('第'+level+'幕/3  分数 '+score,120,118);
 x.fillText('对手戏班 ❤ '+ehp+(eshield?' 🛡'+eshield:''),895,118);
 x.fillStyle='#e11d48';rr(895,124,260,7,4);x.fillStyle='#2ed573';rr(895,124,260*Math.max(0,ehp)/(11+level*4),7,4);
 x.fillStyle='#fff';x.fillText('你 ❤ '+php+(pshield?' 🛡'+pshield:'')+'  法力 '+'●'.repeat(mana)+'○'.repeat(maxMana-mana),120,742);
 x.fillStyle='#e11d48';rr(120,748,260,7,4);x.fillStyle='#2ed573';rr(120,748,260*Math.max(0,php)/30,7,4);
 x.font='20px serif';x.fillStyle='#ffd700';x.fillText(msg,400,775);
 ehand.slice(0,5).forEach((c,i)=>card(c,340+i*130,105,false));
 for(let i=0;i<5;i++){x.strokeStyle='rgba(255,215,0,.35)';x.setLineDash([6,6]);x.beginPath();x.roundRect(400+i*130,265,120,150,12);x.stroke();x.setLineDash([])}eboard.forEach((c,i)=>card(c,400+i*130,265+Math.sin(T*2+i)*3));
 for(let i=0;i<5;i++){x.strokeStyle='rgba(255,215,0,.35)';x.setLineDash([6,6]);x.beginPath();x.roundRect(400+i*130,425,120,150,12);x.stroke();x.setLineDash([])}board.forEach((c,i)=>card(c,400+i*130,425+Math.sin(T*2+i+2)*3));
 hand.forEach((c,i)=>{let lift=i==hover?26:0,px=handX(i,hand.length);if(c.cost<=mana){x.save();x.shadowColor='#ffd700';x.shadowBlur=22;card(c,px,585-lift);x.restore()}else card(c,px,585-lift)});
 // end turn btn (drawn top right area above hand overlap fix: place right)
 x.fillStyle='#d4a017';rr(1120,500,140,60,12);x.fillStyle='#000';x.font='bold 20px serif';x.fillText('结束回合',1140,538);fx();
 if(!(state=='win'||state=='lose'||state=='levelwin'))x.restore();
 if(state=='win'||state=='lose'||state=='levelwin'){x.fillStyle='rgba(0,0,0,.7)';x.fillRect(0,0,1280,800);x.fillStyle='#ffd700';x.font='bold 64px serif';x.textAlign='center';
  x.fillText(state=='win'?'🏆 Grand Finale Won!':state=='lose'?'Curtain Falls...':'Stage Clear!',640,360);
  x.fillStyle='#fff';x.font='28px serif';x.fillText('Score '+score+' · Click to continue',640,440);x.textAlign='left'}x.restore()}
cv.onclick=e=>{let r=cv.getBoundingClientRect(),mx=(e.clientX-r.left)*1280/r.width,my=(e.clientY-r.top)*800/r.height;
 if(state=='title'){if(my>612&&my<668&&mx>340&&mx<940)return;start(1);return}
 if(state=='levelwin'){start(level+1);return}
 if(state=='win'||state=='lose'){state='title';return}
 if(mx>1120&&my>500&&my<560){endTurn();return}
 for(let i=hand.length-1;i>=0;i--){let px=handX(i,hand.length);if(mx>px&&mx<px+120&&my>555&&my<735){playCard(i);break}}};
addEventListener('keydown',e=>{if(e.code=='Space'){if(state=='title')start(1);else if(state=='levelwin')start(level+1);else if(state=='win'||state=='lose')state='title'}
 if(e.key>='1'&&e.key<='9')playCard(+e.key-1); if(e.key=='Enter'&&state=='play')endTurn()});
window.__game={get state(){return state},start,playCard,endTurn,get php(){return php},get ehp(){return ehp},get hand(){return hand},get level(){return level},get board(){return board},get eboard(){return eboard},get mana(){return mana}};
setInterval(()=>drawAll(),50);drawAll();
// ===== Four-player party mode =====
let party=null,partyHuman=1;
function startParty(humans){partyHuman=humans;party={cur:0,round:1,msg:'',players:['花旦队','小生队','老生队','丑角队'].map((n,i)=>({name:n,human:i<humans,hp:28,mana:3,maxMana:3,hand:makeDeck().splice(0,4),deck:makeDeck(),board:[],alive:true,shield:0}))};state='party';startBGM();party.msg=party.players[0].name+' 出牌';drum();turnBanner(party.players[0].name+' 的回合');if(!party.players[0].human)setTimeout(partyAI,800)}
function partyNext(){let p=party;do{p.cur=(p.cur+1)%4;if(p.cur==0)p.round++}while(!p.players[p.cur].alive);
 let pl=p.players[p.cur];pl.maxMana=Math.min(10,pl.maxMana+ (p.round>1?1:0));pl.mana=pl.maxMana;if(pl.deck.length)pl.hand.push(pl.deck.pop());
 p.msg=pl.name+(pl.human?' 出牌':' AI思考...');turnBanner(pl.name+' 的回合');if(!pl.human)setTimeout(partyAI,700)}
function partyPlay(i){if(state!='party')return;let p=party,pl=p.players[p.cur],c=pl.hand[i];if(!c||c.cost>pl.mana)return;if((c.atk||c.hp)&&pl.board.length>=5)return;
 pl.mana-=c.cost;pl.hand.splice(i,1);flyCard(c,handX(i,pl.hand.length+1),470,60+p.cur*315,230);skillFx(c.name+'!',c.type=='Aria'?'#c084fc':'#ffd700',LYRICS[c.name]||'');cardSfx(c);
 let targets=p.players.filter((q,j)=>j!=p.cur&&q.alive),t=(pl.human||Math.random()<.5)?targets[Math.random()*targets.length|0]:targets.reduce((m,q)=>q.hp<m.hp?q:m,targets[0]);
 if(c.spell&&t){let d=c.spell,ab=Math.min(t.shield||0,d);t.shield=(t.shield||0)-ab;t.hp-=(d-ab);p.msg=pl.name+' '+c.name+' 打 '+t.name+' -'+c.spell;burst(640,300,'#ff4757',36);floater('-'+c.spell,600,280,'#ff6b81');shake=8}
 if(c.buff)pl.board.forEach(b=>b.atk+=c.buff);if(c.aoe){p.players.forEach((q,j)=>{if(j!=p.cur&&q.alive){q.board.forEach(b=>b.curHp-=c.aoe);q.board=q.board.filter(b=>b.curHp>0);{let d=1,ab=Math.min(q.shield||0,d);q.shield=(q.shield||0)-ab;q.hp-=(d-ab)}}});gong(true);burst(640,300,'#ffa502',60)}if(c.shield){pl.shield=(pl.shield||0)+c.shield;floater('🛡+'+c.shield,120+p.cur*315,200,'#74b9ff')}if(c.heal)pl.hp=Math.min(28,pl.hp+c.heal);
 if(c.draw)for(let k=0;k<c.draw&&pl.deck.length;k++)pl.hand.push(pl.deck.pop());
 if(c.atk||c.hp){pl.board.push({...c,curHp:c.hp});p.msg=pl.name+' 上场 '+c.name;burst(200+p.cur*315,260,'#ffd700',24);floater(c.icon+' 登场!',160+p.cur*315,200)}
 partyCheck()}
function partyAttack(){let p=party,pl=p.players[p.cur];if(pl.board.length&&audio()){let t=AC.currentTime;banGu(t,.3,sfxBus);boHit(t+.08,.1,false,sfxBus)}
 pl.board.forEach(c=>{let ts=p.players.filter((q,j)=>j!=p.cur&&q.alive);if(!ts.length)return;let t=ts.reduce((m,q)=>q.hp<m.hp?q:m,ts[0]);
  if(t.board.length){t.board[0].curHp-=c.atk;floater('-'+c.atk,120+party.players.indexOf(t)*315,250,'#ff6b81');if(t.board[0].curHp<=0)t.board.shift()}else{let d=c.atk,ab=Math.min(t.shield||0,d);t.shield=(t.shield||0)-ab;t.hp-=(d-ab);floater('-'+d,120+party.players.indexOf(t)*315,220,'#ff6b81')}});
 partyCheck()}
function partyEnd(){partyAttack();if(state!='party')return;partyNext()}
function partyAI(){if(state!='party')return;let pl=party.players[party.cur];
 pl.hand.sort((a,b)=>((pl.hp<10&&b.heal?99:b.cost)-(pl.hp<10&&a.heal?99:a.cost)));for(let i=0;i<pl.hand.length&&state=='party';){let before=pl.hand.length;if(pl.hand[i].cost<=pl.mana)partyPlay(i);if(pl.hand.length>=before)i++}
 setTimeout(()=>{if(state=='party')partyEnd()},500)}
function partyCheck(){party.players.forEach((pl,i)=>{if(pl.hp<=0&&pl.alive){pl.alive=false;skillFx(pl.name+' 出局!','#ff6b81');gong(true);burst(160+i*315,260,'#ff4757',70);floater('💀 淘汰',100+i*315,220,'#ff6b81');shake=14}});
 let alive=party.players.filter(pl=>pl.alive);
 if(alive.length<=1){state='partywin';party.winner=alive[0]?alive[0].name:'平局';fanfare()}}
function drawParty(){x.save();if(shake>0){x.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);shake*=.85;if(shake<.4)shake=0}drawStage();
 x.fillStyle='#ffd700';x.font='bold 30px serif';x.fillText('🎉 四人聚会 · 第'+party.round+'轮 · 淘汰制',390,128);
 party.players.forEach((pl,i)=>{let px=30+i*315,py=178;
  x.fillStyle=i==party.cur?'rgba(255,215,0,.20)':'rgba(0,0,0,.42)';rr(px-8,py-32,300,252,14);
  if(i==party.cur){x.strokeStyle='#ffd700';x.lineWidth=3;x.stroke()}
  x.fillStyle=i==party.cur?'#ffd700':'#fff';x.font='bold 24px serif';
  x.fillText((i==party.cur?'▶ ':'')+pl.name+(pl.human?'(真人)':'(AI)')+' ❤'+pl.hp+(pl.shield?' 🛡'+pl.shield:'')+(pl.alive?'':' 💀出局'),px,py);x.fillStyle='#e11d48';rr(px,py+8,240,8,4);x.fillStyle=pl.alive?'#2ed573':'#555';rr(px,py+8,240*Math.max(0,pl.hp)/28,8,4);
  x.font='18px serif';x.fillText('法力 '+'●'.repeat(pl.mana),px,py+30);
  pl.board.slice(-3).forEach((c,j)=>{x.save();x.translate(px+j*52,py+48);x.scale(.72,.72);card(c,0,0);x.restore()});if(!pl.board.length){x.fillStyle='rgba(255,255,255,.55)';x.font='18px serif';x.fillText('🥁 舞台待上场',px,py+110)}
  x.fillStyle='#fff';x.font='16px serif';x.fillText('场上'+pl.board.length+' 手牌'+pl.hand.length,px,py+220)});
 let pl=party.players[party.cur];
 x.fillStyle='#ffd700';x.font='22px serif';x.fillText(party.msg,30,425);
 if(pl.human)pl.hand.forEach((c,i)=>{let lift=i==hover?26:0,px=handX(i,pl.hand.length);if(c.cost<=pl.mana){x.save();x.shadowColor='#ffd700';x.shadowBlur=22;card(c,px,470-lift);x.restore()}else card(c,px,470-lift)});
 x.fillStyle='#d4a017';rr(1120,470,140,60,12);x.fillStyle='#000';x.font='bold 20px serif';x.fillText('结束回合',1130,508);fx();x.restore();
 if(state=='partywin'){x.fillStyle='rgba(0,0,0,.7)';x.fillRect(0,0,1280,800);x.fillStyle='#ffd700';x.font='bold 64px serif';x.textAlign='center';x.fillText('🏆 '+party.winner+' 获胜!',640,400);x.textAlign='left'}}
let _drawAll=drawAll;drawAll=function(){if(state=='party'||state=='partywin'){drawParty();return}_drawAll();
 if(state=='title'){x.fillStyle='#d4a017';rr(340,612,260,56,12);rr(680,612,260,56,12);x.fillStyle='#000';x.font='bold 22px serif';x.fillText('四人:1真人+3AI',370,648);x.fillText('四人:同屏轮流',720,648)}};
cv.addEventListener('click',e=>{let r=cv.getBoundingClientRect(),mx=(e.clientX-r.left)*1280/r.width,my=(e.clientY-r.top)*800/r.height;
 if(state=='title'&&my>612&&my<668){if(mx>340&&mx<600)startParty(1);if(mx>680&&mx<940)startParty(4);return}
 if(state=='partywin'){state='title';return}
 if(state!='party')return;let pl=party.players[party.cur];if(!pl.human)return;
 if(mx>1120&&my>470&&my<530){partyEnd();return}
 pl.hand.forEach((c,i)=>{let px=handX(i,pl.hand.length);if(mx>px&&mx<px+120&&my>440&&my<620)partyPlay(i)})});
cv.addEventListener('mousemove',e=>{let r=cv.getBoundingClientRect(),mx=(e.clientX-r.left)*1280/r.width,my=(e.clientY-r.top)*800/r.height;hover=-1;let hy=state=='party'?470:585;let hh=state=='party'&&party?party.players[party.cur].hand:hand;hh.forEach((c,i)=>{let px=handX(i,hh.length);if(mx>px&&mx<px+120&&my>hy-30&&my<hy+150)hover=i})});
window.__party={startParty,partyPlay,partyEnd,get party(){return party},get state(){return state}};
