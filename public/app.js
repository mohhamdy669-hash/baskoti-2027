'use strict';
const stage = document.querySelector('#stage');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const yearDate = new Date('2027-01-01T00:00:00+02:00');
let countdownInterval, gameInterval, memoryTimer, spinTimer, game = null, active = 0, lastScore = 0;
let quizIndex=0, memory=null, puzzle=null, secret=null, prize=null, slideTimer=null;
const photos=Array.isArray(window.LOVE_PHOTOS)?window.LOVE_PHOTOS.filter(p=>p&&typeof p.src==='string'&&p.src.startsWith('photos/')):[];
const photoSource=p=>window.PHOTO_DATA?.[p.src]||p.src;
const escapeHTML=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const engagementPhoto=photos.find(p=>p.engagement);
const puzzlePhoto=photos.find(p=>p.puzzle)||photos[0];
const coverPhoto=photos.find(p=>p.cover)||photos[0];
let songIndex=0, songScore=0, songAnswered=false, bestDay=null;
let musicOptOut=false;
const music=document.querySelector("#bg-music"), musicToggle=document.querySelector("#music-toggle");
function syncMusic(){
  const playing=!music.paused;musicToggle.classList.toggle("playing",playing);
  musicToggle.setAttribute("aria-pressed",String(playing));musicToggle.setAttribute("aria-label",playing?"وقفي الموسيقى":"شغلي الموسيقى");
  musicToggle.title=playing?"وقفي الموسيقى":"شغلي الموسيقى";
  musicToggle.querySelector(".music-label").textContent=playing?"إيقاف":"الموسيقى";
}
function startMusic(){music.volume=.48;try{const request=music.play();if(request&&request.catch)request.catch(()=>syncMusic());}catch(e){syncMusic();}}
musicToggle.onclick=()=>{if(music.paused){musicOptOut=false;startMusic()}else{musicOptOut=true;music.pause()}};
music.addEventListener("play",syncMusic);music.addEventListener("pause",syncMusic);
music.addEventListener("error",()=>{musicToggle.disabled=true;musicToggle.title="الموسيقى مش متاحة دلوقتي";syncMusic();musicToggle.setAttribute("aria-label","الموسيقى مش متاحة");musicToggle.querySelector(".music-label").textContent="غير متاحة"});

for(let i=0;i<70;i++){
  const star=document.createElement('span'); star.className='star';
  const size=Math.random()*2.5+.8;
  Object.assign(star.style,{left:Math.random()*100+'%',top:Math.random()*100+'%',width:size+'px',height:size+'px'});
  star.style.setProperty('--duration',2+Math.random()*4+'s');
  star.style.setProperty('--delay',-Math.random()*5+'s');
  document.querySelector('#stars').append(star);
}
function currentStep(n){
  active=n; clearInterval(countdownInterval); clearInterval(gameInterval); clearTimeout(memoryTimer); clearTimeout(spinTimer); clearInterval(slideTimer); slideTimer=null;
  document.querySelectorAll('.step').forEach((el,i)=>{
    el.classList.toggle('current',i===n);el.classList.toggle('done',i<n);
    el.querySelector('span').textContent=i<n?'✓':['١','٢','٣','٤','٥','٦','٧','٨','٩','١٠'][i];
    if(i===n)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current');
  });
}
function render(html,focus=true){
  stage.innerHTML='<div class="view">'+html+'</div>';
  if(focus){const h=stage.querySelector('h1,h2'); if(h){h.tabIndex=-1;h.focus({preventScroll:true});} window.scrollTo({top:0,behavior:'instant'});}
}
function showIntro(focus=false){
  currentStep(0);
  render(`
  <div class="kicker"><span class="dot"></span> حاجة صغيرة من <bdi dir="ltr" class="nickname">hamoditch</bdi> لبسكوتي</div>
  <div class="hero-year" aria-label="2027"><span class="spark s1">✦</span><span class="spark s2">♥</span><span class="spark s3">✧</span><span class="spark s4">✦</span><span class="number">2027</span></div>
  <h1>يا <span class="pink">بسكوتي</span>، جاهزة؟</h1>
  <p class="subtitle">قولت أعملك حاجة مختلفة السنة دي يا تويتي. ٨ ألعاب وتحديات كده هتلعبيهم وفي الآخر فيه مفاجأة ليكي. ومتقلقيش من النتيجة، إنتي كسبانة قلبي من زمان 😂❤️</p>
  ${coverPhoto?`<div class="intro-photo"><img src="${photoSource(coverPhoto)}" alt="صورتنا سوا"><span>من 2026 لكل السنين الجاية ♡</span></div>`:''}
  <div id="countdown" class="countdown"></div><div class="count-caption" id="count-caption">العد التنازلي للسنة الجديدة · بتوقيت مصر</div>
  <div class="actions" style="margin-top:0"><button class="primary" id="begin">يلا بينا يا بسكوتي 💌 <span aria-hidden="true">←</span></button></div>
  <p class="micro">ملحوظة: لو ضحكتي، كده أنا كسبت.</p>`,focus);
  document.querySelector('#begin').onclick=()=>{quizIndex=0;lastScore=0;prize=null;bestDay=null;songIndex=0;songScore=0;if(!musicOptOut&&music.paused)startMusic();showQuiz()};
  function tick(){
    const el=document.querySelector('#countdown'); if(!el)return;
    const secs=Math.max(0,Math.ceil((yearDate-Date.now())/1000));
    if(!secs){el.classList.add('live');el.textContent='🎉 أهلًا بالسنة الجديدة يا أحلى نهى!';document.querySelector('#count-caption').hidden=true;return;}
    const data=[[Math.floor(secs/86400),'يوم'],[Math.floor(secs/3600)%24,'ساعة'],[Math.floor(secs/60)%60,'دقيقة'],[secs%60,'ثانية']];
    el.innerHTML=data.map(([n,t])=>`<div class="count-cell"><b>${String(n).padStart(2,'0')}</b><small>${t}</small></div>`).join('');
  }
  tick(); countdownInterval=setInterval(tick,1000);
}
const questions=[
  {emoji:'🤗',title:'أول ما نتقابل بعد ما نكون وحشنا بعض…',sub:'هتعملي إيه في أول خمس ثواني؟ خلي بالك أنا مستني الإجابة 😌',choices:[
    {emoji:'🫂',label:'هجري عليك وأحضنك جامد',response:'ما تستنيش خمس ثواني يا حبيبتي! أنا أصلًا مستني الحضن ده من دلوقتي.'},
    {emoji:'🥹',label:'هضحك وأعيط في نفس الوقت',response:'وأنا همسح دموعك وأضحّكك… وبعدها هنفضل ماسكين في بعض.'},
    {emoji:'😏',label:'هقولك وحشتني… جبتلي إيه طيب؟',response:'يا بسكوتي أنا الهدية 😂 بس أكيد فيه حاجة حلوة ليكي برضه.'},
    {emoji:'💋',label:'مش هتكلم، هديك بوسة',response:'أهو كده وفرتي علينا كلام كتير! دي أحلى بداية لخروجة.'}
  ]},
  {emoji:'🍕',title:'لو طلبنا أكل وإنتي قولتي «مش جعانة»…',sub:'بعد خمس دقايق الأكل وصل. إيه السيناريو المتوقع؟ 😂',choices:[
    {emoji:'🍟',label:'هاخد بطاطساية بس… وبعدين التانية',response:'عارف كلمة «بس» دي! هطلب بطاطس زيادة من البداية 😂'},
    {emoji:'😇',label:'هسيبك تاكل براحتك طبعًا',response:'إجابة جميلة جدًا… بس أنا مش مصدقها أوي يا تويتي 😂'},
    {emoji:'🍔',label:'هنقسم الأكل بالنص عشان العدل',response:'اتفقنا: النص الكبير ليكي والنص التاني برضه ليكي، وأنا هتفرج.'},
    {emoji:'🤭',label:'هقولك لأ ده أنا مش عاجبني أكلي، بدّل معايا',response:'حاضر يا ست الكل. أنا أصلًا بطلب علشانك من غير ما أعرف!'}
  ]},
  {emoji:'🎬',title:'في بيتنا الجديد، مين هيختار الفيلم؟',sub:'تخيلي ليلة الجمعة، قاعدين على الكنبة ومعانا كل السناكس…',choices:[
    {emoji:'👑',label:'أنا طبعًا، الريموت بتاعي',response:'خلاص يا ملكة البيت، الريموت ليكي… وأنا جنبيكي وده كفاية.'},
    {emoji:'⚽',label:'إنت، بس مفيش ماتش النهارده!',response:'أوعدك أحاول أنسى الكورة… بس لو فيه جول هتعرفي من وشي 😂'},
    {emoji:'😴',label:'هنختار سوا وبعدين هنام بعد أول عشر دقايق',response:'هسيبك تنامي على كتفي وأكمّل الفيلم… وأحكيلك النهاية تاني يوم.'},
    {emoji:'🍿',label:'مش مهم الفيلم، المهم ناكل ونرغي',response:'دي خروجة البيت المفضلة عندي، فيلم وحضن ورغي من غير ما نحس بالوقت.'}
  ]},
  {emoji:'✈️',title:'لو قلتلك نسرق يوم كامل لينا إحنا الاتنين…',sub:'من غير شغل ومن غير مواعيد، هتختاري نعمل إيه؟',choices:[
    {emoji:'🌅',label:'نروح البحر ونقعد لحد الغروب',response:'أحلى خروجة! والبحر يبقى شاهد على الرغي والضحك اللي مبيخلصش معاكي.'},
    {emoji:'🍽️',label:'نفطر ونتغدى ونتعشى برّه',response:'ثلاث خروجات في يوم واحد؟ دي مش إجازة، دي جولة مطاعم يا بسكوتي 😂'},
    {emoji:'🚗',label:'نركب العربية ونلف وإحنا مشغلين الأغاني',response:'أحلى مشوار من غير وجهة… أكيد إنتي مسؤولة عن الـ playlist.'},
    {emoji:'🏠',label:'نقعد سوا ونقفل الموبايلات',response:'وأنا موافق جدًا! يوم كامل من غير أي دوشة، وإنتي جنبي بس.'}
  ]},
  {emoji:'💍',title:'إيه أكتر حاجة مستنياها من السنة الجديدة؟',sub:'نفسي أحققلك كل الاختيارات دي إن شاء الله يا قلبي ❤️',choices:[
    {emoji:'👰🏻',label:'يوم فرحنا ونبقى لبعض على طول',response:'آمين يا رب. نفسي أشوفك عروستي وأعيش معاكي العمر كله.'},
    {emoji:'🏠',label:'أول ليلة في بيتنا إحنا الاتنين',response:'نبدأ حكاية جديدة في بيتنا، ونخليه أكتر مكان بنحب نرجعله.'},
    {emoji:'🌍',label:'نسافر مع بعض ونعيش مغامرات كتير',response:'نلف الدنيا إيدينا في إيد بعض، وكل مكان يبقى لينا فيه ذكرى.'},
    {emoji:'🥰',label:'أصحى وألاقيك جنبي كل يوم',response:'دي أكتر حاجة نفسي فيها برضه… إنك تبقي أقرب حد ليا في كل تفاصيل يومي.'}
  ]}
];
function showQuiz(){
  currentStep(1);
  const q=questions[quizIndex];
  render(`
  <div class="kicker"><span class="dot"></span> اختبار إحنا عارفين بعض قد إيه · سؤال ${quizIndex+1} من ${questions.length}</div>
  <div class="quiz-dots" aria-hidden="true">${questions.map((_,i)=>`<i class="${i<=quizIndex?'on':''}"></i>`).join('')}</div>
  <div class="emoji-medallion" aria-hidden="true">${q.emoji}</div>
  <h2>${q.title}</h2>
  <p class="subtitle">${q.sub}</p>
  <div class="quiz-options">${q.choices.map((option,i)=>`<button class="option" data-answer="${i}" aria-pressed="false"><span class="option-emoji">${option.emoji}</span><span class="option-label">${option.label}</span></button>`).join('')}</div>
  <div class="reaction" id="reaction" role="status" hidden></div>
  <div class="actions"><button class="primary" id="quiz-next" disabled>${quizIndex<questions.length-1?'السؤال اللي بعده ←':'يلا نفتكر أحلى يوم في 2026 ←'}</button></div>`);
  stage.querySelectorAll('.option').forEach(btn=>btn.onclick=()=>{
    const i=Number(btn.dataset.answer);
    stage.querySelectorAll('.option').forEach(b=>{b.classList.add('answered');b.classList.toggle('selected',b===btn);b.setAttribute('aria-pressed',String(b===btn))});
    const r=document.querySelector('#reaction');r.hidden=false;r.textContent=q.choices[i].response;
    document.querySelector('#quiz-next').disabled=false;
  });
  document.querySelector('#quiz-next').onclick=()=>{quizIndex++;if(quizIndex<questions.length)showQuiz();else showBestDay();};
}
const dayOptions=[
  {emoji:'💍',title:'يوم خطوبتنا',sub:'اليوم اللي ابتدينا فيه خطوة جديدة سوا',special:true,response:'أيووووه! ده اليوم اللي عمري ما هنساه. ٧ أغسطس ٢٠٢٦ يا تويتي كان أحلى يوم في 2026، ويارب نفرح بفرحنا السنادي ونعيش أجمل أيامنا سوا.'},
  {emoji:'🌅',title:'خروجة من خروجاتنا',sub:'يوم ضحكنا ورغينا فيه من قلبنا',response:'كل خروجة معاكي في كفة لوحدها والله… بس عندي يوم تاني كان مميز أكتر بكتير.'},
  {emoji:'🫂',title:'اليوم اللي اتقابلنا فيه بعد ما وحشنا بعض',sub:'حضن كان مستنيينه من زمان',response:'وحشتيني في كل مرة بنبعد فيها… بس فيه يوم لبسنا فيه الدبل وكان فرحتي كبيرة أوي.'},
  {emoji:'❤️',title:'كل يوم كنت معاك فيه',sub:'عشان أي يوم سوا بيبقى حلو',response:'أحلى إجابة من أحلى بسكوتي! كل يوم معاكي حلو، بس يوم خطوبتنا له مكان خاص أوي في قلبي.'}
];
function showBestDay(){
  currentStep(2);bestDay=null;
  render(`
    <div class="kicker"><span class="dot"></span> حكايتنا في 2026</div>
    <div class="day-hero" aria-hidden="true"><span>💍</span><strong>2026</strong><span>♥</span></div>
    <h2>إيه أحلى يوم في <span class="pink">2026؟</span></h2>
    <p class="subtitle">كل الأيام الحلوة معاكي ليها مكان في قلبي، بس فيه يوم مميز بالنسبالي جدًا… تعرفي هو إيه؟</p>
    <div class="day-options">${dayOptions.map((d,i)=>`<button class="day-option" data-day="${i}" aria-pressed="false"><span class="day-option-icon">${d.emoji}</span><span><strong>${d.title}</strong><small>${d.sub}</small></span><span class="day-check" aria-hidden="true">♡</span></button>`).join('')}</div>
    <div class="reaction best-day-result" id="day-reaction" role="status" hidden></div>
    <div id="engagement-reveal" class="engagement-reveal" hidden>
    ${engagementPhoto?`<img src="${photoSource(engagementPhoto)}" alt="دعوة خطوبتنا" class="engagement-art">`:''}
    <div><span>💍</span><strong>٧ أغسطس ٢٠٢٦</strong><p>اليوم اللي قلنا فيه للدنيا إننا لبعض. وإن شاء الله السنة دي نحتفل بفرحنا!</p></div></div>
    <div class="actions"><button class="primary" id="day-next" disabled>يلا نكمل سوا ←</button></div>`);
  stage.querySelectorAll('.day-option').forEach(btn=>btn.onclick=()=>{
    bestDay=dayOptions[Number(btn.dataset.day)];
    stage.querySelectorAll('.day-option').forEach(b=>{const selected=b===btn;b.classList.toggle('selected',selected);b.classList.toggle('special',selected&&bestDay.special===true);b.setAttribute('aria-pressed',String(selected));b.querySelector('.day-check').textContent=selected?'♥':'♡'});
    const result=document.querySelector('#day-reaction');result.hidden=false;result.textContent=bestDay.response;
    result.classList.toggle('special',bestDay.special===true);
    document.querySelector('#day-next').disabled=false;
    document.querySelector('#engagement-reveal').hidden=false;
    if(bestDay.special)fireworks(2200);
  });
  document.querySelector('#day-next').onclick=showMemory;
}
function shuffle(items){
  const result=[...items];for(let i=result.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}return result;
}
const memorySymbols=[{emoji:'🐥',name:'تويتي'},{emoji:'🍪',name:'بسكوتي'},{emoji:'💍',name:'خاتم'},{emoji:'💗',name:'قلب'},{emoji:'🏠',name:'بيت'},{emoji:'🌹',name:'وردة'}];
function showMemory(){
  currentStep(3);
  const photoPairs=photos.filter(p=>p.memory).slice(0,6).map(p=>({id:p.src,photo:p,name:p.memory}));
  const pairs=photoPairs.length===6?photoPairs:memorySymbols.map(p=>({...p,id:p.emoji}));
  memory={cards:shuffle([...pairs,...pairs]),open:[],matched:new Set(),attempts:0,locked:false};
  render(`
  <div class="kicker"><span class="dot"></span> لعبة الذاكرة</div>
  <h2>عايز أشوف <span class="pink">ذاكرتك يا تويتي!</span></h2>
  <p class="subtitle">اقلبي كارتين ودوّري على الصورتين اللي زي بعض من ذكرياتنا. ممنوع الغش يا تويتي… أنا شايفك من هنا 😂</p>
  <div class="game-top"><div class="stat"><small>الكروت اللي ظبطتيها</small><strong id="memory-score">0 <em>/ 6</em></strong></div><div class="stat"><small>عدد المحاولات</small><strong id="memory-attempts">0</strong></div></div>
  <div class="memory-board" aria-label="بطاقات الذاكرة">${memory.cards.map((_,i)=>`<button class="memory-card" data-memory="${i}" aria-label="الكارت ${i+1} مخفي"><span class="memory-back">♥</span><span class="memory-face" aria-hidden="true">${memory.cards[i].photo?`<img src="${photoSource(memory.cards[i].photo)}" alt="" draggable="false">`:memory.cards[i].emoji}</span></button>`).join('')}</div>
  <p class="game-note" id="memory-note" role="status">يلا يا شاطرة… اختاري أول كارت!</p>
  <div class="actions" id="memory-actions"><button class="secondary" id="memory-shuffle">اخلطي الكروت تاني 🔀</button></div>`);
  stage.querySelectorAll('.memory-card').forEach(btn=>btn.onclick=()=>flipMemory(Number(btn.dataset.memory)));
  document.querySelector('#memory-shuffle').onclick=showMemory;
}
function updateMemory(){
  stage.querySelectorAll('.memory-card').forEach((btn,i)=>{
    const matched=memory.matched.has(i),open=matched||memory.open.includes(i);
    btn.classList.toggle('flipped',open);btn.classList.toggle('matched',matched);
    btn.disabled=matched||open||memory.locked;
    btn.setAttribute('aria-label',matched?memory.cards[i].name+' — مطابق':open?memory.cards[i].name:'الكارت '+(i+1)+' مخفي');
  });
  document.querySelector('#memory-score').innerHTML=(memory.matched.size/2)+' <em>/ 6</em>';
  document.querySelector('#memory-attempts').textContent=memory.attempts;
}
function flipMemory(i){
  if(memory.locked||memory.matched.has(i)||memory.open.includes(i))return;
  memory.open.push(i);updateMemory();
  if(memory.open.length===1){document.querySelector('#memory-note').textContent='لقيتي '+memory.cards[i].name+'! فين شبهه؟';return;}
  memory.attempts++;memory.locked=true;updateMemory();
  const [a,b]=memory.open;
  if(memory.cards[a].id===memory.cards[b].id){
    memory.matched.add(a);memory.matched.add(b);memory.open=[];memory.locked=false;
    updateMemory();
    document.querySelector('#memory-note').textContent=memory.cards[a].photo?memory.cards[a].photo.caption+' 💗':'عاش يا بسكوتي! لقيتي الاتنين اللي شبه بعض 💗';
    if(memory.matched.size===memory.cards.length){
      document.querySelector('#memory-note').textContent='شاطرة يا قلبي! إنتي فاكرة أماكن الكروت وأنا بنسى حطيت مفاتيحي فين 😂';
      document.querySelector('#memory-actions').innerHTML='<button class="primary" id="memory-next">ركّبي صورتنا ←</button>';
      document.querySelector('#memory-next').onclick=showPuzzle;fireworks(1300);
    }
  }else{
    document.querySelector('#memory-note').textContent='مش شبه بعض… حاولي تاني يا قمر 😌';
    memoryTimer=setTimeout(()=>{if(active!==3)return;memory.open=[];memory.locked=false;updateMemory();},900);
  }
}
function showPuzzle(){
  if(!puzzlePhoto){showGame();return;}
  currentStep(4);
  const tiles=Array.from({length:9},(_,i)=>i);
  // A few swaps make it an enjoyable, solvable game rather than a long test.
  for(const [a,b] of [[0,7],[1,5],[3,8]])[tiles[a],tiles[b]]=[tiles[b],tiles[a]];
  puzzle={tiles,selected:null,moves:0,solved:false,hint:false};
  render(`
    <div class="kicker"><span class="dot"></span> بازل حبنا</div>
    <h2>ركّبي <span class="pink">صورتنا</span> يا بسكوتي 🧩</h2>
    <p class="subtitle">الصورة اتلخبطت شوية! دوسي على أي حتتين عشان تبدّلي مكانهم لحد ما ترجع الصورة زي ما كانت.</p>
    <div class="puzzle-top"><span>الحركات: <b id="puzzle-moves">0</b></span><span id="puzzle-status" role="status">يلا يا شاطرة!</span></div>
    <div class="puzzle-board" id="puzzle-board" aria-label="بازل الصورة" dir="ltr"></div>
    <div id="puzzle-preview" class="puzzle-preview" hidden><img src="${photoSource(puzzlePhoto)}" alt="الصورة الأصلية"><p>أهي الصورة، بصي عليها وكمّلي براحتك ❤️</p></div>
    <div class="reaction puzzle-win" id="puzzle-win" hidden>أهو إحنا مع بعض الصورة كاملة والدنيا كاملة. يا رب نفضل مكملين بعض طول العمر ❤️</div>
    <div class="actions" id="puzzle-actions"><button class="secondary" id="puzzle-hint">ورّيني الصورة 👀</button><button class="secondary" id="puzzle-help">ساعدني يا حموديتش 😂</button><button class="secondary" id="puzzle-reset">من الأول ↺</button></div>
  `);
  paintPuzzle();
  document.querySelector('#puzzle-hint').onclick=()=>{puzzle.hint=!puzzle.hint;document.querySelector('#puzzle-preview').hidden=!puzzle.hint;document.querySelector('#puzzle-hint').textContent=puzzle.hint?'خبي الصورة':'ورّيني الصورة 👀'};
  document.querySelector('#puzzle-help').onclick=()=>{puzzle.tiles=Array.from({length:9},(_,i)=>i);finishPuzzle(true)};
  document.querySelector('#puzzle-reset').onclick=showPuzzle;
}
function paintPuzzle(){
  const board=document.querySelector('#puzzle-board');
  board.style.setProperty('--puzzle-image','url("'+photoSource(puzzlePhoto)+'")');
  board.innerHTML=puzzle.tiles.map((piece,i)=>`<button class="puzzle-piece ${puzzle.selected===i?'chosen':''}" data-piece="${i}" aria-label="قطعة ${i+1}" aria-pressed="${puzzle.selected===i}" style="background-position:${piece%3*50}% ${Math.floor(piece/3)*50}%" ${puzzle.solved?'disabled':''}></button>`).join('');
  board.querySelectorAll('.puzzle-piece').forEach(b=>b.onclick=()=>tapPuzzle(Number(b.dataset.piece)));
}
function tapPuzzle(i){
  if(puzzle.solved)return;
  if(puzzle.selected===null){puzzle.selected=i;paintPuzzle();return;}
  if(puzzle.selected===i){puzzle.selected=null;paintPuzzle();return;}
  const a=puzzle.selected;
  [puzzle.tiles[a],puzzle.tiles[i]]=[puzzle.tiles[i],puzzle.tiles[a]];
  puzzle.selected=null;puzzle.moves++;
  document.querySelector('#puzzle-moves').textContent=puzzle.moves;
  if(puzzle.tiles.every((v,j)=>v===j)){finishPuzzle(false)}else{paintPuzzle();document.querySelector('#puzzle-status').textContent='كمّلي يا قمر 💗'}
}
function finishPuzzle(helped){
  puzzle.solved=true;puzzle.selected=null;paintPuzzle();
  document.querySelector('#puzzle-board').classList.add('solved');
  document.querySelector('#puzzle-preview').hidden=true;
  document.querySelector('#puzzle-status').textContent=helped?'ظبطناها سوا 😘':'شاطرة يا بسكوتي!';
  document.querySelector('#puzzle-win').hidden=false;
  document.querySelector('#puzzle-actions').innerHTML='<button class="primary" id="puzzle-next">يلا على تحدي القلوب ←</button>';
  document.querySelector('#puzzle-next').onclick=showGame;fireworks(1700);
}
const jokes=['أول قلب وصل يا تويتي 😌','التاني أهو… ليكي بوسة! 💋','كده قلبي بيدوب خالص 😂','شاطرة أوي يا روحي!','كل قلب بتلميه عليه حضن 🤍','فاضل واحد بس يا قمر!','جبتي السبعة يا بسكوتي!'];
function showGame(){
  currentStep(5);game={score:0,seconds:25,target:-1,decoy:-1,running:false,finished:false};
  render(`
  <div class="kicker"><span class="dot"></span> لعبة الـ٧ قلوب</div>
  <h2>لميلي <span class="pink">٧ قلوب</span> يا بسكوتي</h2>
  <p class="subtitle">الحقي دوسي على القلب 💗 قبل ما الوقت يخلص. وسيبي البسكوتة 🍪 في حالها، عارف إنك بتحبيها بس ركزي 😂</p>
  <div class="game-top"><div class="stat"><small>القلوب اللي جمعتيها</small><strong id="score">0 <em>/ 7</em></strong></div><div class="stat"><small>فاضل قد إيه</small><strong id="timer">25 <em>ث</em></strong></div></div>
  <div class="time-track"><div class="time-fill" id="time-fill"></div></div>
  <div class="board" id="board" aria-label="لوحة لعبة القلوب">${Array.from({length:12},(_,i)=>`<button class="cell" data-cell="${i}" aria-label="خانة ${i+1}" disabled>·</button>`).join('')}</div>
  <div class="game-note" id="game-note" role="status">خدي نفس يا قلبي، ولما تبقي جاهزة دوسي يلا!</div>
  <div class="actions" id="game-actions"><button class="primary" id="start-game">يلا بينا 💗</button></div>`);
  stage.querySelectorAll('.cell').forEach(c=>c.onclick=()=>tapCell(Number(c.dataset.cell)));
  document.querySelector('#start-game').onclick=startGame;
}
function startGame(){
  game.running=true;game.end=Date.now()+25000;
  document.querySelector('#game-actions').innerHTML='';
  document.querySelector('#game-note').textContent='يلا يا أجمد لاعبة!';
  placeHeart();
  gameInterval=setInterval(()=>{
    if(!game.running || active!==5)return;
    const left=Math.max(0,(game.end-Date.now())/1000);
    game.seconds=Math.ceil(left);
    document.querySelector('#timer').innerHTML=game.seconds+' <em>ث</em>';
    document.querySelector('#time-fill').style.transform='scaleX('+(left/25)+')';
    if(left<=0)finishGame(false);
  },100);
}
function randomExcept(...excluded){
  const choices=Array.from({length:12},(_,i)=>i).filter(i=>!excluded.includes(i));
  return choices[Math.floor(Math.random()*choices.length)];
}
function placeHeart(){
  game.target=randomExcept(game.target);
  game.decoy=randomExcept(game.target);
  stage.querySelectorAll('.cell').forEach((cell,i)=>{
    cell.className='cell';cell.disabled=i!==game.target&&i!==game.decoy;
    cell.setAttribute('aria-label',i===game.target?'قلب — اضغطي هنا':i===game.decoy?'بسكوتة':'خانة '+(i+1));
    cell.innerHTML=i===game.target?'<span>💗</span>':i===game.decoy?'<span>🍪</span>':'·';
    if(i===game.target)cell.classList.add('target');
    if(i===game.decoy)cell.classList.add('decoy');
  });
}
function tapCell(i){
  if(!game.running)return;
  if(Date.now()>=game.end){finishGame(false);return}
  if(i===game.decoy){document.querySelector('#game-note').textContent='يا بسكوتي ركزي معايا! البسكوتة دي عشان تشتتك 😂';return}
  if(i!==game.target)return;
  game.score++;
  document.querySelector('#score').innerHTML=game.score+' <em>/ 7</em>';
  document.querySelector('#game-note').textContent=jokes[game.score-1];
  if(game.score>=7){finishGame(true);return}
  placeHeart();
}
function finishGame(success){
  game.running=false;game.finished=true;clearInterval(gameInterval);lastScore=game.score;
  stage.querySelectorAll('.cell').forEach(c=>{c.disabled=true;c.className='cell';c.textContent='♥'});
  document.querySelector('#game-note').textContent=success?'جبتيهم كلهم! مع إنك واخدة قلبي كله من غير لعبة أصلًا 🎉':'انتهى الوقت؟ عادي يا حبيبتي، قلبي معاكي في كل الأحوال 😘';
  const actions=document.querySelector('#game-actions');
  actions.innerHTML=success?'<button class="primary" id="open-contract">يلا على لعبة الأغاني ←</button>':'<button class="primary" id="open-contract">كمّلي المفاجأة 💌</button><button class="secondary" id="retry">حاولي تاني</button>';
  document.querySelector('#open-contract').onclick=()=>{songIndex=0;songScore=0;showSongQuiz()};
  if(!success)document.querySelector('#retry').onclick=showGame;else fireworks(1600);
}
const songQuestions=[
  {clue:'🌙 🌙',hint:'اسم الأغنية فيه حاجتين بنشوفهم في السما… بس واحدة منهم قاعدة بتلعب دلوقتي 😌',answer:'قمرين',options:['قمرين','نور العين','أجمل عيون','تملي معاك'],response:'برافو يا قمري! دول قمرين بس إنتي عندي كل الأقمار.'},
  {clue:'💡 👁️',hint:'العنوان من كلمتين… إنتي بالنسبالي الاتنين دول.',answer:'نور العين',options:['نور العين','أنت عمري','يا قمر','أجمل إحساس'],response:'صح يا نور عيني إنتي!'},
  {clue:'3️⃣ 💓',hint:'ركزي في الرقم والقلب… عنوان من رقم وكلمة.',answer:'٣ دقات',options:['٣ دقات','قلبي ارتاح','٣ قلوب','دقوا المزاهر'],response:'شاطرة يا بسكوتي! قلبي بيدق معاكي أكتر من تلات دقات بكتييير.'},
  {clue:'❤️ 😌',hint:'القلب مع اللي بيحبه بيهدى ويطمن.',answer:'قلبي ارتاح',options:['كل ما أقرب','قلبي ارتاح','حبيبي ملاك','لو بتحب'],response:'أيوه! وده فعلًا إحساسي وإنتي جنبي.'},
  {clue:'💞 😇',hint:'غنّوة عنوانها بيشبّه الحبيبة بملاك.',answer:'حبيبتي ملاك',options:['حبيبي ملاك','حبيبتي ملاك','ملكة جمال الكون','أجمل عيون'],response:'صح! حبيبتي ملاك… اسم على مسمى يا نهى. ❤️'}
];
function showSongQuiz(){
  currentStep(6);songAnswered=false;
  const q=songQuestions[songIndex],choices=shuffle(q.options);
  render(`
    <div class="kicker"><span class="dot"></span> لعبة الأغاني · ${songIndex+1} من ${songQuestions.length}</div>
    <div class="song-progress" aria-label="عدد الإجابات الصح">🎵 ${songScore} / ${songQuestions.length} صح</div>
    <div class="song-riddle" aria-label="لغز الإيموجي"><span>${q.clue}</span></div>
    <h2>خمني اسم <span class="pink">الأغنية!</span></h2>
    <p class="subtitle">${q.hint}</p>
    <div class="song-options">${choices.map((label,i)=>`<button class="song-option" data-song="${i}"><span class="song-radio">♪</span><strong>${label}</strong></button>`).join('')}</div>
    <div class="reaction" id="song-reaction" role="status" hidden></div>
    <div class="actions"><button class="primary" id="song-next" disabled>${songIndex<songQuestions.length-1?'الأغنية اللي بعدها ←':'افتحي السر اللي مخبيهولك ←'}</button><button class="secondary song-skip" id="song-skip">مش فاكرة 🙈</button></div>`);
  const buttons=[...stage.querySelectorAll('.song-option')];
  function mark(correct,chosen){
    if(songAnswered)return;songAnswered=true;
    if(correct)songScore++;
    const right=q.answer;
    buttons.forEach((b,i)=>{b.disabled=true;b.classList.toggle('correct',choices[i]===right);b.classList.toggle('incorrect',b===chosen&&!correct);});
    const r=document.querySelector('#song-reaction');r.hidden=false;r.textContent=correct?q.response:'ولا يهمك يا تويتي 😘 الإجابة: '+right+'. '+q.response;
    document.querySelector('#song-next').disabled=false;document.querySelector('#song-skip').hidden=true;
    document.querySelector('.song-progress').textContent='🎵 '+songScore+' / '+songQuestions.length+' صح';
  }
  buttons.forEach((btn,i)=>btn.onclick=()=>mark(choices[i]===q.answer,btn));
  document.querySelector('#song-skip').onclick=()=>mark(false,null);
  document.querySelector('#song-next').onclick=()=>{songIndex++;if(songIndex<songQuestions.length)showSongQuiz();else showSecret()};
}
const secretWords=['تكون','٢٠٢٧','سنة','فرحنا'];
function showSecret(){
  currentStep(7);secret={selected:[],tiles:shuffle(secretWords)};
  render(`
  <div class="kicker"><span class="dot"></span> السر اللي مخبيهولك</div>
  <div class="emoji-medallion">🔐</div>
  <h2>خمّني أنا بتمنى إيه <span class="pink">لينا السنة دي؟</span></h2>
  <p class="subtitle">لمي الكلمات اللي تحت ورتبيها بعد «يا رب» عشان تعرفي أنا بدعي بإيه.</p>
  <div class="secret-prefix">يا رب...</div>
  <div class="secret-slots" id="secret-slots" aria-label="ترتيب الكلمات"></div>
  <div class="secret-tiles" id="secret-tiles"></div>
  <div class="reaction" id="secret-note" role="status" hidden></div>
  <div class="actions"><button class="primary" id="secret-check" disabled>افتحي القفل 🔑</button><button class="secondary" id="secret-reset">رتبي من الأول</button></div>`);
  updateSecret();
  document.querySelector('#secret-reset').onclick=()=>{secret.selected=[];document.querySelector('#secret-note').hidden=true;updateSecret()};
  document.querySelector('#secret-check').onclick=()=>{
    if(secret.selected.length!==secretWords.length)return;
    const note=document.querySelector('#secret-note');note.hidden=false;
    if(secret.selected.join(' ')===secretWords.join(' ')){
      note.textContent='يا رب تكون ٢٠٢٧ سنة فرحنا! 💍 آمين يا رب من قلبنا إحنا الاتنين.';
      document.querySelector('#secret-check').textContent='لفّي عجلة المفاجآت ←';
      document.querySelector('#secret-check').onclick=showWheel;
      document.querySelector('#secret-reset').hidden=true;
      stage.querySelectorAll('.word-tile,.word-slot').forEach(btn=>btn.disabled=true);
      fireworks(1600);
    }else{note.textContent='قربتي يا تويتي! ابدئي بـ «تكون» وبعدها السنة. دوسي على أي كلمة فوق لو عايزة تشيليها.'}
  };
}
function updateSecret(){
  document.querySelector('#secret-slots').innerHTML=secretWords.map((_,i)=>`<button class="word-slot ${secret.selected[i]?'filled':''}" data-slot="${i}" ${secret.selected[i]?'':'disabled'}>${secret.selected[i]||'؟'}</button>`).join('');
  document.querySelector('#secret-tiles').innerHTML=secret.tiles.map(word=>`<button class="word-tile" data-word="${word}" ${secret.selected.includes(word)?'disabled':''}>${word}</button>`).join('');
  stage.querySelectorAll('.word-tile').forEach(btn=>btn.onclick=()=>{secret.selected.push(btn.dataset.word);document.querySelector('#secret-note').hidden=true;updateSecret()});
  stage.querySelectorAll('.word-slot').forEach(btn=>btn.onclick=()=>{secret.selected.splice(Number(btn.dataset.slot),1);document.querySelector('#secret-note').hidden=true;updateSecret()});
  document.querySelector('#secret-check').disabled=secret.selected.length!==secretWords.length;
}
const prizes=[
  {emoji:'🍕',label:'اختيار الأكل',message:'خروجة على حسابي وإنتي اللي تختاري الأكل… المرة دي مش هقول مش نفسي فيه 😂'},
  {emoji:'💋',label:'١٠٠ بوسة',message:'١٠٠ بوسة مني لبسكوتي، وأول ما نتقابل هبدأ أسدّد 😂💋'},
  {emoji:'🎬',label:'سهرة أفلام',message:'سهرة مع بعض والفيلم من اختيارك، وسناكس وحضن من اللي بتحبيهم.'},
  {emoji:'🌹',label:'مفاجأة رومانسية',message:'هعملك مفاجأة حلوة مخصوص ليكي، بس متسألينيش إيه هي 🤫'},
  {emoji:'🍫',label:'حاجة حلوة',message:'شيكولاتة وحاجة حلوة لأحلى حاجة حلوة في الدنيا.'},
  {emoji:'🤗',label:'حضن كبير',message:'حضن مني مالوش وقت محدد، اقعدي فيه براحتك يا حبيبتي.'}
];
function showWheel(){
  currentStep(8);
  render(`
  <div class="kicker"><span class="dot"></span> عجلة هدايا بسكوتي</div>
  <h2>استني استني… <span class="pink">فيه هدية كمان!</span></h2>
  <p class="subtitle">لفي العجلة وشوفي أنا هعملك إيه. كله على حسابي يا ست الكل… ربنا يستر بقى 😂</p>
  <div class="wheel-wrap"><div class="wheel-pointer" aria-hidden="true"></div><div class="wheel-disk" id="wheel-disk" aria-hidden="true">${prizes.map((p,i)=>{const a=i*Math.PI/3;return `<div class="wheel-label" style="left:${50+32*Math.sin(a)}%;top:${50-32*Math.cos(a)}%"><span>${p.emoji}</span><small>${p.label}</small></div>`}).join('')}<div class="wheel-hub">♥</div></div></div>
  <div class="reaction" id="wheel-result" role="status" hidden></div>
  <div class="actions"><button class="primary" id="spin">لفّي العجلة 🎡</button><button class="secondary" id="wheel-next" hidden>افتحي المفاجأة ←</button></div>`);
  document.querySelector('#spin').onclick=()=>{
    const btn=document.querySelector('#spin');btn.disabled=true;btn.textContent='العجلة بتلف…';
    const index=Math.floor(Math.random()*prizes.length);prize=prizes[index];
    document.querySelector('#wheel-disk').style.transform='rotate('+(1800+(360-index*60)%360)+'deg)';
    spinTimer=setTimeout(()=>{
      if(active!==8)return;
      const result=document.querySelector('#wheel-result');result.hidden=false;result.textContent='ألف مبروك يا قمر! '+prize.emoji+' '+prize.message;
      btn.hidden=true;document.querySelector('#wheel-next').hidden=false;fireworks(1800);
    },reduce?80:2900);
  };
  document.querySelector('#wheel-next').onclick=showContract;
}
function showContract(){
  currentStep(9);
  render(`
  <div class="kicker"><span class="dot"></span> اتفاقنا للسنة الجديدة</div>
  <div class="emoji-medallion">📜</div>
  <h2>قبل ما تفتحي الرسالة… <span class="pink">نتفق على كام حاجة؟</span></h2>
  <p class="subtitle">بما إنك بسكوتي وحبيبتي، إيه رأيك نتفق على الحاجات دي السنة الجديدة؟</p>
  <div class="contract" role="group" aria-label="شروط الحب">
    <label><input type="checkbox"><span>نخرج ونرغي ونضحك كتير، وطبعًا إنتي اللي هتختاري هناكل إيه. 🍕</span></label>
    <label><input type="checkbox"><span>لو زعلنا من بعض، نتصالح ونتكلم ومنسيبش بعض زعلانين. 🫶</span></label>
    <label><input type="checkbox"><span>نبقى دايمًا في ضهر بعض، ونعدّي أي حاجة صعبة وإحنا ماسكين في بعض. ❤️</span></label>
    <label><input type="checkbox"><span>نجهز لفرحنا، وندعي ربنا يجمعنا في بيتنا السنادي إن شاء الله. 💍</span></label>
  </div>
  <div class="actions"><button class="primary" id="sign" disabled>اتفقنا يا <bdi dir="ltr" class="nickname">hamoditch</bdi> 💗</button><button class="secondary" id="skip">وريني الرسالة الأول 👀</button></div>
  <p class="micro">الاتفاق ده بينا إحنا الاتنين، والحب مكمل إن شاء الله.</p>`);
  const checks=[...stage.querySelectorAll('input')];
  checks.forEach(c=>c.onchange=()=>document.querySelector('#sign').disabled=!checks.every(x=>x.checked));
  document.querySelector('#sign').onclick=()=>showFinal(true);
  document.querySelector('#skip').onclick=()=>showFinal(false);
}
function showFinal(signed){
  currentStep(9);
  stage.closest('.card').classList.add('final-card');
  render(`
  <div class="kicker"><span class="dot"></span> من قلبي ليكي يا تويتي</div>
  <div class="hero-heart" aria-hidden="true">💗</div>
  <h1 class="final-title">كل سنة وإنتي حبيبتي ❤️</h1>
  <p class="subtitle"><span class="gold">2027</span> — سنة جديدة، ونفسي كل سنيني الجاية تبقى معاكي.</p>
  <article class="letter">
    <h3>بسكوتي يا حبيبتي،</h3>
    <p>كل سنة وإنتي طيبة يا روحي، وكل سنة وإنتي معايا ومنوّرة دنيتي. حبيت أبدأ السنة الجديدة وأنا بقولك إن وجودك في حياتي أحلى حاجة فيها، وإن مهما الوقت عدى، عمري ما بشبع منك ولا من كلامك ولا من ضحكتك.</p>
    <p>نفسي السنة دي تبقي مبسوطة من قلبك، وأشوفك دايمًا بتحققي كل اللي نفسك فيه. ونفضل في ضهر بعض، نضحك سوا ونعدّي أي حاجة صعبة سوا، ومنسيبش إيد بعض أبدًا.</p>
    <p>وأحلى يوم عدى علينا في 2026 كان ٧ أغسطس، يوم خطوبتنا. لما بفكر في اليوم ده بحس إني كنت محظوظ أوي بيكي وبكل خطوة قربتنا لبعض. السنة دي نفسي نكمل الحكاية ونعيش اليوم اللي بنستناه.</p>
    <div class="wedding-wish"><span aria-hidden="true">💍</span><strong>وإن شاء الله نتجوز السنادي يا حبيبتي!</strong><p>يا رب السنة دي تبقى سنة فرحنا، وأشوفك بالفستان الأبيض وأبقى أسعد واحد في الدنيا. نفسي نبقى في بيتنا سوا، أصحى ألاقيكي جنبي، وأرجع البيت ألاقيكي مستنياني، ونعيش كل التفاصيل الصغيرة اللي بنحلم بيها من زمان. ربنا يكتبها لينا على خير يا حبيبتي. وإن شاء الله الصورة الجاية في ألبومنا تبقى من فرحنا. ❤️</p></div>
    <p>وأنا مستعد من دلوقتي أقول «حاضر يا حبيبتي» على كل طلباتك… إلا البطاطس بتاعتي، في دي هنقعد نتفاوض 😂. بهزر معاكي طبعًا، إنتي ليكي قلبي كله مش بس البطاطس.</p>
    <p>بحبك يا نهى، وهفضل أحبك وأختارك كل يوم. يا رب كل سنة تعدي علينا نكون أقرب لبعض وأحلى من السنة اللي قبلها. كل سنة وإنتي بسكوتي وتويتي وحبيبتي وكل دنيتي. ❤️</p>
    <div class="signature">بحبك أوي يا بسكوتي،<br><bdi dir="ltr" class="nickname">hamoditch</bdi> ❤️</div>
  </article>
  ${prize?`<div class="prize-ticket"><span>${prize.emoji}</span><div><small>جايزتك من عجلة الحظ</small><strong>${prize.label}</strong><p>${prize.message}</p></div></div>`: ''}
  <div id="memories"></div>
  <div class="stamp">✓ ${signed?'اتفقنا نفضل سوا!':'المفاجأة وصلت لقلبك'} ${lastScore===7?' · ٧/٧ قلوب':''}</div>
  <p class="micro">🎵 نتيجتك في لعبة الأغاني: ${songScore}/${songQuestions.length}</p>
  <div class="actions"><button class="primary" id="celebrate-again">نحتفل تاني 🎉</button><button class="secondary" id="restart">نلعب من الأول</button></div>`);
  addPhotos();
  document.querySelector('#celebrate-again').onclick=()=>fireworks(4200);
  document.querySelector('#restart').onclick=()=>{lastScore=0;stage.closest('.card').classList.remove('final-card');showIntro(true)};
  fireworks(5000);
}
function addPhotos(){
  if(!photos.length)return;
  const container=document.querySelector('#memories');container.className='memories';
  container.innerHTML=`
    <div class="album-head"><div><h3>ألبوم حكايتنا 📸</h3><p>من أحلى يوم في 2026 لكل أيامنا الجاية</p></div><span>♥ ${photos.length} ذكرى</span></div>
    <div class="film-frame"><button id="slide-image" class="slide-image" aria-label="كبّري الصورة"><img id="slide-photo" alt=""></button><div class="film-caption"><p id="slide-caption"></p><small id="slide-count" dir="ltr"></small></div></div>
    <div class="album-controls"><button id="slide-prev" class="secondary" aria-label="الصورة السابقة">→</button><button id="slide-toggle" class="secondary" aria-pressed="false">⏸ وقفي العرض</button><button id="slide-next" class="secondary" aria-label="الصورة التالية">←</button></div>
    <details class="all-memories"><summary>شوفي كل صورنا 💗</summary><div class="photo-grid"></div></details>
    <p class="album-last">نفسي نملّي الألبوم ده بصور أكتر، وأول صورة جديدة إن شاء الله من فرحنا يا حبيبتي 💍</p>`;
  let index=0,playing=!reduce,loaded=false;
  const img=document.querySelector('#slide-photo'),caption=document.querySelector('#slide-caption'),counter=document.querySelector('#slide-count'),toggle=document.querySelector('#slide-toggle');
  const update=()=>{
    if(active!==9)return;
    const p=photos[index];
    img.src=photoSource(p);img.alt=p.caption||'ذكرى من ذكرياتنا';
    img.classList.remove('slide-in');void img.offsetWidth;img.classList.add('slide-in');
    caption.textContent=p.caption||'دايمًا سوا';counter.textContent=(index+1)+' / '+photos.length;
  };
  const advance=delta=>{index=(index+delta+photos.length)%photos.length;update()};
  const resetTimer=()=>{clearInterval(slideTimer);slideTimer=playing?setInterval(()=>{if(!document.hidden&&!document.querySelector('dialog[open]'))advance(1)},4500):null;toggle.textContent=playing?'⏸ وقفي العرض':'▶ شغّلي العرض';toggle.setAttribute('aria-pressed',String(!playing))};
  document.querySelector('#slide-prev').onclick=()=>{advance(-1);resetTimer()};
  document.querySelector('#slide-next').onclick=()=>{advance(1);resetTimer()};
  toggle.onclick=()=>{playing=!playing;resetTimer()};
  document.querySelector('#slide-image').onclick=()=>openPhoto(photos[index],index);
  const grid=container.querySelector('.photo-grid');
  for(const [i,p] of photos.entries()){
    const btn=document.createElement('button');btn.className='photo-button';btn.setAttribute('aria-label',p.caption||'افتحي الصورة '+(i+1));
    const thumb=new Image();thumb.src=photoSource(p);thumb.alt=p.caption||'ذكرى من ذكرياتنا '+(i+1);thumb.loading='lazy';
    thumb.onerror=()=>btn.remove();btn.append(thumb);btn.onclick=()=>openPhoto(p,i);grid.append(btn);
  }
  update();resetTimer();
}
function openPhoto(photo,i){
  const d=document.createElement('dialog');
  const img=new Image();img.src=photoSource(photo);img.alt=photo.caption||'ذكرياتنا '+(i+1);
  const close=document.createElement('button');close.textContent='رجوع';close.className='secondary';close.onclick=()=>d.close();
  d.append(img);
  if(photo.caption){const caption=document.createElement('p');caption.className='photo-credit';caption.textContent=photo.caption;d.append(caption);}
  d.append(close);document.body.append(d);d.onclose=()=>d.remove();d.showModal();
}
let animationFrame=0, fireworksEnd=0, fireworksLast=0, particles=[];
const canvas=document.querySelector('#celebration'), ctx=canvas.getContext('2d');
let width=0,height=0,dpr=1;
function sizeCanvas(){dpr=Math.min(window.devicePixelRatio||1,2);width=window.innerWidth;height=window.innerHeight;canvas.width=width*dpr;canvas.height=height*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);}
window.addEventListener('resize',sizeCanvas);
const colors=['#ff83b4','#ffd58f','#bba0ff','#fff3ee','#ff537e','#ffba56'];
function burst(x,y,n=32){
  for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,s=1+Math.random()*6;
    particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s-1,age:0,life:40+Math.random()*70,c:colors[Math.floor(Math.random()*colors.length)],size:2+Math.random()*4,heart:Math.random()<.21,rot:Math.random()*Math.PI*2,spin:(Math.random()-.5)*.1});
  }
}
function drawHeart(x,y,s){ctx.beginPath();ctx.moveTo(x,y+s*.55);ctx.bezierCurveTo(x-s*1.5,y-s*.45,x-s*.4,y-s*1.5,x,y-s*.45);ctx.bezierCurveTo(x+s*.4,y-s*1.5,x+s*1.5,y-s*.45,x,y+s*.55);ctx.fill();}
function fireworks(ms){
  if(reduce||!ctx)return;
  sizeCanvas();canvas.style.visibility='visible';fireworksEnd=performance.now()+ms;fireworksLast=0;
  burst(width*.27,height*.25,45);burst(width*.73,height*.30,45);
  if(!animationFrame)animationFrame=requestAnimationFrame(animateFireworks);
}
function animateFireworks(now){
  ctx.clearRect(0,0,width,height);
  if(now<fireworksEnd&&now-fireworksLast>380){burst(width*(.14+Math.random()*.72),height*(.12+Math.random()*.55));fireworksLast=now}
  particles=particles.filter(p=>p.age<p.life);
  for(const p of particles){p.x+=p.vx;p.y+=p.vy;p.vy+=.055;p.vx*=.993;p.age++;p.rot+=p.spin;ctx.globalAlpha=Math.max(0,1-p.age/p.life);ctx.fillStyle=p.c;if(p.heart){drawHeart(p.x,p.y,p.size*1.5)}else{ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.rot);ctx.fillRect(-p.size/2,-p.size/2,p.size,p.size*1.8);ctx.restore()}}
  ctx.globalAlpha=1;
  if(now<fireworksEnd||particles.length)animationFrame=requestAnimationFrame(animateFireworks);
  else{animationFrame=0;canvas.style.visibility='hidden';ctx.clearRect(0,0,width,height)}
}
showIntro();
