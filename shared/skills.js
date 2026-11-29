/* Every topic and skill, with its content. Each skill has make(level) → one exercise (see engine.js for the kinds).
   Levels: 1 easy, 2 medium, 3 hard. Load after engine.js. */
(function(){
"use strict";
const AR = window.AR;
const { pick, shuffle, sample } = AR;

/* =====================================================================
   👄 SOUNDS: minimal pairs. Level 1: one word. Level 2: "X, not Y" (both, contrasted). Level 3: a sentence.
   ===================================================================== */
const SOUNDS = [
  { id:"th", name:"TH", title:"TH: think, this",
    tip:`Put the tip of your tongue <b>between your teeth</b> and blow. <b>think</b> is not <i>sink</i> or <i>fink</i>; <b>this</b> is not <i>dis</i>. Over-do it at first: it feels silly, it sounds right.`,
    pairs:[["think","sink"],["thin","tin"],["three","tree"],["thank","tank"],["thought","taught"],["path","pass"],["moth","moss"],["mouth","mouse"],
           ["faith","face"],["they","day"],["those","doze"],["then","den"],["breathe","breeze"],["worth","worse"],["thick","sick"],["bath","bass"]],
    lines:["I think those three things are worth it.","Thank you for the thirty birthday cards.","They thought the path was through the north.",
           "My mother and father both think it's healthy.","There's something strange in their bathroom.","Breathe in through your mouth, then out.",
           "The weather this month is rather warm.","Is this the thing that the author mentioned?"] },
  { id:"bvw", name:"B · V · W", title:"B, V and W",
    tip:`<b>V</b>: top teeth gently on the bottom lip, and buzz. <b>B</b>: both lips close, then pop. <b>W</b>: round lips like a kiss, teeth don't touch. <i>very</i> ≠ <i>berry</i> ≠ <i>wary</i>.`,
    pairs:[["vest","west"],["vine","wine"],["vet","wet"],["verse","worse"],["vow","wow"],["very","berry"],["vest","best"],["vote","boat"],
           ["van","ban"],["curve","curb"],["marvel","marble"],["vowel","towel"],["veil","bale"],["vase","base"],["wine","vine"],["west","vest"]],
    lines:["We visited a very old village in the valley.","Vincent drove a white van to the west.","I voted for a vote on the boat.",
           "Will you wear the velvet vest this evening?","Every week we walk with our vet.","The waves were violent but the view was wonderful.",
           "Victor's video went viral overnight.","We value what we have won."] },
  { id:"ee", name:"ship · sheep", title:"Short i and long ee",
    tip:`<b>Short i</b> (ship, live, fill) is short and relaxed, mouth a little open. <b>Long ee</b> (sheep, leave, feel) is long, with a <b>smile</b>. Make the long one really long: <i>sheeeep</i>.`,
    pairs:[["ship","sheep"],["live","leave"],["fill","feel"],["bit","beat"],["hit","heat"],["sit","seat"],["chip","cheap"],["still","steal"],
           ["slip","sleep"],["fit","feet"],["lip","leap"],["rich","reach"],["mill","meal"],["will","wheel"],["fist","feast"],["grin","green"]],
    lines:["The sheep are on the ship.","Please sit in this seat.","I feel ill; can you fill my glass?","Will they leave or will they live here?",
           "These chips are cheap.","Sit in this seat and keep still.","Six green trees in the street.","He didn't eat his meal this week."] },
  { id:"shch", name:"SH · CH", title:"SH and CH",
    tip:`<b>SH</b> is a long, soft, continuous sound, like asking for silence: <i>shhh</i>. <b>CH</b> starts with a stop, like <i>t</i> + <i>sh</i>: a short burst. <i>share</i> ≠ <i>chair</i>.`,
    pairs:[["ship","chip"],["share","chair"],["wash","watch"],["shoes","choose"],["cash","catch"],["sheep","cheap"],["wish","witch"],
           ["shop","chop"],["sherry","cherry"],["mash","match"],["shin","chin"],["sharp","charm"],["dish","ditch"],["shore","chore"]],
    lines:["She chose cheap shoes at the shop.","Watch me wash the dishes.","Which chair should I share?","Watch the chef chop the fish in the shop.",
           "Check your cash before you catch the train.","I wish I could choose a shorter chapter."] },
  { id:"jy", name:"J · Y", title:"J and Y",
    tip:`<b>Y</b> (yes, yet) is soft: the tongue just glides, nothing closes. <b>J</b> (jet, joke) starts with a stop, like <i>d</i> + a buzz. <i>yes</i> ≠ <i>Jess</i>, <i>yolk</i> ≠ <i>joke</i>.`,
    pairs:[["yes","Jess"],["yet","jet"],["year","jeer"],["yolk","joke"],["yam","jam"],["Yale","jail"],["yell","gel"],
           ["use","juice"],["young","jump"],["yard","jar"]],
    lines:["Yes, I've just used the yellow jar.","The young journalist joined us yesterday.","Your juice is in the fridge.",
           "Did you enjoy your year in Japan?","I just told a joke about a yolk.","The jet hasn't landed yet."] },
  { id:"end", name:"Endings", title:"Word endings: say the last sound",
    tip:`English needs the <b>last consonant</b>, and it changes the word: <i>bed</i> ≠ <i>bet</i>, <i>price</i> ≠ <i>prize</i>. A <b>voiced</b> ending (d, g, z, v, b) makes the vowel before it <b>longer</b>: <i>beeed</i> vs <i>bet</i>.`,
    pairs:[["bed","bet"],["back","bag"],["rice","rise"],["price","prize"],["half","have"],["cap","cab"],["seat","seed"],["lab","lap"],
           ["card","cart"],["peace","peas"],["bus","buzz"],["ice","eyes"],["safe","save"],["proof","prove"],["bat","bad"],["dog","dock"]],
    lines:["He missed the last bus and walked back.","I tasted the hot rice and the iced tea.","He paid for the bag and the bed.",
           "Put the cap back in the bag.","My bag is in the back of the cab.","Prices rise when demand grows."] }
];
function soundSkill(S){
  return {
    id:"snd-" + S.id, name:S.name, title:S.title, tip:S.tip,
    make(lv){
      if (lv === 1){
        const p = pick(S.pairs), w = pick(p);
        return { kind:"say", text:w, alternatives:true, min:1, tip:S.tip, other:p[0] === w ? p[1] : p[0], key:w };
      }
      if (lv === 2){
        const p = shuffle(pick(S.pairs).slice());
        return { kind:"say", text:`${p[0]}, not ${p[1]}`, min:1, tip:S.tip, key:p.join("/") };
      }
      const t = pick(S.lines);
      return { kind:"say", text:t, min:.85, tip:S.tip, key:t };
    }
  };
}

/* tongue twisters: level 3 also needs speed (at least 140 words a minute) */
const TWISTERS = [
  [1, "Red lorry, yellow lorry."], [1, "Six sticky skeletons."], [1, "Fresh French fried fish."], [1, "Which witch is which?"],
  [1, "Three free throws."], [1, "Greek grapes."], [1, "She sees cheese."], [1, "A proper copper coffee pot."], [1, "Very well, very well, very well."],
  [1, "Thin sticks, thick bricks."], [1, "Truly rural."],
  [2, "She sells seashells by the seashore."], [2, "Peter Piper picked a peck of pickled peppers."], [2, "I scream, you scream, we all scream for ice cream."],
  [2, "Betty bought some butter, but the butter was bitter."], [2, "A big black bear sat on a big black rug."], [2, "Four fine fresh fish for you."],
  [2, "Six slippery snails slid slowly seaward."], [2, "How can a clam cram in a clean cream can?"], [2, "Eleven benevolent elephants."],
  [2, "Vincent vowed vengeance very vehemently."],
  [3, "How much wood would a woodchuck chuck if a woodchuck could chuck wood?"],
  [3, "Whether the weather is warm, whether the weather is hot, we have to put up with the weather, whether we like it or not."],
  [3, "I thought a thought, but the thought I thought wasn't the thought I thought I thought."],
  [3, "The thirty-three thieves thought that they thrilled the throne throughout Thursday."],
  [3, "Unique New York, you know you need unique New York."],
  [3, "If two witches were watching two watches, which witch would watch which watch?"],
  [3, "Can you can a can as a canner can can a can?"]
];
const twisters = {
  id:"twisters", name:"Twisters", title:"Tongue twisters",
  tip:`Start <b>slowly and clearly</b>; every sound counts. Then speed up. Level 1–2: get the words right. Level 3: right <b>and fast</b> (140+ words a minute).`,
  make(lv){
    const [, t] = pick(TWISTERS.filter(x => x[0] === lv));
    return { kind:"say", text:t, min:lv === 1 ? .8 : .9, wpm:lv === 3 ? 140 : 0, tip:this.tip, key:t };
  }
};

AR.TOPICS.push({ id:"sounds", emoji:"👄", title:"Sounds", desc:"The tricky sounds: TH, B/V/W, ship/sheep, SH/CH, J/Y, endings, and tongue twisters",
  skills:SOUNDS.map(soundSkill).concat([twisters]) });

/* =====================================================================
   🎵 MELODY: what makes speech sound alive. Pitch is measured from the microphone.
   ===================================================================== */
const SHADOW = [
  [1, "That's AMAZING!"], [1, "No WAY!"], [1, "I LOVE it!"], [1, "What a BEAUTIFUL day!"], [1, "You did it! WELL done!"],
  [1, "That was SO close!"], [1, "I can't BELIEVE it!"], [1, "Oh, that's a GREAT idea!"], [1, "Wait, WHAT?"], [1, "This is the BEST pizza ever!"],
  [1, "Oh no, not AGAIN!"], [1, "Happy BIRTHDAY!"],
  [2, "I waited TWO hours, and he NEVER showed up."], [2, "It wasn't just good, it was ABSOLUTELY delicious."],
  [2, "Honestly, it was the BEST weekend I've had all year."], [2, "We missed the train by ONE minute. ONE!"],
  [2, "She didn't just pass the exam, she got the TOP mark."], [2, "I asked for a SMALL coffee, and they gave me a BUCKET."],
  [2, "First it rained, then it SNOWED, and then the power went OFF."], [2, "You won't BELIEVE who I met at the airport."],
  [2, "It's not EXPENSIVE, it's just not CHEAP."], [2, "I said TUESDAY, not THURSDAY!"],
  [3, "So there I was, standing in the rain, with NO umbrella, NO phone, and NO idea where I was."],
  [3, "The view from the top was so incredible that for a moment, NOBODY said a word."],
  [3, "I told him it was a TERRIBLE idea, and guess what? It WAS a terrible idea."],
  [3, "It took us three hours to get there, but believe me, it was worth EVERY minute."],
  [3, "Not only did we get lost, but we ended up at the WRONG wedding."],
  [3, "If you think the film was long, you should have seen how long it took to find the CAR."],
  [3, "I've tried yoga, running and swimming, but NOTHING beats a long walk."],
  [3, "The funny thing is, the shortcut took TWICE as long as the normal way."]
];
const shadow = {
  id:"shadow", name:"Shadowing", title:"Shadowing: copy the music",
  tip:`Listen, then say it the same way, but <b>bigger</b>. Go <b>higher and louder</b> on the CAPITAL words, and lower in between. If it feels over the top, it probably sounds natural. The app measures your <b>pitch range</b>: under 4 semitones sounds flat, 6+ sounds lively.`,
  make(lv){
    const [, t] = pick(SHADOW.filter(x => x[0] === lv));
    return { kind:"melody", goal:"range", min:[0, 5, 6, 7][lv], text:t, say:t.toLowerCase(), listen:true, tip:this.tip, key:t };
  }
};

const RISE1 = ["Are you ready?", "Do you like coffee?", "Is this seat free?", "Have you been here before?", "Can you help me?", "Is it far from here?",
  "Did you sleep well?", "Would you like some tea?", "Are you coming tonight?", "Is that your car?", "Do you have a minute?", "Can I sit here?"];
const FALL1 = ["I'll see you tomorrow.", "It's starting to rain.", "We need to talk.", "That's all for today.", "I don't think so.",
  "The shop closes at six.", "I'm really looking forward to it.", "We had a great time.", "It's on the second floor.", "Let's get started."];
const FALL2 = ["Where do you live?", "What time is it?", "How was your weekend?", "Why did you leave?", "Who told you that?", "What do you do?",
  "When does it start?", "How much is it?", "Which one do you want?", "Where did you buy that?", "What are you doing tonight?", "How did it go?"];
const RISE2 = ["You're leaving tomorrow?", "She said yes?", "You've never seen the sea?", "It's free?", "You ran a marathon?", "He's only twenty?",
  "You cooked all this?", "They cancelled it?", "You've been here since six?", "It's already December?"];
const TAGS = [
  ["It's on Friday, isn't it?", "rise", "You're not sure: you're really asking."],
  ["It's on Friday, isn't it?", "fall", "You're sure: you just want them to agree."],
  ["You're coming with us, aren't you?", "rise", "You don't know: it's a real question."],
  ["You're coming with us, aren't you?", "fall", "You expect yes."],
  ["Lovely weather, isn't it?", "fall", "Small talk: you're sure it's lovely."],
  ["You haven't seen my keys, have you?", "rise", "You hope they have."],
  ["That was a great film, wasn't it?", "fall", "You loved it; you're inviting agreement."],
  ["You're not angry, are you?", "rise", "You're worried: you really want to know."],
  ["We've met before, haven't we?", "rise", "You're not sure."],
  ["We've met before, haven't we?", "fall", "You remember them; you're confirming."]
];
const LISTS = ["We need eggs, milk, bread and butter.", "I speak English, Spanish and a little French.", "You can have tea, coffee or juice.",
  "We visited Rome, Florence and Venice.", "Bring a towel, some water and a hat."];
const intonation = {
  id:"tune", name:"Up or down?", title:"Intonation: up ↗ or down ↘ at the end",
  tip:`<b>Yes/no questions</b> go <b>up</b> at the end ↗ (<i>Are you ready?</i>). <b>Wh- questions</b> (what, where, how…) go <b>down</b> ↘, like statements: <i>Where do you live?</i> ↘. Going up on everything sounds unsure; going flat sounds bored. Make the last word <b>glide</b>.`,
  make(lv){
    let text, goal, why;
    if (lv === 1){
      if (Math.random() < .55){ text = pick(RISE1); goal = "rise"; why = "A yes/no question: up at the end ↗"; }
      else { text = pick(FALL1); goal = "fall"; why = "A statement: down at the end ↘"; }
    } else if (lv === 2){
      if (Math.random() < .6){ text = pick(FALL2); goal = "fall"; why = "A wh- question: down at the end ↘ (it is not a yes/no question)"; }
      else { text = pick(RISE2); goal = "rise"; why = "Surprised, checking what you heard: up ↗"; }
    } else {
      if (Math.random() < .7){ const t = pick(TAGS); text = t[0]; goal = t[1]; why = t[2] + (goal === "rise" ? " Up ↗ on the tag." : " Down ↘ on the tag."); }
      else { text = pick(LISTS); goal = "fall"; why = "A list: up on each item, down ↘ on the last one: it tells people you've finished."; }
    }
    return { kind:"melody", goal, text:text + (goal === "rise" ? " ↗" : " ↘"), say:text, listen:lv < 3, meaning:why, tip:this.tip, key:text + goal };
  }
};

/* contrastive stress: the same sentence means different things */
const STRESS = [
  [1, "Can you give me the RED bag?", "Not the blue one."], [1, "Can you give ME the red bag?", "Not him: me."],
  [1, "Can you give me the red BAG?", "Not the red box."],
  [1, "We're meeting at SIX on Friday.", "Not at seven."], [1, "We're meeting at six on FRIDAY.", "Not on Thursday."],
  [1, "My BROTHER lives in London.", "Not my sister."], [1, "My brother lives in LONDON.", "Not in Paris."],
  [2, "I ordered a LARGE coffee.", "Not a small one."], [2, "I ordered a large COFFEE.", "Not tea."], [2, "I ORDERED a large coffee.", "…but I never got it."],
  [2, "I ordered a large coffee.", "Not you: me.", "I"], [2, "My brother LIVES in London.", "He doesn't just work there."],
  [2, "WE'RE meeting at six on Friday.", "Not just you: all of us."], [2, "It's not my JOB.", "It's my hobby."],
  [3, "I didn't say she stole the money.", "Someone else said it.", "I"], [3, "I DIDN'T say she stole the money.", "I never said that!"],
  [3, "I didn't SAY she stole the money.", "I only hinted at it."], [3, "I didn't say SHE stole the money.", "Someone else stole it."],
  [3, "I didn't say she STOLE the money.", "She borrowed it."], [3, "I didn't say she stole the MONEY.", "She stole something else."],
  [3, "I didn't say she stole THE money.", "She stole some money, not that money."]
];
const stress = {
  id:"stress", name:"Stress", title:"Stress the word that matters",
  tip:`The word you stress changes the meaning. Make it <b>higher, louder and longer</b>, and keep the other words quiet and quick. The device voice can't do this for you: it's your turn to be the actor. Listen back and judge: did the word jump out?`,
  make(lv){
    const [, t, meaning, me] = pick(STRESS.filter(x => x[0] === lv));
    const text = me ? t.replace(new RegExp("\\b" + me + "\\b"), "*" + me + "*") : t;     // *I*: stress this word too
    return { kind:"melody", goal:"stress", min:[0, 4, 4.5, 5][lv], text, plain:t, say:t.toLowerCase(), listen:false, meaning:"…" + meaning, tip:this.tip, key:t + meaning };
  }
};

/* thought groups: pause at each / */
const CHUNKS = [
  [1, "When I got home, / I made a cup of tea."], [1, "If it rains tomorrow, / we'll stay inside."], [1, "To be honest, / I didn't enjoy it."],
  [1, "After lunch, / we went for a walk."], [1, "In my opinion, / it's too expensive."], [1, "My best friend, / who lives in Canada, / is visiting next week."],
  [1, "Every morning, / I go for a run."], [1, "Believe it or not, / I've never been to the cinema alone."],
  [2, "The problem is / that nobody told us / about the change."], [2, "Last summer, / my family and I / drove across the country / in an old van."],
  [2, "What I really want / is a quiet weekend / with no phone / and a good book."],
  [2, "If you practise every day, / even for fifteen minutes, / you'll notice the difference."],
  [2, "The man who sold me the car / told me / it had never been in an accident."],
  [2, "As soon as we arrived, / it started to rain, / so we went straight back / to the hotel."],
  [3, "The best advice I ever got / came from my grandmother, / who told me / that worrying / is like paying a debt / you don't owe."],
  [3, "When you're explaining something complicated, / slow down, / give one idea at a time, / and pause / to let it land."],
  [3, "Although the train was late, / the hotel was full / and it rained all week, / we still had / the best holiday of our lives."],
  [3, "If I could live anywhere in the world, / I'd choose a small town by the sea, / where people know your name / and nobody is in a hurry."],
  [3, "The moment I opened the door, / I knew / that something was wrong, / because the cat / was sitting on the table / wearing my hat."],
  [3, "What surprised me most / wasn't the size of the city, / or the noise, / but how friendly / everyone was."]
];
const chunks = {
  id:"chunks", name:"Pauses", title:"Pauses: speak in chunks",
  tip:`Fluent speakers don't speak fast; they speak in <b>chunks</b>, with a short pause at each <b>/</b>. A pause gives the listener time and gives <b>weight</b> to what comes next. Don't rush to fill the silence.`,
  make(lv){
    const [, t] = pick(CHUNKS.filter(x => x[0] === lv));
    const n = (t.match(/\//g) || []).length;
    return { kind:"melody", goal:"pauses", pauses:n, text:t, say:t, listen:true, tip:this.tip, key:t };
  }
};

/* one sentence, many moods: excited and surprised need a wide range; bored and sad a narrow one */
const MOOD_LINES = ["We're going to the beach tomorrow.", "He called me last night.", "The meeting has been moved to Friday.", "You bought a new car.",
  "It's raining again.", "She's coming to dinner.", "We have to start again.", "I got the job.", "The train is late.", "They've painted the kitchen orange."];
const MOODS = {
  excited:{ emoji:"🤩", lv:1, range:"wide", how:"Big jumps up and down, faster, brighter." },
  bored:{ emoji:"😑", lv:1, range:"narrow", how:"Flat on purpose: low, slow, every word the same." },
  surprised:{ emoji:"😲", lv:2, range:"wide", how:"Start high, go even higher, stretch the key word." },
  sad:{ emoji:"😢", lv:2, range:"narrow", how:"Low, soft and slow, falling at the end." },
  annoyed:{ emoji:"😤", lv:3, range:"self", how:"Hit the words hard, short and clipped." },
  sarcastic:{ emoji:"🙄", lv:3, range:"self", how:"Exaggerated, slow, with a long swoop on the key word: you mean the opposite." }
};
const moods = {
  id:"moods", name:"Moods", title:"One sentence, many moods",
  tip:`Same words, different feelings. This trains you to <b>use the whole range of your voice</b>. Excited and surprised need a <b>wide</b> range; bored and sad a <b>narrow</b> one. Notice how much of the meaning is in the music, not the words.`,
  make(lv){
    const m = pick(Object.keys(MOODS).filter(k => MOODS[k].lv <= lv && (lv === 1 || MOODS[k].lv >= lv - 1)));
    const t = pick(MOOD_LINES), M = MOODS[m];
    return { kind:"melody", goal:"mood", mood:m, moodRange:M.range, min:6, max:4.5, text:t, say:t, listen:false,
             meaning:`${M.emoji} Say it <b>${m}</b>. ${M.how}`, tip:this.tip, key:t + m };
  }
};

AR.TOPICS.push({ id:"melody", emoji:"🎵", title:"Melody", desc:"The music of English: pitch range, up or down, stress, pauses, moods",
  skills:[shadow, intonation, stress, chunks, moods] });

/* =====================================================================
   🎨 WORDS: replace bland words with vivid ones. Choose, then say the example with feeling.
   ===================================================================== */
const STRONG = [
  [1, "very tired", "exhausted", "After a twelve-hour flight, I was absolutely exhausted."], [1, "very hungry", "starving", "What's for dinner? I'm starving!"],
  [1, "very cold", "freezing", "Close the window, it's freezing in here!"], [1, "very hot", "boiling", "It was boiling on the beach, so we jumped in the sea."],
  [1, "very big", "huge", "They live in a huge house by the lake."], [1, "very small", "tiny", "The flat was tiny: one room and a kitchen in a cupboard."],
  [1, "very good", "excellent", "Thanks, that's an excellent question."], [1, "very bad", "awful", "The food was awful and the service was worse."],
  [1, "very funny", "hilarious", "Her speech was hilarious; everyone was crying with laughter."], [1, "very tasty", "delicious", "This soup is delicious. Can I have the recipe?"],
  [1, "very scared", "terrified", "I'm terrified of flying."], [1, "very angry", "furious", "My boss was furious when the client left."],
  [1, "very dirty", "filthy", "After the football match, his shirt was filthy."], [1, "very crowded", "packed", "The train was packed; I stood the whole way."],
  [2, "very happy", "thrilled", "I was thrilled when they offered me the job."], [2, "very sad", "heartbroken", "She was heartbroken when her dog died."],
  [2, "very surprised", "astonished", "I was astonished by how quickly he learned."], [2, "very clean", "spotless", "The kitchen was spotless after the party, amazingly."],
  [2, "very old", "ancient", "We walked through the ancient streets of the old town."], [2, "very beautiful", "stunning", "The view from the top was stunning."],
  [2, "very important", "crucial", "Sleep is crucial if you want to learn fast."], [2, "very interesting", "fascinating", "It was a fascinating documentary about octopuses."],
  [2, "very boring", "tedious", "Filling in forms is so tedious."], [2, "very loud", "deafening", "The music at the concert was deafening."],
  [2, "very wet", "soaked", "I forgot my umbrella and got completely soaked."], [2, "very thirsty", "parched", "Can I have some water? I'm parched."],
  [2, "very busy", "swamped", "Sorry, I'm swamped at work this week."], [2, "very confused", "baffled", "I was completely baffled by the instructions."],
  [2, "very strange", "bizarre", "It was a bizarre dream: my cat was driving a bus."],
  [3, "very ugly", "hideous", "He wore a hideous green jumper to the wedding."], [3, "very bright", "dazzling", "The snow was dazzling in the morning sun."],
  [3, "very dark", "pitch-black", "The power went out and the house was pitch-black."], [3, "very rich", "loaded", "Her uncle is loaded; he owns three hotels."],
  [3, "with no money at all", "broke", "I can't come out tonight, I'm broke until payday."], [3, "very cheap", "dirt cheap", "The flights were dirt cheap in February."],
  [3, "very expensive (unfairly)", "extortionate", "Eight euros for a coffee? That's extortionate!"], [3, "very sure", "convinced", "I'm convinced we've met before."],
  [3, "very calm and peaceful", "serene", "The lake was serene at sunrise."], [3, "very disappointed", "gutted", "We lost in the final minute. I was gutted."],
  [3, "very easy to do", "effortless", "She makes speaking three languages look effortless."], [3, "very small and uncomfortable (a room)", "cramped", "Six of us shared a cramped little office."]
];
const VERBS = [
  [1, "walk slowly, relaxed", "stroll", "We strolled along the beach after dinner."], [1, "look at something for a long time", "stare", "Why is that man staring at us?"],
  [1, "look quickly", "glance", "She glanced at her watch and stood up."], [1, "say very quietly", "whisper", "He whispered the answer to me."],
  [1, "say loudly and angrily", "yell", "The coach yelled at the players from the side."], [1, "eat fast and hungrily", "devour", "The kids devoured the pizza in two minutes."],
  [1, "drink in small amounts", "sip", "She sipped her coffee and looked out of the window."], [1, "run very fast for a short distance", "sprint", "I sprinted for the bus and just made it."],
  [1, "move quickly because you're late", "rush", "Sorry, I have to rush, my train leaves at five."], [1, "cry loudly", "sob", "The little boy sobbed when he lost his balloon."],
  [2, "look secretly, for a moment", "peek", "No peeking! Close your eyes."], [2, "admit something reluctantly", "confess", "I have to confess, I've never read the book."],
  [2, "say firmly that something is true", "insist", "He insisted he was right, but he wasn't."], [2, "laugh quietly to yourself", "chuckle", "She chuckled as she read the message."],
  [2, "laugh in a silly, nervous way", "giggle", "The students giggled at the back of the class."], [2, "hold very tightly", "grip", "Grip the handle and pull hard."],
  [2, "throw carelessly", "toss", "He tossed his keys onto the table."], [2, "break into many small pieces", "shatter", "The glass fell and shattered on the floor."],
  [2, "say something quietly and unclearly, annoyed", "mutter", "He muttered something about the weather and left."], [2, "walk with heavy, angry steps", "stomp", "She stomped up the stairs and slammed the door."],
  [3, "walk unsteadily, almost falling", "stagger", "He staggered out of the boat after six hours at sea."], [3, "think carefully for a long time", "ponder", "She pondered the question before answering."],
  [3, "make something clearer", "clarify", "Could you clarify what you mean by soon?"], [3, "rise very quickly (prices)", "skyrocket", "House prices have skyrocketed in the city."],
  [3, "complain in a bad-tempered way", "grumble", "He's always grumbling about the traffic."], [3, "eat slowly, in small bites", "nibble", "She nibbled a biscuit while she worked."],
  [3, "move slowly and quietly so nobody hears", "tiptoe", "I tiptoed past the baby's room."], [3, "be full of energy and noise", "buzz", "The city was buzzing on the night of the final."]
];
const LINKS = [
  [1, "add another point", "On top of that,", "The flat is cheap. On top of that, it's close to the station."],
  [1, "give an example", "For instance,", "Some words are hard to say. For instance, 'thoroughly'."],
  [1, "sum up at the end", "All in all,", "All in all, it was a great trip."],
  [1, "give your opinion", "If you ask me,", "If you ask me, the old version was better."],
  [1, "admit something honestly", "To be honest,", "To be honest, I didn't understand a word."],
  [1, "say what happened because of it", "As a result,", "It rained all night. As a result, the match was cancelled."],
  [2, "contrast with what you just said", "That said,", "It's expensive. That said, it's worth every penny."],
  [2, "point to the real issue", "The thing is,", "I'd love to come. The thing is, I'm working on Saturday."],
  [2, "disagree politely", "I see your point, but", "I see your point, but I think we need more time."],
  [2, "say something surprising", "Believe it or not,", "Believe it or not, I've never seen the sea."],
  [2, "say it again more simply", "In other words,", "The shop is closing down. In other words, everything must go."],
  [2, "give the final point of a list", "Last but not least,", "Last but not least, thank you all for coming."],
  [3, "buy time to think", "That's a good question. Let me think.", "That's a good question. Let me think. I'd say about five years."],
  [3, "connect to something just mentioned", "Speaking of which,", "We need a holiday. Speaking of which, have you booked the flights?"],
  [3, "start a story vividly", "So, picture this:", "So, picture this: it's midnight, and the car won't start."],
  [3, "give a careful, softened opinion", "It seems to me that", "It seems to me that we're rushing this."],
  [3, "get straight to the main point", "Long story short,", "Long story short, we missed the flight."],
  [3, "show you're about to give the key point", "Here's the thing:", "Here's the thing: nobody reads the manual."]
];
const IDIOMS = [
  [1, "very easy", "a piece of cake", "The exam was a piece of cake."], [1, "very expensive", "cost an arm and a leg", "That watch must have cost an arm and a leg."],
  [1, "feeling a bit ill", "under the weather", "I'm feeling a bit under the weather today."], [1, "extremely happy", "over the moon", "She was over the moon about the baby."],
  [1, "go to bed", "hit the sack", "I'm exhausted, I'm going to hit the sack."], [1, "not something I like", "not my cup of tea", "Opera is not really my cup of tea."],
  [1, "sleep very well", "sleep like a log", "After the hike I slept like a log."],
  [2, "say exactly the right thing", "hit the nail on the head", "You hit the nail on the head: the problem is time."],
  [2, "very rarely", "once in a blue moon", "We only eat out once in a blue moon."], [2, "reveal a secret by accident", "let the cat out of the bag", "Who let the cat out of the bag about the party?"],
  [2, "make people feel relaxed at the start", "break the ice", "He told a joke to break the ice."], [2, "be in the same difficult situation", "in the same boat", "Don't worry, we're all in the same boat."],
  [2, "it's your decision now", "the ball is in your court", "I've made my offer. The ball is in your court."], [2, "feel nervous before something", "have butterflies in my stomach", "I always have butterflies in my stomach before a talk."],
  [3, "do something unpleasant you've been avoiding", "bite the bullet", "I finally bit the bullet and called the bank."],
  [3, "solve two problems with one action", "kill two birds with one stone", "I cycle to work, so I kill two birds with one stone."],
  [3, "start again because the plan failed", "back to the drawing board", "The client hated it, so it's back to the drawing board."],
  [3, "get to the main point", "cut to the chase", "Let's cut to the chase: how much does it cost?"],
  [3, "deal with a problem when it happens, not now", "cross that bridge when we come to it", "What if it rains? We'll cross that bridge when we come to it."],
  [3, "finally tell the truth", "come clean", "He came clean about the broken window."],
  [3, "something sold very cheaply", "a steal", "Twenty euros for these boots? That's a steal!"]
];
/* the example with the answer blanked out (a single word may have an ending: stroll → strolled), or null if it isn't there as is */
const blank = (example, answer) => {
  const e = answer.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), re = new RegExp("\\b" + e + (/\s/.test(answer) ? "" : "\\w*"), "i");
  return re.test(example) ? example.replace(re, "_____") : null;
};
function wordSkill(id, name, title, tip, bank, ask){
  return {
    id, name, title, tip,
    make(lv){
      const pool = bank.filter(x => x[0] === lv), [, meaning, answer, example] = pick(pool);
      const others = sample(bank.filter(x => x[2] !== answer), 3).map(x => x[2]);
      const gap = lv > 1 ? blank(example, answer) : null;
      const prompt = gap ? `${ask(meaning)}<div class="ctx">“${AR.esc(gap)}”</div>` : ask(meaning);
      return { kind:"choice", prompt, choices:shuffle([answer].concat(others)), answer, example, explain:`<b>${AR.esc(answer)}</b> = ${AR.esc(meaning)}`, tip, key:answer };
    }
  };
}
const words = [
  wordSkill("strong", "Strong words", "Strong adjectives instead of very + …",
    `<b>very + a weak word</b> is the #1 reason speech sounds bland. One strong word is shorter and has more punch: <i>very tired</i> → <b>exhausted</b>. Don't say <i>very exhausted</i>; say <b>absolutely exhausted</b>.`,
    STRONG, m => `One word for <b>${AR.esc(m)}</b>?`),
  wordSkill("verbs", "Precise verbs", "Precise verbs: say how",
    `A precise verb paints the picture by itself: not <i>walked slowly</i> but <b>strolled</b>; not <i>said quietly</i> but <b>whispered</b>. Fewer words, more colour.`,
    VERBS, m => `One verb for <b>${AR.esc(m)}</b>?`),
  wordSkill("links", "Linking phrases", "Linking phrases: guide your listener",
    `Linking phrases are signposts: they tell people where you're going and make you sound organised and confident. They also give you a second to think.`,
    LINKS, m => `How do you <b>${AR.esc(m)}</b>?`),
  wordSkill("idioms", "Idioms", "Everyday idioms",
    `Native speakers use idioms all the time. A few well-chosen ones make you sound relaxed and natural. Don't overdo it: one per conversation is plenty.`,
    IDIOMS, m => `What's a natural way to say <b>${AR.esc(m)}</b>?`)
];
AR.TOPICS.push({ id:"words", emoji:"🎨", title:"Words", desc:"Swap bland for vivid: strong adjectives, precise verbs, linking phrases, idioms", skills:words });

/* =====================================================================
   🗣 TALK: speak for 45 / 60 / 90 seconds with a simple structure. Measured: pace, pauses, pitch range, fillers, bland words.
   ===================================================================== */
const CARDS = {
  describe:{ name:"Describe", steps:["The big picture in one sentence", "Three vivid details: what you see, hear, smell", "How it makes you feel"] },
  story:{ name:"Tell a story", steps:["Set the scene: when, where, who", "The problem", "The turning point", "How it ended, and what you learned"] },
  opinion:{ name:"Give your opinion", steps:["Your point, clearly", "The reason", "An example", "Your point again, in new words"] },
  explain:{ name:"Explain", steps:["What it is, in one sentence", "How it works", "An example", "Why it matters"] },
  persuade:{ name:"Persuade", steps:["A hook: a question or a surprising fact", "The main benefit", "Answer one objection", "Tell them what to do"] }
};
const PROMPTS = {
  describe:["Describe the street where you live.", "Describe your favourite place to relax.", "Describe the best meal you've ever had.",
    "Describe a person who has influenced you.", "Describe your perfect weekend.", "Describe a city you've visited.", "Describe your workplace or study place.",
    "Describe a photo that means a lot to you.", "Describe your favourite season.", "Describe a market or shop you love."],
  story:["Tell me about a time you got lost.", "Tell me about a day when everything went wrong.", "Tell me about the best trip you've ever taken.",
    "Tell me about a time you were really surprised.", "Tell me about a mistake that taught you something.", "Tell me about your first job.",
    "Tell me about a time you helped a stranger.", "Tell me about a funny thing that happened recently.", "Tell me about a time you were nervous.",
    "Tell me how you met a good friend."],
  opinion:["Is it better to live in a city or in the countryside?", "Should everyone learn to cook?", "Are phones making us less social?",
    "Is it better to rent or to buy a home?", "Should schools teach money skills?", "Is working from home better than working in an office?",
    "Are holidays better at the beach or in the mountains?", "Should people retire later?", "Is it important to learn a second language?", "Are books better than films?"],
  explain:["Explain how to make your favourite dish.", "Explain what you do at work to a ten-year-old.", "Explain how to get from your home to the nearest station.",
    "Explain a hobby you enjoy to someone who's never tried it.", "Explain a tradition from your country.", "Explain how to stay calm before a presentation.",
    "Explain why the sky is blue, as best you can.", "Explain how you organise your week.", "Explain a game you liked as a child.", "Explain how to choose a good holiday."],
  persuade:["Persuade me to visit your home town.", "Persuade me to start running.", "Persuade me to read your favourite book.",
    "Persuade me to switch off my phone for a day.", "Persuade me to learn your language.", "Persuade me to try a food I've never eaten.",
    "Persuade me to take a cold shower tomorrow morning.", "Persuade me to adopt a pet.", "Persuade me to go to bed earlier.", "Persuade me to travel by train instead of plane."]
};
const talk = {
  id:"talk", name:"Speak", title:"Speak for a minute",
  tip:`Take 15 seconds to think, then speak without stopping. Follow the card, use <b>one strong word</b> per point, <b>pause</b> between ideas, and let your voice <b>go up and down</b>. Level 1: 45 seconds. Level 2: 60. Level 3: 90.`,
  make(lv){
    const kind = pick(Object.keys(PROMPTS)), prompt = pick(PROMPTS[kind]);
    return { kind:"talk", prompt, card:CARDS[kind], secs:[0, 45, 60, 90][lv], tip:this.tip, key:prompt };
  }
};
AR.TOPICS.push({ id:"talk", emoji:"🗣", title:"Talk", desc:"Speak for a minute with structure. See your pace, pauses, pitch range, fillers and bland words", skills:[talk] });

AR.CONTENT = { SOUNDS, TWISTERS, SHADOW, RISE1, FALL1, FALL2, RISE2, TAGS, LISTS, STRESS, CHUNKS, MOOD_LINES, MOODS, STRONG, VERBS, LINKS, IDIOMS, PROMPTS, CARDS };
})();
