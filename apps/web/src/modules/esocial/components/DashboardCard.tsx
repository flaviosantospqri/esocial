import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CompanyOption, ESocialEventType, ESocialStatusBucket, eventTypeDescriptions } from '../types/esocial';

interface DashboardCardProps {
  eventType: ESocialEventType;
  totals: {
    completed: number;
    pending: number;
    processing: number;
    rectificationPending: number;
    error: number;
  };
  companyExternalId?: string;
  startDate?: string;
  endDate?: string;
  companies: CompanyOption[];
}

const defaultStatusItems = [
  { key: 'completed', label: 'Concluidos', color: '#2fb16e' },
  { key: 'pending', label: 'Pendentes', color: '#f6b84b' },
  { key: 'processing', label: 'Status 3', color: '#3fa1f3' },
  { key: 'rectificationPending', label: 'Status 4', color: '#8165f4' },
  { key: 'error', label: 'Erro', color: '#ef5a50' },
] as const;
type StatusItem = (typeof defaultStatusItems)[number];
type StatusItemKey = StatusItem['key'];
type ChartSetting = {
  label: string;
  color: string;
};
type ChartSettings = Record<StatusItemKey, ChartSetting>;

function getDefaultSettings(): ChartSettings {
  return defaultStatusItems.reduce((accumulator, item) => {
    accumulator[item.key] = {
      label: item.label,
      color: item.color,
    };
    return accumulator;
  }, {} as ChartSettings);
}

function getSettingsStorageKey(eventType: ESocialEventType) {
  return `esocial-chart-settings:${eventType}`;
}

function loadStoredSettings(eventType: ESocialEventType) {
  if (typeof window === 'undefined') {
    return getDefaultSettings();
  }

  const raw = window.localStorage.getItem(getSettingsStorageKey(eventType));
  if (!raw) {
    return getDefaultSettings();
  }

  try {
    const parsed = JSON.parse(raw) as Partial<ChartSettings>;
    const defaults = getDefaultSettings();

    for (const item of defaultStatusItems) {
      const entry = parsed[item.key];
      if (!entry) {
        continue;
      }

      defaults[item.key] = {
        label: typeof entry.label === 'string' && entry.label.trim() ? entry.label : item.label,
        color: typeof entry.color === 'string' && entry.color.trim() ? entry.color : item.color,
      };
    }

    return defaults;
  } catch {
    return getDefaultSettings();
  }
}

function getChartMax(maxValue: number) {
  if (maxValue <= 1) {
    return 2;
  }

  if (maxValue <= 5) {
    return maxValue;
  }

  const magnitude = 10 ** Math.floor(Math.log10(maxValue));
  const normalized = maxValue / magnitude;

  if (normalized <= 1) {
    return magnitude;
  }

  if (normalized <= 2) {
    return 2 * magnitude;
  }

  if (normalized <= 5) {
    return 5 * magnitude;
  }

  return 10 * magnitude;
}

function getChartTicks(chartMax: number) {
  if (chartMax <= 5) {
    return [chartMax, Math.max(1, Math.floor(chartMax / 2)), 0];
  }

  return [chartMax, chartMax / 2, 0];
}

export function DashboardCard(props: DashboardCardProps) {
  const { eventType, totals, companyExternalId, startDate, endDate } = props;
  const navigate = useNavigate();
  const maxValue = Math.max(...Object.values(totals), 0);
  const chartMax = getChartMax(maxValue);
  const chartTicks = getChartTicks(chartMax);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [chartSettings, setChartSettings] = useState<ChartSettings>(() => loadStoredSettings(eventType));

  useEffect(() => {
    setChartSettings(loadStoredSettings(eventType));
  }, [eventType]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    window.localStorage.setItem(getSettingsStorageKey(eventType), JSON.stringify(chartSettings));
  }, [chartSettings, eventType]);

  const navigateToList = (statusBucket?: ESocialStatusBucket) => {
    const params = new URLSearchParams();
    if (statusBucket) params.set('statusBucket', statusBucket);
    if (companyExternalId) params.set('companyExternalId', companyExternalId);
    if (startDate) params.set('startDate', startDate);
    if (endDate) params.set('endDate', endDate);
    navigate(`/esocial/${eventType}?${params.toString()}`);
  };

  const updateChartSetting = (key: StatusItemKey, field: keyof ChartSetting, value: string) => {
    setChartSettings((current) => ({
      ...current,
      [key]: {
        ...current[key],
        [field]: field === 'label' ? value : value.toUpperCase(),
      },
    }));
  };

  const resetChartSettings = () => {
    setChartSettings(getDefaultSettings());
  };

  return (
    <article className="card dashboard-card">
      <div className="dashboard-card-header">
        <div className="dashboard-card-title-block">
          <h3 className="dashboard-card-title">{eventType}</h3>
          <p className="dashboard-card-subtitle">{eventTypeDescriptions[eventType]}</p>
        </div>
        <div className="dashboard-card-actions">
          <div className="dashboard-card-settings">
            <button
              type="button"
              className={`dashboard-settings-button ${settingsOpen ? 'active' : ''}`}
              onClick={() => setSettingsOpen((current) => !current)}
              aria-label="Configurar grafico"
              aria-expanded={settingsOpen}
            >
              &#9881;
            </button>
            {settingsOpen ? (
              <div className="dashboard-settings-panel">
                <div className="dashboard-settings-header">
                  <strong>Configurar grafico</strong>
                  <button type="button" className="ghost-link" onClick={resetChartSettings}>
                    Restaurar
                  </button>
                </div>
                <div className="dashboard-settings-list">
                  {defaultStatusItems.map((item) => (
                    <div key={item.key} className="dashboard-settings-row">
                      <input
                        type="color"
                        className="dashboard-color-input"
                        value={chartSettings[item.key].color}
                        onChange={(event) => updateChartSetting(item.key, 'color', event.target.value)}
                        aria-label={`Cor de ${chartSettings[item.key].label}`}
                      />
                      <input
                        type="text"
                        className="dashboard-label-input"
                        value={chartSettings[item.key].label}
                        onChange={(event) => updateChartSetting(item.key, 'label', event.target.value)}
                        aria-label={`Label de ${chartSettings[item.key].label}`}
                      />
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
          <button type="button" className="dashboard-card-link" onClick={() => navigateToList()}>
            Ver todos
            <span aria-hidden="true">&rarr;</span>
          </button>
        </div>
      </div>
      <div className="dashboard-chart-shell">
        <div className="dashboard-chart-axis">
          {chartTicks.map((tick) => (
            <span key={tick}>{tick}</span>
          ))}
        </div>
        <div className="dashboard-chart-stage">
          <div className="dashboard-chart-grid">
            {chartTicks.map((tick) => (
              <div key={tick} className="dashboard-chart-line" />
            ))}
            <div className="dashboard-chart-bars">
              {defaultStatusItems.map((item) => {
                const value = totals[item.key];
                const height = chartMax > 0 ? (value / chartMax) * 100 : 0;
                const configured = chartSettings[item.key];

                return (
                  <button
                    type="button"
                    className="chart-bar"
                    key={item.key}
                    onClick={() => navigateToList(item.key)}
                    aria-label={`${configured.label}: ${value}`}
                  >
                    <div className="chart-bar-track">
                      <div className="chart-bar-fill" style={{ height: `${height}%`, backgroundColor: configured.color }}>
                        <span>{value}</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="dashboard-chart-labels" aria-hidden="true">
            {defaultStatusItems.map((item) => (
              <small key={item.key}>{chartSettings[item.key].label}</small>
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}
