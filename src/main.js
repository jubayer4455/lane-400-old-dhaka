import {
  CHARACTERS,
  CLUES,
  DEDUCTIONS,
  ITEMS,
  INITIAL_SMS,
  RECOVERED_CHAT_L3,
  VOICE_SCRIPTS,
  ENDINGS,
  TIMELINE_NODES,
} from './data/storyData.js';
import { soundEngine } from './audio/soundEngine.js';
import { createOldDhakaWorld } from './scene/oldDhakaWorld.js';
import { createMinimapRadar } from './ui/minimapRadar.js';
import { setupPhoneUI } from './ui/phoneUI.js';
import { setupClueBoardUI } from './ui/clueBoardUI.js';
import { setupPuzzlesUI } from './ui/puzzlesUI.js';
import { downloadEndingShareCard } from './ui/endingCardGenerator.js';
import { loadSavedPhotos, saveDslrPhoto, clearSavedPhotos } from './storage/photoStore.js';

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
    recoveredChatUnlocked: false,
    aliSpoken: false,
    clockPaused: false,
    endingActive: false,
    activeEndingType: 'true',
  };
}

let state = makeDefaultState();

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
    // Store photos in IndexedDB (photoStore.js) instead of bloating localStorage 5MB quota!
    const { userPhotos: _omitPhotos, ...compactState } = state;
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({
        ...compactState,
        photoCount: state.userPhotos?.length || 0,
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

// Hydrate DSLR snapshots asynchronously from IndexedDB (migrating any legacy localStorage snapshots)
loadSavedPhotos(existingSave?.userPhotos || []).then((photos) => {
  state.userPhotos = photos;
});

let dialogueQueue = [];
let currentVoiceId = null;
let lastInteractable = null;
let sirenPlayedInLoop = false;

const titleScreen = document.getElementById('title-screen');
const endingScreen = document.getElementById('ending-screen');
const hudTop = document.getElementById('hud-top');
const zoneBar = document.getElementById('zone-bar');
const crosshair = document.getElementById('crosshair');
const mobileControls = document.getElementById('mobile-controls');
const interactPrompt = document.getElementById('interact-prompt');
const interactLabel = document.getElementById('interact-label');
const rideBanner = document.getElementById('ride-banner');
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
  if (!state.pharmacyUnlocked) return { targetId: 'pharmacy', label: 'মায়া ফার্মেসি', text: 'রেডিওর মর্স কোড ডিকোড করে মায়া ফার্মেসি খোলো' };
  if (!state.darkroomSolved) return { targetId: 'darkroom', label: 'ডার্করুম', text: 'তিনতলা বাড়িতে নীলার কথা শুনে ডার্করুম ছবি ডেভেলপ করো' };
  if (!state.aliKeyGiven) return { targetId: 'ali', label: 'আলী চাচা', text: 'আলী চাচার কাছ থেকে মেইন সুইচ চাবি নাও' };
  if (!state.cctvSolved) return { targetId: 'control_room', label: 'কন্ট্রোল রুম', text: 'ব্রেকার সুইচ ও সিসিটিভি ডিভিআর চালু করো' };
  return { targetId: 'sohel', label: 'সোহেল / ঘাট / প্রেস', text: 'শেষ সিদ্ধান্ত: গোডাউনে সোহেল, চকবাজার প্রেস, নাকি বুড়িগঙ্গা ঘাট (শর্ত জানতে কথা বলো)!' };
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

  world?.setLoopState({ minutes: state.minutes, loop: state.loop, ally: state.jabbarAlly });
  soundEngine.setRainIntensity(0.45 + Math.min(0.45, (state.minutes / 44) * 0.45));
  soundEngine.setHeartbeat(state.started && !state.endingActive && state.minutes >= 38);

  if (state.started && !sirenPlayedInLoop && state.minutes >= 36) {
    sirenPlayedInLoop = true;
    soundEngine.playPoliceSiren();
    toast('দূরে পুলিশের টহল সাইরেন শোনা যাচ্ছে... হাতে মাত্র কয়েক মিনিট!');
  }
}

function playCharacterLine(charId, voiceId) {
  currentVoiceId = voiceId;
  const entry = VOICE_SCRIPTS.find((v) => v.id === voiceId);
  if (entry && !state.unlockedVoices.some((u) => u.id === voiceId)) {
    state.unlockedVoices.push({
      id: voiceId,
      speaker: CHARACTERS[charId]?.name || charId,
      text: entry.text,
    });
    persistSave();
  }
  world?.setCharacterSpeaking(charId, true);
  soundEngine.playVoice(voiceId, {
    onStart: () => dlgVoiceEq.classList.add('speaking'),
    onEnd: () => {
      dlgVoiceEq.classList.remove('speaking');
      world?.setCharacterSpeaking(charId, false);
    },
  });
}

function closeHudDrawer() {
  document.getElementById('hud-menu-drawer')?.classList.add('hidden');
  document.getElementById('btn-hud-menu')?.setAttribute('aria-expanded', 'false');
}

function anyModalOpen() {
  if (!dlgBox.classList.contains('hidden')) return true;
  if (!document.getElementById('hud-menu-drawer')?.classList.contains('hidden')) return true;
  return Array.from(document.querySelectorAll('.modal')).some((m) => !m.classList.contains('hidden'));
}

function syncUIBlock() {
  const blocked = anyModalOpen() || !state.started || state.endingActive;
  world?.setUIBlocked(blocked);
  mobileControls?.classList.toggle('hidden', blocked);
  if (blocked) world?.setJoystick(0, 0);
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
        if (c.locked) {
          soundEngine.playSFX('switch');
          toast(c.lockHint || c.label);
          return;
        }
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
    toast(
      state.loop >= 5
        ? 'শেষ লুপ (লুপ ৫) আনলক! রাত ১০:৪৪-এর আগে গোডাউন, চকবাজার প্রেস বা বুড়িগঙ্গা ঘাটে চূড়ান্ত সিদ্ধান্ত নাও!'
        : `লুপ ${toBn(state.loop)} আনলক হয়েছে।`
    );
    persistSave();
  }
  // Master Script Section 1.খ — Recover 3-year-old chat history on Loop 3+!
  if (state.loop >= 3 && !state.recoveredChatUnlocked) {
    state.recoveredChatUnlocked = true;
    RECOVERED_CHAT_L3.forEach((m) => state.messages.push(m));
    state.unreadSms += RECOVERED_CHAT_L3.length;
    phoneUI.notifyUnread(state.unreadSms);
    toast('ফোনে ৩ বছর আগের (১৪ নভেম্বর, ২০২৩) পুরোনো চ্যাট হিস্ট্রি রিকভার হয়েছে!');
    addLog('ফোনে ১৪ নভেম্বর, ২০২৩-এর পুরোনো চ্যাট হিস্ট্রি রিকভার হয়েছে।');
    persistSave();
  }
}

function syncRickshawUI(riding) {
  const btn = document.getElementById('btn-rickshaw');
  if (btn) {
    btn.classList.toggle('active', riding);
    btn.setAttribute('aria-pressed', String(riding));
  }
  rideBanner?.classList.toggle('hidden', !riding);
}

function toggleRickshawRide(withGreeting = false) {
  if (!state.started || state.endingActive) return;
  const riding = world.toggleRickshawRide();
  syncRickshawUI(riding);
  soundEngine.playRickshawBell(true);
  if (riding) {
    toast('কাদের মিয়ার রিকশায় উঠেছো! (W গতি বাড়াও, Space বেল, R নামো)');
    if (withGreeting && !state.unlockedVoices.some((v) => v.id === 'kader_rickshaw_01')) {
      soundEngine.playVoice('kader_rickshaw_01');
      state.unlockedVoices.push({
        id: 'kader_rickshaw_01',
        speaker: CHARACTERS.kader.name,
        text: 'মামা, এই বৃষ্টির রাইতে কই যাইবেন? চকবাজার না বুড়িগঙ্গা ঘাট? উঠেন, টান দিয়া লইয়া যাই!',
      });
      persistSave();
    }
  } else {
    toast('রিকশা থেকে নেমে ফুটপাতে দাঁড়িয়েছো।');
  }
}

function triggerTimeLoopReset(reasonText, targetLoop = null) {
  soundEngine.stopVoice();
  soundEngine.setHeartbeat(false);
  soundEngine.playSFX('blackout');
  world.setLightsOff(true);
  syncRickshawUI(false);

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
          state.jabbarSuspicion = Math.max(25, state.jabbarSuspicion - 20);
          // Master Script rule: physical items reset on loop rewind UNLESS player earned Neela's pocket_watch memory lock!
          if (!state.items.includes('pocket_watch')) {
            state.items = state.items.filter((i) => i === 'pharmacy_note' || i === 'switch_key' || i === 'darkroom_prints' || i === 'secret_sim');
            toast('সময় রিসেট হয়েছে—সাধারণ জিনিসপত্র হারিয়ে গেছে, কিন্তু সব ক্লু ও জ্ঞান মনে আছে!');
          }
          sirenPlayedInLoop = false;
          world.teleportTo('tea');
          persistSave();
          updateHUD();
          addLog('টাইম-লুপ রিসেট! আবার রাত ১০:০০ PM।');
          const wakeByLoop = {
            2: {
              voice: 'rafsan_l2_wake',
              text: 'অসম্ভব! আমি তো এখনই মারা গেলাম! ঘড়িটা আবার ঠিক রাত ১০:০০ PM!',
            },
            3: {
              voice: 'rafsan_l3_wake',
              text: 'এই মেয়েটা... আমি তো ওকে চিনি! কিন্তু ওর নাম ভুলে গেলাম কেমনে?',
            },
            4: {
              voice: 'rafsan_l4_wake',
              text: 'আবার দশটা... কিন্তু এবার আমার মাথাটা পরিষ্কার। আলী চাচার ছেলে ইমরান... এই গলির আসল ক্ষত সেখানেই।',
            },
            5: {
              voice: 'rafsan_l5_wake',
              text: 'এটাই শেষ লুপ! সব ছবি, সব রসিদ, সব সত্যি এখন আমার হাতে। আজ রাত ১০:৪৪-এর আগেই সোহেলের খেলা শেষ করতে হবে!',
            },
          };
          const wake = wakeByLoop[state.loop] || wakeByLoop[5];
          if (state.loop >= 5) {
            toast('শেষ লুপ শুরু! রাত ১০:৪৪-এর আগেই গোডাউন, চকবাজার প্রেস অথবা বুড়িগঙ্গা ঘাটে সিদ্ধান্ত নাও!');
          }
          startDialogue([{
            speaker: 'rafsan',
            voice: wake.voice,
            text: wake.text,
          }]);
        }, 420);
      } else {
        rClock.textContent = formatClock(cur);
      }
    }, 60);
  }, 2200);
}

// ALL INTERACTIONS (v5.0: Every shopkeeper, Majhi, Rickshaw puller, Carrom corner & Street Dog voiced/interactive!)
function handleInteract(id) {
  if (state.endingActive) return;

  if (id === 'rickshaw_ride') {
    toggleRickshawRide(true);
    return;
  }
  if (id === 'street_dog') {
    soundEngine.playDogBark();
    toast('পথকুকুরটা বৃষ্টির মাঝে দোকানের ছাউনির নিচে লেজ নাড়ছে!');
    return;
  }
  if (id === 'carrom') {
    soundEngine.playSFX('switch');
    startDialogue([{
      speaker: 'vendor',
      voice: 'vendor_carrom_01',
      text: 'ক্যারাম বোর্ডের পাশে দাঁড়ানো এক যুবক ফিসফিস করল: “ভাই, জব্বার টর্চ নিয়া রাস্তায় টহল দিলে দোকানের ছাউনির নিচে ঢুকে টর্চ নিভায়া রাখবেন, তাইলে ও ধরতে পারবে না!”',
    }]);
    return;
  }

  if (id === 'iron_pipe') {
    if (!state.items.includes('brass_keys') && !state.pharmacyUnlocked && state.loop < 2) {
      toast('আগে আলী চাচা বা জব্বারের কাছ থেকে সূত্র/চাবি সংগ্রহ করো, তারপর দোতলায় ওঠো!');
      return;
    }
    world.teleportTo('balcony');
    soundEngine.playSFX('switch');
    toast('লোহার পাইপ বেয়ে দোতলার বারান্দায় উঠে এসেছো!');
    return;
  }

  if (id === 'ali') {
    state.aliSpoken = true;
    persistSave();
    if (state.darkroomSolved && !state.aliKeyGiven) {
      soundEngine.playGlassBreak();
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
    soundEngine.playCupClink();
    startDialogue([{
      speaker: 'ali', voice: 'ali_l1_01',
      text: 'এই বৃষ্টির রাতে ৪০০ নম্বর গলিতে নতুন মানুষ? ভাই, চা টা খাইয়া তাড়াতাড়ি বাইর হইয়া যান। এই গলির রাত ভালো না।',
      choices: [
        ...(state.deductions.includes('ded_ali_innocent')
          ? [{
              label: '[Deduction] চাচা, আমি জানি ইমরানের চিকিৎসার রিপোর্ট বাঁচাতেই দৌড়েছিলেন!', tag: 'সত্য', style: 'secret',
              effect: () => { soundEngine.playGlassBreak(); state.aliTrust = 100; state.aliKeyGiven = true; addItem('switch_key'); },
              next: [{ speaker: 'ali', voice: 'ali_l4_confess', text: 'তুমি... তুমি কে, বাপ? ইমরানের নাম এই গলিতে তিন বছর কেউ মুখে আনে নাই! নেও, মেইন সুইচ বক্সের মাস্টার চাবিটা নেও।' }],
            }]
          : []),
        ...(state.deductions.includes('ded_imran_medicine')
          ? [{
              label: '[Deduction] গোডাউনের নকল ওষুধ খেয়েই ইমরান অসুস্থ হয়েছিল, তাই না চাচা?', tag: 'গভীর সত্য', style: 'secret',
              effect: () => { soundEngine.playGlassBreak(); state.aliTrust = 100; state.aliKeyGiven = true; addItem('switch_key'); addClue('burned_diary'); },
              next: [{ speaker: 'ali', voice: 'ali_ded_imran', text: 'ইমরান... ওরা আমার পোলাডারে নকল ওষুধ খাওয়াইছিল! আল্লায় জানে আমি কী কষ্টে ছিলাম। নেও বাপ, মেইন সুইচের মাস্টার চাবি, আজ সব ফাঁস করো!' }],
            }]
          : []),
        {
          label: '“গ্যাস সিলিন্ডারটা ঠিক আছে তো চাচা?”', tag: 'আস্থা',
          effect: () => { state.aliTrust = Math.min(100, state.aliTrust + 10); addItem('pharmacy_note'); },
          next: [{ speaker: 'ali', voice: 'ali_l2_gas', text: 'গ্যাস সিলিন্ডার? না না, ঠিক আছে ভাই। আমার দোকানের পেছনের ড্রয়ারে পুরোনো ডাকঘরের নম্বরটা লেখা আছে, দরকার পড়লে দেইখেন।' }],
        },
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
  } else if (id === 'radio') {
    if (!state.aliSpoken && !state.items.includes('pharmacy_note')) {
      toast('আগে আলী চাচার সাথে কথা বলে রেডিওটার ব্যাপারে জানো!');
      return;
    }
    puzzlesUI.openRadioPuzzle();
  } else if (id === 'pharmacy') {
    puzzlesUI.openRadioPuzzle();
  } else if (id === 'noor_elec') {
    addClue('noor_dvr_log');
    startDialogue([{ speaker: 'vendor', voice: 'vendor_noor_01', text: 'নূর ইলেকট্রনিক্সের মালিক বলল: “ভাই, আমাদের বাইরের ক্যামেরায় রাত ১০:১৫-এ একটা কালো SUV গোডাউনের পেছনে থামতে দেখছি!”' }]);
  } else if (id === 'fuchka') {
    addClue('fuchka_witness');
    state.aliTrust = Math.min(100, state.aliTrust + 6);
    pushSms('রহিম মামা (ফুচকা)', 'রাত ১০:৪২-এ একই জ্যাকেটের দুজন লোক ঢুকেছিল, দ্বিতীয়জনের হাতে সিলভার ব্রেসলেট ছিল!');
    startDialogue([{ speaker: 'vendor', voice: 'vendor_fuchka_01', text: '“ভাই, ফুচকার টক পরে খাইবেন! ওই রাতে ঠিক আপনার মতো জ্যাকেট পরা দুজন ঢুকছিল, একজনের হাতে সিলভার ব্রেসলেট!”' }]);
  } else if (id === 'fashion_house') {
    addClue('fashion_jacket');
    addItem('jacket_receipt');
    startDialogue([{ speaker: 'rafsan', voice: 'rafsan_fashion_01', text: 'নিউ ফ্যাশন হাউসের ক্যাশ মেমোতে দেখা যাচ্ছে, ১৪ নভেম্বর একই মডেলের ২টি কালো জ্যাকেট কিনেছিল “সোহেল”! মানে ওটা আমাকে ফাঁসানোর ফাঁদ ছিল!' }]);
  } else if (id === 'mama_sweets') {
    addClue('mama_ledger');
    startDialogue([{ speaker: 'vendor', voice: 'vendor_mama_01', text: 'মামা সুইটসের খাতায় তো পরিষ্কার লেখা ভাই: “রাত ৯:৪০-এ গোডাউনের দারোয়ানের জন্য স্পেশাল মিষ্টি নিছিল সোহেল!”' }]);
  } else if (id === 'jilapi') {
    addClue('jilapi_receipt');
    addItem('jilapi_packet');
    startDialogue([{ speaker: 'rafsan', voice: 'rafsan_jilapi_01', text: 'গরম জিলাপির ঠোঙার কাগজটা খুলে দেখি, এটা তো ১৪ নভেম্বরের কেমিক্যাল ড্রাম ডেলিভারির আসল রসিদ! নিচে পরিষ্কার স্বাক্ষর: “সোহেল”!' }]);
  } else if (id === 'kebab') {
    pushSms('Unknown (N)', 'সাবধান! ৪০০ নম্বর গলির পর ৪০১ নম্বর গলিটাও আজ রাত ১০:০০টায় জেগে উঠবে।');
    startDialogue([{ speaker: 'majhi', voice: 'vendor_kebab_01', text: 'কাবাবের ধোঁয়ার মাঝে এক বৃদ্ধ ফিসফিস করে বলল: “ভাইজান, এই গলির শেষ নাই। ৪০০-র পর ৪০১ নম্বর গলিটাও নাকি আজ রাত ১০টায় জেগে উঠবে!”' }]);
  } else if (id === 'jabbar') {
    if (state.cctvSolved) {
      startDialogue([{
        speaker: 'jabbar', voice: 'jabbar_l4_standoff',
        text: 'এই বুড়াই তো সব জানতো! নেতারে খবর দিছিলো, আবার আজকে পুলিশ আনবার লাইগা নাটক করতাছে!',
        choices: [
          {
            label: state.deductions.includes('ded_jabbar_witness')
              ? '[Deduction] লগবুক ও সিসিটিভি দেখিয়ে জব্বারকে সাক্ষী হতে রাজি করাও'
              : 'সিসিটিভি দেখিয়ে জব্বারকে সাক্ষী হতে রাজি করাও',
            tag: 'Alliance', style: 'secret',
            effect: () => { state.jabbarAlly = true; state.jabbarSuspicion = Math.max(5, state.jabbarSuspicion - 25); },
            next: [{ speaker: 'jabbar', voice: 'jabbar_l4_flip', text: 'সোহেল... শালা কুত্তা! ওই রাতে আমারে কইছিলো গোডাউন খালি আছে! আমি যদি জানতাম ইমরান ভেতরে... ঠিক আছে, আমি সাক্ষী হমু!' }],
          },
          {
            label: '“নীলা, তুই মেইন রোডের গেটের বাইরে যা। বাকিটা আমি দেখতেছি।”',
            tag: 'Protect Neela',
            effect: () => {
              state.neelaProtected = true;
              state.neelaTrust = Math.min(100, state.neelaTrust + 15);
              addClue('secret_polaroid');
              toast('নীলাকে নিরাপদে সরিয়ে দেওয়ায় সে গোপন পোলারয়েডের সূত্র দিল!');
            },
          },
          { label: '“এখন সরে যা, তোর হিসাব আলাদা!”', tag: 'Threat', style: 'danger', effect: () => { state.jabbarSuspicion = Math.min(100, state.jabbarSuspicion + 30); } },
        ],
      }]);
      return;
    }
    startDialogue([{
      speaker: 'jabbar', voice: 'jabbar_l1_01', text: 'অ্যাই বেটা! সামনে দেইখা হাঁটস না? সর রাস্তা থিকা!',
      choices: [
        ...(state.deductions.includes('ded_jabbar_witness')
          ? [{
              label: '[Deduction] লগবুক ও ছবি বলছে সোহেল তোকেও ফাঁসাবে—সাক্ষী হ!', tag: 'Alliance', style: 'secret',
              effect: () => { state.jabbarAlly = true; state.jabbarSuspicion = 10; addItem('brass_keys'); },
              next: [{ speaker: 'jabbar', voice: 'jabbar_l4_flip', text: 'সোহেল... শালা কুত্তা! ঠিক আছে, আজ রাতে আমি তোর সাথে সাক্ষী হমু!' }],
            }]
          : []),
        {
          label: '“পকেটের চাবির গোছাটা কার, জব্বার ভাই? গোডাউনের?”', tag: 'Confront (QTE)', style: 'danger',
          effect: () => setTimeout(() => startJabbarQTE(), 160),
        },
        {
          label: '“আপনার নামে ‘এন’ যে খাম পাঠাইছে, ওটা আমার হাতে।”', tag: 'Bluff', style: 'secret',
          effect: () => { state.jabbarSuspicion += 15; addItem('brass_keys'); addItem('pharmacy_note'); advanceLoopIfNeeded(2); },
          next: [{ speaker: 'jabbar', voice: 'jabbar_l2_confront', text: 'তুই... তুই কই পাইলি এন-এর খামটা?! আমার লগে চোটপাট মারিস না, পুরান ঢাকার গলিতে ঢুকছস—বাইরে যাওয়ার রাস্তা খুঁইজা পাবি না!' }],
        },
        {
          label: 'চুপচাপ জব্বারকে দূর থেকে অনুসরণ করো', tag: 'Stealth Follow',
          effect: () => {
            addItem('cigarette_sim');
            addClue('jabbar_sim_drop');
            advanceLoopIfNeeded(2);
            toast('তুমি দেখে ফেলেছো—জব্বার ফার্মেসির শাটারের নিচে সিম লুকানো সিগারেটের প্যাকেট ঢুকিয়ে দিচ্ছে!');
          },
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
    startDialogue([{ speaker: 'rafsan', voice: 'rafsan_diary_01', text: 'সিঁড়ির নিচে পোড়া ডায়েরির পাতা: ১৪ নভেম্বর ইমরানকে নকল ওষুধ খাইয়ে এই গোডাউনেই আটকে রাখা হয়েছিল!' }]);
  } else if (id === 'neela') {
    startDialogue([{
      speaker: 'neela', voice: state.loop >= 3 ? 'neela_l3_01' : 'neela_l1_01',
      text: state.loop >= 3 ? 'তিনটা লুপ লাগলো তোমার আমার মুখটা চিনতে, রাফসান? তুমি আমাকে ভেতরে ফেলে রেখে গিয়েছিলে...' : 'ওপরে এসো! জলদি! নিচে থাকা যাবে না, লাইট নিভে যাবে!',
      choices: [
        {
          label: '“আমার কিছু মনে পড়ছে না নীলা, আমাকে মাফ কর।”', tag: 'Empathy',
          effect: () => { state.neelaTrust = Math.min(100, state.neelaTrust + 22); addItem('pocket_watch'); addClue('neela_watch_clue'); },
        },
        {
          label: '“তুই আমাকে এই লুপে আটকে রেখেছিস কেন? ছায়া মানবটা কি তুই?”', tag: 'Confront', style: 'danger',
          effect: () => { state.neelaTrust = Math.max(10, state.neelaTrust - 8); world?.triggerCharacterReaction('neela', 'shock', 2.4); },
          next: [{ speaker: 'neela', voice: 'neela_l3_angry', text: 'আমাকে দোষ দিচ্ছো রাফসান? তিন বছর ধরে আমি এই ভাঙা ঘড়ি হাতে সত্যিটা আগলে রেখেছি!' }],
        },
        ...(state.deductions.includes('ded_double_explosion')
          ? [{
              label: '[Deduction] ১০:১৫-তে প্রথম আগুন, আর ১০:৪৪-এ প্রমাণ পোড়াতে দ্বিতীয় বিস্ফোরণ হয়েছিল!', tag: 'সত্য', style: 'secret',
              effect: () => { state.neelaTrust = 100; addItem('pocket_watch'); addClue('neela_watch_clue'); advanceLoopIfNeeded(3); },
              next: [{ speaker: 'neela', voice: 'neela_ded_blast', text: 'দশটা পনেরোতে প্রথম আগুন, আর দশটা চুয়াল্লিশে প্রমাণ পোড়াতে দ্বিতীয় বিস্ফোরণ! তুমি আসল সত্যিটা ধরে ফেলেছো, রাফসান!' }],
            }]
          : []),
        {
          label: 'ভাঙা ক্যামেরা লেন্সটা দেখাও', tag: 'Evidence', style: 'secret',
          effect: () => { state.neelaTrust = Math.min(100, state.neelaTrust + 28); addItem('pocket_watch'); addClue('neela_watch_clue'); advanceLoopIfNeeded(3); },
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
        voice: 'rafsan_ctrl_ready',
        text: 'সিসিটিভি ও মেইন সুইচ বক্স এখন আমার নিয়ন্ত্রণে। এবার সিদ্ধান্ত নেওয়ার সময়।',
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
    const missingPress = [];
    if (!state.darkroomSolved) missingPress.push('ডার্করুমের ৩টি ছবি');
    if (!state.clues.includes('jilapi_receipt')) missingPress.push('জিলাপি স্টলের ঠোঙার রসিদ');
    const canPress = missingPress.length === 0;
    startDialogue([{
      speaker: 'rafsan', voice: 'rafsan_news_clue',
      text: 'চৌদ্দোই নভেম্বরের পত্রিকা: “পুরান ঢাকার গোডাউনে ভয়াবহ আগুন, ফটোগ্রাফার নিখোঁজ!” ...ওটা তো আমারই নাম!',
      choices: [
        ...(canPress
          ? [{ label: 'সব ছবি ও রসিদ সকালের পত্রিকার প্রেসে ছাপাতে দাও (সোহেলের কাছে না গিয়েই!)', tag: 'Press Ending', style: 'secret', effect: () => showEnding('press_expose') }]
          : [{ label: `প্রেসে ছাপাতে আরও দরকার: ${missingPress.join(' + ')}`, tag: 'লকড: Press', style: 'locked', locked: true, lockHint: `Press Ending আনলক করতে আগে সংগ্রহ করো: ${missingPress.join(', ')}` }]),
        { label: 'পত্রিকাটা ব্যাগে রাখো', tag: 'Keep' },
      ],
    }]);
  } else if (id === 'majhi') {
    addClue('majhi_testimony');
    addItem('ghat_lantern');
    state.aliTrust = Math.min(100, state.aliTrust + 8);
    const hasRiverDed = state.deductions.includes('ded_river_smuggling');
    const missingBoat = [];
    if (!state.clues.includes('old_newspaper')) missingBoat.push('চকবাজারের পুরোনো পত্রিকা');
    if (state.neelaTrust < 55) missingBoat.push(`নীলার আস্থা ৫৫% (এখন ${toBn(state.neelaTrust)}%)`);
    const canBoat = missingBoat.length === 0 || hasRiverDed;
    startDialogue([{
      speaker: 'majhi', voice: 'majhi_ghat_01',
      text: 'ওই রাতে নৌকা ভইরা ড্রামগুলা সোহেলই আনছিলো, বাপ। বুড়িগঙ্গার পানি সবই দেখছে... আমি ভয়ে কাউরে কই নাই।',
      choices: [
        ...(hasRiverDed
          ? [{ label: '[Deduction] জিলাপির ঠোঙার রসিদ ও তোমার সাক্ষ্যেই পুরো চোরাচালান রুট ফাঁস!', tag: 'Boat Escape', style: 'secret', effect: () => { state.neelaTrust = Math.min(100, state.neelaTrust + 15); showEnding('boat_escape'); } }]
          : []),
        ...(canBoat
          ? [{ label: 'নীলাকে নিয়ে রহমত মাঝির নৌকায় বুড়িগঙ্গার ওপারে পালিয়ে যাও!', tag: 'Boat Ending', style: 'secret', effect: () => showEnding('boat_escape') }]
          : [{ label: `নৌকায় পালাতে আরও দরকার: ${missingBoat.join(' + ')} (অথবা জিলাপি রসিদ + মাঝি সাক্ষ্য ডিডাকশন)`, tag: 'লকড: Boat', style: 'locked', locked: true, lockHint: `Boat Ending আনলক করতে দরকার: ${missingBoat.join(' + ')}` }]),
        { label: 'সাক্ষ্য নিয়ে শহরে ফিরে যাও', tag: 'Continue' },
      ],
    }]);
  } else if (id === 'sohel') {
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
  const hasMasterDeduction =
    state.deductions.includes('ded_sohel_mastermind') ||
    state.deductions.includes('ded_twin_jacket') ||
    state.deductions.includes('ded_double_explosion');
  const missingSecret = [];
  if (!canTrue) missingSecret.push('আলী চাচা ৬০%+ ও নীলা ৫৫%+ আস্থা');
  if (!state.clues.includes('secret_polaroid')) missingSecret.push('পোলারয়েড-৪০১');
  if (!state.items.includes('secret_sim')) missingSecret.push('গোপন সিম');
  if (!state.clues.includes('fashion_jacket')) missingSecret.push('জ্যাকেট বিল');
  if (!state.clues.includes('majhi_testimony')) missingSecret.push('মাঝির সাক্ষ্য');
  const canSecret = missingSecret.length === 0;

  startDialogue([
    { speaker: 'sohel', voice: 'sohel_l5_reveal', text: 'তিন বছর ধরে এই গলির মানুষ শান্তিতে ঘুমাইতো, রাফসান। তুই আবার ছবি আর ফাইল নিয়া ফিরা আসলি? তাইলে দেখা যাক—আজ সকাল হয়, নাকি তোদের শেষ রাত!' },
    { speaker: 'ali', voice: 'ali_l5_brave', text: 'আমার পোলাডার রক্তের হিসাব আজ এই ৪০০ নম্বর গলিতেই হইব, সোহেল!' },
    {
      speaker: 'neela', voice: 'neela_l5_brave',
      text: 'দশটা পনেরোতে তুমি আগুন লাগাওনি সোহেল, তুমি দশটা চুয়াল্লিশে প্রমাণ পোড়াতে এসেছিলে! কিন্তু আজ আর কারেন্ট যাবে না!',
      choices: [
        ...(hasMasterDeduction ? [{ label: '[Deduction] ডুপ্লিকেট জ্যাকেট আর ব্রেসলেটের প্রমাণ সবার সামনে ফাঁস করো!', tag: 'True+ Ending', style: 'secret', effect: () => { state.aliTrust = 100; state.neelaTrust = 100; showEnding('true'); } }] : []),
        ...(canTrue
          ? [{ label: 'সব প্রমাণ লাইভ/পুলিশে পাঠাও', tag: 'True Ending', style: 'secret', effect: () => showEnding('true') }]
          : [{ label: `True Ending-এর জন্য দরকার: আলী চাচা ৬০%+ (এখন ${toBn(state.aliTrust)}%) ও নীলা ৫৫%+ (এখন ${toBn(state.neelaTrust)}%)`, tag: 'লকড: True', style: 'locked', locked: true, lockHint: 'আলী চাচা ও নীলার আস্থা বাড়ালেই True Ending খুলবে।' }]),
        ...(canSecret
          ? [{ label: 'গোপন সিম ও পোলারয়েড-৪০১ ডিকোড করো', tag: 'Secret Ending', style: 'secret', effect: () => showEnding('secret') }]
          : [{ label: `Secret Ending-এর জন্য আরও দরকার: ${missingSecret.join(', ')}`, tag: 'লকড: Secret', style: 'locked', locked: true, lockHint: `Secret Ending (৪০১ গলি) আনলক করতে সংগ্রহ করো: ${missingSecret.join(', ')}` }]),
        { label: 'আইনের অপেক্ষা না করে সোহেলকে গোডাউনে তালা মারো', tag: 'Anti-Hero Ending', effect: () => showEnding('antihero') },
        { label: 'ভয়ে সোহেলের সাথে দরকষাকষি করো', tag: 'Bad Ending', style: 'danger', effect: () => showEnding('bad') },
      ],
    },
  ]);
}

// Scene 2.2: Jabbar QTE Torch Escape (6s countdown!)
let qteTimerId = null;
function startJabbarQTE() {
  const modal = document.getElementById('qte-overlay');
  const bar = document.getElementById('qte-timer-bar');
  const secEl = document.getElementById('qte-seconds');
  if (!modal) return;
  closeDialogue();
  modal.classList.remove('hidden');
  syncUIBlock();
  let remaining = 6.0;
  bar.style.transform = 'scaleX(1)';
  secEl.textContent = '৬ সেকেন্ড';
  if (qteTimerId) clearInterval(qteTimerId);
  qteTimerId = setInterval(() => {
    remaining -= 0.1;
    bar.style.transform = `scaleX(${Math.max(0, remaining / 6.0)})`;
    secEl.textContent = `${toBn(Math.max(0, Math.ceil(remaining)))} সেকেন্ড`;
    if (remaining <= 0) {
      clearInterval(qteTimerId);
      qteTimerId = null;
      modal.classList.add('hidden');
      syncUIBlock();
      state.jabbarSuspicion = Math.min(100, state.jabbarSuspicion + 25);
      updateHUD();
      triggerTimeLoopReset('সময় শেষ! জব্বারের লোকজন ঘিরে ফেলেছে...', 2);
    }
  }, 100);
}
function completeJabbarQTE() {
  if (!qteTimerId) return;
  clearInterval(qteTimerId);
  qteTimerId = null;
  document.getElementById('qte-overlay')?.classList.add('hidden');
  syncUIBlock();
  if (!world.toggleFlashlight) return;
  const flash = document.getElementById('shutter-flash');
  flash.classList.add('active');
  setTimeout(() => flash.classList.remove('active'), 180);
  soundEngine.playSFX('clue');
  addItem('brass_keys');
  addItem('pharmacy_note');
  advanceLoopIfNeeded(2);
  toast('দারুণ! ফোনের টর্চ চোখে মেরে জব্বারের কাছ থেকে চাবি ও চিরকুট নিয়ে পালিয়েছো!');
}
document.getElementById('btn-qte-flash')?.addEventListener('click', completeJabbarQTE);

// Scene 2.4: Maya Pharmacy Flashback & Escape
function startPharmacyEscape() {
  const modal = document.getElementById('pharm-escape-overlay');
  if (!modal) return;
  modal.classList.remove('hidden');
  soundEngine.playVoice('rafsan_l2_flashback');
  syncUIBlock();
}
document.getElementById('btn-pharm-vent')?.addEventListener('click', () => {
  document.getElementById('pharm-escape-overlay')?.classList.add('hidden');
  syncUIBlock();
  pushSms('Unknown (N)', 'গুড, ভেন্টিলেটর দিয়ে বেরিয়ে পড়েছো! পরের লুপে লোহার পাইপ দিয়ে দোতলার বারান্দায় এসো।');
  playCharacterLine('neela', 'neela_l2_sms');
  advanceLoopIfNeeded(3);
  toast('ভেন্টিলেটর দিয়ে নিরাপদে পালিয়ে এসেছো! (লুপ ৩ আনলক)');
});
document.getElementById('btn-pharm-caught')?.addEventListener('click', () => {
  document.getElementById('pharm-escape-overlay')?.classList.add('hidden');
  syncUIBlock();
  triggerTimeLoopReset('দরজায় আগুন ধরে গেল! লুপ ৩-এ আবার জেগে উঠছো...', 3);
});

// Scene 4.3 -> 4.4 Urgent Call from Neela
function handlePostCctvCall() {
  if (state.endingActive || !state.started) return;
  pushSms('নীলা (কল)', 'রাফসান! জলদি বাইরে আসো! জব্বার আলী চাচার গলায় রড ঠেকাইয়া ধরছে!');
  soundEngine.playVoice('neela_l4_call');
}

// Scene 3.4: Darkroom 45s Raid Sequence
let raidTimerId = null;
function startDarkroomRaid() {
  const modal = document.getElementById('raid-overlay');
  const txt = document.getElementById('raid-timer-text');
  if (!modal) return;
  document.getElementById('puzzle-modal')?.classList.add('hidden');
  modal.classList.remove('hidden');
  soundEngine.playVoice('jabbar_l3_raid');
  syncUIBlock();
  let sec = 45;
  txt.textContent = `${toBn(sec)} সেকেন্ড বাকি — ছবিগুলো লুকিয়ে এখনই সিদ্ধান্ত নাও:`;
  if (raidTimerId) clearInterval(raidTimerId);
  raidTimerId = setInterval(() => {
    sec--;
    txt.textContent = `${toBn(Math.max(0, sec))} সেকেন্ড বাকি — ছবিগুলো লুকিয়ে এখনই সিদ্ধান্ত নাও:`;
    if (sec <= 0) {
      clearInterval(raidTimerId);
      raidTimerId = null;
      modal.classList.add('hidden');
      syncUIBlock();
      triggerTimeLoopReset('ডার্করুমে দেরি হয়ে গেছে! জব্বার দরজা ভেঙে ঢুকে পড়েছে...', 4);
    }
  }, 1000);
}
function endDarkroomRaid(choice) {
  if (raidTimerId) clearInterval(raidTimerId);
  raidTimerId = null;
  document.getElementById('raid-overlay')?.classList.add('hidden');
  syncUIBlock();
  if (choice === 'closet') {
    state.neelaTrust = Math.min(100, state.neelaTrust + 12);
    toast('আলমারির ভেতর দম আটকে লুকিয়ে ছিলে—জব্বার চলে গেছে!');
  } else if (choice === 'roof') {
    state.neelaTrust = Math.min(100, state.neelaTrust + 18);
    toast('নীলাকে নিয়ে পেছনের ছাদ দিয়ে নিরাপদে পালিয়ে এসেছো!');
  } else {
    state.jabbarSuspicion = Math.min(100, state.jabbarSuspicion + 25);
    toast('ঝুঁকিপূর্ণ ডিল হয়েছে—জব্বারের সন্দেহ আরও বেড়েছে!');
  }
  advanceLoopIfNeeded(4);
  updateHUD();
  persistSave();
}
document.getElementById('btn-raid-closet')?.addEventListener('click', () => endDarkroomRaid('closet'));
document.getElementById('btn-raid-roof')?.addEventListener('click', () => endDarkroomRaid('roof'));
document.getElementById('btn-raid-deal')?.addEventListener('click', () => endDarkroomRaid('deal'));

function showEnding(type) {
  state.endingActive = true;
  state.activeEndingType = type;
  closeDialogue();
  soundEngine.setHeartbeat(false);
  syncRickshawUI(false);

  if (!state.discoveredEndings.includes(type)) {
    state.discoveredEndings.push(type);
  }
  persistSave();

  const presentEndingCard = () => {
    world.setPaused(true);
    document.getElementById('sunrise-caption')?.classList.add('hidden');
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
      <span>উন্মোচিত সত্য: ${toBn(state.deductions.length)}/${toBn(DEDUCTIONS.length)}</span>
    `;
    const canEpilogue = type === 'true' || type === 'secret' || state.discoveredEndings.length >= 2;
    document.getElementById('btn-epilogue-401')?.classList.toggle('hidden', !canEpilogue);
    document.getElementById('epilogue-401-box')?.classList.add('hidden');
    endingScreen.classList.remove('hidden');
    endingScreen.classList.add('active');
    syncUIBlock();
    if (e.voice) soundEngine.playVoice(e.voice);
  };

  // True Ending LIVE 3D DAWN SUNRISE cutscene before showing the ending card!
  if (type === 'true') {
    document.getElementById('sunrise-caption')?.classList.remove('hidden');
    world.startSunrise();
    setTimeout(presentEndingCard, 3400);
  } else {
    presentEndingCard();
  }
}

function openTimelineModal() {
  const actNow = computeAct();
  const treeEl = document.getElementById('timeline-tree');
  treeEl.innerHTML = TIMELINE_NODES.map((node, idx) => {
    const actIdx = idx + 1;
    const statusClass = actIdx < actNow ? 'done' : actIdx === actNow ? 'current' : '';
    const statusText = actIdx < actNow ? 'সম্পন্ন' : actIdx === actNow ? 'চলমান অধ্যায়' : 'অপেক্ষমাণ';
    return `
      <div class="tl-node ${statusClass}">
        <div class="tl-node-head"><span>${node.act}</span><span>${statusText}</span></div>
        <h4>${node.title}</h4>
        <ul>${node.steps.map((s) => `<li>${s}</li>`).join('')}</ul>
      </div>
    `;
  }).join('');

  const trophyEl = document.getElementById('ending-trophy-grid');
  trophyEl.innerHTML = Object.entries(ENDINGS)
    .map(([key, end]) => {
      const unlocked = state.discoveredEndings.includes(key);
      return `
        <div class="trophy-card ${unlocked ? 'unlocked' : ''}">
          <h4>${unlocked ? `আনলকড: ${end.title}` : `লক করা (${end.badge})`}</h4>
          <p>${unlocked ? `${end.location}` : `লোকেশন সূত্র: ${end.location}`}</p>
        </div>
      `;
    })
    .join('');

  document.getElementById('timeline-modal').classList.remove('hidden');
  syncUIBlock();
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
  onLightning: () => {
    if (!state.started || state.endingActive) return;
    const lf = document.getElementById('lightning-flash');
    lf?.classList.add('active');
    setTimeout(() => lf?.classList.remove('active'), 160);
    soundEngine.playSFX('thunder');
  },
  onStealthStateChange: (hidden) => {
    document.getElementById('stealth-badge')?.classList.toggle('hidden', !hidden || !state.started || state.endingActive);
  },
  onStealthSpotted: () => {
    if (!state.started || state.endingActive) return;
    state.jabbarSuspicion = Math.min(100, state.jabbarSuspicion + 18);
    soundEngine.playVoice('jabbar_l3_raid');
    updateHUD();
    persistSave();
    if (state.jabbarSuspicion >= 100) {
      triggerTimeLoopReset('জব্বারের টর্চের আলোয় ধরা পড়ে গেলে! পুরো গলি ঘিরে ফেলা হয়েছে...');
    } else {
      toast('সাবধান! জব্বারের টহল টর্চে ধরা পড়েছো! (দোকানের ছাউনির নিচে লুকাও বা টর্চ বন্ধ করো)');
    }
  },
});
world.setPaused(true);

const phoneUI = setupPhoneUI(() => state, { formatClock, getClue: (id) => CLUES[id], openEvidence });
const clueBoardUI = setupClueBoardUI(() => state, { toast, addLog, updateHUD });
const puzzlesUI = setupPuzzlesUI(() => state, {
  addClue,
  addItem,
  addLog,
  toast,
  pushSms,
  playCharacterLine,
  advanceLoopIfNeeded,
  onDarkroomRaid: startDarkroomRaid,
  onPharmacyEscape: startPharmacyEscape,
  onPostCctvCall: handlePostCctvCall,
});

// Accessible Modal Focus Trap + Escape/Opener Return
let lastFocusedBeforeModal = null;
document.addEventListener('keydown', (e) => {
  if (e.code === 'KeyF' && qteTimerId) {
    completeJabbarQTE();
    return;
  }
  if (e.key !== 'Tab') return;
  const openModal = Array.from(document.querySelectorAll('.modal[aria-modal="true"]')).find((m) => !m.classList.contains('hidden'));
  if (!openModal) return;
  const focusable = Array.from(
    openModal.querySelectorAll('button:not([disabled]), a[href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])')
  ).filter((el) => el.offsetParent !== null);
  if (!focusable.length) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (e.shiftKey && (document.activeElement === first || !openModal.contains(document.activeElement))) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && (document.activeElement === last || !openModal.contains(document.activeElement))) {
    e.preventDefault();
    first.focus();
  }
});

document.querySelectorAll('[data-close]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const id = btn.dataset.close;
    document.getElementById(id).classList.add('hidden');
    if (id === 'puzzle-modal') soundEngine.stopRadioStatic();
    lastFocusedBeforeModal?.focus?.();
    syncUIBlock();
  });
});

function launchGameplay() {
  soundEngine.init();
  soundEngine.resume();
  soundEngine.playSFX('notify');
  state.started = true;
  sirenPlayedInLoop = state.minutes >= 36;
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
  const photos = state.userPhotos || [];
  state = makeDefaultState();
  state.discoveredEndings = trophies;
  state.userPhotos = photos;
  persistSave();
  launchGameplay();
  toast('রাত ১০:০০ PM: চায়ের দোকানের বেঞ্চে জেগে উঠলে! ফোনে মেসেজ এসেছে (P চাপো)।');
  setTimeout(() => {
    startDialogue([{
      speaker: 'rafsan',
      voice: 'rafsan_l1_wake',
      text: 'বৃষ্টির শব্দ... মাথাটা ভোঁ ভোঁ করছে। রাত ঠিক ১০:০০ PM। আমার ফোনে কে যেন লিখছে ১০:৪৪-এর আগে সত্যিটা বের করতে! আগে সামনে আলী চাচার সাথে কথা বলি।',
    }]);
  }, 450);
});

document.getElementById('btn-continue').addEventListener('click', () => {
  const saved = loadSave();
  const photos = state.userPhotos || [];
  if (saved) state = { ...makeDefaultState(), ...saved, userPhotos: photos };
  launchGameplay();
  toast('সেভ করা খেলা থেকে শুরু হলো।');
});

document.getElementById('btn-controls-toggle').addEventListener('click', () => {
  document.getElementById('controls-guide').classList.toggle('hidden');
});
document.getElementById('btn-title-timeline')?.addEventListener('click', openTimelineModal);
document.getElementById('btn-timeline')?.addEventListener('click', () => {
  closeHudDrawer();
  openTimelineModal();
});
document.getElementById('btn-rickshaw')?.addEventListener('click', () => toggleRickshawRide(true));

// Master Script Section 11 — 45-Second Playable Viral Teaser / Trailer Mode!
let teaserTimers = [];
function stopViralTeaser() {
  teaserTimers.forEach((id) => clearTimeout(id));
  teaserTimers = [];
  soundEngine.stopVoice();
  world.setLightsOff(false);
  world.setPaused(true);
  document.getElementById('teaser-overlay')?.classList.add('hidden');
  titleScreen.classList.remove('hidden');
  titleScreen.classList.add('active');
}
function playViralTeaser() {
  stopViralTeaser();
  soundEngine.init();
  soundEngine.resume();
  titleScreen.classList.remove('active');
  titleScreen.classList.add('hidden');
  world.setPaused(false);
  world.setUIBlocked(true);
  const ov = document.getElementById('teaser-overlay');
  const cap = document.getElementById('teaser-caption');
  ov?.classList.remove('hidden');

  const beats = [
    [0, () => { world.setCameraPose(-9.2, 2.2, 16.5, 0, -0.05); cap.textContent = '“পুরান ঢাকার এই গলিতে রাত ১০টার পর ঢুকলে... সে আর সকাল দেখে না।”'; soundEngine.playVoice('teaser_hook'); }],
    [7000, () => { world.teleportTo('tea'); cap.textContent = 'আলী চাচা: “ভাই, চা টা খাইয়া তাড়াতাড়ি বাইর হইয়া যান।”'; soundEngine.playVoice('ali_l1_01'); }],
    [13500, () => { world.setCameraPose(7.2, 2.0, -14, -1.55, 0.05); cap.textContent = 'দেয়ালে লাল রঙে লেখা: ১০:৪৪!'; soundEngine.playSFX('thunder'); }],
    [17500, () => { world.setLightsOff(true); cap.textContent = 'রাত ১০:৪৪ PM: সব লাইট নিভে গেল...'; soundEngine.playSFX('blackout'); }],
    [21500, () => { world.setLightsOff(false); world.teleportTo('balcony'); cap.textContent = '“তিনটা লুপ লাগলো তোমার আমার মুখটা চিনতে, রাফসান?”'; soundEngine.playSFX('rewind'); soundEngine.playVoice('neela_l3_01'); }],
    [29000, () => { world.teleportTo('climax'); cap.textContent = 'হুডি পরা লোকটার হাতে জ্বলছে লাইটার...'; soundEngine.playVoice('sohel_l1_kill'); }],
    [35000, () => { world.setCameraPose(0, 3.2, -26, 0, 0.02); cap.textContent = 'পুরান ঢাকার ৪০০ নম্বর গলি — তুমি কি লুপ ভাঙতে পারবে?'; soundEngine.playVoice('teaser_end'); }],
    [43500, stopViralTeaser],
  ];
  beats.forEach(([ms, fn]) => teaserTimers.push(setTimeout(fn, ms)));
}
document.getElementById('btn-teaser')?.addEventListener('click', playViralTeaser);
document.getElementById('btn-teaser-skip')?.addEventListener('click', stopViralTeaser);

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

async function takePhoto() {
  if (!state.started || state.endingActive) return;
  const flash = document.getElementById('shutter-flash');
  const vf = document.getElementById('dslr-viewfinder');
  vf?.classList.remove('hidden');
  setTimeout(() => vf?.classList.add('hidden'), 650);
  flash.classList.add('active');
  setTimeout(() => flash.classList.remove('active'), 140);
  soundEngine.playShutter();

  const targetClue = world.detectCameraTarget?.();
  const dataUrl = world.captureSnapshot();
  const label = targetClue ? `${targetClue.label}` : objText.textContent;
  const kept = await saveDslrPhoto({ dataUrl, time: formatClock(state.minutes), place: label });
  state.userPhotos = kept;
  persistSave();
  if (targetClue) {
    addClue(targetClue.id);
    toast(`DSLR প্রমাণ শনাক্ত: ${targetClue.label}! (ফোনের ক্যামেরায় দেখো)`);
  } else {
    toast(`ছবি সেভ হয়েছে! (মোট: ${toBn(state.userPhotos.length)}/১২ — ১০:৪৪ দেয়াল, গোডাউন বা নৌকায় জুম করো!)`);
  }
  if (state.userPhotos.length >= 5 && !state.clues.includes('dhaka_street_archive')) {
    addClue('dhaka_street_archive');
    state.neelaTrust = Math.min(100, state.neelaTrust + 10);
    updateHUD();
    pushSms('Unknown (N)', 'দারুণ ফটোগ্রাফার! ৫টি ছবি তোলায় রাফসানের স্ট্রিট ফটোগ্রাফি আর্কাইভ ক্লু আনলক হয়েছে!');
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

document.getElementById('btn-phone').addEventListener('click', (e) => {
  closeHudDrawer();
  lastFocusedBeforeModal = e.currentTarget;
  phoneUI.open();
  document.querySelector('#phone-modal .phone-tab')?.focus();
  syncUIBlock();
});
document.getElementById('btn-hud-menu')?.addEventListener('click', () => {
  const d = document.getElementById('hud-menu-drawer');
  const isNowHidden = d.classList.toggle('hidden');
  document.getElementById('btn-hud-menu').setAttribute('aria-expanded', String(!isNowHidden));
  syncUIBlock();
});
document.getElementById('btn-drawer-close')?.addEventListener('click', () => {
  closeHudDrawer();
  syncUIBlock();
});
document.getElementById('btn-clueboard').addEventListener('click', (e) => {
  closeHudDrawer();
  lastFocusedBeforeModal = e.currentTarget; clueBoardUI.open(); document.querySelector('#clueboard-modal .modal-close')?.focus(); syncUIBlock();
});
document.getElementById('btn-inventory').addEventListener('click', (e) => {
  closeHudDrawer();
  lastFocusedBeforeModal = e.currentTarget;
  const grid = document.getElementById('inventory-grid');
  const hasWatch = state.items.includes('pocket_watch');
  grid.innerHTML = state.items.length
    ? state.items.map((id) => {
        const it = ITEMS[id];
        const tag = hasWatch
          ? ' <small style="color:#3ec4b6;">[মেমোরি-লকড]</small>'
          : it.memoryLocked
            ? ' <small style="color:#f5ae48;">[প্লট-লকড]</small>'
            : '';
        return `<div class="item-tile"><h4>${it.name}${tag}</h4><p>${it.desc}</p></div>`;
      }).join('')
    : '<p style="color:#94a3b8;">ব্যাগ এখনো খালি।</p>';
  document.getElementById('inventory-modal').classList.remove('hidden');
  document.querySelector('#inventory-modal .modal-close')?.focus();
  syncUIBlock();
});

let isMuted = false;
document.getElementById('btn-mute').addEventListener('click', () => {
  isMuted = !isMuted;
  soundEngine.setMuted(isMuted);
  document.getElementById('mute-icon').textContent = isMuted ? 'মিউট' : 'সাউন্ড';
});

const drawerZoneGrid = document.getElementById('drawer-zone-grid');
document.querySelectorAll('#zone-bar button').forEach((btn) => {
  const selectZone = () => {
    document.querySelectorAll('#zone-bar button').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    world.teleportTo(btn.dataset.zone);
    syncRickshawUI(false);
    closeHudDrawer();
    soundEngine.playSFX('switch');
    syncUIBlock();
  };
  btn.addEventListener('click', selectZone);
  if (drawerZoneGrid) {
    const clone = document.createElement('button');
    clone.type = 'button';
    clone.textContent = btn.textContent;
    clone.addEventListener('click', selectZone);
    drawerZoneGrid.appendChild(clone);
  }
});

// Smooth Virtual Thumb-Joystick + Mobile Quick Actions
const joyZone = document.getElementById('joy-zone');
const joyKnob = document.getElementById('joy-knob');
let joyPointerId = null;
if (joyZone && joyKnob) {
  const updateJoy = (clientX, clientY) => {
    const rect = joyZone.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.34;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    joyKnob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
    world.setJoystick(dx / maxR, dy / maxR);
  };
  const resetJoy = () => {
    joyPointerId = null;
    joyKnob.style.transform = 'translate(0px, 0px)';
    world.setJoystick(0, 0);
  };
  joyZone.addEventListener('pointerdown', (e) => {
    joyPointerId = e.pointerId;
    joyZone.setPointerCapture?.(e.pointerId);
    updateJoy(e.clientX, e.clientY);
  });
  joyZone.addEventListener('pointermove', (e) => {
    if (e.pointerId === joyPointerId) updateJoy(e.clientX, e.clientY);
  });
  joyZone.addEventListener('pointerup', resetJoy);
  joyZone.addEventListener('pointercancel', resetJoy);
  joyZone.addEventListener('lostpointercapture', resetJoy);
}
document.getElementById('mob-btn-interact')?.addEventListener('click', () => world.triggerNearest());
document.getElementById('mob-btn-rickshaw')?.addEventListener('click', () => toggleRickshawRide(true));
document.getElementById('mob-btn-torch')?.addEventListener('click', toggleTorch);
document.getElementById('mob-btn-photo')?.addEventListener('click', takePhoto);

document.getElementById('btn-share-card')?.addEventListener('click', () => {
  const ending = ENDINGS[state.activeEndingType] || ENDINGS.true;
  downloadEndingShareCard({
    ending,
    state,
    totalClues: Object.keys(CLUES).length,
    totalDeductions: DEDUCTIONS.length,
    toBn,
  });
  toast('এন্ডিং শেয়ার কার্ড (JPG) ডাউনলোড হয়েছে!');
});

document.getElementById('btn-epilogue-401')?.addEventListener('click', () => {
  document.getElementById('epilogue-401-box')?.classList.remove('hidden');
  soundEngine.playVoice('epilogue_401');
});

document.getElementById('btn-play-again').addEventListener('click', () => window.location.reload());
document.getElementById('btn-reset-save').addEventListener('click', async () => {
  localStorage.removeItem(SAVE_KEY);
  await clearSavedPhotos();
  window.location.reload();
});

window.addEventListener('keydown', (e) => {
  // Stop 45s teaser anytime via Escape (even from title screen!)
  if (e.code === 'Escape' && teaserTimers.length) { stopViralTeaser(); return; }
  if (!state.started || state.endingActive) return;
  if (e.code === 'KeyE' && !anyModalOpen() && lastInteractable) handleInteract(lastInteractable.id);
  else if (e.code === 'KeyR' && !anyModalOpen()) toggleRickshawRide(true);
  else if (e.code === 'Space' && world.isRidingRickshaw() && !anyModalOpen()) {
    e.preventDefault();
    soundEngine.playRickshawBell(true);
  } else if (e.code === 'KeyT') {
    const m = document.getElementById('timeline-modal');
    if (m.classList.contains('hidden')) openTimelineModal();
    else m.classList.add('hidden');
    syncUIBlock();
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
  } else if (e.code === 'KeyI') document.getElementById('btn-inventory').click();
  else if (e.code === 'KeyF') toggleTorch();
  else if (e.code === 'KeyV') takePhoto();
  else if (e.code === 'Escape') {
    document.querySelectorAll('.modal').forEach((m) => m.classList.add('hidden'));
    closeDialogue();
    syncUIBlock();
  }
});

// Minimap Radar refresh (smooth 10 Hz)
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

// Clock & Auto-save tick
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
