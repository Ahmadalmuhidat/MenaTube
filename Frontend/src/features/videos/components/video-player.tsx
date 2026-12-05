import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import videojs from "video.js";
import "video.js/dist/video-js.css";
import { Settings } from "lucide-react";
import { useAuth } from "@clerk/clerk-react";
import { useRecordViewMutation } from "../hooks/use-videos";

interface VideoPlayerProps {
  videoUrl?: string;
  thumbnailUrl?: string;
  videoId: string;
  resolutions?: { label: string; url: string }[];
}

export const VideoPlayer = ({
  videoUrl,
  thumbnailUrl,
  videoId,
  resolutions = [],
}: VideoPlayerProps) => {
  const { getToken } = useAuth();
  const videoRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<any>(null);
  const getPreferredUrl = (resList: { label: string; url: string }[], fallback?: string) => {
    if (resList && resList.length > 0) {
      const sorted = [...resList].sort(
        (a, b) => parseInt(b.label) - parseInt(a.label)
      );
      return sorted[0].url;
    }
    return fallback;
  };

  const [currentUrl, setCurrentUrl] = useState(() => getPreferredUrl(resolutions, videoUrl));
  const [portalContainer, setPortalContainer] = useState<Element | null>(null);
  const [showQualityMenu, setShowQualityMenu] = useState(false);

  const recordViewMutation = useRecordViewMutation(videoId, getToken);
  const hasRecordedViewRef = useRef(false);

  // Reset view record flag when video changes
  useEffect(() => {
    hasRecordedViewRef.current = false;
  }, [videoId]);

  // Update currentUrl when resolutions or videoUrl change
  useEffect(() => {
    const preferred = getPreferredUrl(resolutions, videoUrl);
    if (preferred && preferred !== currentUrl) {
      setCurrentUrl(preferred);
    }
  }, [resolutions, videoUrl]);

  const viewVideo = async () => {
    if (!videoId) return;
    try {
      await recordViewMutation.mutateAsync();
    } catch (error) {
      console.error("Failed to record view:", error);
    }
  };

  useEffect(() => {
    if (!videoRef.current) return;
    if (!currentUrl) return;

    // If player already exists, just update the source if the media URL genuinely changed
    if (playerRef.current) {
      const activeSrc = playerRef.current.currentSrc() || "";
      const cleanActiveSrc = activeSrc.split("?")[0];
      const cleanNewSrc = currentUrl.split("?")[0];

      if (cleanActiveSrc !== cleanNewSrc) {
        const currentTime = playerRef.current.currentTime();
        const isPaused = playerRef.current.paused();

        playerRef.current.src({ type: "video/mp4", src: currentUrl });

        playerRef.current.ready(() => {
          playerRef.current.currentTime(currentTime);
          if (!isPaused) {
            playerRef.current.play()?.catch?.(() => {});
          }
        });
      }
      return;
    }

    const videoElement = document.createElement("video-js");
    videoElement.classList.add("vjs-big-play-centered", "vjs-custom-theme");
    videoRef.current.appendChild(videoElement);
    setPortalContainer(videoElement);

    const player = (playerRef.current = videojs(
      videoElement,
      {
        autoplay: true,
        controls: true,
        responsive: true,
        fill: true,
        preload: "auto",
        poster: thumbnailUrl,
        playbackRates: [0.5, 1, 1.5, 2],
        userActions: {
          hotkeys: true,
          click: true,
        },
        controlBar: {
          children: [
            "playToggle",
            "volumePanel",
            "currentTimeDisplay",
            "timeDivider",
            "durationDisplay",
            "progressControl",
            "playbackRateMenuButton",
            "subsCapsButton",
            "audioTrackButton",
            "fullscreenToggle",
          ],
        },
        sources: [
          {
            src: currentUrl,
            type: "video/mp4",
          },
        ],
      }
    ));

    player.on("play", () => {
      if (!hasRecordedViewRef.current) {
        hasRecordedViewRef.current = true;
        viewVideo();
      }
    });
  }, [currentUrl, thumbnailUrl, videoId]);

  // Handle player disposal strictly on component unmount
  useEffect(() => {
    return () => {
      if (playerRef.current && !playerRef.current.isDisposed()) {
        playerRef.current.dispose();
        playerRef.current = null;
      }
    };
  }, []);

  if (!videoUrl) {
    return (
      <div className="aspect-video bg-slate-900 rounded-xl flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white" />
      </div>
    );
  }

  return (
    <div className="aspect-video bg-black rounded-xl overflow-hidden shadow-2xl relative group border border-slate-800">
      {portalContainer && resolutions && resolutions.length > 0 && createPortal(
        <div className="absolute top-4 right-4 z-[99] flex flex-col items-end opacity-0 group-hover:opacity-100 transition-opacity">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowQualityMenu(!showQualityMenu)}
              className="p-2 bg-black/60 hover:bg-black/80 rounded-full text-white backdrop-blur-sm transition-all shadow-lg border border-white/10"
            >
              <Settings className="w-5 h-5" />
            </button>
          </div>

          {showQualityMenu && (
            <div className="mt-2 bg-black/80 rounded-xl border border-white/20 overflow-hidden flex flex-col backdrop-blur-md shadow-2xl min-w-[120px]">
              <div className="px-3 py-2 text-xs font-semibold text-slate-400 border-b border-white/10 uppercase tracking-wider">
                Quality
              </div>
              {resolutions
                .sort((a, b) => parseInt(b.label) - parseInt(a.label))
                .map((r) => (
                  <button
                    key={r.label}
                    onClick={() => {
                      setCurrentUrl(r.url);
                      setShowQualityMenu(false);
                    }}
                    className={`px-4 py-2.5 text-sm text-left hover:bg-white/10 transition-colors ${
                      currentUrl === r.url
                        ? "text-red-500 font-bold bg-white/5"
                        : "text-white"
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
            </div>
          )}
        </div>,
        portalContainer
      )}

      <div data-vjs-player ref={videoRef} className="w-full h-full" />

      <style>{`
        .vjs-custom-theme.video-js {
          background-color: transparent;
          font-family: inherit;
        }
        .vjs-custom-theme .vjs-control-bar {
          background: linear-gradient(
            to top,
            rgba(0, 0, 0, 0.9) 0%,
            rgba(0, 0, 0, 0.4) 50%,
            transparent 100%
          ) !important;
          height: 4.5em;
          display: flex;
          align-items: center;
          padding: 0 10px;
        }

        /* YouTube-like Progress Bar */
        .vjs-custom-theme .vjs-progress-control {
          position: absolute;
          width: calc(100% - 20px);
          top: -1em;
          height: 1.5em;
          left: 10px;
          z-index: 10;
        }
        .vjs-custom-theme .vjs-progress-control .vjs-progress-holder {
          height: 4px;
          margin: 0;
          transition: height 0.1s ease;
          background-color: rgba(255, 255, 255, 0.2);
        }
        .vjs-custom-theme .vjs-progress-control:hover .vjs-progress-holder {
          height: 6px;
        }
        .vjs-custom-theme .vjs-play-progress {
          background-color: #ef4444;
          height: 100%;
        }
        .vjs-custom-theme .vjs-play-progress:before {
          content: "";
          position: absolute;
          right: -6px;
          top: 50%;
          width: 12px;
          height: 12px;
          border-radius: 50%;
          background-color: #ef4444;
          display: block;
          transform: translateY(-50%) scale(1);
          transition: transform 0.1s ease;
        }
        .vjs-custom-theme .vjs-progress-control:not(:hover) .vjs-play-progress:before {
          transform: translateY(-50%) scale(0.7);
        }
        .vjs-custom-theme .vjs-load-progress {
          background-color: rgba(255, 255, 255, 0.3) !important;
          height: 100%;
        }

        .vjs-custom-theme .vjs-big-play-button {
          background-color: rgba(239, 68, 68, 0.95);
          border: none;
          height: 1.5em;
          width: 1.5em;
          line-height: 1.5em;
          border-radius: 50%;
          transition: all 0.3s;
          box-shadow: 0 0 20px rgba(239, 68, 68, 0.4);
        }
        .vjs-custom-theme:hover .vjs-big-play-button {
          background-color: #ef4444;
          transform: scale(1.1);
        }

        .vjs-custom-theme.vjs-has-started .vjs-big-play-button,
        .vjs-custom-theme.vjs-playing .vjs-big-play-button {
          display: none !important;
        }

        .vjs-custom-theme .vjs-play-control.vjs-playing .vjs-icon-placeholder:before {
          content: "\\f103" !important;
        }

        .vjs-custom-theme .vjs-play-control.vjs-paused .vjs-icon-placeholder:before,
        .vjs-custom-theme .vjs-play-control:not(.vjs-playing) .vjs-icon-placeholder:before {
          content: "\\f101" !important;
        }
      `}</style>
    </div>
  );
};
