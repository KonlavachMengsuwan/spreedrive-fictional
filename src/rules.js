;(() => {
  'use strict'
  // Scenarios are fictional examples of federal rules, not surveys of specific streets.
  const cards = [
    {
      id:'right', place:'Prenzlauer Berg', topic:'Right before left', law:8, para:'1–2',
      ask:'You’re driving straight. A blue car approaches from the right. Who goes first?',
      clue:'Ordinary public streets meet here. No signs, signals or lowered kerbs.',
      choices:['You, because you’re going straight','The blue car','Whoever reaches the junction first'], key:1,
      why:'At an equal-priority junction, give way to traffic from the right (rechts vor links). Slow down early so the other driver can see that you’re yielding. Be ready to stop.'
    },
    {
      id:'light', place:'Mitte', topic:'Traffic lights', law:37, para:'2',
      ask:'Red and amber are lit together. The intersection looks clear. What do you do?',
      clue:'You’re stopped at the line and going straight.',
      choices:['Roll slowly into the junction','Move once the crossing is clear','Wait for green and check again'], key:2,
      why:'Red and amber together still mean stop. Prepare to move, keep the stop line clear, then check for people finishing the crossing before you set off on green.'
    },
    {
      id:'zebra', place:'Friedrichshain', topic:'Zebra crossings', law:26, para:'1–3',
      ask:'A pedestrian clearly wants to cross. Their feet are still on the kerb. What now?',
      clue:'There’s a marked zebra crossing with no signal.',
      choices:['Slow down and let them cross','Continue until they step onto the road','Pass the crossing quickly'], key:0,
      why:'An obvious intention to cross is enough. Approach at a moderate speed and stop if needed so they can cross safely. Never overtake at the crossing or block it in a queue.'
    },
    {
      id:'turn', place:'Kreuzberg', topic:'Turning across a cycle lane', law:9, para:'1, 3',
      ask:'You’re turning right. A cyclist beside you is continuing straight. Who has priority?',
      clue:'The cyclist is travelling in your direction on the adjacent cycle lane.',
      choices:['You, once you signal','The cyclist, only if they signal','The cyclist, even after you signal'], key:2,
      why:'Indicate early, check mirrors and look over your right shoulder. Let the cyclist go straight before you turn. Keep the cycle lane clear while waiting and watch for people crossing the side street.'
    },
    {
      id:'speed', place:'Charlottenburg', topic:'Urban speed limits', law:3, para:'1, 3',
      ask:'On this ordinary Berlin street, what’s the default maximum for a car?',
      clue:'Inside a built-up area in ideal conditions, with no speed sign, zone or special restriction.',
      choices:['30 km/h','50 km/h','60 km/h'], key:1,
      why:'Germany’s default built-up area limit is 50 km/h for cars. Check for posted limits and zones, including 30 km/h zones. A lower speed may be needed for traffic, visibility or weather.'
    },
    {
      id:'queue', place:'Tiergarten', topic:'Blocked junctions', law:11, para:'1',
      ask:'The signal is green, but a queue fills your exit. Where do you wait?',
      clue:'If you enter now, you’ll have to stop in the intersection.',
      choices:['Before the junction','Halfway across the junction','Right behind the last car'], key:0,
      why:'Keep the junction free even when you have priority or a green light. Enter only when you can clear it and the signal still permits you to proceed.'
    },
    {
      id:'pass', place:'Neukölln', topic:'Passing a cyclist', law:5, para:'4',
      ask:'How much side clearance must your car leave when overtaking this cyclist?',
      clue:'You’re in a built-up area on an ordinary stretch of road, away from junctions.',
      choices:['At least 0.5 m','At least 1 m','At least 1.5 m'], key:2,
      why:'Leave at least 1.5 m when passing a cyclist in town and at least 2 m outside built-up areas. Allow more space if needed. If there’s too little room to pass safely, stay behind.'
    },
    {
      id:'rain', place:'Schöneberg', topic:'Rain and visibility', law:3, para:'1',
      ask:'Heavy rain cuts visibility to 35 metres. How should you choose your speed?',
      clue:'You’re on a two-lane urban street with a 50 km/h limit and wet asphalt.',
      choices:['Slow enough to stop within sight','Maintain 50 km/h with headlights on','Follow the speed of the car ahead'], key:0,
      why:'You need to be able to stop within the distance you can see. When rain reduces visibility below 50 m, 50 km/h is an upper bound. Drive slower when visibility, grip or a posted limit requires it.'
    },
    {
      id:'gap', place:'Moabit', topic:'Following distance', law:4, para:'1',
      ask:'Traffic ahead is slowing. What gap should you leave to the car in front?',
      clue:'Both cars are moving in the same lane.',
      choices:['One car length at every speed','Enough to stop if it brakes suddenly','A short gap to prevent merging'], key:1,
      why:'Normally, leave enough room to stop behind the vehicle ahead even if it brakes suddenly. Account for reaction time and braking distance. Give yourself more space as speed increases or grip worsens.'
    },
    {
      id:'busIn',place:'Mitte',topic:'Bus approaching a stop',law:20,para:'3',
      ask:'A city bus slows down with both indicators flashing. Can you overtake?',
      clue:'It is still moving towards a marked stop. The lane beside it is clear.',
      choices:['Only at walking speed','No, stay behind it','Only if you can see past it'],key:1,
      why:'Do not overtake a scheduled bus or marked school bus approaching a marked stop with its hazard lights on. Reduce speed and stay behind it.'
    },
    {
      id:'busWait',place:'Moabit',topic:'Hazards at a stop',law:20,para:'1, 4',
      ask:'The city bus has stopped with its hazards on. How can you pass?',
      clue:'There is enough room to pass safely. Watch for passengers walking around the bus.',
      choices:['At walking speed if passengers are safe','At the speed limit','At 20 km/h if no one is crossing'],key:0,
      why:'Pass at walking speed, including in the opposite direction on the same carriageway. Leave space so passengers are safe and unobstructed. Wait if necessary. Even without hazard lights, pass a stopped bus cautiously.'
    },
    {
      id:'busOut',place:'Kreuzberg',topic:'Bus leaving a stop',law:20,para:'5',
      ask:'The bus wants to pull out of its marked stop. What should you do?',
      clue:'You are still behind the city bus. Its left indicator is flashing.',
      choices:['Go first while it is stationary','Flash your lights and pass','Leave room and wait if needed'],key:2,
      why:'Allow a scheduled bus or school bus to depart from a marked stop. Slow down and wait if necessary so the driver has space to pull out.'
    },
    {
      id:'strip',place:'Friedrichshain',topic:'Dashed cycle strip',law:0,para:'340',
      ask:'Can you stop briefly on this cycle strip to pick someone up?',
      clue:'The bike symbols and dashed line mark a Schutzstreifen.',
      choices:['Yes, for a quick pickup','No, find a permitted place to stop','Yes, if no cyclist is coming'],key:1,
      why:'Cars may not stop on a Schutzstreifen for pickups. Cross its dashed marking only when necessary and without putting cyclists at risk, for example to make room for oncoming traffic.'
    }
  ]
  const lime='#d3f579', blue='#86cbff', orange='#ffb55d'
  function car(x,y,a=0,c=lime) {
    return `<g transform="translate(${x} ${y}) rotate(${a})">
      <rect x="-14" y="-35" width="36" height="76" rx="10" fill="#141d27" opacity=".55"/>
      <rect x="-18" y="-38" width="36" height="76" rx="10" fill="${c}" stroke="#0f1823" stroke-width="1.5"/>
      <path d="M-16 -23Q0 -29 16 -23L14 -32Q0 -39 -14 -32Z" fill="white" opacity=".18"/>
      <path d="M-13 -21Q0 -25 13 -21L15 -13V24Q0 31 -15 24V-13Z" fill="#182632"/>
      <path d="M-12 -20Q0 -24 12 -20L10 -9H-10Z" fill="#40596c"/>
      <path d="M-11 -7H11V17H-11Z M-21 -12h42v3h-42Z M-16 7H16V9H-16Z" fill="${c}"/>
      <path d="M-14 -32l8 -2m20 2l-8 -2" stroke="white" stroke-width="3"/><path d="M-14 33l8 1m20 -1l-8 1" stroke="#f55c56" stroke-width="3"/>
    </g>`
  }
  function cyclist(x,y) {
    return `<g transform="translate(${x} ${y})"><path d="M0 -19V20M-9 -10H9" stroke="#192430" stroke-width="5" stroke-linecap="round"/>
      <path d="M-9 -9V0H9V-9M0 0V10" fill="none" stroke="${orange}" stroke-width="5" stroke-linecap="round"/>
      <circle cy="-4" r="7" fill="#fff" stroke="#1b2a34" stroke-width="2"/></g>`
  }
  function tree(x,y,r) {
    return `<g transform="translate(${x} ${y})"><circle cx="7" cy="8" r="${r}" fill="#15222d" opacity=".4"/>
      <circle r="${r}" fill="#285347"/><circle cx="-3" cy="-4" r="${r*.82}" fill="#397364"/>
      <circle cx="-7" cy="-8" r="${r*.5}" fill="#47836b"/></g>`
  }
  function arrow(d,c=lime,angle=0) {
    return `<g fill="none" stroke="${c}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
      <path d="${d}" stroke-dasharray="7 8"/><path transform="translate(${d.split(' ').slice(-2).join(' ')}) rotate(${angle})" d="M-9 10L0 0L9 10"/></g>`
  }
  function road({id,ask}) {
    const junction=['right','queue','light','turn'].includes(id)
    const lane=id==='turn', wide=id==='pass'||id==='strip'
    const curb=lane||wide?374:332
    const light=id==='light'||id==='queue'
    const horizontal=junction?'M0 78H520V230H0Z':''
    const sidewalks=`M188 0H${curb}V350H188Z ${horizontal}`
    // A single outline gives the intersection open, rounded kerbs.
    const surface=junction?`M188 0V59Q188 78 169 78H0V230H169Q188 230 188 249V350H${curb}V249Q${curb} 230 ${curb+19} 230H520V78H${curb+19}Q${curb} 78 ${curb} 59V0`:sidewalks
    let bits=''
    if (light) bits+=`<path d="M262 239H332" stroke="#eee" stroke-width="5"/>
      <g transform="translate(392 242)"><rect x="-22" y="-56" width="44" height="112" rx="14" fill="#121922" stroke="#a9b5c3" stroke-width="2"/>
      ${['#ff6458','#ffbf48','#76f3ac'].map((c,i)=>`<circle cy="${(i-1)*34}" r="12" fill="${(id==='light')===(i<2)?c:'#364351'}"/>`).join('')}</g>`
    if (id==='queue') bits+=car(296,35,0,blue)+car(296,-46,0,'#e3eff5')
    if (id==='right') bits+=car(390,115,-90,blue)+arrow('M345 115H310L 285 115',blue,-90)+arrow('M296 242V195L 296 163')
    if (id==='turn') bits+=`<path d="M353 0V350" stroke="#994e40" stroke-width="36"/><path d="M334 0V350" stroke="#dae2e3" stroke-width="3" stroke-dasharray="78 52 16 26 16 42 120"/>
      ${arrow('M296 245V224Q296 192 329 192H404L 430 192',lime,90)}${cyclist(353,258)}${arrow('M353 230V135L 353 109',orange)}`
    if (id==='pass') bits+=cyclist(347,160)+arrow('M347 132V102L 347 80',orange)+car(224,74,180,blue)
    if(id==='strip')bits+='<path d="M331 0V350" stroke="white" stroke-width="3" stroke-dasharray="17 17"/>'+cyclist(351,182)+
      '<g fill="none" stroke="#edf9ff" stroke-width="3" transform="translate(351 65) rotate(-90)"><circle cx="-14" cy="5" r="9"/><circle cx="14" cy="5" r="9"/><path d="M-14 5L-9 -7L9 -7L14 5M9 -7L0 5H-14M0 5L-9 -7M-2 -8H-12M6 -11H11"/></g>'
    if(id.startsWith('bus')){
      const leaving=id==='busOut', arriving=id==='busIn'
      bits+='<g transform="translate(296 '+(arriving?138:101)+')">'+
        '<rect x="-25" y="-65" width="50" height="130" rx="5" fill="#ffca34" stroke="#101c29" stroke-width="3"/>'+
        '<path d="M-20 -50V-59H20V-50Z M-21 -43V54 M21 -43V54" stroke="#263b4d" stroke-width="5"/>'+
        '<rect x="-13" y="-24" width="26" height="58" rx="4" fill="#d2dbe4"/>'+
        [-1,1].map(s=>s>0&&leaving?'':'<circle cx="'+s*21+'" cy="63" r="7" fill="#ff8d0d" stroke="#fff1bc" stroke-width="3"/>').join('')+
        '</g><circle cx="360" cy="57" r="23" fill="#ffe44b" stroke="#147246" stroke-width="5"/><path d="M351 45V69M369 45V69M351 57H369" stroke="#147246" stroke-width="6"/>'+
        (leaving?arrow('M266 105Q230 79 238 50L 238 34',orange):'')
    }
    if (id==='gap'||id==='rain') bits+=car(296,83,0,blue)
    if (id==='gap') bits+='<path d="M279 141H313M296 141V201M279 201H313" stroke="#ffbb74" stroke-width="3" fill="none"/>'
    if (id==='speed') bits+=car(224,119,180,blue)+arrow('M296 178V138L 296 115')
    if (id==='zebra') bits+=`<path d="M194 162H332" stroke="#ecf1f0" stroke-width="54" stroke-dasharray="12 12"/>
      <g transform="translate(354 161)"><path d="M2 -11V11" stroke="${orange}" stroke-width="12" stroke-linecap="round"/><circle r="9" fill="#fcdeb8" stroke="#13202b" stroke-width="3"/></g>
      <g transform="translate(395 227)">
        <rect width="68" height="68" x="-34" y="-34" rx="4" fill="#115baa" stroke="white" stroke-width="2"/>
        <path d="M0 -28L29 24H-29Z" fill="#fff"/>
        <circle cy="-10" r="3.2" fill="#0c1219"/>
        <path d="M1 -4L-2 5M0 -4L-7 0L-9 4M0 -3L7 1V5M-2 4L-9 13M-1 4L5 13" fill="none" stroke="#0c1219" stroke-width="3.4" stroke-linecap="round"/>
        <path d="M-21 19H22" stroke="#0c1219" stroke-width="5" stroke-dasharray="6 3"/>
      </g>
      ${arrow('M330 161H303L 282 161','#ee8623',-90)}`
    return `<svg viewBox="0 0 520 350" role="img" aria-label="${ask}">
      <defs>
        <pattern id="lesson-slabs" patternUnits="userSpaceOnUse" width="27" height="27"><rect width="27" height="27" fill="#505f6d" stroke="#566673"/></pattern>
        <pattern id="lesson-rain" patternUnits="userSpaceOnUse" width="54" height="72"><path d="M17 3L6 24M34 38L21 62M50 24L45 33" stroke="#bbdafa" stroke-width="2" opacity=".46"/></pattern>
      </defs>
      <rect width="520" height="350" fill="url(#lesson-slabs)"/>
      ${[0,1].map(s=>`<g transform="translate(${520*s} 0) scale(${s?-1:1} 1)">
        <path d="M0 0H96V${junction?37:350}H0ZM0 277H88V350H0Z" fill="#334250" stroke="#202d38" stroke-width="9"/>
        <path d="M12 20H80M12 298H74M12 316H74" stroke="#4b5a68" stroke-width="7" stroke-dasharray="13 8"/>
        ${junction?'':tree(125,142,24)+tree(134,206,21)}${tree(122,18,24)}${tree(147,300,29)}
      </g>`).join('')}
      <path d="${surface}" fill="#303c49" stroke="#8794a0" stroke-width="3"/>
      <path d="${junction?'M260 0V75M260 244V350M0 154H175M391 154H520':id==='zebra'?'M260 0V128M260 199V350':'M260 0V350'}" stroke="#bbc6ca" stroke-width="3" stroke-dasharray="18 15"/>
      ${bits}${car(296,junction?292:259)}
      ${id==='rain'?'<rect width="520" height="350" fill="#6589bb" opacity=".21"/><rect width="520" height="350" fill="url(#lesson-rain)"/>':''}
    </svg>`
  }
  function source(card) {
    if(card.id==='strip')return '<a href="https://www.gesetze-im-internet.de/stvo_2013/anlage_3.html" target="_blank" rel="noopener noreferrer">StVO Anlage 3 · Zeichen 340 ↗</a>'
    return `<a href="https://www.gesetze-im-internet.de/stvo_2013/__${card.law}.html" target="_blank" rel="noopener noreferrer">StVO § ${card.law} (${card.para}) · DE ↗</a>`
  }
  let pos=0, answers=[], guide=false
  const correct=i=>answers[i]===cards[i].key
  const score=()=>answers.filter((_,i)=>correct(i)).length
  const action=(id,label,cls='')=>`<button type="button" class="${cls}" data-lesson="${id}">${label}</button>`
  function read() {
    return `<div class="lesson-read">${cards.map((q,i)=>`<article>
      <span class="lesson-index">${String(i+1).padStart(2,'0')}</span>
      <div><h3>${q.topic}</h3><p>${q.why}</p>${source(q)}</div>
    </article>`).join('')}</div>`
  }
  function results() {
    return `<div class="lesson-results"><div class="lesson-summary"><span class="lesson-kicker">Berlin practice</span>
      <h2 tabindex="-1">${score()} / ${cards.length} correct</h2>
      <p>${score()===cards.length?'You got every scenario right.':"Open a topic to revisit the rule."}</p>
      ${action('reset','Play again','lesson-go')}</div>
      <div>${cards.map((q,i)=>`<details><summary><span class="${correct(i)?'lesson-ok':'lesson-miss'}">${correct(i)?'✓':'×'}</span>${q.topic}</summary><p>${q.why}</p>${source(q)}</details>`).join('')}</div></div>`
  }
  function play() {
    if(pos===cards.length) return results()
    const q=cards[pos], done=answers.length>pos
    return `<div class="lesson-play">
      <figure><div class="lesson-map">${road(q)}</div>
        <figcaption><span>${q.place} · Berlin</span><strong>Your car</strong></figcaption>
      </figure>
      <div class="lesson-question">
        <div class="lesson-count"><span>Question ${pos+1} of ${cards.length}</span><b>${score()} correct</b></div>
        <div class="lesson-progress" aria-hidden="true">${cards.map((_,i)=>`<i class="${i<answers.length?(correct(i)?'lesson-ok':'lesson-miss'):i===pos?'here':''}"></i>`).join('')}</div>
        <h3 tabindex="-1">${q.ask}</h3>
        <p>${q.clue}</p>
        <div class="lesson-options">${q.choices.map((choice,i)=>{
          const state=done?(q.key===i?'lesson-ok':answers[pos]===i?'lesson-miss':''):''
          return `<button type="button" class="${state}" data-lesson="${i}" ${done?'disabled':''}>
            <span>${state==='lesson-ok'?'✓':state?'×':'ABC'[i]}</span>${choice}</button>`
        }).join('')}</div>
        ${done?`<div class="lesson-feedback" tabindex="-1"><h4 class="${correct(pos)?'lesson-ok':'lesson-miss'}">${correct(pos)?'Correct':'Review'} · ${q.topic}</h4>
        <p>${q.why}</p><div class="lesson-count">${source(q)}${action('next',pos===cards.length-1?'Results →':'Next →','lesson-go')}</div></div>`:''}
      </div>
    </div>`
  }
  window.renderRules=root=>{
    root.innerHTML='<section class="lesson"></section>'
    const section=root.firstElementChild
    function render() {
      section.innerHTML=`<div class="lesson-head">
        <h2>Berlin road rules</h2><div class="lesson-toggle">
          <button type="button" data-lesson="quiz" aria-pressed="${!guide}">Practice</button>
          <button type="button" data-lesson="read" aria-pressed="${guide}">Rulebook</button>
        </div></div>
        ${guide?read():play()}
        <p class="lesson-note">Practice for car drivers. The diagrams simplify fictional Berlin streets. Follow current signs and official rules. This overview doesn’t replace driving lessons.</p>`
    }
    // A listener on the local section is discarded whenever the tab is replaced.
    section.onclick=e=>{
      const b=e.target.closest('button[data-lesson]')
      if(!b||b.disabled)return
      const id=b.dataset.lesson
      if(id==='quiz'||id==='read') {
        guide=id==='read'
        render()
        section.querySelector('[aria-pressed=true]').focus({preventScroll:true})
        return
      }
      if(id==='reset') {pos=0; answers=[]}
      else if(id==='next'&&pos<cards.length&&answers.length>pos) pos++
      else if(/^[012]$/.test(id)&&answers.length===pos&&pos<cards.length) answers.push(Number(id))
      else return
      render()
      const feedback=section.querySelector('.lesson-feedback')
      const target=feedback||section.querySelector('[tabindex]')
      target.focus({preventScroll:true})
      if(feedback) {
        if(feedback.getBoundingClientRect().bottom>innerHeight-16) feedback.scrollIntoView({block:'end'})
      } else if(section.getBoundingClientRect().top<72) section.scrollIntoView({block:'start'})
    }
    render()
  }
})()
