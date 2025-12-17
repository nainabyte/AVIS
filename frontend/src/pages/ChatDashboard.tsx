import React, { useState, useRef, useEffect } from 'react';
import { Send, User, Bot, Loader2 } from 'lucide-react';
import Plot from 'react-plotly.js';
import { sendChatMessage, getChartData } from '../services/api';

interface Message {
    id: number;
    sender: 'user' | 'bot';
    text: string;
    plotConfig?: any;
    chartData?: any; // To store fetched chart data for this message
}

interface ChatDashboardProps {
    datasetId: number;
}

const ChatDashboard: React.FC<ChatDashboardProps> = ({ datasetId }) => {
    const [messages, setMessages] = useState<Message[]>([
        { id: 1, sender: 'bot', text: 'Hello! I am your AI Data Assistant. Ask me to "Show summary" or "Plot Sales vs Date".' }
    ]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const handleSendMessage = async (e?: React.FormEvent) => {
        e?.preventDefault();
        if (!input.trim()) return;

        const userMsg: Message = { id: Date.now(), sender: 'user', text: input };
        setMessages(prev => [...prev, userMsg]);
        setInput('');
        setLoading(true);

        try {
            const data = await sendChatMessage(datasetId, userMsg.text);

            let chartData = null;
            if (data.plot_config) {
                // If the bot returned a plot config, we need to fetch the actual aggregated data
                // This reuses our existing viz API
                try {
                    chartData = await getChartData(
                        datasetId,
                        data.plot_config.xColumn,
                        data.plot_config.chartType,
                        data.plot_config.yColumn || undefined
                    );
                } catch (err) {
                    console.error("Failed to fetch plot data for chat", err);
                    data.response += "\n\n(I tried to generate the chart, but something went wrong.)";
                }
            }

            const botMsg: Message = {
                id: Date.now() + 1,
                sender: 'bot',
                text: data.response,
                plotConfig: data.plot_config,
                chartData: chartData
            };
            setMessages(prev => [...prev, botMsg]);
        } catch (err) {
            console.error(err);
            setMessages(prev => [...prev, { id: Date.now() + 1, sender: 'bot', text: "Sorry, I encountered an error processing your request." }]);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex flex-col h-[600px] bg-avis-secondary rounded-lg shadow-sm border border-avis-border mt-6">
            <div className="p-4 border-b border-avis-border flex items-center bg-avis-primary/30 rounded-t-lg">
                <Bot className="w-5 h-5 text-avis-accent-indigo mr-2" />
                <h2 className="font-semibold text-avis-text-primary">Contextual Data Chat</h2>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.map((msg) => (
                    <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`flex max-w-[80%] ${msg.sender === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                            <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${msg.sender === 'user' ? 'bg-indigo-500/20 ml-2' : 'bg-avis-accent-indigo/20 mr-2'}`}>
                                {msg.sender === 'user' ? <User className="w-4 h-4 text-indigo-400" /> : <Bot className="w-4 h-4 text-avis-accent-indigo" />}
                            </div>

                            <div className={`p-3 rounded-lg ${msg.sender === 'user' ? 'bg-indigo-600 text-white rounded-tr-none' : 'bg-avis-primary border border-avis-border text-avis-text-primary rounded-tl-none'}`}>
                                <p className="whitespace-pre-wrap text-sm">{msg.text}</p>

                                {msg.chartData && (
                                    <div className="mt-3 bg-avis-secondary p-2 rounded shadow-sm w-[400px] h-[300px] border border-avis-border">
                                        <Plot
                                            data={msg.chartData.data}
                                            layout={{
                                                ...msg.chartData.layout,
                                                autosize: true,
                                                width: undefined,
                                                height: 280,
                                                margin: { l: 40, r: 20, b: 40, t: 30 },
                                                title: undefined,
                                                paper_bgcolor: 'rgba(0,0,0,0)',
                                                plot_bgcolor: 'rgba(0,0,0,0)',
                                                font: { color: '#94a3b8' },
                                                xaxis: { gridcolor: '#1e293b' },
                                                yaxis: { gridcolor: '#1e293b' }
                                            }}
                                            style={{ width: '100%', height: '100%' }}
                                            useResizeHandler={true}
                                            config={{ responsive: true, displayModeBar: false }}
                                        />
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                ))}
                {loading && (
                    <div className="flex justify-start">
                        <div className="bg-avis-primary border border-avis-border p-3 rounded-lg rounded-tl-none ml-10">
                            <Loader2 className="w-4 h-4 animate-spin text-avis-text-secondary" />
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            <form onSubmit={handleSendMessage} className="p-4 border-t border-avis-border bg-avis-secondary rounded-b-lg flex gap-2">
                <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Ask a question about your data..."
                    className="flex-1 p-2 bg-avis-primary border border-avis-border text-avis-text-primary rounded-md focus:ring-2 focus:ring-avis-accent-indigo outline-none placeholder:text-avis-text-secondary/50"
                    disabled={loading}
                />
                <button
                    type="submit"
                    disabled={!input.trim() || loading}
                    className="p-2 bg-avis-accent-indigo text-white rounded-md hover:bg-indigo-600 disabled:opacity-50"
                >
                    <Send className="w-5 h-5" />
                </button>
            </form>
        </div>
    );
};

export default ChatDashboard;
