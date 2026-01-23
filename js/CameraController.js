/**
 * CameraController.js
 * Handles camera positioning, flipping, and zoom controls
 */

export class CameraController {
  constructor(THREE) {
    this.THREE = THREE;
    this.camera = null;
    this.cameraOffset = null;
    this.soundManager = null;
    this.playSound = null;
    
    // Camera position values
    this.cx = -30;
    this.cy = 56.5;
    this.cz = 30;
    
    // Camera flip state
    this.camflip = false;
    
    // Direction key mappings (changes when camera flips)
    this.aw = "d";
    this.ds = "a";
    this.wd = "s";
    this.sa = "w";
    
    // Zoom settings
    this.defaultZoom = 2;
    this.zoomedInValue = 4;
    this.isZooming = false;
    this.zoomTween = null;
  }

  /**
   * Initialize camera controller with camera and offset
   */
  init(camera, cameraOffset) {
    this.camera = camera;
    this.cameraOffset = cameraOffset;
  }

  /**
   * Set callbacks for sound and external dependencies
   */
  setCallbacks({ soundManager, playSound }) {
    this.soundManager = soundManager;
    this.playSound = playSound;
  }

  /**
   * Flip camera to alternate view (looking from opposite angle)
   */
  cameraFlip() {
    this.cx = -30;
    this.cy = 56.5;
    this.cz = -30;
    if (this.cameraOffset) {
      this.cameraOffset.set(this.cx, this.cy, this.cz);
    }
    this.aw = "w";
    this.ds = "s";
    this.wd = "d";
    this.sa = "a";
    this.camflip = true;
    if (this.soundManager && !this.soundManager.isMuted && this.playSound) {
      this.playSound("flipSFX");
    }
  }

  /**
   * Flip camera back to default view
   */
  cameraFlip2() {
    this.cx = -30;
    this.cy = 56.5;
    this.cz = 30;
    if (this.cameraOffset) {
      this.cameraOffset.set(this.cx, this.cy, this.cz);
    }
    this.aw = "d";
    this.ds = "a";
    this.wd = "s";
    this.sa = "w";
    this.camflip = false;
    if (this.soundManager && !this.soundManager.isMuted && this.playSound) {
      this.playSound("flipSFX");
    }
  }

  /**
   * Toggle camera flip based on current state
   */
  toggleCameraFlip() {
    if (this.camflip === false) {
      this.cameraFlip();
    } else {
      this.cameraFlip2();
    }
  }

  /**
   * Smooth zoom animation
   */
  smoothSetZoom(targetZoom, duration = 0.5) {
    if (!this.camera) return;
    
    if (this.zoomTween && this.zoomTween.kill) {
      this.zoomTween.kill();
    }
    
    if (typeof gsap !== "undefined") {
      this.zoomTween = gsap.to(this.camera, {
        zoom: targetZoom,
        duration: duration,
        ease: "power2.out",
        onUpdate: () => {
          this.camera.updateProjectionMatrix();
        }
      });
    } else {
      // Fallback animation without GSAP
      const startZoom = this.camera.zoom;
      const startTime = performance.now();
      const camera = this.camera;
      
      function animateZoom(now) {
        const elapsed = (now - startTime) / 1000;
        const t = Math.min(elapsed / duration, 1);
        camera.zoom = startZoom + (targetZoom - startZoom) * t;
        camera.updateProjectionMatrix();
        if (t < 1) requestAnimationFrame(animateZoom);
      }
      requestAnimationFrame(animateZoom);
    }
  }

  /**
   * Handle zoom in (V key)
   */
  zoomOut() {
    if (!this.isZooming) {
      this.isZooming = true;
      this.smoothSetZoom(1.0, 0.5);
    }
  }

  /**
   * Handle zoom in (Z key)
   */
  zoomIn() {
    if (!this.isZooming) {
      this.isZooming = true;
      this.smoothSetZoom(this.zoomedInValue, 0.5);
    }
  }

  /**
   * Reset zoom to default
   */
  resetZoom() {
    if (this.isZooming) {
      this.isZooming = false;
      this.smoothSetZoom(this.defaultZoom, 0.5);
    }
  }

  /**
   * Update camera to follow character
   */
  followCharacter(characterPosition) {
    if (!this.camera || !characterPosition) return;
    
    const targetCameraPosition = new this.THREE.Vector3(
      characterPosition.x + this.cameraOffset.x,
      this.cameraOffset.y,
      characterPosition.z + this.cameraOffset.z
    );
    this.camera.position.copy(targetCameraPosition);
    this.camera.lookAt(
      characterPosition.x,
      this.camera.position.y - 40,
      characterPosition.z
    );
  }

  /**
   * Get current key mappings based on camera orientation
   */
  getKeyMappings() {
    return {
      aw: this.aw,
      ds: this.ds,
      wd: this.wd,
      sa: this.sa
    };
  }

  /**
   * Get camera state
   */
  getState() {
    return {
      camflip: this.camflip,
      isZooming: this.isZooming,
      cx: this.cx,
      cy: this.cy,
      cz: this.cz
    };
  }

  /**
   * Sync state from external source
   */
  syncState({ camflip }) {
    if (camflip !== undefined) {
      this.camflip = camflip;
    }
  }
}
