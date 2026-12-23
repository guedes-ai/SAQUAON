import React, { useEffect, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { DEFAULT_VOLUME, oceanAudio } from '../utils/oceanAudio';

export const AudioPlayerPill: React.FC<{ className?: string }> = ({ className = '' }) => {
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [volume, setVolume] = useState<number>(DEFAULT_VOLUME);

  const toggleSound = () => {
    if (isPlaying) {
      oceanAudio.stop();
      setIsPlaying(false);
    } else if (oceanAudio.play()) {
      setIsPlaying(true);
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    oceanAudio.setVolume(val);
  };

  useEffect(() => {
    return () => {
      oceanAudio.stop();
    };
  }, []);

  const label = isPlaying ? 'Desligar som das ondas' : 'Ligar som das ondas';

  return (
    <div className={`relative flex shrink-0 items-center ${className}`}>
      <button
        type="button"
        onClick={toggleSound}
        aria-pressed={isPlaying}
        aria-label={label}
        title={label}
        className={`flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl transition-colors hover:bg-white/15 ${isPlaying ? 'text-sol' : ''}`}
      >
        {isPlaying ? <Volume2 className="h-[22px] w-[22px]" /> : <VolumeX className="h-[22px] w-[22px]" />}
      </button>
      {isPlaying && (
        <div className="absolute top-full right-0 z-10 hidden rounded-xl bg-mar-fundo p-4 sm:block">
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={volume}
            onChange={handleVolumeChange}
            aria-label="Volume do som das ondas"
            title={`Volume: ${Math.round(volume * 100)}%`}
            className="block w-32 cursor-pointer accent-sol"
          />
        </div>
      )}
    </div>
  );
};
