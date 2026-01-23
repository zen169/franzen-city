// UI Manager Module
export class UIManager {
  constructor(soundManager) {
    this.soundManager = soundManager;
    
    this.modalContent = {
      "note": {
        title: "Mixue",
        theme: "default",
        content:"We'd always pass, just walk on by,\n" +
                "With \"next time\" said and hopeful sigh.\n" +
                "But time would slip, the day would end,\n" +
                "No Ice Cream date, just plans we'd send.\n\n" +
                "So when we finally went, I felt light,\n" +
                "A simple stop, but it felt right.\n" +
                "We sat, we laughed, forgot the stress,\n" +
                "A quiet break, a sweet recess.\n\n" +
                "Some \"us\" time too, with stolen glance,\n" +
                "And silly smiles when there's a chance\n" +
                "Hoping no one saw our fun,\n" +
                "But even if, no harm was done.\n\n" +
                "A moment small, but filled with grace,\n" +
                "Just you and me, in this tiny place.\n\n"
      },
      "note_two": {
        title: "Chatime",
        theme: "purple-theme",
        content: "We slipped from duties, broke away for a while,\n" +
                "Just to steal a moment, just to share a smile.\n" +
                "And then soft, shy, and sweet on the cheek \n" +
                "A kiss bloomed from a joke we used to speak.\n\n" +
                "I never thought it would come to be,\n" +
                "Yet there it was, a spark set free.\n" +
                "Butterflies fluttered, my heart skipped a beat,\n" +
                "In that small touch, the moment was complete.\n\n" +
                "So no, it's not the date I'll keep\n" +
                "It's the memory of you, running deep.\n" +
                "A late Valentine, yet nothing missed\n" +
                "For love began with that cheek kissed twist.\n\n"
      },
      "note_three": {
        title: "McDonald's",
        theme: "yellow-theme",
        content: "I'm not so good with fancy lines, \n" +
                "Or writing poems filled with signs. \n" +
                "But I can code, create, and play, \n" +
                "So I built our story in my own way. \n\n" +
                "You said you want our story kept \n" +
                "The times we laughed, the nights we slept. \n" +
                "The hugs, the talks, the little things, \n" +
                "The joy and calm your presence brings. \n\n" +
                "So I built a world that we can see, \n" +
                "A game that holds our history. \n" +
                "With days and nights, with rain and sun, \n" +
                "All the times we've shared as one. \n\n" +
                "You can tap and walk around, \n" +
                "Hear our songs, and see the ground \n" +
                "Where we once stood, where we first met \n" +
                "A place that says, I won't forget. \n\n" +
                "It's more than play, it's more than fun, \n" +
                "It shows you that you're still the one. \n" +
                "Now and later, far or near, \n" +
                "Our love will always live right here."
      }
    };

    this.subtitles = {
      "subtitle_city": { text: "Franzen city" },
      "subtitle_mixue": { text: "Mixue/Lipa" },
      "subtitle_chatime": { text: "Chatime/Lipa" },
      "subtitle_mcdo": { text: "McDonald's/Lipa" },
      "subtitle_Compark": { text: "COMING SOON!" },
      "subtitle_tape": { text: "♪  Love me not  -  Ravyn Lenae  ♪" },
      "subtitle_tape_two": { text: "♪  A New Kind of Love  -  Frou Frou  ♪" },
      "subtitle_tape_three": { text: "♪  Bad  -  Wave to earth  ♪" },
      "subtitle_test": { text: "The mesh is clickable!" },
      "subtitle_secretfound": { text: "CONGRATULATIONS! You found all the secrets!" },
      "subtitle_Guest": { text: "you don't have access to this feature" }
    };

    this.phoneContent = {
      "Phone_one": {
        title: "Mixue",
        date: "April 30, 2025 / Mixue, Lipa",
        photos: [
          { src: "./media/mixue/mixue2.webp", fullsize: "./media/mixue/mixue2.webp" },
          { src: "./media/mixue/mixue2.1.webp", fullsize: "./media/mixue/mixue2.1.webp" },
          { src: "./media/mixue/mixue2.2.webp", fullsize: "./media/mixue/mixue2.2.webp" },
          { src: "./media/mixue/mixue2.3.webp", fullsize: "./media/mixue/mixue2.3.webp" }
        ]
      },
      "Phone_two": {
        title: "Mixue 2",
        date: "May 14, 2025 / Mixue, Lipa",
        photos: [
          { src: "./media/mixue/mixue1.webp", fullsize: "./media/mixue/mixue1.webp" },
          { src: "./media/mixue/mixue1.1.webp", fullsize: "./media/mixue/mixue1.1.webp" },
          { src: "./media/mixue/mixue1.2.webp", fullsize: "./media/mixue/mixue1.2.webp" },
          { src: "./media/mixue/mixue1.3.webp", fullsize: "./media/mixue/mixue1.3.webp" }
        ]
      },
      "Phone_three": {
        title: "Chatime",
        date: "February 15, 2025 / Chatime, Lipa",
        photos: [
          { src: "./media/chatime/chatime1.webp", fullsize: "./media/chatime/chatime1.webp" },
          { src: "./media/chatime/chatime1.1.webp", fullsize: "./media/chatime/chatime1.1.webp" },
          { src: "./media/chatime/chatime1.2.webp", fullsize: "./media/chatime/chatime1.2.webp" },
          { src: "./media/chatime/chatime1.3.webp", fullsize: "./media/chatime/chatime1.3.webp" }
        ]
      },
      "Phone_four": {
        title: "Mcdonalds",
        date: "February 9, 2025 / Mcdonalds, Lipa",
        photos: [
          { src: "./media/mcdo/mcdo1.webp", fullsize: "./media/mcdo/mcdo1.webp" },
          { src: "./media/mcdo/mcdo1.1.webp", fullsize: "./media/mcdo/mcdo1.1.webp" },
          { src: "./media/mcdo/mcdo1.2.webp", fullsize: "./media/mcdo/mcdo1.2.webp" },
          { src: "./media/mcdo/mcdo1.3.webp", fullsize: "./media/mcdo/mcdo1.3.webp" }
        ]
      }
    };
    
    // DOM references
    this.subtitleElement = document.querySelector('.subtitle');
    this.modal = document.querySelector('.modal');
    this.modalTitle = document.querySelector('.modal-title');
    this.modalNoteContent = document.querySelector('.modal-note');
    this.modalBgOverlay = document.querySelector('.modal-bg-overlay');
    this.modalExitButton = document.querySelector('.modal-exit-button');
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
  }

  showModal(id) {
    this.modalBgOverlay.classList.remove("hidden");
    this.modalBgOverlay.style.cssText = "display: block !important; pointer-events: auto !important; opacity: 1 !important; visibility: visible !important;";
    
    const content = this.modalContent[id];
    if (content) {
      this.modal.classList.remove('purple-theme', 'yellow-theme');
      if (content.theme && content.theme !== 'default') {
        this.modal.classList.add(content.theme);
      }
      this.modalTitle.textContent = content.title;
      this.modalNoteContent.innerHTML = content.content.replace(/\n/g, '<br>');
      this.modal.classList.remove('hidden');
      this.modal.style.cssText = "display: block !important; pointer-events: auto !important; opacity: 1 !important; visibility: visible !important;";
    }
  }

  hideModal() {
    this.modalBgOverlay.classList.add("hidden");
    this.modalBgOverlay.style.display = "none";
    this.modal.classList.add('hidden');
    this.modal.style.display = "none";
    this.modal.classList.remove('purple-theme', 'yellow-theme');
    // Re-enable character interaction by calling main.js function
    resetCharacterReady();
    if (!this.soundManager.isMuted) {
      this.soundManager.play("paperSFX");
    }
  }

  showPhone(phoneId) {
    const content = this.phoneContent[phoneId];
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
