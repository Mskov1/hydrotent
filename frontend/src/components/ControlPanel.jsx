import { useState } from "react";
import { motion } from "framer-motion";
import { Switch } from "@/components/ui/switch";
import { Thermometer, Drop, Flask, Sun, Fan, Warning, Waves, Lightning, Leaf } from "@phosphor-icons/react";

function ToggleCard({ icon: Icon, label, isOn, onToggle, color, testId, description }) {
  return (
    <div className="rounded-2xl border p-5 flex items-center justify-between transition-all duration-300"
      style={{
        backgroundColor: "var(--ht-bg-surface)",
        borderColor: isOn ? `${color}40` : "rgba(19,42,27,0.1)",
        boxShadow: isOn ? `0 0 20px ${color}12` : "none",
      }}>
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-xl flex items-center justify-center transition-colors duration-300"
          style={{ backgroundColor: isOn ? `${color}18` : "var(--ht-bg-secondary)" }}>
          <Icon size={24} weight="duotone" style={{ color: isOn ? color : "var(--ht-text-tertiary)" }} />
        </div>
        <div>
          <p className="text-sm font-medium" style={{ fontFamily: "Outfit, sans-serif", color: "var(--ht-text-primary)" }}>{label}</p>
          <p className="text-xs mt-0.5" style={{ color: isOn ? color : "var(--ht-text-tertiary)" }}>
            {isOn ? description : "Off"}
          </p>
        </div>
      </div>
      <Switch data-testid={testId} checked={isOn} onCheckedChange={onToggle} />
    </div>
  );
}

function SensorCard({ icon: Icon, label, value, unit, target, targetRange, color, isWarning, testId }) {
  const [min, max] = targetRange || [0, 100];
  const pct = Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100));

  return (
    <div className="rounded-2xl border p-4 flex flex-col gap-3 transition-all duration-300"
      data-testid={testId}
      style={{
        backgroundColor: isWarning ? `${color}06` : "var(--ht-bg-surface)",
        borderColor: isWarning ? `${color}40` : "rgba(19,42,27,0.08)",
      }}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Icon size={15} weight="duotone" style={{ color: isWarning ? color : "var(--ht-text-tertiary)" }} />
          <span className="text-[10px] tracking-wider uppercase font-bold" style={{ color: "var(--ht-text-tertiary)" }}>{label}</span>
        </div>
        {isWarning && <Warning size={13} weight="fill" style={{ color }} />}
      </div>
      <div className="flex items-baseline gap-1">
        <span className="text-3xl font-bold font-mono" style={{ color: isWarning ? color : "var(--ht-text-primary)" }}>{value}</span>
        <span className="text-sm" style={{ color: "var(--ht-text-tertiary)" }}>{unit}</span>
      </div>
      <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: "var(--ht-bg-secondary)" }}>
        <div className="h-full rounded-full transition-all duration-1000"
          style={{ width: `${pct}%`, backgroundColor: isWarning ? color : "var(--ht-brand-primary)", opacity: 0.7 }} />
      </div>
      {target && (
        <span className="text-[10px]" style={{ color: "var(--ht-text-tertiary)" }}>Target: {target}</span>
      )}
    </div>
  );
}

export default function ControlPanel({ tentStatus, plants, onUpdateStatus }) {
  const [localStatus, setLocalStatus] = useState(null);
  const status = localStatus || tentStatus;

  if (!status) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center space-y-2">
          <div className="w-10 h-10 rounded-full border-2 border-t-transparent animate-spin mx-auto"
            style={{ borderColor: "var(--ht-brand-primary)", borderTopColor: "transparent" }} />
          <p className="text-sm" style={{ color: "var(--ht-text-tertiary)" }}>Loading tent data...</p>
        </div>
      </div>
    );
  }

  const handleChange = (key, val) => {
    const updated = { ...status, [key]: val };
    setLocalStatus(updated);
    onUpdateStatus(updated);
  };

  const growingCount = plants.filter((p) => p.status === "growing").length;

  return (
    <div className="space-y-6" data-testid="control-panel">

      {/* Overview */}
      <div className="rounded-3xl border p-5 flex items-center gap-4"
        style={{ backgroundColor: "var(--ht-bg-surface)", borderColor: "rgba(19,42,27,0.1)" }}>
        <div className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0"
          style={{ backgroundColor: "rgba(45,90,60,0.08)" }}>
          <Leaf size={24} weight="duotone" style={{ color: "var(--ht-brand-primary)" }} />
        </div>
        <div>
          <p className="text-xl font-medium" style={{ fontFamily: "Outfit, sans-serif", color: "var(--ht-text-primary)" }}>
            {growingCount} plant{growingCount !== 1 ? "s" : ""} growing
          </p>
          <p className="text-xs mt-0.5" style={{ color: "var(--ht-text-tertiary)" }}>
            Light {status.light_on ? "on" : "off"} · Fan {status.fan_on ? "on" : "off"}
          </p>
        </div>
      </div>

      {/* Toggles */}
      <div>
        <p className="text-xs tracking-wider uppercase font-bold mb-3" style={{ color: "var(--ht-text-tertiary)" }}>Controls</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <ToggleCard icon={Sun} label="Grow Light" isOn={status.light_on}
            onToggle={(v) => handleChange("light_on", v)}
            color="#D4A017" description={`On · ${status.light_lux} lux`} testId="toggle-light" />
          <ToggleCard icon={Fan} label="Circulation Fan" isOn={status.fan_on}
            onToggle={(v) => handleChange("fan_on", v)}
            color="var(--ht-brand-primary)" description="Air flow active" testId="toggle-fan" />
        </div>
      </div>

      {/* Live sensors */}
      <div>
        <p className="text-xs tracking-wider uppercase font-bold mb-3" style={{ color: "var(--ht-text-tertiary)" }}>Live Sensor Readings</p>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <motion.div key={status.temperature} initial={{ opacity: 0.7 }} animate={{ opacity: 1 }}>
            <SensorCard icon={Thermometer} label="Temperature" value={status.temperature} unit="°C"
              target="20–26°C" targetRange={[10, 40]} color="var(--ht-error)"
              isWarning={status.temperature > 30 || status.temperature < 15} testId="sensor-temp" />
          </motion.div>
          <motion.div key={status.humidity} initial={{ opacity: 0.7 }} animate={{ opacity: 1 }}>
            <SensorCard icon={Drop} label="Humidity" value={status.humidity} unit="%"
              target="40–70%" targetRange={[0, 100]} color="var(--ht-water)"
              isWarning={status.humidity < 30 || status.humidity > 80} testId="sensor-humidity" />
          </motion.div>
          <motion.div key={status.ph_level} initial={{ opacity: 0.7 }} animate={{ opacity: 1 }}>
            <SensorCard icon={Flask} label="pH" value={status.ph_level} unit=""
              target="5.5–6.5" targetRange={[4, 9]} color="var(--ht-harvest)"
              isWarning={status.ph_level < 5.5 || status.ph_level > 7.0} testId="sensor-ph" />
          </motion.div>
          <motion.div key={status.ec_level} initial={{ opacity: 0.7 }} animate={{ opacity: 1 }}>
            <SensorCard icon={Lightning} label="EC (Nutrients)" value={status.ec_level || 1.75} unit=" mS/cm"
              target="1.2–2.0" targetRange={[0, 4]} color="var(--ht-nutrition)"
              isWarning={status.ec_level < 1.0 || status.ec_level > 2.5} testId="sensor-ec" />
          </motion.div>
          <motion.div key={status.light_lux} initial={{ opacity: 0.7 }} animate={{ opacity: 1 }}>
            <SensorCard icon={Sun} label="Light" value={status.light_on ? (status.light_lux || 639) : 0} unit=" lux"
              target={null} targetRange={[0, 1000]} color="#D4A017"
              isWarning={false} testId="sensor-light" />
          </motion.div>
          <motion.div key={status.water_flow} initial={{ opacity: 0.7 }} animate={{ opacity: 1 }}>
            <SensorCard icon={Waves} label="Water Flow" value={status.water_flow || 1.2} unit=" L/h"
              target="1.0–2.0" targetRange={[0, 4]} color="var(--ht-water)"
              isWarning={false} testId="sensor-flow" />
          </motion.div>
        </div>
      </div>
    </div>
  );
}
