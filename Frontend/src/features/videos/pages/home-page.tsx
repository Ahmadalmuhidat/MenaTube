import { useSearchParams } from "react-router-dom";
import { VideoGrid } from "../components/video-grid";

export default function HomePage() {
  const [searchParams] = useSearchParams();
  const category = searchParams.get("category");

  return (
    <div className="w-full min-h-screen px-4 py-6">
      <VideoGrid category={category} />
    </div>
  );
}
