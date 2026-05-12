import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogClose, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Plus, Scissors, Trash, Drop, Flask, ChatCircleDots, X, Leaf, Clock, CheckCircle } from "@phosphor-icons/react";

const FADE_IN = { initial: { opacity: 0, y: -10 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0, y: -10 } };
const SCALE_IN = { initial: { opacity: 0, scale: 0.95 }, animate: { opacity: 1, scale: 1 } };
const TANK_FILL = { duration: 0.8, ease: "easeOut" };

function TankBar({ level, color, label, icon: Icon }) {
  const isLow = level < 30;
  const fill = Math.max(4, Math.min(100, level));
  return (
    <div className="flex-1 rounded-2xl border p-4 flex flex-col gap-3"
      style={{
        backgroundColor: "var(--ht-bg-surface)",
        borderColor: isLow ? color : "rgba(19,42,27,0.1)",
        boxShadow: isLow ? `0 0 16px ${color}20` : "none",
      }}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Icon size={16} weight="duotone" style={{ color }} />
          <span className="text-xs font-semibold" style={{ color: "var(--ht-text-secondary)" }}>{label}</span>
        </div>
        <span className="text-sm font-bold font-mono" style={{ color: isLow ? color : "var(--ht-text-primary)" }}>
          {Math.round(level)}%
        </span>
      </div>
      <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: "var(--ht-bg-secondary)" }}>
        <motion.div
          className="h-full rounded-full"
          initial={{ width: 0 }}
          animate={{ width: `${fill}%` }}
          transition={TANK_FILL}
          style={{ backgroundColor: color, opacity: isLow ? 1 : 0.75 }}
        />
      </div>
      {isLow && (
        <span className="text-[10px] font-bold animate-pulse" style={{ color }}>Low — refill soon</span>
      )}
    </div>
  );
}

function SensorPill({ value, unit, label, color, warn }) {
  return (
    <div className="flex items-center gap-1.5 rounded-full px-3 py-1.5 border text-xs"
      style={{
        backgroundColor: warn ? `${color}10` : "var(--ht-bg-surface)",
        borderColor: warn ? `${color}50` : "rgba(19,42,27,0.1)",
        color: warn ? color : "var(--ht-text-secondary)",
      }}>
      <span className="font-bold font-mono" style={{ color: warn ? color : "var(--ht-text-primary)" }}>{value}{unit}</span>
      <span>{label}</span>
    </div>
  );
}

function PlantCard({ plant, onHarvest, onRemove }) {
  const [showDetail, setShowDetail] = useState(false);

  const lifecycle = useMemo(() => {
    if (!plant) return null;
    const planted = new Date(plant.planted_at);
    const now = new Date();
    const elapsed = Math.floor((now - planted) / (1000 * 60 * 60 * 24));
    const left = Math.max(0, plant.days_to_harvest - elapsed);
    const progress = Math.min(100, (elapsed / plant.days_to_harvest) * 100);
    return { elapsed, left, progress, isReady: left <= 0 };
  }, [plant]);

  const isHarvested = plant?.status === "harvested";
  const isReady = lifecycle?.isReady && !isHarvested;

  const radius = 22;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - ((lifecycle?.progress || 0) / 100) * circumference;
  const ringColor = isReady ? "var(--ht-harvest)" : "var(--ht-brand-primary)";

  return (
    <>
      <motion.div
        layout
        {...SCALE_IN}
        data-testid={`plant-card-${plant.id}`}
        onClick={() => !isHarvested && setShowDetail(true)}
        className="rounded-2xl border overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-lg group cursor-pointer"
        style={{
          backgroundColor: "var(--ht-bg-surface)",
          borderColor: isReady ? "var(--ht-harvest)" : "rgba(19,42,27,0.1)",
          boxShadow: isReady ? "0 0 0 1px rgba(255,107,53,0.2), 0 4px 16px rgba(255,107,53,0.08)" : "0 2px 12px rgba(0,0,0,0.02)",
          opacity: isHarvested ? 0.55 : 1,
        }}
      >
        <div className="relative h-32 overflow-hidden" style={{ backgroundColor: "var(--ht-bg-secondary)" }}>
          {plant.image
            ? <img src={plant.image} alt={plant.name} className="w-full h-full object-cover" />
            : <div className="w-full h-full flex items-center justify-center"><Leaf size={40} weight="duotone" style={{ color: "var(--ht-brand-secondary)" }} /></div>
          }
          <button
            data-testid={`remove-btn-${plant.id}`}
            onClick={(e) => { e.stopPropagation(); onRemove(plant.id); }}
            className="absolute top-2 right-2 w-6 h-6 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
            style={{ backgroundColor: "rgba(211,63,73,0.9)", color: "#fff" }}
          >
            <X size={12} weight="bold" />
          </button>
          {!isHarvested && (
            <div className="absolute bottom-2 right-2 w-12 h-12 rounded-full flex items-center justify-center"
              style={{ backgroundColor: "rgba(255,255,255,0.92)", backdropFilter: "blur(4px)" }}>
              <svg width="48" height="48" className="-rotate-90">
                <circle cx="24" cy="24" r={radius} fill="none" stroke="rgba(19,42,27,0.1)" strokeWidth="3" />
                <circle cx="24" cy="24" r={radius} fill="none" stroke={ringColor} strokeWidth="3" strokeLinecap="round"
                  strokeDasharray={circumference} strokeDashoffset={strokeDashoffset}
                  style={{ transition: "stroke-dashoffset 0.6s ease" }} />
              </svg>
              <span className="absolute text-[9px] font-bold" style={{ color: ringColor }}>
                {isReady ? "!" : `${lifecycle?.left}d`}
              </span>
            </div>
          )}
          {isReady && (
            <div className="absolute top-2 left-2 rounded-full px-2 py-0.5 text-[9px] font-bold animate-pulse"
              style={{ backgroundColor: "var(--ht-harvest)", color: "#fff" }}>READY</div>
          )}
        </div>
        <div className="p-3">
          <h4 className="text-sm font-medium truncate" style={{ fontFamily: "Outfit, sans-serif", color: "var(--ht-text-primary)" }}>
            {plant.nickname !== plant.name ? plant.nickname : plant.name}
          </h4>
          <p className="text-[10px] mt-0.5" style={{ color: "var(--ht-text-tertiary)" }}>
            {isHarvested ? "Harvested" : isReady ? "Ready to harvest!" : `${lifecycle?.elapsed}d in · ${lifecycle?.left}d left`}
          </p>
          {isReady && onHarvest && (
            <Button
              data-testid={`harvest-btn-${plant.id}`}
              size="sm"
              onClick={(e) => { e.stopPropagation(); onHarvest(plant.id); }}
              className="w-full mt-2 rounded-xl text-xs h-7 transition-all active:scale-95"
              style={{ backgroundColor: "var(--ht-harvest)", color: "#fff" }}
            >
              <Scissors size={12} weight="bold" className="mr-1" /> Harvest Now
            </Button>
          )}
        </div>
      </motion.div>

      <Dialog open={showDetail} onOpenChange={setShowDetail}>
        <DialogContent className="sm:max-w-sm rounded-3xl p-0 overflow-hidden" style={{ backgroundColor: "var(--ht-bg-surface)" }}>
          <div className="h-40 overflow-hidden relative">
            {plant.image
              ? <img src={plant.image} alt={plant.name} className="w-full h-full object-cover" />
              : <div className="w-full h-full flex items-center justify-center" style={{ backgroundColor: "var(--ht-bg-secondary)" }}><Leaf size={48} weight="duotone" /></div>
            }
            <div className="absolute inset-0" style={{ background: "linear-gradient(to top, rgba(0,0,0,0.6) 0%, transparent 60%)" }} />
            <div className="absolute bottom-3 left-4">
              <p className="text-white font-semibold text-lg" style={{ fontFamily: "Outfit, sans-serif" }}>{plant.nickname || plant.name}</p>
              <p className="text-white/70 text-xs">{plant.category}</p>
            </div>
          </div>
          <div className="p-5 space-y-4">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl p-3" style={{ backgroundColor: "var(--ht-bg-secondary)" }}>
                <Clock size={16} weight="duotone" className="mx-auto mb-1" style={{ color: "var(--ht-brand-primary)" }} />
                <p className="text-xs font-bold" style={{ color: "var(--ht-text-primary)" }}>{lifecycle?.elapsed}d</p>
                <p className="text-[10px]" style={{ color: "var(--ht-text-tertiary)" }}>Growing</p>
              </div>
              <div className="rounded-xl p-3" style={{ backgroundColor: "var(--ht-bg-secondary)" }}>
                <Leaf size={16} weight="duotone" className="mx-auto mb-1" style={{ color: "var(--ht-brand-primary)" }} />
                <p className="text-xs font-bold" style={{ color: "var(--ht-text-primary)" }}>{lifecycle?.left}d</p>
                <p className="text-[10px]" style={{ color: "var(--ht-text-tertiary)" }}>Until harvest</p>
              </div>
              <div className="rounded-xl p-3" style={{ backgroundColor: "var(--ht-bg-secondary)" }}>
                <CheckCircle size={16} weight="duotone" className="mx-auto mb-1" style={{ color: "var(--ht-brand-primary)" }} />
                <p className="text-xs font-bold" style={{ color: "var(--ht-text-primary)" }}>{Math.round(lifecycle?.progress)}%</p>
                <p className="text-[10px]" style={{ color: "var(--ht-text-tertiary)" }}>Progress</p>
              </div>
            </div>
            <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: "var(--ht-bg-secondary)" }}>
              <div className="h-full rounded-full transition-all" style={{ width: `${lifecycle?.progress}%`, backgroundColor: isReady ? "var(--ht-harvest)" : "var(--ht-brand-primary)" }} />
            </div>
            <p className="text-xs" style={{ color: "var(--ht-text-tertiary)" }}>
              Planted on {new Date(plant.planted_at).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
            </p>
            <div className="flex gap-2">
              {isReady && (
                <Button onClick={() => { onHarvest(plant.id); setShowDetail(false); }}
                  className="flex-1 rounded-xl h-9 text-xs" style={{ backgroundColor: "var(--ht-harvest)", color: "#fff" }}>
                  <Scissors size={14} className="mr-1" /> Harvest
                </Button>
              )}
              <Button variant="outline" onClick={() => { onRemove(plant.id); setShowDetail(false); }}
                className="flex-1 rounded-xl h-9 text-xs" style={{ borderColor: "rgba(211,63,73,0.3)", color: "var(--ht-error)" }}>
                <Trash size={14} className="mr-1" /> Remove
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default function SimpleUI({ plants, catalog, tentStatus, notifications, onAddPlant, onRemovePlant, onHarvestPlant, onMarkNotificationRead, onOpenAI }) {
  const [selectedPlant, setSelectedPlant] = useState("");
  const [nickname, setNickname] = useState("");
  const [showAddDialog, setShowAddDialog] = useState(false);

  const growingPlants = plants.filter((p) => p.status === "growing");
  const harvestedPlants = plants.filter((p) => p.status === "harvested");

  const handleAdd = () => {
    if (!selectedPlant) return;
    onAddPlant(selectedPlant, nickname.trim() || undefined);
    setSelectedPlant("");
    setNickname("");
    setShowAddDialog(false);
  };

  const unreadNotifs = (notifications || []).filter((n) => !n.read).slice(0, 3);

  return (
    <div className="space-y-5" data-testid="simple-ui">

      {/* Sensor quick-view pills */}
      {tentStatus && (
        <div className="flex flex-wrap gap-2">
          <SensorPill value={tentStatus.temperature} unit="°C" label="Temp"
            color="var(--ht-error)" warn={tentStatus.temperature > 30 || tentStatus.temperature < 15} />
          <SensorPill value={tentStatus.ph_level} unit="" label="pH"
            color="var(--ht-harvest)" warn={tentStatus.ph_level < 5.5 || tentStatus.ph_level > 7} />
          <SensorPill value={tentStatus.humidity} unit="%" label="Humidity"
            color="var(--ht-water)" warn={tentStatus.humidity < 30 || tentStatus.humidity > 80} />
          <SensorPill value={tentStatus.ec_level} unit=" EC" label="Nutrients"
            color="var(--ht-nutrition)" warn={tentStatus.ec_level < 1.0 || tentStatus.ec_level > 2.5} />
        </div>
      )}

      {/* Tank levels */}
      {tentStatus && (
        <div className="flex gap-3">
          <TankBar level={tentStatus.water_level} color="var(--ht-water)" label="Water" icon={Drop} />
          <TankBar level={tentStatus.nutrient_level} color="var(--ht-nutrition)" label="Nutrients" icon={Flask} />
        </div>
      )}

      {/* Inline Notifications */}
      <AnimatePresence>
        {unreadNotifs.map((n) => (
          <motion.div key={n.id} {...FADE_IN}
            className="flex items-center gap-3 rounded-xl px-4 py-3 cursor-pointer border-l-4 transition-all hover:shadow-sm"
            style={{
              backgroundColor: "var(--ht-bg-surface)",
              borderLeftColor: n.type === "harvest_ready" ? "var(--ht-harvest)" : n.type.includes("water") ? "var(--ht-water)" : "var(--ht-nutrition)",
            }}
            onClick={() => onMarkNotificationRead?.(n.id)}
            data-testid={`inline-notif-${n.id}`}>
            <span className="text-xs flex-1" style={{ color: "var(--ht-text-primary)" }}>{n.message}</span>
            <X size={12} style={{ color: "var(--ht-text-tertiary)" }} />
          </motion.div>
        ))}
      </AnimatePresence>

      {/* Ask AI — prominent banner */}
      <button
        data-testid="ai-help-btn"
        onClick={onOpenAI}
        className="w-full rounded-2xl p-4 flex items-center gap-4 transition-all hover:-translate-y-0.5 hover:shadow-xl active:scale-[0.99]"
        style={{
          background: "linear-gradient(135deg, var(--ht-brand-primary) 0%, #1a3d28 100%)",
          boxShadow: "0 4px 20px rgba(45,90,60,0.25)",
        }}
      >
        <div className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ backgroundColor: "var(--ht-brand-accent)" }}>
          <ChatCircleDots size={24} weight="duotone" style={{ color: "var(--ht-text-primary)" }} />
        </div>
        <div className="text-left">
          <p className="text-sm font-semibold text-white" style={{ fontFamily: "Outfit, sans-serif" }}>Ask HydroTent AI</p>
          <p className="text-xs mt-0.5" style={{ color: "rgba(255,255,255,0.6)" }}>Get help with plants, nutrients, and more</p>
        </div>
        <div className="ml-auto">
          <div className="rounded-full px-3 py-1 text-xs font-bold"
            style={{ backgroundColor: "var(--ht-brand-accent)", color: "var(--ht-text-primary)" }}>
            Chat →
          </div>
        </div>
      </button>

      {/* Plants header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-medium" style={{ fontFamily: "Outfit, sans-serif", color: "var(--ht-text-primary)" }}>Your Plants</h2>
          <p className="text-xs mt-0.5" style={{ color: "var(--ht-text-tertiary)" }}>{growingPlants.length} growing · {harvestedPlants.length} harvested</p>
        </div>
      </div>

      {/* Plants grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
        <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
          <DialogTrigger asChild>
            <button
              data-testid="open-add-plant-dialog"
              className="rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-2 min-h-[200px] transition-all hover:-translate-y-1 hover:shadow-md cursor-pointer"
              style={{ borderColor: "rgba(45,90,60,0.2)", backgroundColor: "rgba(45,90,60,0.02)" }}
            >
              <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ backgroundColor: "rgba(45,90,60,0.08)" }}>
                <Plus size={20} weight="bold" style={{ color: "var(--ht-brand-primary)" }} />
              </div>
              <span className="text-xs font-medium" style={{ color: "var(--ht-brand-primary)" }}>Add Plant</span>
            </button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md rounded-3xl p-0 overflow-hidden" style={{ backgroundColor: "var(--ht-bg-surface)" }}>
            <DialogHeader className="p-6 pb-2">
              <DialogTitle style={{ fontFamily: "Outfit, sans-serif" }}>Add a Plant</DialogTitle>
              <DialogDescription className="text-xs" style={{ color: "var(--ht-text-tertiary)" }}>
                Pick from the catalog and give it an optional nickname
              </DialogDescription>
            </DialogHeader>
            <div className="px-6 pb-6 space-y-4">
              <div className="grid grid-cols-2 gap-2 max-h-64 overflow-y-auto pr-1">
                {catalog.map((p) => (
                  <button key={p.id} data-testid={`catalog-plant-${p.id}`} onClick={() => setSelectedPlant(p.id)}
                    className="rounded-xl border p-3 flex items-center gap-3 text-left transition-all hover:-translate-y-0.5"
                    style={{
                      borderColor: selectedPlant === p.id ? "var(--ht-brand-primary)" : "rgba(19,42,27,0.1)",
                      backgroundColor: selectedPlant === p.id ? "rgba(45,90,60,0.06)" : "transparent",
                    }}>
                    <div className="w-10 h-10 rounded-lg overflow-hidden flex-shrink-0 border" style={{ borderColor: "rgba(19,42,27,0.06)" }}>
                      <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
                    </div>
                    <div>
                      <p className="text-xs font-medium" style={{ color: "var(--ht-text-primary)" }}>{p.name}</p>
                      <p className="text-[10px]" style={{ color: "var(--ht-text-tertiary)" }}>{p.days_to_harvest}d to harvest</p>
                    </div>
                  </button>
                ))}
              </div>
              {selectedPlant && (
                <Input
                  placeholder="Nickname (optional)"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  className="rounded-xl h-9 text-sm"
                  onKeyDown={(e) => e.key === "Enter" && handleAdd()}
                />
              )}
              <div className="flex gap-2">
                <DialogClose asChild>
                  <Button variant="ghost" className="flex-1 rounded-xl h-10">Cancel</Button>
                </DialogClose>
                <Button data-testid="confirm-add-plant" disabled={!selectedPlant} onClick={handleAdd}
                  className="flex-1 rounded-xl h-10 transition-all active:scale-95"
                  style={{ backgroundColor: "var(--ht-brand-primary)", color: "#fff" }}>
                  Add to Tent
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {growingPlants.map((plant) => (
          <PlantCard key={plant.id} plant={plant} onHarvest={onHarvestPlant} onRemove={onRemovePlant} />
        ))}
      </div>

      {/* Harvested */}
      {harvestedPlants.length > 0 && (
        <div className="pt-4 border-t" style={{ borderColor: "rgba(19,42,27,0.06)" }}>
          <p className="text-xs font-bold tracking-wider uppercase mb-3" style={{ color: "var(--ht-text-tertiary)" }}>
            Harvested ({harvestedPlants.length})
          </p>
          <div className="flex flex-wrap gap-2">
            {harvestedPlants.map((p) => (
              <div key={p.id} className="flex items-center gap-2 rounded-full border px-3 py-1.5"
                style={{ borderColor: "rgba(19,42,27,0.08)", backgroundColor: "rgba(244,245,240,0.5)" }}
                data-testid={`harvested-chip-${p.id}`}>
                <div className="w-5 h-5 rounded-full overflow-hidden flex-shrink-0">
                  {p.image ? <img src={p.image} alt={p.name} className="w-full h-full object-cover" /> : <Leaf size={12} weight="duotone" />}
                </div>
                <span className="text-xs" style={{ color: "var(--ht-text-tertiary)" }}>{p.nickname || p.name}</span>
                <button onClick={() => onRemovePlant(p.id)} className="opacity-40 hover:opacity-100 transition-opacity" style={{ color: "var(--ht-error)" }}>
                  <Trash size={10} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
