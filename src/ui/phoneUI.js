import { soundEngine } from '../audio/soundEngine.js';

export function setupPhoneUI(getState, actions) {
  const modal = document.getElementById('phone-modal');
  const content = document.getElementById('phone-content');
  const phoneTime = document.getElementById('phone-time');
  const badge = document.getElementById('phone-badge');
  let activeTab = 'messages';

  function render() {
    const state = getState();
    phoneTime.textContent = actions.formatClock(state.minutes);
    badge.classList.add('hidden');
    state.unreadSms = 0;

    if (activeTab === 'messages') {
      content.innerHTML = state.messages
        .slice()
        .reverse()
        .map(
          (m) => `
          <div class="sms-bubble">
            <div class="sms-meta">${m.sender} • ${m.time}</div>
            <div>${m.text}</div>
          </div>`
        )
        .join('');
    } else if (activeTab === 'camera') {
      const photos = state.clues.filter((cid) => actions.getClue(cid)?.image);
      const userSnaps = state.userPhotos || [];
      if (photos.length === 0 && userSnaps.length === 0) {
        content.innerHTML = `<p style="color:#94a3b8;text-align:center;margin-top:40px;">এখনো কোনো ছবি নেই।<br/>কীবোর্ডে <b>V</b> বা ওপরে <b>ছবি</b> বাটনে ক্লিক করে পুরান ঢাকার ছবি তোলো!</p>`;
      } else {
        const evidenceHtml = photos
          .map((cid) => {
            const c = actions.getClue(cid);
            return `
              <div class="sms-bubble" style="cursor:pointer" data-open-clue="${cid}">
                <div class="sms-meta">${c.title}</div>
                <img src="${c.image}" alt="${c.title}" style="width:100%;border-radius:6px;margin-top:6px;" />
              </div>`;
          })
          .join('');
        const snapHtml = userSnaps
          .map(
            (s, i) => `
              <div class="sms-bubble">
                <div class="sms-meta">DSLR স্ন্যাপ #${i + 1} • ${s.time}</div>
                <img src="${s.dataUrl}" alt="রাফসানের তোলা ছবি ${i + 1}" style="width:100%;border-radius:6px;margin-top:6px;" />
              </div>`
          )
          .join('');
        content.innerHTML = snapHtml + evidenceHtml;
        content.querySelectorAll('[data-open-clue]').forEach((el) => {
          el.addEventListener('click', () => {
            const c = actions.getClue(el.dataset.openClue);
            actions.openEvidence(c.title, c.image, c.desc);
          });
        });
      }
    } else if (activeTab === 'recorder') {
      const clips = state.unlockedVoices || [];
      if (clips.length === 0) {
        content.innerHTML = `<p style="color:#94a3b8;text-align:center;margin-top:40px;">কোনো ভয়েস রেকর্ডিং নেই।<br/>চরিত্রদের সাথে কথা বললে গুরুত্বপূর্ণ লাইন সেভ হবে।</p>`;
      } else {
        content.innerHTML = clips
          .map(
            (v) => `
            <div class="sms-bubble" style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <div>
                <div class="sms-meta">🎙️ ${v.speaker}</div>
                <div style="font-size:0.82rem;color:#cbd5e1;">${v.text.slice(0, 62)}...</div>
              </div>
              <button class="btn-next" style="padding:5px 10px;font-size:0.8rem;" data-play-voice="${v.id}">▶</button>
            </div>`
          )
          .join('');
        content.querySelectorAll('[data-play-voice]').forEach((btn) => {
          btn.addEventListener('click', () => soundEngine.playVoice(btn.dataset.playVoice));
        });
      }
    } else if (activeTab === 'log') {
      content.innerHTML = state.logs
        .slice()
        .reverse()
        .map((l) => `<div class="sms-bubble"><div class="sms-meta">লুপ #${l.loop} • ${l.time}</div><div>${l.text}</div></div>`)
        .join('');
    }
  }

  document.querySelectorAll('.phone-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.phone-tab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      activeTab = tab.dataset.tab;
      render();
    });
  });

  return {
    open() {
      modal.classList.remove('hidden');
      render();
    },
    render,
    notifyUnread(count) {
      badge.textContent = String(count);
      badge.classList.remove('hidden');
    },
  };
}
