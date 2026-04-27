<template>
  <div class="notification-page">
    <!-- Header Controls -->
    <div class="header-controls">
      <div class="control-group">

        <button 
          v-if="!hear" 
          class="btn-hear" 
          @click="unlockAudio()"
          title="Enable sound notifications"
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
            <path d="M15.54 8.46a7 7 0 0 1 0 9.9M21 15a9 9 0 0 0 0-12"></path>
          </svg>
          Enable Sound
        </button>
        <span v-else class="status-enabled">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z"></path>
          </svg>
          Sound Enabled
        </span>
      </div>

      <div class="control-group">
          <input v-model="customTitle" placeholder="Title" class="input-custom" />
  <input v-model="customMessage" placeholder="Message" class="input-custom" />
  
        <button class="btn-test" @click="triggerTestNotification" title="Send a test notification">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
          </svg>
          Test Notification
        </button>

        <button class="btn-open-tab" @click="openTestTab" title="Open notification page in new tab">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
            <polyline points="15 3 21 3 21 9"></polyline>
            <line x1="10" y1="14" x2="21" y2="3"></line>
          </svg>
          Open Tab
        </button>

        <button class="btn-share" @click="copyShareLink" :class="{ copied: linkCopied }" title="Copy share link">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="18" cy="5" r="3"></circle>
            <circle cx="6" cy="12" r="3"></circle>
            <circle cx="18" cy="19" r="3"></circle>
            <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
            <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
          </svg>
          {{ linkCopied ? 'Copied!' : 'Share Link' }}
        </button>
      </div>
    </div>

    <!-- Title Section -->
    <div class="container text-center">
      <h1 class="page-title">Real-Time Notification Center</h1>
      <p class="page-subtitle">Forensic Ops Live Notifications</p>
    </div>

    <!-- Toast Container -->
    <div class="toast-container">
      <TransitionGroup name="toast-list" tag="div" class="toast-stack">
        <div
          v-for="toast in toasts"
          :key="toast.id"
          class="toast-wrapper"
          :class="[toast.type]"
          @mouseenter="pauseTimer(toast.id)"
          @mouseleave="resumeTimer(toast.id)"
        >
          <div class="toast-icon">
            <component :is="getToastIcon(toast.type)" />
          </div>

          <div class="toast-content">
            <div class="toast-header">
              <strong>{{ toast.title }}</strong>
              <span class="toast-time">{{ formatTime(toast.timestamp) }}</span>
            </div>
            <p class="toast-message">{{ toast.message }}</p>
            <div v-if="toast.payload" class="toast-meta">
              <span class="meta-item">{{ toast.payload.source }}</span>
              <span class="meta-item">{{ toast.payload.path }}</span>
            </div>
          </div>

          <button
            type="button"
            class="toast-close"
            @click="removeToast(toast.id)"
            aria-label="Close notification"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>

          <div class="toast-progress" :style="{ animationDuration: `${toast.duration}ms` }"></div>
        </div>
      </TransitionGroup>
    </div>

    <!-- Floating Badge -->
    <div class="notification-badge" :class="{ active: toasts.length > 0 }">
      {{ toasts.length }}
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue';
import { useNotifications } from '@/composables/useNotifications';

const { messages, newMessage } = useNotifications();
const hear = ref(false);
const linkCopied = ref(false);
const audio = new Audio('/sounds/notification1.wav');
audio.volume = 1;

let unlocked = false;

// Audio unlock mechanism
window.addEventListener('click', () => {
  if (!unlocked) {
    audio.muted = true;
    audio.play().then(() => {
      audio.pause();
      audio.currentTime = 0;
      audio.muted = false;
      unlocked = true;
    });
  }
});

function unlockAudio() {
  hear.value = true;
  if (!unlocked) {
    audio.play().then(() => {
      audio.pause();
      audio.currentTime = 0;
      unlocked = true;
    }).catch(() => {});
  }
}

const toasts = ref([]);
const nextId = ref(0);
const timers = new Map();
const pausedTimers = new Set();

const toastDuration = 5000; // 5 seconds

// Watch for new notifications
watch(newMessage, async (newNotif) => {
  if (newNotif) {
    if (newNotif?.payload?.source !== 'DEMO') {
      return;
    }
    addToast(newNotif);
    
    // Play sound
    if (unlocked) {
      audio.currentTime = 0;
      audio.play();
    }

    // Browser notification
    if ("Notification" in window) {
      if (Notification.permission === "granted") {
        new Notification(newNotif.title, {
          body: newNotif.message,
          icon: "/icons/notification.png"
        });
      } else if (Notification.permission !== "denied") {
        const permission = await Notification.requestPermission();
        if (permission === "granted") {
          new Notification(newNotif.title, {
            body: newNotif.message,
            icon: "/icons/notification.png"
          });
        }
      }
    }
  }
});

function addToast(notif) {
  const id = nextId.value++;
  const toast = {
    id,
    title: notif.title,
    message: notif.message,
    timestamp: new Date(),
    duration: toastDuration,
    type: notif.type || 'default',
    payload: notif.payload,
  };

  toasts.value.push(toast);

  const timer = setTimeout(() => {
    removeToast(id);
  }, toastDuration);

  timers.set(id, timer);
}

function removeToast(id) {
  if (timers.has(id)) {
    clearTimeout(timers.get(id));
    timers.delete(id);
  }
  pausedTimers.delete(id);

  const index = toasts.value.findIndex((t) => t.id === id);
  if (index > -1) {
    toasts.value.splice(index, 1);
  }
}

function pauseTimer(id) {
  if (timers.has(id)) {
    const timer = timers.get(id);
    clearTimeout(timer);
    pausedTimers.add(id);
  }
}

function resumeTimer(id) {
  if (pausedTimers.has(id)) {
    const toast = toasts.value.find((t) => t.id === id);
    if (toast) {
      const timer = setTimeout(() => {
        removeToast(id);
      }, toastDuration);
      timers.set(id, timer);
      pausedTimers.delete(id);
    }
  }
}

function formatTime(date) {
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
}


const customTitle = ref('');
const customMessage = ref('');

// New functions for test controls
async function triggerTestNotification() {
  try {
    const response = await fetch('https://realtime.forensicops.online/api/notification/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: customTitle.value || "Test Mode",
        message: customMessage.value || "Testing whether live notification works",
        payload: {
          source: "DEMO",
          path: "https://notification.dozzer.online",
          hosts: [39, 8]
        }
      })
    });

    if (response.ok) {
      customTitle.value = '';
      customMessage.value = '';
    }
  } catch (error) {}
}

function openTestTab() {
  window.open('https://notification.dozzer.online', '_blank');
}

async function copyShareLink() {
  const shareData = {
    title: 'Real-Time Notification Center',
    text: 'Check this live notification system',
    url: 'https://notification.dozzer.online'
  };

  if (navigator.share) {
    try {
      await navigator.share(shareData);
    } catch (err) {}
  } else {
    navigator.clipboard.writeText(shareData.url);
    linkCopied.value = true;
    setTimeout(() => {
      linkCopied.value = false;
    }, 2000);
  }
}

// Toast icon components
function getToastIcon(type) {
  const icons = {
    success: {
      template: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"></path></svg>',
    },
    error: {
      template: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"></path></svg>',
    },
    warning: {
      template: '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M1 21h22L12 2 1 21zm12-3h-2v-2h2v2zm0-4h-2v-4h2v4z"></path></svg>',
    },
    default: {
      template: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>',
    }
  };
  return icons[type] || icons.default;
}
</script>

<style scoped>
:root {
  --primary: #6366f1;
  --primary-dark: #4f46e5;
  --success: #10b981;
  --warning: #f59e0b;
  --error: #ef4444;
  --dark: #1f2937;
  --light: #f9fafb;
  --border: #e5e7eb;
}

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

.notification-page {
  min-height: 100vh;
  background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
  color: #e2e8f0;
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  padding: 20px;
}

/* Header Controls */
.header-controls {
  display: flex;
  justify-content: space-between;
  align-items: center;
  max-width: 1200px;
  margin: 0 auto 40px;
  gap: 30px;
  flex-wrap: wrap;
}

.control-group {
  display: flex;
  gap: 12px;
  align-items: center;
  flex-wrap: wrap;
}

/* Buttons */
.btn-hear, .btn-test, .btn-open-tab, .btn-share {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  border: none;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
  white-space: nowrap;
}

.btn-hear {
  background: linear-gradient(135deg, #ef4444, #dc2626);
  color: white;
}

.btn-hear:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 16px rgba(239, 68, 68, 0.3);
}

.btn-test {
  background: linear-gradient(135deg, #3b82f6, #2563eb);
  color: white;
}

.btn-test:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 16px rgba(59, 130, 246, 0.3);
}

.btn-open-tab {
  background: linear-gradient(135deg, #10b981, #059669);
  color: white;
}

.btn-open-tab:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 16px rgba(16, 185, 129, 0.3);
}

.btn-share {
  background: linear-gradient(135deg, #8b5cf6, #7c3aed);
  color: white;
}

.btn-share:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 16px rgba(139, 92, 246, 0.3);
}

.btn-share.copied {
  background: linear-gradient(135deg, #10b981, #059669);
}

.status-enabled {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  background: rgba(16, 185, 129, 0.1);
  border: 1px solid rgba(16, 185, 129, 0.3);
  border-radius: 6px;
  font-size: 13px;
  color: #10b981;
}

.status-enabled svg {
  color: #10b981;
}

/* Title Section */
.container {
  max-width: 1200px;
  margin: 0 auto 40px;
  text-align: center;
}

.page-title {
  font-size: 2.5rem;
  font-weight: 700;
  margin-bottom: 10px;
  background: linear-gradient(135deg, #60a5fa, #a78bfa, #f472b6);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  letter-spacing: -0.02em;
}

.page-subtitle {
  font-size: 0.95rem;
  color: #94a3b8;
  margin: 0;
}

/* Toast Container */
.toast-container {
  position: fixed;
  top: 20px;
  right: 20px;
  z-index: 9999;
  pointer-events: none;
  width: 100%;
  max-width: 420px;
}

.toast-stack {
  display: flex;
  flex-direction: column;
  gap: 12px;
  pointer-events: auto;
}

/* Toast Wrapper */
.toast-wrapper {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px 16px;
  background: #1e293b;
  border-radius: 8px;
  border: 1px solid #334155;
  border-left: 4px solid #6366f1;
  box-shadow: 0 10px 32px rgba(0, 0, 0, 0.4);
  position: relative;
  overflow: hidden;
  transition: all 0.2s ease;
}

.toast-wrapper.default {
  border-left-color: #6366f1;
  background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%);
}

.toast-wrapper.success {
  border-left-color: #10b981;
  background: linear-gradient(135deg, #1e293b 0%, #064e3b 100%);
}

.toast-wrapper.warning {
  border-left-color: #f59e0b;
  background: linear-gradient(135deg, #1e293b 0%, #78350f 100%);
}

.toast-wrapper.error {
  border-left-color: #ef4444;
  background: linear-gradient(135deg, #1e293b 0%, #4c0519 100%);
}

.toast-wrapper:hover {
  border-color: #475569;
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.6);
  transform: translateX(-4px);
}

/* Toast Icon */
.toast-icon {
  flex-shrink: 0;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #60a5fa;
}

.toast-wrapper.success .toast-icon {
  color: #10b981;
}

.toast-wrapper.warning .toast-icon {
  color: #f59e0b;
}

.toast-wrapper.error .toast-icon {
  color: #ef4444;
}

/* Toast Content */
.toast-content {
  flex: 1;
  min-width: 0;
}

.toast-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 4px;
  gap: 12px;
}

.toast-header strong {
  font-weight: 600;
  font-size: 14px;
  color: #f1f5f9;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.toast-time {
  font-size: 12px;
  color: #64748b;
  white-space: nowrap;
  flex-shrink: 0;
}

.toast-message {
  font-size: 13px;
  color: #cbd5e1;
  margin: 0;
  line-height: 1.4;
  word-break: break-word;
}

.toast-meta {
  display: flex;
  gap: 8px;
  margin-top: 6px;
  flex-wrap: wrap;
}

.meta-item {
  font-size: 11px;
  color: #64748b;
  background: rgba(148, 163, 184, 0.1);
  padding: 2px 6px;
  border-radius: 3px;
}

/* Close Button */
.toast-close {
  flex-shrink: 0;
  width: 28px;
  height: 28px;
  padding: 4px;
  background: transparent;
  border: none;
  cursor: pointer;
  color: #64748b;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
  transition: all 0.2s ease;
}

.toast-close:hover {
  background: rgba(148, 163, 184, 0.1);
  color: #94a3b8;
}

.toast-close:active {
  transform: scale(0.95);
}

/* Progress Bar */
.toast-progress {
  position: absolute;
  bottom: 0;
  left: 0;
  height: 3px;
  background: linear-gradient(90deg, #6366f1, #8b5cf6);
  animation: slideOutProgress linear forwards;
}

.toast-wrapper.success .toast-progress {
  background: linear-gradient(90deg, #10b981, #059669);
}

.toast-wrapper.warning .toast-progress {
  background: linear-gradient(90deg, #f59e0b, #d97706);
}

.toast-wrapper.error .toast-progress {
  background: linear-gradient(90deg, #ef4444, #dc2626);
}

@keyframes slideOutProgress {
  from {
    width: 100%;
  }
  to {
    width: 0%;
  }
}

/* Animations */
.toast-list-enter-active {
  animation: slideInRight 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}

.toast-list-leave-active {
  animation: slideOutLeft 0.3s cubic-bezier(0.4, 0, 0.6, 1);
}

.toast-list-move {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

@keyframes slideInRight {
  from {
    transform: translateX(100%);
    opacity: 0;
  }
  to {
    transform: translateX(0);
    opacity: 1;
  }
}

@keyframes slideOutLeft {
  from {
    transform: translateX(0);
    opacity: 1;
  }
  to {
    transform: translateX(-100%);
    opacity: 0;
  }
}

/* Notification Badge */
.notification-badge {
  position: fixed;
  bottom: 30px;
  right: 30px;
  width: 48px;
  height: 48px;
  background: linear-gradient(135deg, #6366f1, #8b5cf6);
  color: white;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 700;
  font-size: 18px;
  box-shadow: 0 8px 24px rgba(99, 102, 241, 0.4);
  opacity: 0;
  pointer-events: none;
  transition: all 0.3s ease;
  z-index: 9998;
}

.notification-badge.active {
  opacity: 1;
  pointer-events: auto;
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0%, 100% {
    box-shadow: 0 8px 24px rgba(99, 102, 241, 0.4);
  }
  50% {
    box-shadow: 0 8px 24px rgba(99, 102, 241, 0.8);
  }
}

/* Responsive */
@media (max-width: 768px) {
  .header-controls {
    flex-direction: column;
    align-items: stretch;
    gap: 16px;
  }

  .control-group {
    justify-content: center;
  }

  .page-title {
    font-size: 1.75rem;
  }

  .toast-container {
    max-width: calc(100% - 20px);
    right: 10px;
    left: 10px;
  }

  .toast-wrapper {
    padding: 12px 14px;
  }

  .toast-header strong {
    font-size: 13px;
  }

  .toast-message {
    font-size: 12px;
  }
}

@media (max-width: 480px) {
  .page-title {
    font-size: 1.5rem;
  }

  .btn-hear, .btn-test, .btn-open-tab, .btn-share {
    padding: 8px 12px;
    font-size: 12px;
  }

  .notification-badge {
    bottom: 20px;
    right: 20px;
    width: 44px;
    height: 44px;
    font-size: 16px;
  }

}

  .input-custom {
  padding: 8px 10px;
  border-radius: 6px;
  border: 1px solid #334155;
  background: #0f172a;
  color: #fff;
  font-size: 12px;
}
</style>