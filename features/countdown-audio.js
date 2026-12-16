/* Local recording playback, synchronized with the clock's final 30 seconds. */
(function (root) {
  'use strict';

  class Soundtrack {
    constructor({ getContext, src, fetchFile = url => fetch(url), readStored = async () => null, onError = () => {} }) {
      Object.assign(this, { getContext, src, fetchFile, readStored, onError });
      this.buffer = null;
      this.loading = null;
      this.source = null;
      this.last = null;
      this.muted = false;
      this.version = 0;
      this.reported = false;
    }

    async load() {
      if (this.buffer) return this.buffer;
      if (this.loading) return this.loading;
      const version = this.version;
      this.loading = (async () => {
        try {
          let stored;
          try { stored = await this.readStored(); } catch { /* Local-file fallback if storage is unavailable. */ }
          let bytes;
          if (stored) bytes = await stored.arrayBuffer();
          else {
            const response = await this.fetchFile(this.src);
            if (!response.ok) throw new Error('Clock music is missing. Add your recording in Edit quiz → Clock music.');
            bytes = await response.arrayBuffer();
          }
          const buffer = await this.getContext().decodeAudioData(bytes);
          if (version !== this.version) return null;
          if (buffer.duration < 29.5) throw new Error('Choose a clock recording at least 30 seconds long.');
          this.buffer = buffer;
          this.reported = false;
          this.sync(this.last, this.muted);
          return buffer;
        } catch (error) {
          if (version === this.version) {
            this.loading = null;
            if (!this.reported) this.onError(error.message);
            this.reported = true;
          }
          return null;
        }
      })();
      return this.loading;
    }

    async setFile(file) {
      const version = ++this.version;
      this.stop();
      this.buffer = null;
      this.loading = null;
      const buffer = await this.getContext().decodeAudioData(await file.arrayBuffer());
      if (version !== this.version) return;
      if (buffer.duration < 29.5) throw new Error('Choose a recording at least 30 seconds long.');
      this.buffer = buffer;
      this.reported = false;
      this.sync(this.last, this.muted);
    }

    sync(snapshot, muted = false) {
      this.last = snapshot;
      this.muted = muted;
      // The clock reaches zero before a recording's closing note/reverb ends.
      // Let an existing source finish; never start or replay music at zero.
      if (snapshot?.state === 'expired' && !muted && this.source) return;
      if (!snapshot || snapshot.state !== 'running' || snapshot.remainingMs <= 0 || snapshot.remainingMs > 30000 || muted || !this.buffer) {
        this.stop();
        return;
      }
      const context = this.getContext();
      const offset = (30000 - snapshot.remainingMs) / 1000;
      if (offset >= this.buffer.duration) { this.stop(); return; }
      if (this.source) {
        const playingOffset = this.offset + context.currentTime - this.startedAt;
        if (Math.abs(playingOffset - offset) < 0.3) return;
        this.stop();
      }
      const source = context.createBufferSource();
      source.buffer = this.buffer;
      source.connect(context.destination);
      this.source = source;
      this.offset = offset;
      this.startedAt = context.currentTime;
      source.onended = () => {
        source.disconnect();
        if (this.source === source) this.source = null;
      };
      source.start(0, offset, this.buffer.duration - offset);
    }

    stop() {
      if (!this.source) return;
      const source = this.source;
      this.source = null;
      try { source.stop(); } catch { /* Already ended. */ }
      source.disconnect();
    }

    detach() {
      this.last = null;
      this.stop();
    }

    setMuted(muted) { this.sync(this.last, muted); }
  }

  function recordingStore() {
    let database;
    const open = () => database || (database = new Promise((resolve, reject) => {
      const request = indexedDB.open('midnight-quiz-clock-music', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('recordings');
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
    }));
    return {
      async get() {
        const db = await open();
        return new Promise((resolve, reject) => {
          const request = db.transaction('recordings').objectStore('recordings').get('clock');
          request.onsuccess = () => resolve(request.result || null);
          request.onerror = () => reject(request.error);
        });
      },
      async set(file) {
        const db = await open();
        return new Promise((resolve, reject) => {
          const transaction = db.transaction('recordings', 'readwrite');
          transaction.objectStore('recordings').put(file, 'clock');
          transaction.oncomplete = () => resolve();
          transaction.onerror = () => reject(transaction.error);
          transaction.onabort = () => reject(transaction.error);
        });
      }
    };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { Soundtrack };
  else { root.CountdownSoundtrack = Soundtrack; root.clockRecordingStore = recordingStore; }
})(globalThis);
