import { useState, useEffect, useCallback } from "react";
import { motion } from "framer-motion";
import axios from "axios";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Plant, Trophy, Clock, Camera, ImageSquare } from "@phosphor-icons/react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const FEED_ITEM_ANIM = { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 } };

function MediaDisplay({ item }) {
  const [url, setUrl] = useState(null);

  useEffect(() => {
    if (!item.media_path) return;
    let cancelled = false;
    axios.get(`${API}/community/media/${item.media_path}`, { responseType: "blob" })
      .then((res) => {
        if (cancelled) return;
        setUrl(URL.createObjectURL(res.data));
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [item.media_path]);

  if (!url) return null;
  const isVideo = item.media_type?.startsWith("video/");
  return isVideo
    ? <video src={url} controls className="w-full rounded-xl max-h-64 object-cover" />
    : <img src={url} alt="Community post" className="w-full rounded-xl max-h-64 object-cover" />;
}

export default function CommunityFeed() {
  const [feed, setFeed] = useState([]);
  const [uploading, setUploading] = useState(false);

  const fetchFeed = useCallback(async () => {
    try {
      const res = await axios.get(`${API}/community/feed`);
      setFeed(res.data);
    } catch {
      toast.error("Failed to load community feed");
    }
  }, []);

  useEffect(() => { fetchFeed(); }, [fetchFeed]);

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append("file", file);
    formData.append("caption", "");
    setUploading(true);
    try {
      await axios.post(`${API}/community/post`, formData, { headers: { "Content-Type": "multipart/form-data" } });
      toast.success("Posted to community!");
      fetchFeed();
    } catch {
      toast.error("Upload failed");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const timeAgo = (dateStr) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  };

  return (
    <div className="space-y-5" data-testid="community-feed">

      {/* Header */}
      <div className="rounded-3xl overflow-hidden relative" style={{ minHeight: 140 }}>
        <img
          src="https://images.pexels.com/photos/1084540/pexels-photo-1084540.jpeg?auto=compress&cs=tinysrgb&w=800&h=300&fit=crop"
          alt="Community"
          className="w-full h-full object-cover absolute inset-0"
          style={{ minHeight: 140 }}
        />
        <div className="absolute inset-0 rounded-3xl" style={{ background: "linear-gradient(135deg, rgba(45,90,60,0.88) 0%, rgba(19,42,27,0.75) 100%)" }} />
        <div className="relative z-10 p-6">
          <div className="flex items-center gap-2 mb-1">
            <Trophy size={20} weight="duotone" style={{ color: "var(--ht-brand-accent)" }} />
            <h2 className="text-2xl font-medium text-white" style={{ fontFamily: "Outfit, sans-serif" }}>Community</h2>
          </div>
          <p className="text-sm" style={{ color: "rgba(255,255,255,0.65)" }}>
            Share harvests, photos, and tips with other growers
          </p>
          <div className="flex items-center gap-2 mt-3">
            <span className="text-xs font-medium rounded-full px-3 py-1"
              style={{ backgroundColor: "rgba(212,255,30,0.2)", color: "var(--ht-brand-accent)" }}>
              {feed.length} post{feed.length !== 1 ? "s" : ""}
            </span>
          </div>
        </div>
      </div>

      {/* Upload button */}
      <label className="block">
        <input type="file" accept="image/*,video/*" className="hidden" onChange={handleUpload} data-testid="community-upload-input" />
        <Button
          data-testid="community-upload-btn"
          variant="outline"
          className="w-full rounded-2xl h-12 cursor-pointer transition-all hover:-translate-y-0.5 border-dashed"
          style={{ borderColor: "rgba(45,90,60,0.25)", color: "var(--ht-brand-primary)" }}
          disabled={uploading}
          asChild
        >
          <span className="flex items-center gap-2">
            <Camera size={18} weight="duotone" />
            {uploading ? "Uploading..." : "Share a photo or video"}
          </span>
        </Button>
      </label>

      {/* Feed */}
      {feed.length === 0 ? (
        <div className="text-center py-16">
          <ImageSquare size={48} weight="duotone" className="mx-auto mb-3" style={{ color: "var(--ht-brand-secondary)" }} />
          <p className="text-sm font-medium" style={{ color: "var(--ht-text-secondary)" }}>Nothing posted yet</p>
          <p className="text-xs mt-1" style={{ color: "var(--ht-text-tertiary)" }}>Harvest a plant or share a photo to get started</p>
        </div>
      ) : (
        <div className="space-y-3">
          {feed.map((item, i) => (
            <motion.div
              key={item.id}
              {...FEED_ITEM_ANIM}
              transition={{ delay: i * 0.04 }}
              className="rounded-2xl border overflow-hidden"
              style={{ backgroundColor: "var(--ht-bg-surface)", borderColor: "rgba(19,42,27,0.08)" }}
              data-testid={`feed-item-${item.id}`}
            >
              {/* Media */}
              {item.media_path && (
                <div className="border-b" style={{ borderColor: "rgba(19,42,27,0.06)" }}>
                  <MediaDisplay item={item} />
                </div>
              )}
              {!item.media_path && item.image && item.type === "harvest" && (
                <div className="border-b" style={{ borderColor: "rgba(19,42,27,0.06)" }}>
                  <img src={item.image} alt={item.plant_name} className="w-full max-h-48 object-cover" />
                </div>
              )}

              <div className="p-4 flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                  style={{ backgroundColor: item.type === "harvest" ? "rgba(255,107,53,0.1)" : "rgba(45,90,60,0.08)" }}>
                  {item.type === "harvest"
                    ? <Plant size={18} weight="duotone" style={{ color: "var(--ht-harvest)" }} />
                    : <Camera size={18} weight="duotone" style={{ color: "var(--ht-brand-primary)" }} />
                  }
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium" style={{ fontFamily: "Outfit, sans-serif", color: "var(--ht-text-primary)" }}>
                    {item.type === "harvest"
                      ? `${item.nickname || item.plant_name} harvested!`
                      : item.notes || "Shared a photo"
                    }
                  </p>
                  {item.type === "harvest" && (
                    <p className="text-[10px] mt-0.5" style={{ color: "var(--ht-text-tertiary)" }}>
                      {item.plant_name}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  <Clock size={11} style={{ color: "var(--ht-text-tertiary)" }} />
                  <span className="text-xs" style={{ color: "var(--ht-text-tertiary)" }}>{timeAgo(item.created_at)}</span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
