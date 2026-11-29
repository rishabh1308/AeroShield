/**
 * AeroShield AI - Frontend Application Controller (Warm Off-White Cream Theme)
 * Interactive atmospheric inversion simulator, live hover charts, Corsi-Rosenthal
 * CADR + 60-minute aerosol decay curve, GenAI assistant, routine tracker,
 * direct impact ledger, and community action grid.
 */

const state = {
  currentCityId: 'delhi_ncr',
  currentModel: 'gemini-flash-lite-latest',
  currentCityData: null,
  citiesList: [],
  inversionData: null,
  activeTabIndex: 0,
  simHour: null,
  hoverHour: null,
  simPlaying: false,
  simTimerId: null,
  particlesPaused: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  particleTargetDensity: 80,
  particleAqiHue: 'rose',
  routineDone: new Set(),
  familyProfile: {
    children: 1,
    elderly: 1,
    adults: 2,
    infants: 0,
    has_asthma_respiratory: true,
    work_mode: 'Hybrid Commuter',
    heating_source: 'Electric Convector'
  }
};

// ===========================================================================
//  TOAST NOTIFICATIONS
// ===========================================================================
function showToast(message, tone = 'emerald') {
  const container = document.getElementById('toastContainer');
  if (!container) return;

  const toneBorders = {
    emerald: 'border-emerald-300 text-emerald-900',
    cyan: 'border-sky-300 text-sky-900',
    amber: 'border-amber-300 text-amber-900',
    rose: 'border-rose-300 text-rose-900'
  };
  const icons = { emerald: '✅', cyan: 'ℹ️', amber: '⚠️', rose: '🚨' };

  const toast = document.createElement('div');
  toast.className = `toast-item pointer-events-auto ${toneBorders[tone] || toneBorders.emerald}`;
  toast.innerHTML = `<span class="text-base shrink-0">${icons[tone] || '✅'}</span><span>${escapeHtml(message)}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(8px)';
    setTimeout(() => toast.remove(), 320);
  }, 3600);
}

// ===========================================================================
//  AMBIENT PARTICLE CANVAS — adapts density/color on warm cream paper
// ===========================================================================
function initParticleCanvas() {
  const canvas = document.getElementById('particleCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  let W = 0;
  let H = 0;
  const particles = [];
  const MAX_PARTICLES = 100;

  function resize() {
    W = canvas.width = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resize);
  resize();

  for (let i = 0; i < MAX_PARTICLES; i++) {
    particles.push({
      x: Math.random() * W,
      y: Math.random() * H,
      r: Math.random() * 2.4 + 0.6,
      vx: (Math.random() - 0.5) * 0.25,
      vy: (Math.random() - 0.5) * 0.18 - 0.04,
      alpha: Math.random() * 0.3 + 0.06,
      tint: i % 4,
      wobble: Math.random() * Math.PI * 2,
      wobbleSpeed: (Math.random() - 0.5) * 0.01
    });
  }

  function paletteForState() {
    if (state.particleAqiHue === 'emerald') {
      return ['rgba(5,150,105,', 'rgba(2,132,199,', 'rgba(120,113,108,', 'rgba(13,148,136,'];
    }
    if (state.particleAqiHue === 'amber') {
      return ['rgba(217,119,6,', 'rgba(120,113,108,', 'rgba(168,162,158,', 'rgba(2,132,199,'];
    }
    return ['rgba(190,18,60,', 'rgba(180,83,9,', 'rgba(120,113,108,', 'rgba(87,83,78,'];
  }

  function drawFrame() {
    ctx.clearRect(0, 0, W, H);
    if (!state.particlesPaused) {
      const colors = paletteForState();
      const activeCount = Math.min(MAX_PARTICLES, state.particleTargetDensity);
      for (let i = 0; i < activeCount; i++) {
        const p = particles[i];
        p.wobble += p.wobbleSpeed;
        p.x += p.vx + Math.sin(p.wobble) * 0.14;
        p.y += p.vy;

        if (p.x < -5) p.x = W + 5;
        if (p.x > W + 5) p.x = -5;
        if (p.y < -5) p.y = H + 5;
        if (p.y > H + 5) p.y = -5;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = colors[p.tint] + p.alpha + ')';
        ctx.fill();
      }
    }
    requestAnimationFrame(drawFrame);
  }

  updateParticleToggleButton();
  drawFrame();
}

function updateParticleToggleButton() {
  const btn = document.getElementById('toggleParticleBtn');
  const canvas = document.getElementById('particleCanvas');
  if (!btn) return;
  if (state.particlesPaused) {
    btn.innerText = 'Resume Ambient Haze';
    if (canvas) canvas.classList.add('paused');
  } else {
    btn.innerText = 'Pause Ambient Haze';
    if (canvas) canvas.classList.remove('paused');
  }
}

// ===========================================================================
//  COUNT-UP ANIMATION
// ===========================================================================
function animateCountUp(el, targetStr, duration = 500) {
  if (!el) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    el.innerText = targetStr;
    return;
  }
  const match = String(targetStr).match(/^([\d,\.]+)(.*)/);
  if (!match) {
    el.innerText = targetStr;
    return;
  }
  const numStr = match[1].replace(/,/g, '');
  const suffix = match[2];
  const target = parseFloat(numStr);
  const isInt = !numStr.includes('.');
  const decimals = isInt ? 0 : (numStr.split('.')[1] || '').length;

  const prevMatch = el.innerText.match(/^([\d,\.]+)/);
  const startVal = prevMatch ? (parseFloat(prevMatch[1].replace(/,/g, '')) || target * 0.7) : target * 0.7;
  const start = performance.now();

  function step(now) {
    const progress = Math.min((now - start) / duration, 1);
    const ease = 1 - Math.pow(1 - progress, 3);
    const current = startVal + (target - startVal) * ease;
    const display = isInt ? Math.round(current).toLocaleString() : current.toFixed(decimals);
    el.innerText = `${display}${suffix}`;
    if (progress < 1) {
      requestAnimationFrame(step);
    } else {
      el.innerText = targetStr;
    }
  }
  requestAnimationFrame(step);
}

// ===========================================================================
//  INITIALIZE APPLICATION
// ===========================================================================
let activateTabFn = null;

document.addEventListener('DOMContentLoaded', () => {
  initParticleCanvas();
  setupTabs();
  setupEventListeners();

  if (window.location.hash) {
    const tabName = window.location.hash.replace('#', '');
    const tabBtn = document.querySelector(`[data-tab="${tabName}"]`);
    if (tabBtn && activateTabFn) {
      activateTabFn(tabBtn, Array.from(document.querySelectorAll('.nav-tab')).indexOf(tabBtn), true);
      if (tabName === 'tab-assistant') populateSampleChat();
    }
  }

  if (window.__AEROSHIELD_BOOTSTRAP__) {
    hydrateFromPayload(window.__AEROSHIELD_BOOTSTRAP__);
  } else {
    loadInitialData();
  }

  requestAnimationFrame(() => document.body.classList.add('ui-ready'));
  setInterval(updateLivePhaseClock, 60000);
});

function populateSampleChat() {
  const container = document.getElementById('chatMessages');
  if (!container) return;
  container.innerHTML += `
    <div class="flex items-start justify-end space-x-3">
      <div class="chat-bubble-user font-medium">My 6-year-old has mild asthma. How do I navigate today's AQI 435 smog and when can we ventilate?</div>
      <div class="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shrink-0">YOU</div>
    </div>
    <div class="flex items-start space-x-3">
      <div class="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center justify-center font-bold text-xs shrink-0">AI</div>
      <div class="chat-bubble-ai space-y-2">
        <div class="flex items-center justify-between text-[11px] text-stone-500 border-b border-stone-200 pb-1 mb-2">
          <span class="font-mono text-emerald-700 font-semibold">Gemini Flash-Lite + AeroShield Environmental Engine</span>
          <span>AQI: 435 | Vent: 13:30 – 15:30</span>
        </div>
        <p><strong>🚨 Pediatric Asthma Alert for Delhi NCR:</strong> Today's shallow boundary layer (135m) traps high diesel soot and ammonium sulfate salts near ground level.</p>
        <p><strong>1. Immediate Actions:</strong> Keep windows sealed until 13:30. Run your Corsi-Rosenthal Box or HEPA unit in the child's bedroom to maintain indoor PM2.5 below 25 µg/m³.</p>
        <p><strong>2. Safe Flush Pulse:</strong> Open opposing windows for <em>exactly 15 minutes</em> between 13:30 and 15:30 when solar heating lifts the inversion lid, then reseal.</p>
        <p><strong>3. Direct Impact:</strong> Preventing outdoor exposure this morning spares your child's lungs approximately <strong>17.3 cigarette equivalents</strong> of toxic particulate trauma today.</p>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-3 pt-3 border-t border-stone-200">
          <div class="p-2 rounded-lg bg-[#f6f1e6] border border-stone-200 text-xs">
            <div class="font-bold text-emerald-700">Safe Vent: 13:30-15:30</div>
            <div class="text-[11px] text-stone-600 mt-0.5">15-min air exchange window</div>
          </div>
          <div class="p-2 rounded-lg bg-[#f6f1e6] border border-stone-200 text-xs">
            <div class="font-bold text-emerald-700">Saline Nasal Rinse</div>
            <div class="text-[11px] text-stone-600 mt-0.5">Clear trapped upper soot</div>
          </div>
          <div class="p-2 rounded-lg bg-[#f6f1e6] border border-stone-200 text-xs">
            <div class="font-bold text-emerald-700">Bedroom Sanctuary</div>
            <div class="text-[11px] text-stone-600 mt-0.5">Keep indoor PM2.5 &lt; 25 µg/m³</div>
          </div>
        </div>
      </div>
    </div>
  `;
}

// ===========================================================================
//  ACCESSIBLE TAB NAVIGATION (Arrow keys + Directional Slide)
// ===========================================================================
function setupTabs() {
  const tabs = Array.from(document.querySelectorAll('.nav-tab'));
  const panes = document.querySelectorAll('.tab-pane');

  function activateTab(tab, newIndex, instant = false) {
    const prevIndex = state.activeTabIndex;
    const goingRight = newIndex > prevIndex;

    tabs.forEach(t => {
      t.classList.remove('active');
      t.setAttribute('aria-selected', 'false');
      t.setAttribute('tabindex', '-1');
    });
    panes.forEach(p => {
      p.classList.add('hidden');
      p.classList.remove('slide-in-right', 'slide-in-left');
    });

    tab.classList.add('active');
    tab.setAttribute('aria-selected', 'true');
    tab.setAttribute('tabindex', '0');
    if (!instant) tab.scrollIntoView({ block: 'nearest', inline: 'nearest' });

    const targetId = tab.getAttribute('data-tab');
    const targetPane = document.getElementById(targetId);
    if (targetPane) {
      targetPane.classList.remove('hidden');
      if (!instant && prevIndex !== newIndex) {
        void targetPane.offsetWidth;
        targetPane.classList.add(goingRight ? 'slide-in-right' : 'slide-in-left');
      }
    }

    state.activeTabIndex = newIndex;

    if (targetId === 'tab-overview' && state.inversionData) {
      drawInversionChart();
    } else if (targetId === 'tab-iaq') {
      drawRoomDecayChart(13.6);
      updateCadrSimulator();
    }
  }

  activateTabFn = activateTab;

  tabs.forEach((tab, idx) => {
    tab.setAttribute('tabindex', idx === 0 ? '0' : '-1');
    tab.addEventListener('click', () => activateTab(tab, idx));
    tab.addEventListener('keydown', (e) => {
      let nextIdx = null;
      if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') nextIdx = 0;
      else if (e.key === 'End') nextIdx = tabs.length - 1;
      if (nextIdx !== null) {
        e.preventDefault();
        tabs[nextIdx].focus();
        activateTab(tabs[nextIdx], nextIdx);
      }
    });
  });
}

// ===========================================================================
//  EVENT LISTENERS
// ===========================================================================
function setupEventListeners() {
  const toggleParticleBtn = document.getElementById('toggleParticleBtn');
  if (toggleParticleBtn) {
    toggleParticleBtn.addEventListener('click', () => {
      state.particlesPaused = !state.particlesPaused;
      updateParticleToggleButton();
    });
  }

  const citySelect = document.getElementById('citySelect');
  if (citySelect) {
    citySelect.addEventListener('change', (e) => selectCity(e.target.value));
  }

  const modelSelect = document.getElementById('modelSelect');
  const modalModelSelect = document.getElementById('modalModelSelect');
  const syncModel = async (val) => {
    state.currentModel = val;
    if (modelSelect) modelSelect.value = val;
    if (modalModelSelect) modalModelSelect.value = val;
    await updateModelConfig(val);
  };
  if (modelSelect) modelSelect.addEventListener('change', (e) => syncModel(e.target.value));
  if (modalModelSelect) modalModelSelect.addEventListener('change', (e) => syncModel(e.target.value));

  bindModal('settingsModal', 'openSettingsBtn', 'closeSettingsBtn');
  bindModal('certModal', null, 'closeCertBtn');
  bindModal('addCityModal', 'headerAddCityBtn', 'closeAddCityBtn');

  const addCityForm = document.getElementById('addCityForm');
  if (addCityForm) addCityForm.addEventListener('submit', handleAddCustomCity);

  const applyModelBtn = document.getElementById('applyModelBtn');
  if (applyModelBtn) {
    applyModelBtn.addEventListener('click', async () => {
      const selected = document.getElementById('modalModelSelect')?.value || state.currentModel;
      await syncModel(selected);
      document.getElementById('settingsModal')?.classList.add('hidden');
    });
  }

  const openCertBtn = document.getElementById('openCertBtn');
  const certModal = document.getElementById('certModal');
  if (openCertBtn && certModal) {
    openCertBtn.addEventListener('click', () => {
      const cigsVal = document.getElementById('impactCigsSeason').innerText.replace('≈ ', '');
      const sootVal = document.getElementById('impactSootMg').innerText;
      const co2Val = document.getElementById('impactCo2Season').innerText.replace('≈ ', '');
      document.getElementById('certCity').innerText = state.currentCityData ? state.currentCityData.name : 'Monitored Urban Basin';
      document.getElementById('certCigs').innerText = cigsVal;
      document.getElementById('certSoot').innerText = sootVal;
      document.getElementById('certCo2').innerText = co2Val;
      certModal.classList.remove('hidden');
    });
  }

  const shareCertBtn = document.getElementById('shareCertBtn');
  if (shareCertBtn) {
    shareCertBtn.addEventListener('click', async () => {
      const cigs = document.getElementById('certCigs').innerText;
      const city = document.getElementById('certCity').innerText;
      const summary = `Our household is projected to avoid ${cigs} lung burden this winter in ${city} using AeroShield AI!`;
      try {
        await navigator.clipboard.writeText(summary);
        showToast('Clean Air Shield summary copied to clipboard!', 'emerald');
      } catch {
        showToast(summary, 'cyan');
      }
    });
  }

  const hourScrubber = document.getElementById('hourScrubber');
  const playSimBtn = document.getElementById('playSimBtn');
  const resetLiveBtn = document.getElementById('resetLiveBtn');
  const jumpSafeWindowBtn = document.getElementById('jumpSafeWindowBtn');

  if (hourScrubber) {
    hourScrubber.addEventListener('input', (e) => {
      stopSimulationPlayback();
      setSimulatedHour(parseInt(e.target.value, 10));
    });
  }
  if (playSimBtn) {
    playSimBtn.addEventListener('click', () => {
      if (state.simPlaying) stopSimulationPlayback();
      else startSimulationPlayback();
    });
  }
  if (resetLiveBtn) {
    resetLiveBtn.addEventListener('click', () => {
      stopSimulationPlayback();
      setSimulatedHour(null);
    });
  }
  if (jumpSafeWindowBtn) {
    jumpSafeWindowBtn.addEventListener('click', () => {
      stopSimulationPlayback();
      setSimulatedHour(14);
    });
  }

  document.querySelectorAll('.phase-jump-card').forEach(btn => {
    btn.addEventListener('click', () => {
      const h = parseInt(btn.getAttribute('data-jump-hour'), 10);
      stopSimulationPlayback();
      setSimulatedHour(h);
      document.getElementById('inversionChart')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  });

  const invCanvas = document.getElementById('inversionChart');
  if (invCanvas) {
    invCanvas.addEventListener('mousemove', handleChartHover);
    invCanvas.addEventListener('mouseleave', () => {
      state.hoverHour = null;
      document.getElementById('chartTooltip')?.classList.add('hidden');
      drawInversionChart();
    });
  }

  const chatForm = document.getElementById('chatForm');
  if (chatForm) chatForm.addEventListener('submit', handleChatSubmit);

  document.querySelectorAll('.quick-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const prompt = chip.getAttribute('data-prompt');
      const chatInput = document.getElementById('chatInput');
      if (chatInput) {
        chatInput.value = prompt;
        document.getElementById('btn-tab-assistant')?.click();
        chatForm.dispatchEvent(new Event('submit'));
      }
    });
  });

  const clearChatBtn = document.getElementById('clearChatBtn');
  if (clearChatBtn) {
    clearChatBtn.addEventListener('click', () => {
      document.getElementById('chatMessages').innerHTML = `
        <div class="flex items-start space-x-3">
          <div class="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center justify-center font-bold text-xs shrink-0">AI</div>
          <div class="chat-bubble-ai space-y-2">
            <p class="font-medium text-stone-900">Conversation reset. Ask anything about winter smog protection, clean air rooms, or ventilation timing.</p>
          </div>
        </div>
      `;
      showToast('Chat history cleared', 'cyan');
    });
  }

  document.querySelectorAll('.stepper-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-target');
      const delta = parseInt(btn.getAttribute('data-delta'), 10);
      const input = document.getElementById(targetId);
      if (!input) return;
      const min = parseInt(input.min || '0', 10);
      const max = parseInt(input.max || '10', 10);
      const next = Math.min(max, Math.max(min, (parseInt(input.value, 10) || 0) + delta));
      input.value = next;
      updateProfileFromInputs();
    });
  });

  ['famChildren', 'famElderly', 'famAdults', 'famInfants', 'famAsthma', 'famWorkMode', 'famHeating'].forEach(id => {
    document.getElementById(id)?.addEventListener('change', updateProfileFromInputs);
  });

  document.getElementById('saveProfileBtn')?.addEventListener('click', () => {
    updateProfileFromInputs();
    showToast('Family profile synced to GenAI & Routine engines!', 'emerald');
    generateTailoredRoutine();
    updateImpactLedger(true);
  });

  document.getElementById('generateRoutineBtn')?.addEventListener('click', generateTailoredRoutine);

  document.querySelectorAll('.cr-preset-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.getElementById('inputFanCfm').value = btn.getAttribute('data-cfm');
      document.getElementById('inputFilterCount').value = btn.getAttribute('data-filters');
      document.getElementById('inputMerv').value = btn.getAttribute('data-merv');
      document.getElementById('inputRoomSqft').value = btn.getAttribute('data-sqft');
      document.getElementById('toggleShroudCheck').checked = btn.getAttribute('data-shroud') === 'true';
      const shroudEl = document.getElementById('shroudGraphic');
      if (shroudEl) shroudEl.style.display = document.getElementById('toggleShroudCheck').checked ? 'block' : 'none';
      updateCadrSimulator();
      showToast(`Loaded "${btn.innerText}" configuration`, 'cyan');
    });
  });

  ['inputFanCfm', 'inputFilterCount', 'inputMerv', 'inputRoomSqft'].forEach(id => {
    document.getElementById(id)?.addEventListener('input', updateCadrSimulator);
  });

  document.getElementById('toggleShroudCheck')?.addEventListener('change', (e) => {
    const shroudEl = document.getElementById('shroudGraphic');
    if (shroudEl) shroudEl.style.display = e.target.checked ? 'block' : 'none';
    updateCadrSimulator();
  });

  document.querySelectorAll('.iaq-hack-check').forEach(cb => {
    cb.addEventListener('change', updateIaqReadiness);
  });
  updateIaqReadiness();

  ['impactHabitPurifier', 'impactHabitN95', 'impactHabitCleanHeat', 'impactHabitTransit'].forEach(id => {
    document.getElementById(id)?.addEventListener('change', () => updateImpactLedger(true));
  });

  document.getElementById('communityReportForm')?.addEventListener('submit', handleCommunityReport);
  document.getElementById('pledgeBtn')?.addEventListener('click', handleCommunityPledge);

  window.addEventListener('resize', () => {
    if (state.inversionData) drawInversionChart();
    const iaqTab = document.getElementById('tab-iaq');
    if (iaqTab && !iaqTab.classList.contains('hidden')) updateCadrSimulator();
  });
}

function bindModal(modalId, openBtnId, closeBtnId) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  const openBtn = openBtnId ? document.getElementById(openBtnId) : null;
  const closeBtn = closeBtnId ? document.getElementById(closeBtnId) : null;

  if (openBtn) openBtn.addEventListener('click', () => modal.classList.remove('hidden'));
  if (closeBtn) closeBtn.addEventListener('click', () => modal.classList.add('hidden'));
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.add('hidden');
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.classList.contains('hidden')) modal.classList.add('hidden');
  });
}

// ===========================================================================
//  CITY SWITCHER & DATA HYDRATION
// ===========================================================================
function selectCity(cityId) {
  state.currentCityId = cityId;
  state.simHour = null;
  stopSimulationPlayback();
  const citySelect = document.getElementById('citySelect');
  if (citySelect) citySelect.value = cityId;
  renderCityPills();
  refreshCityData();
}

function syncCityDropdown() {
  const select = document.getElementById('citySelect');
  if (!select || !state.citiesList.length) return;
  select.innerHTML = state.citiesList.map(c => {
    const shortName = c.name.split('(')[0].trim();
    return `<option value="${escapeHtml(c.id)}">${escapeHtml(shortName)}</option>`;
  }).join('');
  select.value = state.currentCityId;
}

function renderCityPills() {
  syncCityDropdown();
  const container = document.getElementById('cityPillsContainer');
  if (!container) return;

  const badgeDot = (aqi) => (aqi <= 80 ? 'bg-emerald-600' : aqi <= 200 ? 'bg-amber-500' : 'bg-rose-600');
  const aqiTextCls = (aqi) => (aqi <= 80 ? 'text-emerald-700' : aqi <= 200 ? 'text-amber-700' : 'text-rose-700');

  const pillsHtml = state.citiesList.map(c => {
    const shortName = c.name.split('(')[0].trim();
    const isActive = c.id === state.currentCityId;
    const removeBtn = c.is_custom
      ? `<button type="button" class="remove-city-btn ml-1 px-1 text-stone-400 hover:text-rose-600 font-bold cursor-pointer" data-remove-city="${escapeHtml(c.id)}" aria-label="Remove ${escapeHtml(shortName)}" title="Remove ${escapeHtml(shortName)}">&times;</button>`
      : '';
    return `
      <div class="city-pill ${isActive ? 'active' : ''}">
        <button type="button" class="select-city-pill-btn inline-flex items-center gap-1.5 cursor-pointer" data-city-id="${escapeHtml(c.id)}">
          <span class="w-2 h-2 rounded-full ${badgeDot(c.aqi)}"></span>
          <span>${escapeHtml(shortName)}</span>
          <span class="font-mono text-[11px] font-bold ${aqiTextCls(c.aqi)}">${c.aqi}</span>
        </button>
        ${removeBtn}
      </div>
    `;
  }).join('');

  container.innerHTML = `
    <span class="text-[11px] font-bold uppercase tracking-wider text-stone-500 mr-1">Smog Basins:</span>
    ${pillsHtml}
    <button type="button" id="addCityPillBtn" class="city-pill border-dashed border-emerald-500 text-emerald-800 hover:bg-emerald-50">
      <span class="font-bold">+</span>
      <span>Add Any City</span>
    </button>
  `;

  container.querySelectorAll('.select-city-pill-btn').forEach(btn => {
    btn.addEventListener('click', () => selectCity(btn.getAttribute('data-city-id')));
  });

  container.querySelectorAll('.remove-city-btn').forEach(rm => {
    rm.addEventListener('click', async (e) => {
      e.stopPropagation();
      await handleDeleteCustomCity(rm.getAttribute('data-remove-city'));
    });
  });

  document.getElementById('addCityPillBtn')?.addEventListener('click', () => {
    document.getElementById('addCityModal')?.classList.remove('hidden');
    document.getElementById('newCityName')?.focus();
  });
}

async function handleAddCustomCity(e) {
  e.preventDefault();
  const nameInput = document.getElementById('newCityName');
  const countryInput = document.getElementById('newCityCountry');
  const aqiInput = document.getElementById('newCityAqi');
  const pm25Input = document.getElementById('newCityPm25');
  const submitBtn = document.getElementById('submitAddCityBtn');

  const name = nameInput.value.trim();
  if (!name) return;

  const origText = submitBtn.innerText;
  submitBtn.disabled = true;
  submitBtn.innerText = 'Fetching Atmospheric Telemetry…';

  try {
    const payload = {
      name,
      country: countryInput.value.trim() || null,
      custom_aqi: aqiInput.value ? parseInt(aqiInput.value, 10) : null,
      custom_pm25: pm25Input.value ? parseFloat(pm25Input.value) : null
    };
    const res = await fetch('/api/cities', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const d = await res.json();
    if (!res.ok || !d.success) throw new Error(d.detail || 'Could not add city');

    state.citiesList = d.cities || state.citiesList;
    document.getElementById('addCityModal')?.classList.add('hidden');
    document.getElementById('addCityForm')?.reset();
    selectCity(d.id);
    showToast(`Added ${d.city.name} (AQI ${d.city.baseline_aqi} • ${d.city.telemetry_source})`, 'emerald');
  } catch (err) {
    console.error('Add city error:', err);
    showToast('Failed to add city. Please retry.', 'rose');
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerText = origText;
  }
}

async function handleDeleteCustomCity(cityId) {
  try {
    const res = await fetch(`/api/cities/${encodeURIComponent(cityId)}`, { method: 'DELETE' });
    const d = await res.json();
    if (d.success) {
      state.citiesList = d.cities;
      if (state.currentCityId === cityId) selectCity('delhi_ncr');
      else renderCityPills();
      showToast('Removed custom city from locations', 'cyan');
    }
  } catch (err) {
    console.error('Delete city error:', err);
  }
}

function hydrateFromPayload(payload) {
  const { status, cities, current_aqi, inversion, community, routine, cadr, impact } = payload;

  state.citiesList = cities || [];
  renderCityPills();

  if (status?.active_model) {
    state.currentModel = status.active_model;
    const mSel = document.getElementById('modelSelect');
    const modalMSel = document.getElementById('modalModelSelect');
    if (mSel) mSel.value = state.currentModel;
    if (modalMSel) modalMSel.value = state.currentModel;
  }
  if (status?.active_engine) {
    document.getElementById('engineBadge').innerText = status.active_engine;
    document.getElementById('chatEngineLabel').innerText = `[${status.active_engine}]`;
  }
  const keyStatusEl = document.getElementById('modalKeyStatus');
  if (keyStatusEl && status) {
    if (status.has_gemini_key) {
      keyStatusEl.innerText = `Active (${status.key_source || 'Backend Config'})`;
      keyStatusEl.className = 'font-mono text-[10px] px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200 shrink-0 font-semibold';
    } else {
      keyStatusEl.innerText = 'Edge AI Fallback';
      keyStatusEl.className = 'font-mono text-[10px] px-2 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-200 shrink-0 font-semibold';
    }
  }

  state.currentCityData = current_aqi;
  state.inversionData = inversion;

  updateOverviewUI(current_aqi, inversion, false);
  drawInversionChart();
  renderRoutineData(routine);
  applyImpactResult(impact, false);
  if (cadr) applyCadrResult(cadr);
  else updateCadrSimulator();
  renderCommunityGrid(community);
}

async function loadInitialData() {
  try {
    const [status, cities, current_aqi, inversion, community, routine, impact] = await Promise.all([
      fetch('/api/status').then(r => r.json()),
      fetch('/api/cities').then(r => r.json()),
      fetch(`/api/aqi/current?city_id=${state.currentCityId}`).then(r => r.json()),
      fetch(`/api/aqi/inversion?city_id=${state.currentCityId}`).then(r => r.json()),
      fetch(`/api/community/actions?city_id=${state.currentCityId}`).then(r => r.json()),
      fetch('/api/routine/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ city_id: state.currentCityId, family_profile: state.familyProfile })
      }).then(r => r.json()),
      fetch('/api/impact/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          city_id: state.currentCityId,
          indoor_mitigated_pm25: 22.0,
          commute_mitigated_pm25: 35.0,
          switched_to_clean_heat: true,
          opted_for_low_emission_transit: true,
          demographics: {
            adult: state.familyProfile.adults,
            child: state.familyProfile.children,
            elderly: state.familyProfile.elderly,
            infant: state.familyProfile.infants
          }
        })
      }).then(r => r.json())
    ]);

    hydrateFromPayload({ status, cities, current_aqi, inversion, community, routine, impact });
  } catch (err) {
    console.error('Initial data load error:', err);
    showToast('Failed to load telemetry from backend server', 'rose');
  }
}

async function refreshCityData() {
  try {
    const [currentAqiRes, inversionRes, communityRes] = await Promise.all([
      fetch(`/api/aqi/current?city_id=${state.currentCityId}`).then(r => r.json()),
      fetch(`/api/aqi/inversion?city_id=${state.currentCityId}`).then(r => r.json()),
      fetch(`/api/community/actions?city_id=${state.currentCityId}`).then(r => r.json())
    ]);

    state.currentCityData = currentAqiRes;
    state.inversionData = inversionRes;

    updateOverviewUI(currentAqiRes, inversionRes, true);
    drawInversionChart();
    generateTailoredRoutine();
    updateCadrSimulator();
    updateImpactLedger(true);
    renderCommunityGrid(communityRes);
  } catch (err) {
    console.error('City refresh error:', err);
  }
}

// ===========================================================================
//  24H SIMULATOR CONTROLS & OVERVIEW UI
// ===========================================================================
function startSimulationPlayback() {
  state.simPlaying = true;
  document.getElementById('playSimIcon').innerText = '⏸';
  document.getElementById('playSimLabel').innerText = 'Pause Cycle';
  let h = state.simHour === null ? 0 : state.simHour;
  setSimulatedHour(h);
  state.simTimerId = setInterval(() => {
    h = (h + 1) % 24;
    setSimulatedHour(h);
  }, 650);
}

function stopSimulationPlayback() {
  state.simPlaying = false;
  if (state.simTimerId) {
    clearInterval(state.simTimerId);
    state.simTimerId = null;
  }
  const icon = document.getElementById('playSimIcon');
  const label = document.getElementById('playSimLabel');
  if (icon) icon.innerText = '▶';
  if (label) label.innerText = 'Play 24h Cycle';
}

function setSimulatedHour(hour) {
  state.simHour = hour;
  const scrubber = document.getElementById('hourScrubber');
  const simLabel = document.getElementById('simSliderTimeLabel');
  const simReadout = document.getElementById('simHourReadout');
  const simTag = document.getElementById('simHourTag');

  if (hour === null) {
    if (simLabel) simLabel.innerText = 'LIVE';
    if (simReadout) simReadout.innerText = 'Drag to scrub 00:00 – 23:00';
    if (simTag) simTag.innerText = 'Live Telemetry';
    if (state.currentCityData && state.inversionData) {
      updateOverviewUI(state.currentCityData, state.inversionData, false);
    }
  } else {
    const pt = state.inversionData?.hourly_curve?.[hour];
    if (scrubber) scrubber.value = hour;
    const labelStr = `${hour < 10 ? '0' + hour : hour}:00`;
    if (simLabel) simLabel.innerText = labelStr;
    if (simTag) simTag.innerText = `Simulated ${labelStr}`;
    if (pt && simReadout) {
      simReadout.innerText = `PBL: ${pt.pbl_height_m}m • PM2.5: ${pt.pm25} µg/m³`;
    }
    if (state.currentCityData && state.inversionData && pt) {
      applyGaugeAndAtmosphere(pt.aqi, pt.pm25, pt.pbl_height_m, pt.vent_status, pt.advice);
    }
  }
  drawInversionChart();
}

function updateOverviewUI(city, inversion, animateNumbers = true) {
  document.getElementById('currentCityHeading').innerText = city.name;
  document.getElementById('weatherDisplay').innerText = `${city.temp}°C`;
  document.getElementById('windDisplay').innerText = `Wind: ${city.wind_speed} km/h • RH: ${city.humidity}%`;
  document.getElementById('safeWindowDisplay').innerText = `${city.safe_ventilation_window} (Optimal 15-min air exchange)`;
  document.getElementById('inversionBadge').innerText = `${city.inversion_severity} Trap`;

  document.getElementById('pollutantNo2').innerText = city.no2;
  document.getElementById('pollutantSo2').innerText = city.so2;
  document.getElementById('pollutantCo').innerText = city.co;
  document.getElementById('pollutantO3').innerText = city.o3;

  const srcList = document.getElementById('dominantSourcesList');
  if (srcList && city.dominant_sources) {
    srcList.innerHTML = `<span class="text-[10px] font-bold uppercase tracking-wider text-stone-500 mr-1">Primary Sources:</span>` +
      city.dominant_sources.map(src => `<span class="text-[11px] bg-white border border-stone-200 text-stone-700 px-2 py-0.5 rounded-md">${escapeHtml(src)}</span>`).join('');
  }

  if (animateNumbers) {
    animateCountUp(document.getElementById('pm10Value'), String(city.pm10), 650);
  } else {
    document.getElementById('pm10Value').innerText = city.pm10;
  }

  const pm10El = document.getElementById('pm10StatusText');
  if (pm10El) {
    pm10El.innerText = city.pm10 > 250 ? 'Severe bronchial deposition' : city.pm10 > 100 ? 'Moderate coarse dust irritation' : 'Low coarse particulate load';
  }

  const localHour = new Date().getHours();
  const pt = inversion?.hourly_curve?.[localHour];
  const pblM = pt ? pt.pbl_height_m : (inversion?.pbl_height_m || 135);
  const ventStatus = pt ? pt.vent_status : 'LOCKDOWN';
  const advice = pt ? pt.advice : `Keep sealed until ${city.safe_ventilation_window}`;

  applyGaugeAndAtmosphere(city.baseline_aqi, city.pm25, pblM, ventStatus, advice, animateNumbers);
  updateLivePhaseClock();
}

function applyGaugeAndAtmosphere(aqiVal, pm25Val, pblHeightM, ventStatus, advice, animate = false) {
  const aqi = Math.min(500, Math.max(0, Math.round(aqiVal)));

  const aqiEl = document.getElementById('aqiValue');
  const pm25El = document.getElementById('pm25Value');
  if (animate) {
    animateCountUp(aqiEl, String(aqi), 650);
    animateCountUp(pm25El, String(pm25Val), 650);
  } else {
    if (aqiEl) aqiEl.innerText = aqi;
    if (pm25El) pm25El.innerText = pm25Val;
  }

  if (aqi <= 80) {
    state.particleAqiHue = 'emerald';
    state.particleTargetDensity = 24;
  } else if (aqi <= 200) {
    state.particleAqiHue = 'amber';
    state.particleTargetDensity = 48;
  } else {
    state.particleAqiHue = 'rose';
    state.particleTargetDensity = 80;
  }

  const strokeOffset = 320 - (aqi / 500.0) * 240;
  const arc = document.getElementById('aqiGaugeArc');
  const catBadge = document.getElementById('aqiCategoryBadge');
  const alertCard = document.getElementById('smogAlertCard');
  const alertHeader = document.getElementById('alertHeaderLabel');
  const subtitleEl = document.getElementById('cityConditionSubtitle');
  const invBadge = document.getElementById('inversionBadge');

  if (arc) {
    arc.style.strokeDashoffset = strokeOffset;
    if (aqi <= 50) {
      arc.style.stroke = '#059669';
      if (catBadge) { catBadge.innerText = 'GOOD'; catBadge.className = 'text-[10px] font-bold uppercase tracking-wider text-emerald-700 mt-0.5'; }
      if (alertHeader) { alertHeader.innerText = 'Clean Dispersion Conditions'; alertHeader.className = 'text-xs font-bold uppercase tracking-wider text-emerald-700'; }
      if (invBadge) invBadge.className = 'text-[11px] font-mono bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full border border-emerald-200';
      if (subtitleEl) subtitleEl.innerText = 'Healthy Thermal Mixing';
      if (alertCard) alertCard.className = 'card lg:col-span-8 p-6 relative overflow-hidden bg-gradient-to-br from-[#fffefb] via-[#faf6ee] to-emerald-50/75 border border-emerald-200 flex flex-col justify-between';
    } else if (aqi <= 100) {
      arc.style.stroke = '#0284c7';
      if (catBadge) { catBadge.innerText = 'MODERATE'; catBadge.className = 'text-[10px] font-bold uppercase tracking-wider text-sky-700 mt-0.5'; }
      if (alertHeader) { alertHeader.innerText = 'Mild Urban Haze Advisory'; alertHeader.className = 'text-xs font-bold uppercase tracking-wider text-sky-700'; }
      if (invBadge) invBadge.className = 'text-[11px] font-mono bg-sky-100 text-sky-800 px-2.5 py-0.5 rounded-full border border-sky-200';
      if (subtitleEl) subtitleEl.innerText = 'Moderate Boundary Mixing';
      if (alertCard) alertCard.className = 'card lg:col-span-8 p-6 relative overflow-hidden bg-gradient-to-br from-[#fffefb] via-[#faf6ee] to-sky-50/75 border border-sky-200 flex flex-col justify-between';
    } else if (aqi <= 200) {
      arc.style.stroke = '#d97706';
      if (catBadge) { catBadge.innerText = 'UNHEALTHY'; catBadge.className = 'text-[10px] font-bold uppercase tracking-wider text-amber-700 mt-0.5'; }
      if (alertHeader) { alertHeader.innerText = 'Thermal Inversion Advisory'; alertHeader.className = 'text-xs font-bold uppercase tracking-wider text-amber-700'; }
      if (invBadge) invBadge.className = 'text-[11px] font-mono bg-amber-100 text-amber-800 px-2.5 py-0.5 rounded-full border border-amber-200';
      if (subtitleEl) subtitleEl.innerText = 'Surface Soot Accumulation';
      if (alertCard) alertCard.className = 'card lg:col-span-8 p-6 relative overflow-hidden bg-gradient-to-br from-[#fffefb] via-[#faf6ee] to-amber-50/80 border border-amber-200 flex flex-col justify-between';
    } else {
      arc.style.stroke = '#e11d48';
      if (catBadge) { catBadge.innerText = 'HAZARDOUS'; catBadge.className = 'text-[10px] font-bold uppercase tracking-wider text-rose-700 mt-0.5'; }
      if (alertHeader) { alertHeader.innerText = 'Severe Thermal Inversion Warning'; alertHeader.className = 'text-xs font-bold uppercase tracking-wider text-rose-700'; }
      if (invBadge) invBadge.className = 'text-[11px] font-mono bg-rose-100 text-rose-800 px-2.5 py-0.5 rounded-full border border-rose-200';
      if (subtitleEl) subtitleEl.innerText = 'Atmospheric Cold Lid Active';
      if (alertCard) alertCard.className = 'card lg:col-span-8 p-6 relative overflow-hidden bg-gradient-to-br from-[#fffefb] via-[#faf6ee] to-rose-50/75 border border-rose-200 flex flex-col justify-between';
    }
  }

  const aqiNeedle = document.getElementById('aqiNeedle');
  if (aqiNeedle) aqiNeedle.style.left = `${Math.min(100, Math.max(2, (aqi / 500) * 100))}%`;

  const whoEl = document.getElementById('whoMultiplier');
  if (whoEl) whoEl.innerText = `${(pm25Val / 15.0).toFixed(1)}×`;

  const pblM = Math.round(pblHeightM);
  const pblPct = Math.min(100, Math.max(8, (pblHeightM / 1200) * 100));
  const pblBarFill = document.getElementById('pblBarFill');
  const pblBarLabel = document.getElementById('pblBarLabel');
  const narrativeEl = document.getElementById('inversionNarrative');
  if (pblBarFill) pblBarFill.style.height = `${pblPct}%`;
  if (pblBarLabel) pblBarLabel.innerText = `${pblM}m`;
  if (narrativeEl) {
    if (pblM < 300) {
      narrativeEl.innerHTML = `Radiative cooling collapses the planetary boundary layer to <strong class="text-rose-700 font-mono" id="pblText">${pblM}m</strong>, trapping exhaust and soot in the breathing zone.`;
    } else if (pblM < 700) {
      narrativeEl.innerHTML = `Boundary mixing sits near <strong class="text-amber-700 font-mono" id="pblText">${pblM}m</strong> — partial dispersion only; keep indoor filtration active.`;
    } else {
      narrativeEl.innerHTML = `Solar heating expands the planetary boundary layer to <strong class="text-emerald-700 font-mono" id="pblText">${pblM}m</strong>, briefly lifting surface smog — ideal for a 15-min cross-ventilation flush.`;
    }
  }

  const cigs = (pm25Val / 22.0).toFixed(1);
  document.getElementById('cigEquivValue').innerText = `≈ ${cigs} cigs/day`;

  const ventStateEl = document.getElementById('currentVentState');
  const ventAdviceEl = document.getElementById('currentVentAdvice');
  if (ventStateEl) {
    if (ventStatus === 'OPTIMAL_VENT') {
      ventStateEl.innerText = 'FLUSH OPEN 🌿';
      ventStateEl.className = 'text-2xl font-extrabold font-mono tracking-tight text-emerald-700 mt-2';
    } else if (ventStatus === 'MODERATE_VENT') {
      ventStateEl.innerText = 'CRACK + FILTER';
      ventStateEl.className = 'text-2xl font-extrabold font-mono tracking-tight text-amber-700 mt-2';
    } else {
      ventStateEl.innerText = 'SEALED 🔒';
      ventStateEl.className = 'text-2xl font-extrabold font-mono tracking-tight text-rose-700 mt-2';
    }
  }
  if (ventAdviceEl) ventAdviceEl.innerText = advice;
}

function updateLivePhaseClock() {
  const clockEl = document.getElementById('livePhaseClock');
  const now = new Date();
  const hour = now.getHours();
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  let phase = 'Evening Lid (Sealed)';
  if (hour >= 6 && hour < 10) phase = 'Dawn Trap • Stay Indoors';
  else if (hour >= 10 && hour < 13) phase = 'Mid-Morning Transition';
  else if (hour >= 13 && hour < 16) phase = 'Inversion Break • Safe Flush';
  else if (hour >= 16 && hour < 18) phase = 'Cooling Subsidence • Seal Up';
  else phase = 'Nocturnal Lid • Filter Sleep';
  if (clockEl) clockEl.innerText = `${timeStr} • ${phase}`;
}

// ===========================================================================
//  INTERACTIVE 24-HOUR INVERSION CHART + HOVER CROSSHAIR TOOLTIP
// ===========================================================================
function handleChartHover(e) {
  const canvas = document.getElementById('inversionChart');
  const tooltip = document.getElementById('chartTooltip');
  const curve = state.inversionData?.hourly_curve;
  if (!canvas || !tooltip || !curve) return;

  const rect = canvas.getBoundingClientRect();
  const padding = { top: 30, right: 44, bottom: 38, left: 52 };
  const chartW = rect.width - padding.left - padding.right;
  const relX = e.clientX - rect.left - padding.left;

  if (relX < -10 || relX > chartW + 10) {
    state.hoverHour = null;
    tooltip.classList.add('hidden');
    drawInversionChart();
    return;
  }

  const clampedRatio = Math.min(1, Math.max(0, relX / chartW));
  const hour = Math.round(clampedRatio * 23);
  state.hoverHour = hour;
  const pt = curve[hour];

  if (pt) {
    const statusBadgeCls = pt.vent_status === 'OPTIMAL_VENT'
      ? 'text-emerald-800 bg-emerald-100 border-emerald-200'
      : pt.vent_status === 'MODERATE_VENT'
      ? 'text-amber-800 bg-amber-100 border-amber-200'
      : 'text-rose-800 bg-rose-100 border-rose-200';

    tooltip.innerHTML = `
      <div class="flex items-center justify-between border-b border-stone-200 pb-1.5 mb-1.5 gap-3">
        <span class="font-mono font-bold text-stone-900">${pt.time_label}</span>
        <span class="font-mono text-[10px] px-1.5 py-0.5 rounded border ${statusBadgeCls}">${pt.vent_status}</span>
      </div>
      <div class="space-y-1 font-mono text-[11px]">
        <div class="flex justify-between"><span class="text-stone-500">PBL Ceiling:</span><span class="text-sky-700 font-bold">${pt.pbl_height_m} m</span></div>
        <div class="flex justify-between"><span class="text-stone-500">Ground PM2.5:</span><span class="text-rose-700 font-bold">${pt.pm25} µg/m³</span></div>
        <div class="flex justify-between"><span class="text-stone-500">Est. AQI:</span><span class="text-amber-700 font-bold">${pt.aqi}</span></div>
      </div>
      <div class="mt-2 pt-1.5 border-t border-stone-200 text-[10px] text-stone-600 leading-snug max-w-[200px]">
        ${escapeHtml(pt.advice)}
      </div>
    `;

    const leftPos = (relX > chartW * 0.62)
      ? Math.max(12, padding.left + relX - 235)
      : Math.min(rect.width - 230, padding.left + relX + 16);

    tooltip.style.left = `${leftPos}px`;
    tooltip.style.top = '16px';
    tooltip.classList.remove('hidden');
  }
  drawInversionChart();
}

function drawInversionChart() {
  const canvas = document.getElementById('inversionChart');
  if (!canvas || !state.inversionData) return;

  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return;

  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  ctx.scale(dpr, dpr);

  const width = rect.width;
  const height = rect.height;
  const padding = { top: 30, right: 44, bottom: 38, left: 52 };
  const chartW = width - padding.left - padding.right;
  const chartH = height - padding.top - padding.bottom;

  ctx.clearRect(0, 0, width, height);

  const curve = state.inversionData.hourly_curve;
  if (!curve || curve.length === 0) return;

  const maxPBL = 1200;
  const maxPM = Math.max(600, ...curve.map(pt => pt.pm25 * 1.1));

  // Safe Window Highlight Zone (Hours 13 to 15.5)
  const xSafeStart = padding.left + (13 / 23) * chartW;
  const xSafeEnd = padding.left + (15.5 / 23) * chartW;
  ctx.fillStyle = 'rgba(16, 185, 129, 0.12)';
  ctx.fillRect(xSafeStart, padding.top, xSafeEnd - xSafeStart, chartH);
  ctx.strokeStyle = 'rgba(5, 150, 105, 0.45)';
  ctx.setLineDash([4, 4]);
  ctx.strokeRect(xSafeStart, padding.top, xSafeEnd - xSafeStart, chartH);
  ctx.setLineDash([]);

  ctx.fillStyle = '#047857';
  ctx.font = 'bold 10px Plus Jakarta Sans, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SAFE FLUSH', xSafeStart + 6, padding.top + 16);

  // Horizontal grid + Left/Right Axis labels
  ctx.strokeStyle = 'rgba(120, 113, 108, 0.16)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = padding.top + (chartH / 4) * i;
    ctx.beginPath();
    ctx.moveTo(padding.left, y);
    ctx.lineTo(width - padding.right, y);
    ctx.stroke();

    const valPM = Math.round(maxPM - (maxPM / 4) * i);
    ctx.fillStyle = '#57534e';
    ctx.font = '10px JetBrains Mono, monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`${valPM}`, padding.left - 8, y + 3);

    const valPBL = Math.round(maxPBL - (maxPBL / 4) * i);
    ctx.fillStyle = '#0369a1';
    ctx.textAlign = 'left';
    ctx.fillText(`${valPBL}m`, width - padding.right + 6, y + 3);
  }

  // PBL Area Fill
  const gradPBL = ctx.createLinearGradient(0, padding.top, 0, height - padding.bottom);
  gradPBL.addColorStop(0, 'rgba(2, 132, 199, 0.22)');
  gradPBL.addColorStop(1, 'rgba(2, 132, 199, 0.02)');
  ctx.fillStyle = gradPBL;
  ctx.beginPath();
  ctx.moveTo(padding.left, height - padding.bottom);
  curve.forEach((pt, idx) => {
    const x = padding.left + (idx / 23) * chartW;
    const y = padding.top + chartH - (pt.pbl_height_m / maxPBL) * chartH;
    ctx.lineTo(x, y);
  });
  ctx.lineTo(padding.left + chartW, height - padding.bottom);
  ctx.closePath();
  ctx.fill();

  // PBL Height Curve
  ctx.beginPath();
  curve.forEach((pt, idx) => {
    const x = padding.left + (idx / 23) * chartW;
    const y = padding.top + chartH - (pt.pbl_height_m / maxPBL) * chartH;
    if (idx === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.strokeStyle = '#0284c7';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Ground PM2.5 Curve
  ctx.beginPath();
  curve.forEach((pt, idx) => {
    const x = padding.left + (idx / 23) * chartW;
    const y = padding.top + chartH - (pt.pm25 / maxPM) * chartH;
    if (idx === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.strokeStyle = '#e11d48';
  ctx.lineWidth = 2.5;
  ctx.shadowColor = 'rgba(225, 29, 72, 0.22)';
  ctx.shadowBlur = 8;
  ctx.stroke();
  ctx.shadowBlur = 0;

  const nowH = (new Date()).getHours() + (new Date()).getMinutes() / 60.0;
  if (state.simHour === null && state.hoverHour === null) {
    const xNow = padding.left + (nowH / 23) * chartW;
    ctx.strokeStyle = '#059669';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(xNow, padding.top);
    ctx.lineTo(xNow, height - padding.bottom);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#059669';
    ctx.beginPath();
    ctx.arc(xNow, padding.top + 4, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = 'bold 9px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('NOW', xNow, padding.top - 6);
  }

  const activeHour = state.hoverHour !== null ? state.hoverHour : state.simHour;
  if (activeHour !== null && curve[activeHour]) {
    const pt = curve[activeHour];
    const xFocus = padding.left + (activeHour / 23) * chartW;
    const yPbl = padding.top + chartH - (pt.pbl_height_m / maxPBL) * chartH;
    const yPm = padding.top + chartH - (pt.pm25 / maxPM) * chartH;

    ctx.strokeStyle = 'rgba(28, 25, 23, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(xFocus, padding.top);
    ctx.lineTo(xFocus, height - padding.bottom);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.arc(xFocus, yPbl, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.arc(xFocus, yPm, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#1c1917';
    ctx.font = 'bold 10px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(pt.time_label, xFocus, padding.top - 6);
  }

  // X-Axis Labels
  ctx.fillStyle = '#57534e';
  ctx.font = '10px JetBrains Mono, monospace';
  ctx.textAlign = 'center';
  for (let h = 0; h < 24; h += 3) {
    const x = padding.left + (h / 23) * chartW;
    ctx.fillText(`${h < 10 ? '0' + h : h}:00`, x, height - padding.bottom + 18);
  }
}

// ===========================================================================
//  GENAI CHAT ASSISTANT
// ===========================================================================
async function handleChatSubmit(e) {
  e.preventDefault();
  const input = document.getElementById('chatInput');
  const message = input.value.trim();
  if (!message) return;

  const chatContainer = document.getElementById('chatMessages');
  chatContainer.innerHTML += `
    <div class="flex items-start justify-end space-x-3">
      <div class="chat-bubble-user font-medium">${escapeHtml(message)}</div>
      <div class="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shrink-0">YOU</div>
    </div>
  `;
  input.value = '';
  chatContainer.scrollTop = chatContainer.scrollHeight;

  const thinkingId = `thinking-${Date.now()}`;
  chatContainer.innerHTML += `
    <div id="${thinkingId}" class="flex items-start space-x-3">
      <div class="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center justify-center font-bold text-xs shrink-0">AI</div>
      <div class="chat-bubble-ai flex items-center gap-3 text-stone-500 text-xs py-2">
        <div class="typing-dots" aria-hidden="true">
          <span class="typing-dot"></span>
          <span class="typing-dot"></span>
          <span class="typing-dot"></span>
        </div>
        <span>Synthesizing inversion &amp; pediatric respiratory telemetry…</span>
      </div>
    </div>
  `;
  chatContainer.scrollTop = chatContainer.scrollHeight;

  try {
    const res = await fetch('/api/assistant/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message,
        city_id: state.currentCityId,
        family_profile: state.familyProfile,
        model: state.currentModel
      })
    });
    const data = await res.json();

    document.getElementById(thinkingId)?.remove();

    const formattedHtml = renderMarkdownToHtml(data.response);
    let cardsHtml = '';
    if (data.action_cards && data.action_cards.length > 0) {
      cardsHtml = `
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-3 pt-3 border-t border-stone-200">
          ${data.action_cards.map(card => `
            <div class="p-2 rounded-lg bg-[#f6f1e6] border border-stone-200 text-xs">
              <div class="font-bold text-emerald-700">${escapeHtml(card.title)}</div>
              <div class="text-[11px] text-stone-600 mt-0.5">${escapeHtml(card.desc)}</div>
            </div>
          `).join('')}
        </div>
      `;
    }

    chatContainer.innerHTML += `
      <div class="flex items-start space-x-3">
        <div class="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center justify-center font-bold text-xs shrink-0">AI</div>
        <div class="chat-bubble-ai space-y-2">
          <div class="flex items-center justify-between text-[11px] text-stone-500 border-b border-stone-200 pb-1 mb-2">
            <span class="font-mono text-emerald-700 font-semibold">${escapeHtml(data.source || 'AeroShield Engine')}</span>
            <span>AQI: ${data.aqi_context} | Vent: ${escapeHtml(data.ventilation_window)}</span>
          </div>
          <div>${formattedHtml}</div>
          ${cardsHtml}
        </div>
      </div>
    `;
    chatContainer.scrollTop = chatContainer.scrollHeight;

  } catch (err) {
    console.error('Chat error:', err);
    document.getElementById(thinkingId)?.remove();
    chatContainer.innerHTML += `
      <div class="chat-bubble-ai text-rose-700 text-xs">
        Connection error communicating with AeroShield Assistant. Please retry.
      </div>
    `;
  }
}

// ===========================================================================
//  TAILORED DAILY ROUTINE + INTERACTIVE PHASE CHECKLIST
// ===========================================================================
async function generateTailoredRoutine() {
  const container = document.getElementById('routineTimeline');
  if (!container) return;

  container.innerHTML = `
    <div class="text-center py-8 text-stone-500 text-sm flex items-center justify-center gap-3">
      <div class="typing-dots"><span class="typing-dot"></span><span class="typing-dot"></span><span class="typing-dot"></span></div>
      Calculating inversion-synchronized routine…
    </div>
  `;

  try {
    const res = await fetch('/api/routine/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        city_id: state.currentCityId,
        family_profile: state.familyProfile
      })
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    renderRoutineData(data);

  } catch (err) {
    console.error('Routine error:', err);
    container.innerHTML = `<div class="text-rose-700 text-xs">Failed to generate routine. Please check backend connection.</div>`;
  }
}

function renderRoutineData(data) {
  const container = document.getElementById('routineTimeline');
  if (!container || !data || !data.routine_blocks) return;

  if (data.key_takeaway) {
    document.getElementById('routineImpactHighlight').innerText = data.key_takeaway;
  }

  const accentPalette = [
    'border-l-rose-500',
    'border-l-amber-500',
    'border-l-emerald-600',
    'border-l-sky-500',
    'border-l-indigo-500'
  ];

  container.innerHTML = data.routine_blocks.map((block, idx) => {
    const isDone = state.routineDone.has(idx);
    const borderLeft = accentPalette[idx % accentPalette.length];
    return `
      <div class="p-4 rounded-xl bg-[#fffcf6] border border-stone-200 border-l-4 ${borderLeft} space-y-3 transition-opacity ${isDone ? 'opacity-70' : ''}">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-200 pb-2.5">
          <div class="flex flex-wrap items-center gap-2">
            <label class="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" class="routine-phase-check rounded accent-emerald-600" data-phase-idx="${idx}" ${isDone ? 'checked' : ''}>
              <span class="font-mono text-xs font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200">${escapeHtml(block.time_range)}</span>
            </label>
            <span class="font-bold text-stone-900 text-sm">${escapeHtml(block.phase)}</span>
          </div>
          <div class="flex flex-wrap items-center gap-2 text-[11px] font-mono">
            <span class="text-stone-500">${escapeHtml(block.inversion_state)}</span>
            <span class="text-amber-700 font-bold">${escapeHtml(block.ambient_pm25_est)}</span>
          </div>
        </div>

        <ul class="space-y-1.5 text-xs text-stone-700 pl-5 list-disc">
          ${block.actions.map(act => `<li>${escapeHtml(act)}</li>`).join('')}
        </ul>

        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-lg bg-[#f4efe4] border border-stone-200 text-[11px]">
          <div class="text-stone-700">
            <span class="font-bold text-emerald-700">Direct Impact:</span> ${escapeHtml(block.impact_explained)}
          </div>
          <button type="button" class="ask-block-btn shrink-0 text-[10px] font-mono px-2 py-1 rounded bg-white hover:bg-emerald-50 text-emerald-700 border border-stone-300 cursor-pointer font-semibold" data-phase="${escapeHtml(block.phase)}">
            Ask AI Details →
          </button>
        </div>
      </div>
    `;
  }).join('');

  container.querySelectorAll('.routine-phase-check').forEach(cb => {
    cb.addEventListener('change', () => {
      const idx = parseInt(cb.getAttribute('data-phase-idx'), 10);
      if (cb.checked) state.routineDone.add(idx);
      else state.routineDone.delete(idx);
      updateRoutineProgressBar(data.routine_blocks.length);
    });
  });

  container.querySelectorAll('.ask-block-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const phaseName = btn.getAttribute('data-phase');
      const chatInput = document.getElementById('chatInput');
      if (chatInput) {
        chatInput.value = `Give my family detailed practical steps for "${phaseName}" in ${state.currentCityData?.name || 'our city'}.`;
        document.getElementById('btn-tab-assistant')?.click();
        document.getElementById('chatForm')?.dispatchEvent(new Event('submit'));
      }
    });
  });

  updateRoutineProgressBar(data.routine_blocks.length);
}

function updateRoutineProgressBar(total = 5) {
  const doneCount = state.routineDone.size;
  const pct = total > 0 ? Math.round((doneCount / total) * 100) : 0;
  const textEl = document.getElementById('routineProgressText');
  const barEl = document.getElementById('routineProgressBar');
  if (textEl) textEl.innerText = `${doneCount} / ${total} Phases`;
  if (barEl) barEl.style.width = `${pct}%`;
}

// ===========================================================================
//  CORSI-ROSENTHAL SIMULATOR + 60-MIN DECAY CURVE + IAQ READINESS
// ===========================================================================
async function updateCadrSimulator() {
  const fanCfm = parseFloat(document.getElementById('inputFanCfm').value);
  const filterCount = parseInt(document.getElementById('inputFilterCount').value, 10);
  const filterType = document.getElementById('inputMerv').value;
  const roomSqft = parseFloat(document.getElementById('inputRoomSqft').value);

  document.getElementById('labelFanCfm').innerText = `${fanCfm} CFM`;
  document.getElementById('labelFilterCount').innerText = `${filterCount} ${filterCount === 1 ? 'Filter' : 'Filters'}`;
  document.getElementById('labelMerv').innerText = filterType;
  document.getElementById('labelRoomSqft').innerText = `${roomSqft} sq ft`;

  const filterLabel = document.getElementById('svgFilterLabel');
  const cfmReadout = document.getElementById('svgCfmReadout');
  const rotor = document.getElementById('svgFanRotor');
  if (filterLabel) filterLabel.textContent = `${filterCount}× ${filterType} ${filterCount === 1 ? 'MOUNT' : 'CUBE'}`;
  if (cfmReadout) cfmReadout.textContent = `${fanCfm} CFM FAN`;
  if (rotor) {
    const speedSec = Math.max(0.25, 2.2 - (fanCfm / 1200) * 1.85).toFixed(2);
    rotor.style.setProperty('--fan-speed', `${speedSec}s`);
  }

  try {
    const res = await fetch('/api/iaq/cadr-calculate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fan_cfm: fanCfm,
        num_filters: filterCount,
        filter_type: filterType,
        room_sqft: roomSqft,
        ceiling_height_ft: 9.0
      })
    });
    const d = await res.json();
    applyCadrResult(d);
  } catch (err) {
    console.error('CADR error:', err);
  }
}

function applyCadrResult(d) {
  if (!d) return;
  const hasShroud = document.getElementById('toggleShroudCheck')?.checked ?? true;
  const finalCadr = hasShroud ? Math.round(d.cadr_cfm * 1.18 * 10) / 10 : d.cadr_cfm;
  const finalAch = hasShroud ? Math.round(d.ach_purifier * 1.18 * 10) / 10 : d.ach_purifier;
  const finalTime = hasShroud ? Math.round((d.time_to_80_reduction_min / 1.18) * 10) / 10 : d.time_to_80_reduction_min;

  document.getElementById('resCadr').innerText = `${finalCadr} CFM`;
  document.getElementById('resCadrM3').innerText = `${Math.round(finalCadr * 1.699)} m³/h`;
  document.getElementById('resAch').innerText = `${finalAch} ACH`;
  document.getElementById('resTimeClean').innerText = `${finalTime} min`;
  document.getElementById('resSavings').innerText = `$${d.savings_usd}`;

  setGaugeBar('gaugeCADR', (finalCadr / 1100) * 100);
  setGaugeBar('gaugeACH', (finalAch / 18) * 100);
  setGaugeBar('gaugeTime', Math.max(5, 100 - (finalTime / 45) * 100));
  setGaugeBar('gaugeSavings', (parseFloat(d.savings_usd) / 320) * 100);

  drawRoomDecayChart(finalAch);
}

function drawRoomDecayChart(achPurifier) {
  const canvas = document.getElementById('cadrDecayCanvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return;

  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  ctx.scale(dpr, dpr);

  const width = rect.width;
  const height = rect.height;
  const pad = { top: 14, right: 16, bottom: 26, left: 42 };
  const cw = width - pad.left - pad.right;
  const ch = height - pad.top - pad.bottom;

  ctx.clearRect(0, 0, width, height);

  const outdoorPm = state.currentCityData ? state.currentCityData.pm25 : 380.5;
  const initialIndoor = Math.max(60, Math.round(outdoorPm * 0.65));
  const infiltrationAch = 0.35;
  const penetration = 0.7;
  const steadyC = (infiltrationAch * penetration * outdoorPm) / (infiltrationAch + achPurifier);

  // Subtle horizontal grid
  ctx.strokeStyle = 'rgba(120, 113, 108, 0.14)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 2; i++) {
    const gy = pad.top + (ch / 2) * i;
    ctx.beginPath();
    ctx.moveTo(pad.left, gy);
    ctx.lineTo(width - pad.right, gy);
    ctx.stroke();
  }

  // WHO threshold line
  const yWho = pad.top + ch - (15 / initialIndoor) * ch;
  ctx.strokeStyle = 'rgba(5, 150, 105, 0.55)';
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(pad.left, yWho);
  ctx.lineTo(width - pad.right, yWho);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#047857';
  ctx.font = 'bold 9px JetBrains Mono, monospace';
  ctx.textAlign = 'right';
  ctx.fillText('WHO 15 µg/m³', width - pad.right - 2, yWho - 4);

  // Baseline unfiltered curve
  ctx.strokeStyle = 'rgba(225, 29, 72, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let m = 0; m <= 60; m += 2) {
    const x = pad.left + (m / 60) * cw;
    const cNoPurifier = initialIndoor * Math.exp(-0.08 * (m / 60)) + (outdoorPm * 0.65) * (1 - Math.exp(-0.08 * (m / 60)));
    const y = pad.top + ch - Math.min(1, cNoPurifier / initialIndoor) * ch;
    if (m === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Active Corsi-Rosenthal decay curve
  ctx.strokeStyle = '#0284c7';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  let minUnderSafe = null;
  for (let m = 0; m <= 60; m += 1) {
    const tHr = m / 60.0;
    const k = infiltrationAch + achPurifier;
    const c = steadyC + (initialIndoor - steadyC) * Math.exp(-k * tHr);
    if (minUnderSafe === null && c <= Math.max(15, steadyC + 3)) minUnderSafe = m;
    const x = pad.left + (m / 60) * cw;
    const y = pad.top + ch - Math.min(1, c / initialIndoor) * ch;
    if (m === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Axes labels
  ctx.fillStyle = '#57534e';
  ctx.font = '9px JetBrains Mono, monospace';
  ctx.textAlign = 'right';
  ctx.fillText(`${initialIndoor}`, pad.left - 6, pad.top + 8);
  ctx.fillText('0', pad.left - 6, pad.top + ch + 3);
  ctx.textAlign = 'center';
  [0, 15, 30, 45, 60].forEach(m => {
    ctx.fillText(`${m}m`, pad.left + (m / 60) * cw, height - 6);
  });

  const decayLabel = document.getElementById('decayEndLabel');
  if (decayLabel) {
    const endSteady = Math.round(steadyC);
    decayLabel.innerText = endSteady <= 18
      ? `Reaches WHO Safe Air (~${endSteady} µg/m³) within ${minUnderSafe || 25} min`
      : `Drops from ${initialIndoor} → ${endSteady} µg/m³ equilibrium`;
  }
}

function updateIaqReadiness() {
  const checks = Array.from(document.querySelectorAll('.iaq-hack-check'));
  const active = checks.filter(c => c.checked).length;
  const pct = checks.length > 0 ? Math.round((active / checks.length) * 100) : 0;
  const scoreEl = document.getElementById('iaqReadinessScore');
  const barEl = document.getElementById('iaqReadinessBar');
  if (scoreEl) scoreEl.innerText = `${active}/${checks.length} Active`;
  if (barEl) barEl.style.width = `${Math.max(4, pct)}%`;
}

function setGaugeBar(id, pct) {
  const el = document.getElementById(id);
  if (el) el.style.width = `${Math.min(100, Math.max(2, pct))}%`;
}

// ===========================================================================
//  DIRECT IMPACT LEDGER
// ===========================================================================
async function updateImpactLedger(animated = false) {
  const habitPurifier = document.getElementById('impactHabitPurifier').checked;
  const habitN95 = document.getElementById('impactHabitN95').checked;
  const habitCleanHeat = document.getElementById('impactHabitCleanHeat').checked;
  const habitTransit = document.getElementById('impactHabitTransit').checked;

  const indoorMitigated = habitPurifier ? 22.0 : 160.0;
  const commuteMitigated = habitN95 ? 35.0 : 380.0;

  try {
    const res = await fetch('/api/impact/calculate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        city_id: state.currentCityId,
        indoor_mitigated_pm25: indoorMitigated,
        commute_mitigated_pm25: commuteMitigated,
        switched_to_clean_heat: habitCleanHeat,
        opted_for_low_emission_transit: habitTransit,
        demographics: {
          adult: state.familyProfile.adults,
          child: state.familyProfile.children,
          elderly: state.familyProfile.elderly,
          infant: state.familyProfile.infants
        }
      })
    });
    const d = await res.json();
    applyImpactResult(d, animated);
  } catch (err) {
    console.error('Impact calculation error:', err);
  }
}

function applyImpactResult(d, animated = false) {
  if (!d) return;
  const fields = [
    { id: 'impactCigsDay', val: String(d.cigarettes_avoided_family_day) },
    { id: 'impactCigsSeason', val: `≈ ${d.cigarettes_avoided_winter_season_family.toLocaleString()} across winter season` },
    { id: 'impactSootMg', val: `${d.inhaled_pm25_mass_avoided_mg_day} mg` },
    { id: 'impactCo2Kg', val: `${d.co2_avoided_kg_day} kg` },
    { id: 'impactCo2Season', val: `≈ ${d.co2_avoided_winter_kg} kg CO2e in 90 days` },
    { id: 'impactRiskScore', val: `${d.risk_reduction_points}%` }
  ];

  fields.forEach(({ id, val }) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (animated) {
      animateCountUp(el, val, 500);
      const card = el.closest('.metric-card');
      if (card) {
        card.classList.remove('metric-flash');
        void card.offsetWidth;
        card.classList.add('metric-flash');
      }
    } else {
      el.innerText = val;
    }
  });

  document.getElementById('impactBaselineUg').innerText = `${d.baseline_daily_exposure_ug_m3} µg/m³`;
  document.getElementById('impactMitigatedUg').innerText = `${d.mitigated_daily_exposure_ug_m3} µg/m³`;
  document.getElementById('impactReductionPct').innerText = `-${d.exposure_reduction_pct}% Exposure`;

  const maxUg = Math.max(50, d.baseline_daily_exposure_ug_m3 * 1.1);
  setGaugeBar('barBaselineUg', (d.baseline_daily_exposure_ug_m3 / maxUg) * 100);
  setGaugeBar('barMitigatedUg', (d.mitigated_daily_exposure_ug_m3 / maxUg) * 100);
}

// ===========================================================================
//  COMMUNITY ACTION GRID
// ===========================================================================
function renderCommunityGrid(data, isNew = false) {
  const sheltersContainer = document.getElementById('sheltersList');
  const reportsContainer = document.getElementById('reportsList');

  if (data.collective_stats) {
    const cs = data.collective_stats;
    document.getElementById('statHouseholds').innerText = cs.neighborhood_households_pledged.toLocaleString();
    document.getElementById('statAvoidedKg').innerText = `${cs.collective_pm25_avoided_kg} kg`;
    document.getElementById('statResolved').innerText = cs.illegal_burning_reports_resolved;
  }

  if (sheltersContainer && data.shelters) {
    sheltersContainer.innerHTML = data.shelters.map(s => `
      <div class="p-3.5 rounded-xl bg-[#fffcf6] border border-stone-200 space-y-2 hover:border-emerald-400 transition-colors">
        <div class="flex items-center justify-between gap-2">
          <div class="font-bold text-stone-900 text-xs">${escapeHtml(s.name)}</div>
          <span class="text-[10px] font-mono text-emerald-800 bg-emerald-100 border border-emerald-200 px-2 py-0.5 rounded shrink-0 font-semibold">
            PM2.5: ${escapeHtml(s.verified_indoor_pm25)}
          </span>
        </div>
        <div class="text-[11px] text-stone-600">${escapeHtml(s.address)} • ${escapeHtml(s.status)} • Capacity: ${escapeHtml(s.capacity)}</div>
        <div class="flex flex-wrap gap-1.5 pt-1">
          ${s.features.map(f => `
            <span class="text-[10px] bg-[#f3ede0] border border-stone-200 text-stone-700 px-2 py-0.5 rounded">✓ ${escapeHtml(f)}</span>
          `).join('')}
        </div>
      </div>
    `).join('');
  }

  if (reportsContainer && data.reports) {
    reportsContainer.innerHTML = data.reports.map((r, idx) => `
      <div class="p-2.5 rounded-lg bg-[#fffcf6] border border-stone-200 flex items-start justify-between gap-2 text-xs ${isNew && idx === 0 ? 'feed-new' : ''}">
        <div>
          <div class="font-semibold text-rose-700">${escapeHtml(r.type)}</div>
          <div class="text-stone-600 text-[11px]">${escapeHtml(r.location)} • ${escapeHtml(r.timestamp)}</div>
          <div class="text-emerald-700 text-[10px] mt-0.5 font-medium">Status: ${escapeHtml(r.status)}</div>
        </div>
        <button type="button" class="upvote-report-btn shrink-0 text-[10px] font-mono text-stone-700 hover:text-emerald-800 bg-[#f5f0e5] hover:bg-emerald-100 border border-stone-300 px-2 py-1 rounded transition-colors cursor-pointer font-semibold" data-report-id="${escapeHtml(r.id)}">
          ▲ ${r.upvotes}
        </button>
      </div>
    `).join('');

    reportsContainer.querySelectorAll('.upvote-report-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const repId = btn.getAttribute('data-report-id');
        try {
          const res = await fetch(`/api/community/upvote/${encodeURIComponent(repId)}`, { method: 'POST' });
          const d = await res.json();
          if (d.success) {
            btn.innerText = `▲ ${d.upvotes}`;
            btn.classList.add('border-emerald-400', 'text-emerald-800', 'bg-emerald-50');
            showToast('Smog alert verified and escalated!', 'emerald');
          }
        } catch (err) {
          console.error('Upvote error:', err);
        }
      });
    });
  }
}

async function handleCommunityReport(e) {
  e.preventDefault();
  const type = document.getElementById('reportType').value;
  const location = document.getElementById('reportLocation').value.trim();
  const desc = document.getElementById('reportDesc').value.trim();
  if (!location) return;

  try {
    const res = await fetch('/api/community/report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        report_type: type,
        location: location,
        city_id: state.currentCityId,
        description: desc
      })
    });
    const d = await res.json();
    if (d.success) {
      showToast('Alert dispatched to Ward Control & Flying Squad!', 'emerald');
      document.getElementById('reportLocation').value = '';
      document.getElementById('reportDesc').value = '';
      const commRes = await fetch(`/api/community/actions?city_id=${state.currentCityId}`).then(r => r.json());
      renderCommunityGrid(commRes, true);
    }
  } catch (err) {
    console.error('Report error:', err);
  }
}

async function handleCommunityPledge() {
  const btn = document.getElementById('pledgeBtn');
  try {
    const res = await fetch('/api/community/pledge', { method: 'POST' });
    const d = await res.json();
    if (d.success && d.collective_stats) {
      document.getElementById('statHouseholds').innerText = d.collective_stats.neighborhood_households_pledged.toLocaleString();
      document.getElementById('statAvoidedKg').innerText = `${d.collective_stats.collective_pm25_avoided_kg} kg`;
      showToast('Thank you! Your family pledge has been added to the neighborhood shield.', 'emerald');
      if (btn) {
        btn.innerText = '✅ Clean Air Household Pledged';
        btn.disabled = true;
        btn.classList.add('opacity-75');
      }
    }
  } catch (err) {
    console.error('Pledge error:', err);
  }
}

// ===========================================================================
//  SETTINGS, PROFILE & SAFE MARKDOWN HELPERS
// ===========================================================================
async function updateModelConfig(modelName) {
  try {
    const res = await fetch('/api/config/model', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: modelName })
    });
    const d = await res.json();
    document.getElementById('engineBadge').innerText = d.label;
    document.getElementById('chatEngineLabel').innerText = `[${d.label}]`;
    showToast(`Switched AI engine to ${d.label}`, 'cyan');
  } catch (err) {
    console.error('Model switch error:', err);
  }
}

function updateProfileFromInputs() {
  state.familyProfile.children = parseInt(document.getElementById('famChildren').value, 10) || 0;
  state.familyProfile.elderly = parseInt(document.getElementById('famElderly').value, 10) || 0;
  state.familyProfile.adults = parseInt(document.getElementById('famAdults').value, 10) || 2;
  state.familyProfile.infants = parseInt(document.getElementById('famInfants').value, 10) || 0;
  state.familyProfile.has_asthma_respiratory = document.getElementById('famAsthma').checked;
  state.familyProfile.work_mode = document.getElementById('famWorkMode').value;
  state.familyProfile.heating_source = document.getElementById('famHeating').value;

  const badge = document.getElementById('householdRiskBadge');
  if (badge) {
    const highRisk = state.familyProfile.children > 0 || state.familyProfile.elderly > 0 || state.familyProfile.infants > 0 || state.familyProfile.has_asthma_respiratory;
    badge.innerText = highRisk ? 'High Priority' : 'Standard Shield';
    badge.className = highRisk
      ? 'text-[10px] font-mono px-2 py-0.5 rounded bg-rose-100 text-rose-800 border border-rose-200 shrink-0'
      : 'text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200 shrink-0';
  }
}

function renderMarkdownToHtml(md) {
  if (!md) return '';
  const safe = escapeHtml(md);
  const lines = safe.split('\n');
  let html = '';
  let inUl = false;
  let inOl = false;

  const closeLists = () => {
    if (inUl) { html += '</ul>'; inUl = false; }
    if (inOl) { html += '</ol>'; inOl = false; }
  };

  const inlineFmt = (txt) => txt
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/`(.*?)`/g, '<code>$1</code>');

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    if (!line.trim()) {
      closeLists();
      continue;
    }
    if (line.startsWith('### ')) {
      closeLists();
      html += `<h3>${inlineFmt(line.slice(4))}</h3>`;
    } else if (line.startsWith('#### ')) {
      closeLists();
      html += `<h4>${inlineFmt(line.slice(5))}</h4>`;
    } else if (/^[-*]\s+/.test(line.trim())) {
      if (inOl) { html += '</ol>'; inOl = false; }
      if (!inUl) { html += '<ul>'; inUl = true; }
      html += `<li>${inlineFmt(line.trim().replace(/^[-*]\s+/, ''))}</li>`;
    } else if (/^\d+\.\s+/.test(line.trim())) {
      if (inUl) { html += '</ul>'; inUl = false; }
      if (!inOl) { html += '<ol>'; inOl = true; }
      html += `<li>${inlineFmt(line.trim().replace(/^\d+\.\s+/, ''))}</li>`;
    } else {
      closeLists();
      html += `<p>${inlineFmt(line)}</p>`;
    }
  }
  closeLists();
  return html;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
