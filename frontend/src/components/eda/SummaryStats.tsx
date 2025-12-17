import React from 'react';
import type { NumericSummary, CategoricalSummary } from '../../types';

interface SummaryStatsProps {
    numeric: NumericSummary[];
    categorical: CategoricalSummary[];
    totalRows: number;
    totalColumns: number;
}

const SummaryStats: React.FC<SummaryStatsProps> = ({ numeric, categorical, totalRows, totalColumns }) => {
    return (
        <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-avis-secondary p-4 rounded-lg shadow-sm border border-avis-border">
                    <p className="text-sm text-avis-text-secondary">Total Rows</p>
                    <p className="text-2xl font-bold text-avis-text-primary">{totalRows.toLocaleString()}</p>
                </div>
                <div className="bg-avis-secondary p-4 rounded-lg shadow-sm border border-avis-border">
                    <p className="text-sm text-avis-text-secondary">Total Columns</p>
                    <p className="text-2xl font-bold text-avis-text-primary">{totalColumns}</p>
                </div>
                <div className="bg-avis-secondary p-4 rounded-lg shadow-sm border border-avis-border">
                    <p className="text-sm text-avis-text-secondary">Numeric Features</p>
                    <p className="text-2xl font-bold text-avis-text-primary">{numeric.length}</p>
                </div>
                <div className="bg-avis-secondary p-4 rounded-lg shadow-sm border border-avis-border">
                    <p className="text-sm text-avis-text-secondary">Categorical Features</p>
                    <p className="text-2xl font-bold text-avis-text-primary">{categorical.length}</p>
                </div>
            </div>

            <div className="bg-avis-secondary rounded-lg shadow-sm border border-avis-border overflow-hidden">
                <div className="px-6 py-4 border-b border-avis-border">
                    <h3 className="font-semibold text-avis-text-primary">Numeric Data Distribution</h3>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left text-avis-text-secondary">
                        <thead className="bg-avis-primary text-xs uppercase font-semibold text-avis-text-secondary/70">
                            <tr>
                                <th className="px-6 py-3">Column</th>
                                <th className="px-6 py-3">Mean</th>
                                <th className="px-6 py-3">Std Dev</th>
                                <th className="px-6 py-3">Min</th>
                                <th className="px-6 py-3">Median</th>
                                <th className="px-6 py-3">Max</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-avis-border">
                            {numeric.map((stat) => (
                                <tr key={stat.column} className="hover:bg-avis-primary/50">
                                    <td className="px-6 py-4 font-medium text-avis-text-primary">{stat.column}</td>
                                    <td className="px-6 py-4">{stat.mean.toFixed(2)}</td>
                                    <td className="px-6 py-4">{stat.std.toFixed(2)}</td>
                                    <td className="px-6 py-4">{stat.min}</td>
                                    <td className="px-6 py-4">{stat.max}</td>
                                    <td className="px-6 py-4">{stat.max}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

            <div className="bg-avis-secondary rounded-lg shadow-sm border border-avis-border overflow-hidden">
                <div className="px-6 py-4 border-b border-avis-border">
                    <h3 className="font-semibold text-avis-text-primary">Categorical Summary</h3>
                </div>
                <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {categorical.map((stat) => (
                        <div key={stat.column} className="border border-avis-border rounded-md p-4 bg-avis-primary/30">
                            <h4 className="font-medium text-avis-text-primary mb-2">{stat.column}</h4>
                            <p className="text-xs text-avis-text-secondary mb-2">{stat.unique_count} Unique Values</p>
                            <ul className="space-y-1">
                                {Object.entries(stat.top_values).map(([val, count]) => (
                                    <li key={val} className="flex justify-between text-sm">
                                        <span className="text-avis-text-secondary truncate max-w-[150px]" title={val}>{val}</span>
                                        <span className="font-mono text-avis-text-secondary/60">{count}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default SummaryStats;
