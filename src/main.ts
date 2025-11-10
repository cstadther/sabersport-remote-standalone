import './style.css'

interface TimerState {
  remainingSeconds: number;
  isRunning: boolean;
  selectedDuration: number;
}

interface ScoreAction {
  team: 1 | 2;
  action: string;
  points: number;
  timestamp: number;
}

interface ScoreState {
  team1Score: number;
  team2Score: number;
  team1Name: string;
  team2Name: string;
  team1Violations: number;
  team2Violations: number;
  team1Cards: { white: boolean; yellow: boolean; red: boolean; black: boolean };
  team2Cards: { white: boolean; yellow: boolean; red: boolean; black: boolean };
  history: ScoreAction[];
  quickPointsMode: boolean;
}

const TIMER_STORAGE_KEY = 'countdown-timer-state';
const SCORE_STORAGE_KEY = 'countdown-timer-scores';

const ACTIONS = [
  { code: 'A', name: 'Headshot', points: 3 },
  { code: 'C', name: 'Clean', points: 3 },
  { code: 'D', name: 'Disarm', points: 3 },
  { code: 'F', name: 'First Contact', points: 1 },
  { code: 'I', name: 'Indirect', points: 1 },
  { code: 'N', name: 'Intercept', points: 3 },
  { code: 'P', name: 'Priority', points: 3 },
  { code: 'R', name: 'Counter Attack', points: 5 },
  { code: 'S3', name: 'Violation', points: 3 },
  { code: 'S5', name: 'Violation', points: 5 },
  { code: 'V', name: 'Head Shot Override', points: 1 },
  { code: 'H', name: 'Concession', points: 1 },
  { code: 'O', name: 'Out of Bounds', points: 3 },
];

class CountdownTimer {
  private remainingSeconds: number = 90;
  private isRunning: boolean = false;
  private intervalId: number | null = null;
  private selectedDuration: number = 90;

  // Score tracking
  private team1Score: number = 0;
  private team2Score: number = 0;
  private team1Name: string = 'Player 1';
  private team2Name: string = 'Player 2';
  private team1Violations: number = 0;
  private team2Violations: number = 0;
  private team1Cards = { white: false, yellow: false, red: false, black: false };
  private team2Cards = { white: false, yellow: false, red: false, black: false };
  private actionHistory: ScoreAction[] = [];
  private quickPointsMode: boolean = false;

  private displayElement: HTMLElement;
  private toggleButton: HTMLButtonElement;
  private preset90Button: HTMLButtonElement;
  private preset60Button: HTMLButtonElement;
  private addMinButton: HTMLButtonElement;
  private subMinButton: HTMLButtonElement;
  private addSecButton: HTMLButtonElement;
  private subSecButton: HTMLButtonElement;
  private undoButton: HTMLButtonElement;
  private resetButton: HTMLButtonElement;
  private team1ScoreElement: HTMLElement;
  private team2ScoreElement: HTMLElement;
  private team1NameInput: HTMLInputElement;
  private team2NameInput: HTMLInputElement;
  private team1AddButton: HTMLButtonElement;
  private team2AddButton: HTMLButtonElement;
  private team1SubButton: HTMLButtonElement;
  private team2SubButton: HTMLButtonElement;
  private team1ViolationsElement: HTMLElement;
  private team2ViolationsElement: HTMLElement;
  private team1ViolationsPlusBtn: HTMLButtonElement;
  private team1ViolationsMinusBtn: HTMLButtonElement;
  private team2ViolationsPlusBtn: HTMLButtonElement;
  private team2ViolationsMinusBtn: HTMLButtonElement;
  private randomPriorityBtn: HTMLButtonElement;
  private quickPointsToggle: HTMLInputElement;
  private modal: HTMLElement;
  private modalTitle: HTMLElement;
  private currentTeam: 1 | 2 | null = null;
  private isRandomizing: boolean = false;

  constructor() {
    this.createUI();
    this.displayElement = document.getElementById('timer-display')!;
    this.toggleButton = document.getElementById('toggle-btn') as HTMLButtonElement;
    this.preset90Button = document.getElementById('preset-90') as HTMLButtonElement;
    this.preset60Button = document.getElementById('preset-60') as HTMLButtonElement;
    this.addMinButton = document.getElementById('add-min-btn') as HTMLButtonElement;
    this.subMinButton = document.getElementById('sub-min-btn') as HTMLButtonElement;
    this.addSecButton = document.getElementById('add-sec-btn') as HTMLButtonElement;
    this.subSecButton = document.getElementById('sub-sec-btn') as HTMLButtonElement;
    this.undoButton = document.getElementById('undo-btn') as HTMLButtonElement;
    this.resetButton = document.getElementById('reset-btn') as HTMLButtonElement;
    this.team1ScoreElement = document.getElementById('team1-score')!;
    this.team2ScoreElement = document.getElementById('team2-score')!;
    this.team1NameInput = document.getElementById('team1-name') as HTMLInputElement;
    this.team2NameInput = document.getElementById('team2-name') as HTMLInputElement;
    this.team1AddButton = document.getElementById('team1-add') as HTMLButtonElement;
    this.team2AddButton = document.getElementById('team2-add') as HTMLButtonElement;
    this.team1SubButton = document.getElementById('team1-sub') as HTMLButtonElement;
    this.team2SubButton = document.getElementById('team2-sub') as HTMLButtonElement;
    this.team1ViolationsElement = document.getElementById('team1-violations')!;
    this.team2ViolationsElement = document.getElementById('team2-violations')!;
    this.team1ViolationsPlusBtn = document.getElementById('team1-violations-plus') as HTMLButtonElement;
    this.team1ViolationsMinusBtn = document.getElementById('team1-violations-minus') as HTMLButtonElement;
    this.team2ViolationsPlusBtn = document.getElementById('team2-violations-plus') as HTMLButtonElement;
    this.team2ViolationsMinusBtn = document.getElementById('team2-violations-minus') as HTMLButtonElement;
    this.randomPriorityBtn = document.getElementById('random-priority-btn') as HTMLButtonElement;
    this.quickPointsToggle = document.getElementById('quick-points-toggle') as HTMLInputElement;
    this.modal = document.getElementById('action-modal')!;
    this.modalTitle = document.getElementById('modal-title')!;

    this.loadTimerState();
    this.loadScoreState();
    this.attachEventListeners();
    this.updateDisplay();
    this.updateButtons();
    this.updateScoreDisplay();
    this.updateCardDisplay();
    this.updateScoreButtonsDisplay();

    // Resume timer if it was running
    if (this.isRunning) {
      this.start();
    }
  }

  private createUI(): void {
    document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
      <div class="timer-container">
        <h1>Lightspeed Scorekeeper</h1>

        <div class="score-mode-toggle">
          <label class="toggle-label">
            <span class="toggle-text">Quick Points Mode</span>
            <input type="checkbox" id="quick-points-toggle" />
            <span class="toggle-slider"></span>
          </label>
        </div>

        <div class="scores-container">
          <div class="score-box team1">
            <input type="text" id="team1-name" class="team-name-input" value="Player 1" maxlength="20" />
            <div id="team1-score" class="score">0</div>
            <div class="score-buttons">
              <button id="team1-sub" class="sub-score-btn">-</button>
              <button id="team1-add" class="add-score-btn">+ Add Score</button>
            </div>
            <div class="violations-section">
              <span class="violations-label">Minor Violations</span>
              <div class="violations-controls">
                <button id="team1-violations-minus" class="violations-btn">-</button>
                <span id="team1-violations" class="violations-count">0</span>
                <button id="team1-violations-plus" class="violations-btn">+</button>
              </div>
            </div>
            <div class="cards-section">
              <button class="card-toggle white" data-team="1" data-card="white"></button>
              <button class="card-toggle yellow" data-team="1" data-card="yellow"></button>
              <button class="card-toggle red" data-team="1" data-card="red"></button>
              <button class="card-toggle black" data-team="1" data-card="black"></button>
            </div>
          </div>

          <div class="score-box team2">
            <input type="text" id="team2-name" class="team-name-input" value="Player 2" maxlength="20" />
            <div id="team2-score" class="score">0</div>
            <div class="score-buttons">
              <button id="team2-sub" class="sub-score-btn">-</button>
              <button id="team2-add" class="add-score-btn">+ Add Score</button>
            </div>
            <div class="violations-section">
              <span class="violations-label">Minor Violations</span>
              <div class="violations-controls">
                <button id="team2-violations-minus" class="violations-btn">-</button>
                <span id="team2-violations" class="violations-count">0</span>
                <button id="team2-violations-plus" class="violations-btn">+</button>
              </div>
            </div>
            <div class="cards-section">
              <button class="card-toggle white" data-team="2" data-card="white"></button>
              <button class="card-toggle yellow" data-team="2" data-card="yellow"></button>
              <button class="card-toggle red" data-team="2" data-card="red"></button>
              <button class="card-toggle black" data-team="2" data-card="black"></button>
            </div>
          </div>
        </div>

        <div class="undo-container">
          <button id="undo-btn" class="undo-btn" disabled>↶ Undo</button>
          <button id="reset-btn" class="reset-btn">Reset Scores</button>
        </div>

        <div class="random-priority-container">
          <button id="random-priority-btn" class="random-priority-btn">Random Priority</button>
          <div id="priority-result" class="priority-result"></div>
        </div>

        <div id="timer-display" class="timer-display">00:00</div>

        <div class="manual-controls">
          <div class="time-adjust">
            <label>Min</label>
            <div class="adjust-buttons">
              <button id="sub-min-btn" class="adjust-btn">-</button>
              <button id="add-min-btn" class="adjust-btn">+</button>
            </div>
          </div>
          <div class="time-adjust">
            <label>Sec</label>
            <div class="adjust-buttons">
              <button id="sub-sec-btn" class="adjust-btn">-</button>
              <button id="add-sec-btn" class="adjust-btn">+</button>
            </div>
          </div>
        </div>

        <div class="preset-buttons">
          <button id="preset-90" class="preset-btn">1:30</button>
          <button id="preset-60" class="preset-btn">1:00</button>
        </div>

        <div class="control-buttons">
          <button id="toggle-btn" class="control-btn toggle-btn">Start</button>
        </div>

        <!-- Action Selection Modal -->
        <div id="action-modal" class="modal">
          <div class="modal-content">
            <div class="modal-header">
              <h2 id="modal-title">Select Action</h2>
              <button class="modal-close">&times;</button>
            </div>
            <div class="modal-body">
              ${ACTIONS.map(action => `
                <button class="action-option" data-action="${action.code}" data-points="${action.points}">
                  <span class="action-code">${action.code}</span>
                  <span class="action-name">${action.name}</span>
                  <span class="action-pts">+${action.points}</span>
                </button>
              `).join('')}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  private attachEventListeners(): void {
    this.toggleButton.addEventListener('click', () => this.toggleTimer());
    this.preset90Button.addEventListener('click', () => this.setDuration(90));
    this.preset60Button.addEventListener('click', () => this.setDuration(60));
    this.addMinButton.addEventListener('click', () => this.adjustTime(60));
    this.subMinButton.addEventListener('click', () => this.adjustTime(-60));
    this.addSecButton.addEventListener('click', () => this.adjustTime(1));
    this.subSecButton.addEventListener('click', () => this.adjustTime(-1));
    this.undoButton.addEventListener('click', () => this.undoLastAction());
    this.resetButton.addEventListener('click', () => this.resetScores());

    // Team name inputs
    this.team1NameInput.addEventListener('change', (e) => {
      this.team1Name = (e.target as HTMLInputElement).value || 'Team 1';
      this.saveScoreState();
    });
    this.team2NameInput.addEventListener('change', (e) => {
      this.team2Name = (e.target as HTMLInputElement).value || 'Team 2';
      this.saveScoreState();
    });

    // Quick points toggle
    this.quickPointsToggle.addEventListener('change', () => {
      this.quickPointsMode = this.quickPointsToggle.checked;
      this.updateScoreButtonsDisplay();
      this.saveScoreState();
    });

    // Team 1 score buttons
    this.team1AddButton.addEventListener('click', () => {
      if (this.quickPointsMode) {
        this.quickAddPoints(1, 1);
      } else {
        this.openModal(1);
      }
    });

    this.team1SubButton.addEventListener('click', () => {
      this.quickAddPoints(1, -1);
    });

    // Team 2 score buttons
    this.team2AddButton.addEventListener('click', () => {
      if (this.quickPointsMode) {
        this.quickAddPoints(2, 1);
      } else {
        this.openModal(2);
      }
    });

    this.team2SubButton.addEventListener('click', () => {
      this.quickAddPoints(2, -1);
    });

    // Modal close button
    const closeBtn = document.querySelector('.modal-close') as HTMLButtonElement;
    closeBtn.addEventListener('click', () => this.closeModal());

    // Close modal when clicking outside
    this.modal.addEventListener('click', (e) => {
      if (e.target === this.modal) {
        this.closeModal();
      }
    });

    // Action option buttons
    document.querySelectorAll('.action-option').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const button = e.currentTarget as HTMLButtonElement;
        const action = button.dataset.action!;
        const points = parseInt(button.dataset.points!);
        if (this.currentTeam) {
          this.addScore(this.currentTeam, action, points);
          this.closeModal();
        }
      });
    });

    // Violations buttons
    this.team1ViolationsPlusBtn.addEventListener('click', () => this.adjustViolations(1, 1));
    this.team1ViolationsMinusBtn.addEventListener('click', () => this.adjustViolations(1, -1));
    this.team2ViolationsPlusBtn.addEventListener('click', () => this.adjustViolations(2, 1));
    this.team2ViolationsMinusBtn.addEventListener('click', () => this.adjustViolations(2, -1));

    // Card toggle buttons
    document.querySelectorAll('.card-toggle').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const button = e.currentTarget as HTMLButtonElement;
        const team = parseInt(button.dataset.team!) as 1 | 2;
        const card = button.dataset.card! as 'white' | 'yellow' | 'red' | 'black';
        this.toggleCard(team, card);
      });
    });

    // Random priority button
    this.randomPriorityBtn.addEventListener('click', () => this.randomizePriority());
  }

  private openModal(team: 1 | 2): void {
    this.currentTeam = team;
    this.modalTitle.textContent = `Select Action for ${team === 1 ? this.team1Name : this.team2Name}`;
    this.modal.classList.add('active');
    document.body.style.overflow = 'hidden'; // Prevent background scrolling
  }

  private closeModal(): void {
    this.currentTeam = null;
    this.modal.classList.remove('active');
    document.body.style.overflow = ''; // Restore scrolling
  }

  private addScore(team: 1 | 2, action: string, points: number): void {
    const scoreAction: ScoreAction = {
      team,
      action,
      points,
      timestamp: Date.now()
    };

    this.actionHistory.push(scoreAction);

    if (team === 1) {
      this.team1Score += points;
    } else {
      this.team2Score += points;
    }

    this.updateScoreDisplay();
    this.saveScoreState();
  }

  private quickAddPoints(team: 1 | 2, points: number): void {
    // Prevent negative scores
    if (team === 1 && this.team1Score + points < 0) return;
    if (team === 2 && this.team2Score + points < 0) return;

    const scoreAction: ScoreAction = {
      team,
      action: points > 0 ? 'Quick +' : 'Quick -',
      points,
      timestamp: Date.now()
    };

    this.actionHistory.push(scoreAction);

    if (team === 1) {
      this.team1Score += points;
    } else {
      this.team2Score += points;
    }

    this.updateScoreDisplay();
    this.saveScoreState();
  }

  private updateScoreButtonsDisplay(): void {
    // Update button text and visibility based on mode
    if (this.quickPointsMode) {
      this.team1AddButton.textContent = '+';
      this.team2AddButton.textContent = '+';
      this.team1SubButton.style.display = 'block';
      this.team2SubButton.style.display = 'block';
      this.team1AddButton.classList.add('quick-mode');
      this.team2AddButton.classList.add('quick-mode');

      // Hide only undo button in quick mode, keep reset visible
      this.undoButton.style.display = 'none';
    } else {
      this.team1AddButton.textContent = '+ Add Score';
      this.team2AddButton.textContent = '+ Add Score';
      this.team1SubButton.style.display = 'none';
      this.team2SubButton.style.display = 'none';
      this.team1AddButton.classList.remove('quick-mode');
      this.team2AddButton.classList.remove('quick-mode');

      // Show undo button in action menu mode
      this.undoButton.style.display = 'inline-block';
    }
  }

  private undoLastAction(): void {
    const lastAction = this.actionHistory.pop();
    if (!lastAction) return;

    if (lastAction.team === 1) {
      this.team1Score = Math.max(0, this.team1Score - lastAction.points);
    } else {
      this.team2Score = Math.max(0, this.team2Score - lastAction.points);
    }

    this.updateScoreDisplay();
    this.saveScoreState();
  }

  private resetScores(): void {
    // Confirm before resetting
    if (this.team1Score > 0 || this.team2Score > 0 || this.team1Violations > 0 || this.team2Violations > 0 || this.actionHistory.length > 0) {
      if (!confirm('Reset all scores, violations, cards, and action history? This cannot be undone.')) {
        return;
      }
    }

    // Reset all score data
    this.team1Score = 0;
    this.team2Score = 0;
    this.team1Violations = 0;
    this.team2Violations = 0;
    this.team1Cards = { white: false, yellow: false, red: false, black: false };
    this.team2Cards = { white: false, yellow: false, red: false, black: false };
    this.actionHistory = [];

    // Update display and save
    this.updateScoreDisplay();
    this.updateCardDisplay();
    this.saveScoreState();
  }

  private updateScoreDisplay(): void {
    this.team1ScoreElement.textContent = this.team1Score.toString();
    this.team2ScoreElement.textContent = this.team2Score.toString();
    this.team1ViolationsElement.textContent = this.team1Violations.toString();
    this.team2ViolationsElement.textContent = this.team2Violations.toString();
    this.undoButton.disabled = this.actionHistory.length === 0;
  }

  private adjustViolations(team: 1 | 2, delta: number): void {
    if (team === 1) {
      this.team1Violations = Math.max(0, this.team1Violations + delta);
    } else {
      this.team2Violations = Math.max(0, this.team2Violations + delta);
    }
    this.updateScoreDisplay();
    this.saveScoreState();
  }

  private toggleCard(team: 1 | 2, card: 'white' | 'yellow' | 'red' | 'black'): void {
    if (team === 1) {
      this.team1Cards[card] = !this.team1Cards[card];
    } else {
      this.team2Cards[card] = !this.team2Cards[card];
    }
    this.updateCardDisplay();
    this.saveScoreState();
  }

  private updateCardDisplay(): void {
    // Update team 1 cards
    document.querySelectorAll('[data-team="1"].card-toggle').forEach(btn => {
      const button = btn as HTMLButtonElement;
      const card = button.dataset.card! as 'white' | 'yellow' | 'red' | 'black';
      button.classList.toggle('active', this.team1Cards[card]);
    });

    // Update team 2 cards
    document.querySelectorAll('[data-team="2"].card-toggle').forEach(btn => {
      const button = btn as HTMLButtonElement;
      const card = button.dataset.card! as 'white' | 'yellow' | 'red' | 'black';
      button.classList.toggle('active', this.team2Cards[card]);
    });
  }

  private async randomizePriority(): Promise<void> {
    if (this.isRandomizing) return;

    this.isRandomizing = true;
    this.randomPriorityBtn.disabled = true;

    const resultElement = document.getElementById('priority-result')!;
    resultElement.textContent = '';
    resultElement.className = 'priority-result';

    // Randomization animation - flash between teams
    const iterations = 15;
    let currentTeam: 1 | 2 = 1;

    for (let i = 0; i < iterations; i++) {
      currentTeam = currentTeam === 1 ? 2 : 1;
      const teamName = currentTeam === 1 ? this.team1Name : this.team2Name;
      resultElement.textContent = teamName;
      resultElement.className = `priority-result flashing team${currentTeam}`;

      // Slow down the animation as we approach the end
      const delay = 50 + (i * 30);
      await new Promise(resolve => setTimeout(resolve, delay));
    }

    // Final random selection
    const finalTeam = Math.random() < 0.5 ? 1 : 2;
    const finalTeamName = finalTeam === 1 ? this.team1Name : this.team2Name;

    resultElement.textContent = finalTeamName;
    resultElement.className = `priority-result selected team${finalTeam}`;

    // Vibrate on selection
    if ('vibrate' in navigator) {
      navigator.vibrate(200);
    }

    // Re-enable button after a delay
    setTimeout(() => {
      this.isRandomizing = false;
      this.randomPriorityBtn.disabled = false;
    }, 3000);
  }

  private setDuration(seconds: number): void {
    if (this.isRunning) {
      this.stop();
    }
    this.selectedDuration = seconds;
    this.remainingSeconds = seconds;
    this.updateDisplay();
    this.updateButtons();
    this.saveTimerState();
  }

  private adjustTime(seconds: number): void {
    if (this.isRunning) {
      return;
    }
    this.remainingSeconds = Math.max(0, this.remainingSeconds + seconds);
    this.selectedDuration = this.remainingSeconds;
    this.updateDisplay();
    this.updateButtons();
    this.saveTimerState();
  }

  private toggleTimer(): void {
    if (this.isRunning) {
      this.stop();
    } else {
      this.start();
    }
  }

  private start(): void {
    if (!this.isRunning && this.remainingSeconds > 0) {
      this.isRunning = true;
      this.intervalId = window.setInterval(() => this.tick(), 1000);
      this.updateButtons();
      this.saveTimerState();
    }
  }

  private stop(): void {
    if (this.isRunning) {
      this.isRunning = false;
      if (this.intervalId !== null) {
        clearInterval(this.intervalId);
        this.intervalId = null;
      }
      this.updateButtons();
      this.saveTimerState();
    }
  }

  private tick(): void {
    if (this.remainingSeconds > 0) {
      this.remainingSeconds--;
      this.updateDisplay();
      this.saveTimerState();
    } else {
      this.stop();
      this.playSound();
      this.vibrate();
    }
  }

  private updateDisplay(): void {
    const minutes = Math.floor(this.remainingSeconds / 60);
    const seconds = this.remainingSeconds % 60;
    this.displayElement.textContent =
      `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

    // Update display class based on time remaining
    this.displayElement.classList.remove('warning', 'danger');
    if (this.remainingSeconds <= 10 && this.remainingSeconds > 0) {
      this.displayElement.classList.add('danger');
    } else if (this.remainingSeconds <= 30) {
      this.displayElement.classList.add('warning');
    }
  }

  private updateButtons(): void {
    // Update toggle button text and state
    if (this.isRunning) {
      this.toggleButton.textContent = 'Stop';
      this.toggleButton.classList.add('running');
    } else {
      this.toggleButton.textContent = 'Start';
      this.toggleButton.classList.remove('running');
    }
    this.toggleButton.disabled = this.remainingSeconds === 0 && !this.isRunning;

    this.preset90Button.disabled = this.isRunning;
    this.preset60Button.disabled = this.isRunning;
    this.addMinButton.disabled = this.isRunning;
    this.subMinButton.disabled = this.isRunning;
    this.addSecButton.disabled = this.isRunning;
    this.subSecButton.disabled = this.isRunning;

    // Highlight selected preset
    this.preset90Button.classList.toggle('active', this.selectedDuration === 90);
    this.preset60Button.classList.toggle('active', this.selectedDuration === 60);
  }

  private playSound(): void {
    // Create a simple beep sound using Web Audio API
    const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.frequency.value = 800;
    oscillator.type = 'sine';

    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.5);
  }

  private vibrate(): void {
    // Vibrate if the device supports it (mostly mobile devices)
    if ('vibrate' in navigator) {
      // Vibrate in a pattern: vibrate for 200ms, pause 100ms, vibrate 200ms, pause 100ms, vibrate 400ms
      navigator.vibrate([200, 100, 200, 100, 400]);
    }
  }

  private saveTimerState(): void {
    const state: TimerState = {
      remainingSeconds: this.remainingSeconds,
      isRunning: this.isRunning,
      selectedDuration: this.selectedDuration
    };
    localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(state));
  }

  private loadTimerState(): void {
    const savedState = localStorage.getItem(TIMER_STORAGE_KEY);
    if (savedState) {
      try {
        const state: TimerState = JSON.parse(savedState);
        this.remainingSeconds = state.remainingSeconds;
        this.isRunning = state.isRunning;
        this.selectedDuration = state.selectedDuration;
      } catch (e) {
        console.error('Failed to load timer state:', e);
      }
    }
  }

  private saveScoreState(): void {
    const state: ScoreState = {
      team1Score: this.team1Score,
      team2Score: this.team2Score,
      team1Name: this.team1Name,
      team2Name: this.team2Name,
      team1Violations: this.team1Violations,
      team2Violations: this.team2Violations,
      team1Cards: this.team1Cards,
      team2Cards: this.team2Cards,
      history: this.actionHistory,
      quickPointsMode: this.quickPointsMode
    };
    localStorage.setItem(SCORE_STORAGE_KEY, JSON.stringify(state));
  }

  private loadScoreState(): void {
    const savedState = localStorage.getItem(SCORE_STORAGE_KEY);
    if (savedState) {
      try {
        const state: ScoreState = JSON.parse(savedState);
        this.team1Score = state.team1Score || 0;
        this.team2Score = state.team2Score || 0;
        this.team1Name = state.team1Name || 'Player 1';
        this.team2Name = state.team2Name || 'Player 2';
        this.team1Violations = state.team1Violations || 0;
        this.team2Violations = state.team2Violations || 0;
        this.team1Cards = state.team1Cards || { white: false, yellow: false, red: false, black: false };
        this.team2Cards = state.team2Cards || { white: false, yellow: false, red: false, black: false };
        this.actionHistory = state.history || [];
        this.quickPointsMode = state.quickPointsMode || false;

        // Update team name inputs
        this.team1NameInput.value = this.team1Name;
        this.team2NameInput.value = this.team2Name;

        // Update toggle checkbox
        this.quickPointsToggle.checked = this.quickPointsMode;
      } catch (e) {
        console.error('Failed to load score state:', e);
      }
    }
  }
}

// Initialize the timer when the DOM is ready
new CountdownTimer();
