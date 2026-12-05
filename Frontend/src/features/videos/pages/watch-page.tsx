import { useParams } from "react-router-dom";
import { WatchView } from "../components/watch-view";

export default function WatchPage() {
  const { videoId } = useParams<{ videoId: string }>();

  return (
    <div className="w-full min-h-screen bg-white dark:bg-slate-950/20 relative z-0">
      {videoId && <WatchView videoId={videoId} />}
    </div>
  );
}
