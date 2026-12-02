import { useEffect, useState } from "react";
import { Save, X } from "lucide-react";
import { EXPEDITION_DIFFICULTIES, WEATHER_CONDITIONS } from "../data/models.js";

const DEFAULT_VALUES = {
  title: "",
  location: "",
  days: 2,
  expectedTempC: 0,
  weatherCondition: "Clear",
  maxWeightGrams: 10000,
  budgetUsd: 1800,
  difficulty: "Moderate"
};

export default function ExpeditionForm({
  initialData = null,
  onSubmit,
  onCancel,
  submitting = false
}) {
  const [form, setForm] = useState(DEFAULT_VALUES);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (initialData) {
      setForm({
        title: initialData.title || "",
        location: initialData.location || "",
        days: initialData.days ?? 2,
        expectedTempC: initialData.expectedTempC ?? 0,
        weatherCondition: initialData.weatherCondition || "Clear",
        maxWeightGrams: initialData.maxWeightGrams ?? 10000,
        budgetUsd: initialData.budgetUsd ?? 1800,
        difficulty: initialData.difficulty || "Moderate"
      });
    } else {
      setForm(DEFAULT_VALUES);
    }
    setFormError("");
  }, [initialData]);

  const handleChange = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");

    if (form.title.trim().length < 3) {
      setFormError("Expedition title must be at least 3 characters.");
      return;
    }
    if (form.location.trim().length < 2) {
      setFormError("Mountain or trail location is required.");
      return;
    }
    const days = Number(form.days);
    const temp = Number(form.expectedTempC);
    const maxWeight = Number(form.maxWeightGrams);
    const budget = Number(form.budgetUsd);

    if (!Number.isFinite(days) || days < 1 || days > 60) {
      setFormError("Duration must be between 1 and 60 days.");
      return;
    }
    if (!Number.isFinite(temp) || temp < -50 || temp > 45) {
      setFormError("Expected temperature must be between -50°C and 45°C.");
      return;
    }
    if (!Number.isFinite(maxWeight) || maxWeight < 1000 || maxWeight > 40000) {
      setFormError("Weight limit must be between 1,000g and 40,000g.");
      return;
    }
    if (!Number.isFinite(budget) || budget < 100 || budget > 50000) {
      setFormError("Budget must be between $100 and $50,000.");
      return;
    }

    await onSubmit({
      ...form,
      days,
      expectedTempC: temp,
      maxWeightGrams: maxWeight,
      budgetUsd: budget
    });
  };

  return (
    <form className="panel expedition-form" onSubmit={handleSubmit} noValidate>
      <div className="expedition-form__head">
        <h3>{initialData ? "Edit Expedition" : "Plan New Expedition"}</h3>
        <button
          type="button"
          className="btn btn--sm btn--ghost"
          onClick={onCancel}
          aria-label="Close form"
        >
          <X size={16} />
        </button>
      </div>

      {formError && (
        <div className="alert alert--error" role="alert">
          {formError}
        </div>
      )}

      <div className="expedition-form__grid">
        <label className="field">
          <span className="field__label">Expedition Title</span>
          <input
            type="text"
            className="input"
            placeholder="e.g. Khan Tengri Base Camp"
            value={form.title}
            onChange={(e) => handleChange("title", e.target.value)}
            required
          />
        </label>

        <label className="field">
          <span className="field__label">Location &amp; Elevation</span>
          <input
            type="text"
            className="input"
            placeholder="e.g. Tian Shan, 4000m"
            value={form.location}
            onChange={(e) => handleChange("location", e.target.value)}
            required
          />
        </label>

        <label className="field">
          <span className="field__label">Duration (days)</span>
          <input
            type="number"
            className="input"
            min={1}
            max={60}
            value={form.days}
            onChange={(e) => handleChange("days", e.target.value)}
          />
        </label>

        <label className="field">
          <span className="field__label">Expected Temp (°C)</span>
          <input
            type="number"
            className="input"
            min={-50}
            max={45}
            value={form.expectedTempC}
            onChange={(e) => handleChange("expectedTempC", e.target.value)}
          />
        </label>

        <label className="field">
          <span className="field__label">Weather Forecast</span>
          <select
            className="input"
            value={form.weatherCondition}
            onChange={(e) => handleChange("weatherCondition", e.target.value)}
          >
            {WEATHER_CONDITIONS.map((w) => (
              <option key={w} value={w}>
                {w}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span className="field__label">Difficulty</span>
          <select
            className="input"
            value={form.difficulty}
            onChange={(e) => handleChange("difficulty", e.target.value)}
          >
            {EXPEDITION_DIFFICULTIES.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span className="field__label">Backpack Limit (grams)</span>
          <input
            type="number"
            className="input"
            min={1000}
            max={40000}
            step={500}
            value={form.maxWeightGrams}
            onChange={(e) => handleChange("maxWeightGrams", e.target.value)}
          />
        </label>

        <label className="field">
          <span className="field__label">Budget (USD)</span>
          <input
            type="number"
            className="input"
            min={100}
            max={50000}
            step={50}
            value={form.budgetUsd}
            onChange={(e) => handleChange("budgetUsd", e.target.value)}
          />
        </label>
      </div>

      <div className="expedition-form__actions">
        <button type="button" className="btn btn--ghost" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn btn--primary" disabled={submitting}>
          <Save size={16} />
          <span>
            {submitting
              ? "Saving..."
              : initialData
                ? "Update Expedition"
                : "Create Expedition"}
          </span>
        </button>
      </div>
    </form>
  );
}
