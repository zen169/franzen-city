// UI Manager Module
export class UIManager {
  constructor(soundManager, configLoader = null) {
    this.soundManager = soundManager;
    this.configLoader = configLoader;
    
    // All content comes from config - no hardcoded content
    if (configLoader && configLoader.loaded) {
      this.modalContent = configLoader.getNotes();
      this.subtitles = this.formatSubtitles(configLoader.getSubtitles());
      this.phoneContent = configLoader.getPhones();
    } else {
      // Empty fallbacks - content must be defined in config.json
      this.modalContent = {};
      this.subtitles = {
        // Only system messages that don't depend on content pack
        "subtitle_comingsoon": { text: "COMING SOON!" },
        "subtitle_secretfound": { text: "CONGRATULATIONS!" },
        "subtitle_Guest": { text: "You don't have access to this feature" }
      };
      this.phoneContent = {};
    }
    
    // DOM references
    this.subtitleElement = document.querySelector('.subtitle');
    this.modal = document.querySelector('.modal');
    this.modalTitle = document.querySelector('.modal-title');
    this.modalNoteContent = document.querySelector('.modal-note');
    this.modalBgOverlay = document.querySelector('.modal-bg-overlay');
    this.modalExitButton = document.querySelector('.modal-exit-button');
    this.modalPrevButton = document.querySelector('.modal-prev-button');
    this.modalNextButton = document.querySelector('.modal-next-button');
    
    // Multi-page note state
    this.currentNotePages = null;  // Array of page strings (or null for single-page)
    this.currentPageIndex = 0;
    this.phone = document.querySelector('.phone');
    this.phoneTitle = document.querySelector('.album-title');
    this.phoneDate = document.querySelector('.album-date');
    this.phoneCovers = document.querySelector('.album-covers');
    this.phoneExitButton = document.querySelector('.phone-exit-button');
    this.phoneBgOverlay = document.querySelector('.phone-bg-overlay');
    this.photoViewer = document.querySelector('.photo-viewer');
    this.fullPhoto = document.querySelector('.full-photo');
    this.photoCloseButton = document.querySelector('.photo-close-button');
    
    this.setupEventListeners();
  }

  // Convert config subtitles format to internal format
  formatSubtitles(subtitles) {
    const formatted = {};
    for (const [key, value] of Object.entries(subtitles)) {
      formatted[key] = { text: value };
    }
    return formatted;
  }

  // Update content from config (for dynamic reloading)
  updateFromConfig(configLoader) {
    if (configLoader && configLoader.loaded) {
      this.modalContent = configLoader.getNotes();
      this.subtitles = this.formatSubtitles(configLoader.getSubtitles());
      this.phoneContent = configLoader.getPhones();
    }
  }

  setupEventListeners() {
    const albumCovers = document.querySelectorAll('.album-cover');
    albumCovers.forEach(cover => {
      cover.addEventListener('click', () => {
        const fullSizeSrc = cover.getAttribute('data-fullsize');
        this.fullPhoto.src = fullSizeSrc;
        this.photoViewer.classList.remove('hidden');
        this.photoViewer.classList.add('show');
        if (!this.soundManager.isMuted) {
          this.soundManager.play("clickSFX");
        }
      });
    });

    this.photoCloseButton.addEventListener('click', () => {
      this.photoViewer.classList.remove('show');
      this.photoViewer.classList.add('hidden');
      if (!this.soundManager.isMuted) {
        this.soundManager.play("clickSFX");
      }
    });

    this.photoViewer.addEventListener('click', (e) => {
      if (e.target === this.photoViewer) {
        this.photoViewer.classList.remove('show');
        this.photoViewer.classList.add('hidden');
        if (!this.soundManager.isMuted) {
          this.soundManager.play("clickSFX");
        }
      }
    });

    this.modalExitButton.addEventListener('click', () => this.hideModal());
    this.phoneExitButton.addEventListener('click', () => this.hidePhone());
    
    // Multi-page note navigation
    if (this.modalPrevButton) {
      this.modalPrevButton.addEventListener('click', () => this.prevNotePage());
    }
    if (this.modalNextButton) {
      this.modalNextButton.addEventListener('click', () => this.nextNotePage());
    }
  }

  // Helper to get content with fallback (building-specific first, then generic)
  getContentWithFallback(contentMap, key) {
    // Try exact key first (e.g., "b1_note_1" or "main_note_1")
    if (contentMap[key]) {
      return contentMap[key];
    }
    
    // If building-specific key, try fallback to generic (e.g., "b1_note_1" -> "note_1")
    const buildingMatch = key.match(/^b\d+_(note|phone|tape|item|secret)_(\d+)$/i);
    if (buildingMatch) {
      const genericKey = `${buildingMatch[1]}_${buildingMatch[2]}`;
      if (contentMap[genericKey]) {
        return contentMap[genericKey];
      }
    }
    
    // If main-map key, try fallback to generic (e.g., "main_note_1" -> "note_1")
    const mainMatch = key.match(/^main_(note|phone|tape|item|secret)_(\d+)$/i);
    if (mainMatch) {
      const genericKey = `${mainMatch[1]}_${mainMatch[2]}`;
      if (contentMap[genericKey]) {
        return contentMap[genericKey];
      }
    }
    
    return null;
  }

  showModal(id) {
    this.modalBgOverlay.classList.remove("hidden");
    
    const content = this.getContentWithFallback(this.modalContent, id);
    if (content) {
      // Reset any previous custom colors
      this.modal.style.removeProperty('--modal-accent-color');
      this.modal.style.removeProperty('--modal-bg-color');
      this.modal.style.removeProperty('--modal-text-color');
      this.modal.classList.remove('custom-theme');
      
      // Apply color from config (hex code)
      if (content.color) {
        this.modal.style.setProperty('--modal-accent-color', content.color);
        if (content.bgColor) {
          this.modal.style.setProperty('--modal-bg-color', content.bgColor);
        }
        if (content.textColor) {
          this.modal.style.setProperty('--modal-text-color', content.textColor);
        }
        this.modal.classList.add('custom-theme');
      }
      
      this.modalTitle.textContent = content.title;
      
      // Multi-page support: use pages array if available, else fall back to content string
      if (content.pages && Array.isArray(content.pages) && content.pages.length > 0) {
        this.currentNotePages = content.pages;
        this.currentPageIndex = 0;
        this.renderNotePage();
      } else {
        // Single page (legacy content field)
        this.currentNotePages = null;
        this.currentPageIndex = 0;
        this.modalNoteContent.innerHTML = (content.content || '').replace(/\n/g, '<br>');
        this.updatePageButtons();
      }
      
      this.modal.classList.remove('hidden');
    } else {
    }
  }
  
  // Render the current page of a multi-page note
  renderNotePage() {
    if (!this.currentNotePages) return;
    const page = this.currentNotePages[this.currentPageIndex];
    if (!page) return;

    // Support interactive page objects (e.g. valentine question)
    if (typeof page === 'object' && page.type === 'valentine') {
      this._renderValentinePage(page);
    } else {
      const pageText = typeof page === 'string' ? page : (page.content || '');
      this.modalNoteContent.innerHTML = pageText.replace(/\n/g, '<br>');
    }
    this.updatePageButtons();
  }

  // Render a valentine question page with Yes/No buttons
  _renderValentinePage(page) {
    this._valentineNoClicks = 0;
    const question = page.question || 'Will you be my valentine?';
    const yesText = page.yesText || 'Yes 💖';
    const noText = page.noText || 'No';
    const successText = page.successText || '💖 I love you! 💖';
    this.modalNoteContent.innerHTML = `
      <div class="valentine-question">
        <p class="valentine-question-text">${question}</p>
        <div class="valentine-buttons">
          <button class="valentine-yes-btn">${yesText}</button>
          <button class="valentine-no-btn">${noText}</button>
        </div>
      </div>
    `;
    const yesBtn = this.modalNoteContent.querySelector('.valentine-yes-btn');
    const noBtn = this.modalNoteContent.querySelector('.valentine-no-btn');
    
    // Initialize NO button for smooth transitions - set initial position relative state
    noBtn.style.position = 'relative';
    noBtn.style.left = '0';
    noBtn.style.top = '0';

    yesBtn.addEventListener('click', () => {
      // Show a brief celebration then close
      this.modalNoteContent.innerHTML = `<p class="valentine-success-text">${successText}</p>`;
      if (!this.soundManager.isMuted) {
        // Use character-specific response voice if available
        const charVoice = this.getCharacterResponseVoice() || 'clickSFX';
        this.soundManager.play(charVoice);
      }
      
      // Check if cinematic config exists on this page
      if (page.cinematic && typeof window.startSpaceCinematic === 'function') {
        const cinematicConfig = { ...page.cinematic };
        if (!cinematicConfig.text) cinematicConfig.text = successText;
        setTimeout(() => {
          this.hideModal();
          // Small delay then start cinematic
          setTimeout(() => {
            window.startSpaceCinematic(cinematicConfig);
            // Auto-end cinematic after text finishes
            const duration = cinematicConfig.duration || (cinematicConfig.text.length * 80 + 10000);
            setTimeout(() => {
              if (typeof window.endSpaceCinematic === 'function') {
                window.endSpaceCinematic();
              }
            }, duration);
          }, 500);
        }, 1500);
      } else {
        setTimeout(() => this.hideModal(), 2000);
      }
    });

    noBtn.addEventListener('click', () => {
      this._valentineNoClicks++;
      if (this._valentineNoClicks >= 5) {
        noBtn.style.opacity = '0';
        noBtn.style.pointerEvents = 'none';
        setTimeout(() => { noBtn.style.display = 'none'; }, 400);
      } else {
        // Smoothly move the No button to a random position within the modal
        const modalRect = this.modalNoteContent.getBoundingClientRect();
        const btnRect = noBtn.getBoundingClientRect();
        const maxX = modalRect.width - btnRect.width - 20;
        const maxY = modalRect.height - btnRect.height - 20;
        const randomX = Math.floor(Math.random() * maxX) - maxX / 2;
        const randomY = Math.floor(Math.random() * maxY) - maxY / 2;
        noBtn.style.left = `${randomX}px`;
        noBtn.style.top = `${randomY}px`;
        // Shrink No button slightly each time
        const scale = 1 - (this._valentineNoClicks * 0.1);
        noBtn.style.transform = `scale(${scale})`;
        // Grow Yes button each time No is pressed
        const yesScale = 1 + (this._valentineNoClicks * 0.12);
        yesBtn.style.transform = `scale(${yesScale})`;
      }
      if (!this.soundManager.isMuted) this.soundManager.play('errorSFX');
    });
  }
  
  // Update visibility and state of prev/next buttons
  updatePageButtons() {
    if (!this.currentNotePages || this.currentNotePages.length <= 1) {
      // Single page or no pages — hide both buttons
      if (this.modalPrevButton) this.modalPrevButton.style.display = 'none';
      if (this.modalNextButton) this.modalNextButton.style.display = 'none';
    } else {
      // Multi-page — show buttons, disable at boundaries
      if (this.modalPrevButton) {
        this.modalPrevButton.style.display = '';
        this.modalPrevButton.disabled = this.currentPageIndex === 0;
      }
      if (this.modalNextButton) {
        this.modalNextButton.style.display = '';
        this.modalNextButton.disabled = this.currentPageIndex >= this.currentNotePages.length - 1;
      }
    }
  }
  
  // Navigate to next page
  nextNotePage() {
    if (!this.currentNotePages) return;
    if (this.currentPageIndex < this.currentNotePages.length - 1) {
      this.currentPageIndex++;
      this.renderNotePage();
      if (!this.soundManager.isMuted) {
        this.soundManager.play("clickSFX");
      }
    }
  }
  
  // Navigate to previous page
  prevNotePage() {
    if (!this.currentNotePages) return;
    if (this.currentPageIndex > 0) {
      this.currentPageIndex--;
      this.renderNotePage();
      if (!this.soundManager.isMuted) {
        this.soundManager.play("clickSFX");
      }
    }
  }

  hideModal() {
    this.modalBgOverlay.classList.add("hidden");
    this.modal.classList.add('hidden');
    this.modal.classList.remove('custom-theme');
    this.modal.style.removeProperty('--modal-accent-color');
    this.modal.style.removeProperty('--modal-bg-color');
    this.modal.style.removeProperty('--modal-text-color');
    // Reset multi-page note state
    this.currentNotePages = null;
    this.currentPageIndex = 0;
    if (this.modalPrevButton) this.modalPrevButton.style.display = 'none';
    if (this.modalNextButton) this.modalNextButton.style.display = 'none';
    // Re-enable character interaction by calling main.js function
    if (typeof window.resetCharacterReady === 'function') {
      window.resetCharacterReady();
    }
    // Don't play sound if cinematic is active (cinematic will handle its own audio)
    if (!this.soundManager.isMuted && !window.cinematicActive) {
      this.soundManager.play("paperSFX");
    }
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

  showPhone(phoneId) {
    const content = this.getContentWithFallback(this.phoneContent, phoneId);
    if (content) {
      this.phoneTitle.textContent = content.title;
      this.phoneDate.textContent = content.date;
      this.phoneCovers.innerHTML = '';
      content.photos.forEach((photo, index) => {
        const img = document.createElement('img');
        img.src = photo.src;
        img.alt = `Photo ${index + 1}`;
        img.className = 'album-cover';
        img.setAttribute('data-fullsize', photo.fullsize);
        img.addEventListener('click', () => {
          this.fullPhoto.src = photo.fullsize;
          this.photoViewer.classList.remove('hidden');
          this.photoViewer.classList.add('show');
          if (!this.soundManager.isMuted) {
            this.soundManager.play("clickSFX");
          }
        });
        this.phoneCovers.appendChild(img);
      });
      this.phoneBgOverlay.classList.remove('hidden');
      this.phone.classList.add('show');
    } else {
    }
  }

  hidePhone() {
    this.phoneBgOverlay.classList.add('hidden');
    this.phone.classList.remove('show');
    if (!this.soundManager.isMuted) {
      this.soundManager.play("phoneSFX");
    }
    // Reset character ready state so interactions work again
    if (typeof window.resetCharacterReady === 'function') {
      window.resetCharacterReady();
    }
  }

  showSubtitle(subtitleId) {
    if (this.subtitles[subtitleId]) {
      this.subtitleElement.textContent = this.subtitles[subtitleId].text;
      this.subtitleElement.classList.remove('hidden');
      this.subtitleElement.classList.add('show');
    }
  }

  hideSubtitle() {
    this.subtitleElement.classList.remove('show');
    setTimeout(() => {
      this.subtitleElement.classList.add('hidden');
    }, 500);
  }
}
