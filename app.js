// ════════════════════════════════════════════════
//  AUDIO SYNTH ENGINE
// ════════════════════════════════════════════════
class GameSoundSynth {
  constructor() { this.ctx = null; this.enabled = true; }

  init() {
    if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }

  _tone(type, freqStart, freqEnd, duration, gain = 0.07) {
    if (!this.enabled) return;
    this.init();
    try {
      const osc = this.ctx.createOscillator();
      const g   = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, this.ctx.currentTime);
      if (freqEnd) osc.frequency.exponentialRampToValueAtTime(freqEnd, this.ctx.currentTime + duration);
      g.gain.setValueAtTime(gain, this.ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(); osc.stop(this.ctx.currentTime + duration);
    } catch (e) { console.warn('Audio:', e); }
  }

  playClick()          { this._tone('sine',     600, 200,  0.05, 0.04); }
  playMove(p)          { this._tone('triangle', p === 'X' ? 280 : 540, p === 'X' ? 540 : 280, 0.08, 0.08); }
  playError()          { this._tone('sawtooth', 130, null, 0.15, 0.1); }

  playWin() {
    if (!this.enabled) return;
    this.init();
    [261.63, 329.63, 392.00, 523.25].forEach((f, i) => {
      const t = this.ctx.currentTime + i * 0.07;
      try {
        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
        o.connect(g); g.connect(this.ctx.destination); o.start(t); o.stop(t + 0.25);
      } catch(e) {}
    });
  }

  playDraw() {
    if (!this.enabled) return;
    this.init();
    [349.23, 293.66, 220.00].forEach((f, i) => {
      const t = this.ctx.currentTime + i * 0.1;
      try {
        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
        o.type = 'triangle'; o.frequency.setValueAtTime(f, t);
        g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
        o.connect(g); g.connect(this.ctx.destination); o.start(t); o.stop(t + 0.3);
      } catch(e) {}
    });
  }
}

// ════════════════════════════════════════════════
//  CONFETTI ENGINE
// ════════════════════════════════════════════════
class ConfettiEngine {
  constructor(canvasId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext('2d');
    this.particles = [];
    this.animationId = null;
    window.addEventListener('resize', () => this.resize());
    this.resize();
  }

  resize() { this.canvas.width = window.innerWidth; this.canvas.height = window.innerHeight; }

  spawn(theme) {
    this.resize();
    this.particles = [];
    let colors = ['#38bdf8','#f43f5e','#6366f1','#10b981','#fb923c'];
    if (theme === 'cyberpunk') colors = ['#00f0ff','#ff007f','#bc00dd','#ffffff'];
    else if (theme === 'emerald') colors = ['#34d399','#10b981','#fbbf24','#059669'];
    else if (theme === 'sunset')  colors = ['#f43f5e','#fb923c','#ec4899','#f472b6'];

    for (let i = 0; i < 100; i++) {
      this.particles.push({
        x: window.innerWidth / 2 + (Math.random() - 0.5) * 200,
        y: window.innerHeight / 2 + (Math.random() - 0.5) * 100,
        vx: (Math.random() - 0.5) * 15,
        vy: (Math.random() - 1.2) * 12 - 4,
        size: Math.random() * 8 + 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: 1, decay: Math.random() * 0.015 + 0.01, gravity: 0.28,
        rotation: Math.random() * Math.PI * 2, rotationSpeed: (Math.random() - 0.5) * 0.2
      });
    }
    if (!this.animationId) this.tick();
  }

  tick() {
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.vy += p.gravity; p.x += p.vx; p.y += p.vy;
      p.alpha -= p.decay; p.rotation += p.rotationSpeed;
      if (p.alpha <= 0 || p.x < 0 || p.x > this.canvas.width || p.y > this.canvas.height) {
        this.particles.splice(i, 1); continue;
      }
      this.ctx.save();
      this.ctx.globalAlpha = p.alpha;
      this.ctx.translate(p.x, p.y); this.ctx.rotate(p.rotation);
      this.ctx.fillStyle = p.color;
      this.ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 1.5);
      this.ctx.restore();
    }
    if (this.particles.length > 0) {
      this.animationId = requestAnimationFrame(() => this.tick());
    } else {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      this.animationId = null;
    }
  }
}

// ════════════════════════════════════════════════
//  MAIN GAME CONTROLLER
// ════════════════════════════════════════════════
document.addEventListener('DOMContentLoaded', () => {

  // ── Element References ──────────────────────
  // Home screen
  const homeView        = document.getElementById('home-view');
  const homeModeSelect  = document.getElementById('home-mode-select');
  const homeSoundBtn    = document.getElementById('home-sound-btn');
  const playGameBtn     = document.getElementById('play-game-btn');
  const themePillBtns   = document.querySelectorAll('.theme-pill-btn');

  // Game screen
  const gameView           = document.getElementById('game-view');
  const backHomeBtn        = document.getElementById('back-home-btn');
  const gameSoundBtn       = document.getElementById('game-sound-btn');
  const currentModeDisplay = document.getElementById('current-mode-display');
  const activeTurnBadge    = document.getElementById('active-turn-badge');
  const boardEl            = document.getElementById('board');
  const cells              = document.querySelectorAll('.grid-cell');
  const scoreXEl           = document.getElementById('score-x');
  const scoreOEl           = document.getElementById('score-o');
  const scoreDrawEl        = document.getElementById('score-draw');
  const scoreXLabel        = document.getElementById('score-x-label');
  const scoreOLabel        = document.getElementById('score-o-label');
  const historyLog         = document.getElementById('history-log');
  const gameActionsContainer = document.getElementById('game-actions-container');
  const undoBtn            = document.getElementById('undo-btn');
  const restartBtn         = document.getElementById('restart-btn');
  const resetScoreBtn      = document.getElementById('reset-score-btn');

  // Modals
  const choiceModal  = document.getElementById('choice-modal');
  const chooseXBtn   = document.getElementById('choose-x-btn');
  const chooseOBtn   = document.getElementById('choose-o-btn');
  const resultModal  = document.getElementById('result-modal');
  const resultTitle  = document.getElementById('result-title');
  const resultSub    = document.getElementById('result-subtitle');
  const viewMovesBtn = document.getElementById('view-moves-btn');
  const playAgainBtn = document.getElementById('play-again-btn');
  const exitGameBtn  = document.getElementById('exit-game-btn');
  const movesModal   = document.getElementById('moves-modal');
  const movesReviewList = document.getElementById('moves-review-list');
  const closeMovesBtn = document.getElementById('close-moves-btn');
  const movesBackBtn = document.getElementById('moves-back-btn');

  // ── State ───────────────────────────────────
  const WINS = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  let board            = Array(9).fill(null);
  let currentPlayer    = 'X';
  let gameActive       = false;
  let isAiProcessing   = false;
  let humanPlayer      = 'X';
  let aiPlayer         = 'O';
  let moveHistoryStack = [];
  let scores           = { x: 0, o: 0, draw: 0 };
  let currentTheme     = 'slate';
  let gameMode         = 'pvp';
  let gamesPlayed      = 0;          // reveal actions after first game ends
  let recycleOrder     = { X: [], O: [] };
  let currentMatchHistory = [];

  const soundSynth = new GameSoundSynth();
  const confetti   = new ConfettiEngine('particle-canvas');
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let modalFocusReturn = null;

  // ── Persistence ─────────────────────────────
  function loadSettings() {
    const t = localStorage.getItem('xoxo-theme');
    if (t) applyTheme(t, false);
    else applyTheme('cyberpunk', false);

    const s = localStorage.getItem('xoxo-sound');
    if (s !== null) { soundSynth.enabled = s === 'true'; syncSoundIcons(); }

    const sc = localStorage.getItem('xoxo-scores');
    if (sc) {
      try {
        scores = JSON.parse(sc);
        renderScores();
      } catch {
        localStorage.removeItem('xoxo-scores');
      }
    }

    const lastMatch = localStorage.getItem('xoxo-last-match');
    if (lastMatch) {
      try {
        currentMatchHistory = JSON.parse(lastMatch);
      } catch {
        localStorage.removeItem('xoxo-last-match');
        currentMatchHistory = [];
      }
    }

    const m = localStorage.getItem('xoxo-mode');
    if (m) {
      const normalized = m === 'recycle-pvp' ? 'pvp' : m === 'ai-recycle' ? 'ai-easy' : m;
      gameMode = normalized;
      homeModeSelect.value = normalized;
    }
  }

  // ── Theme ────────────────────────────────────
  function syncThemeButtons() {
    themePillBtns.forEach((btn) => {
      const isActive = btn.dataset.theme === currentTheme;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
      btn.title = `${btn.getAttribute('aria-label')} ${isActive ? 'selected' : ''}`.trim();
    });
  }

  function applyTheme(name, save = true) {
    currentTheme = name;
    document.documentElement.setAttribute('data-theme', name);
    document.body.setAttribute('data-theme', name);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      const palette = {
        slate: '#0f172a',
        cyberpunk: '#07020d',
        emerald: '#022c22',
        sunset: '#1e1b4b'
      };
      metaTheme.setAttribute('content', palette[name] || '#0f172a');
    }
    if (save) localStorage.setItem('xoxo-theme', name);
    syncThemeButtons();
  }

  themePillBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      soundSynth.playClick();
      applyTheme(btn.dataset.theme);
    });
  });

  // ── Sound ────────────────────────────────────
  function syncSoundIcons() {
    [homeSoundBtn, gameSoundBtn].forEach(btn => {
      if (!btn) return;
      btn.setAttribute('aria-pressed', String(soundSynth.enabled));
      btn.querySelector('.sound-on-svg').classList.toggle('hide', !soundSynth.enabled);
      btn.querySelector('.sound-off-svg').classList.toggle('hide', soundSynth.enabled);
    });
  }

  function toggleSound() {
    soundSynth.enabled = !soundSynth.enabled;
    localStorage.setItem('xoxo-sound', soundSynth.enabled);
    syncSoundIcons();
    soundSynth.playClick();
  }

  homeSoundBtn.addEventListener('click', toggleSound);
  gameSoundBtn.addEventListener('click', toggleSound);

  // ── Modal accessibility ──────────────────────
  function trapFocus(modal) {
    const focusable = modal.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    const first = focusable[0];
    const last  = focusable[focusable.length - 1];

    function onKey(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (modal === resultModal) hideResultModal();
        else if (modal === choiceModal) { hideChoiceModal(); showHomeScreen(); }
        return;
      }
      if (e.key !== 'Tab' || !focusable.length) return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault(); last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault(); first.focus();
      }
    }

    modal._trapHandler = onKey;
    document.addEventListener('keydown', onKey);
    if (first) first.focus();
  }

  function releaseFocus(modal) {
    if (modal._trapHandler) {
      document.removeEventListener('keydown', modal._trapHandler);
      modal._trapHandler = null;
    }
    if (modalFocusReturn) {
      modalFocusReturn.focus();
      modalFocusReturn = null;
    }
  }

  function openModal(modal) {
    modalFocusReturn = document.activeElement;
    modal.classList.add('show');
    modal.setAttribute('aria-hidden', 'false');
    trapFocus(modal);
  }

  function closeModal(modal) {
    modal.classList.remove('show');
    modal.setAttribute('aria-hidden', 'true');
    releaseFocus(modal);
  }

  // ── Navigation ───────────────────────────────
  function showHomeScreen() {
    gameView.classList.add('hide');
    homeView.classList.remove('hide');

    // Reset game state fully so fresh start next time
    board.fill(null);
    currentPlayer  = 'X';
    gameActive     = false;
    isAiProcessing = false;
    moveHistoryStack = [];
    undoBtn.disabled = true;

    cells.forEach((c, i) => {
      c.textContent = '';
      c.className = 'grid-cell';
      c.setAttribute('aria-label', `Cell ${i + 1}, Empty`);
    });

    hideResultModal();
    hideChoiceModal();
    clearHistoryLog();
    renderStatus();
  }

  function beginMatch() {
    if (isAiMode()) showChoiceModal();
    else startGame();
  }

  function showGameScreen() {
    homeView.classList.add('hide');
    gameView.classList.remove('hide');

    gameMode = homeModeSelect.value;
    localStorage.setItem('xoxo-mode', gameMode);

    // Update compact mode badge
    const labels = {
      pvp: 'PvP',
      'ai-easy': 'AI · Easy',
      'ai-medium': 'AI · Medium',
      'ai-unbeatable': 'AI · ∞',
    };
    currentModeDisplay.textContent = labels[gameMode] || 'PvP';

    beginMatch();
  }

  playGameBtn.addEventListener('click', () => {
    soundSynth.playClick();
    showGameScreen();
  });

  backHomeBtn.addEventListener('click', () => {
    soundSynth.playClick();
    showHomeScreen();
  });

  // ── Modals ───────────────────────────────────
  function showChoiceModal() {
    gameActive = false;
    openModal(choiceModal);
  }

  function hideChoiceModal() { closeModal(choiceModal); }

  function saveCurrentMatchHistory() {
    localStorage.setItem('xoxo-last-match', JSON.stringify(currentMatchHistory));
  }

  function showResultModal(title, sub, cls) {
    resultTitle.textContent = title;
    resultTitle.className = `modal-title result-title ${cls}`;
    resultSub.textContent  = sub;
    resultModal.classList.remove('celebrate');
    if (cls !== 'winner-draw') resultModal.classList.add('celebrate');
    const delay = prefersReducedMotion ? 0 : 600;
    setTimeout(() => { if (!gameActive) openModal(resultModal); }, delay);
  }

  function hideResultModal() {
    resultModal.classList.remove('celebrate');
    closeModal(resultModal);
  }

  function renderMoveReview() {
    const rows = currentMatchHistory.length
      ? currentMatchHistory
      : [...historyLog.children].filter(node => !node.classList?.contains('history-empty')).map(node => ({ text: node.textContent.trim() }));

    movesReviewList.innerHTML = '';

    if (!rows.length) {
      movesReviewList.innerHTML = '<p class="history-empty">No moves recorded yet.</p>';
      return;
    }

    rows.forEach((entry, index) => {
      const item = document.createElement('div');
      item.className = 'move-review-item';
      if (entry.text.includes('🏆')) item.classList.add('winner-highlight');
      const step = document.createElement('span');
      step.className = 'move-review-step';
      step.textContent = `#${index + 1}`;
      const text = document.createElement('span');
      text.className = 'move-review-text';
      text.textContent = entry.text || 'Game event';
      item.append(step, text);
      movesReviewList.appendChild(item);
    });
  }

  function showMovesModal() {
    renderMoveReview();
    hideResultModal();
    openModal(movesModal);
  }

  function hideMovesModal() { closeModal(movesModal); }

  chooseXBtn.addEventListener('click', () => {
    soundSynth.playClick();
    humanPlayer = 'X'; aiPlayer = 'O';
    hideChoiceModal();
    startGame();
  });

  chooseOBtn.addEventListener('click', () => {
    soundSynth.playClick();
    humanPlayer = 'O'; aiPlayer = 'X';
    hideChoiceModal();
    startGame();
  });

  viewMovesBtn.addEventListener('click', () => {
    soundSynth.playClick();
    showMovesModal();
  });

  playAgainBtn.addEventListener('click', () => {
    soundSynth.playClick();
    hideResultModal();
    beginMatch();
  });

  exitGameBtn.addEventListener('click', () => {
    soundSynth.playClick();
    hideResultModal();
    showHomeScreen();
  });

  closeMovesBtn.addEventListener('click', () => {
    soundSynth.playClick();
    hideMovesModal();
    openModal(resultModal);
  });

  movesBackBtn.addEventListener('click', () => {
    soundSynth.playClick();
    hideMovesModal();
    openModal(resultModal);
  });

  // ── Scoreboard ───────────────────────────────
  function renderScores() {
    scoreXEl.textContent    = scores.x;
    scoreOEl.textContent    = scores.o;
    scoreDrawEl.textContent = scores.draw;
  }

  function updateScoreLabels() {
    const isAi = isAiMode();
    if (isAi) {
      scoreXLabel.textContent = humanPlayer === 'X' ? 'YOU (X)'    : 'CPU (X)';
      scoreOLabel.textContent = humanPlayer === 'O' ? 'YOU (O)'    : 'CPU (O)';
    } else {
      scoreXLabel.textContent = 'PLAYER X';
      scoreOLabel.textContent = 'PLAYER O';
    }
  }

  // ── Game Status Display ──────────────────────
  function renderStatus(type = 'turn') {
    if (type === 'win') {
      activeTurnBadge.textContent = `${currentPlayer} WINS!`;
      activeTurnBadge.className = `turn-badge ${currentPlayer === 'X' ? 'x-turn' : 'o-turn'}`;
    } else if (type === 'draw') {
      activeTurnBadge.textContent = 'TIE';
      activeTurnBadge.className = 'turn-badge';
      activeTurnBadge.style.cssText = 'color:var(--text-muted);border-color:var(--text-muted);background:rgba(255,255,255,.05)';
    } else {
      activeTurnBadge.textContent = currentPlayer;
      activeTurnBadge.className = `turn-badge ${currentPlayer === 'X' ? 'x-turn' : 'o-turn'}`;
      activeTurnBadge.style.cssText = '';
    }
  }

  // ── Hover Previews ───────────────────────────
  function updatePreviews() {
    cells.forEach(cell => {
      cell.classList.remove('preview-x', 'preview-o');
      if (gameActive && !cell.classList.contains('marked') && !isAiProcessing) {
        cell.classList.add(currentPlayer === 'X' ? 'preview-x' : 'preview-o');
      }
    });
  }

  // ── History Log ──────────────────────────────
  function appendLog(msg, cls) {
    const empty = historyLog.querySelector('.history-empty');
    if (empty) empty.remove();
    const row  = document.createElement('div');
    row.className = `history-item ${cls || ''}`;
    const num  = document.createElement('span');
    num.textContent = `#${historyLog.children.length + 1}`;
    const txt  = document.createElement('span');
    txt.textContent = msg;
    row.append(num, txt);
    historyLog.appendChild(row);
    historyLog.scrollTop = historyLog.scrollHeight;

    currentMatchHistory.push({ text: msg, tone: cls || 'history-item-system' });
    saveCurrentMatchHistory();
  }

  function clearHistoryLog() {
    currentMatchHistory = [];
    saveCurrentMatchHistory();
    historyLog.innerHTML = '<p class="history-empty">No moves yet. Start playing!</p>';
  }

  // ── Core Game Flow ───────────────────────────
  function isAiMode() { return gameMode.startsWith('ai-'); }
  function isRecycleMode() { return true; }

  function resetRecycleOrder() {
    recycleOrder = { X: [], O: [] };
  }

  function startGame() {
    board.fill(null);
    currentPlayer    = 'X';
    gameActive       = true;
    isAiProcessing   = false;
    moveHistoryStack = [];
    currentMatchHistory = [];
    resetRecycleOrder();

    boardEl.classList.remove('ai-thinking');
    undoBtn.disabled = true;

    cells.forEach((c, i) => {
      c.textContent = '';
      c.className   = 'grid-cell';
      c.setAttribute('aria-label', `Cell ${i + 1}, Empty`);
    });

    clearHistoryLog();
    updateScoreLabels();
    renderStatus();
    updatePreviews();
    appendLog('Match started – Player X goes first.', 'history-item-system');

    if (isAiMode() && humanPlayer === 'O') {
      currentPlayer = 'O';
      renderStatus();
      queueAiTurn();
    }
  }

  function scheduleAiTurn() {
    if (!gameActive || !isAiMode() || currentPlayer !== aiPlayer || isAiProcessing) return;

    isAiProcessing = true;
    boardEl.classList.add('ai-thinking');
    updatePreviews();

    window.setTimeout(() => {
      if (!gameActive) {
        isAiProcessing = false;
        boardEl.classList.remove('ai-thinking');
        return;
      }

      const mv = getAiMove();
      isAiProcessing = false;
      boardEl.classList.remove('ai-thinking');

      if (mv !== -1) {
        makeMove(mv, 'ai');
      } else {
        boardEl.classList.remove('ai-thinking');
      }
    }, 520);
  }

  function queueAiTurn() {
    window.setTimeout(() => {
      if (gameActive && isAiMode() && currentPlayer === aiPlayer && !isAiProcessing) {
        scheduleAiTurn();
      }
    }, 220);
  }

  function makeMove(idx, origin = 'human') {
    if (board[idx] !== null || !gameActive) return false;

    if (origin === 'human') {
      if (isAiProcessing) return false;
      if (isAiMode() && currentPlayer === aiPlayer) return false;
    } else if (origin === 'ai') {
      if (!isAiMode() || currentPlayer !== aiPlayer) return false;
    }

    moveHistoryStack.push({ boardState: [...board], currentPlayer, gameActive });
    undoBtn.disabled = false;

    board[idx] = currentPlayer;
    recycleOrder[currentPlayer].push(idx);

    if (isRecycleMode() && recycleOrder[currentPlayer].length > 3) {
      const expiredIndex = recycleOrder[currentPlayer].shift();
      board[expiredIndex] = null;

      const expiredCell = document.getElementById(`cell-${expiredIndex}`);
      if (expiredCell) {
        expiredCell.classList.add('recycle-removal');
        setTimeout(() => {
          expiredCell.textContent = '';
          expiredCell.classList.remove('marked', 'marked-x', 'marked-o', 'recycle-removal');
          expiredCell.setAttribute('aria-label', `Cell ${expiredIndex + 1}, Empty`);
        }, 220);
      }
    }

    const cell = document.getElementById(`cell-${idx}`);
    cell.textContent = currentPlayer;
    cell.classList.add('marked', currentPlayer === 'X' ? 'marked-x' : 'marked-o');
    cell.setAttribute('aria-label', `Cell ${idx + 1}, ${currentPlayer}`);

    soundSynth.playMove(currentPlayer);
    const r = Math.floor(idx / 3) + 1, c = (idx % 3) + 1;
    appendLog(`Player ${currentPlayer} → R${r}C${c}`, currentPlayer === 'X' ? 'history-item-x' : 'history-item-o');

    const win = checkWinner(board);
    if (win) { handleWin(win); return true; }
    if (!board.includes(null)) { handleDraw(); return true; }

    currentPlayer = currentPlayer === 'X' ? 'O' : 'X';
    renderStatus();
    updatePreviews();

    if (gameActive && isAiMode() && currentPlayer === aiPlayer) {
      queueAiTurn();
    }
    return true;
  }

  // ── Win / Draw ───────────────────────────────
  function checkWinner(b) {
    for (const [a, c, d] of WINS) {
      if (b[a] && b[a] === b[c] && b[a] === b[d]) return { winner: b[a], combo: [a, c, d] };
    }
    return null;
  }

  function handleWin(res) {
    gameActive = false;
    gamesPlayed++;
    if (gamesPlayed >= 1) gameActionsContainer.classList.remove('hide');

    res.combo.forEach(i => document.getElementById(`cell-${i}`).classList.add('winning-cell'));

    if (res.winner === 'X') scores.x++; else scores.o++;
    localStorage.setItem('xoxo-scores', JSON.stringify(scores));
    renderScores();
    soundSynth.playWin();
    if (!prefersReducedMotion) confetti.spawn(currentTheme);
    renderStatus('win');
    appendLog(`🏆 Player ${res.winner} wins!`, 'history-item-system');
    updatePreviews();

    const cls = res.winner === 'X' ? 'winner-x' : 'winner-o';
    let title, sub;
    if (isAiMode()) {
      if (res.winner === humanPlayer) { title = 'You Win! 🎉'; sub = 'You beat the AI!'; }
      else                           { title = 'CPU Wins!';   sub = 'Better luck next time!'; }
    } else {
      title = `Player ${res.winner} Wins! 🏆`;
      sub   = 'Congratulations on the win!';
    }
    showResultModal(title, sub, cls);
  }

  function handleDraw() {
    gameActive = false;
    gamesPlayed++;
    if (gamesPlayed >= 1) gameActionsContainer.classList.remove('hide');

    scores.draw++;
    localStorage.setItem('xoxo-scores', JSON.stringify(scores));
    renderScores();
    soundSynth.playDraw();
    renderStatus('draw');
    appendLog("It's a draw!", 'history-item-system');
    updatePreviews();
    showResultModal('Game Tie 🤝', "No moves left — well played by both!", 'winner-draw');
  }

  // ── AI ───────────────────────────────────────
  function getAiMove() {
    if (gameMode === 'ai-easy') return easyMove();
    if (gameMode === 'ai-medium') return mediumMove();
    if (gameMode === 'ai-unbeatable') return unbeatableMove();
    return -1;
  }

  function easyMove() {
    const free = board.map((v, i) => v === null ? i : -1).filter(i => i !== -1);
    if (!free.length) return -1;

    const safeWins = free.filter(index => {
      const next = [...board];
      next[index] = aiPlayer;
      return checkWinner(next)?.winner === aiPlayer;
    });
    if (safeWins.length) return safeWins[0];

    const mustBlock = free.filter(index => {
      const next = [...board];
      next[index] = humanPlayer;
      return checkWinner(next)?.winner === humanPlayer;
    });
    if (mustBlock.length) return mustBlock[0];

    const preferred = [4, 0, 2, 6, 8, 1, 3, 5, 7];
    const pick = preferred.find(index => board[index] === null);
    return pick !== undefined ? pick : free[Math.floor(Math.random() * free.length)];
  }

  function mediumMove() {
    for (const combo of WINS) {
      const aiWin = winCell(board, combo, aiPlayer);
      if (aiWin !== null) return aiWin;
    }

    for (const combo of WINS) {
      const playerThreat = winCell(board, combo, humanPlayer);
      if (playerThreat !== null) return playerThreat;
    }

    const center = 4;
    if (board[center] === null) return center;

    const strongCorners = [0, 2, 6, 8].filter(i => board[i] === null);
    if (strongCorners.length) {
      return strongCorners[Math.floor(Math.random() * strongCorners.length)];
    }

    return easyMove();
  }

  function unbeatableMove() {
    let bestVal = -Infinity, bestMove = -1;
    for (let i = 0; i < 9; i++) {
      if (board[i] === null) {
        board[i] = aiPlayer;
        const val = minimax(board, 0, false);
        board[i] = null;
        if (val > bestVal) { bestVal = val; bestMove = i; }
      }
    }
    return bestMove;
  }

  function minimax(b, depth, maximising) {
    const res = checkWinner(b);
    if (res) return res.winner === aiPlayer ? 10 - depth : depth - 10;
    if (!b.includes(null)) return 0;
    if (maximising) {
      let best = -Infinity;
      for (let i = 0; i < 9; i++) {
        if (b[i] === null) { b[i] = aiPlayer;    best = Math.max(best, minimax(b, depth+1, false)); b[i] = null; }
      }
      return best;
    } else {
      let best = Infinity;
      for (let i = 0; i < 9; i++) {
        if (b[i] === null) { b[i] = humanPlayer; best = Math.min(best, minimax(b, depth+1, true));  b[i] = null; }
      }
      return best;
    }
  }

  function winCell(b, combo, player) {
    const vals = combo.map(i => b[i]);
    if (vals.filter(v => v === player).length === 2 && vals.includes(null))
      return combo[vals.indexOf(null)];
    return null;
  }

  // ── Action Buttons ───────────────────────────
  undoBtn.addEventListener('click', () => {
    if (!moveHistoryStack.length || isAiProcessing) { soundSynth.playError(); return; }
    soundSynth.playClick();

    const popCount = isAiMode() && moveHistoryStack.length >= 2 ? 2 : 1;
    let state;
    for (let i = 0; i < popCount; i++) state = moveHistoryStack.pop();
    restoreState(state);
    if (!moveHistoryStack.length) undoBtn.disabled = true;
    appendLog('Undo applied', 'history-item-system');
  });

  function restoreState(s) {
    board = s.boardState; currentPlayer = s.currentPlayer; gameActive = s.gameActive;
    cells.forEach((cell, i) => {
      cell.className   = 'grid-cell';
      cell.textContent = board[i] || '';
      if (board[i] === 'X') cell.classList.add('marked', 'marked-x');
      if (board[i] === 'O') cell.classList.add('marked', 'marked-o');
      cell.setAttribute('aria-label', `Cell ${i + 1}, ${board[i] || 'Empty'}`);
    });
    renderStatus(); updatePreviews();
  }

  restartBtn.addEventListener('click', () => {
    soundSynth.playClick();
    hideResultModal();
    beginMatch();
  });

  resetScoreBtn.addEventListener('click', () => {
    soundSynth.playClick();
    scores = { x: 0, o: 0, draw: 0 };
    localStorage.setItem('xoxo-scores', JSON.stringify(scores));
    renderScores();
    appendLog('Scores reset', 'history-item-system');
  });

  // ── Grid Interaction ─────────────────────────
  const ARROW_MAP = {
    ArrowUp: -3, ArrowDown: 3, ArrowLeft: -1, ArrowRight: 1
  };

  cells.forEach(cell => {
    const idx = parseInt(cell.dataset.index);
    cell.addEventListener('click', () => {
      if (board[idx] !== null && gameActive) soundSynth.playError();
      makeMove(idx);
    });
    cell.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (board[idx] !== null) soundSynth.playError();
        makeMove(idx);
        return;
      }
      if (ARROW_MAP[e.key]) {
        e.preventDefault();
        const next = idx + ARROW_MAP[e.key];
        if (next >= 0 && next < 9) document.getElementById(`cell-${next}`).focus();
      }
    });
  });

  // ── Boot ─────────────────────────────────────
  loadSettings();
  renderStatus();
  updatePreviews();
});
