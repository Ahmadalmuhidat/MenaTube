import { useParams } from "react-router-dom";
import { ChannelView } from "@/features/channels/components/channel-view";

export default function ChannelPage() {
  const { id } = useParams<{ id: string }>();

  return (
    <div className="w-full min-h-screen bg-white dark:bg-slate-950/20 relative z-0">
      {id && <ChannelView channelId={id} />}
    </div>
  );
}
