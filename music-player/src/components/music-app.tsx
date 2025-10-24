"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import {
  featuredPlaylists,
  heroPlaylist,
  Playlist,
  Song,
} from "@/data/library";

type RepeatMode = "off" | "one";

const formatTime = (seconds: number) => {
  if (!Number.isFinite(seconds)) return "0:00";
  const rounded = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(rounded / 60);
  const secs = rounded % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
};

const shuffleSong = (songs: Song[], currentSong: Song) => {
  if (songs.length <= 1) return currentSong;
  const pool = songs.filter((song) => song.id !== currentSong.id);
  const index = Math.floor(Math.random() * pool.length);
  return pool[index];
};

const moods: Record<Playlist["mood"], string> = {
  Focus: "bg-indigo-100 text-indigo-700",
  Workout: "bg-fuchsia-100 text-fuchsia-700",
  Chill: "bg-emerald-100 text-emerald-700",
  Party: "bg-orange-100 text-orange-700",
  Sleep: "bg-sky-100 text-sky-700",
};

export function MusicApp() {
  const songsById = useMemo(() => {
    const map = new Map<string, Song>();
    featuredPlaylists.forEach((playlist) => {
      playlist.songs.forEach((song) => {
        map.set(song.id, song);
      });
    });
    return map;
  }, []);

  const [activePlaylistId, setActivePlaylistId] = useState<string>(
    heroPlaylist.id,
  );
  const [currentSongId, setCurrentSongId] = useState<string>(
    heroPlaylist.songs[0].id,
  );
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isShuffling, setIsShuffling] = useState<boolean>(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>("off");
  const [progress, setProgress] = useState<number>(0);
  const [duration, setDuration] = useState<number>(
    heroPlaylist.songs[0].duration,
  );
  const [volume, setVolume] = useState<number>(0.8);

  const audioRef = useRef<HTMLAudioElement>(null);

  const activePlaylist = useMemo<Playlist>(() => {
    return (
      featuredPlaylists.find(
        (playlist) => playlist.id === activePlaylistId,
      ) ?? heroPlaylist
    );
  }, [activePlaylistId]);

  const currentSong =
    songsById.get(currentSongId) ?? heroPlaylist.songs[0];

  const playSong = useCallback(
    (song: Song, playlistId: string) => {
      setActivePlaylistId(playlistId);
      setDuration(song.duration);
      setProgress(0);
      setIsPlaying(true);
      setCurrentSongId((previousId) => {
        if (previousId === song.id) {
          const audio = audioRef.current;
          if (audio) {
            audio.currentTime = 0;
            audio.src = song.audioSrc;
            audio
              .play()
              .then(() => {
                setIsPlaying(true);
              })
              .catch(() => {
                setIsPlaying(false);
              });
          }
          return previousId;
        }
        return song.id;
      });
    },
    [],
  );

  const goToNext = useCallback(() => {
    const playlistSongs = activePlaylist.songs;
    if (playlistSongs.length === 0) return;

    if (isShuffling) {
      const nextSong = shuffleSong(playlistSongs, currentSong);
      playSong(nextSong, activePlaylist.id);
      return;
    }

    const currentIndex = playlistSongs.findIndex(
      (song) => song.id === currentSong.id,
    );
    const nextIndex = (currentIndex + 1) % playlistSongs.length;
    const nextSong = playlistSongs[nextIndex];
    playSong(nextSong, activePlaylist.id);
  }, [activePlaylist, currentSong, isShuffling, playSong]);

  const goToPrevious = useCallback(() => {
    const playlistSongs = activePlaylist.songs;
    if (playlistSongs.length === 0) return;

    const currentIndex = playlistSongs.findIndex(
      (song) => song.id === currentSong.id,
    );
    const previousIndex =
      (currentIndex - 1 + playlistSongs.length) % playlistSongs.length;
    const previousSong = playlistSongs[previousIndex];
    playSong(previousSong, activePlaylist.id);
  }, [activePlaylist, currentSong, playSong]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    audio.volume = volume;
  }, [volume]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const song = currentSong;
    audio.src = song.audioSrc;
    audio.load();

    if (isPlaying) {
      audio
        .play()
        .then(() => {
          setIsPlaying(true);
        })
        .catch(() => {
          setIsPlaying(false);
        });
    } else {
      audio.pause();
    }
  }, [currentSong, isPlaying]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onLoadedMetadata = () => {
      setDuration(audio.duration || currentSong.duration);
    };
    const onTimeUpdate = () => setProgress(audio.currentTime);
    const onEnded = () => {
      if (repeatMode === "one") {
        audio.currentTime = 0;
        void audio.play();
        return;
      }
      goToNext();
    };

    audio.addEventListener("loadedmetadata", onLoadedMetadata);
    audio.addEventListener("timeupdate", onTimeUpdate);
    audio.addEventListener("ended", onEnded);

    return () => {
      audio.removeEventListener("loadedmetadata", onLoadedMetadata);
      audio.removeEventListener("timeupdate", onTimeUpdate);
      audio.removeEventListener("ended", onEnded);
    };
  }, [currentSong, repeatMode, goToNext]);

  const handleTogglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio
        .play()
        .then(() => {
          setIsPlaying(true);
        })
        .catch(() => {
          setIsPlaying(false);
        });
    }
  };

  const handleSeek = (value: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = value;
    setProgress(value);
  };

  const trendingSongs = useMemo(() => {
    const map = new Map<string, Song>();
    featuredPlaylists.forEach((playlist) => {
      playlist.songs.forEach((song) => {
        map.set(song.id, song);
      });
    });
    return Array.from(map.values()).slice(0, 6);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-zinc-950 via-zinc-900 to-black text-zinc-50">
      <header className="px-6 pb-4 pt-12">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.4em] text-zinc-400">
              NovaSound
            </p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight">
              Feel the music
            </h1>
          </div>
          <button
            className="rounded-full bg-zinc-800/80 px-4 py-2 text-sm font-medium text-zinc-200 shadow-lg shadow-black/20 transition hover:bg-zinc-700"
            type="button"
          >
            Upgrade
          </button>
        </div>
        <p className="mt-4 text-sm text-zinc-400">
          Crafted for mobile. Swipe-like controls, curated playlists, and a
          vibrant visualizer inspired layout.
        </p>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-col gap-10 px-4 pb-32">
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-500 via-purple-500 to-sky-500 p-5 shadow-2xl shadow-indigo-950/40">
          <div className="flex items-center justify-between">
            <div>
              <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-medium uppercase tracking-widest text-white">
                Featured mix
              </span>
              <h2 className="mt-4 text-4xl font-bold leading-tight text-white">
                {heroPlaylist.name}
              </h2>
              <p className="mt-2 max-w-sm text-sm text-white/80">
                {heroPlaylist.description}
              </p>
            </div>
            <div className="relative hidden h-32 w-32 sm:block">
              <Image
                src={heroPlaylist.songs[0].cover}
                alt={heroPlaylist.songs[0].title}
                fill
                className="rounded-2xl object-cover shadow-2xl shadow-black/30"
                sizes="128px"
              />
            </div>
          </div>
          <div className="mt-6 flex gap-3">
            <button
              type="button"
              onClick={() => playSong(heroPlaylist.songs[0], heroPlaylist.id)}
              className="flex flex-1 items-center justify-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-zinc-900 shadow-lg shadow-black/30 transition hover:translate-y-0.5 hover:bg-zinc-100 sm:flex-none sm:px-6"
            >
              <PlayIcon />
              Play mix
            </button>
            <button
              type="button"
              className="hidden rounded-full border border-white/40 px-5 py-3 text-sm font-semibold text-white/90 transition hover:border-white hover:bg-white/10 sm:block"
            >
              Favorite
            </button>
          </div>
        </section>

        <section>
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-semibold">Curated Playlists</h3>
            <button
              type="button"
              className="text-sm font-medium text-indigo-300 transition hover:text-indigo-100"
            >
              View all
            </button>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {featuredPlaylists.map((playlist) => (
              <button
                key={playlist.id}
                type="button"
                onClick={() => playSong(playlist.songs[0], playlist.id)}
                className={`relative overflow-hidden rounded-3xl bg-zinc-900 p-4 text-left shadow-lg shadow-black/40 transition hover:-translate-y-1 hover:shadow-purple-900/30 ${
                  playlist.id === activePlaylistId
                    ? "ring-2 ring-purple-400"
                    : ""
                }`}
              >
                <div
                  className={`absolute inset-0 opacity-70 blur-2xl ${playlist.songs[0].color}`}
                />
                <div className="relative flex items-center gap-4">
                  <div className="relative h-20 w-20 flex-shrink-0 overflow-hidden rounded-2xl">
                    <Image
                      src={playlist.songs[0].cover}
                      alt={playlist.name}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="flex flex-1 flex-col gap-2">
                    <span
                      className={`w-fit rounded-full px-2 py-1 text-xs font-semibold ${
                        moods[playlist.mood]
                      }`}
                    >
                      {playlist.mood}
                    </span>
                    <p className="text-base font-semibold text-white">
                      {playlist.name}
                    </p>
                    <p className="line-clamp-2 text-xs text-zinc-300">
                      {playlist.description}
                    </p>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>

        <section>
          <h3 className="text-xl font-semibold">Trending now</h3>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {trendingSongs.map((song) => {
              const parentPlaylist =
                featuredPlaylists.find((playlist) =>
                  playlist.songs.some(({ id }) => id === song.id),
                ) ?? heroPlaylist;

              return (
                <button
                  key={song.id}
                  type="button"
                  onClick={() => playSong(song, parentPlaylist.id)}
                  className={`flex items-center gap-3 rounded-2xl bg-zinc-900/90 p-3 text-left shadow-lg shadow-black/30 transition hover:-translate-y-0.5 hover:bg-zinc-800 ${
                    song.id === currentSong.id ? "ring-2 ring-indigo-400" : ""
                  }`}
                >
                  <div className="relative h-14 w-14 overflow-hidden rounded-2xl">
                    <Image
                      src={song.cover}
                      alt={song.title}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="flex flex-1 flex-col text-sm">
                    <span className="font-semibold text-white">
                      {song.title}
                    </span>
                    <span className="text-xs text-zinc-300">{song.artist}</span>
                  </div>
                  <span className="text-xs text-zinc-400">
                    {formatTime(song.duration)}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </main>

      <footer className="fixed inset-x-0 bottom-0 mx-auto w-full max-w-3xl px-4 pb-6">
        <div className="rounded-3xl bg-zinc-950/90 backdrop-blur-xl shadow-2xl shadow-black/50">
          <div className="flex flex-col gap-5 p-5">
            <div className="flex items-center gap-4">
              <div className="relative h-16 w-16 overflow-hidden rounded-2xl">
                <Image
                  src={currentSong.cover}
                  alt={currentSong.title}
                  fill
                  className="object-cover"
                />
              </div>
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-base font-semibold text-white">
                  {currentSong.title}
                </span>
                <span className="truncate text-sm text-zinc-400">
                  {currentSong.artist}
                </span>
              </div>
              <button
                type="button"
                onClick={handleTogglePlay}
                className="grid h-14 w-14 place-items-center rounded-full bg-white text-zinc-900 shadow-lg transition hover:scale-105 active:scale-95"
              >
                {isPlaying ? <PauseIcon /> : <PlayIcon />}
              </button>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-medium text-zinc-400">
                {formatTime(progress)}
              </span>
              <input
                aria-label="seek"
                type="range"
                min={0}
                max={duration || currentSong.duration}
                step={1}
                value={progress}
                onChange={(event) => handleSeek(Number(event.target.value))}
                className="h-1 flex-1 cursor-pointer appearance-none rounded-full bg-zinc-800 accent-indigo-400"
              />
              <span className="text-xs font-medium text-zinc-400">
                {formatTime(duration)}
              </span>
            </div>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2 text-sm text-zinc-300">
                <button
                  type="button"
                  onClick={() => setIsShuffling((previous) => !previous)}
                  className={`flex items-center gap-2 rounded-full px-3 py-1.5 transition ${
                    isShuffling
                      ? "bg-indigo-500/20 text-indigo-200"
                      : "hover:bg-zinc-800"
                  }`}
                >
                  <ShuffleIcon active={isShuffling} />
                  Shuffle
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setRepeatMode((previous) =>
                      previous === "off" ? "one" : "off",
                    )
                  }
                  className={`flex items-center gap-2 rounded-full px-3 py-1.5 transition ${
                    repeatMode === "one"
                      ? "bg-indigo-500/20 text-indigo-200"
                      : "hover:bg-zinc-800"
                  }`}
                >
                  <RepeatIcon active={repeatMode === "one"} />
                  Repeat
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={goToPrevious}
                  className="grid h-10 w-10 place-items-center rounded-full bg-zinc-900 text-white shadow-lg shadow-black/20 transition hover:bg-zinc-800"
                >
                  <PrevIcon />
                </button>
                <button
                  type="button"
                  onClick={goToNext}
                  className="grid h-10 w-10 place-items-center rounded-full bg-zinc-900 text-white shadow-lg shadow-black/20 transition hover:bg-zinc-800"
                >
                  <NextIcon />
                </button>
              </div>
              <div className="flex items-center gap-3 text-sm text-zinc-300">
                <VolumeIcon />
                <input
                  aria-label="volume"
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={volume}
                  onChange={(event) => setVolume(Number(event.target.value))}
                  className="h-1 w-24 cursor-pointer appearance-none rounded-full bg-zinc-800 accent-indigo-400"
                />
              </div>
            </div>
          </div>
        </div>
      </footer>

      <audio ref={audioRef} className="hidden" preload="metadata" />
    </div>
  );
}

const PlayIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="currentColor"
    className="h-5 w-5"
    aria-hidden
  >
    <path d="M5.25 4.432a1 1 0 0 1 1.518-.854l12 7.568a1 1 0 0 1 0 1.708l-12 7.568A1 1 0 0 1 5.25 19.568V4.432Z" />
  </svg>
);

const PauseIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="currentColor"
    className="h-5 w-5"
    aria-hidden
  >
    <path d="M5.25 4A1.25 1.25 0 0 1 6.5 2.75h2A1.25 1.25 0 0 1 9.75 4v16A1.25 1.25 0 0 1 8.5 21.25h-2A1.25 1.25 0 0 1 5.25 20V4Zm9 0A1.25 1.25 0 0 1 15.5 2.75h2A1.25 1.25 0 0 1 18.75 4v16a1.25 1.25 0 0 1-1.25 1.25h-2A1.25 1.25 0 0 1 14.25 20V4Z" />
  </svg>
);

const NextIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="currentColor"
    className="h-5 w-5"
    aria-hidden
  >
    <path d="M4.5 4.432a1 1 0 0 1 1.518-.854l9.5 5.987V4a1 1 0 0 1 2 0v16a1 1 0 0 1-2 0v-5.565l-9.5 5.987A1 1 0 0 1 4.5 19.568V4.432Z" />
  </svg>
);

const PrevIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="currentColor"
    className="h-5 w-5"
    aria-hidden
  >
    <path d="M19.5 4.432a1 1 0 0 0-1.518-.854l-9.5 5.987V4a1 1 0 0 0-2 0v16a1 1 0 0 0 2 0v-5.565l9.5 5.987a1 1 0 0 0 1.518-0.854V4.432Z" />
  </svg>
);

const ShuffleIcon = ({ active }: { active: boolean }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.6}
    className={`h-5 w-5 ${active ? "text-indigo-200" : "text-zinc-400"}`}
    aria-hidden
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M16.5 6h2.25M16.5 6l3 3m-3-3 3-3M3.75 6h6l2.25 3m2.25 3h4.5M16.5 12l3 3m-3-3 3-3M3.75 18h6l2.25-3"
    />
  </svg>
);

const RepeatIcon = ({ active }: { active: boolean }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.6}
    className={`h-5 w-5 ${active ? "text-indigo-200" : "text-zinc-400"}`}
    aria-hidden
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M17.25 17.25H6A3.75 3.75 0 0 1 6 9h12.75"
    />
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M6.75 6.75H18a3.75 3.75 0 1 1 0 7.5H5.25"
    />
    {active ? (
      <text
        x="12"
        y="13.5"
        textAnchor="middle"
        fontSize="7"
        fontWeight="bold"
        fill="currentColor"
      >
        1
      </text>
    ) : null}
  </svg>
);

const VolumeIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="currentColor"
    className="h-5 w-5 text-zinc-400"
    aria-hidden
  >
    <path d="M11.383 2.04a1 1 0 0 1 1.117.21l3.75 3.75a1 1 0 0 1 .293.707v10.586a1 1 0 0 1-.293.707l-3.75 3.75A1 1 0 0 1 12 22a1 1 0 0 1-.617-.21L8.021 19H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h4.021l3.362-2.79Z" />
    <path d="M18.657 6.343a1 1 0 0 1 1.414 0A7.972 7.972 0 0 1 22 12a7.972 7.972 0 0 1-1.929 5.657 1 1 0 1 1-1.485-1.34A5.977 5.977 0 0 0 20 12a5.977 5.977 0 0 0-1.414-3.657 1 1 0 0 1 0-1.414Z" />
  </svg>
);
