'use client';

import React, { useState, useEffect } from 'react';
import { Sliders, Sparkles, Calendar, Clock, CheckCircle2, ArrowRight } from 'lucide-react';
import type { GoalSimulationResult } from '@/lib/services/goals/goal-analytics.service';

interface GoalSimulationSectionProps {
  goalId: string;
  currentProjectedDate: string;
  onSimulationChange?: (sim: GoalSimulationResult) => void;
}

export function GoalSimulationSection({ goalId, currentProjectedDate }: GoalSimulationSectionProps) {
  const [additionalMonthly, setAdditionalMonthly] = useState<number>(1000);
  const [lumpSum, setLumpSum] = useState<number>(0);
  const [simulation, setSimulation] = useState<GoalSimulationResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const runSimulation = async (extraMonthly: number, lump: number) => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/goals/${goalId}/simulate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          additionalMonthlySavings: extraMonthly,
          lumpSumContribution: lump,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setSimulation(json.data);
      }
    } catch (err) {
      console.error('Simulation error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    runSimulation(additionalMonthly, lumpSum);
  }, [goalId, additionalMonthly, lumpSum]);

  return (
    <div className="p-4 rounded-xl bg-surface-hover border border-border">
      <div className="flex items-center gap-2 mb-3">
        <Sliders className="text-primary" size={18} />
        <div>
          <h4 className="text-sm font-semibold text-foreground">Interactive What-If Scenario Simulator</h4>
          <p className="text-xs text-secondary">
            Simulate the impact of adjusting your monthly savings or making a one-time lump-sum deposit
          </p>
        </div>
      </div>

      {/* Control sliders & buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
        <div>
          <label className="text-xs text-secondary font-medium block mb-1">
            Increase Monthly Contribution (+₹{additionalMonthly.toLocaleString('en-IN')}/mo)
          </label>
          <div className="flex items-center gap-2">
            <input
              type="range"
              min="0"
              max="20000"
              step="500"
              value={additionalMonthly}
              onChange={(e) => setAdditionalMonthly(parseInt(e.target.value, 10))}
              className="w-full h-1.5 bg-border rounded-lg appearance-none cursor-pointer"
            />
          </div>
          <div className="flex gap-1.5 mt-2">
            {[0, 500, 1000, 2000, 5000].map((amt) => (
              <button
                key={amt}
                type="button"
                className={`px-2 py-0.5 rounded text-[10px] font-medium border ${
                  additionalMonthly === amt
                    ? 'bg-primary text-white border-primary'
                    : 'bg-surface text-secondary border-border hover:bg-surface-hover'
                }`}
                onClick={() => setAdditionalMonthly(amt)}
              >
                +₹{amt}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-xs text-secondary font-medium block mb-1">
            One-Time Lump Sum Deposit (₹)
          </label>
          <input
            type="number"
            min="0"
            step="1000"
            placeholder="e.g. 5000"
            value={lumpSum || ''}
            onChange={(e) => setLumpSum(Math.max(0, parseInt(e.target.value, 10) || 0))}
            className="input w-full text-xs"
          />
        </div>
      </div>

      {/* Simulation Result Card */}
      {simulation && (
        <div className="p-3.5 rounded-lg bg-surface border border-primary/20 text-xs">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="font-semibold text-foreground flex items-center gap-1.5">
              <Sparkles size={14} className="text-primary" /> Projected Timeline Impact
            </span>
            {simulation.daysSaved > 0 ? (
              <span className="badge badge-success text-[11px] font-semibold">
                Finish {simulation.daysSaved} Days Earlier!
              </span>
            ) : (
              <span className="badge badge-neutral text-[11px]">No change</span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 mb-2 p-2 rounded bg-surface-hover border border-border-light">
            <div>
              <span className="text-secondary text-[11px] block">Current Projection</span>
              <span className="font-medium text-foreground">{simulation.currentProjectedDate}</span>
            </div>
            <div>
              <span className="text-secondary text-[11px] block">Simulated Projection</span>
              <span className="font-bold text-success">{simulation.simulatedProjectedDate}</span>
            </div>
          </div>

          <p className="text-secondary leading-relaxed">{simulation.explanation}</p>
        </div>
      )}
    </div>
  );
}
