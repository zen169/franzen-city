// Task Manager Module
// Manages config-driven collectible item tasks with trigger and interact mechanics
//
// Config schema per item:
//   name             - display name (e.g. "Gold")
//   model            - mesh name in the 3D scene (e.g. "main_item_1")
//   trigger          - (optional) mesh name: main_trigger_X = click-based, main_interact_X = proximity P key
//   triggerAnimation  - animation preset to play on the trigger when activated
//   triggerSound      - (optional) sound ID to play on trigger activation (default 'clickSFX')
//   animation        - animation preset to play on the item after trigger is activated
//   triggerDelay     - (optional) ms delay from trigger animation to item animation (default 600)
//   floatHeight      - (optional) for floatUp animation: how high to float
//   fallDepth        - (optional) for fallDown animation: how deep to fall

export class TaskManager {
  constructor(soundManager, contentPackLoader) {
    this.soundManager = soundManager;
    this.contentPackLoader = contentPackLoader;
    this.tasks = {};              // { taskId: { title, items: [...], reward, onComplete } }
    this.collectedItems = {};     // { modelMeshName: true }
    this.activatedTriggers = {};  // { triggerMeshName: true }
    this.turnedInTasks = {};      // { taskId: true } — set when Complete button is clicked
    this.currentTurnedInTaskId = null; // last task that was turned in (for completion trigger)
    this.active = false;
    this.currentTaskId = null;

    // Lookup maps built during loadTasksFromConfig
    this._triggerToItem = {};     // { triggerMeshName: { taskId, item } }  — click triggers only
    this._interactToItem = {};    // { interactMeshName: { taskId, item } } — proximity interact only
    this._modelToItem = {};       // { modelMeshName: { taskId, item } }

    // DOM elements
    this.overlay = null;
    this.panel = null;
    this.titleEl = null;
    this.listEl = null;
    this.completeBtn = null;
    this.closeBtn = null;
  }

  init() {
    this.overlay = document.getElementById('task-overlay');
    this.panel = document.getElementById('task-panel');
    this.titleEl = document.getElementById('task-title');
    this.listEl = document.getElementById('task-list');
    this.completeBtn = document.getElementById('task-complete-btn');
    this.closeBtn = document.getElementById('task-close-btn');

    if (!this.panel) {
      return;
    }

    this.closeBtn.addEventListener('click', () => this.close());
    this.overlay.addEventListener('click', () => this.close());
    this.completeBtn.addEventListener('click', () => this._onComplete());

    this._onKeyDown = (e) => {
      if (!this.active) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        this.close();
      }
    };

  }

  // ---------------------------------------------------------------------------
  // Config loading
  // ---------------------------------------------------------------------------

  loadTasksFromConfig(config) {
    if (!config || !config.tasks) return;

    this._triggerToItem = {};
    this._interactToItem = {};
    this._modelToItem = {};

    for (const [taskId, taskData] of Object.entries(config.tasks)) {
      const items = (taskData.items || []).map(item => ({
        name: item.name,
        model: item.model,
        trigger: item.trigger || null,
        triggerAnimation: item.triggerAnimation || null,
        triggerSound: item.triggerSound || null,
        animation: item.animation || null,
        triggerDelay: item.triggerDelay != null ? item.triggerDelay : 600,
        floatHeight: item.floatHeight != null ? item.floatHeight : 10,
        fallDepth: item.fallDepth != null ? item.fallDepth : 5
      }));

      this.tasks[taskId] = {
        title: taskData.title || 'Requirements',
        items,
        reward: taskData.reward || null,
        onComplete: taskData.onComplete || null,
        completionResponse: taskData.completionResponse || null,
        completionTrigger: null
      };

      // Handle completion trigger (e.g. chest that opens when task is done)
      if (taskData.completionTrigger) {
        const ct = taskData.completionTrigger;
        const ctItem = {
          name: ct.name || 'completion',
          model: ct.mesh,
          trigger: ct.mesh,
          triggerAnimation: ct.animation || null,
          animation: null,
          triggerDelay: 0,
          _taskId: taskId
        };
        this.tasks[taskId].completionTrigger = ctItem;
        // Register as a trigger mesh so it's caught by isTriggerMesh
        this._triggerToItem[ct.mesh] = { taskId, item: ctItem, isCompletion: true };
      }

      // Build lookup maps — separate click-triggers from proximity-interacts
      items.forEach(item => {
        if (item.trigger) {
          if (item.trigger.startsWith('main_interact')) {
            this._interactToItem[item.trigger] = { taskId, item };
          } else {
            this._triggerToItem[item.trigger] = { taskId, item };
          }
        }
        this._modelToItem[item.model] = { taskId, item };
      });
    }

  }

  // ---------------------------------------------------------------------------
  // Trigger mechanics
  // ---------------------------------------------------------------------------

  // Check if a mesh name is a registered trigger
  isTriggerMesh(meshName) {
    return !!this._triggerToItem[meshName];
  }

  // Activate a trigger — returns the item config so caller can play animations
  activateTrigger(triggerMeshName) {
    if (this.activatedTriggers[triggerMeshName]) return null; // already activated
    const entry = this._triggerToItem[triggerMeshName];
    if (!entry) return null;
    this.activatedTriggers[triggerMeshName] = true;
    return entry.item;
  }

  isTriggerActivated(triggerMeshName) {
    return !!this.activatedTriggers[triggerMeshName];
  }

  // Get the item config associated with a trigger mesh
  getItemByTrigger(triggerMeshName) {
    const entry = this._triggerToItem[triggerMeshName];
    if (!entry || entry.isCompletion) return null;
    return entry ? entry.item : null;
  }

  // Check if a trigger mesh is a completion trigger (e.g. chest)
  getCompletionTrigger(meshName) {
    const entry = this._triggerToItem[meshName];
    if (entry && entry.isCompletion) return entry.item;
    return null;
  }

  // ---------------------------------------------------------------------------
  // Interact mechanics (proximity + P key, for main_interact_X meshes)
  // ---------------------------------------------------------------------------

  // Check if a mesh name is a registered interact
  isInteractMesh(meshName) {
    return !!this._interactToItem[meshName];
  }

  // Activate an interact — returns the item config so caller can play animations
  activateInteract(interactMeshName) {
    if (this.activatedTriggers[interactMeshName]) return null; // already activated
    const entry = this._interactToItem[interactMeshName];
    if (!entry) return null;
    this.activatedTriggers[interactMeshName] = true;
    return entry.item;
  }

  // Get the item config associated with an interact mesh
  getItemByInteract(interactMeshName) {
    const entry = this._interactToItem[interactMeshName];
    return entry ? entry.item : null;
  }

  // Get all unactivated interact mesh names (for proximity scanning)
  getAvailableInteractMeshNames() {
    const names = new Set();
    for (const [meshName, entry] of Object.entries(this._interactToItem)) {
      if (!this.activatedTriggers[meshName]) {
        names.add(meshName);
      }
    }
    return names;
  }

  // Get the item config associated with a model mesh
  getItemByModel(modelMeshName) {
    const entry = this._modelToItem[modelMeshName];
    return entry ? entry.item : null;
  }

  // Check if an item is available for pickup (no trigger or trigger already activated)
  isItemAvailable(item) {
    if (!item.trigger) return true;
    return !!this.activatedTriggers[item.trigger];
  }

  // Get all gettable (available & uncollected) model mesh names
  getAvailableItemMeshNames() {
    const names = new Set();
    for (const task of Object.values(this.tasks)) {
      for (const item of task.items) {
        if (!this.collectedItems[item.model] && this.isItemAvailable(item)) {
          names.add(item.model);
        }
      }
    }
    return names;
  }

  // ---------------------------------------------------------------------------
  // Collection
  // ---------------------------------------------------------------------------

  collectItem(modelMeshName) {
    if (this.collectedItems[modelMeshName]) return false;
    this.collectedItems[modelMeshName] = true;
    return true;
  }

  hasItem(modelMeshName) {
    return !!this.collectedItems[modelMeshName];
  }

  isTaskComplete(taskId) {
    const task = this.tasks[taskId];
    if (!task) return false;
    return task.items.every(item => this.collectedItems[item.model]);
  }

  // Check if a task has been turned in (Complete button was clicked)
  isTaskTurnedIn(taskId) {
    return !!this.turnedInTasks[taskId];
  }

  // ---------------------------------------------------------------------------
  // UI
  // ---------------------------------------------------------------------------

  open(taskId) {
    const task = this.tasks[taskId];
    if (!task) {
      return;
    }

    this.currentTaskId = taskId;
    this.active = true;
    this.titleEl.textContent = task.title;

    this.listEl.innerHTML = '';
    task.items.forEach(item => {
      const row = document.createElement('div');
      row.className = 'task-item-row';

      const checkbox = document.createElement('div');
      const collected = this.collectedItems[item.model];
      checkbox.className = `task-item-checkbox ${collected ? 'collected' : ''}`;
      checkbox.innerHTML = '<span class="task-check-mark">✓</span>';

      const nameEl = document.createElement('div');
      nameEl.className = `task-item-name ${collected ? 'collected' : ''}`;
      nameEl.textContent = item.name;

      row.appendChild(checkbox);
      row.appendChild(nameEl);
      this.listEl.appendChild(row);
    });

    const allDone = this.isTaskComplete(taskId);
    this.completeBtn.disabled = !allDone;
    this.completeBtn.classList.toggle('task-btn-ready', allDone);

    this.overlay.classList.remove('hidden');
    this.overlay.classList.add('show');
    this.panel.classList.remove('hidden');
    this.panel.classList.add('show');

    document.addEventListener('keydown', this._onKeyDown);

    if (this.soundManager && !this.soundManager.isMuted) {
      this.soundManager.play('clickSFX');
    }
  }

  close() {
    this.active = false;
    this.overlay.classList.add('hidden');
    this.overlay.classList.remove('show');
    this.panel.classList.add('hidden');
    this.panel.classList.remove('show');
    document.removeEventListener('keydown', this._onKeyDown);
    this.currentTaskId = null;
    // Restore character ready state so player can interact again
    if (typeof window.resetCharacterReady === 'function') {
      window.resetCharacterReady();
    }
  }

  _onComplete() {
    if (!this.currentTaskId || !this.isTaskComplete(this.currentTaskId)) return;

    const task = this.tasks[this.currentTaskId];

    // Mark task as turned in (persistent — affects dialogue choices and note unlocking)
    this.turnedInTasks[this.currentTaskId] = true;
    this.currentTurnedInTaskId = this.currentTaskId;

    if (this.soundManager && !this.soundManager.isMuted) {
      this.soundManager.play('winSFX');
    }

    // Always call taskCompleteAction with the task title or onComplete message
    if (typeof window.taskCompleteAction === 'function') {
      const message = task.onComplete || `${task.title} Complete!`;
      window.taskCompleteAction(message);
    }

    this.close();
  }

  isActive() {
    return this.active;
  }

  getProgress(taskId) {
    const task = this.tasks[taskId];
    if (!task) return { collected: 0, total: 0 };
    const collected = task.items.filter(i => this.collectedItems[i.model]).length;
    return { collected, total: task.items.length };
  }
}
