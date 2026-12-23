import {
  CHARACTERS,
  CLUES,
  ITEMS,
  INITIAL_SMS,
  VOICE_SCRIPTS,
  ENDINGS,
} from './data/storyData.js';
import { soundEngine } from './audio/soundEngine.js';
import { createOldDhakaWorld } from './scene/oldDhakaWorld.js';
import { setupPhoneUI } from './ui/phoneUI.js';
import { setupClueBoardUI } from './ui/clueBoardUI.js';
import { setupPuzzlesUI } from './ui/puzzlesUI.js';

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
function toBn(num) {
  return String(num).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
}
function formatClock(minutesPastTen) {
  const m = Math.max(0, Math.min(44, Math.floor(minutesPastTen)));
  return `১০:${toBn(String(m).padStart(2, '0'))} PM`;
}

// MASTER GAME STATE
const state = {
  started: false,
  loop: 1,
  minutes: 0, // 0 = 10:00 PM, 44 = 10:44 PM
  aliTrust: 45,
  neelaTrust: 40,
  jabbarSuspicion: 35,
  clues: ['sms_n'],
  deductions: [],
  items: [],
  messages: [...INITIAL_SMS],
  unreadSms: 1,
  logs: [{ loop: 1, time: '১০:০০ PM', text: 'পুরান ঢাকার ৪০০ নম্বর গলিতে প্রবেশ। অজানা মেসেজ পাওয়া গেছে।' }],
  unlockedVoices: [],
  // Progression flags
  radioSolved: false,
  pharmacyUnlocked: false,
  darkroomSolved: false,
  cctvSolved: false,
  jabbarAlly: false,
  aliKeyGiven: false,
  neelaProtected: false,
  clockPaused: false,
  endingActive: false,
};

let dialogueQueue = [];
let currentVoiceId = null;
let lastInteractable = null;

// DOM Elements
const titleScreen = document.getElementById('title-screen');
const endingScreen = document.getElementById('ending-screen');
const hudTop = document.getElementById('hud-top');
const trustStrip = document.getElementById('trust-strip');
const zoneBar = document.getElementById('zone-bar');
const crosshair = document.getElementById('crosshair');
const mobileControls = document.getElementById('mobile-controls');
const interactPrompt = document.getElementById('interact-prompt');
const interactLabel = document.getElementById('interact-label');

const dlgBox = document.getElementById('dialogue-box');
const dlgPortrait = document.getElementById('dlg-portrait');
const dlgSpeaker = document.getElementById('dlg-speaker');
const dlgRole = document.getElementById('dlg-role');
const dlgText = document.getElementById('dlg-text');
const dlgChoices = document.getElementById('dlg-choices');
const dlgNextWrap = document.getElementById('dlg-continue-wrap');
const dlgVoiceEq = document.getElementById('dlg-voice-indicator');

const hudLoop = document.getElementById('hud-loop');
const hudClock = document.getElementById('hud-clock');
const objText = document.getElementById('obj-text');
const countdownBar = document.getElementById('countdown-bar');

function toast(msg) {
  const wrap = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  wrap.appendChild(el);
  setTimeout(() => el.remove(), 4200);
}

function addLog(text) {
  state.logs.push({ loop: state.loop, time: formatClock(state.minutes), text });
}

function addClue(clueId) {
  if (!state.clues.includes(clueId) && CLUES[clueId]) {
    state.clues.push(clueId);
    soundEngine.playSFX('clue');
    toast(`🧩 নতুন ক্লু: ${CLUES[clueId].title}`);
  }
}

function addItem(itemId) {
  if (!state.items.includes(itemId) && ITEMS[itemId]) {
    state.items.push(itemId);
    toast(`🎒 পাওয়া গেছে: ${ITEMS[itemId].name}`);
  }
}

function pushSms(sender, text) {
  state.messages.push({ sender, time: formatClock(state.minutes), text });
  state.unreadSms++;
  soundEngine.playSFX('notify');
  phoneUI.notifyUnread(state.unreadSms);
  toast(`📱 নতুন মেসেজ (${sender})`);
}

function openEvidence(title, img, caption) {
  document.getElementById('evidence-title').textContent = title;
  document.getElementById('evidence-img').src = img;
  document.getElementById('evidence-caption').textContent = caption;
  document.getElementById('evidence-modal').classList.remove('hidden');
}
window._openEv = openEvidence;

function computeObjective() {
  if (state.loop === 1) return 'আলী ভাইয়ের চা স্টল ও জব্বার ভাইয়ের সাথে কথা বলো';
  if (!state.pharmacyUnlocked) return 'রেডিও (৯২.৪→১০১.৬→৮৮.০) দিয়ে মায়া ফার্মেসি খোলো';
  if (!state.darkroomSolved) return 'তিনতলা বাড়িতে নীলার সাথে কথা বলে ডার্করুম পাজল সমাধান করো';
  if (!state.cctvSolved) return 'আলী চাচার থেকে চাবি নিয়ে কন্ট্রোল রুমের সিসিটিভি চালু করো';
  return 'গলির শেষ মাথায় ছায়া মানব (সোহেল)-এর মুখোমুখি হও!';
}

function updateHUD() {
  hudLoop.textContent = `লুপ #${toBn(state.loop)}`;
  hudClock.textContent = formatClock(state.minutes);
  hudClock.classList.toggle('urgent', state.minutes >= 38);
  countdownBar.style.width = `${Math.min(100, (state.minutes / 44) * 100)}%`;
  objText.textContent = computeObjective();

  document.getElementById('bar-ali').style.width = `${Math.max(0, Math.min(100, state.aliTrust))}%`;
  document.getElementById('bar-neela').style.width = `${Math.max(0, Math.min(100, state.neelaTrust))}%`;
  document.getElementById('bar-jabbar').style.width = `${Math.max(0, Math.min(100, state.jabbarSuspicion))}%`;

  soundEngine.setHeartbeat(state.started && !state.endingActive && state.minutes >= 38);
}

function saveVoiceClip(voiceId) {
  const meta = VOICE_SCRIPTS.find((v) => v.id === voiceId);
  if (!meta) return;
  if (!state.unlockedVoices.some((x) => x.id === voiceId)) {
    state.unlockedVoices.push({
      id: voiceId,
      speaker: CHARACTERS[meta.char]?.name || meta.char,
      text: meta.text,
    });
  }
}

function playCharacterLine(charId, voiceId) {
  if (!voiceId) return;
  currentVoiceId = voiceId;
  saveVoiceClip(voiceId);
  world?.setCharacterSpeaking(charId, true);
  soundEngine.playVoice(voiceId, {
    onStart: () => {
      dlgVoiceEq.classList.add('speaking');
      world?.setCharacterSpeaking(charId, true);
    },
    onEnd: () => {
      dlgVoiceEq.classList.remove('speaking');
      world?.setCharacterSpeaking(null, false);
    },
  });
}

function anyModalOpen() {
  return [...document.querySelectorAll('.modal')].some((m) => !m.classList.contains('hidden')) || !dlgBox.classList.contains('hidden');
}

function syncUIBlock() {
  world?.setUIBlocked(anyModalOpen() || !state.started || state.endingActive);
}

// DIALOGUE ENGINE
function startDialogue(nodes) {
  dialogueQueue = [...nodes];
  dlgBox.classList.remove('hidden');
  syncUIBlock();
  showNextDialogueNode();
}

function showNextDialogueNode() {
  const node = dialogueQueue.shift();
  if (!node) {
    closeDialogue();
    return;
  }

  const ch = CHARACTERS[node.speaker] || CHARACTERS.rafsan;
  dlgPortrait.src = ch.portrait;
  dlgSpeaker.textContent = ch.name;
  dlgSpeaker.style.color = ch.color;
  dlgRole.textContent = ch.role;
  dlgText.textContent = node.text;
  dlgChoices.innerHTML = '';

  if (node.voice) {
    playCharacterLine(node.speaker, node.voice);
  } else {
    currentVoiceId = null;
    soundEngine.stopVoice();
    world?.setCharacterSpeaking(null, false);
    dlgVoiceEq.classList.remove('speaking');
  }
  if (node.reaction) {
    world?.triggerCharacterReaction(node.speaker, node.reaction, 2.8);
  }

  if (node.onEnter) node.onEnter();

  if (node.choices && node.choices.length > 0) {
    dlgNextWrap.classList.add('hidden');
    node.choices.forEach((c) => {
      const btn = document.createElement('button');
      btn.className = 'choice-btn' + (c.style ? ` ${c.style}` : '');
      btn.innerHTML = `${c.tag ? `<span class="tag">[${c.tag}]</span>` : ''}${c.label}`;
      btn.addEventListener('click', () => {
        soundEngine.playSFX('switch');
        if (c.effect) c.effect();
        updateHUD();
        if (c.next) {
          dialogueQueue = [...c.next, ...dialogueQueue];
        }
        showNextDialogueNode();
      });
      dlgChoices.appendChild(btn);
    });
  } else {
    dlgNextWrap.classList.remove('hidden');
  }
}

function closeDialogue() {
  soundEngine.stopVoice();
  world?.setCharacterSpeaking(null, false);
  dlgVoiceEq.classList.remove('speaking');
  dlgBox.classList.add('hidden');
  syncUIBlock();
}

function advanceLoopIfNeeded(targetLoop) {
  if (state.loop < targetLoop) {
    state.loop = targetLoop;
    updateHUD();
    toast(`🔁 লুপ #${toBn(state.loop)} আনলক হয়েছে!`);
  }
}

// TIME LOOP RESET FX (10:44 -> 10:00)
function triggerTimeLoopReset(reasonText, targetLoop = null) {
  soundEngine.stopVoice();
  soundEngine.setHeartbeat(false);
  soundEngine.playSFX('blackout');
  world.setLightsOff(true);

  const black = document.getElementById('blackout-screen');
  const bText = document.getElementById('blackout-text');
  bText.textContent = reasonText || 'রাত ১০:৪৪ PM — সব লাইট নিভে গেল...';
  black.classList.add('active');

  setTimeout(() => {
    soundEngine.playVoice('sohel_l1_kill');
  }, 350);

  setTimeout(() => {
    black.classList.remove('active');
    const rewind = document.getElementById('rewind-overlay');
    const rClock = document.getElementById('rewind-clock');
    rewind.classList.add('active');
    soundEngine.playSFX('rewind');

    let cur = Math.max(20, Math.floor(state.minutes));
    const timer = setInterval(() => {
      cur -= 3;
      if (cur <= 0) {
        clearInterval(timer);
        rClock.textContent = '১০:০০ PM';
        setTimeout(() => {
          rewind.classList.remove('active');
          world.setLightsOff(false);
          state.loop = targetLoop ? Math.max(state.loop, targetLoop) : Math.min(5, state.loop + 1);
          state.minutes = 0;
          world.teleportTo('tea');
          updateHUD();
          addLog(`টাইম-লুপ রিসেট! আবার রাত ১০:০০ PM-এ ফিরে এলাম।`);

          if (state.loop === 2) {
            startDialogue([
              {
                speaker: 'rafsan',
                voice: 'rafsan_l2_wake',
                text: 'অসম্ভব! আমি তো... আমি তো এখনই মারা গেলাম! ঘড়িটা... ঘড়িটা আবার ঠিক রাত ১০:০০ PM!',
              },
              {
                speaker: 'ali',
                voice: 'ali_l1_01',
                text: 'এই বৃষ্টির রাতে ৪০০ নম্বর গলিতে নতুন মানুষ? ভাই, চা টা খাইয়া তাড়াতাড়ি বাইর হইয়া যান।',
              },
            ]);
          } else if (state.loop === 3) {
            startDialogue([
              {
                speaker: 'rafsan',
                voice: 'rafsan_l3_wake',
                text: 'এই মেয়েটা... আমি তো ওকে চিনি! কিন্তু ওর নাম ভুলে গেলাম কেমনে?',
              },
            ]);
          }
        }, 450);
      } else {
        rClock.textContent = formatClock(cur);
      }
    }, 65);
  }, 2400);
}

// INTERACTION HANDLER FOR ALL 3D WORLD ZONES & CHARACTERS
function handleInteract(id) {
  if (state.endingActive) return;

  if (id === 'ali') {
    if (state.darkroomSolved && !state.aliKeyGiven) {
      startDialogue([
        {
          speaker: 'rafsan',
          voice: 'rafsan_l4_ali',
          text: 'চাচা, আর নাটক কইরেন না। ইমরানের চিকিৎসার কাগজগুলা... ওই রাতে ক্যাশ-ব্যাগ না, আপনে পোলাডার রিপোর্ট নিয়া দৌড় দিছিলেন।',
        },
        {
          speaker: 'ali',
          voice: 'ali_l4_confess',
          text: 'তুমি... তুমি কে, বাপ? ইমরানের নাম এই গলিতে তিন বছর কেউ মুখে আনে নাই! নেও, মেইন সুইচ বক্সের মাস্টার চাবিটা নেও।',
          onEnter: () => {
            state.aliKeyGiven = true;
            state.aliTrust = 100;
            addItem('switch_key');
            addLog('আলী চাচার কাছ থেকে মেইন সুইচ মাস্টার চাবি পাওয়া গেছে।');
          },
        },
      ]);
      return;
    }

    startDialogue([
      {
        speaker: 'ali',
        voice: 'ali_l1_01',
        text: 'এই বৃষ্টির রাতে ৪০০ নম্বর গলিতে নতুন মানুষ? ভাই, চা টা খাইয়া তাড়াতাড়ি বাইর হইয়া যান। এই গলির রাত ভালো না।',
        choices: [
          {
            label: '“আমি ‘এন’ নামের কাউকে খুঁজছি।”',
            tag: 'চাপ',
            style: 'danger',
            effect: () => {
              state.minutes += 2;
              world?.triggerCharacterReaction('ali', 'shock', 2.6);
              addLog('আলী চাচাকে ‘এন’ এর কথা বলায় তিনি ভয় পেয়ে গেলেন।');
            },
            next: [
              {
                speaker: 'ali',
                voice: 'ali_l1_02',
                text: 'আরে মিয়া ভাই, এই গলিতে রাতের বেলা হাওয়াও চুরি কইরা বয়। বেশি ঘাটাঘাটি কইরেন না, বিপদে পড়বেন।',
              },
            ],
          },
          {
            label: '“চাচা, ঠিক ১০:৪৪-এ গলির সব লাইট নিভে যাবে।”',
            tag: 'টাইম-লুপ ক্লু',
            style: 'secret',
            effect: () => {
              state.aliTrust = Math.min(100, state.aliTrust + 18);
              state.minutes += 2;
              world?.triggerCharacterReaction('ali', 'shock', 3.0);
              addItem('pharmacy_note');
              advanceLoopIfNeeded(2);
            },
            next: [
              {
                speaker: 'ali',
                voice: 'ali_l2_shock',
                text: 'তাইলে... তাইলে আপনেও স্বপ্ন দেখতাছেন? ওই রাতেও ঠিক ১০:৪৪-এ কারেন্ট গেছিলো। রেডিওটা ঘুরাইয়া দেখেন, কোডটা পাইবেন!',
              },
            ],
          },
          {
            label: 'আলী চাচার রেডিওটা পরীক্ষা করো',
            tag: 'পাজল #১',
            effect: () => {
              setTimeout(() => puzzlesUI.openRadioPuzzle(), 120);
            },
          },
        ],
      },
    ]);
  } else if (id === 'radio') {
    puzzlesUI.openRadioPuzzle();
  } else if (id === 'jabbar') {
    if (state.cctvSolved) {
      startDialogue([
        {
          speaker: 'jabbar',
          voice: 'jabbar_l4_standoff',
          text: 'এই বুড়াই তো সব জানতো! নেতারে খবর দিছিলো, আবার আজকে পুলিশ আনবার লাইগা নাটক করতাছে!',
          choices: [
            {
              label: 'সিসিটিভি ফুটেজ দেখিয়ে জব্বারকে সাক্ষী হতে রাজি করাও',
              tag: 'Alliance',
              effect: () => {
                state.jabbarAlly = true;
                state.jabbarSuspicion = Math.max(5, state.jabbarSuspicion - 25);
                addLog('জব্বার ভাই সোহেলের বিরুদ্ধে সাক্ষী হতে রাজি হয়েছে!');
              },
              next: [
                {
                  speaker: 'jabbar',
                  voice: 'jabbar_l4_flip',
                  text: 'সোহেল... শালা কুত্তা! ওই রাতে আমারে কইছিলো গোডাউন খালি আছে! আমি যদি জানতাম ইমরান ভেতরে... ঠিক আছে, আমি সাক্ষী হমু!',
                },
              ],
            },
            {
              label: '“তোর পাপের হিসাব আলাদা, এখন সরে যা!”',
              tag: 'Threat',
              style: 'danger',
              effect: () => {
                state.jabbarSuspicion = Math.min(100, state.jabbarSuspicion + 30);
                addLog('জব্বারকে ভয় দেখিয়ে সরিয়ে দেওয়া হয়েছে।');
              },
            },
          ],
        },
      ]);
      return;
    }

    startDialogue([
      {
        speaker: 'jabbar',
        voice: 'jabbar_l1_01',
        text: 'অ্যাই বেটা! সামনে দেইখা হাঁটস না? সর রাস্তা থিকা!',
        choices: [
          {
            label: '“আপনার নামে ‘এন’ যে খাম পাঠাইছে, ওটা কিন্তু আমার হাতে।”',
            tag: 'Bluff',
            style: 'secret',
            effect: () => {
              state.jabbarSuspicion += 15;
              state.minutes += 3;
              world?.triggerCharacterReaction('jabbar', 'angry', 3.0);
              addItem('brass_keys');
              addItem('pharmacy_note');
              addLog('জব্বার ভয় পেয়ে চাবির গোছা ও ফার্মেসির চিরকুট ফেলে পালালো!');
              advanceLoopIfNeeded(2);
            },
            next: [
              {
                speaker: 'jabbar',
                voice: 'jabbar_l2_confront',
                text: 'তুই... তুই কই পাইলি এন-এর খামটা?! আমার লগে চোটপাট মারিস না, পুরান ঢাকার গলিতে ঢুকছস—বাইরে যাওয়ার রাস্তা খুঁইজা পাবি না!',
              },
            ],
          },
          {
            label: 'ধাক্কা সামলে ওর পকেট থেকে পড়ে যাওয়া চাবিটা কুড়িয়ে নাও',
            tag: 'Observe',
            effect: () => {
              addItem('brass_keys');
              state.minutes += 2;
              if (state.loop === 1) {
                setTimeout(() => {
                  triggerTimeLoopReset('হঠাৎ পেছন থেকে ভারী বুটের শব্দ... ল্যাম্পপোস্ট নিভে গেল!', 2);
                }, 400);
              }
            },
          },
        ],
      },
    ]);
  } else if (id === 'diary') {
    addClue('burned_diary');
    addLog('সিঁড়ির নিচে পোড়া ডায়েরির পাতা উদ্ধার।');
    startDialogue([
      {
        speaker: 'rafsan',
        text: 'সিঁড়ির নিচে একটা পোড়া ডায়েরির পাতা পড়ে আছে... ১৪ই নভেম্বর, ইমরানকে ওষুধ খাইয়ে গোডাউনে রাখা হয়েছিল!',
      },
    ]);
  } else if (id === 'neela') {
    startDialogue([
      {
        speaker: 'neela',
        voice: state.loop >= 3 ? 'neela_l3_01' : 'neela_l1_01',
        text:
          state.loop >= 3
            ? 'তিনটা লুপ লাগলো তোমার আমার মুখটা চিনতে, রাফসান? তুমি আমাকে ভেতরে ফেলে রেখে গিয়েছিলে... নাকি কেউ তোমাকে সরিয়ে নিয়েছিল?'
            : 'ওপরে এসো! জলদি! নিচে থাকা যাবে না, লাইট নিভে যাবে!',
        choices: [
          {
            label: '“আমার কিছু মনে পড়ছে না নীলা... আমাকে মাফ কর।”',
            tag: 'Empathy',
            effect: () => {
              state.neelaTrust = Math.min(100, state.neelaTrust + 22);
              addItem('pocket_watch');
              addLog('নীলার বিশ্বাস বাড়লো। সে তার ভাঙা পকেট ঘড়ি দিল।');
            },
          },
          {
            label: 'রাফসানের ভাঙা ক্যামেরা লেন্সটা দেখাও',
            tag: 'Evidence',
            style: 'secret',
            effect: () => {
              state.neelaTrust = Math.min(100, state.neelaTrust + 28);
              addItem('pocket_watch');
              advanceLoopIfNeeded(3);
            },
            next: [
              {
                speaker: 'neela',
                voice: 'neela_l3_lens',
                text: 'ওটা... ওটা তোমার ক্যামেরার লেন্স! তার মানে তুমি ওদের সাথে ডিল করোনি... তুমি প্রমাণ বাঁচাতেই ভেতরে ঢুকেছিলে! যাও, তিনতলার লাল ডার্করুমে ছবিগুলো ডেভেলপ করো!',
              },
            ],
          },
          {
            label: '“নীলা, তুই গেটের বাইরে যা—বাকিটা আমি দেখছি।”',
            tag: 'Protect',
            effect: () => {
              state.neelaProtected = true;
              state.neelaTrust = Math.min(100, state.neelaTrust + 15);
              toast('গোপন শর্ত পূরণ হয়েছে: নীলা নিরাপদ!');
            },
          },
        ],
      },
    ]);
  } else if (id === 'darkroom') {
    puzzlesUI.openDarkroomPuzzle();
  } else if (id === 'pharmacy') {
    puzzlesUI.openRadioPuzzle();
  } else if (id === 'control_room') {
    if (!state.aliKeyGiven && state.aliTrust < 75) {
      toast('🔒 তালাবদ্ধ! আগে ডার্করুমের ছবি বের করে আলী চাচার কাছ থেকে মাস্টার চাবি নাও।');
      return;
    }
    puzzlesUI.openBreakerPuzzle();
  } else if (id === 'fuchka') {
    addClue('fuchka_witness');
    state.aliTrust = Math.min(100, state.aliTrust + 6);
    pushSms('রহিম মামা (ফুচকা)', 'ভাই, ওই রাতে ১০:৪২-এ ঠিক আপনার জ্যাকেটের মতো ২ জন লোক গলিতে ঢুকছিল—দ্বিতীয় জনের হাতে চকচকে সিলভার ব্রেসলেট ছিল!');
    addLog('রহিমের ফুচকা স্টল থেকে গুরুত্বপূর্ণ সাক্ষ্য উদ্ধার।');
    startDialogue([
      {
        speaker: 'rafsan',
        text: 'রহিম মামা ফিসফিস করে বলল— “ভাই, ফুচকার টক তো পরে খাইবেন! ওই রাতে ১০:৪২-এ ঠিক আপনার মতো দেখতে দুইজন গলিতে ঢুকছিলো... একজনের হাতে সিলভার ব্রেসলেট!”',
      },
    ]);
  } else if (id === 'jilapi') {
    addClue('jilapi_receipt');
    addItem('jilapi_packet');
    addLog('হাজী চাচার জিলাপির ঠোঙায় সোহেলের সাইন করা গোপন ডেলিভারি রসিদ পাওয়া গেছে!');
    startDialogue([
      {
        speaker: 'rafsan',
        text: 'গরম জিলাপির কাগজটা খুলে দেখি—এটা তো ১৪ নভেম্বরের কেমিক্যাল ড্রাম ডেলিভারির রসিদ! নিচে পরিষ্কার সাইন: “সোহেল”!',
      },
    ]);
  } else if (id === 'kebab') {
    pushSms('Unknown (N)', 'তুমি কাবাব কর্নার পর্যন্ত চলে এসেছো! একটা সতর্কবাণী: ৪০০ নম্বর গলি শেষ হলেই... ৪০১ নম্বর গলিটাও জেগে উঠবে।');
    addLog('কাবাব কর্নারে ৪০১ নম্বর গলির রহস্যময় মেসেজ পাওয়া গেছে।');
    startDialogue([
      {
        speaker: 'rafsan',
        text: 'কাবাবের ধোঁয়ার মাঝে একজন বৃদ্ধ ফিসফিস করে বলল— “ভাই, এই গলির শেষ নাই। ৪০০-র পর ৪০১ নম্বর গলিটাও নাকি ঠিক রাত দশটায় শুরু হয়...”',
      },
    ]);
  } else if (id === 'newspaper') {
    addClue('old_newspaper');
    addItem('torn_newspaper');
    addLog('চকবাজার মোড়ে ১৪ নভেম্বরের পুরোনো পত্রিকা উদ্ধার।');
    startDialogue([
      {
        speaker: 'rafsan',
        voice: 'rafsan_news_clue',
        text: 'চৌদ্দোই নভেম্বরের পত্রিকা... প্রথম পাতার শিরোনাম: “পুরান ঢাকার গোডাউনে ভয়াবহ আগুন, একজন ফটোগ্রাফার নিখোঁজ!” ...ওটা তো আমারই নাম!',
      },
    ]);
  } else if (id === 'majhi') {
    addClue('majhi_testimony');
    addItem('ghat_lantern');
    state.aliTrust = Math.min(100, state.aliTrust + 8);
    addLog('বুড়িগঙ্গা ঘাটের মাঝি সোহেলের গোপন নৌকা-চালানের সাক্ষ্য দিয়েছে!');
    startDialogue([
      {
        speaker: 'ali',
        voice: 'majhi_ghat_01',
        text: 'ওই রাতে নৌকা ভইরা ড্রামগুলা সোহেলই আনছিলো, বাপ। বুড়িগঙ্গার পানি সবই দেখছে... আমি ভয়ে কাউরে কই নাই।',
      },
    ]);
  } else if (id === 'sohel') {
    openFinalConfrontation();
  }
}

// FINAL CONFRONTATION & ALL 4 ENDINGS
function openFinalConfrontation() {
  state.minutes = 43;
  state.clockPaused = true;
  updateHUD();
  soundEngine.playSFX('thunder');

  const canTrue =
    state.darkroomSolved &&
    state.cctvSolved &&
    state.aliTrust >= 60 &&
    state.neelaTrust >= 55;
  const canSecret =
    canTrue &&
    state.clues.includes('secret_polaroid') &&
    state.items.includes('secret_sim') &&
    state.clues.includes('radio_code');

  startDialogue([
    {
      speaker: 'sohel',
      voice: 'sohel_l5_reveal',
      text: 'তিন বছর ধরে এই গলির মানুষ শান্তিতে ঘুমাইতো, রাফসান। তুই আবার ছবি আর ফাইল নিয়া ফিরা আসলি? তাইলে দেখা যাক—আজ সকাল হয়, নাকি তোদের শেষ রাত!',
    },
    {
      speaker: 'ali',
      voice: 'ali_l5_brave',
      text: 'আমার পোলাডার রক্তের হিসাব আজ এই ৪০০ নম্বর গলিতেই হইব, সোহেল!',
    },
    {
      speaker: 'neela',
      voice: 'neela_l5_brave',
      text: '১০:১৫-তে তুমি আগুন লাগাওনি সোহেল—তুমি ১০:৪৪-এ প্রমাণ পোড়াতে এসেছিলে! কিন্তু আজ আর কারেন্ট যাবে না!',
      choices: [
        ...(canTrue
          ? [
              {
                label: 'মেইন লাইট অন রেখে সব ছবি, সিসিটিভি ও জব্বারের সাক্ষী পুলিশে/লাইভে পাঠাও',
                tag: 'True Ending',
                style: 'secret',
                effect: () => showEnding('true'),
              },
            ]
          : []),
        ...(canSecret
          ? [
              {
                label: 'গোপন সিম ও পোলারয়েড-৪০১ দিয়ে “ফাইল_৪০১.mp4” ডিকোড করো!',
                tag: 'Secret Ending',
                style: 'secret',
                effect: () => showEnding('secret'),
              },
            ]
          : []),
        {
          label: 'আইনের অপেক্ষা না করে নিজেই সোহেলের লাইটার কেড়ে গোডাউনে তালা মারো',
          tag: 'Anti-Hero Ending',
          effect: () => showEnding('antihero'),
        },
        {
          label: 'ভয়ে সোহেলের সাথে দরকষাকষি করো / প্রমাণ ছাড়াই ঝাঁপিয়ে পড়ো',
          tag: 'Bad Ending',
          style: 'danger',
          effect: () => showEnding('bad'),
        },
      ],
    },
  ]);
}

function showEnding(type) {
  state.endingActive = true;
  world.setPaused(true);
  closeDialogue();
  soundEngine.setHeartbeat(false);

  const e = ENDINGS[type];
  document.getElementById('ending-bg').style.background = e.bg;
  document.getElementById('ending-badge').textContent = e.badge;
  document.getElementById('ending-title').textContent = e.title;
  document.getElementById('ending-text').textContent = e.text;
  document.getElementById('ending-stats').innerHTML = `
    <span>মোট লুপ: ${toBn(state.loop)}</span>
    <span>সংগৃহীত ক্লু: ${toBn(state.clues.length)}/${toBn(Object.keys(CLUES).length)}</span>
    <span>উন্মোচিত সত্য: ${toBn(state.deductions.length)}/৩</span>
    <span>আলী চাচা আস্থা: ${toBn(state.aliTrust)}%</span>
    <span>নীলা আস্থা: ${toBn(state.neelaTrust)}%</span>
  `;
  endingScreen.classList.remove('hidden');
  endingScreen.classList.add('active');
  syncUIBlock();
  if (e.voice) soundEngine.playVoice(e.voice);
}

// INIT 3D WORLD & UI MODALS
const canvas = document.getElementById('game-canvas');
const world = createOldDhakaWorld(canvas, {
  onInteract: (id) => {
    if (!anyModalOpen()) handleInteract(id);
  },
  onHoverChange: (item) => {
    lastInteractable = item;
    if (item && state.started && !anyModalOpen() && !state.endingActive) {
      interactLabel.textContent = item.label;
      interactPrompt.classList.remove('hidden');
    } else {
      interactPrompt.classList.add('hidden');
    }
  },
});

const phoneUI = setupPhoneUI(() => state, {
  formatClock,
  getClue: (id) => CLUES[id],
  openEvidence,
});
const clueBoardUI = setupClueBoardUI(() => state, { toast, addLog, updateHUD });
const puzzlesUI = setupPuzzlesUI(() => state, {
  addClue,
  addItem,
  addLog,
  toast,
  pushSms,
  playCharacterLine,
  advanceLoopIfNeeded,
});

// Close modal buttons
document.querySelectorAll('[data-close]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.getElementById(btn.dataset.close).classList.add('hidden');
    syncUIBlock();
  });
});

// Pause 3D render loop on Title Screen for instant silky startup!
world.setPaused(true);

// Quality Toggle button + live FPS label
const qualityBtn = document.getElementById('btn-quality');
const qualityLabel = document.getElementById('quality-label');
const MODE_BN = { smooth: '⚡ স্মুথ', balanced: '⚖ ব্যালেন্স', high: '✨ হাই' };
qualityBtn?.addEventListener('click', () => {
  const mode = world.cycleQuality();
  qualityLabel.textContent = MODE_BN[mode];
  toast(`গ্রাফিক্স মোড: ${MODE_BN[mode]}`);
});

// Start Game
document.getElementById('btn-start').addEventListener('click', () => {
  soundEngine.init();
  soundEngine.resume();
  soundEngine.playSFX('notify');
  state.started = true;
  world.setPaused(false);
  titleScreen.classList.remove('active');
  titleScreen.classList.add('hidden');
  hudTop.classList.remove('hidden');
  trustStrip.classList.remove('hidden');
  zoneBar.classList.remove('hidden');
  crosshair.classList.remove('hidden');
  mobileControls.classList.remove('hidden');
  phoneUI.notifyUnread(1);
  updateHUD();
  syncUIBlock();
  toast('📱 তোমার ফোনে একটা অজানা মেসেজ এসেছে! (P চাপো)');
});

document.getElementById('btn-controls-toggle').addEventListener('click', () => {
  document.getElementById('controls-guide').classList.toggle('hidden');
});

document.getElementById('btn-dlg-next').addEventListener('click', showNextDialogueNode);
document.getElementById('btn-replay-voice').addEventListener('click', () => {
  if (currentVoiceId) soundEngine.playVoice(currentVoiceId, {
    onStart: () => dlgVoiceEq.classList.add('speaking'),
    onEnd: () => dlgVoiceEq.classList.remove('speaking'),
  });
});

// Top HUD Buttons
document.getElementById('btn-phone').addEventListener('click', () => {
  phoneUI.open();
  syncUIBlock();
});
document.getElementById('btn-clueboard').addEventListener('click', () => {
  clueBoardUI.open();
  syncUIBlock();
});
document.getElementById('btn-inventory').addEventListener('click', () => {
  const grid = document.getElementById('inventory-grid');
  grid.innerHTML = state.items.length
    ? state.items
        .map((id) => {
          const it = ITEMS[id];
          return `<div class="item-tile"><h4>🎒 ${it.name}</h4><p>${it.desc}</p></div>`;
        })
        .join('')
    : `<p style="color:#94a3b8;">ব্যাগ এখনো খালি। গলির চরিত্র ও পাজল থেকে জিনিস সংগ্রহ করো।</p>`;
  document.getElementById('inventory-modal').classList.remove('hidden');
  syncUIBlock();
});

let isMuted = false;
document.getElementById('btn-mute').addEventListener('click', () => {
  isMuted = !isMuted;
  soundEngine.setMuted(isMuted);
  document.getElementById('mute-icon').textContent = isMuted ? '🔇' : '🔊';
});

// Fast Travel Zone Bar
document.querySelectorAll('#zone-bar button').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#zone-bar button').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    world.teleportTo(btn.dataset.zone);
    soundEngine.playSFX('switch');
  });
});

// Mobile D-pad
document.querySelectorAll('#mobile-controls button').forEach((btn) => {
  const dir = btn.dataset.move;
  if (dir === 'interact') {
    btn.addEventListener('click', () => world.triggerNearest());
  } else {
    btn.addEventListener('pointerdown', () => world.setMobileMove(dir, true));
    btn.addEventListener('pointerup', () => world.setMobileMove(dir, false));
    btn.addEventListener('pointerleave', () => world.setMobileMove(dir, false));
  }
});

// Ending Replay
document.getElementById('btn-play-again').addEventListener('click', () => {
  window.location.reload();
});

// Keyboard shortcuts
window.addEventListener('keydown', (e) => {
  if (!state.started || state.endingActive) return;
  if (e.code === 'KeyE' && !anyModalOpen() && lastInteractable) {
    handleInteract(lastInteractable.id);
  } else if (e.code === 'KeyP') {
    const m = document.getElementById('phone-modal');
    if (m.classList.contains('hidden')) phoneUI.open();
    else m.classList.add('hidden');
    syncUIBlock();
  } else if (e.code === 'KeyC') {
    const m = document.getElementById('clueboard-modal');
    if (m.classList.contains('hidden')) clueBoardUI.open();
    else m.classList.add('hidden');
    syncUIBlock();
  } else if (e.code === 'KeyI') {
    document.getElementById('btn-inventory').click();
  } else if (e.code === 'Escape') {
    document.querySelectorAll('.modal').forEach((m) => m.classList.add('hidden'));
    closeDialogue();
    syncUIBlock();
  }
});

// Comfortable cinematic clock progression (10:00 PM -> 10:44 PM)
setInterval(() => {
  if (!state.started || state.endingActive || state.clockPaused) return;
  state.minutes += 0.12; // ~6 min real-time per loop so players can explore & read Bengali signs comfortably
  if (state.minutes >= 44) {
    state.minutes = 44;
    triggerTimeLoopReset('রাত ১০:৪৪ PM — মেইন সুইচ কেটে গেল! সময় শেষ...');
  }
  const qi = world.getQualityInfo();
  if (qualityLabel) qualityLabel.textContent = `${MODE_BN[qi.mode]} • ${qi.fps} FPS`;
  updateHUD();
}, 1000);
