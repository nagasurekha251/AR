import React, { useState, useEffect } from "react";
import { Youtube, Play, X, ExternalLink, Sparkles, Film } from "lucide-react";

interface Video {
  id: string;
  title: string;
  thumbnail: string;
  channelTitle: string;
  description: string;
}

interface YoutubeSuggestionsProps {
  topic: string;
  themeMode: "light" | "dark";
}

export default function YoutubeSuggestions({ topic, themeMode }: YoutubeSuggestionsProps) {
  const [videos, setVideos] = useState<Video[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSimulated, setIsSimulated] = useState<boolean>(false);
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);

  useEffect(() => {
    if (!topic) return;
    
    let isMounted = true;
    setIsLoading(true);
    
    fetch(`/api/youtube/suggested-videos?q=${encodeURIComponent(topic)}`)
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch suggested videos");
        return res.json();
      })
      .then((data) => {
        if (isMounted) {
          setVideos(data.videos || []);
          setIsSimulated(!!data.isSimulated);
          setIsLoading(false);
        }
      })
      .catch((err) => {
        console.error("Error loading suggested videos:", err);
        if (isMounted) {
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [topic]);

  if (isLoading) {
    return (
      <div className={`p-6 rounded-3xl border text-center space-y-4 animate-pulse transition-all border-orange-500/55 shadow-[0_0_12px_rgba(249,115,22,0.3)] ${
        themeMode === "light" 
          ? "bg-slate-50" 
          : "bg-neutral-900/20"
      }`}>
        <div className="flex justify-center space-x-2">
          <Youtube className="w-5 h-5 text-red-500 animate-bounce" />
          <span className={`text-xs font-mono uppercase tracking-widest ${
            themeMode === "light" ? "text-slate-500" : "text-white/60"
          }`}>
            Hunting Suggested Video Lectures...
          </span>
        </div>
        <div className="flex flex-col gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-neutral-850/10 dark:bg-white/5 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={`p-6 rounded-3xl border text-left space-y-5 transition-all border-orange-500/55 shadow-[0_0_12px_rgba(249,115,22,0.3)] ${
      themeMode === "light" 
        ? "bg-white" 
        : "bg-neutral-900/30"
    }`}>
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center space-x-2.5">
          <div className="w-9 h-9 rounded-xl bg-red-500/10 border border-red-500/25 flex items-center justify-center text-red-500">
            <Youtube className="w-5 h-5" />
          </div>
          <div>
            <h3 className={`text-xs font-mono font-bold tracking-widest uppercase ${
              themeMode === "light" ? "text-slate-900" : "text-white"
            }`}>
              Suggested Video Lectures
            </h3>
            <span className={`text-[10px] font-mono tracking-wider ${
              themeMode === "light" ? "text-slate-500" : "text-white/40"
            }`}>
              CURATED YOUTUBE EDUCATIONAL PATHS
            </span>
          </div>
        </div>

        {/* Dynamic Mode Badge */}
        {isSimulated ? (
          <div className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[9px] font-mono tracking-widest uppercase bg-amber-500/10 text-amber-500 border border-amber-500/20">
            <Sparkles className="w-3 h-3 text-amber-500" />
            <span>Simulated Mode</span>
          </div>
        ) : (
          <div className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[9px] font-mono tracking-widest uppercase bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
            <Film className="w-3 h-3 text-emerald-500" />
            <span>Live YouTube Sync</span>
          </div>
        )}
      </div>

      {isSimulated && (
        <p className={`text-[11px] font-sans leading-relaxed px-4 py-2.5 rounded-xl border ${
          themeMode === "light" 
            ? "bg-amber-50/50 border-amber-200 text-amber-800" 
            : "bg-amber-500/5 border-amber-500/10 text-amber-400"
        }`}>
          <strong>Developer Hint:</strong> Suggestions are matched from our offline educational registry here. To search real-time YouTube dynamically, supply your custom <strong>YOUTUBE_API_KEY</strong> environment variable in settings.
        </p>
      )}

      {/* Main Grid structure / Play state inline */}
      {activeVideoId ? (
        <div className="space-y-4">
          <div className="relative aspect-video w-full rounded-2xl overflow-hidden border border-neutral-800 shadow-2xl bg-black">
            <iframe
              src={`https://www.youtube.com/embed/${activeVideoId}?autoplay=1&rel=0`}
              title="YouTube video player"
              frameBorder="0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="absolute inset-0 w-full h-full"
            />
          </div>
          <div className="flex items-center justify-between">
            <button
              onClick={() => setActiveVideoId(null)}
              className={`px-4.5 py-2 rounded-xl text-xs font-mono uppercase tracking-wider flex items-center space-x-2 transition-all cursor-pointer ${
                themeMode === "light"
                  ? "bg-slate-100 hover:bg-slate-200 text-slate-800"
                  : "bg-white/10 hover:bg-white/20 text-white"
              }`}
            >
              <X className="w-4 h-4" />
              <span>Minimize Video Player</span>
            </button>
            
            <a
              href={`https://www.youtube.com/watch?v=${activeVideoId}`}
              target="_blank"
              rel="noopener noreferrer"
              className={`px-4.5 py-2 rounded-xl text-xs font-mono uppercase tracking-wider flex items-center space-x-2 transition-all ${
                themeMode === "light"
                  ? "bg-red-50 hover:bg-red-100 text-red-600 border border-red-200"
                  : "bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/25"
              }`}
            >
              <span>Watch on YouTube</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {videos.map((vid) => (
            <div
              key={vid.id}
              onClick={() => setActiveVideoId(vid.id)}
              className={`group flex flex-row items-stretch rounded-2xl border overflow-hidden cursor-pointer transition-all duration-300 transform hover:-translate-y-0.5 hover:shadow-lg ${
                themeMode === "light"
                  ? "bg-slate-50 hover:bg-white border-slate-200 hover:border-red-400/55"
                  : "bg-neutral-900/40 hover:bg-neutral-900/90 border-white/5 hover:border-red-500/25"
              }`}
            >
              {/* Thumbnail Container */}
              <div className="relative aspect-video w-32 sm:w-48 flex-shrink-0 bg-neutral-950 overflow-hidden">
                <img
                  src={vid.thumbnail}
                  alt={vid.title}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                
                {/* Visual Hover Play overlay */}
                <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <div className="w-8 h-8 rounded-full bg-red-600 text-white flex items-center justify-center shadow-lg transform scale-90 group-hover:scale-100 transition-transform duration-350">
                    <Play className="w-4 h-4 fill-white ml-0.5" />
                  </div>
                </div>
              </div>

              {/* Description Body */}
              <div className="p-3 flex-1 min-w-0 flex flex-col justify-between">
                <div>
                  <h4 className={`text-[9px] sm:text-[10px] font-mono uppercase tracking-wider line-clamp-1 ${
                    themeMode === "light" ? "text-slate-500 mb-0.5" : "text-white/40 mb-0.5"
                  }`}>
                    {vid.channelTitle}
                  </h4>
                  <h5 className={`text-xs font-semibold leading-snug line-clamp-2 transition-colors ${
                    themeMode === "light" ? "text-slate-800 group-hover:text-red-600" : "text-white/90 group-hover:text-red-400"
                  }`}>
                    {vid.title}
                  </h5>
                </div>
                <p className={`text-[10px] leading-relaxed line-clamp-2 mt-1 ${
                  themeMode === "light" ? "text-slate-600" : "text-white/60"
                }`}>
                  {vid.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
