import React, { useEffect, useState } from 'react';
import Plot from 'react-plotly.js';
import { Loader2, TrendingUp } from 'lucide-react';
import { getEDASummary, generateForecast } from '../services/api';

interface ForecastDashboardProps {
    datasetId: number;
}

const ForecastDashboard: React.FC<ForecastDashboardProps> = ({ datasetId }) => {
    const [loading, setLoading] = useState(false);
    const [columns, setColumns] = useState<string[]>([]);

    const [dateColumn, setDateColumn] = useState('');
    const [valueColumn, setValueColumn] = useState('');
    const [periods, setPeriods] = useState(30);

    const [forecastData, setForecastData] = useState<any[]>([]);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchMetadata = async () => {
            try {
                const summary = await getEDASummary(datasetId);
                // We need all columns to let user pick Date (pandas inference handles strings)
                const cols = [
                    ...summary.numeric.map((c: any) => c.column),
                    ...summary.categorical.map((c: any) => c.column)
                ];
                setColumns(cols);

                // Heuristic to guess Date column
                const dateCol = cols.find((c: string) => c.toLowerCase().includes('date') || c.toLowerCase().includes('time'));
                if (dateCol) setDateColumn(dateCol);

                // Heuristic for Value (first numeric)
                if (summary.numeric.length > 0) setValueColumn(summary.numeric[0].column);

            } catch (err) {
                console.error("Failed to load metadata", err);
            }
        };
        if (datasetId) fetchMetadata();
    }, [datasetId]);

    const handleForecast = async () => {
        if (!dateColumn || !valueColumn) return;
        setLoading(true);
        setError(null);
        try {
            const data = await generateForecast(datasetId, dateColumn, valueColumn, periods);
            setForecastData(data);
        } catch (err: any) {
            console.error(err);
            setError(err.response?.data?.detail || "Forecast failed. Ensure the Date column is valid.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6 mt-6">
            <div className="flex items-center space-x-2">
                <TrendingUp className="w-6 h-6 text-avis-accent-indigo" />
                <h2 className="text-2xl font-bold text-avis-text-primary">Time-Series Forecasting</h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 bg-avis-secondary p-6 rounded-lg shadow-sm border border-avis-border items-end">
                <div>
                    <label className="block text-sm font-medium text-avis-text-secondary mb-2">Date Column</label>
                    <select
                        value={dateColumn}
                        onChange={(e) => setDateColumn(e.target.value)}
                        className="w-full p-2 bg-avis-primary text-avis-text-primary border border-avis-border rounded-md focus:ring-2 focus:ring-avis-accent-indigo outline-none"
                    >
                        <option value="">Select Date Column</option>
                        {columns.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                </div>

                <div>
                    <label className="block text-sm font-medium text-avis-text-secondary mb-2">Value Column (Target)</label>
                    <select
                        value={valueColumn}
                        onChange={(e) => setValueColumn(e.target.value)}
                        className="w-full p-2 bg-avis-primary text-avis-text-primary border border-avis-border rounded-md focus:ring-2 focus:ring-avis-accent-indigo outline-none"
                    >
                        <option value="">Select Value Column</option>
                        {columns.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                </div>

                <div>
                    <label className="block text-sm font-medium text-avis-text-secondary mb-2">Horizon (Days: {periods})</label>
                    <input
                        type="range"
                        min="7"
                        max="365"
                        value={periods}
                        onChange={(e) => setPeriods(parseInt(e.target.value))}
                        className="w-full h-2 bg-avis-primary rounded-lg appearance-none cursor-pointer border border-avis-border"
                    />
                </div>

                <button
                    onClick={handleForecast}
                    disabled={loading || !dateColumn || !valueColumn}
                    className="flex justify-center items-center px-4 py-2 bg-avis-accent-indigo text-white rounded-md hover:bg-indigo-600 disabled:opacity-50 h-[42px]"
                >
                    {loading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : 'Run Forecast'}
                </button>
            </div>

            <div className="bg-avis-secondary p-4 rounded-lg shadow-sm border border-avis-border min-h-[500px] flex items-center justify-center">
                {loading ? (
                    <div className="flex flex-col items-center text-avis-text-secondary">
                        <Loader2 className="w-10 h-10 animate-spin mb-2" />
                        <p>Model Training & Forecasting...</p>
                    </div>
                ) : error ? (
                    <div className="text-red-500">{error}</div>
                ) : forecastData.length > 0 ? (
                    <Plot
                        data={[
                            {
                                x: forecastData.filter(d => d.actual !== null).map(d => d.date),
                                y: forecastData.filter(d => d.actual !== null).map(d => d.actual),
                                type: 'scatter',
                                mode: 'lines',
                                name: 'Historical Data',
                                line: { color: '#6366f1' }
                            },
                            {
                                x: forecastData.filter(d => d.predicted !== null).map(d => d.date),
                                y: forecastData.filter(d => d.predicted !== null).map(d => d.predicted),
                                type: 'scatter',
                                mode: 'lines',
                                name: 'Forecast',
                                line: { color: '#10b981', dash: 'dot', width: 2 }
                            }
                        ]}
                        layout={{
                            title: {
                                text: `Forecast: ${valueColumn}`,
                                font: { color: '#e2e8f0' }
                            },
                            autosize: true,
                            height: 500,
                            margin: { l: 50, r: 50, b: 50, t: 50, pad: 4 },
                            showlegend: true,
                            legend: { x: 0, y: 1, font: { color: '#94a3b8' } },
                            paper_bgcolor: 'rgba(0,0,0,0)',
                            plot_bgcolor: 'rgba(0,0,0,0)',
                            xaxis: { color: '#94a3b8', gridcolor: '#1e293b' },
                            yaxis: { color: '#94a3b8', gridcolor: '#1e293b' }
                        }}
                        style={{ width: '100%', height: '100%' }}
                        useResizeHandler={true}
                        config={{ responsive: true }}
                    />
                ) : (
                    <p className="text-avis-text-secondary/50">Configure parameters to generate forecast.</p>
                )}
            </div>
        </div>
    );
};

export default ForecastDashboard;
