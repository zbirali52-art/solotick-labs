/* SoloTick Labs — Spatial UI, Lightweight Charts v5, Lenis Smooth Scroll, & OpenSuite */
(() => {
  'use strict';

  const SOLOTICK_CONFIG = {
    brandName: 'SoloTick Labs',
    telegramHandle: 'SoloTickLabs',
    telegramUrl: 'https://t.me/SoloTickLabs',
    minDepositUsd: 100
  };

  const $ = (sel, scope = document) => scope.querySelector(sel);
  const $$ = (sel, scope = document) => Array.from(scope.querySelectorAll(sel));

  /* ========================================================================
     1. Web Audio Micro-Haptics
     ======================================================================== */
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.enabled = false;
      try {
        this.enabled = localStorage.getItem('solotick-sound') === '1';
      } catch (_) {}
    }
    _ensureCtx() {
      if (!this.ctx && typeof (window.AudioContext || window.webkitAudioContext) === 'function') {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }
    toggle() {
      this.enabled = !this.enabled;
      try { localStorage.setItem('solotick-sound', this.enabled ? '1' : '0'); } catch (_) {}
      this.updateButton();
      if (this.enabled) this.playChord([523.25, 659.25], 0.08);
    }
    updateButton() {
      const btn = $('#sound-toggle-btn');
      const icon = $('#sound-icon');
      if (btn) btn.setAttribute('aria-pressed', String(this.enabled));
      if (icon) icon.textContent = this.enabled ? '🔊' : '🔇';
    }
    playClick() {
      if (!this.enabled) return;
      const ctx = this._ensureCtx();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(640, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(220, ctx.currentTime + 0.035);
      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.045);
    }
    playChord(freqs = [440, 660], duration = 0.09) {
      if (!this.enabled) return;
      const ctx = this._ensureCtx();
      if (!ctx) return;
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, ctx.currentTime + idx * 0.02);
        gain.gain.setValueAtTime(0.035, ctx.currentTime + idx * 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.02 + duration);
        osc.connect(gain).connect(ctx.destination);
        osc.start(ctx.currentTime + idx * 0.02);
        osc.stop(ctx.currentTime + idx * 0.02 + duration + 0.01);
      });
    }
  }

  const soundEngine = new SoundEngine();
  window.soundEngine = soundEngine;
  window.toggleSound = () => soundEngine.toggle();

  /* ========================================================================
     2. Theme Switcher (Syncs CSS Tokens + WebGL Shader Uniforms)
     ======================================================================== */
  let activeTheme = 'sapphire';

  window.setGlassTheme = function(themeName, silent = false) {
    if (!['sapphire', 'emerald', 'obsidian'].includes(themeName)) return;
    activeTheme = themeName;
    document.documentElement.setAttribute('data-theme', themeName);
    if (typeof window.setShaderTheme === 'function') {
      window.setShaderTheme(themeName);
    }

    $$('[data-theme-btn]').forEach(btn => {
      const isSelected = btn.getAttribute('data-theme-btn') === themeName;
      btn.classList.toggle('bg-white/15', isSelected);
      btn.classList.toggle('text-white', isSelected);
      btn.classList.toggle('text-slate-400', !isSelected);
    });

    if (!silent) {
      soundEngine.playChord(
        themeName === 'emerald' ? [523.25, 783.99] : themeName === 'obsidian' ? [440, 659.25] : [587.33, 880],
        0.08
      );
    }
    try { localStorage.setItem('solotick-theme', themeName); } catch (_) {}
  };

  /* ========================================================================
     3. Lenis Smooth Inertia Scroll + Scroll Reveal Choreography
     ======================================================================== */
  function initSmoothScroll() {
    if (typeof window.Lenis === 'function' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const lenis = new window.Lenis({ duration: 1.15, smoothWheel: true });
      lenis.on('scroll', ({ progress }) => {
        if (typeof window.setShaderScroll === 'function') {
          window.setShaderScroll(progress || 0);
        }
      });
      function raf(time) {
        lenis.raf(time);
        requestAnimationFrame(raf);
      }
      requestAnimationFrame(raf);
    }

    const reveals = $$('.reveal-up');
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      }, { threshold: 0.08 });
      reveals.forEach(el => io.observe(el));
    } else {
      reveals.forEach(el => el.classList.add('is-visible'));
    }
  }

  /* ========================================================================
     4. Specular Border Tracking & Spatial 3D Hero Stage
     ======================================================================== */
  function initSpatialAndSpecular() {
    let rafPending = false;
    let lastX = window.innerWidth / 2;
    let lastY = window.innerHeight / 3;

    window.addEventListener('pointermove', e => {
      lastX = e.clientX;
      lastY = e.clientY;
      if (!rafPending) {
        rafPending = true;
        requestAnimationFrame(() => {
          document.documentElement.style.setProperty('--gx', `${lastX}px`);
          document.documentElement.style.setProperty('--gy', `${lastY}px`);
          rafPending = false;
        });
      }
    }, { passive: true });

    $$('.glass-specular').forEach(card => {
      let cardRaf = false;
      card.addEventListener('pointermove', e => {
        if (cardRaf) return;
        cardRaf = true;
        const cx = e.clientX;
        const cy = e.clientY;
        requestAnimationFrame(() => {
          const rect = card.getBoundingClientRect();
          card.style.setProperty('--mouse-x', `${cx - rect.left}px`);
          card.style.setProperty('--mouse-y', `${cy - rect.top}px`);
          cardRaf = false;
        });
      }, { passive: true });
    });

    const terminal = $('#spatial-terminal');
    if (terminal && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      terminal.addEventListener('pointermove', e => {
        const rect = terminal.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        terminal.style.transform = `rotateX(${(-ny * 3.5).toFixed(2)}deg) rotateY(${(nx * 4.5).toFixed(2)}deg)`;
      }, { passive: true });
      terminal.addEventListener('pointerleave', () => {
        terminal.style.transform = 'rotateX(0deg) rotateY(0deg)';
      });
    }
  }

  /* ========================================================================
     5. TradingView Lightweight Charts v5 Integration (Indian NSE Symbols)
        Scroll-wheel zoom disabled so page scrolling never hijacks the chart.
     ======================================================================== */
  const MARKET_META = {
    NIFTY: { base: 24820.0, step: 42.0, decimals: 2 },
    BANKNIFTY: { base: 52450.0, step: 115.0, decimals: 2 },
    RELIANCE: { base: 1324.5, step: 6.5, decimals: 2 },
    HDFCBANK: { base: 1768.0, step: 8.0, decimals: 2 }
  };

  const TF_SEC = { '5m': 300, '15m': 900, '1H': 3600, '4H': 14400 };
  const TF_MULT = { '5m': 0.55, '15m': 1, '1H': 1.85, '4H': 3.1 };

  const chartState = {
    symbol: 'NIFTY',
    tf: '15m',
    seed: 42,
    chart: null,
    candleSeries: null,
    emaFastSeries: null,
    emaSlowSeries: null,
    markersPlugin: null,
    candles: []
  };

  function seededRandom(seedObj) {
    seedObj.v = (seedObj.v * 1664525 + 1013904223) % 4294967296;
    return seedObj.v / 4294967296;
  }

  function generateMarketData() {
    const meta = MARKET_META[chartState.symbol] || MARKET_META.XAUUSD;
    const mult = TF_MULT[chartState.tf] || 1;
    const stepSec = TF_SEC[chartState.tf] || 900;
    const rng = { v: chartState.symbol.charCodeAt(0) * 31 + chartState.tf.charCodeAt(0) * 17 + chartState.seed * 97 };

    const count = 64;
    const startUnix = Math.floor(Date.now() / 1000) - count * stepSec;
    const candles = [];
    const emaFastData = [];
    const emaSlowData = [];
    const markers = [];

    let price = meta.base;
    let emaF = price;
    let emaS = price;
    const kF = 2 / 10;
    const kS = 2 / 22;

    for (let i = 0; i < count; i++) {
      let phaseDrift = 0;
      if (i < 16) phaseDrift = 0.22 * meta.step * mult;
      else if (i < 32) phaseDrift = -0.30 * meta.step * mult;
      else if (i < 50) phaseDrift = 0.34 * meta.step * mult;
      else phaseDrift = (seededRandom(rng) - 0.38) * meta.step * mult * 0.45;

      const open = price;
      const close = open + (seededRandom(rng) - 0.49) * meta.step * mult * 0.85 + phaseDrift;
      const high = Math.max(open, close) + seededRandom(rng) * meta.step * mult * 0.85;
      const low = Math.min(open, close) - seededRandom(rng) * meta.step * mult * 0.85;
      const time = startUnix + i * stepSec;

      candles.push({ time, open, high, low, close });
      price = close;

      const prevDiff = emaF - emaS;
      emaF = i === 0 ? close : close * kF + emaF * (1 - kF);
      emaS = i === 0 ? close : close * kS + emaS * (1 - kS);
      emaFastData.push({ time, value: emaF });
      emaSlowData.push({ time, value: emaS });

      const currDiff = emaF - emaS;
      if (i > 4) {
        if (prevDiff <= 0 && currDiff > 0) {
          markers.push({ time, position: 'belowBar', color: '#10b981', shape: 'arrowUp', text: 'BUY' });
        } else if (prevDiff >= 0 && currDiff < 0) {
          markers.push({ time, position: 'aboveBar', color: '#fb7185', shape: 'arrowDown', text: 'SELL' });
        }
      }
    }

    chartState.candles = candles;
    return { candles, emaFastData, emaSlowData, markers, isBull: emaF >= emaS };
  }

  function updateOhlcvHud(c) {
    const meta = MARKET_META[chartState.symbol] || MARKET_META.XAUUSD;
    if (!c) return;
    if ($('#hud-o')) $('#hud-o').textContent = Number(c.open).toFixed(meta.decimals);
    if ($('#hud-h')) $('#hud-h').textContent = Number(c.high).toFixed(meta.decimals);
    if ($('#hud-l')) $('#hud-l').textContent = Number(c.low).toFixed(meta.decimals);
    if ($('#hud-c')) $('#hud-c').textContent = Number(c.close).toFixed(meta.decimals);
  }

  function renderLightweightChart() {
    const container = $('#lwc-chart-container');
    if (!container || typeof window.LightweightCharts === 'undefined') return;

    const LWC = window.LightweightCharts;
    if (!chartState.chart) {
      chartState.chart = LWC.createChart(container, {
        autoSize: true,
        layout: {
          background: { type: 'solid', color: 'transparent' },
          textColor: '#94a3b8',
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace'
        },
        grid: {
          vertLines: { color: 'rgba(255, 255, 255, 0.04)' },
          horzLines: { color: 'rgba(255, 255, 255, 0.05)' }
        },
        crosshair: {
          vertLine: { color: 'rgba(34, 211, 238, 0.45)', labelBackgroundColor: '#0f172a' },
          horzLine: { color: 'rgba(34, 211, 238, 0.45)', labelBackgroundColor: '#0f172a' }
        },
        rightPriceScale: { borderColor: 'rgba(255, 255, 255, 0.1)' },
        timeScale: { borderColor: 'rgba(255, 255, 255, 0.1)', timeVisible: true },
        handleScroll: {
          mouseWheel: false,
          pressedMouseMove: true,
          horzTouchDrag: true,
          vertTouchDrag: false
        },
        handleScale: {
          mouseWheel: false,
          pinch: false,
          axisPressedMouseMove: true
        }
      });

      chartState.candleSeries = chartState.chart.addSeries(LWC.CandlestickSeries, {
        upColor: '#10b981',
        downColor: '#fb7185',
        borderUpColor: '#10b981',
        borderDownColor: '#fb7185',
        wickUpColor: '#10b981',
        wickDownColor: '#fb7185'
      });

      chartState.emaFastSeries = chartState.chart.addSeries(LWC.LineSeries, {
        color: '#22d3ee',
        lineWidth: 2,
        priceLineVisible: false,
        lastValueVisible: false
      });

      chartState.emaSlowSeries = chartState.chart.addSeries(LWC.LineSeries, {
        color: '#818cf8',
        lineWidth: 2,
        priceLineVisible: false,
        lastValueVisible: false
      });

      if (typeof LWC.createSeriesMarkers === 'function') {
        chartState.markersPlugin = LWC.createSeriesMarkers(chartState.candleSeries, []);
      }

      chartState.chart.subscribeCrosshairMove(param => {
        if (param && param.seriesData && chartState.candleSeries) {
          const bar = param.seriesData.get(chartState.candleSeries);
          if (bar) {
            updateOhlcvHud(bar);
            return;
          }
        }
        updateOhlcvHud(chartState.candles[chartState.candles.length - 1]);
      });
    }

    const meta = MARKET_META[chartState.symbol] || MARKET_META.XAUUSD;
    chartState.candleSeries.applyOptions({
      priceFormat: { type: 'price', precision: meta.decimals, minMove: Math.pow(10, -meta.decimals) }
    });

    const { candles, emaFastData, emaSlowData, markers, isBull } = generateMarketData();
    const showRibbon = $('#toggle-ribbon')?.checked ?? true;
    const showSignals = $('#toggle-signals')?.checked ?? true;

    chartState.candleSeries.setData(candles);
    chartState.emaFastSeries.setData(showRibbon ? emaFastData : []);
    chartState.emaSlowSeries.setData(showRibbon ? emaSlowData : []);
    if (chartState.markersPlugin) {
      chartState.markersPlugin.setMarkers(showSignals ? markers : []);
    }

    chartState.chart.timeScale().fitContent();
    updateOhlcvHud(candles[candles.length - 1]);

    const badge = $('#hud-bias-badge');
    if (badge) {
      badge.textContent = isBull ? 'BULLISH CONFLUENCE' : 'BEARISH CONFLUENCE';
      badge.className = isBull
        ? 'px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-[10px] font-bold text-emerald-300'
        : 'px-2.5 py-0.5 rounded-full bg-rose-500/15 border border-rose-400/30 text-[10px] font-bold text-rose-300';
    }
  }

  window.regenerateChart = function() {
    chartState.seed += 1;
    renderLightweightChart();
    soundEngine.playClick();
  };

  function initChartControls() {
    renderLightweightChart();

    $$('.sym-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        chartState.symbol = btn.dataset.symbol;
        $$('.sym-btn').forEach(b => {
          b.className = b === btn
            ? 'sym-btn px-2.5 py-1 rounded-lg text-[11px] font-bold bg-cyan-400/20 text-cyan-200 border border-cyan-400/30'
            : 'sym-btn px-2.5 py-1 rounded-lg text-[11px] font-semibold text-slate-400 hover:text-white';
        });
        renderLightweightChart();
        soundEngine.playClick();
      });
    });

    $$('.tf-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        chartState.tf = btn.dataset.tf;
        $$('.tf-btn').forEach(b => {
          b.className = b === btn
            ? 'tf-btn px-2 py-1 rounded-lg text-[11px] font-bold bg-white/15 text-white'
            : 'tf-btn px-2 py-1 rounded-lg text-[11px] font-semibold text-slate-400 hover:text-white';
        });
        renderLightweightChart();
        soundEngine.playClick();
      });
    });

    ['#toggle-ribbon', '#toggle-signals'].forEach(sel => {
      $(sel)?.addEventListener('change', () => {
        renderLightweightChart();
        soundEngine.playClick();
      });
    });
  }

  /* ========================================================================
     6. Indian Capital & Risk Sizing Simulator (₹ INR)
     ======================================================================== */
  const simState = { deposit: 25000, riskPct: 1, rr: 2 };

  function formatInr(amount) {
    return '₹' + Math.round(amount).toLocaleString('en-IN');
  }

  function updateSimulator() {
    const maxRisk = (simState.deposit * simState.riskPct) / 100;
    const targetGain = maxRisk * simState.rr;
    const bufferSetups = Math.round(100 / simState.riskPct);

    if ($('#sim-deposit-label')) $('#sim-deposit-label').textContent = formatInr(simState.deposit);
    if ($('#sim-total-val')) $('#sim-total-val').textContent = formatInr(simState.deposit);
    if ($('#sim-risk-val')) $('#sim-risk-val').textContent = formatInr(maxRisk);
    if ($('#sim-target-val')) $('#sim-target-val').textContent = `+${formatInr(targetGain)}`;
    if ($('#sim-buffer-val')) $('#sim-buffer-val').textContent = `${bufferSetups} setups`;
  }

  function initSimulator() {
    $$('.cap-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        simState.deposit = parseInt(btn.dataset.cap, 10) || 25000;
        $$('.cap-btn').forEach(b => {
          b.className = b === btn
            ? 'cap-btn py-2 rounded-xl text-xs font-bold bg-amber-400/20 border border-amber-300/45 text-amber-200'
            : 'cap-btn glass-pill py-2 rounded-xl text-xs font-semibold text-slate-300 hover:text-white';
        });
        updateSimulator();
        soundEngine.playClick();
      });
    });

    $$('.risk-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        simState.riskPct = parseInt(btn.dataset.risk, 10) || 1;
        $$('.risk-btn').forEach(b => {
          b.className = b === btn
            ? 'risk-btn py-2.5 rounded-xl text-xs font-bold bg-emerald-500/20 border border-emerald-400/40 text-emerald-200'
            : 'risk-btn glass-pill py-2.5 rounded-xl text-xs font-semibold text-slate-300 hover:text-white';
        });
        updateSimulator();
        soundEngine.playClick();
      });
    });

    $$('.rr-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        simState.rr = parseFloat(btn.dataset.rr) || 2;
        $$('.rr-btn').forEach(b => {
          b.className = b === btn
            ? 'rr-btn py-2 rounded-xl text-xs font-bold bg-cyan-400/25 border border-cyan-300/45 text-cyan-200'
            : 'rr-btn glass-pill py-2 rounded-xl text-xs font-semibold text-slate-300 hover:text-white';
        });
        updateSimulator();
        soundEngine.playClick();
      });
    });

    updateSimulator();
  }

  /* ========================================================================
     7. Stargate OpenSuite Web Component Configuration
     ======================================================================== */
  function initOpenSuite() {
    if (typeof customElements === 'undefined') return;

    customElements.whenDefined('open-forms').then(() => {
      const formEl = $('#solotick-onboarding-form');
      if (!formEl || typeof formEl.setSchema !== 'function') return;

      formEl.setSchema({
        id: 'solotick-access',
        title: 'Claim Free Indicator Access',
        mode: 'webhook',
        steps: [
          {
            id: 'step-profile',
            title: 'Step 1: Trader Profile',
            description: 'Zero software fees. Message @SoloTickLabs on Telegram after submitting.',
            fields: [
              { id: 'fullName', name: 'fullName', type: 'text', label: 'Full Name', placeholder: 'e.g. Alex Carter', required: true },
              { id: 'telegram', name: 'telegram', type: 'text', label: 'Your Telegram Username', placeholder: 'e.g. @alex_trader', required: true }
            ]
          },
          {
            id: 'step-trading',
            title: 'Step 2: TradingView & Account Setup',
            description: 'We grant invite-only TradingView access directly to your username.',
            fields: [
              { id: 'tvUsername', name: 'tvUsername', type: 'text', label: 'TradingView Username', placeholder: 'e.g. @alex_trades', required: true },
              {
                id: 'marketFocus',
                name: 'marketFocus',
                type: 'select',
                label: 'Primary Market Focus',
                required: true,
                options: [
                  { label: 'Nifty 50 & Bank Nifty (F&O)', value: 'Nifty & Bank Nifty' },
                  { label: 'NSE Liquid Stocks', value: 'NSE Stocks' },
                  { label: 'FinNifty / Sensex', value: 'FinNifty & Sensex' },
                  { label: 'Multi-Segment (NSE + BSE)', value: 'Multi-Segment' }
                ]
              },
              {
                id: 'accountStatus',
                name: 'accountStatus',
                type: 'radio',
                label: 'Partner Indian Broker Account Status',
                required: true,
                options: [
                  { label: 'Send me the 2–3 partner broker links', value: 'Needs Partner Link' },
                  { label: 'I already opened a Demat account under your partner link', value: 'Already Registered' }
                ]
              }
            ]
          },
          {
            id: 'step-confirm',
            title: 'Step 3: Custody & Risk Confirmation',
            description: 'Confirm your planned trading capital and self-custody acknowledgment.',
            fields: [
              {
                id: 'startingDeposit',
                name: 'startingDeposit',
                type: 'select',
                label: 'Planned Trading Capital (100% in your own Demat/broker account)',
                required: true,
                options: [
                  { label: '₹10,000 – ₹25,000 Starter', value: '₹10k-₹25k' },
                  { label: '₹25,000 – ₹1,00,000 Active', value: '₹25k-₹1L' },
                  { label: '₹1,00,000 – ₹5,00,000 Pro', value: '₹1L-₹5L' },
                  { label: '₹5,00,000+ Desk', value: '₹5L+' }
                ]
              },
              {
                id: 'riskAck',
                name: 'riskAck',
                type: 'checkbox',
                label: 'I understand I hold 100% control of my capital with the partner broker and trading involves risk.',
                required: true
              }
            ]
          }
        ]
      });

      formEl.addEventListener('open-forms:submit', () => {
        soundEngine.playChord([523.25, 659.25, 783.99], 0.12);
        const handoff = $('#telegram-submit-handoff');
        const link = $('#telegram-handoff-link');
        if (link) link.href = SOLOTICK_CONFIG.telegramUrl;
        if (handoff) handoff.classList.remove('hidden');
      });
    });

    customElements.whenDefined('open-book').then(() => {
      const bookEl = $('#solotick-setup-booking');
      if (!bookEl || !bookEl.core) return;

      bookEl.core.setServices([
        {
          id: 'tv-indicator-setup',
          title: 'Free 15-Min TradingView Indicator Setup',
          duration: 15,
          price: 0,
          currency: '₹',
          description: 'Install SoloTick Pro overlays on Nifty, Bank Nifty & NSE charts.',
          location: 'Telegram (@SoloTickLabs)'
        },
        {
          id: 'partner-broker-walkthrough',
          title: 'Free 20-Min Partner Indian Broker Walkthrough',
          duration: 20,
          price: 0,
          currency: '₹',
          description: 'Compare our 2–3 partner Indian brokers and verify your Demat link.',
          location: 'Telegram (@SoloTickLabs)'
        },
        {
          id: 'risk-playbook-session',
          title: 'Free 25-Min Nifty Risk & Liquidity Session',
          duration: 25,
          price: 0,
          currency: '₹',
          description: '1%–2% risk sizing framework for Nifty & Bank Nifty accounts.',
          location: 'Telegram (@SoloTickLabs)'
        }
      ]);
      if (typeof bookEl.render === 'function') bookEl.render();

      bookEl.addEventListener('open-book:submit', () => {
        soundEngine.playChord([587.33, 739.99, 880], 0.12);
      });
    });
  }

  /* ========================================================================
     8. Pine Script Spec Modal
     ======================================================================== */
  window.openPineModal = function() {
    const modal = $('#pine-modal');
    if (!modal) return;
    modal.classList.remove('hidden');
    modal.classList.add('flex');
    document.body.style.overflow = 'hidden';
    soundEngine.playClick();
  };

  window.closePineModal = function() {
    const modal = $('#pine-modal');
    if (!modal) return;
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    document.body.style.overflow = '';
    soundEngine.playClick();
  };

  /* ========================================================================
     9. Boot Sequence
     ======================================================================== */
  document.addEventListener('DOMContentLoaded', () => {
    try {
      const savedTheme = localStorage.getItem('solotick-theme');
      if (savedTheme && ['sapphire', 'emerald', 'obsidian'].includes(savedTheme)) {
        activeTheme = savedTheme;
      }
    } catch (_) {}

    window.setGlassTheme(activeTheme, true);
    soundEngine.updateButton();
    initSmoothScroll();
    initSpatialAndSpecular();
    initChartControls();
    initSimulator();
    initOpenSuite();

    const pineModal = $('#pine-modal');
    if (pineModal) {
      pineModal.addEventListener('click', e => {
        if (e.target === pineModal) window.closePineModal();
      });
    }

    window.addEventListener('keydown', e => {
      if (e.key === 'Escape' && pineModal && !pineModal.classList.contains('hidden')) {
        window.closePineModal();
      }
    });
  });
})();
