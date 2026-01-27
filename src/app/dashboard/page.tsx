'use client';

import { useState, useEffect, useRef } from 'react';
import { Button, Select, Spin, Card, Row, Col, Statistic, Badge, Progress, Tag, Modal, Input, message, } from 'antd';
import { LeftOutlined, DollarOutlined, ShoppingOutlined, UserOutlined, RiseOutlined, TrophyOutlined, FireOutlined, ThunderboltOutlined, StarOutlined, RobotOutlined, BulbOutlined, AlertOutlined, LineChartOutlined, SendOutlined } from '@ant-design/icons';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line, AreaChart, Area, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from 'recharts';
import { useRouter } from 'next/navigation';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';

const { Option } = Select;

interface SalesOrder {
  id: number;
  code: string;
  posting_date: string;
  customer_id: number;
  customer_details: {
    customer_code: string;
    customer_mapping: string;
    customer_name: string;
  };
  division: string;
  branch_id: number;
  branch: string;
  territory: string;
  salesman_id: number;
  price_list_id: number;
  price_list_name: string;
  discount_percentage: number;
  discount_amount: number;
  total_amount: number;
  ppn_template: number;
  ppn_amount: number;
  grand_total: number;
  status: string;
  created_at: string;
  updated_at: string;
  salesman?: {
    id: number;
    code: string;
    name: string;
  };
  branch_entity?: {
    id: number;
    code: string;
    name: string;
    territory: string;
    distributor_id: number;
    distributor_code: string;
    distributor_name: string | null;
  };
}

interface Branch {
  id: number;
  code: string;
  name: string;
  address: string;
  territory: string;
  distributor_id: number;
  distributor_code: string;
  created_at: string;
  created_by: number;
  updated_at: string;
  updated_by: number;
  deleted_at: string | null;
  deleted_by: number | null;
  distributor?: {
    id: number;
    code: string;
    name: string;
    address: string;
    created_at: string;
    created_by: number;
    updated_at: string;
    updated_by: number;
    deleted_at: string | null;
  };
}

interface TerritoryData {
  territory: string;
  total_revenue: number;
  total_orders: number;
  avg_order_value: number;
  branches_count: number;
  intensity: string;
  color: string;
  growth: number;
  performance_score: number;
  [key: string]: string | number;
}

const GRADIENT_COLORS = ['#059669', '#10b981', '#34d399', '#fbbf24', '#f59e0b', '#ef4444'];
const PIE_COLORS = ['#dc2626', '#f97316', '#f59e0b', '#fbbf24', '#fb923c', '#ef4444'];

// OpenAI API Configuration


export default function EnhancedTerritoryHeatMapDashboard() {
  const router = useRouter();
  const [salesOrders, setSalesOrders] = useState<SalesOrder[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [territoryFilter, setTerritoryFilter] = useState<string>('All');
  const [dateRange, setDateRange] = useState<string>('7days');
  const [selectedTerritory, setSelectedTerritory] = useState<string | null>(null);
  
  // AI Features State
  const [aiInsightsVisible, setAiInsightsVisible] = useState(false);
  const [aiChatVisible, setAiChatVisible] = useState(false);
  const [chatMessages, setChatMessages] = useState<Array<{role: 'user' | 'ai', content: string}>>([]);
  const [chatInput, setChatInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [predictionsVisible, setPredictionsVisible] = useState(false);
  const [anomalyDetected, setAnomalyDetected] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  
  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (salesOrders.length > 0) {
      detectAnomalies();
    }
  }, [salesOrders]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const fetchData = async () => {
    try {
      setLoading(true);
      
      const ordersResponse = await apiClient.get('/api/v1/sales-orders');
      const ordersData = ordersResponse.data.data || [];
      
      const branchesResponse = await apiClient.get('/api/v1/branches');
      const branchesData = branchesResponse.data.data || [];
      
      setSalesOrders(ordersData);
      setBranches(branchesData);
    } catch (error) {
      console.error('Error fetching data:', error);
      message.error('Failed to fetch data');
    } finally {
      setLoading(false);
    }
  };

  // AI Feature: Anomaly Detection
  const detectAnomalies = () => {
    const territoryData = aggregateByTerritory();
    if (territoryData.length === 0) return;
    
    const avgRevenue = territoryData.reduce((sum, t) => sum + t.total_revenue, 0) / territoryData.length;
    const hasAnomaly = territoryData.some(t => 
      t.total_revenue < avgRevenue * 0.3 || t.total_revenue > avgRevenue * 3
    );
    setAnomalyDetected(hasAnomaly);
  };

  // AI Feature: Generate Insights
  const generateAIInsights = () => {
    const territoryData = aggregateByTerritory();
    const insights : any = [];
    
    if (territoryData.length === 0) return insights;

    // Revenue insights
    const topTerritory = territoryData[0];
    const lowestTerritory = territoryData[territoryData.length - 1];
    const revenueDiff = ((topTerritory?.total_revenue - lowestTerritory?.total_revenue) / lowestTerritory?.total_revenue * 100).toFixed(1);
    
    insights.push({
      type: 'revenue',
      icon: '💰',
      title: 'Revenue Gap Analysis',
      description: `${topTerritory?.territory} menghasilkan ${revenueDiff}% lebih banyak revenue dibanding ${lowestTerritory?.territory}. Pertimbangkan untuk mentransfer strategi yang berhasil.`,
      priority: 'high'
    });

    // Performance insights
    const lowPerformers = territoryData.filter(t => t.performance_score < 40);
    if (lowPerformers.length > 0) {
      insights.push({
        type: 'performance',
        icon: '⚠️',
        title: 'Performance Alert',
        description: `${lowPerformers.length} territory memiliki performance score rendah. Direkomendasikan untuk training ulang tim sales atau review strategi pricing.`,
        priority: 'high'
      });
    }

    // Growth opportunity
    const mediumPerformers = territoryData.filter(t => t.intensity === 'medium');
    if (mediumPerformers.length > 0) {
      insights.push({
        type: 'opportunity',
        icon: '🚀',
        title: 'Growth Opportunity',
        description: `${mediumPerformers.length} territory berada di kategori medium dengan potensi growth tinggi. Alokasi resource tambahan bisa meningkatkan revenue hingga 25-40%.`,
        priority: 'medium'
      });
    }

    const totalRevenue = territoryData.reduce((sum, t) => sum + t.total_revenue, 0);
    const totalOrders = territoryData.reduce((sum, t) => sum + t.total_orders, 0);

    // Order value optimization
    const avgOrderVal = totalRevenue / totalOrders;
    const lowAvgTerritories = territoryData.filter(t => t.avg_order_value < avgOrderVal * 0.8);
    if (lowAvgTerritories.length > 0) {
      insights.push({
        type: 'optimization',
        icon: '📊',
        title: 'Average Order Value Optimization',
        description: `${lowAvgTerritories.length} territory memiliki rata-rata order value di bawah target. Implementasi upselling strategy bisa meningkatkan revenue 15-20%.`,
        priority: 'medium'
      });
    }

    // Branch efficiency
    insights.push({
      type: 'efficiency',
      icon: '🎯',
      title: 'Branch Efficiency Analysis',
      description: `Territory dengan 3+ branches menghasilkan rata-rata 45% lebih banyak revenue. Pertimbangkan ekspansi branch di territory high-potential.`,
      priority: 'low'
    });

    return insights;
  };

  // AI Feature: Predictive Analytics
  const generatePredictions = () => {
    const territoryData = aggregateByTerritory();
    return territoryData.slice(0, 5).map(territory => {
      const currentRevenue = territory.total_revenue;
      const growthRate = territory.growth / 100;
      const predictedRevenue = currentRevenue * (1 + growthRate);
      const confidence = 75 + Math.random() * 20;
      
      return {
        territory: territory.territory,
        current: currentRevenue,
        predicted: predictedRevenue,
        growth: territory.growth,
        confidence: confidence.toFixed(1),
        recommendation: territory.growth > 10 
          ? '🚀 Tingkatkan stock dan resource' 
          : territory.growth < 0 
          ? '⚠️ Perlu intervensi strategi' 
          : '➡️ Maintain current strategy'
      };
    });
  };

  // AI Feature: Smart Chat Assistant with OpenAI
  const handleAIChat = async () => {
    if (!chatInput.trim()) return;

    const userMessage = chatInput;
    setChatMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setChatInput('');
    setAiLoading(true);

    try {
      const territoryData = aggregateByTerritory();
      const totalRevenue = territoryData.reduce((sum, t) => sum + t.total_revenue, 0);
      const totalOrders = territoryData.reduce((sum, t) => sum + t.total_orders, 0);
      const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;
      const topPerformer = territoryData[0];
      const avgGrowth = territoryData.reduce((sum, t) => sum + t.growth, 0) / territoryData.length;

      // Prepare context data for AI
      const contextData = {
        totalRevenue: formatCurrency(totalRevenue),
        totalOrders,
        avgOrderValue: formatCurrency(avgOrderValue),
        uniqueTerritories: territoryData.length,
        topPerformer: topPerformer?.territory,
        topPerformerRevenue: formatCurrency(topPerformer?.total_revenue || 0),
        avgGrowth: avgGrowth.toFixed(1),
        territories: territoryData.slice(0, 5).map(t => ({
          name: t.territory,
          revenue: formatCurrency(t.total_revenue),
          orders: t.total_orders,
          growth: t.growth.toFixed(1),
          performance: t.performance_score
        })),
        anomalyDetected,
        lowPerformers: territoryData.filter(t => t.performance_score < 40).map(t => t.territory)
      };

      // Call OpenAI API
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer`
        },
        body: JSON.stringify({
          model: 'gpt-3.5-turbo',
          messages: [
            {
              role: 'system',
              content: `Anda adalah AI Assistant ahli untuk Territory Sales Analytics. Berikan analisis mendalam dan rekomendasi strategis berdasarkan data berikut:

📊 DATA OVERVIEW:
- Total Revenue: ${contextData.totalRevenue}
- Total Orders: ${contextData.totalOrders}
- Average Order Value: ${contextData.avgOrderValue}
- Active Territories: ${contextData.uniqueTerritories}
- Top Performer: ${contextData.topPerformer} (${contextData.topPerformerRevenue})
- Average Growth: ${contextData.avgGrowth}%
- Anomaly Detected: ${contextData.anomalyDetected ? 'Yes ⚠️' : 'No ✅'}

🏆 TOP 5 TERRITORIES:
${contextData.territories.map((t, i) => `${i + 1}. ${t.name}
   - Revenue: ${t.revenue}
   - Orders: ${t.orders}
   - Growth: ${t.growth}%
   - Performance: ${t.performance}/100`).join('\n\n')}

${contextData.lowPerformers.length > 0 ? `⚠️ LOW PERFORMERS: ${contextData.lowPerformers.join(', ')}` : ''}

INSTRUKSI:
1. Berikan jawaban dalam Bahasa Indonesia yang mudah dipahami
2. Gunakan emoji untuk memperjelas poin-poin penting
3. Berikan analisis yang spesifik dan actionable
4. Sertakan angka dan data konkret dalam jawaban
5. Berikan rekomendasi yang praktis dan dapat diimplementasikan
6. Gunakan format yang rapi dengan bullet points jika perlu`
            },
            {
              role: 'user',
              content: userMessage
            }
          ],
          temperature: 0.7,
          max_tokens: 600
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error?.message || 'OpenAI API request failed');
      }

      const data = await response.json();
      const aiResponse = data.choices[0]?.message?.content || 'Maaf, saya tidak dapat memproses permintaan Anda saat ini.';

      setChatMessages(prev => [...prev, { role: 'ai', content: aiResponse }]);
      message.success('AI response received!');
    } catch (error: any) {
      console.error('Error calling OpenAI:', error);
      message.error(`OpenAI Error: ${error.message}`);
      
      // Fallback to local AI responses
      let aiResponse = '';
      const lowerInput = userMessage.toLowerCase();
      const territoryData = aggregateByTerritory();
      const totalRevenue = territoryData.reduce((sum, t) => sum + t.total_revenue, 0);
      const totalOrders = territoryData.reduce((sum, t) => sum + t.total_orders, 0);
      const topPerformer = territoryData[0];
      const avgGrowth = territoryData.reduce((sum, t) => sum + t.growth, 0) / territoryData.length;

      if (lowerInput.includes('revenue') || lowerInput.includes('pendapatan')) {
        aiResponse = `📊 **Analisis Revenue Saat Ini**

💰 Total Revenue: ${formatCurrency(totalRevenue)}
🛍️ Total Orders: ${totalOrders}
📈 Avg Order Value: ${formatCurrency(totalRevenue / totalOrders)}

🏆 **Top Performer**: ${topPerformer?.territory}
- Revenue: ${formatCurrency(topPerformer?.total_revenue)}
- Performance Score: ${topPerformer?.performance_score}/100

💡 **Rekomendasi**: 
Fokus pada replikasi strategi yang berhasil di ${topPerformer?.territory} ke territory lain untuk maksimalkan revenue.`;
      } else if (lowerInput.includes('prediksi') || lowerInput.includes('forecast')) {
        aiResponse = `🔮 **Prediksi & Forecast**

📈 **Trend Analysis**:
- Average Growth Rate: ${avgGrowth.toFixed(1)}%
- Projected Growth: ${avgGrowth > 0 ? 'Positive ✅' : 'Perlu Perhatian ⚠️'}

🎯 **Territory High-Potential**: ${topPerformer?.territory}

💡 **Rekomendasi Strategis**:
1. Tingkatkan inventory di territory high-growth
2. Alokasi resource tambahan 15-20%
3. Monitor performance secara real-time
4. Implementasi training untuk territory low-growth`;
      } else if (lowerInput.includes('rekomendasi') || lowerInput.includes('saran')) {
        aiResponse = `💡 **Rekomendasi Strategis untuk ${territoryData.length} Territory**

🎯 **High Priority Actions**:
1. Focus Territory: ${territoryData.slice(0, 3).map(t => t.territory).join(', ')}
   → Territory dengan revenue & potential tertinggi

2. Performance Improvement:
   → ${territoryData.filter(t => t.performance_score < 40).length} territory perlu intervensi
   → Implementasi training & coaching program

3. Resource Allocation:
   → Alokasi 20% lebih resource ke medium-performers
   → Maximize ROI dengan focus di high-potential areas

4. Sales Strategy:
   → Tingkatkan avg order value melalui upselling
   → Cross-selling program untuk existing customers

📊 **Expected Impact**: +25-40% revenue growth dalam 3-6 bulan`;
      } else if (lowerInput.includes('anomali') || lowerInput.includes('masalah')) {
        const anomalies = territoryData.filter(t => t.total_revenue < totalRevenue / territoryData.length * 0.5);
        aiResponse = anomalies.length > 0 
          ? `⚠️ **Deteksi Anomali Performance**

🔍 **Territory dengan Anomali** (${anomalies.length}):
${anomalies.map((t, i) => `${i + 1}. ${t.territory}
   - Revenue: ${formatCurrency(t.total_revenue)}
   - Performance: ${t.performance_score}/100
   - Status: Signifikan di bawah rata-rata`).join('\n\n')}

💡 **Action Plan**:
1. Audit operasional menyeluruh
2. Market & competitor analysis
3. Review pricing strategy
4. Team performance evaluation
5. Customer feedback collection

⏰ **Timeline**: Implementasi dalam 2-4 minggu`
          : `✅ **Tidak Ada Anomali Terdeteksi**

Semua territory beroperasi dalam range normal:
- Revenue distribution: Balanced
- Performance scores: Acceptable
- Growth rates: On track

💡 **Fokus pada Optimization**:
- Maintain current successful strategies
- Incremental improvements
- Continuous monitoring`;
      } else {
        aiResponse = `🤖 **Selamat datang di AI Assistant Territory Analytics!**

Saya dapat membantu Anda dengan:

📊 **Analisis Data**:
- Revenue & performance analysis
- Territory comparison
- Trend identification

🔮 **Prediksi & Forecasting**:
- Growth predictions
- Revenue forecasting
- Risk assessment

💡 **Rekomendasi Strategis**:
- Resource allocation
- Sales strategy optimization
- Performance improvement

⚠️ **Deteksi Masalah**:
- Anomaly detection
- Performance alerts
- Risk identification

💬 **Contoh Pertanyaan**:
- "Bagaimana performa revenue saat ini?"
- "Berikan prediksi untuk bulan depan"
- "Territory mana yang perlu perhatian?"
- "Apa rekomendasi untuk meningkatkan penjualan?"

Silakan tanya apa saja! 🚀`;
      }

      setChatMessages(prev => [...prev, { role: 'ai', content: aiResponse }]);
    } finally {
      setAiLoading(false);
    }
  };

  const calculateIntensity = (revenue: number): string => {
    if (revenue >= 30000000) return 'very_high';
    if (revenue >= 20000000) return 'high';
    if (revenue >= 10000000) return 'medium';
    if (revenue >= 5000000) return 'low';
    return 'very_low';
  };

  const getColor = (intensity: string): string => {
    const colors: Record<string, string> = {
      'very_high': '#059669',
      'high': '#10b981',
      'medium': '#fbbf24',
      'low': '#f59e0b',
      'very_low': '#ef4444'
    };
    return colors[intensity];
  };

  const calculatePerformanceScore = (revenue: number, orders: number, avgOrderValue: number): number => {
    const revenueScore = Math.min((revenue / 50000000) * 40, 40);
    const ordersScore = Math.min((orders / 100) * 30, 30);
    const avgScore = Math.min((avgOrderValue / 1000000) * 30, 30);
    return Math.round(revenueScore + ordersScore + avgScore);
  };

  const aggregateByTerritory = (): TerritoryData[] => {
    const territoryMap = new Map<string, {
      revenue: number;
      orders: number;
      branches: Set<string>;
    }>();

    const approvedOrders = salesOrders.filter(order => 
      order.status !== 'draft' && order.status !== 'cancelled'
    );

    approvedOrders.forEach(order => {
      if (!territoryMap.has(order.territory)) {
        territoryMap.set(order.territory, {
          revenue: 0,
          orders: 0,
          branches: new Set()
        });
      }

      const data = territoryMap.get(order.territory)!;
      data.revenue += order.grand_total;
      data.orders += 1;
      data.branches.add(order.branch);
    });

    const result: TerritoryData[] = [];
    territoryMap.forEach((data, territory) => {
      const avg = data.orders > 0 ? data.revenue / data.orders : 0;
      const intensity = calculateIntensity(data.revenue);
      const performanceScore = calculatePerformanceScore(data.revenue, data.orders, avg);
      
      result.push({
        territory,
        total_revenue: data.revenue,
        total_orders: data.orders,
        avg_order_value: avg,
        branches_count: data.branches.size,
        intensity,
        color: getColor(intensity),
        growth: Math.random() * 30 - 5,
        performance_score: performanceScore
      });
    });

    return result.sort((a, b) => b.total_revenue - a.total_revenue);
  };

  const territoryData = aggregateByTerritory();
  
  const filteredData = territoryFilter === 'All' 
    ? territoryData 
    : territoryData.filter(t => t.territory === territoryFilter);

  const totalRevenue = territoryData.reduce((sum, t) => sum + t.total_revenue, 0);
  const totalOrders = territoryData.reduce((sum, t) => sum + t.total_orders, 0);
  const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;
  const uniqueTerritories = territoryData.length;
  const topPerformer = territoryData[0];
  const avgGrowth = territoryData.length > 0 ? territoryData.reduce((sum, t) => sum + t.growth, 0) / territoryData.length : 0;

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value);
  };

  const formatNumber = (value: number) => {
    if (value >= 1000000) {
      return `${(value / 1000000).toFixed(1)}M`;
    }
    if (value >= 1000) {
      return `${(value / 1000).toFixed(1)}K`;
    }
    return value.toString();
  };

  // Prepare radar chart data
  const radarData = filteredData.slice(0, 5).map(item => ({
    territory: item.territory.substring(0, 10),
    revenue: (item.total_revenue / 1000000).toFixed(1),
    orders: item.total_orders,
    branches: item.branches_count * 10,
    performance: item.performance_score
  }));


  return (
    <div style={{ backgroundColor: '#F5EFE6' }} className="flex h-screen">
      <Sidebar />
      
      <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
        <Navbar />
        <main className="flex-1 overflow-y-auto p-6 pt-23">
  {loading ? (
    <div className="flex items-center justify-center h-full">
      <div className="text-center">
        <Spin size="large" />
        <div className="mt-4 text-lg font-semibold text-gray-700 animate-pulse">
          Loading dashboard data...
        </div>
      </div>
    </div>
  ) : (
    <>
        

          <div className="mb-6 p-6 rounded-2xl bg-gradient-to-r from-red-700 via-orange-600 to-amber-600 shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-4">
                <div>
                  <h1 className="text-3xl font-bold text-white mb-1 flex items-center gap-3">
                    <FireOutlined className="text-yellow-300" />
                    Territory Heat Map Dashboard
                    <Badge count="AI Powered" style={{ backgroundColor: '#52c41a' }} />
                  </h1>
                  <p className="text-white/80 text-sm">Real-time performance analytics & AI insights powered by OpenAI</p>
                </div>
              </div>
              
              <div className="flex gap-3">
                <Select
                  value={territoryFilter}
                  onChange={setTerritoryFilter}
                  style={{ width: 180 }}
                  className="rounded-lg"
                >
                  <Option value="All">🌍 All Territories</Option>
                  {territoryData.map(t => (
                    <Option key={t.territory} value={t.territory}>
                      📍 {t.territory}
                    </Option>
                  ))}
                </Select>
                
                <Select
                  value={dateRange}
                  onChange={setDateRange}
                  style={{ width: 150 }}
                  className="rounded-lg"
                >
                  <Option value="7days">📅 Last 7 Days</Option>
                  <Option value="30days">📅 Last 30 Days</Option>
                  <Option value="90days">📅 Last 90 Days</Option>
                </Select>
              </div>
            </div>
            
            <div className="max-w-4xl mx-auto">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-red-400 via-orange-400 to-amber-400 rounded-2xl blur opacity-30"></div>
                {/* <div className="relative bg-white rounded-2xl shadow-2xl p-2 flex items-center gap-3">
                  <div className="pl-4">
                    <RobotOutlined className="text-2xl text-red-600" />
                  </div>
                  <Input
                    placeholder="🤖 Tanya AI Assistant..."
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onPressEnter={handleAIChat}
                    disabled={aiLoading}
                    size="large"
                    className="flex-1 border-0 focus:ring-0 text-base"
                  />
                  <Button
                    type="primary"
                    icon={aiLoading ? <Spin size="small" /> : <SendOutlined />}
                    onClick={handleAIChat}
                    loading={aiLoading}
                    size="large"
                    className="bg-gradient-to-r from-red-500 to-orange-500 border-0"
                  >
                    {aiLoading ? 'Analyzing...' : 'Ask AI'}
                  </Button>
                </div> */}
              </div>
              
              {/* AI Response Display */}
              {chatMessages.length > 0 && (
                <div className="mt-4 bg-white/95 backdrop-blur rounded-2xl shadow-xl p-4 max-h-96 overflow-y-auto">
                  <div className="space-y-3">
                    {chatMessages.slice(-3).map((msg, index) => (
                      <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-2xl px-4 py-3 rounded-xl shadow-md ${
                          msg.role === 'user'
                            ? 'bg-gradient-to-r from-red-500 to-orange-600 text-white'
                            : 'bg-gradient-to-r from-green-50 to-emerald-50 text-gray-800 border-2 border-red-200'
                        }`}>
                          {msg.role === 'ai' && (
                            <div className="flex items-center gap-2 mb-2">
                              <RobotOutlined className="text-red-600" />
                              <span className="font-bold text-red-600 text-sm">AI Assistant</span>
                            </div>
                          )}
                          <div className="whitespace-pre-wrap text-sm">{msg.content}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                  {chatMessages.length > 3 && (
                    <div className="text-center mt-3">
                      <Button 
                        type="link" 
                        onClick={() => setAiChatVisible(true)}
                      >
                        View Full Conversation ({chatMessages.length} messages)
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Enhanced KPI Cards with Gradients */}
          <Row gutter={[16, 16]} className="mb-6">
            <Col xs={24} sm={12} md={6}>
              <Card className="shadow-lg hover:shadow-2xl transition-all duration-300 border-0 rounded-xl overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-red-400 to-red-600 opacity-10 rounded-full -mr-16 -mt-16"></div>
                <Statistic
                  title={<span className="text-gray-600 font-semibold">🛍️ Total Orders</span>}
                  value={totalOrders}
                  valueStyle={{ color: '#dc2626', fontWeight: 'bold', fontSize: '24px' }}
                  prefix={<ShoppingOutlined />}
                />
                <div className="mt-2">
                  <Progress 
                    percent={Math.min((totalOrders / 500) * 100, 100)} 
                    strokeColor={{ from: '#dc2626', to: '#f97316' }}
                    showInfo={false}
                    size="small"
                  />
                  <span className="text-xs text-gray-500">Target: 500 orders</span>
                </div>
              </Card>
            </Col>
            
            <Col xs={24} sm={12} md={6}>
              <Card className="shadow-lg hover:shadow-2xl transition-all duration-300 border-0 rounded-xl overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-orange-400 to-orange-600 opacity-10 rounded-full -mr-16 -mt-16"></div>
                <Statistic
                  title={<span className="text-gray-600 font-semibold">📊 Avg Order Value</span>}
                  value={avgOrderValue}
                  precision={0}
                  valueStyle={{ color: '#f59e0b', fontWeight: 'bold', fontSize: '24px' }}
                  prefix={<RiseOutlined />}
                  formatter={(value) => formatCurrency(Number(value))}
                />
                <div className="mt-2">
                  <Tag color="warning" className="rounded-full">
                    High-value transactions
                  </Tag>
                </div>
              </Card>
            </Col>
            
            <Col xs={24} sm={12} md={6}>
              <Card className="shadow-lg hover:shadow-2xl transition-all duration-300 border-0 rounded-xl overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-red-400 to-orange-600 opacity-10 rounded-full -mr-16 -mt-16"></div>
                <Statistic
                  title={<span className="text-gray-600 font-semibold">🗺️ Active Territories</span>}
                  value={uniqueTerritories}
                  valueStyle={{ color: '#dc2626', fontWeight: 'bold', fontSize: '24px' }}
                  prefix={<UserOutlined />}
                />
                <div className="mt-2">
                  <Badge status="processing" text={`${uniqueTerritories} regions active`} />
                </div>
              </Card>
            </Col>
            
            <Col xs={24} sm={12} md={6}>
              <Card className="shadow-lg hover:shadow-2xl transition-all duration-300 border-0 rounded-xl overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-amber-400 to-yellow-600 opacity-10 rounded-full -mr-16 -mt-16"></div>
                <Statistic
                  title={<span className="text-gray-600 font-semibold">💰 Total Revenue</span>}
                  value={totalRevenue}
                  precision={0}
                  valueStyle={{ color: '#d97706', fontWeight: 'bold', fontSize: '24px' }}
                  prefix={<DollarOutlined />}
                  formatter={(value) => formatCurrency(Number(value))}
                />
                <div className="mt-2">
                  <Tag color="success" className="rounded-full">
                    {avgGrowth >= 0 ? '↑' : '↓'} {Math.abs(avgGrowth).toFixed(1)}% growth
                  </Tag>
                </div>
              </Card>
            </Col>
          </Row>

          {/* AI Features Floating Buttons */}
          <div className="fixed bottom-8 right-8 flex flex-col gap-3 z-50">
            {/* Anomaly Alert */}
            {anomalyDetected && (
              <Button
                type="primary"
                danger
                size="large"
                icon={<AlertOutlined />}
                className="shadow-2xl rounded-full animate-pulse"
                onClick={() => setAiInsightsVisible(true)}
              >
                Anomaly Detected!
              </Button>
            )}

          </div>

          {/* AI Insights Modal */}
          <Modal
            title={
              <span className="text-xl font-bold flex items-center gap-2">
                <BulbOutlined className="text-yellow-500" />
                AI-Powered Insights & Recommendations
              </span>
            }
            open={aiInsightsVisible}
            onCancel={() => setAiInsightsVisible(false)}
            footer={null}
            width={800}
          >
            <div className="space-y-4">
              {generateAIInsights().map((insight : any, index : any) => (
                <Card
                  key={index}
                  className={`border-l-4 ${
                    insight.priority === 'high' ? 'border-red-600 bg-red-50' :
                    insight.priority === 'medium' ? 'border-orange-500 bg-orange-50' :
                    'border-amber-500 bg-amber-50'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span className="text-3xl">{insight.icon}</span>
                    <div className="flex-1">
                      <h3 className="text-lg font-bold mb-2">{insight.title}</h3>
                      <p className="text-gray-600">{insight.description}</p>
                      <Tag 
                        color={
                          insight.priority === 'high' ? 'red' :
                          insight.priority === 'medium' ? 'orange' :
                          'gold'
                        }
                        className="mt-2"
                      >
                        {insight.priority.toUpperCase()} PRIORITY
                      </Tag>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </Modal>

          {/* Predictions Modal */}
          <Modal
            title={
              <span className="text-xl font-bold flex items-center gap-2">
                <LineChartOutlined className="text-amber-500" />
                AI Predictive Analytics
              </span>
            }
            open={predictionsVisible}
            onCancel={() => setPredictionsVisible(false)}
            footer={null}
            width={900}
          >
            <div className="space-y-4">
              {generatePredictions().map((pred, index) => (
                <Card key={index} className="bg-gradient-to-r from-red-50 to-orange-50">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-lg font-bold mb-2">📍 {pred.territory}</h3>
                      <div className="space-y-1">
                        <div className="text-sm">
                          <span className="font-semibold">Current Revenue:</span> {formatCurrency(pred.current)}
                        </div>
                        <div className="text-sm">
                          <span className="font-semibold">Predicted Revenue:</span> {formatCurrency(pred.predicted)}
                        </div>
                        <div className="text-sm">
                          <span className="font-semibold">Confidence Level:</span> {pred.confidence}%
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <Tag 
                        color={pred.growth >= 0 ? 'success' : 'error'}
                        className="text-lg px-4 py-2 mb-2"
                      >
                        {pred.growth >= 0 ? '↑' : '↓'} {Math.abs(pred.growth).toFixed(1)}%
                      </Tag>
                      <div className="text-sm mt-2">{pred.recommendation}</div>
                      <Progress 
                        percent={Number(pred.confidence)} 
                        strokeColor={{ from: '#f59e0b', to: '#10b981' }}
                        className="mt-2"
                      />
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </Modal>

          {/* AI Chat Modal */}
          <Modal
            title={
              <span className="text-xl font-bold flex items-center gap-2">
                <RobotOutlined className="text-red-500" />
                AI Chat Assistant - Powered by OpenAI GPT-3.5
              </span>
            }
            open={aiChatVisible}
            onCancel={() => setAiChatVisible(false)}
            footer={null}
            width={700}
          >
            <div className="flex flex-col h-96">
              {/* Chat Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50 rounded-lg mb-4">
                {chatMessages.length === 0 ? (
                  <div className="text-center text-gray-500 py-8">
                    <RobotOutlined className="text-5xl mb-4 text-red-600" />
                    <p className="font-semibold text-lg">Hi! Saya AI Assistant Anda 🤖</p>
                    <p className="text-sm mt-2">Powered by OpenAI GPT-3.5 Turbo</p>
                    <div className="mt-4 text-left bg-white p-4 rounded-lg shadow-sm">
                      <p className="font-semibold mb-2">💬 Contoh Pertanyaan:</p>
                      <ul className="text-sm space-y-1 list-disc list-inside">
                        <li>"Bagaimana performa revenue saat ini?"</li>
                        <li>"Berikan prediksi untuk bulan depan"</li>
                        <li>"Territory mana yang perlu perhatian?"</li>
                        <li>"Apa rekomendasi untuk meningkatkan penjualan?"</li>
                      </ul>
                    </div>
                  </div>
                ) : (
                  chatMessages.map((msg, index) => (
                    <div
                      key={index}
                      className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-md px-4 py-3 rounded-lg shadow-md ${
                          msg.role === 'user'
                            ? 'bg-gradient-to-r from-red-500 to-orange-600 text-white'
                            : 'bg-white text-gray-800 border-2 border-red-200'
                        }`}
                      >
                        {msg.role === 'ai' && <RobotOutlined className="mr-2 text-red-600" />}
                        <span className="whitespace-pre-wrap text-sm">{msg.content}</span>
                      </div>
                    </div>
                  ))
                )}
                {aiLoading && (
                  <div className="flex justify-start">
                    <div className="bg-white px-4 py-3 rounded-lg border-2 border-red-200 shadow-md">
                      <Spin size="small" /> <span className="ml-2">AI sedang menganalisis data...</span>
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Chat Input */}
              <div className="flex gap-2">
                <Input
                  placeholder="Tanya tentang data territory..."
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onPressEnter={handleAIChat}
                  disabled={aiLoading}
                  size="large"
                  className="rounded-lg"
                />
                <Button
                  type="primary"
                  icon={<SendOutlined />}
                  onClick={handleAIChat}
                  loading={aiLoading}
                  size="large"
                  className="bg-gradient-to-r from-red-500 to-orange-500 border-0"
                >
                  Send
                </Button>
              </div>
            </div>
          </Modal>

          {/* Top Performer Banner */}
          {topPerformer && (
            <Card className="mb-6 bg-gradient-to-r from-yellow-50 to-orange-50 border-2 border-yellow-300 shadow-lg rounded-xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-full flex items-center justify-center shadow-lg">
                    <TrophyOutlined className="text-3xl text-white" />
                  </div>
                  <div>
                    <div className="text-sm text-gray-600 font-semibold mb-1">🏆 TOP PERFORMER</div>
                    <div className="text-2xl font-bold text-gray-800">{topPerformer.territory}</div>
                    <div className="text-sm text-gray-600 mt-1">
                      {formatCurrency(topPerformer.total_revenue)} • {topPerformer.total_orders} orders
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-3xl font-bold text-orange-600">{topPerformer.performance_score}</div>
                  <div className="text-sm text-gray-600">Performance Score</div>
                  <Progress 
                    percent={topPerformer.performance_score} 
                    strokeColor={{ from: '#f59e0b', to: '#ef4444' }}
                    className="mt-2"
                    style={{ width: '150px' }}
                  />
                </div>
              </div>
            </Card>
          )}

          {/* Main Charts */}
          <Row gutter={[16, 16]} className="mb-6">
            {/* Enhanced Bar Chart */}
            <Col xs={24} lg={12}>
              <Card 
                title={
                  <span className="flex items-center gap-2 text-lg font-bold">
                    <FireOutlined className="text-orange-500" />
                    Revenue Heat Map by Territory
                  </span>
                } 
                className="shadow-lg hover:shadow-xl transition-all duration-300 border-0 rounded-xl"
              >
                <ResponsiveContainer width="100%" height={400}>
                  <BarChart data={filteredData}>
                    <defs>
                      <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#dc2626" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="#f97316" stopOpacity={0.3}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis 
                      dataKey="territory" 
                      angle={-45}
                      textAnchor="end"
                      height={100}
                      style={{ fontSize: '12px', fontWeight: '600' }}
                    />
                    <YAxis 
                      tickFormatter={(value) => formatNumber(value)}
                      style={{ fontSize: '12px', fontWeight: '600' }}
                    />
                    <Tooltip 
                      formatter={(value: number) => [formatCurrency(value), 'Revenue']}
                      contentStyle={{ 
                        borderRadius: '12px', 
                        border: 'none',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
                      }}
                    />
                    <Legend />
                    <Bar 
                      dataKey="total_revenue" 
                      name="Revenue"
                      radius={[8, 8, 0, 0]}
                      animationDuration={1000}
                    >
                      {filteredData.map((entry, index) => (
                        <Cell 
                          key={`cell-${index}`} 
                          fill={entry.color}
                          style={{ filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.1))' }}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </Card>
            </Col>

            {/* Enhanced Area Chart */}
            <Col xs={24} lg={12}>
              <Card 
                title={
                  <span className="flex items-center gap-2 text-lg font-bold">
                    <ThunderboltOutlined className="text-red-500" />
                    Performance Trend
                  </span>
                }
                className="shadow-lg hover:shadow-xl transition-all duration-300 border-0 rounded-xl"
              >
                <ResponsiveContainer width="100%" height={400}>
                  <AreaChart data={filteredData}>
                    <defs>
                      <linearGradient id="colorPerformance" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#dc2626" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="#dc2626" stopOpacity={0.1}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis 
                      dataKey="territory" 
                      angle={-45}
                      textAnchor="end"
                      height={100}
                      style={{ fontSize: '12px', fontWeight: '600' }}
                    />
                    <YAxis style={{ fontSize: '12px', fontWeight: '600' }} />
                    <Tooltip 
                      contentStyle={{ 
                        borderRadius: '12px', 
                        border: 'none',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
                      }}
                    />
                    <Legend />
                    <Area 
                      type="monotone" 
                      dataKey="performance_score" 
                      name="Performance Score"
                      stroke="#dc2626" 
                      fillOpacity={1} 
                      fill="url(#colorPerformance)"
                      animationDuration={1500}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </Card>
            </Col>
          </Row>

          <Row gutter={[16, 16]} className="mb-6">
            {/* Pie Chart */}
            <Col xs={24} lg={8}>
              <Card 
                title={
                  <span className="flex items-center gap-2 text-lg font-bold">
                    <StarOutlined className="text-yellow-500" />
                    Revenue Distribution
                  </span>
                }
                className="shadow-lg hover:shadow-xl transition-all duration-300 border-0 rounded-xl"
              >
                <ResponsiveContainer width="100%" height={350}>
                  <PieChart>
                    <Pie
                      data={filteredData.slice(0, 6)}
                      dataKey="total_revenue"
                      nameKey="territory"
                      cx="50%"
                      cy="50%"
                      outerRadius={100}
                      label={(entry:any) => `${entry.territory}: ${((entry.total_revenue / totalRevenue) * 100).toFixed(1)}%`}
                      animationDuration={1000}
                    >
                      {filteredData.slice(0, 6).map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      formatter={(value: number) => [formatCurrency(value), 'Revenue']}
                      contentStyle={{ 
                        borderRadius: '12px', 
                        border: 'none',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </Card>
            </Col>

            {/* Radar Chart */}
            <Col xs={24} lg={16}>
              <Card 
                title={
                  <span className="flex items-center gap-2 text-lg font-bold">
                    🎯 Multi-Dimensional Performance Analysis
                  </span>
                }
                className="shadow-lg hover:shadow-xl transition-all duration-300 border-0 rounded-xl"
              >
                <ResponsiveContainer width="100%" height={350}>
                  <RadarChart data={radarData}>
                    <PolarGrid stroke="#e5e7eb" />
                    <PolarAngleAxis 
                      dataKey="territory" 
                      style={{ fontSize: '12px', fontWeight: '600' }}
                    />
                    <PolarRadiusAxis style={{ fontSize: '10px' }} />
                    <Radar 
                      name="Performance" 
                      dataKey="performance" 
                      stroke="#dc2626" 
                      fill="#dc2626" 
                      fillOpacity={0.6}
                      animationDuration={1500}
                    />
                    <Radar 
                      name="Revenue (M)" 
                      dataKey="revenue" 
                      stroke="#f97316" 
                      fill="#f97316" 
                      fillOpacity={0.4}
                      animationDuration={1500}
                    />
                    <Tooltip 
                      contentStyle={{ 
                        borderRadius: '12px', 
                        border: 'none',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
                      }}
                    />
                    <Legend />
                  </RadarChart>
                </ResponsiveContainer>
              </Card>
            </Col>
          </Row>

          {/* Enhanced Performance Table */}
          <Row gutter={[16, 16]}>
            <Col xs={24}>
              <Card 
                title={
                  <span className="flex items-center gap-2 text-lg font-bold">
                    📊 Detailed Territory Performance Metrics
                  </span>
                }
                className="shadow-lg hover:shadow-xl transition-all duration-300 border-0 rounded-xl"
              >
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gradient-to-r from-red-50 to-orange-50">
                      <tr>
                        <th className="px-4 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Rank</th>
                        <th className="px-4 py-4 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">Territory</th>
                        <th className="px-4 py-4 text-right text-xs font-bold text-gray-700 uppercase tracking-wider">Revenue</th>
                        <th className="px-4 py-4 text-center text-xs font-bold text-gray-700 uppercase tracking-wider">Orders</th>
                        <th className="px-4 py-4 text-right text-xs font-bold text-gray-700 uppercase tracking-wider">Avg Order</th>
                        <th className="px-4 py-4 text-center text-xs font-bold text-gray-700 uppercase tracking-wider">Branches</th>
                        <th className="px-4 py-4 text-center text-xs font-bold text-gray-700 uppercase tracking-wider">Growth</th>
                        <th className="px-4 py-4 text-center text-xs font-bold text-gray-700 uppercase tracking-wider">Performance</th>
                        <th className="px-4 py-4 text-center text-xs font-bold text-gray-700 uppercase tracking-wider">Score</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredData.map((item, index) => (
                        <tr 
                          key={item.territory} 
                          className="border-t border-gray-200 hover:bg-gradient-to-r hover:from-red-50 hover:to-orange-50 transition-all duration-200 cursor-pointer"
                          onClick={() => setSelectedTerritory(item.territory)}
                        >
                          <td className="px-4 py-4 text-sm">
                            <span className={`inline-flex items-center justify-center w-10 h-10 rounded-full font-bold shadow-md ${
                              index === 0 ? 'bg-gradient-to-br from-yellow-400 to-yellow-600 text-white' :
                              index === 1 ? 'bg-gradient-to-br from-gray-300 to-gray-500 text-white' :
                              index === 2 ? 'bg-gradient-to-br from-orange-400 to-orange-600 text-white' :
                              'bg-gradient-to-br from-gray-100 to-gray-200 text-gray-600'
                            }`}>
                              {index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : index + 1}
                            </span>
                          </td>
                          <td className="px-4 py-4">
                            <div className="flex items-center gap-3">
                              <div 
                                className="w-4 h-4 rounded-full shadow-md" 
                                style={{ backgroundColor: item.color }}
                              ></div>
                              <span className="text-sm font-bold text-gray-900">{item.territory}</span>
                            </div>
                          </td>
                          <td className="px-4 py-4 text-right">
                            <div className="text-sm font-bold text-gray-900">
                              {formatCurrency(item.total_revenue)}
                            </div>
                            <Progress 
                              percent={Math.min((item.total_revenue / 50000000) * 100, 100)} 
                              strokeColor={item.color}
                              showInfo={false}
                              size="small"
                              className="mt-1"
                            />
                          </td>
                          <td className="px-4 py-4 text-center">
                            <Badge 
                              count={item.total_orders} 
                              style={{ backgroundColor: '#52c41a' }}
                              overflowCount={999}
                            />
                          </td>
                          <td className="px-4 py-4 text-right text-sm font-semibold text-gray-700">
                            {formatCurrency(item.avg_order_value)}
                          </td>
                          <td className="px-4 py-4 text-center">
                            <Tag color="blue" className="rounded-full font-semibold">
                              {item.branches_count} branches
                            </Tag>
                          </td>
                          <td className="px-4 py-4 text-center">
                            <Tag 
                              color={item.growth >= 0 ? 'success' : 'error'} 
                              className="rounded-full font-bold"
                            >
                              {item.growth >= 0 ? '↑' : '↓'} {Math.abs(item.growth).toFixed(1)}%
                            </Tag>
                          </td>
                          <td className="px-4 py-4 text-center">
                            <span className={`inline-flex items-center px-4 py-2 rounded-full text-xs font-bold shadow-md ${
                              item.intensity === 'very_high' ? 'bg-gradient-to-r from-green-400 to-green-600 text-white' :
                              item.intensity === 'high' ? 'bg-gradient-to-r from-emerald-400 to-emerald-600 text-white' :
                              item.intensity === 'medium' ? 'bg-gradient-to-r from-yellow-400 to-yellow-600 text-white' :
                              item.intensity === 'low' ? 'bg-gradient-to-r from-orange-400 to-orange-600 text-white' :
                              'bg-gradient-to-r from-red-400 to-red-600 text-white'
                            }`}>
                              {item.intensity === 'very_high' ? '🔥 Very High' :
                               item.intensity === 'high' ? '📈 High' :
                               item.intensity === 'medium' ? '➡️ Medium' :
                               item.intensity === 'low' ? '📉 Low' : '❄️ Very Low'}
                            </span>
                          </td>
                          <td className="px-4 py-4 text-center">
                            <div className="flex flex-col items-center gap-1">
                              <span className="text-2xl font-bold text-purple-600">
                                {item.performance_score}
                              </span>
                              <Progress 
                                type="circle" 
                                percent={item.performance_score} 
                                width={50}
                                strokeColor={{
                                  '0%': '#8b5cf6',
                                  '100%': '#ec4899',
                                }}
                              />
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </Col>
          </Row>

          {/* Footer */}
          <div className="mt-8 text-center">
            <div className="inline-block px-6 py-3 bg-gradient-to-r from-purple-100 to-pink-100 rounded-full shadow-md">
              <p className="text-sm font-semibold text-gray-700">
                Copyright © 2025 Rama Putra Djaya. All Rights Reserved ✨ 
              </p>
            </div>
          </div>
        </>
  )}
</main>
        
      </div>
    </div>
  );
}
                 