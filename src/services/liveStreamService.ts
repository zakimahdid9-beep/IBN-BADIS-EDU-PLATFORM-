// ==============================================================================
// IBN BADIS EDUCATIONAL PLATFORM — LIVE STREAM SERVICE
// Allows teachers to schedule, start, and end live interactive streams
// ==============================================================================

export interface LiveStream {
  id: string;
  title: string;
  subjectName: string;
  branch: string;
  teacherId: string;
  teacherName: string;
  scheduledTime: string; // ISO string or human date-time
  status: 'scheduled' | 'live' | 'ended';
  streamUrl?: string;
  viewerCount?: number;
  description?: string;
  createdAt: string;
  startedAt?: string;
  endedAt?: string;
}

const STREAMS_STORAGE_KEY = 'ibn_badis_live_streams_list';
const STREAM_EVENT = 'ibn_badis_stream_change_event';

const notifyStreamChange = () => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(STREAM_EVENT));
  }
};

const getStoredStreams = (): LiveStream[] => {
  try {
    const raw = localStorage.getItem(STREAMS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const saveStoredStreams = (streams: LiveStream[]): void => {
  try {
    localStorage.setItem(STREAMS_STORAGE_KEY, JSON.stringify(streams));
    notifyStreamChange();
  } catch (err) {
    console.error('Failed to save streams:', err);
  }
};

export const liveStreamService = {
  subscribe(callback: () => void): () => void {
    const handler = () => callback();
    window.addEventListener(STREAM_EVENT, handler);
    return () => window.removeEventListener(STREAM_EVENT, handler);
  },

  getAllStreams(): LiveStream[] {
    return getStoredStreams();
  },

  getStreamsForTeacher(teacherId: string): LiveStream[] {
    const all = getStoredStreams();
    return all.filter((s) => s.teacherId === teacherId);
  },

  getStreamsForBranch(branch: string): LiveStream[] {
    const all = getStoredStreams();
    return all.filter((s) => s.branch === branch);
  },

  createStream(data: {
    title: string;
    subjectName: string;
    branch: string;
    teacherId: string;
    teacherName: string;
    scheduledTime: string;
    streamUrl?: string;
    description?: string;
  }): LiveStream {
    const streams = getStoredStreams();
    const newStream: LiveStream = {
      id: `stream-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      title: data.title.trim(),
      subjectName: data.subjectName.trim(),
      branch: data.branch.trim(),
      teacherId: data.teacherId,
      teacherName: data.teacherName,
      scheduledTime: data.scheduledTime,
      status: 'scheduled',
      streamUrl: data.streamUrl?.trim() || '',
      description: data.description?.trim() || '',
      viewerCount: 0,
      createdAt: new Date().toISOString(),
    };

    const updated = [newStream, ...streams];
    saveStoredStreams(updated);
    return newStream;
  },

  startStream(id: string): LiveStream {
    const streams = getStoredStreams();
    const idx = streams.findIndex((s) => s.id === id);
    if (idx === -1) throw new Error('البث المباشر غير موجود');

    const updated = {
      ...streams[idx],
      status: 'live' as const,
      startedAt: new Date().toISOString(),
      viewerCount: Math.floor(Math.random() * 15) + 8, // simulated live viewers
    };

    streams[idx] = updated;
    saveStoredStreams(streams);
    return updated;
  },

  endStream(id: string): LiveStream {
    const streams = getStoredStreams();
    const idx = streams.findIndex((s) => s.id === id);
    if (idx === -1) throw new Error('البث المباشر غير موجود');

    const updated = {
      ...streams[idx],
      status: 'ended' as const,
      endedAt: new Date().toISOString(),
    };

    streams[idx] = updated;
    saveStoredStreams(streams);
    return updated;
  },

  deleteStream(id: string): void {
    const streams = getStoredStreams();
    const filtered = streams.filter((s) => s.id !== id);
    saveStoredStreams(filtered);
  },
};
