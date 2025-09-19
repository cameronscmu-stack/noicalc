import React, { useMemo, useState } from "react";

export default function NoiImpactCalculator() {
  // Inputs
  const [avgRent, setAvgRent] = useState(0);
  const [units, setUnits] = useState(0);
  const [opExPct, setOpExPct] = useState(35);
  const [addedValue, setAddedValue] = useState(0);
  const [capRate, setCapRate] = useState(5.5); // %
  const [period, setPeriod] = useState<"monthly" | "annual">("monthly");

  const fmtCurrency = (n: number) =>
    isFinite(n) ? n.toLocaleString(undefined, { style: "currency", currency: "USD", maximumFractionDigits: 0 }) : "—";

  const fmtPct = (n: number) => (isFinite(n) ? `${n.toFixed(2)}%` : "—");

  const calc = useMemo(() => {
    const multiplier = period === "monthly" ? 1 : 12; // toggle for display

    const totalIncomeMonthly = (avgRent || 0) * (units || 0);
    const opExMonthly = (opExPct / 100) * totalIncomeMonthly;
    const noiMonthly = totalIncomeMonthly - opExMonthly; // baseline

    const newIncomeMonthly = (avgRent + (addedValue || 0)) * (units || 0);
    const newOpExMonthly = (opExPct / 100) * newIncomeMonthly;
    const newNoiMonthly = newIncomeMonthly - newOpExMonthly; // with lift

    const deltaMonthlyNOI = newNoiMonthly - noiMonthly;
    const baseNOI = noiMonthly * multiplier;
    const newNOI = newNoiMonthly * multiplier;
    const deltaNOI = deltaMonthlyNOI * multiplier;

    const noiImpactPct = noiMonthly > 0 ? (deltaMonthlyNOI / noiMonthly) * 100 : 0;

    // Asset value impact via simple income approach: ΔValue = ΔAnnualNOI / CapRate
    const cap = Math.max((capRate || 0) / 100, 0.0001); // guard divide-by-zero
    const deltaAnnualNOI = deltaMonthlyNOI * 12;
    const valueImpact = deltaAnnualNOI / cap;

    return {
      totalIncomeMonthly,
      opExMonthly,
      noiMonthly,
      newIncomeMonthly,
      newOpExMonthly,
      newNoiMonthly,
      baseNOI,
      newNOI,
      deltaNOI,
      noiImpactPct,
      valueImpact,
      multiplier,
    };
  }, [avgRent, units, opExPct, addedValue, capRate, period]);

  return (
    <div className="p-6 max-w-2xl mx-auto bg-white rounded-2xl shadow">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-xl font-bold">Impact to NOI Calculator</h2>
        <div className="flex items-center gap-2 text-sm">
          <label htmlFor="period" className="font-medium">Display:</label>
          <select
            id="period"
            value={period}
            onChange={(e) => setPeriod(e.target.value as any)}
            className="rounded border px-2 py-1"
          >
            <option value="monthly">Monthly</option>
            <option value="annual">Annual</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
        <Field label="Average Rent ($/unit/mo)">
          <input type="number" value={avgRent} onChange={(e) => setAvgRent(parseFloat(e.target.value) || 0)} className="mt-1 block w-full rounded border p-2" />
        </Field>
        <Field label="Total Units">
          <input type="number" value={units} onChange={(e) => setUnits(parseFloat(e.target.value) || 0)} className="mt-1 block w-full rounded border p-2" />
        </Field>
        <Field label="Operating Expenses (% of revenue)">
          <input type="number" value={opExPct} onChange={(e) => setOpExPct(parseFloat(e.target.value) || 0)} className="mt-1 block w-full rounded border p-2" />
        </Field>
        <Field label="Added Value per Unit ($/mo)">
          <input type="number" value={addedValue} onChange={(e) => setAddedValue(parseFloat(e.target.value) || 0)} className="mt-1 block w-full rounded border p-2" />
        </Field>
        <Field label="Cap Rate (%) for Value Impact">
          <input type="number" step="0.1" value={capRate} onChange={(e) => setCapRate(parseFloat(e.target.value) || 0)} className="mt-1 block w-full rounded border p-2" />
        </Field>
      </div>

      {/* Snapshot */}
      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card title={`Current NOI (${period})`}>
          <Line label="Revenue" value={fmtCurrency(calc.totalIncomeMonthly * (period === "monthly" ? 1 : 12))} />
          <Line label="Operating Expenses" value={fmtCurrency(calc.opExMonthly * (period === "monthly" ? 1 : 12))} />
          <Line label="NOI" value={fmtCurrency(calc.baseNOI)} bold />
        </Card>
        <Card title={`New NOI with Lift (${period})`}>
          <Line label="Revenue" value={fmtCurrency(calc.newIncomeMonthly * (period === "monthly" ? 1 : 12))} />
          <Line label="Operating Expenses" value={fmtCurrency(calc.newOpExMonthly * (period === "monthly" ? 1 : 12))} />
          <Line label="NOI" value={fmtCurrency(calc.newNOI)} bold />
        </Card>
      </div>

      {/* Impact */}
      <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
        <ImpactStat label={`Impact to NOI (${period})`} value={fmtCurrency(calc.deltaNOI)} />
        <ImpactStat label="Impact to NOI (%)" value={fmtPct(calc.noiImpactPct)} />
        <ImpactStat label="Estimated Δ Asset Value" value={fmtCurrency(calc.valueImpact)} />
      </div>

      <p className="text-xs text-gray-500 mt-4">
        Notes: NOI = (Average Rent × Units) × (1 − OpEx%). "Added Value per Unit" raises rent; the lift flows to NOI at (1 − OpEx%).
        Display toggle changes monthly vs. annual outputs. Δ Asset Value uses income approach: ΔAnnual NOI ÷ Cap Rate.
      </p>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm font-medium">
      {label}
      {children}
    </label>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border p-4">
      <div className="text-sm font-semibold mb-2">{title}</div>
      <div className="space-y-1">{children}</div>
    </div>
  );
}

function Line({ label, value, bold = false }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="text-gray-600">{label}</span>
      <span className={bold ? "font-semibold" : ""}>{value}</span>
    </div>
  );
}

function ImpactStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border p-4 bg-emerald-50">
      <div className="text-xs uppercase tracking-wide text-gray-600">{label}</div>
      <div className="mt-1 text-xl font-semibold">{value}</div>
    </div>
  );
}
