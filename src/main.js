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
import { createMinimapRadar } from './ui/minimapRadar.js';
import { setupPhoneUI } from './ui/phoneUI.js';
import { setupClueBoardUI } from './ui/clueBoardUI.js';
import { setupPuzzlesUI } from './ui/puzzlesUI.js';

const SAVE_KEY = 'lane400_save_v2';
const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
const toBn = (n) => String(n).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
const formatClock = (m) => `১০:${toBn(String(Math.max(0, Math.min(44, Math.floor(m)))).padStart(2, '0'))} PM`;

function makeDefaultState() {
  return {
    started: false,
    loop: 1,
    act: 1,
    minutes: 0,
    aliTrust: 45,
    neelaTrust: 40,
    jabbarSuspicion: 35,
    clues: ['sms_n'],
    deductions: [],
    items: [],
    messages: [...INITIAL_SMS],
    unreadSms: 1,
    logs: [{ loop: 1, time: '১০:০০ PM', text: 'পুরান ঢাকার ৪০০ নম্বর গলিতে প্রবেশ।' }],
    unlockedVoices: [],
    discoveredEndings: [],
    userPhotos: [],
    radioSolved: false,
    pharmacyUnlocked: false,
    darkroomSolved: false,
    cctvSolved: false,
    jabbarAlly: false,
    aliKeyGiven: false,
    neelaProtected: false,
    aliSpoken: false,
    clockPaused: false,
    endingActive: false,
  };
}

let state = makeDefaultState();

// Load persistent localStorage save & ending trophies!
function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function persistSave() {
  try {
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({
        ...state,
        started: false,
        clockPaused: false,
        endingActive: false,
      })
    );
  } catch {
    // ignore storage quota
  }
}

const existingSave = loadSave();
if (existingSave && Array.isArray(existingSave.discoveredEndings)) {
  state.discoveredEndings = existingSave.discoveredEndings;
}

let dialogueQueue = [];
let currentVoiceId = null;
let lastInteractable = null;

const titleScreen = document.getElementById('title-screen');
const endingScreen = document.getElementById('ending-screen');
const hudTop = document.getElementById('hud-top');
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
const hudAct = document.getElementById('hud-act');
const hudClock = document.getElementById('hud-clock');
const objText = document.getElementById('obj-text');
const countdownBar = document.getElementById('countdown-bar');
const radarDist = document.getElementById('radar-dist');

if (existingSave && (existingSave.clues?.length > 1 || existingSave.discoveredEndings?.length > 0)) {
  const sum = document.getElementById('save-summary');
  sum.textContent = `সেভ পাওয়া গেছে: লুপ ${toBn(existingSave.loop || 1)}, ক্লু ${toBn(existingSave.clues?.length || 1)}, সংগৃহীত এন্ডিং ${toBn(existingSave.discoveredEndings?.length || 0)}/৬`;
  sum.classList.remove('hidden');
  document.getElementById('btn-continue').classList.remove('hidden');
}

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
  persistSave();
}

function addClue(clueId) {
  if (!state.clues.includes(clueId) && CLUES[clueId]) {
    state.clues.push(clueId);
    soundEngine.playSFX('clue');
    toast(`নতুন ক্লু: ${CLUES[clueId].title}`);
    persistSave();
  }
}

function addItem(itemId) {
  if (!state.items.includes(itemId) && ITEMS[itemId]) {
    state.items.push(itemId);
    toast(`সংগৃহীত: ${ITEMS[itemId].name}`);
    persistSave();
  }
}

function pushSms(sender, text) {
  state.messages.push({ sender, time: formatClock(state.minutes), text });
  state.unreadSms++;
  soundEngine.playSFX('notify');
  phoneUI.notifyUnread(state.unreadSms);
  toast(`নতুন মেসেজ: ${sender}`);
  persistSave();
}

function openEvidence(title, img, caption) {
  document.getElementById('evidence-title').textContent = title;
  document.getElementById('evidence-img').src = img;
  document.getElementById('evidence-caption').textContent = caption;
  document.getElementById('evidence-modal').classList.remove('hidden');
}
window._openEv = openEvidence;

function getActiveObjective() {
  if (!state.aliSpoken) return { targetId: 'ali', label: 'আলী চাচা', text: 'চা স্টলে আলী চাচার সাথে কথা বলো' };
  if (!state.clues.includes('fuchka_witness')) return { targetId: 'fuchka', label: 'রহিমের ফুচকা', text: 'ফুচকা স্টলে রাতের সাক্ষ্য নাও' };
  if (!state.clues.includes('fashion_jacket')) return { targetId: 'fashion_house', label: 'নিউ ফ্যাশন হাউস', text: 'নিউ ফ্যাশন হাউসে জ্যাকেট বিল খোঁজো' };
  if (!state.pharmacyUnlocked) return { targetId: 'pharmacy', label: 'মায়া ফার্মেসি', text: 'রেডিও কোড (৪০০৩) দিয়ে মায়া ফার্মেসি খোলো' };
  if (!state.darkroomSolved) return { targetId: 'darkroom', label: 'ডার্করুম', text: 'তিনতলা বাড়িতে নীলার কথা শুনে ডার্করুম ছবি ডেভেলপ করো' };
  if (!state.aliKeyGiven) return { targetId: 'ali', label: 'আলী চাচা', text: 'আলী চাচার কাছ থেকে মেইন সুইচ চাবি নাও' };
  if (!state.cctvSolved) return { targetId: 'control_room', label: 'কন্ট্রোল রুম', text: 'ব্রেকার সুইচ ও সিসিটিভি ডিভিআর চালু করো' };
  return { targetId: 'sohel', label: 'সোহেল / ঘাট / প্রেস', text: 'সিদ্ধান্ত নাও: গোডাউন (সোহেল), চকবাজার প্রেস, নাকি বুড়িগঙ্গা ঘাটের নৌকা!' };
}

function computeAct() {
  if (state.cctvSolved) return 4;
  if (state.pharmacyUnlocked) return 3;
  if (state.clues.includes('fuchka_witness')) return 2;
  return 1;
}

function updateHUD() {
  state.act = computeAct();
  hudLoop.textContent = `লুপ ${toBn(state.loop)}`;
  hudAct.textContent = `অধ্যায় ${toBn(state.act)}/৪`;
  hudClock.textContent = formatClock(state.minutes);
  hudClock.classList.toggle('urgent', state.minutes >= 38);
  countdownBar.style.transform = `scaleX(${Math.min(1, state.minutes / 44)})`;
  objText.textContent = getActiveObjective().text;

  document.getElementById('bar-ali').style.transform = `scaleX(${Math.max(0.02, state.aliTrust / 100)})`;
  document.getElementById('bar-neela').style.transform = `scaleX(${Math.max(0.02, state.neelaTrust / 100)})`;
  document.getElementById('bar-jabbar').style.transform = `scaleX(${Math.max(0.02, state.jabbarSuspicion / 100)})`;

  soundEngine.setHeartbeat(state.started && !state.endingActive && state.minutes >= 38);
}

function saveVoiceClip(voiceId) {
  const meta = VOICE_SCRIPTS.find((v) => v.id === voiceId);
  if (meta && !state.unlockedVoices.some((x) => x.id === voiceId)) {
    state.unlockedVoices.push({ id: voiceId, speaker: CHARACTERS[meta.char]?.name || meta.char, text: meta.text });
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
  dlgPortrait.alt = `${ch.name}-এর পোর্ট্রেট`;
  dlgSpeaker.textContent = ch.name;
  dlgSpeaker.style.color = ch.color;
  dlgRole.textContent = ch.role;
  dlgText.textContent = node.text;
  dlgChoices.innerHTML = '';

  if (node.voice) playCharacterLine(node.speaker, node.voice);
  else {
    currentVoiceId = null;
    soundEngine.stopVoice();
    world?.setCharacterSpeaking(null, false);
    dlgVoiceEq.classList.remove('speaking');
  }
  if (node.reaction) world?.triggerCharacterReaction(node.speaker, node.reaction, 2.8);
  if (node.onEnter) node.onEnter();

  if (node.choices?.length) {
    dlgNextWrap.classList.add('hidden');
    node.choices.forEach((c) => {
      const btn = document.createElement('button');
      btn.className = 'choice-btn' + (c.style ? ` ${c.style}` : '');
      btn.innerHTML = `${c.tag ? `<span class="tag">[${c.tag}]</span>` : ''}${c.label}`;
      btn.addEventListener('click', () => {
        soundEngine.playSFX('switch');
        c.effect?.();
        persistSave();
        updateHUD();
        if (c.next) dialogueQueue = [...c.next, ...dialogueQueue];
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
    toast(`লুপ ${toBn(state.loop)} আনলক হয়েছে।`);
    persistSave();
  }
}

function triggerTimeLoopReset(reasonText, targetLoop = null) {
  soundEngine.stopVoice();
  soundEngine.setHeartbeat(false);
  soundEngine.playSFX('blackout');
  world.setLightsOff(true);

  const black = document.getElementById('blackout-screen');
  document.getElementById('blackout-text').textContent = reasonText || 'রাত ১০:৪৪ PM — সব লাইট নিভে গেল...';
  black.classList.add('active');
  setTimeout(() => soundEngine.playVoice('sohel_l1_kill'), 350);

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
          persistSave();
          updateHUD();
          addLog('টাইম-লুপ রিসেট! আবার রাত ১০:০০ PM।');
          startDialogue([{
            speaker: 'rafsan',
            voice: state.loop >= 3 ? 'rafsan_l3_wake' : 'rafsan_l2_wake',
            text: state.loop >= 3 ? 'এই মেয়েটা... আমি তো ওকে চিনি! কিন্তু ওর নাম ভুলে গেলাম কেমনে?' : 'অসম্ভব! আমি তো এখনই মারা গেলাম! ঘড়িটা আবার ঠিক রাত ১০:০০ PM!',
          }]);
        }, 420);
      } else {
        rClock.textContent = formatClock(cur);
      }
    }, 60);
  }, 2200);
}

// ALL INTERACTIONS (Longer Gated 4-Act Story + 6 Multi-Location Endings!)
function handleInteract(id) {
  if (state.endingActive) return;

  if (id === 'ali') {
    state.aliSpoken = true;
    persistSave();
    if (state.darkroomSolved && !state.aliKeyGiven) {
      startDialogue([
        { speaker: 'rafsan', voice: 'rafsan_l4_ali', text: 'চাচা, আর নাটক কইরেন না। ইমরানের চিকিৎসার কাগজগুলা... ওই রাতে ক্যাশ-ব্যাগ না, আপনে পোলাডার রিপোর্ট নিয়া দৌড় দিছিলেন।' },
        {
          speaker: 'ali', voice: 'ali_l4_confess',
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
    startDialogue([{
      speaker: 'ali', voice: 'ali_l1_01',
      text: 'এই বৃষ্টির রাতে ৪০০ নম্বর গলিতে নতুন মানুষ? ভাই, চা টা খাইয়া তাড়াতাড়ি বাইর হইয়া যান। এই গলির রাত ভালো না।',
      choices: [
        {
          label: '“আমি ‘এন’ নামের কাউকে খুঁজছি।”', tag: 'চাপ', style: 'danger',
          effect: () => { state.minutes += 1.5; world?.triggerCharacterReaction('ali', 'shock', 2.4); },
          next: [{ speaker: 'ali', voice: 'ali_l1_02', text: 'আরে মিয়া ভাই, এই গলিতে রাতের বেলা হাওয়াও চুরি কইরা বয়। বেশি ঘাটাঘাটি কইরেন না, বিপদে পড়বেন।' }],
        },
        {
          label: '“চাচা, ঠিক ১০:৪৪-এ গলির সব লাইট নিভে যাবে।”', tag: 'টাইম-লুপ ক্লু', style: 'secret',
          effect: () => { state.aliTrust = Math.min(100, state.aliTrust + 18); addItem('pharmacy_note'); advanceLoopIfNeeded(2); },
          next: [{ speaker: 'ali', voice: 'ali_l2_shock', text: 'তাইলে... তাইলে আপনেও স্বপ্ন দেখতাছেন? ওই রাতেও ঠিক ১০:৪৪-এ কারেন্ট গেছিলো। রেডিওটা ঘুরাইয়া দেখেন, কোডটা পাইবেন!' }],
        },
        { label: 'আলী চাচার রেডিওটা পরীক্ষা করো', tag: 'পাজল ১', effect: () => setTimeout(() => puzzlesUI.openRadioPuzzle(), 120) },
      ],
    }]);
  } else if (id === 'radio' || id === 'pharmacy') {
    puzzlesUI.openRadioPuzzle();
  } else if (id === 'noor_elec') {
    addClue('noor_dvr_log');
    startDialogue([{ speaker: 'vendor', text: 'নূর ইলেকট্রনিক্সের মালিক বলল: “ভাই, আমাদের বাইরের ক্যামেরায় রাত ১০:১৫-এ একটা কালো SUV গোডাউনের পেছনে থামতে দেখছি!”' }]);
  } else if (id === 'fuchka') {
    addClue('fuchka_witness');
    state.aliTrust = Math.min(100, state.aliTrust + 6);
    pushSms('রহিম মামা (ফুচকা)', 'রাত ১০:৪২-এ একই জ্যাকেটের দুজন লোক ঢুকেছিল—দ্বিতীয়জনের হাতে সিলভার ব্রেসলেট ছিল!');
    startDialogue([{ speaker: 'vendor', text: '“ভাই, ফুচকার টক পরে খাইবেন! ওই রাতে ঠিক আপনার মতো জ্যাকেট পরা দুজন ঢুকছিল... একজনের হাতে সিলভার ব্রেসলেট!”' }]);
  } else if (id === 'fashion_house') {
    addClue('fashion_jacket');
    addItem('jacket_receipt');
    startDialogue([{ speaker: 'rafsan', text: 'নিউ ফ্যাশন হাউসের ক্যাশ মেমোতে দেখা যাচ্ছে—১৪ নভেম্বর একই মডেলের ২টি কালো জ্যাকেট কিনেছিল “সোহেল”! মানে ওটা আমাকে ফাঁসানোর ফাঁদ ছিল!' }]);
  } else if (id === 'mama_sweets') {
    addClue('mama_ledger');
    startDialogue([{ speaker: 'vendor', text: 'মামা সুইটসের খাতায় লেখা: “রাত ৯:৪০-এ গোডাউনের দারোয়ানের জন্য স্পেশাল মিষ্টি পাঠানো হয়েছিল—বিল দিয়েছে সোহেল।”' }]);
  } else if (id === 'jilapi') {
    addClue('jilapi_receipt');
    addItem('jilapi_packet');
    startDialogue([{ speaker: 'rafsan', text: 'গরম জিলাপির কাগজটা খুলে দেখি—এটা তো ১৪ নভেম্বরের কেমিক্যাল ড্রাম ডেলিভারির রসিদ! নিচে পরিষ্কার সাইন: “সোহেল”!' }]);
  } else if (id === 'kebab') {
    pushSms('Unknown (N)', 'সাবধান! ৪০০ নম্বর গলির পর ৪০১ নম্বর গলিটাও আজ রাত ১০:০০টায় জেগে উঠবে।');
    startDialogue([{ speaker: 'rafsan', text: 'কাবাবের ধোঁয়ার মাঝে এক বৃদ্ধ ফিসফিস করে বলল: “ভাই, এই গলির শেষ নাই। ৪০০-র পর ৪০১ নম্বর গলিটাও নাকি আজ রাতে শুরু হবে।”' }]);
  } else if (id === 'jabbar') {
    if (state.cctvSolved) {
      startDialogue([{
        speaker: 'jabbar', voice: 'jabbar_l4_standoff',
        text: 'এই বুড়াই তো সব জানতো! নেতারে খবর দিছিলো, আবার আজকে পুলিশ আনবার লাইগা নাটক করতাছে!',
        choices: [
          {
            label: 'সিসিটিভি দেখিয়ে জব্বারকে সাক্ষী হতে রাজি করাও', tag: 'Alliance',
            effect: () => { state.jabbarAlly = true; state.jabbarSuspicion = Math.max(5, state.jabbarSuspicion - 25); },
            next: [{ speaker: 'jabbar', voice: 'jabbar_l4_flip', text: 'সোহেল... শালা কুত্তা! ওই রাতে আমারে কইছিলো গোডাউন খালি আছে! আমি যদি জানতাম ইমরান ভেতরে... ঠিক আছে, আমি সাক্ষী হমু!' }],
          },
          { label: '“এখন সরে যা, তোর হিসাব আলাদা!”', tag: 'Threat', style: 'danger', effect: () => { state.jabbarSuspicion = Math.min(100, state.jabbarSuspicion + 30); } },
        ],
      }]);
      return;
    }
    startDialogue([{
      speaker: 'jabbar', voice: 'jabbar_l1_01', text: 'অ্যাই বেটা! সামনে দেইখা হাঁটস না? সর রাস্তা থিকা!',
      choices: [
        {
          label: '“আপনার নামে ‘এন’ যে খাম পাঠাইছে, ওটা আমার হাতে।”', tag: 'Bluff', style: 'secret',
          effect: () => { state.jabbarSuspicion += 15; addItem('brass_keys'); addItem('pharmacy_note'); advanceLoopIfNeeded(2); },
          next: [{ speaker: 'jabbar', voice: 'jabbar_l2_confront', text: 'তুই... তুই কই পাইলি এন-এর খামটা?! আমার লগে চোটপাট মারিস না, পুরান ঢাকার গলিতে ঢুকছস—বাইরে যাওয়ার রাস্তা খুঁইজা পাবি না!' }],
        },
        {
          label: 'পড়ে যাওয়া চাবির গোছাটা কুড়িয়ে নাও', tag: 'Observe',
          effect: () => {
            addItem('brass_keys');
            if (state.loop === 1) setTimeout(() => triggerTimeLoopReset('পেছন থেকে ভারী বুটের শব্দ... ল্যাম্পপোস্ট নিভে গেল!', 2), 400);
          },
        },
      ],
    }]);
  } else if (id === 'diary') {
    addClue('burned_diary');
    startDialogue([{ speaker: 'rafsan', text: 'সিঁড়ির নিচে পোড়া ডায়েরির পাতা: ১৪ নভেম্বর, ইমরানকে নকল ওষুধ খাইয়ে গোডাউনে রাখা হয়েছিল!' }]);
  } else if (id === 'neela') {
    startDialogue([{
      speaker: 'neela', voice: state.loop >= 3 ? 'neela_l3_01' : 'neela_l1_01',
      text: state.loop >= 3 ? 'তিনটা লুপ লাগলো তোমার আমার মুখটা চিনতে, রাফসান? তুমি আমাকে ভেতরে ফেলে রেখে গিয়েছিলে...' : 'ওপরে এসো! জলদি! নিচে থাকা যাবে না, লাইট নিভে যাবে!',
      choices: [
        { label: '“আমার কিছু মনে পড়ছে না নীলা, আমাকে মাফ কর।”', tag: 'Empathy', effect: () => { state.neelaTrust = Math.min(100, state.neelaTrust + 22); addItem('pocket_watch'); } },
        {
          label: 'ভাঙা ক্যামেরা লেন্সটা দেখাও', tag: 'Evidence', style: 'secret',
          effect: () => { state.neelaTrust = Math.min(100, state.neelaTrust + 28); addItem('pocket_watch'); advanceLoopIfNeeded(3); },
          next: [{ speaker: 'neela', voice: 'neela_l3_lens', text: 'ওটা তোমার ক্যামেরার লেন্স! তার মানে তুমি ওদের সাথে ডিল করোনি... যাও, তিনতলার লাল ডার্করুমে ছবিগুলো ডেভেলপ করো!' }],
        },
      ],
    }]);
  } else if (id === 'darkroom') {
    if (!state.pharmacyUnlocked) {
      toast('আগে মায়া ফার্মেসি থেকে ভাঙা লেন্স ও লগবুক উদ্ধার করো।');
      return;
    }
    puzzlesUI.openDarkroomPuzzle();
  } else if (id === 'control_room') {
    if (!state.aliKeyGiven && state.aliTrust < 75) {
      toast('তালাবদ্ধ! আগে ডার্করুম ছবি বের করে আলী চাচার কাছ থেকে মাস্টার চাবি নাও।');
      return;
    }
    if (state.cctvSolved) {
      startDialogue([{
        speaker: 'rafsan',
        text: 'সিসিটিভি ও মেইন সুইচ বক্স এখন আমার নিয়ন্ত্রণে।',
        choices: [
          ...(state.darkroomSolved && state.aliTrust >= 60 && state.neelaTrust >= 55
            ? [{ label: 'মেইন লাইট চালু রেখে পুলিশে সব প্রমাণ লাইভ পাঠাও', tag: 'True Ending', style: 'secret', effect: () => showEnding('true') }]
            : []),
          { label: 'এখনো বাকি সূত্র সংগ্রহ করতে চাই', tag: 'Continue' },
        ],
      }]);
    } else {
      puzzlesUI.openBreakerPuzzle();
    }
  } else if (id === 'newspaper') {
    addClue('old_newspaper');
    addItem('torn_newspaper');
    const canPress = state.darkroomSolved && state.clues.includes('jilapi_receipt');
    startDialogue([{
      speaker: 'rafsan', voice: 'rafsan_news_clue',
      text: 'চৌদ্দোই নভেম্বরের পত্রিকা: “পুরান ঢাকার গোডাউনে ভয়াবহ আগুন, ফটোগ্রাফার নিখোঁজ!” ...ওটা তো আমারই নাম!',
      choices: [
        ...(canPress
          ? [{ label: 'সব ছবি ও রসিদ সকালের পত্রিকার প্রেসে ছাপাতে দাও (সোহেলের কাছে না গিয়েই!)', tag: 'Press Ending', style: 'secret', effect: () => showEnding('press_expose') }]
          : []),
        { label: 'পত্রিকাটা ব্যাগে রাখো', tag: 'Keep' },
      ],
    }]);
  } else if (id === 'majhi') {
    addClue('majhi_testimony');
    addItem('ghat_lantern');
    state.aliTrust = Math.min(100, state.aliTrust + 8);
    const canBoat = state.clues.includes('old_newspaper') && state.neelaTrust >= 55;
    startDialogue([{
      speaker: 'majhi', voice: 'majhi_ghat_01',
      text: 'ওই রাতে নৌকা ভইরা ড্রামগুলা সোহেলই আনছিলো, বাপ। বুড়িগঙ্গার পানি সবই দেখছে... আমি ভয়ে কাউরে কই নাই।',
      choices: [
        ...(canBoat
          ? [{ label: 'নীলাকে নিয়ে রহমত মাঝির নৌকায় বুড়িগঙ্গার ওপারে পালিয়ে যাও!', tag: 'Boat Ending', style: 'secret', effect: () => showEnding('boat_escape') }]
          : []),
        { label: 'সাক্ষ্য নিয়ে শহরে ফিরে যাও', tag: 'Continue' },
      ],
    }]);
  } else if (id === 'sohel') {
    // GATED: Players cannot end the game in 2 minutes anymore!
    if (!state.pharmacyUnlocked || !state.darkroomSolved || !state.cctvSolved) {
      toast('এখনো সোহেলের মুখোমুখি হওয়ার মতো যথেষ্ট প্রমাণ নেই! আগে ফার্মেসি, ডার্করুম ও কন্ট্রোল রুম শেষ করো।');
      return;
    }
    openFinalConfrontation();
  }
}

function openFinalConfrontation() {
  state.minutes = 43;
  state.clockPaused = true;
  updateHUD();
  soundEngine.playSFX('thunder');

  const canTrue = state.darkroomSolved && state.cctvSolved && state.aliTrust >= 60 && state.neelaTrust >= 55;
  const canSecret = canTrue && state.clues.includes('secret_polaroid') && state.items.includes('secret_sim') && state.clues.includes('fashion_jacket') && state.clues.includes('majhi_testimony');

  startDialogue([
    { speaker: 'sohel', voice: 'sohel_l5_reveal', text: 'তিন বছর ধরে এই গলির মানুষ শান্তিতে ঘুমাইতো, রাফসান। তুই আবার ছবি আর ফাইল নিয়া ফিরা আসলি? তাইলে দেখা যাক—আজ সকাল হয়, নাকি তোদের শেষ রাত!' },
    {
      speaker: 'neela', voice: 'neela_l5_brave',
      text: 'দশটা পনেরোতে তুমি আগুন লাগাওনি সোহেল—তুমি দশটা চুয়াল্লিশে প্রমাণ পোড়াতে এসেছিলে! কিন্তু আজ আর কারেন্ট যাবে না!',
      choices: [
        ...(canTrue ? [{ label: 'সব প্রমাণ লাইভ/পুলিশে পাঠাও', tag: 'True Ending', style: 'secret', effect: () => showEnding('true') }] : []),
        ...(canSecret ? [{ label: 'গোপন সিম ও পোলারয়েড-৪০১ ডিকোড করো', tag: 'Secret Ending', style: 'secret', effect: () => showEnding('secret') }] : []),
        { label: 'আইনের অপেক্ষা না করে সোহেলকে গোডাউনে তালা মারো', tag: 'Anti-Hero Ending', effect: () => showEnding('antihero') },
        { label: 'ভয়ে সোহেলের সাথে দরকষাকষি করো', tag: 'Bad Ending', style: 'danger', effect: () => showEnding('bad') },
      ],
    },
  ]);
}

function showEnding(type) {
  state.endingActive = true;
  world.setPaused(true);
  closeDialogue();
  soundEngine.setHeartbeat(false);

  if (!state.discoveredEndings.includes(type)) {
    state.discoveredEndings.push(type);
  }
  persistSave();

  const e = ENDINGS[type];
  document.getElementById('ending-bg').style.background = e.bg;
  document.getElementById('ending-badge').textContent = e.badge;
  document.getElementById('ending-title').textContent = e.title;
  document.getElementById('ending-location').textContent = `স্থান: ${e.location}`;
  document.getElementById('ending-text').textContent = e.text;
  document.getElementById('ending-stats').innerHTML = `
    <span>সংগৃহীত এন্ডিং: ${toBn(state.discoveredEndings.length)}/৬</span>
    <span>লুপ: ${toBn(state.loop)}</span>
    <span>ক্লু: ${toBn(state.clues.length)}/${toBn(Object.keys(CLUES).length)}</span>
    <span>উন্মোচিত সত্য: ${toBn(state.deductions.length)}/৫</span>
  `;
  endingScreen.classList.remove('hidden');
  endingScreen.classList.add('active');
  syncUIBlock();
  if (e.voice) soundEngine.playVoice(e.voice);
}

// INIT 3D WORLD, RADAR & UI
const canvas = document.getElementById('game-canvas');
const minimap = createMinimapRadar(document.getElementById('minimap-canvas'));
const world = createOldDhakaWorld(canvas, {
  onInteract: (id) => { if (!anyModalOpen()) handleInteract(id); },
  onHoverChange: (item) => {
    lastInteractable = item;
    if (item && state.started && !anyModalOpen() && !state.endingActive) {
      interactLabel.textContent = item.label;
      interactPrompt.classList.remove('hidden');
    } else interactPrompt.classList.add('hidden');
  },
});
world.setPaused(true);

const phoneUI = setupPhoneUI(() => state, { formatClock, getClue: (id) => CLUES[id], openEvidence });
const clueBoardUI = setupClueBoardUI(() => state, { toast, addLog, updateHUD });
const puzzlesUI = setupPuzzlesUI(() => state, { addClue, addItem, addLog, toast, pushSms, playCharacterLine, advanceLoopIfNeeded });

document.querySelectorAll('[data-close]').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.getElementById(btn.dataset.close).classList.add('hidden');
    syncUIBlock();
  });
});

function launchGameplay() {
  soundEngine.init();
  soundEngine.resume();
  soundEngine.playSFX('notify');
  state.started = true;
  world.setPaused(false);
  titleScreen.classList.remove('active');
  titleScreen.classList.add('hidden');
  hudTop.classList.remove('hidden');
  zoneBar.classList.remove('hidden');
  crosshair.classList.remove('hidden');
  mobileControls.classList.remove('hidden');
  if (state.unreadSms > 0) phoneUI.notifyUnread(state.unreadSms);
  updateHUD();
  syncUIBlock();
}

document.getElementById('btn-start').addEventListener('click', () => {
  const trophies = state.discoveredEndings;
  state = makeDefaultState();
  state.discoveredEndings = trophies;
  persistSave();
  launchGameplay();
  toast('ফোনে অজানা মেসেজ এসেছে (P চাপো)।');
});

document.getElementById('btn-continue').addEventListener('click', () => {
  const saved = loadSave();
  if (saved) state = { ...makeDefaultState(), ...saved };
  launchGameplay();
  toast('সেভ করা খেলা থেকে শুরু হলো।');
});

document.getElementById('btn-controls-toggle').addEventListener('click', () => {
  document.getElementById('controls-guide').classList.toggle('hidden');
});

function toggleTorch() {
  const on = world.toggleFlashlight();
  const btn = document.getElementById('btn-flashlight');
  if (btn) {
    btn.classList.toggle('active', on);
    btn.setAttribute('aria-pressed', String(on));
  }
  soundEngine.playSFX('switch');
  toast(on ? 'টর্চ চালু হয়েছে (F)।' : 'টর্চ বন্ধ।');
}

function takePhoto() {
  if (!state.started || state.endingActive) return;
  const flash = document.getElementById('shutter-flash');
  flash.classList.add('active');
  setTimeout(() => flash.classList.remove('active'), 140);
  soundEngine.playShutter();

  const dataUrl = world.captureSnapshot();
  state.userPhotos = state.userPhotos || [];
  state.userPhotos.unshift({ dataUrl, time: formatClock(state.minutes), place: objText.textContent });
  if (state.userPhotos.length > 5) state.userPhotos.pop();
  persistSave();
  toast(`ছবি সেভ হয়েছে! (মোট: ${toBn(state.userPhotos.length)}/৫ — ফোনের ক্যামেরায় দেখো)`);
  if (state.userPhotos.length === 5 && !state.clues.includes('secret_polaroid')) {
    addClue('secret_polaroid');
    pushSms('Unknown (N)', 'দারুণ ফটোগ্রাফার! ৫টি ছবি তোলার পুরস্কার: গোপন পোলারয়েড ৪০১ আনলক হয়েছে!');
  }
}

document.getElementById('btn-flashlight')?.addEventListener('click', toggleTorch);
document.getElementById('btn-snapshot')?.addEventListener('click', takePhoto);

const qualityBtn = document.getElementById('btn-quality');
const qualityLabel = document.getElementById('quality-label');
const MODE_BN = { smooth: 'স্মুথ', balanced: 'ব্যালেন্স', high: 'হাই' };
qualityBtn?.addEventListener('click', () => {
  const mode = world.cycleQuality();
  qualityLabel.textContent = MODE_BN[mode];
  toast(`গ্রাফিক্স: ${MODE_BN[mode]}`);
});

document.getElementById('btn-dlg-next').addEventListener('click', showNextDialogueNode);
document.getElementById('btn-replay-voice').addEventListener('click', () => {
  if (currentVoiceId) soundEngine.playVoice(currentVoiceId, {
    onStart: () => dlgVoiceEq.classList.add('speaking'),
    onEnd: () => dlgVoiceEq.classList.remove('speaking'),
  });
});

document.getElementById('btn-phone').addEventListener('click', () => { phoneUI.open(); syncUIBlock(); });
document.getElementById('btn-clueboard').addEventListener('click', () => { clueBoardUI.open(); syncUIBlock(); });
document.getElementById('btn-inventory').addEventListener('click', () => {
  const grid = document.getElementById('inventory-grid');
  grid.innerHTML = state.items.length
    ? state.items.map((id) => `<div class="item-tile"><h4>${ITEMS[id].name}</h4><p>${ITEMS[id].desc}</p></div>`).join('')
    : '<p style="color:#94a3b8;">ব্যাগ এখনো খালি।</p>';
  document.getElementById('inventory-modal').classList.remove('hidden');
  syncUIBlock();
});

let isMuted = false;
document.getElementById('btn-mute').addEventListener('click', () => {
  isMuted = !isMuted;
  soundEngine.setMuted(isMuted);
  document.getElementById('mute-icon').textContent = isMuted ? 'মিউট' : 'সাউন্ড';
});

document.querySelectorAll('#zone-bar button').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#zone-bar button').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    world.teleportTo(btn.dataset.zone);
    soundEngine.playSFX('switch');
  });
});

document.querySelectorAll('#mobile-controls button').forEach((btn) => {
  const dir = btn.dataset.move;
  if (dir === 'interact') btn.addEventListener('click', () => world.triggerNearest());
  else {
    btn.addEventListener('pointerdown', () => world.setMobileMove(dir, true));
    btn.addEventListener('pointerup', () => world.setMobileMove(dir, false));
    btn.addEventListener('pointerleave', () => world.setMobileMove(dir, false));
  }
});

document.getElementById('btn-play-again').addEventListener('click', () => window.location.reload());
document.getElementById('btn-reset-save').addEventListener('click', () => {
  localStorage.removeItem(SAVE_KEY);
  window.location.reload();
});

window.addEventListener('keydown', (e) => {
  if (!state.started || state.endingActive) return;
  if (e.code === 'KeyE' && !anyModalOpen() && lastInteractable) handleInteract(lastInteractable.id);
  else if (e.code === 'KeyP') {
    const m = document.getElementById('phone-modal');
    if (m.classList.contains('hidden')) phoneUI.open();
    else m.classList.add('hidden');
    syncUIBlock();
  } else if (e.code === 'KeyC') {
    const m = document.getElementById('clueboard-modal');
    if (m.classList.contains('hidden')) clueBoardUI.open();
    else m.classList.add('hidden');
    syncUIBlock();
  } else if (e.code === 'KeyI') document.getElementById('btn-inventory').click();
  else if (e.code === 'KeyF') toggleTorch();
  else if (e.code === 'KeyV') takePhoto();
  else if (e.code === 'Escape') {
    document.querySelectorAll('.modal').forEach((m) => m.classList.add('hidden'));
    closeDialogue();
    syncUIBlock();
  }
});

// Minimap Radar refresh (smooth 10 Hz — zero CPU drain!)
setInterval(() => {
  if (!state.started || state.endingActive) return;
  const rd = world.getRadarData();
  const obj = getActiveObjective();
  minimap.draw({ ...rd, activeTargetId: obj.targetId });
  const t = rd.targets.find((x) => x.id === obj.targetId);
  if (t && radarDist) {
    const dist = Math.round(Math.hypot(t.x - rd.playerX, t.z - rd.playerZ));
    radarDist.textContent = `${obj.label} — ${toBn(dist)} মি`;
  }
}, 100);

// Clock & Auto-save tick (slower 8-minute loop pace so player enjoys the whole bustling city!)
setInterval(() => {
  if (!state.started || state.endingActive || state.clockPaused) return;
  state.minutes += 0.09;
  if (state.minutes >= 44) {
    state.minutes = 44;
    triggerTimeLoopReset('রাত ১০:৪৪ PM — মেইন সুইচ কেটে গেল! সময় শেষ...');
  }
  const qi = world.getQualityInfo();
  if (qualityLabel) qualityLabel.textContent = `${MODE_BN[qi.mode]} ${qi.fps} FPS`;
  updateHUD();
  if (Math.floor(state.minutes * 10) % 50 === 0) persistSave();
}, 1000);
