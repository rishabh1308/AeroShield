/**
 * AeroShield AI - Frontend Application Controller
 * Handles real-time inversion canvas drawing, GenAI chat streaming,
 * dynamic routine rendering, Corsi-Rosenthal CADR simulator, and direct impact ledger.
 */

// Global State
const state = {
  currentCityId: 'delhi_ncr',
  currentModel: 'gemini-2.5-pro',
  currentCityData: null,
  inversionData: null,
  activeEngine: 'Gemini 2.5 Pro (Flagship)',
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

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
  setupTabs();
  setupEventListeners();
  loadInitialData();

  // Check URL hash for tab navigation
  if (window.location.hash) {
    const tabName = window.location.hash.replace('#', '');
    const tabBtn = document.querySelector(`[data-tab="${tabName}"]`);
    if (tabBtn) {
      setTimeout(() => {
        tabBtn.click();
        if (tabName === 'tab-assistant') {
          populateSampleChat();
        }
      }, 250);
    }
  }
});

function populateSampleChat() {
  const container = document.getElementById('chatMessages');
  if (!container) return;
  container.innerHTML += `
    <div class="flex items-start justify-end space-x-3">
      <div class="chat-bubble-user font-medium">My 6-year-old has mild asthma. How do I navigate today's AQI 435 smog and when can we ventilate?</div>
      <div class="w-8 h-8 rounded-lg bg-emerald-500 text-white flex items-center justify-center font-bold text-xs shrink-0">YOU</div>
    </div>
    <div class="flex items-start space-x-3">
      <div class="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-xs shrink-0">AI</div>
      <div class="chat-bubble-ai space-y-2">
        <div class="flex items-center justify-between text-[11px] text-slate-400 border-b border-slate-700/50 pb-1 mb-2">
          <span class="font-mono text-emerald-400 font-semibold">Gemini 2.5 Flash + AeroShield Environmental Engine</span>
          <span>AQI: 435 | Vent: 13:30 – 15:30</span>
        </div>
        <p><strong>🚨 Pediatric Asthma Alert for Delhi NCR:</strong> Today's shallow boundary layer (135m) traps high diesel soot and ammonium sulfate salts near ground level.</p>
        <p><strong>1. Immediate Actions:</strong> Keep windows sealed until 13:30. Run your Corsi-Rosenthal Box or HEPA unit in the child's bedroom to maintain indoor PM2.5 below 25 µg/m³.</p>
        <p><strong>2. Safe Flush Pulse:</strong> Open opposing windows for <em>exactly 15 minutes</em> between 13:30 and 15:30 when solar heating lifts the inversion lid, then reseal.</p>
        <p><strong>3. Direct Impact:</strong> Preventing outdoor exposure this morning spares your child's lungs approximately <strong>17.3 cigarette equivalents</strong> of toxic particulate trauma today.</p>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-3 pt-3 border-t border-slate-700/60">
          <div class="p-2 rounded-lg bg-slate-900 border border-slate-700 text-xs">
            <div class="font-bold text-emerald-400">Safe Vent: 13:30-15:30</div>
            <div class="text-[11px] text-slate-300 mt-0.5">15-min air exchange window</div>
          </div>
          <div class="p-2 rounded-lg bg-slate-900 border border-slate-700 text-xs">
            <div class="font-bold text-emerald-400">Saline Nasal Rinse</div>
            <div class="text-[11px] text-slate-300 mt-0.5">Clear trapped upper soot</div>
          </div>
          <div class="p-2 rounded-lg bg-slate-900 border border-slate-700 text-xs">
            <div class="font-bold text-emerald-400">Bedroom Sanctuary</div>
            <div class="text-[11px] text-slate-300 mt-0.5">Keep indoor PM2.5 < 25 µg/m³</div>
          </div>
        </div>
      </div>
    </div>
  `;
}

// Setup Navigation Tabs
function setupTabs() {
  const tabs = document.querySelectorAll('.nav-tab');
  const panes = document.querySelectorAll('.tab-pane');

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      panes.forEach(p => p.classList.add('hidden'));

      tab.classList.add('active');
      const targetId = tab.getAttribute('data-tab');
      const targetPane = document.getElementById(targetId);
      if (targetPane) {
        targetPane.classList.remove('hidden');
      }

      // Redraw canvas if navigating to overview tab
      if (targetId === 'tab-overview' && state.inversionData) {
        setTimeout(drawInversionChart, 50);
      }
    });
  });
}

// Setup Event Listeners
function setupEventListeners() {
  // City Selector Change
  const citySelect = document.getElementById('citySelect');
  if (citySelect) {
    citySelect.addEventListener('change', (e) => {
      state.currentCityId = e.target.value;
      refreshCityData();
    });
  }

  // Model Selector Change
  const modelSelect = document.getElementById('modelSelect');
  const modalModelSelect = document.getElementById('modalModelSelect');
  if (modelSelect) {
    modelSelect.addEventListener('change', async (e) => {
      state.currentModel = e.target.value;
      if (modalModelSelect) modalModelSelect.value = state.currentModel;
      await updateModelConfig(state.currentModel);
    });
  }
  if (modalModelSelect) {
    modalModelSelect.addEventListener('change', async (e) => {
      state.currentModel = e.target.value;
      if (modelSelect) modelSelect.value = state.currentModel;
      await updateModelConfig(state.currentModel);
    });
  }

  // Settings Modal Controls
  const openSettingsBtn = document.getElementById('openSettingsBtn');
  const closeSettingsBtn = document.getElementById('closeSettingsBtn');
  const settingsModal = document.getElementById('settingsModal');
  const saveApiKeyBtn = document.getElementById('saveApiKeyBtn');

  if (openSettingsBtn && settingsModal) {
    openSettingsBtn.addEventListener('click', () => settingsModal.classList.remove('hidden'));
  }
  if (closeSettingsBtn && settingsModal) {
    closeSettingsBtn.addEventListener('click', () => settingsModal.classList.add('hidden'));
  }
  if (saveApiKeyBtn) {
    saveApiKeyBtn.addEventListener('click', handleSaveApiKey);
  }

  // Chat Form Submission
  const chatForm = document.getElementById('chatForm');
  if (chatForm) {
    chatForm.addEventListener('submit', handleChatSubmit);
  }

  // Quick Inquiries Chips
  document.querySelectorAll('.quick-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      const prompt = chip.getAttribute('data-prompt');
      const chatInput = document.getElementById('chatInput');
      if (chatInput) {
        chatInput.value = prompt;
        // Switch to assistant tab if not already on it
        const assistantTab = document.querySelector('[data-tab="tab-assistant"]');
        if (assistantTab) assistantTab.click();
        chatForm.dispatchEvent(new Event('submit'));
      }
    });
  });

  // Clear Chat History
  const clearChatBtn = document.getElementById('clearChatBtn');
  if (clearChatBtn) {
    clearChatBtn.addEventListener('click', () => {
      const chatMessages = document.getElementById('chatMessages');
      chatMessages.innerHTML = `
        <div class="flex items-start space-x-3">
          <div class="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-xs shrink-0">AI</div>
          <div class="chat-bubble-ai space-y-2">
            <p class="font-medium text-slate-200">History cleared. How can I help shield your family today?</p>
          </div>
        </div>
      `;
    });
  }

  // Profile Save
  const saveProfileBtn = document.getElementById('saveProfileBtn');
  if (saveProfileBtn) {
    saveProfileBtn.addEventListener('click', () => {
      updateProfileFromInputs();
      alert('Family Vulnerability Profile updated! GenAI will now customize its advice for your household.');
      generateTailoredRoutine();
    });
  }

  // Generate Routine Button
  const generateRoutineBtn = document.getElementById('generateRoutineBtn');
  if (generateRoutineBtn) {
    generateRoutineBtn.addEventListener('click', generateTailoredRoutine);
  }

  // Corsi-Rosenthal Simulator Controls
  ['inputFanCfm', 'inputFilterCount', 'inputMerv', 'inputRoomSqft'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', updateCadrSimulator);
    }
  });

  // Direct Impact Checkboxes
  ['impactHabitPurifier', 'impactHabitN95', 'impactHabitCleanHeat', 'impactHabitTransit'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('change', updateImpactLedger);
    }
  });

  // Community Report Form
  const commForm = document.getElementById('communityReportForm');
  if (commForm) {
    commForm.addEventListener('submit', handleCommunityReport);
  }

  // Shroud Toggle
  const shroudCheck = document.getElementById('toggleShroudCheck');
  if (shroudCheck) {
    shroudCheck.addEventListener('change', (e) => {
      const shroudEl = document.getElementById('shroudGraphic');
      if (shroudEl) {
        shroudEl.style.display = e.target.checked ? 'block' : 'none';
      }
      updateCadrSimulator();
    });
  }

  // Certificate Modal Controls
  const openCertBtn = document.getElementById('openCertBtn');
  const closeCertBtn = document.getElementById('closeCertBtn');
  const certModal = document.getElementById('certModal');
  if (openCertBtn && certModal) {
    openCertBtn.addEventListener('click', () => {
      const cigsVal = document.getElementById('impactCigsSeason').innerText.replace('≈ ', '');
      const sootVal = document.getElementById('impactSootMg').innerText;
      const co2Val = document.getElementById('impactCo2Season').innerText.replace('≈ ', '');
      document.getElementById('certCigs').innerText = cigsVal;
      document.getElementById('certSoot').innerText = sootVal;
      document.getElementById('certCo2').innerText = co2Val;
      certModal.classList.remove('hidden');
    });
  }
  if (closeCertBtn && certModal) {
    closeCertBtn.addEventListener('click', () => certModal.classList.add('hidden'));
  }

  // Window resize chart re-render
  window.addEventListener('resize', () => {
    if (state.inversionData) drawInversionChart();
  });
}

// Initial Data Load
async function loadInitialData() {
  try {
    const [statusRes, currentAqiRes, inversionRes, communityRes] = await Promise.all([
      fetch('/api/status').then(r => r.json()),
      fetch(`/api/aqi/current?city_id=${state.currentCityId}`).then(r => r.json()),
      fetch(`/api/aqi/inversion?city_id=${state.currentCityId}`).then(r => r.json()),
      fetch(`/api/community/actions?city_id=${state.currentCityId}`).then(r => r.json())
    ]);

    // Update status badge & model
    if (statusRes.active_model) {
      state.currentModel = statusRes.active_model;
      const mSel = document.getElementById('modelSelect');
      const modalMSel = document.getElementById('modalModelSelect');
      if (mSel) mSel.value = state.currentModel;
      if (modalMSel) modalMSel.value = state.currentModel;
    }
    if (statusRes.active_engine) {
      document.getElementById('engineBadge').innerText = statusRes.active_engine;
      document.getElementById('chatEngineLabel').innerText = `[${statusRes.active_engine}]`;
    }

    state.currentCityData = currentAqiRes;
    state.inversionData = inversionRes;

    updateOverviewUI(currentAqiRes, inversionRes);
    drawInversionChart();
    generateTailoredRoutine();
    updateCadrSimulator();
    updateImpactLedger();
    renderCommunityGrid(communityRes);

  } catch (err) {
    console.error('Initial data load error:', err);
  }
}

// Refresh Data on City Switch
async function refreshCityData() {
  try {
    const [currentAqiRes, inversionRes, communityRes] = await Promise.all([
      fetch(`/api/aqi/current?city_id=${state.currentCityId}`).then(r => r.json()),
      fetch(`/api/aqi/inversion?city_id=${state.currentCityId}`).then(r => r.json()),
      fetch(`/api/community/actions?city_id=${state.currentCityId}`).then(r => r.json())
    ]);

    state.currentCityData = currentAqiRes;
    state.inversionData = inversionRes;

    updateOverviewUI(currentAqiRes, inversionRes);
    drawInversionChart();
    generateTailoredRoutine();
    updateImpactLedger();
    renderCommunityGrid(communityRes);

  } catch (err) {
    console.error('City refresh error:', err);
  }
}

// Update Top Overview Cards & Radial Gauge
function updateOverviewUI(city, inversion) {
  document.getElementById('currentCityHeading').innerText = city.name;
  document.getElementById('aqiValue').innerText = city.baseline_aqi;
  document.getElementById('pm25Value').innerText = city.pm25;
  document.getElementById('pm10Value').innerText = city.pm10;
  document.getElementById('weatherDisplay').innerText = `${city.temp}°C`;
  document.getElementById('windDisplay').innerText = `Wind: ${city.wind_speed} km/h • RH: ${city.humidity}%`;
  document.getElementById('safeWindowDisplay').innerText = `${city.safe_ventilation_window} (Optimal 15-min air exchange)`;
  document.getElementById('inversionBadge').innerText = `${city.inversion_severity} Trap`;

  // Update Radial Gauge Arc (0 to 500 AQI scale)
  const aqi = Math.min(500, Math.max(0, city.baseline_aqi));
  const maxDash = 320;
  const strokeOffset = maxDash - (aqi / 500.0) * 240;
  const arc = document.getElementById('aqiGaugeArc');
  const catBadge = document.getElementById('aqiCategoryBadge');
  if (arc) {
    arc.style.strokeDashoffset = strokeOffset;
    if (aqi <= 50) {
      arc.style.stroke = '#10b981';
      if (catBadge) { catBadge.innerText = 'GOOD'; catBadge.className = 'text-[10px] font-bold uppercase tracking-wider text-emerald-400 mt-0.5'; }
    } else if (aqi <= 100) {
      arc.style.stroke = '#06b6d4';
      if (catBadge) { catBadge.innerText = 'MODERATE'; catBadge.className = 'text-[10px] font-bold uppercase tracking-wider text-cyan-400 mt-0.5'; }
    } else if (aqi <= 200) {
      arc.style.stroke = '#f59e0b';
      if (catBadge) { catBadge.innerText = 'UNHEALTHY'; catBadge.className = 'text-[10px] font-bold uppercase tracking-wider text-amber-400 mt-0.5'; }
    } else {
      arc.style.stroke = '#f43f5e';
      if (catBadge) { catBadge.innerText = 'HAZARDOUS'; catBadge.className = 'text-[10px] font-bold uppercase tracking-wider text-rose-400 mt-0.5'; }
    }
  }

  // Berkeley Earth cigarettes equiv formula: 22 ug/m3 PM2.5 = 1 cigarette
  const cigs = (city.pm25 / 22.0).toFixed(1);
  document.getElementById('cigEquivValue').innerText = `≈ ${cigs} cigs/day`;

  // Live Phase Clock update
  const clockEl = document.getElementById('livePhaseClock');
  const now = new Date();
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  if (clockEl) {
    clockEl.innerText = `${timeStr} • Inversion Break (Safe Flush Window)`;
  }
}

// Draw 24-Hour Diurnal Boundary Layer & Smog Dispersion Canvas Chart
function drawInversionChart() {
  const canvas = document.getElementById('inversionChart');
  if (!canvas || !state.inversionData) return;

  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();

  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  ctx.scale(dpr, dpr);

  const width = rect.width;
  const height = rect.height;
  const padding = { top: 30, right: 40, bottom: 40, left: 55 };
  const chartW = width - padding.left - padding.right;
  const chartH = height - padding.top - padding.bottom;

  ctx.clearRect(0, 0, width, height);

  const curve = state.inversionData.hourly_curve;
  if (!curve || curve.length === 0) return;

  // Max bounds
  const maxPBL = 1200; // meters
  const maxPM = 600;  // ug/m3

  // Draw Safe Window Highlight Zone (Hours 13 to 15.5)
  const xSafeStart = padding.left + (13 / 23) * chartW;
  const xSafeEnd = padding.left + (15.5 / 23) * chartW;
  ctx.fillStyle = 'rgba(16, 185, 129, 0.12)';
  ctx.fillRect(xSafeStart, padding.top, xSafeEnd - xSafeStart, chartH);
  ctx.strokeStyle = 'rgba(16, 185, 129, 0.4)';
  ctx.setLineDash([4, 4]);
  ctx.strokeRect(xSafeStart, padding.top, xSafeEnd - xSafeStart, chartH);
  ctx.setLineDash([]);

  // Safe Window Annotation
  ctx.fillStyle = '#34d399';
  ctx.font = 'bold 11px Plus Jakarta Sans, sans-serif';
  ctx.fillText('SAFE FLUSH WINDOW', xSafeStart + 8, padding.top + 20);

  // Grid lines
  ctx.strokeStyle = 'rgba(51, 65, 85, 0.4)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const y = padding.top + (chartH / 4) * i;
    ctx.beginPath();
    ctx.moveTo(padding.left, y);
    ctx.lineTo(width - padding.right, y);
    ctx.stroke();

    // Left Y Axis: PM2.5 (ug/m3)
    const valPM = Math.round(maxPM - (maxPM / 4) * i);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px JetBrains Mono, monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`${valPM}`, padding.left - 8, y + 3);

    // Right Y Axis: PBL Height (m)
    const valPBL = Math.round(maxPBL - (maxPBL / 4) * i);
    ctx.fillStyle = '#38bdf8';
    ctx.textAlign = 'left';
    ctx.fillText(`${valPBL}m`, width - padding.right + 8, y + 3);
  }

  // Draw PBL Height Area Gradient Fill (Cyan)
  const gradPBL = ctx.createLinearGradient(0, padding.top, 0, height - padding.bottom);
  gradPBL.addColorStop(0, 'rgba(6, 182, 212, 0.22)');
  gradPBL.addColorStop(1, 'rgba(6, 182, 212, 0.01)');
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

  // Draw PBL Height Line (Cyan)
  ctx.beginPath();
  curve.forEach((pt, idx) => {
    const x = padding.left + (idx / 23) * chartW;
    const y = padding.top + chartH - (pt.pbl_height_m / maxPBL) * chartH;
    if (idx === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.strokeStyle = '#06b6d4';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Draw Ground PM2.5 Line (Rose / Amber with glow)
  ctx.beginPath();
  curve.forEach((pt, idx) => {
    const x = padding.left + (idx / 23) * chartW;
    const y = padding.top + chartH - (pt.pm25 / maxPM) * chartH;
    if (idx === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.strokeStyle = '#f43f5e';
  ctx.lineWidth = 2.5;
  ctx.shadowColor = 'rgba(244, 63, 94, 0.6)';
  ctx.shadowBlur = 10;
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Draw Glowing Vertical Indicator for Current Hour (NOW)
  const nowH = (new Date()).getHours() + (new Date()).getMinutes() / 60.0;
  if (nowH >= 0 && nowH <= 23) {
    const xNow = padding.left + (nowH / 23) * chartW;
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(xNow, padding.top);
    ctx.lineTo(xNow, height - padding.bottom);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#10b981';
    ctx.beginPath();
    ctx.arc(xNow, padding.top + 4, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = 'bold 9px JetBrains Mono, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('NOW', xNow, padding.top - 4);
  }

  // X-Axis Hour Labels
  ctx.fillStyle = '#64748b';
  ctx.font = '10px JetBrains Mono, monospace';
  ctx.textAlign = 'center';
  for (let h = 0; h < 24; h += 3) {
    const x = padding.left + (h / 23) * chartW;
    ctx.fillText(`${h < 10 ? '0' + h : h}:00`, x, height - padding.bottom + 18);
  }
}

// Handle Conversational Chat Form Submit
async function handleChatSubmit(e) {
  e.preventDefault();
  const input = document.getElementById('chatInput');
  const message = input.value.trim();
  if (!message) return;

  const chatContainer = document.getElementById('chatMessages');

  // Append User Bubble
  chatContainer.innerHTML += `
    <div class="flex items-start justify-end space-x-3">
      <div class="chat-bubble-user font-medium">${escapeHtml(message)}</div>
      <div class="w-8 h-8 rounded-lg bg-emerald-500 text-white flex items-center justify-center font-bold text-xs shrink-0">YOU</div>
    </div>
  `;
  input.value = '';
  chatContainer.scrollTop = chatContainer.scrollHeight;

  // Append Thinking Indicator
  const thinkingId = `thinking-${Date.now()}`;
  chatContainer.innerHTML += `
    <div id="${thinkingId}" class="flex items-start space-x-3">
      <div class="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-xs shrink-0">AI</div>
      <div class="chat-bubble-ai text-slate-400 flex items-center gap-2">
        <span class="animate-spin inline-block w-4 h-4 border-2 border-emerald-400 border-t-transparent rounded-full"></span>
        Synthesizing atmospheric inversion & health impact data...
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

    // Remove thinking indicator
    const thinkingEl = document.getElementById(thinkingId);
    if (thinkingEl) thinkingEl.remove();

    // Render formatted response
    const formattedHtml = renderMarkdownToHtml(data.response);
    let cardsHtml = '';
    if (data.action_cards && data.action_cards.length > 0) {
      cardsHtml = `
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-3 pt-3 border-t border-slate-700/60">
          ${data.action_cards.map(card => `
            <div class="p-2 rounded-lg bg-slate-900 border border-slate-700 text-xs">
              <div class="font-bold text-emerald-400">${card.title}</div>
              <div class="text-[11px] text-slate-300 mt-0.5">${card.desc}</div>
            </div>
          `).join('')}
        </div>
      `;
    }

    chatContainer.innerHTML += `
      <div class="flex items-start space-x-3">
        <div class="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-xs shrink-0">AI</div>
        <div class="chat-bubble-ai space-y-2">
          <div class="flex items-center justify-between text-[11px] text-slate-400 border-b border-slate-700/50 pb-1 mb-2">
            <span class="font-mono text-emerald-400 font-semibold">${data.source || 'AeroShield Engine'}</span>
            <span>AQI: ${data.aqi_context} | Vent: ${data.ventilation_window}</span>
          </div>
          <div>${formattedHtml}</div>
          ${cardsHtml}
        </div>
      </div>
    `;
    chatContainer.scrollTop = chatContainer.scrollHeight;

  } catch (err) {
    console.error('Chat error:', err);
    const thinkingEl = document.getElementById(thinkingId);
    if (thinkingEl) thinkingEl.remove();
    chatContainer.innerHTML += `
      <div class="chat-bubble-ai text-rose-400 text-xs">
        An error occurred connecting to the assistant. Please try again.
      </div>
    `;
  }
}

// Generate Tailored Routine
async function generateTailoredRoutine() {
  const container = document.getElementById('routineTimeline');
  if (!container) return;

  container.innerHTML = `
    <div class="text-center py-8 text-slate-400 text-sm flex items-center justify-center gap-2">
      <span class="animate-spin inline-block w-4 h-4 border-2 border-emerald-400 border-t-transparent rounded-full"></span>
      Generating hour-by-hour inversion-aligned routine...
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
    const data = await res.json();

    if (data.key_takeaway) {
      document.getElementById('routineImpactHighlight').innerText = data.key_takeaway;
    }

    container.innerHTML = data.routine_blocks.map((block, idx) => `
      <div class="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3 relative overflow-hidden">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-2">
          <div class="flex items-center space-x-2">
            <span class="font-mono text-xs font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              ${block.time_range}
            </span>
            <span class="font-bold text-white text-sm">${block.phase}</span>
          </div>
          <div class="flex items-center space-x-2 text-[11px] font-mono">
            <span class="text-slate-400">${block.inversion_state}</span>
            <span class="text-amber-400 font-bold">${block.ambient_pm25_est}</span>
          </div>
        </div>

        <ul class="space-y-1.5 text-xs text-slate-300 pl-4 list-disc">
          ${block.actions.map(act => `<li>${act}</li>`).join('')}
        </ul>

        <div class="p-2.5 rounded-lg bg-slate-950/80 border border-slate-800/80 text-[11px] text-emerald-300 flex items-start gap-2">
          <span class="font-bold text-emerald-400">Direct Impact:</span>
          <span>${block.impact_explained}</span>
        </div>
      </div>
    `).join('');

  } catch (err) {
    console.error('Routine error:', err);
    container.innerHTML = `<div class="text-rose-400 text-xs">Failed to generate routine. Please check connection.</div>`;
  }
}

// Corsi-Rosenthal Simulator Live Update
async function updateCadrSimulator() {
  const fanCfm = parseFloat(document.getElementById('inputFanCfm').value);
  const filterCount = parseInt(document.getElementById('inputFilterCount').value);
  const filterType = document.getElementById('inputMerv').value;
  const roomSqft = parseFloat(document.getElementById('inputRoomSqft').value);

  document.getElementById('labelFanCfm').innerText = `${fanCfm} CFM`;
  document.getElementById('labelFilterCount').innerText = `${filterCount} Filters`;
  document.getElementById('labelRoomSqft').innerText = `${roomSqft} sq ft`;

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
    const hasShroud = document.getElementById('toggleShroudCheck')?.checked ?? true;
    const finalCadr = hasShroud ? Math.round(d.cadr_cfm * 1.18 * 10) / 10 : d.cadr_cfm;
    const finalAch = hasShroud ? Math.round(d.ach_purifier * 1.18 * 10) / 10 : d.ach_purifier;
    const finalTime = hasShroud ? Math.round((d.time_to_80_reduction_min / 1.18) * 10) / 10 : d.time_to_80_reduction_min;

    document.getElementById('resCadr').innerText = `${finalCadr} CFM`;
    document.getElementById('resCadrM3').innerText = `${Math.round(finalCadr * 1.699)} m³/h`;
    document.getElementById('resAch').innerText = `${finalAch} ACH`;
    document.getElementById('resTimeClean').innerText = `${finalTime} min`;
    document.getElementById('resSavings').innerText = `$${d.savings_usd}`;

  } catch (err) {
    console.error('CADR error:', err);
  }
}

// Update Direct Impact Ledger
async function updateImpactLedger() {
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
          elderly: state.familyProfile.elderly
        }
      })
    });
    const d = await res.json();

    document.getElementById('impactCigsDay').innerText = d.cigarettes_avoided_family_day;
    document.getElementById('impactCigsSeason').innerText = `≈ ${d.cigarettes_avoided_winter_season_family.toLocaleString()} across winter season`;
    document.getElementById('impactSootMg').innerText = `${d.inhaled_pm25_mass_avoided_mg_day} mg`;
    document.getElementById('impactCo2Kg').innerText = `${d.co2_avoided_kg_day} kg`;
    document.getElementById('impactCo2Season').innerText = `≈ ${d.co2_avoided_winter_kg} kg CO2e in 90 days`;
    document.getElementById('impactRiskScore').innerText = `${d.risk_reduction_points}%`;

  } catch (err) {
    console.error('Impact calculation error:', err);
  }
}

// Render Community Grid
function renderCommunityGrid(data) {
  const sheltersContainer = document.getElementById('sheltersList');
  const reportsContainer = document.getElementById('reportsList');

  if (sheltersContainer && data.shelters) {
    sheltersContainer.innerHTML = data.shelters.map(s => `
      <div class="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
        <div class="flex items-center justify-between">
          <div class="font-bold text-white text-xs">${s.name}</div>
          <span class="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded">
            PM2.5: ${s.verified_indoor_pm25}
          </span>
        </div>
        <div class="text-[11px] text-slate-400">${s.address} • Capacity: ${s.capacity}</div>
        <div class="flex flex-wrap gap-1.5 pt-1">
          ${s.features.map(f => `
            <span class="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded">
              ✓ ${f}
            </span>
          `).join('')}
        </div>
      </div>
    `).join('');
  }

  if (reportsContainer && data.reports) {
    reportsContainer.innerHTML = data.reports.map(r => `
      <div class="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800 flex items-start justify-between text-xs">
        <div>
          <div class="font-semibold text-rose-300">${r.type}</div>
          <div class="text-slate-400 text-[11px]">${r.location} • ${r.timestamp}</div>
          <div class="text-emerald-400 text-[10px] mt-0.5 font-medium">Status: ${r.status}</div>
        </div>
        <span class="text-[10px] font-mono text-slate-500 bg-slate-800 px-1.5 py-0.5 rounded">
          ▲ ${r.upvotes}
        </span>
      </div>
    `).join('');
  }
}

// Handle Citizen Smog Report Submit
async function handleCommunityReport(e) {
  e.preventDefault();
  const type = document.getElementById('reportType').value;
  const location = document.getElementById('reportLocation').value;
  const desc = document.getElementById('reportDesc').value;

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
      alert('Alert logged to Ward Control & Municipal Flying Squad!');
      document.getElementById('reportLocation').value = '';
      document.getElementById('reportDesc').value = '';
      // Refresh community data
      const commRes = await fetch(`/api/community/actions?city_id=${state.currentCityId}`).then(r => r.json());
      renderCommunityGrid(commRes);
    }
  } catch (err) {
    console.error('Report error:', err);
  }
}

// Save Gemini API Key
async function handleSaveApiKey() {
  const keyInput = document.getElementById('geminiApiKeyInput');
  const key = keyInput.value.trim();

  try {
    const res = await fetch('/api/config/key', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ api_key: key })
    });
    const d = await res.json();
    alert(d.message);
    document.getElementById('settingsModal').classList.add('hidden');
    // Refresh status
    const statusRes = await fetch('/api/status').then(r => r.json());
    document.getElementById('engineBadge').innerText = statusRes.active_engine;
    document.getElementById('chatEngineLabel').innerText = `[${statusRes.active_engine}]`;
  } catch (err) {
    console.error('Key update error:', err);
  }
}

// Update Active Model Configuration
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
  } catch (err) {
    console.error('Model switch error:', err);
  }
}

// Update Profile From Inputs
function updateProfileFromInputs() {
  state.familyProfile.children = parseInt(document.getElementById('famChildren').value) || 0;
  state.familyProfile.elderly = parseInt(document.getElementById('famElderly').value) || 0;
  state.familyProfile.adults = parseInt(document.getElementById('famAdults').value) || 2;
  state.familyProfile.infants = parseInt(document.getElementById('famInfants').value) || 0;
  state.familyProfile.has_asthma_respiratory = document.getElementById('famAsthma').checked;
  state.familyProfile.work_mode = document.getElementById('famWorkMode').value;
  state.familyProfile.heating_source = document.getElementById('famHeating').value;
}

// Markdown to HTML Helper
function renderMarkdownToHtml(md) {
  if (!md) return '';
  let html = md
    .replace(/^### (.*$)/gim, '<h3>$1</h3>')
    .replace(/^#### (.*$)/gim, '<h4>$1</h4>')
    .replace(/\*\*(.*?)\*\*/gim, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/gim, '<em>$1</em>')
    .replace(/`(.*?)`/gim, '<code>$1</code>')
    .replace(/^- (.*$)/gim, '<li>$1</li>')
    .replace(/\n\n/gim, '</p><p>')
    .replace(/\n/gim, '<br>');

  return `<p>${html}</p>`;
}

// HTML Escaper
function escapeHtml(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
