import { CLUES, DEDUCTIONS } from '../data/storyData.js';
import { soundEngine } from '../audio/soundEngine.js';

export function setupClueBoardUI(getState, actions) {
  const modal = document.getElementById('clueboard-modal');
  const grid = document.getElementById('clue-grid');
  const dedList = document.getElementById('deduction-list');
  let selected = null;

  function render() {
    const state = getState();
    grid.innerHTML = '';

    if (state.clues.length === 0) {
      grid.innerHTML = `<p style="color:#94a3b8;">এখনো কোনো ক্লু জমা হয়নি।</p>`;
    } else {
      state.clues.forEach((cid) => {
        const c = CLUES[cid];
        if (!c) return;
        const tile = document.createElement('div');
        tile.className = 'clue-tile' + (selected === cid ? ' selected' : '');
        tile.innerHTML = `
          <h4>${c.title}</h4>
          <p>${c.desc}</p>
          ${c.image ? `<img src="${c.image}" alt="${c.title}" style="width:100%;border-radius:6px;margin-top:8px;" />` : ''}
        `;
        tile.addEventListener('click', () => handleSelect(cid));
        grid.appendChild(tile);
      });
    }

    dedList.innerHTML = state.deductions.length
      ? state.deductions
          .map((did) => {
            const d = DEDUCTIONS.find((x) => x.id === did);
            return `<div class="deduction-card"><b>🔴 প্রমাণিত সত্য: ${d.title}</b><br/>${d.desc}</div>`;
          })
          .join('')
      : `<div style="color:#94a3b8;font-size:0.88rem;margin-top:8px;">টিপ: <b>পোড়া লগবুক + জব্বার ছবি</b>, <b>পোড়া ডায়েরি + আলী চাচার ছবি</b>, অথবা <b>ব্রেসলেট ছবি + সিসিটিভি</b> সিলেক্ট করে জোড়া লাগাও!</div>`;
  }

  function handleSelect(cid) {
    const state = getState();
    if (!selected) {
      selected = cid;
      soundEngine.playSFX('switch');
      render();
      return;
    }
    if (selected === cid) {
      selected = null;
      render();
      return;
    }

    const match = DEDUCTIONS.find(
      (d) => (d.a === selected && d.b === cid) || (d.b === selected && d.a === cid)
    );
    if (match) {
      if (!state.deductions.includes(match.id)) {
        state.deductions.push(match.id);
        soundEngine.playSFX('clue');
        actions.toast(`নতুন সত্য উন্মোচিত: ${match.title}!`);
        actions.addLog(`ক্লু-বোর্ডে জোড়া মিললো: ${match.title}`);
        state.aliTrust = Math.min(100, state.aliTrust + 10);
        state.neelaTrust = Math.min(100, state.neelaTrust + 10);
        actions.updateHUD();
      } else {
        actions.toast('এই সত্যটি আগেই আনলক করা হয়েছে।');
      }
    } else {
      actions.toast('এই দুটি ক্লু সরাসরি মেলে না—অন্য জোড়া চেষ্টা করো।');
    }
    selected = null;
    render();
  }

  return {
    open() {
      selected = null;
      modal.classList.remove('hidden');
      render();
    },
  };
}
