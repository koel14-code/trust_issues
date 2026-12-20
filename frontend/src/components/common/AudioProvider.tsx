import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  audioEngine,
  type AmbienceId,
  type AudioSnapshot,
  type SoundId,
} from '../../lib/audioEngine';

interface AudioContextValue extends AudioSnapshot {
  toggleMute: () => void;
  setMuted: (muted: boolean) => void;
  setSfxVolume: (volume: number) => void;
  setAmbienceVolume: (volume: number) => void;
  play: (id: SoundId) => boolean;
  playOnce: (key: string, id: SoundId) => boolean;
  clearKey: (key: string) => void;
  setAmbience: (id: AmbienceId) => void;
  setTension: (level: number) => void;
  duckMusic: (scale: number, durationMs?: number) => void;
}

const AudioReactContext = createContext<AudioContextValue | null>(null);

export function AudioProvider({ children }: { children: ReactNode }) {
  const [snapshot, setSnapshot] = useState<AudioSnapshot>(() => audioEngine.getSnapshot());

  useEffect(() => {
    return audioEngine.subscribe(setSnapshot);
  }, []);

  const toggleMute = useCallback(() => audioEngine.toggleMute(), []);
  const setMuted = useCallback((muted: boolean) => audioEngine.setMuted(muted), []);
  const setSfxVolume = useCallback((volume: number) => audioEngine.setSfxVolume(volume), []);
  const setAmbienceVolume = useCallback(
    (volume: number) => audioEngine.setAmbienceVolume(volume),
    [],
  );
  const play = useCallback((id: SoundId) => audioEngine.play(id), []);
  const playOnce = useCallback(
    (key: string, id: SoundId) => audioEngine.playOnce(key, id),
    [],
  );
  const clearKey = useCallback((key: string) => audioEngine.clearKey(key), []);
  const setAmbience = useCallback((id: AmbienceId) => audioEngine.setAmbience(id), []);
  const setTension = useCallback((level: number) => audioEngine.setTension(level), []);
  const duckMusic = useCallback(
    (scale: number, durationMs?: number) => audioEngine.duckMusic(scale, durationMs),
    [],
  );

  const value = useMemo<AudioContextValue>(
    () => ({
      ...snapshot,
      toggleMute,
      setMuted,
      setSfxVolume,
      setAmbienceVolume,
      play,
      playOnce,
      clearKey,
      setAmbience,
      setTension,
      duckMusic,
    }),
    [
      clearKey,
      duckMusic,
      play,
      playOnce,
      setAmbience,
      setAmbienceVolume,
      setMuted,
      setSfxVolume,
      setTension,
      snapshot,
      toggleMute,
    ],
  );

  return <AudioReactContext.Provider value={value}>{children}</AudioReactContext.Provider>;
}

export function useAudio(): AudioContextValue {
  const ctx = useContext(AudioReactContext);
  if (!ctx) {
    throw new Error('useAudio must be used inside <AudioProvider>.');
  }
  return ctx;
}
