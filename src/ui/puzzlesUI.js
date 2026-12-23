import { soundEngine } from '../audio/soundEngine.js';

export function setupPuzzlesUI(getState, actions) {
  const modal = document.getElementById('puzzle-modal');
  const titleEl = document.getElementById('puzzle-title');
  const bodyEl = document.getElementById('puzzle-body');

  function openRadioPuzzle() {
    const state = getState();
    titleEl.textContent = 'পাজল #১: আলী চাচার রেডিও ও মায়া ফার্মেসির তালা';
    bodyEl.innerHTML = `
      <div class="radio-dial-wrap">
        <p style="color:#cbd5e1;font-size:0.95rem;">চিরকুটের ক্রমে ফ্রিকোয়েন্সি ঘোরাও: <b>৯২.৪ → ১০১.৬ → ৮৮.০</b> (শেষ স্টেশনে মর্স সিগন্যাল ডিকোড হবে)</p>
        <div class="freq-readout" id="freq-val">92.4 MHz</div>
        <input type="range" min="880" max="1080" value="924" step="2" class="radio-slider" id="radio-slider" />
        <div class="morse-box" id="morse-status">হালকা পুরোনো বাংলা গান ও বৃষ্টির স্ট্যাটিক শোনা যাচ্ছে...</div>
        <button class="btn-ghost" id="btn-morse-play" style="margin-top:6px;">এই ফ্রিকোয়েন্সি শোনো</button>
        <hr style="border-color:rgba(255,255,255,0.1);margin:18px 0;" />
        <label for="pharmacy-code" style="color:#f5ae48;font-weight:600;display:block;">মায়া ফার্মেসির পেছনের দরজার ৪-অঙ্কের কোড দাও:</label>
        <div class="keypad-row">
          <input id="pharmacy-code" class="keypad-input" maxlength="4" inputmode="numeric" autocomplete="off" aria-label="ফার্মেসি কোড" placeholder="••••" />
          <button id="btn-unlock-pharm" class="btn-next">তালা খোলো</button>
        </div>
      </div>
    `;

    const slider = document.getElementById('radio-slider');
    const freqVal = document.getElementById('freq-val');
    const status = document.getElementById('morse-status');
    let visited92 = true;
    let visited101 = false;

    soundEngine.init();
    soundEngine.startRadioStatic();
    const updateFreq = () => {
      const f = Number(slider.value) / 10;
      freqVal.textContent = `${f.toFixed(1)} MHz`;
      if (Math.abs(f - 92.4) < 0.5) {
        visited92 = true;
        if (soundEngine.radioStaticGain) soundEngine.radioStaticGain.gain.value = soundEngine.muted ? 0 : 0.04;
        status.textContent = '৯২.৪ MHz — ফিসফিসানি: “এবার ১০১.৬ তে যাও...”';
      } else if (Math.abs(f - 101.6) < 0.6) {
        visited101 = true;
        if (soundEngine.radioStaticGain) soundEngine.radioStaticGain.gain.value = soundEngine.muted ? 0 : 0.035;
        status.textContent = '১০১.৬ MHz — ভাঙা কণ্ঠ: “শেষ সিগন্যাল ৮৮.০ তে!”';
      } else if (Math.abs(f - 88.0) < 0.4 && visited101) {
        if (soundEngine.radioStaticGain) soundEngine.radioStaticGain.gain.value = 0.015;
        status.innerHTML = '৮৮.০ MHz — <b>মর্স সিগন্যাল ডিকোড হয়েছে: ৪ - ০ - ০ - ৩</b>';
        soundEngine.playSFX('morse');
        actions.addClue('radio_code');
        state.radioSolved = true;
      } else if (Math.abs(f - 88.0) < 0.4 && !visited101) {
        status.textContent = 'সিগন্যাল লক করা! আগে ১০১.৬ MHz হয়ে আসো।';
      } else {
        if (soundEngine.radioStaticGain) soundEngine.radioStaticGain.gain.value = soundEngine.muted ? 0 : 0.07;
        status.textContent = visited92 && visited101 ? 'স্ট্যাটিক... এবার ৮৮.০ MHz-এ নামিয়ে আনো!' : 'কেবল ঝিরঝির শব্দ...';
      }
    };

    slider.addEventListener('input', updateFreq);
    document.getElementById('btn-morse-play').addEventListener('click', () => {
      const f = Number(slider.value) / 10;
      if (Math.abs(f - 88.0) < 0.4 && visited101) soundEngine.playSFX('morse');
      else soundEngine.playSFX('switch');
    });

    document.getElementById('btn-unlock-pharm').addEventListener('click', () => {
      const raw = document.getElementById('pharmacy-code').value.trim();
      const normalized = raw.replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d)));
      if (normalized === '4003') {
        soundEngine.stopRadioStatic();
        soundEngine.playSFX('clue');
        state.pharmacyUnlocked = true;
        actions.addItem('old_lens');
        actions.addItem('secret_sim');
        actions.addClue('burned_logbook');
        actions.addClue('camera_lens');
        actions.addLog('মায়া ফার্মেসি আনলক! পোড়া লগবুক, গোপন সিম ও রাফসানের ভাঙা লেন্স উদ্ধার।');
        actions.toast('মায়া ফার্মেসি খুলে গেছে! লগবুক ও ভাঙা লেন্স পাওয়া গেছে!');
        modal.classList.add('hidden');
        // Scene 2.4: Flashback + Jabbar ambush outside -> Escape via ventilator or get caught!
        if (actions.onPharmacyEscape) actions.onPharmacyEscape();
        else {
          actions.pushSms('Unknown (N)', 'গুড, ফার্মেসির কোডটা খুলে ফেলেছো। এবার তিনতলা বাড়ির বারান্দায় নীলার সাথে কথা বলো।');
          actions.playCharacterLine('neela', 'neela_l2_sms');
          actions.advanceLoopIfNeeded(3);
        }
      } else {
        soundEngine.playSFX('blackout');
        actions.toast('ভুল কোড! রেডিওতে ৯২.৪ → ১০১.৬ → ৮৮.০ ক্রমে ঘুরিয়ে মর্স সিগন্যাল শোনো।');
      }
    });

    modal.classList.remove('hidden');
  }

  function openDarkroomPuzzle() {
    const state = getState();
    titleEl.textContent = 'পাজল #২: তিনতলার লাল ডার্করুম (ফিল্ম ডেভেলপ)';
    const order = ['developer', 'stop', 'fixer'];
    let step = 0;

    bodyEl.innerHTML = `
      <p style="color:#fecaca;margin-bottom:8px;">৩ বছর আগের ফিল্ম স্ট্রিপটি ডেভেলপ করতে সঠিক ক্রমে ট্রে-তে ডোবাও:<br/>
      <small style="color:#94a3b8">হিন্ট: প্রথমে ছবি ফুটিয়ে তোলো → রাসায়নিক বিক্রিয়া থামাও → ছবি স্থায়ী করো।</small></p>
      <div class="darkroom-trays">
        <button class="tray-btn" data-tray="fixer">ফিক্সার<br/><small>(Fixer)</small></button>
        <button class="tray-btn" data-tray="developer">ডেভেলপার<br/><small>(Developer)</small></button>
        <button class="tray-btn" data-tray="stop">স্টপ বাথ<br/><small>(Stop Bath)</small></button>
      </div>
      <div id="darkroom-result" style="margin-top:12px;text-align:center;color:#e2e8f0;">ফিল্ম স্ট্রিপটি এখনো খালি...</div>
    `;

    const evItems = [
      { title: 'ছবি ১: জব্বার', img: './portraits/photo_1_jabbar.jpg', desc: 'জব্বার ভাই রাতে কেমিক্যাল ড্রাম গোডাউনে নামাচ্ছে।' },
      { title: 'ছবি ২: আলী চাচা', img: './portraits/photo_2_ali.jpg', desc: 'আলী চাচা ক্যাশ-ব্যাগ না, ইমরানের চিকিৎসার রিপোর্ট নিয়ে দৌড়াচ্ছিলেন!' },
      { title: 'ছবি ৩: সিলভার ব্রেসলেট', img: './portraits/photo_3_sohel.jpg', desc: 'মেইন সুইচ কাটার সময় লোকটার হাতে ছিল একটা সিলভার ব্রেসলেট।' },
    ];

    bodyEl.querySelectorAll('.tray-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const picked = btn.dataset.tray;
        if (picked === order[step]) {
          btn.classList.add('done');
          btn.disabled = true;
          soundEngine.playSFX('switch');
          step++;
          if (step === 3) {
            soundEngine.playSFX('clue');
            state.darkroomSolved = true;
            actions.addItem('darkroom_prints');
            actions.addClue('photo_jabbar');
            actions.addClue('photo_ali');
            actions.addClue('photo_sohel');
            actions.addClue('secret_polaroid');
            actions.addLog('ডার্করুমে ৩টি ছবি ও গোপন পোলারয়েড ৪০১ ডেভেলপ হয়েছে!');
            const resEl = document.getElementById('darkroom-result');
            resEl.innerHTML = `
              <p style="color:#22c55e;font-weight:700;margin-bottom:10px;">৩টি ভয়ংকর সত্য বেরিয়ে এসেছে! (ক্লু-বোর্ডে সেভ হয়েছে)</p>
              <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
                ${evItems
                  .map(
                    (it, idx) =>
                      `<button type="button" class="ev-thumb-btn" data-ev-idx="${idx}" style="background:none;border:1px solid rgba(245,174,72,0.4);border-radius:6px;padding:0;cursor:pointer;overflow:hidden;"><img src="${it.img}" alt="ডার্করুম ${it.title}" style="width:100%;display:block;" /></button>`
                  )
                  .join('')}
              </div>
            `;
            resEl.querySelectorAll('.ev-thumb-btn').forEach((eb) => {
              eb.addEventListener('click', () => {
                const item = evItems[Number(eb.dataset.evIdx)];
                if (item) window._openEv?.(item.title, item.img, item.desc);
              });
            });
            actions.toast('৩টি ডার্করুম ছবি ও গোপন পোলারয়েড ৪০১ উদ্ধার!');
            actions.advanceLoopIfNeeded(4);
            setTimeout(() => actions.onDarkroomRaid?.(), 2600);
          } else {
            document.getElementById('darkroom-result').textContent = `ধাপ ${step}/3 সম্পন্ন। পরের রাসায়নিক ট্রে বাছাই করো...`;
          }
        } else {
          soundEngine.playSFX('blackout');
          step = 0;
          bodyEl.querySelectorAll('.tray-btn').forEach((b) => {
            b.classList.remove('done');
            b.disabled = false;
          });
          document.getElementById('darkroom-result').textContent = 'ভুল ক্রম! আবার শুরু থেকে সঠিক রাসায়নিক ক্রমে চেষ্টা করো।';
        }
      });
    });

    modal.classList.remove('hidden');
  }

  function openBreakerPuzzle() {
    const state = getState();
    titleEl.textContent = 'পাজল #৩: ব্রেকার সুইচ ও সিসিটিভি ডিভিআর';
    const switches = { B: false, A: false, D: false, C: false };

    bodyEl.innerHTML = `
      <p style="color:#cbd5e1;font-size:0.94rem;margin-bottom:8px;">
        দেয়ালে লেখা ইলেকট্রিশিয়ান নোট: <b>“চা স্টল, মূল গলি ও তিনতলার ছাদে পাওয়ার দাও; কিন্তু পোড়া ফার্মেসি গোডাউনের লাইন চালু করলেই শর্ট-সার্কিট হবে!”</b>
      </p>
      <div class="breaker-grid">
        <button class="breaker-btn" data-sw="A">সুইচ A: ৪০০ নম্বর গলি <span class="breaker-state">OFF</span></button>
        <button class="breaker-btn" data-sw="B">সুইচ B: চা স্টল (দোকান) <span class="breaker-state">OFF</span></button>
        <button class="breaker-btn" data-sw="C">সুইচ C: ফার্মেসি গোডাউন <span class="breaker-state">OFF</span></button>
        <button class="breaker-btn" data-sw="D">সুইচ D: তিনতলার ছাদ <span class="breaker-state">OFF</span></button>
      </div>
      <div id="cctv-area" style="margin-top:12px;text-align:center;color:#94a3b8;">সিসিটিভি ডিভিআর এখনো অফলাইন...</div>
    `;

    bodyEl.querySelectorAll('.breaker-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.sw;
        if (key === 'C') {
          soundEngine.playSFX('blackout');
          actions.toast('শর্ট-সার্কিট! পোড়া ফার্মেসি গোডাউনের লাইন চালু করা যাবে না!');
          Object.keys(switches).forEach((k) => (switches[k] = false));
          bodyEl.querySelectorAll('.breaker-btn').forEach((b) => {
            b.classList.remove('on');
            b.querySelector('.breaker-state').textContent = 'OFF';
          });
          return;
        }
        switches[key] = !switches[key];
        soundEngine.playSFX('switch');
        btn.classList.toggle('on', switches[key]);
        btn.querySelector('.breaker-state').textContent = switches[key] ? 'ON' : 'OFF';

        if (switches.B && switches.A && switches.D && !switches.C) {
          soundEngine.playSFX('clue');
          state.cctvSolved = true;
          actions.addClue('cctv_footage');
          actions.addClue('rec_old_03');
          actions.addLog('সিসিটিভি ফুটেজ ও পুরোনো অডিও REC_OLD_03 উদ্ধার! পোড়া দাগ ও সিলভার ব্রেসলেট = সোহেল!');
          document.getElementById('cctv-area').innerHTML = `
            <p style="color:#f5ae48;font-weight:700;margin-bottom:8px;">১৪ নভেম্বর, রাত ১০:৪৩:৫২ PM: ফুটেজ রিকভার হয়েছে!</p>
            <img src="./portraits/cctv_sohel.jpg" alt="সিসিটিভি ফুটেজ: সোহেল মেইন সুইচ কাটছে" style="width:100%;border-radius:6px;border:1px solid #f5ae48;" />
            <p style="color:#f87171;margin-top:8px;font-weight:600;">বড় টুইস্ট: ওটা রাফসান নয়, পোড়া দাগ ও সিলভার ব্রেসলেট দেখে চেনা যাচ্ছে ওটা সোহেল!</p>
          `;
          actions.playCharacterLine('rafsan', 'rafsan_l4_cctv');
          actions.pushSms('পুরোনো রেকর্ডার (REC_OLD_03)', 'ফোনের রেকর্ডারে ৩ বছর আগের অডিও আনলক হয়েছে: “মেইন সুইচ আমি কাটি নাই, ওটা সোহেল!”');
          if (!state.unlockedVoices.some((v) => v.id === 'rec_old_03_voice')) {
            state.unlockedVoices.push({
              id: 'rec_old_03_voice',
              speaker: 'REC_OLD_03 (রাফসান)',
              text: 'যদি কেউ এইটা শোনে, জানবা মেইন সুইচ আমি কাটি নাই! ওই লোকটা সোহেল, নেতার ছোট ভাই!',
            });
          }
          setTimeout(() => actions.playCharacterLine('rafsan', 'rec_old_03_voice'), 5200);
          setTimeout(() => actions.onPostCctvCall?.(), 11000);
          actions.advanceLoopIfNeeded(5);
        }
      });
    });

    modal.classList.remove('hidden');
  }

  return { openRadioPuzzle, openDarkroomPuzzle, openBreakerPuzzle };
}
