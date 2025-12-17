import React, { useEffect, useState } from 'react';
import { Outlet, NavLink, useParams, useNavigate } from 'react-router-dom';
import { BarChart2, TrendingUp, Lightbulb, MessageSquare, ArrowLeft } from 'lucide-react';
import { getDatasets } from '../services/api';
import type { Dataset } from '../types';

const AnalysisLayout: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [dataset, setDataset] = useState<Dataset | null>(null);

    useEffect(() => {
        const fetchDataset = async () => {
            if (!id) return;
            try {
                // In a real app we might have getDatasetById endpoint, but specific list is fine for now
                const datasets = await getDatasets();
                const found = datasets.find(d => d.id === Number(id));
                if (found) setDataset(found);
            } catch (error) {
                console.error("Failed to fetch dataset info", error);
            }
        };
        fetchDataset();
    }, [id]);

    return (
        <div className="flex h-screen bg-avis-primary overflow-hidden">
            {/* Sidebar */}
            <aside className="w-64 bg-avis-secondary border-r border-avis-border flex flex-col shadow-xl z-20">
                <div className="p-6 border-b border-avis-border bg-gradient-to-br from-avis-accent-indigo/10 to-purple-500/10">
                    <button
                        onClick={() => navigate('/')}
                        className="flex items-center text-xs font-semibold text-avis-text-secondary hover:text-avis-accent-indigo transition-colors mb-4 uppercase tracking-wider"
                    >
                        <ArrowLeft className="w-3 h-3 mr-1" />
                        Back to Hub
                    </button>
                    <h2 className="font-bold text-avis-text-primary text-lg leading-tight truncate" title={dataset?.filename}>
                        {dataset?.filename || "Loading..."}
                    </h2>
                    <div className="flex items-center mt-2 space-x-2">
                        <span className="px-2 py-0.5 bg-avis-accent-indigo/10 text-avis-accent-indigo text-[10px] font-bold uppercase rounded-full">
                            {dataset?.file_type}
                        </span>
                        <span className="text-[10px] text-avis-text-secondary font-medium">
                            {dataset?.row_count.toLocaleString()} rows
                        </span>
                    </div>
                </div>

                <nav className="flex-1 overflow-y-auto py-6 px-3 space-y-1">
                    <NavLink
                        to={`/dashboard/${id}/eda`}
                        className={({ isActive }) => `flex items-center px-4 py-3 text-sm font-medium rounded-xl transition-all duration-200 ${isActive ? 'bg-avis-accent-indigo text-white shadow-lg shadow-indigo-500/20 translate-x-1' : 'text-avis-text-secondary hover:bg-avis-primary hover:text-avis-accent-indigo'}`}
                    >
                        <BarChart2 className="w-5 h-5 mr-3" />
                        ED Analysis
                    </NavLink>
                    <NavLink
                        to={`/dashboard/${id}/viz`}
                        className={({ isActive }) => `flex items-center px-4 py-3 text-sm font-medium rounded-xl transition-all duration-200 ${isActive ? 'bg-avis-accent-cyan text-white shadow-lg shadow-cyan-500/20 translate-x-1' : 'text-avis-text-secondary hover:bg-avis-primary hover:text-avis-accent-cyan'}`}
                    >
                        <BarChart2 className="w-5 h-5 mr-3" />
                        Visualization
                    </NavLink>
                    <NavLink
                        to={`/dashboard/${id}/forecast`}
                        className={({ isActive }) => `flex items-center px-4 py-3 text-sm font-medium rounded-xl transition-all duration-200 ${isActive ? 'bg-avis-accent-success text-white shadow-lg shadow-emerald-500/20 translate-x-1' : 'text-avis-text-secondary hover:bg-avis-primary hover:text-avis-accent-success'}`}
                    >
                        <TrendingUp className="w-5 h-5 mr-3" />
                        Forecasting
                    </NavLink>
                    <NavLink
                        to={`/dashboard/${id}/insights`}
                        className={({ isActive }) => `flex items-center px-4 py-3 text-sm font-medium rounded-xl transition-all duration-200 ${isActive ? 'bg-amber-500 text-white shadow-lg shadow-amber-500/20 translate-x-1' : 'text-avis-text-secondary hover:bg-avis-primary hover:text-amber-500'}`}
                    >
                        <Lightbulb className="w-5 h-5 mr-3" />
                        AI Insights
                    </NavLink>
                    <NavLink
                        to={`/dashboard/${id}/chat`}
                        className={({ isActive }) => `flex items-center px-4 py-3 text-sm font-medium rounded-xl transition-all duration-200 ${isActive ? 'bg-slate-700 text-white shadow-lg shadow-slate-500/20 translate-x-1' : 'text-avis-text-secondary hover:bg-avis-primary hover:text-white'}`}
                    >
                        <MessageSquare className="w-5 h-5 mr-3" />
                        Data Chat
                    </NavLink>
                </nav>

                <div className="p-4 border-t border-avis-border">
                    <div className="bg-avis-primary rounded-xl p-4 border border-avis-border">
                        <p className="text-xs text-avis-text-secondary font-medium text-center">
                            AVIS Intelligence System
                        </p>
                    </div>
                </div>
            </aside>

            {/* Main Content Area */}
            <main className="flex-1 overflow-auto bg-avis-primary relative">
                <div className="max-w-7xl mx-auto px-8 py-8 animate-in fade-in slide-in-from-right-4 duration-500">
                    <Outlet context={{ dataset }} />
                </div>
            </main>
        </div>
    );
};

export default AnalysisLayout;
