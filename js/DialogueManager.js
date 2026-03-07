// Dialogue Manager Module - Config-driven dialogue system
export class DialogueManager {
  constructor(soundManager, contentPackLoader) {
    this.soundManager = soundManager;
    this.contentPackLoader = contentPackLoader;

    // State
    this.active = false;
    this.currentDialogue = null;   // The full dialogue config for this character
    this.currentStep = 0;          // Index into the dialogue lines array
    this.isTyping = false;         // Typewriter animation in progress
    this.typewriterTimer = null;   // setInterval reference
    this.fullText = '';            // Full text of current line
    this.charIndex = 0;            // Current character in typewriter
    this.typeSpeed = 30;           // ms per character (default, overridable in config)
    this.spacePause = 80;          // ms extra pause on space characters
    this.voiceSound = null;        // Sound ID for 8-bit voice blip
    this.advanceCooldown = false;  // Prevents rapid double-advance on key repeat
    this.onCloseCallback = null;   // Called when dialogue ends

    // DOM elements (grabbed after HTML is injected)
    this.overlay = null;
    this.container = null;
    this.portraitImg = null;
    this.speakerName = null;
    this.textElement = null;
    this.choicesContainer = null;
    this.continueHint = null;
    this.speechBubbles = null;

    // Bind Enter handler
    this._onKeyDown = this._handleKeyDown.bind(this);
  }

  // Call after DOM is ready
  init() {
    this.overlay = document.getElementById('dialogue-overlay');
    this.container = document.getElementById('dialogue-container');
    this.portraitImg = document.getElementById('dialogue-portrait');
    this.speakerName = document.getElementById('dialogue-speaker');
    this.textElement = document.getElementById('dialogue-text');
    this.choicesContainer = document.getElementById('dialogue-choices');
    this.continueHint = document.getElementById('dialogue-continue-hint');
    this.speechBubbles = document.getElementById('dialogue-bubbles');

    if (!this.overlay) {
      console.error('[DialogueManager] Dialogue HTML not found in DOM');
    }
  }

  // Get dialogue config for a character mesh name
  getDialogueConfig(characterMeshName) {
    const dialogues = this.contentPackLoader?.config?.dialogue;
    if (!dialogues) return null;

    // Try exact mesh name first (e.g., "main_character_1")
    if (dialogues[characterMeshName]) return dialogues[characterMeshName];

    // Try extracting character number: main_character_1 → character_1
    const match = characterMeshName.match(/(?:main_)?character_(\d+)/i);
    if (match) {
      const key = `character_${match[1]}`;
      if (dialogues[key]) return dialogues[key];
    }

    return null;
  }

  // Get portrait path for a character
  getPortraitPath(characterMeshName) {
    const config = this.getDialogueConfig(characterMeshName);
    if (config?.portrait) {
      return this.contentPackLoader.getAssetPath(config.portrait);
    }
    // Default pattern: media/character/main_character_X_portrait.webp
    const match = characterMeshName.match(/(?:main_)?character_(\d+)/i);
    if (match) {
      return this.contentPackLoader.getAssetPath(`media/character/main_character_${match[1]}_portrait.webp`);
    }
    return null;
  }

  // Start a dialogue with a character
  start(characterMeshName, onClose = null) {
    const config = this.getDialogueConfig(characterMeshName);
    if (!config || !config.lines || config.lines.length === 0) {
      return false;
    }

    this.currentDialogue = {
      ...config,
      lines: config.lines.map(line => ({
        ...line,
        choices: line.choices ? line.choices.map(c => ({ ...c })) : undefined
      }))
    };
    this.currentStep = 0;
    this.active = true;
    this.onCloseCallback = onClose;
    this.typeSpeed = config.typeSpeed || 30;
    this.voiceSound = config.voiceSound || null;

    // Check if any task linked to this dialogue has been turned in
    // If so, replace the dialogue lines with the completionResponse
    if (window.taskManager && this.contentPackLoader) {
      const tasks = this.contentPackLoader.config?.tasks || {};
      for (const [taskId, taskData] of Object.entries(tasks)) {
        if (window.taskManager.isTaskTurnedIn(taskId) && taskData.completionResponse) {
          // Check if this task's dialogue choice was in this character's dialogue
          const hasTaskChoice = config.lines.some(line =>
            line.choices?.some(c => c.action === `showTask:${taskId}`)
          );
          if (hasTaskChoice) {
            // Replace dialogue with the completion response
            this.currentDialogue.lines = [
              {
                speaker: config.defaultSpeaker || '',
                text: taskData.completionResponse
              }
            ];
            break;
          }
        }
      }
    }

    // Set portrait
    const portraitPath = this.getPortraitPath(characterMeshName);
    if (portraitPath) {
      this.portraitImg.src = portraitPath;
      this.portraitImg.style.display = 'block';
    } else {
      this.portraitImg.style.display = 'none';
    }

    // Clear previous speech bubbles
    this.speechBubbles.innerHTML = '';

    // Show overlay
    this.overlay.classList.remove('hidden');
    this.overlay.classList.add('show');
    this.container.classList.remove('hidden');
    this.container.classList.add('show');

    // Listen for Enter key
    document.addEventListener('keydown', this._onKeyDown);

    // Play start sound
    if (this.soundManager && !this.soundManager.isMuted) {
      this.soundManager.play('clickSFX');
    }

    // Show first line
    this._showCurrentLine();
    return true;
  }

  // Show the current dialogue line
  _showCurrentLine() {
    const lines = this.currentDialogue.lines;
    if (this.currentStep >= lines.length) {
      this.close();
      return;
    }

    const line = lines[this.currentStep];

    // Set speaker name
    this.speakerName.textContent = line.speaker || this.currentDialogue.defaultSpeaker || '';

    // Hide choices, show text area
    this.choicesContainer.classList.add('hidden');
    this.continueHint.classList.remove('hidden');
    this.textElement.textContent = '';

    // Portrait bounce animation
    if (this.portraitImg && this.portraitImg.style.display !== 'none') {
      this.portraitImg.classList.remove('portrait-bounce');
      // Force reflow to restart animation
      void this.portraitImg.offsetWidth;
      this.portraitImg.classList.add('portrait-bounce');
    }

    // Start typewriter
    this.fullText = line.text || '';
    this.charIndex = 0;
    this.isTyping = true;

    if (this.typewriterTimer) clearTimeout(this.typewriterTimer);
    this._typeNextChar();
  }

  // Type one character, then schedule the next via setTimeout
  _typeNextChar() {
    if (this.charIndex >= this.fullText.length) {
      this._finishTyping();
      return;
    }

    const ch = this.fullText[this.charIndex];
    this.textElement.textContent += ch;
    this.charIndex++;

    // Play voice blip on non-space characters
    if (ch !== ' ' && this.voiceSound && this.soundManager && !this.soundManager.isMuted) {
      this.soundManager.play(this.voiceSound, { volume: 0.4 });
    }

    // Add extra delay on spaces for a natural pause
    const delay = ch === ' ' ? this.typeSpeed + this.spacePause : this.typeSpeed;
    this.typewriterTimer = setTimeout(() => this._typeNextChar(), delay);
  }

  // Finish the typewriter instantly
  _finishTyping() {
    if (this.typewriterTimer) {
      clearTimeout(this.typewriterTimer);
      this.typewriterTimer = null;
    }
    this.textElement.textContent = this.fullText;
    this.isTyping = false;

    // Brief cooldown to prevent key-repeat from immediately advancing
    this.advanceCooldown = true;
    setTimeout(() => { this.advanceCooldown = false; }, 150);

    // Check if this line has choices
    const line = this.currentDialogue.lines[this.currentStep];
    if (line.choices && line.choices.length > 0) {
      this._showChoices(line.choices);
    }
  }

  // Show dialogue choices
  _showChoices(choices) {
    this.continueHint.classList.add('hidden');
    this.choicesContainer.innerHTML = '';
    this.choicesContainer.classList.remove('hidden');

    // Filter out choices for turned-in tasks (hide after Complete button is clicked, not just after collecting all)
    const visibleChoices = choices.filter(choice => {
      if (choice.action && choice.action.startsWith('showTask:') && window.taskManager) {
        // If the task linked to this choice has been turned in, hide this choice
        const taskId = choice.action.split(':')[1];
        if (window.taskManager.isTaskTurnedIn(taskId)) {
          return false;
        }
      }
      if (choice.hideWhenComplete && typeof window.taskManager !== 'undefined' && window.taskManager) {
        const taskId = choice.hideWhenComplete;
        if (window.taskManager.isTaskTurnedIn(taskId)) return false;
      }
      return true;
    });

    visibleChoices.forEach((choice, index) => {
      const btn = document.createElement('button');
      btn.className = 'dialogue-choice-btn';
      btn.textContent = choice.text;
      btn.addEventListener('click', () => {
        if (this.soundManager && !this.soundManager.isMuted) {
          // Use character-specific response voice if available
          const charVoice = this.getCharacterResponseVoice() || 'clickSFX';
          this.soundManager.play(charVoice);
        }
        this._selectChoice(choice, index);
      });
      this.choicesContainer.appendChild(btn);
    });
  }

  // Get the current character's response voice from config
  getCharacterResponseVoice() {
    if (typeof window.getLoadedCharacterConfig !== 'function') return null;
    const charConfig = window.getLoadedCharacterConfig();
    if (charConfig && charConfig.responseVoice) {
      return charConfig.responseVoice + 'SFX';
    }
    return null;
  }

  // Handle choice selection
  _selectChoice(choice, index) {
    // Add the player's choice as a speech bubble
    this._addBubble(choice.text, true);

    // Hide choices
    this.choicesContainer.classList.add('hidden');
    this.continueHint.classList.remove('hidden');

    // Execute action if specified
    if (choice.action) {
      this._executeAction(choice.action);
    }

    // If choice has a response, show it as a typewriter line
    if (choice.response) {
      // Check for dynamic override (e.g. task completion changes the response)
      let responseText = choice.response;
      if (typeof window.getDialogueOverride === 'function') {
        const override = window.getDialogueOverride(choice);
        if (override) responseText = override;
      }

      // If this choice closes the dialogue (e.g. "I should go."), show response then close
      if (choice.closesDialogue) {
        const responseLine = {
          speaker: choice.responseSpeaker || this.currentDialogue.defaultSpeaker || '',
          text: responseText,
          _closeAfter: true
        };
        this.currentDialogue.lines.splice(this.currentStep + 1, 0, responseLine);
        this._advance();
        return;
      }

      // Otherwise insert response, then loop back to the same choices line
      const currentChoicesStep = this.currentStep;
      const responseLine = {
        speaker: choice.responseSpeaker || this.currentDialogue.defaultSpeaker || '',
        text: responseText,
        _loopBackTo: currentChoicesStep
      };
      this.currentDialogue.lines.splice(this.currentStep + 1, 0, responseLine);
    }

    // If choice has a goto, jump to that step
    if (choice.goto !== undefined) {
      this.currentStep = choice.goto - 1; // Will be incremented in advance
    }

    // Advance to next line
    this._advance();
  }

  // Execute a configured action
  _executeAction(action) {
    // Actions are dispatched via a global callback registered by main.js
    if (typeof window.dialogueAction === 'function') {
      window.dialogueAction(action);
    } else {
    }
  }

  // Add a speech bubble to the history
  _addBubble(text, isPlayer = false) {
    const bubble = document.createElement('div');
    bubble.className = `dialogue-bubble ${isPlayer ? 'player' : 'npc'}`;

    const icon = document.createElement('span');
    icon.className = 'dialogue-bubble-icon';
    icon.textContent = isPlayer ? '💬' : '💬';

    const content = document.createElement('span');
    content.className = 'dialogue-bubble-text';
    content.textContent = text;

    bubble.appendChild(icon);
    bubble.appendChild(content);
    this.speechBubbles.appendChild(bubble);

    // Scroll bubbles to bottom
    this.speechBubbles.scrollTop = this.speechBubbles.scrollHeight;
  }

  // Advance to next dialogue line
  _advance() {
    // Add current line text as a bubble before advancing
    const currentLine = this.currentDialogue.lines[this.currentStep];
    if (currentLine && this.fullText) {
      this._addBubble(this.fullText, false);
    }

    // Check if this line should close the dialogue after showing
    if (currentLine && currentLine._closeAfter) {
      this.close();
      return;
    }

    // Check if this line should loop back to the choices line
    if (currentLine && currentLine._loopBackTo !== undefined) {
      // Remove the inserted response line to keep the array clean
      this.currentDialogue.lines.splice(this.currentStep, 1);
      // Go back to the choices line
      this.currentStep = currentLine._loopBackTo;
      this._showCurrentLine();
      return;
    }

    this.currentStep++;
    this._showCurrentLine();
  }

  // Handle Enter key
  _handleKeyDown(e) {
    if (!this.active) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      e.stopPropagation();

      if (this.isTyping) {
        // Skip typewriter — show full text instantly
        this._finishTyping();
      } else if (!this.advanceCooldown) {
        // Check if choices are showing - don't advance if so
        const line = this.currentDialogue.lines[this.currentStep];
        if (line?.choices && line.choices.length > 0) {
          return; // Must pick a choice
        }
        // Advance to next line
        this._advance();
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      this.close();
    }
  }

  // Close dialogue
  close() {
    this.active = false;
    this.isTyping = false;

    if (this.typewriterTimer) {
      clearTimeout(this.typewriterTimer);
      this.typewriterTimer = null;
    }

    // Hide UI
    this.overlay.classList.remove('show');
    this.overlay.classList.add('hidden');
    this.container.classList.remove('show');
    this.container.classList.add('hidden');

    // Remove key listener
    document.removeEventListener('keydown', this._onKeyDown);

    // Play close sound
    if (this.soundManager && !this.soundManager.isMuted) {
      this.soundManager.play('clickSFX');
    }

    // Callback
    if (this.onCloseCallback) {
      this.onCloseCallback();
      this.onCloseCallback = null;
    }

    // Reset character ready
    if (typeof window.resetCharacterReady === 'function') {
      window.resetCharacterReady();
    }
  }

  // Check if dialogue is active
  isActive() {
    return this.active;
  }
}
