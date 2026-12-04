// ==============================================================================
// IBN BADIS EDUCATIONAL PLATFORM — REALTIME DATABASE SYNC SERVICE
// Broadcasts and receives live student registration events across tabs & components
// ==============================================================================

import type { StudentProfile } from '../types/auth';

const SYNC_CHANNEL_NAME = 'ibn_badis_realtime_db_channel';
const LAST_REG_STORAGE_KEY = 'ibn_badis_last_registration_event';

export const dbSync = {
  /**
   * Broadcast a newly registered student profile to all active listeners
   */
  notifyRegistration(profile: StudentProfile): void {
    try {
      // 1. Dispatch custom DOM event in the current window
      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('ibn_badis_student_registered', {
            detail: profile,
          })
        );

        // 2. BroadcastChannel for fast real-time cross-tab syncing
        if ('BroadcastChannel' in window) {
          const channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
          channel.postMessage({
            type: 'NEW_REGISTRATION',
            profile,
            timestamp: Date.now(),
          });
          channel.close();
        }

        // 3. Storage event fallback for older browsers or external windows
        localStorage.setItem(
          LAST_REG_STORAGE_KEY,
          JSON.stringify({
            profile,
            timestamp: Date.now(),
          })
        );
      }
    } catch (err) {
      console.warn('Realtime broadcast note:', err);
    }
  },

  /**
   * Subscribe to real-time new student registration events
   */
  subscribeToRegistrations(onNewStudent: (profile: StudentProfile) => void): () => void {
    if (typeof window === 'undefined') return () => {};

    // 1. In-window custom event handler
    const handleCustomEvent = (e: Event) => {
      const detail = (e as CustomEvent<StudentProfile>).detail;
      if (detail && detail.id) {
        onNewStudent(detail);
      }
    };
    window.addEventListener('ibn_badis_student_registered', handleCustomEvent);

    // 2. Cross-tab BroadcastChannel listener
    let channel: BroadcastChannel | null = null;
    if ('BroadcastChannel' in window) {
      try {
        channel = new BroadcastChannel(SYNC_CHANNEL_NAME);
        channel.onmessage = (event) => {
          if (event.data?.type === 'NEW_REGISTRATION' && event.data.profile) {
            onNewStudent(event.data.profile);
          }
        };
      } catch (err) {
        console.warn('BroadcastChannel listener error:', err);
      }
    }

    // 3. Cross-window storage event listener
    const handleStorage = (e: StorageEvent) => {
      if (e.key === LAST_REG_STORAGE_KEY && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue);
          if (parsed?.profile && parsed.profile.id) {
            onNewStudent(parsed.profile);
          }
        } catch {
          // ignore parsing error
        }
      }
    };
    window.addEventListener('storage', handleStorage);

    // Cleanup subscription
    return () => {
      window.removeEventListener('ibn_badis_student_registered', handleCustomEvent);
      window.removeEventListener('storage', handleStorage);
      if (channel) {
        channel.close();
      }
    };
  },
};
