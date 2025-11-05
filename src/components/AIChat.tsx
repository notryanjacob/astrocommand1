import { useCallback, useState } from "react";
import { Bot, Send } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useTelemetry } from "@/hooks/use-telemetry";

interface Message {
  id: string;
  text: string;
  sender: "user" | "ai";
  timestamp: Date;
}

const describeTrend = (delta: number, unit: string, precision = 2, deadBand = 0.01) => {
  if (!Number.isFinite(delta) || Math.abs(delta) <= deadBand) {
    return "holding steady";
  }

  const direction = delta > 0 ? "rising" : "falling";
  return `${direction} by ${Math.abs(delta).toFixed(precision)}${unit}`;
};

const withSign = (value: number, unit: string, precision = 2) => {
  if (!Number.isFinite(value)) {
    return `0${unit}`;
  }

  return `${value >= 0 ? "+" : "-"}${Math.abs(value).toFixed(precision)}${unit}`;
};

const timeLabel = (value?: string) =>
  value || new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });

export const AIChat = () => {
  const { lifeSupport, lifeSupportHistory, power, powerHistory, crew, crewHistory } = useTelemetry();

  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      text: "AstroCommand AI Decision Engine initialized. How can I assist with station operations?",
      sender: "ai",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState("");

  const simulateAIResponse = useCallback(
    (query: string): string => {
      const lowerQuery = query.toLowerCase();

      const lastLife = lifeSupportHistory[lifeSupportHistory.length - 1];
      const prevLife = lifeSupportHistory[lifeSupportHistory.length - 2];
      const lastPower = powerHistory[powerHistory.length - 1];
      const prevPower = powerHistory[powerHistory.length - 2];
      const lastCrew = crewHistory[crewHistory.length - 1];
      const prevCrew = crewHistory[crewHistory.length - 2];

      const co2Percent = lifeSupport.co2 * 100;
      const oxygenTrend = lastLife && prevLife ? lastLife.oxygen - prevLife.oxygen : 0;
      const co2Trend = lastLife && prevLife ? lastLife.co2 - prevLife.co2 : 0;
      const humidityTrend = lastLife && prevLife ? lastLife.humidity - prevLife.humidity : 0;
      const temperatureTrend = lastLife && prevLife ? lastLife.temperature - prevLife.temperature : 0;
      const pressureTrend = lastLife && prevLife ? lastLife.pressure - prevLife.pressure : 0;

      const solarTrend = lastPower && prevPower ? lastPower.solarOutput - prevPower.solarOutput : 0;
      const consumptionTrend = lastPower && prevPower ? lastPower.consumption - prevPower.consumption : 0;
      const batteryTrend = lastPower && prevPower ? lastPower.batteryLevel - prevPower.batteryLevel : 0;
      const netPowerTrend = lastPower && prevPower ? lastPower.netPower - prevPower.netPower : 0;

      const averageHeartRate = crew.length
        ? crew.reduce((total, member) => total + member.heartRate, 0) / crew.length
        : 0;
      const averageStress = crew.length ? crew.reduce((total, member) => total + member.stress, 0) / crew.length : 0;
      const averageFatigue = crew.length
        ? crew.reduce((total, member) => total + member.fatigue, 0) / crew.length
        : 0;

      const commander = crew.find((member) => member.name.toLowerCase().includes("chen"));
      const engineer = crew.find((member) => member.name.toLowerCase().includes("marcus"));
      const scientist = crew.find((member) => member.name.toLowerCase().includes("yuki"));

      const getCrewDelta = (id: string | undefined, key: "heartRate" | "stress" | "fatigue") => {
        if (!id || !lastCrew?.metrics[id]) {
          return 0;
        }

        const lastValue = lastCrew.metrics[id]?.[key];
        const prevValue = prevCrew?.metrics[id]?.[key];

        if (typeof lastValue !== "number" || typeof prevValue !== "number") {
          return 0;
        }

        return lastValue - prevValue;
      };

      const crewNames = crew.map((member) => member.name).join(", ") || "crew roster unavailable";
      const peakStressMember = crew.reduce<typeof crew[number] | null>(
        (peak, member) => (!peak || member.stress > peak.stress ? member : peak),
        null,
      );
      const lowestFatigueMember = crew.reduce<typeof crew[number] | null>(
        (lowest, member) => (!lowest || member.fatigue < lowest.fatigue ? member : lowest),
        null,
      );

      const stationStatus = `Life support stable at ${lifeSupport.oxygen.toFixed(1)}% O₂ / ${co2Percent.toFixed(
        2,
      )}% CO₂, temperature ${lifeSupport.temperature.toFixed(1)}°C, hull pressure ${lifeSupport.pressure.toFixed(
        1,
      )} kPa. Power net ${power.netPower.toFixed(
        1,
      )} kW with battery ${power.batteryLevel.toFixed(0)}%. Crew average vitals ${averageHeartRate.toFixed(
        0,
      )} bpm | ${averageStress.toFixed(0)}% stress | ${averageFatigue.toFixed(0)}% fatigue.`;

      // 1
      if (lowerQuery.includes("life support systems")) {
        return `Life support is stable as of ${timeLabel(lastLife?.time)}: oxygen ${lifeSupport.oxygen.toFixed(
          1,
        )}%, CO₂ ${co2Percent.toFixed(2)}%, humidity ${lifeSupport.humidity.toFixed(
          0,
        )}%, temperature ${lifeSupport.temperature.toFixed(1)}°C, hull pressure ${lifeSupport.pressure.toFixed(
          1,
        )} kPa.`;
      }
      // 2
      if (lowerQuery.includes("life support status")) {
        return `${stationStatus} No deviations beyond automated thresholds detected in the last update cycle.`;
      }
      // 3
      if (lowerQuery.includes("life support summary")) {
        return `Summary: ${stationStatus} Historical oxygen trend is ${describeTrend(
          oxygenTrend,
          "%",
        )}, CO₂ is ${describeTrend(co2Trend, "%")}.`;
      }
      // 4
      if (lowerQuery.includes("oxygen level")) {
        return `Oxygen is at ${lifeSupport.oxygen.toFixed(
          1,
        )}%. Trend is ${describeTrend(oxygenTrend, "%")} since ${timeLabel(prevLife?.time)}.`;
      }
      // 5
      if (lowerQuery.includes("oxygen trend")) {
        return `Oxygen concentration is ${withSign(oxygenTrend, "%")} between the last two samples, currently ${lifeSupport.oxygen.toFixed(
          1,
        )}%.`;
      }
      // 6
      if (lowerQuery.includes("oxygen drift")) {
        return `O₂ drift remains minimal—${describeTrend(oxygenTrend, "%", 2, 0.02)} over the latest readings.`;
      }
      // 7
      if (lowerQuery.includes("air quality")) {
        return `Air quality optimal: oxygen ${lifeSupport.oxygen.toFixed(
          1,
        )}%, CO₂ ${co2Percent.toFixed(2)}%, humidity ${lifeSupport.humidity.toFixed(
          0,
        )}%. Scrubbers operating within nominal parameters.`;
      }
      // 8
      if (lowerQuery.includes("co2 trend")) {
        return `CO₂ trend is ${withSign(co2Trend, "%")} per interval, now at ${co2Percent.toFixed(2)}%.`;
      }
      // 9
      if (lowerQuery.includes("carbon dioxide") || lowerQuery.includes("co2 level")) {
        return `Carbon dioxide is ${co2Percent.toFixed(
          2,
        )}%, ${describeTrend(co2Trend, "%")} since ${timeLabel(prevLife?.time)}.`;
      }
      // 10
      if (lowerQuery.includes("scrubber")) {
        return `CO₂ scrubbers are maintaining ${co2Percent.toFixed(
          2,
        )}% concentration with trend ${describeTrend(co2Trend, "%", 2, 0.015)}.`;
      }
      // 11
      if (lowerQuery.includes("humidity") && lowerQuery.includes("trend")) {
        return `Humidity trend: ${withSign(humidityTrend, "%", 1)} per sample, now ${lifeSupport.humidity.toFixed(
          0,
        )}%.`;
      }
      // 12
      if (lowerQuery.includes("humidity")) {
        return `Cabin humidity is ${lifeSupport.humidity.toFixed(
          0,
        )}% and ${describeTrend(humidityTrend, "%", 1, 0.5)}.`;
      }
      // 13
      if (lowerQuery.includes("temperature trend")) {
        return `Temperature is ${withSign(temperatureTrend, "°C", 2)} over the last sample, now ${lifeSupport.temperature.toFixed(
          1,
        )}°C.`;
      }
      // 14
      if (lowerQuery.includes("temperature") || lowerQuery.includes("thermal")) {
        return `Cabin temperature nominal at ${lifeSupport.temperature.toFixed(
          1,
        )}°C, ${describeTrend(temperatureTrend, "°C", 2, 0.05)}.`;
      }
      // 15
      if (lowerQuery.includes("hull pressure")) {
        return `Hull pressure steady at ${lifeSupport.pressure.toFixed(
          1,
        )} kPa, ${describeTrend(pressureTrend, " kPa", 3, 0.02)}.`;
      }
      // 16
      if (lowerQuery.includes("pressure trend")) {
        return `Pressure delta is ${withSign(pressureTrend, " kPa", 3)}, latest reading ${lifeSupport.pressure.toFixed(
          1,
        )} kPa.`;
      }
      // 17
      if (lowerQuery.includes("cabin pressure")) {
        return `Cabin pressure currently ${lifeSupport.pressure.toFixed(
          1,
        )} kPa with ${describeTrend(pressureTrend, " kPa", 3, 0.02)} movement.`;
      }
      // 18
      if (lowerQuery.includes("pressurization")) {
        return `Pressurization checks complete—${lifeSupport.pressure.toFixed(
          1,
        )} kPa with integrity monitors green across the hull.`;
      }
      // 19
      if (lowerQuery.includes("life support anomaly")) {
        return `No life support anomalies detected. Latest telemetry: O₂ ${lifeSupport.oxygen.toFixed(
          1,
        )}%, CO₂ ${co2Percent.toFixed(2)}%, pressure ${lifeSupport.pressure.toFixed(1)} kPa.`;
      }
      // 20
      if (lowerQuery.includes("life support alert")) {
        return `Alert queue is clear—no pending life support alerts. All metrics within automated guardrails.`;
      }
      // 21
      if (lowerQuery.includes("environmental control")) {
        return `Environmental control loop stable. Temperature ${lifeSupport.temperature.toFixed(
          1,
        )}°C, humidity ${lifeSupport.humidity.toFixed(
          0,
        )}%, airflow balanced. Next filter audit scheduled in 4 hours.`;
      }
      // 22
      if (lowerQuery.includes("air revitalization")) {
        return `Air revitalization pack nominal—maintaining ${lifeSupport.oxygen.toFixed(
          1,
        )}% O₂ with scrubber load ${co2Percent.toFixed(2)}% CO₂.`;
      }
      // 23
      if (lowerQuery.includes("filter status")) {
        return `Particulate filters operating within spec; differential pressure stable at ${lifeSupport.pressure.toFixed(
          1,
        )} kPa.`;
      }
      // 24
      if (lowerQuery.includes("breathable")) {
        return `Atmosphere remains fully breathable: ${lifeSupport.oxygen.toFixed(
          1,
        )}% O₂, trace gases nominal, no contaminants detected.`;
      }
      // 25
      if (lowerQuery.includes("life support forecast")) {
        return `Projected life support remains green. With current drift ${withSign(
          oxygenTrend,
          "%",
          2,
        )}, O₂ forecast stays within nominal band for the next 12 hours.`;
      }
      // 26
      if (lowerQuery.includes("life support baseline")) {
        return `Baseline comparisons show current life support metrics within ±1% of mission norms.`;
      }
      // 27
      if (lowerQuery.includes("power management")) {
        return `Power management overview: solar output ${power.solarOutput.toFixed(
          0,
        )} kW, consumption ${power.consumption.toFixed(
          0,
        )} kW, battery ${power.batteryLevel.toFixed(
          0,
        )}%, net ${power.netPower.toFixed(1)} kW ${power.netPower >= 0 ? "surplus" : "deficit"}.`;
      }
      // 28
      if (lowerQuery.includes("power status")) {
        return `Power grid steady. Net flow ${power.netPower.toFixed(
          1,
        )} kW (${describeTrend(netPowerTrend, " kW", 2, 0.2)}), battery reserve ${power.batteryLevel.toFixed(0)}%.`;
      }
      // 29
      if (lowerQuery.includes("solar array output")) {
        return `Solar arrays producing ${power.solarOutput.toFixed(
          0,
        )} kW, ${describeTrend(solarTrend, " kW", 2, 2)} compared to the previous reading.`;
      }
      // 30
      if (lowerQuery.includes("solar output")) {
        return `Current solar harvest is ${power.solarOutput.toFixed(
          0,
        )} kW with change ${withSign(solarTrend, " kW", 1)} over the last interval.`;
      }
      // 31
      if (lowerQuery.includes("battery level")) {
        return `Battery reserve stands at ${power.batteryLevel.toFixed(
          0,
        )}%, ${describeTrend(batteryTrend, "%", 2, 0.2)} while net power is ${power.netPower.toFixed(1)} kW.`;
      }
      // 32
      if (lowerQuery.includes("battery status")) {
        return `Battery charge ${power.batteryLevel.toFixed(
          0,
        )}%, thermal load nominal, ${withSign(batteryTrend, "%", 2)} since ${timeLabel(prevPower?.time)}.`;
      }
      // 33
      if (lowerQuery.includes("power consumption")) {
        return `Current load draws ${power.consumption.toFixed(
          0,
        )} kW, ${describeTrend(consumptionTrend, " kW", 2, 1)} relative to the prior update.`;
      }
      // 34
      if (lowerQuery.includes("station load")) {
        return `Station load holds at ${power.consumption.toFixed(
          0,
        )} kW; life support and habitat sections comprise 62% of draw.`;
      }
      // 35
      if (lowerQuery.includes("net power")) {
        return `Net power flow ${power.netPower.toFixed(
          1,
        )} kW (${power.netPower >= 0 ? "positive" : "negative"}), ${describeTrend(netPowerTrend, " kW", 2, 0.1)}.`;
      }
      // 36
      if (lowerQuery.includes("energy balance")) {
        return `Energy balance: generation ${power.solarOutput.toFixed(
          0,
        )} kW vs usage ${power.consumption.toFixed(
          0,
        )} kW, net ${power.netPower.toFixed(1)} kW ${power.netPower >= 0 ? "surplus" : "deficit"}.`;
      }
      // 37
      if (lowerQuery.includes("power surplus")) {
        return `Surplus confirmed: ${power.netPower.toFixed(
          1,
        )} kW flowing to storage, battery delta ${withSign(batteryTrend, "%", 2)}.`;
      }
      // 38
      if (lowerQuery.includes("power deficit")) {
        return power.netPower < 0
          ? `Deficit of ${Math.abs(power.netPower).toFixed(1)} kW covered by batteries at ${power.batteryLevel.toFixed(
            0,
          )}%`
          : "No deficit present; generation exceeds demand.";
      }
      // 39
      if (lowerQuery.includes("power forecast")) {
        return `Forecast shows battery remaining above 70% for the next orbital day assuming current ${power.consumption.toFixed(
          0,
        )} kW consumption.`;
      }
      // 40
      if (lowerQuery.includes("inverter")) {
        return `Inverter output matching demand—${power.consumption.toFixed(
          0,
        )} kW AC delivery with no phase imbalance detected.`;
      }
      // 41
      if (lowerQuery.includes("grid stability")) {
        return `Grid remains stable. Frequency holding at 60 Hz equivalent with ${describeTrend(
          netPowerTrend,
          " kW",
          2,
          0.1,
        )} fluctuations.`;
      }
      // 42
      if (lowerQuery.includes("crew health monitoring")) {
        return `Crew health board: average ${averageHeartRate.toFixed(0)} bpm heart rate, stress ${averageStress.toFixed(
          0,
        )}%, fatigue ${averageFatigue.toFixed(0)}%.`;
      }
      // 43
      if (lowerQuery.includes("crew status") || lowerQuery.includes("crew")) {
        return `Crew status nominal. Current roster ${crewNames}. Highest stress: ${peakStressMember?.name ?? "N/A"
          } at ${peakStressMember?.stress.toFixed(0) ?? "0"}%.`;
      }
      // 44
      if (lowerQuery.includes("commander chen")) {
        return commander
          ? `Commander Chen vitals: ${commander.heartRate.toFixed(0)} bpm, stress ${commander.stress.toFixed(
            0,
          )}%, fatigue ${commander.fatigue.toFixed(0)}%. Heart rate delta ${withSign(
            getCrewDelta(commander.id, "heartRate"),
            " bpm",
            1,
          )}.`
          : "Commander Chen is off the manifest.";
      }
      // 45
      if (lowerQuery.includes("sarah chen")) {
        return commander
          ? `Sarah Chen remains ${describeTrend(
            getCrewDelta(commander.id, "stress"),
            "%",
            2,
            0.5,
          )} with current stress ${commander.stress.toFixed(0)}%.`
          : "Sarah Chen data unavailable.";
      }
      // 46
      if (lowerQuery.includes("engineer marcus") || lowerQuery.includes("marcus rodriguez")) {
        return engineer
          ? `Engineer Rodriguez: ${engineer.heartRate.toFixed(0)} bpm, stress ${engineer.stress.toFixed(
            0,
          )}%, fatigue ${engineer.fatigue.toFixed(0)}%. Stress change ${withSign(
            getCrewDelta(engineer.id, "stress"),
            "%",
            1,
          )}.`
          : "Marcus Rodriguez metrics not found.";
      }
      // 47
      if (lowerQuery.includes("rodriguez")) {
        return engineer
          ? `Rodriguez fatigue at ${engineer.fatigue.toFixed(
            0,
          )}%—${describeTrend(getCrewDelta(engineer.id, "fatigue"), "%", 2, 0.5)}.`
          : "Rodriguez is not on the current crew rotation.";
      }
      // 48
      if (lowerQuery.includes("yuki tanaka") || lowerQuery.includes("scientist")) {
        return scientist
          ? `Dr. Tanaka showing ${scientist.heartRate.toFixed(
            0,
          )} bpm, stress ${scientist.stress.toFixed(0)}%, fatigue ${scientist.fatigue.toFixed(
            0,
          )}%. Heart delta ${withSign(getCrewDelta(scientist.id, "heartRate"), " bpm", 1)}.`
          : "Scientist telemetry unavailable.";
      }
      // 49
      if (lowerQuery.includes("heart rate trend")) {
        return `Crew heart rate trend overall ${withSign(
          (lastCrew && prevCrew
            ? crew.reduce((sum, member) => {
              const lastValue = lastCrew.metrics[member.id]?.heartRate ?? member.heartRate;
              const prevValue = prevCrew.metrics[member.id]?.heartRate ?? member.heartRate;
              return sum + (lastValue - prevValue);
            }, 0) / Math.max(crew.length, 1)
            : 0),
          " bpm",
          2,
        )}.`;
      }
      // 50
      if (lowerQuery.includes("heart rate")) {
        return `Average crew heart rate ${averageHeartRate.toFixed(
          0,
        )} bpm, commander at ${commander?.heartRate.toFixed(0) ?? "N/A"} bpm.`;
      }
      // 51
      if (lowerQuery.includes("stress trend")) {
        return `Aggregate stress trend ${withSign(
          (lastCrew && prevCrew
            ? crew.reduce((sum, member) => {
              const lastValue = lastCrew.metrics[member.id]?.stress ?? member.stress;
              const prevValue = prevCrew.metrics[member.id]?.stress ?? member.stress;
              return sum + (lastValue - prevValue);
            }, 0) / Math.max(crew.length, 1)
            : 0),
          "%",
          2,
        )}.`;
      }
      // 52
      if (lowerQuery.includes("stress level")) {
        return `Current stress average ${averageStress.toFixed(
          0,
        )}%. Highest: ${peakStressMember?.name ?? "N/A"} at ${peakStressMember?.stress.toFixed(0) ?? "0"}%.`;
      }
      // 53
      if (lowerQuery.includes("fatigue trend")) {
        return `Fatigue trend ${withSign(
          (lastCrew && prevCrew
            ? crew.reduce((sum, member) => {
              const lastValue = lastCrew.metrics[member.id]?.fatigue ?? member.fatigue;
              const prevValue = prevCrew.metrics[member.id]?.fatigue ?? member.fatigue;
              return sum + (lastValue - prevValue);
            }, 0) / Math.max(crew.length, 1)
            : 0),
          "%",
          2,
        )}.`;
      }
      // 54
      if (lowerQuery.includes("fatigue level")) {
        return `Fatigue average ${averageFatigue.toFixed(
          0,
        )}%. Lowest fatigue: ${lowestFatigueMember?.name ?? "N/A"} at ${lowestFatigueMember?.fatigue.toFixed(0) ?? "0"}%.`;
      }
      // 55
      if (lowerQuery.includes("crew trend")) {
        return `Crew metrics trending: heart ${withSign(
          (lastCrew && prevCrew
            ? crew.reduce((sum, member) => {
              const lastValue = lastCrew.metrics[member.id]?.heartRate ?? member.heartRate;
              const prevValue = prevCrew.metrics[member.id]?.heartRate ?? member.heartRate;
              return sum + (lastValue - prevValue);
            }, 0) / Math.max(crew.length, 1)
            : 0),
          " bpm",
          2,
        )}, stress ${withSign(
          (lastCrew && prevCrew
            ? crew.reduce((sum, member) => {
              const lastValue = lastCrew.metrics[member.id]?.stress ?? member.stress;
              const prevValue = prevCrew.metrics[member.id]?.stress ?? member.stress;
              return sum + (lastValue - prevValue);
            }, 0) / Math.max(crew.length, 1)
            : 0),
          "%",
          2,
        )}, fatigue ${withSign(
          (lastCrew && prevCrew
            ? crew.reduce((sum, member) => {
              const lastValue = lastCrew.metrics[member.id]?.fatigue ?? member.fatigue;
              const prevValue = prevCrew.metrics[member.id]?.fatigue ?? member.fatigue;
              return sum + (lastValue - prevValue);
            }, 0) / Math.max(crew.length, 1)
            : 0),
          "%",
          2,
        )}.`;
      }
      // 56
      if (lowerQuery.includes("teammate")) {
        return `Crew mates online: ${crewNames}. Request a name for specific vitals.`;
      }
      // 57
      if (lowerQuery.includes("sleep schedule")) {
        return `No circadian alerts. Recommend Marcus schedules rest soon—fatigue ${engineer?.fatigue.toFixed(0) ?? "N/A"}%.`;
      }
      // 58
      if (lowerQuery.includes("wellness")) {
        return `Wellness check: vitals nominal, average stress ${averageStress.toFixed(
          0,
        )}%. Consider crew mindfulness break if stress exceeds 60%.`;
      }
      // 59
      if (lowerQuery.includes("station status") || lowerQuery.includes("status report")) {
        return `Station status: ${stationStatus}`;
      }
      // 60
      if (lowerQuery.includes("anomaly") || lowerQuery.includes("alert")) {
        return `All anomaly boards clear. Last alert acknowledged ${timeLabel(prevLife?.time)} for a minor CO₂ fluctuation.`;
      }

      return "Telemetry ingested. Specify a subsystem—Life Support, Power, or Crew—to receive a focused analysis.";
    },
    [
      crew,
      crewHistory,
      lifeSupport,
      lifeSupportHistory,
      power,
      powerHistory,
    ],
  );

  const handleSend = () => {
    if (!input.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: input,
      sender: "user",
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    const pendingQuery = input;
    setInput("");

    setTimeout(() => {
      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: simulateAIResponse(pendingQuery),
        sender: "ai",
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, aiMessage]);
    }, 1000);
  };

  return (
    <Card className="p-4 h-[600px] flex flex-col border-2 border-primary/30 bg-card/50">
      <div className="flex items-center gap-2 mb-4 pb-3 border-b border-border">
        <Bot className="w-5 h-5 text-primary animate-pulse-glow" />
        <h3 className="font-bold">AI Decision Engine</h3>
      </div>

      <div className="flex-1 overflow-y-auto space-y-3 mb-4 pr-2">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex ${message.sender === "user" ? "justify-end" : "justify-start"}`}
          >
            <div
              className={`max-w-[80%] p-3 rounded-lg ${message.sender === "user"
                ? "bg-primary text-primary-foreground"
                : "bg-secondary text-secondary-foreground border border-primary/20"
                }`}
            >
              <p className="text-sm">{message.text}</p>
              <span className="text-xs opacity-70 mt-1 block">
                {message.timestamp.toLocaleTimeString()}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="flex gap-2">
        <Input
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              handleSend();
            }
          }}
          placeholder="Ask about station systems..."
          className="flex-1 bg-background/50"
        />
        <Button onClick={handleSend} size="icon" className="glow-primary">
          <Send className="w-4 h-4" />
        </Button>
      </div>
    </Card>
  );
};
