import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { dashboardAPI } from '../lib/api';
import { formatNumber, formatCurrency } from '../lib/utils';
import { 
    Package, 
    Printer, 
    Factory, 
    Truck, 
    ShoppingCart,
    TrendingUp,
    AlertCircle,
    Loader2
} from 'lucide-react';
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell
} from 'recharts';

const CHART_COLORS = ['#ea580c', '#22c55e', '#0ea5e9', '#eab308', '#8b5cf6'];

const StatCard = ({ title, value, subtitle, icon: Icon, trend, color = 'primary' }) => (
    <Card className="industrial-card" data-testid={`stat-${title.toLowerCase().replace(/\s+/g, '-')}`}>
        <CardContent className="p-6">
            <div className="flex items-start justify-between">
                <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-2">
                        {title}
                    </p>
                    <p className="font-display text-3xl font-bold tracking-tight">
                        {value}
                    </p>
                    {subtitle && (
                        <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>
                    )}
                </div>
                <div className={`p-3 rounded-sm bg-${color}/10 border border-${color}/20`}>
                    <Icon className={`w-6 h-6 text-${color}`} />
                </div>
            </div>
            {trend && (
                <div className="flex items-center gap-1 mt-4 text-sm text-success">
                    <TrendingUp className="w-4 h-4" />
                    <span>{trend}</span>
                </div>
            )}
        </CardContent>
    </Card>
);

const Dashboard = () => {
    const [stats, setStats] = useState(null);
    const [stockByBrand, setStockByBrand] = useState([]);
    const [printingStock, setPrintingStock] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        fetchDashboardData();
    }, []);

    const fetchDashboardData = async () => {
        try {
            setLoading(true);
            const [statsRes, stockRes, printingRes] = await Promise.all([
                dashboardAPI.getStats(),
                dashboardAPI.getStockByBrand(),
                dashboardAPI.getPrintingStock()
            ]);
            setStats(statsRes.data);
            setStockByBrand(stockRes.data);
            setPrintingStock(printingRes.data);
        } catch (err) {
            setError('Failed to load dashboard data');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64" data-testid="dashboard-loading">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
        );
    }

    if (error) {
        return (
            <div className="flex items-center justify-center h-64 text-destructive" data-testid="dashboard-error">
                <AlertCircle className="w-6 h-6 mr-2" />
                {error}
            </div>
        );
    }

    // Prepare chart data
    const topStockData = stockByBrand
        .sort((a, b) => b.available - a.available)
        .slice(0, 8)
        .map(item => ({
            name: `${item.brand_name.slice(0, 12)}...`,
            fullName: `${item.brand_name} (${item.size_name})`,
            stock: item.available,
            produced: item.produced,
            dispatched: item.dispatched
        }));

    const printingChartData = printingStock
        .sort((a, b) => b.total_bodies - a.total_bodies)
        .slice(0, 8)
        .map(item => ({
            name: `${item.brand_name.slice(0, 12)}...`,
            fullName: `${item.brand_name} (${item.size_name})`,
            bodies: item.total_bodies
        }));

    const pieData = [
        { name: 'Produced', value: stats?.finished_goods?.total_produced || 0 },
        { name: 'Dispatched', value: stats?.dispatch?.total_dispatched || 0 },
        { name: 'Available', value: stats?.finished_goods?.available_stock || 0 }
    ];

    return (
        <div className="space-y-6 animate-fade-in" data-testid="dashboard-page">
            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard
                    title="Printing Stock"
                    value={formatNumber(stats?.printing_coating?.total_bodies || 0)}
                    subtitle={`${stats?.printing_coating?.completed_jobs || 0} jobs completed`}
                    icon={Printer}
                    color="primary"
                />
                <StatCard
                    title="Finished Goods"
                    value={formatNumber(stats?.finished_goods?.available_stock || 0)}
                    subtitle={`${formatNumber(stats?.finished_goods?.total_produced || 0)} total produced`}
                    icon={Package}
                    color="success"
                />
                <StatCard
                    title="Pending Orders"
                    value={formatNumber(stats?.dispatch?.pending_orders || 0)}
                    subtitle={`${formatNumber(stats?.dispatch?.total_dispatched || 0)} dispatched`}
                    icon={Truck}
                    color="warning"
                />
                <StatCard
                    title="Purchase Value"
                    value={formatCurrency(stats?.purchase?.total_value || 0)}
                    subtitle={`${stats?.purchase?.total_items || 0} items purchased`}
                    icon={ShoppingCart}
                    color="info"
                />
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Finished Goods Stock Chart */}
                <Card className="industrial-card" data-testid="finished-goods-chart">
                    <CardHeader>
                        <CardTitle className="font-display text-xl font-bold tracking-tight uppercase flex items-center gap-2">
                            <Factory className="w-5 h-5 text-primary" />
                            Finished Goods Stock
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {topStockData.length > 0 ? (
                            <ResponsiveContainer width="100%" height={300}>
                                <BarChart data={topStockData} layout="vertical">
                                    <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                                    <XAxis type="number" stroke="#a1a1aa" fontSize={12} />
                                    <YAxis 
                                        type="category" 
                                        dataKey="name" 
                                        stroke="#a1a1aa" 
                                        fontSize={11}
                                        width={100}
                                    />
                                    <Tooltip 
                                        contentStyle={{ 
                                            backgroundColor: '#18181b', 
                                            border: '1px solid #27272a',
                                            borderRadius: '2px'
                                        }}
                                        labelFormatter={(label, payload) => payload[0]?.payload?.fullName || label}
                                    />
                                    <Bar dataKey="stock" fill="#22c55e" radius={[0, 2, 2, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                                No production data available
                            </div>
                        )}
                    </CardContent>
                </Card>

                {/* Printing/Coating Stock Chart */}
                <Card className="industrial-card" data-testid="printing-stock-chart">
                    <CardHeader>
                        <CardTitle className="font-display text-xl font-bold tracking-tight uppercase flex items-center gap-2">
                            <Printer className="w-5 h-5 text-primary" />
                            Printing/Coating Bodies
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {printingChartData.length > 0 ? (
                            <ResponsiveContainer width="100%" height={300}>
                                <BarChart data={printingChartData} layout="vertical">
                                    <CartesianGrid strokeDasharray="3 3" stroke="#27272a" />
                                    <XAxis type="number" stroke="#a1a1aa" fontSize={12} />
                                    <YAxis 
                                        type="category" 
                                        dataKey="name" 
                                        stroke="#a1a1aa" 
                                        fontSize={11}
                                        width={100}
                                    />
                                    <Tooltip 
                                        contentStyle={{ 
                                            backgroundColor: '#18181b', 
                                            border: '1px solid #27272a',
                                            borderRadius: '2px'
                                        }}
                                        labelFormatter={(label, payload) => payload[0]?.payload?.fullName || label}
                                    />
                                    <Bar dataKey="bodies" fill="#ea580c" radius={[0, 2, 2, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                                No printing data available
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Overview Pie Chart */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <Card className="industrial-card" data-testid="overview-pie-chart">
                    <CardHeader>
                        <CardTitle className="font-display text-xl font-bold tracking-tight uppercase">
                            Production Overview
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <ResponsiveContainer width="100%" height={250}>
                            <PieChart>
                                <Pie
                                    data={pieData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={80}
                                    paddingAngle={2}
                                    dataKey="value"
                                >
                                    {pieData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip 
                                    contentStyle={{ 
                                        backgroundColor: '#18181b', 
                                        border: '1px solid #27272a',
                                        borderRadius: '2px'
                                    }}
                                />
                            </PieChart>
                        </ResponsiveContainer>
                        <div className="flex justify-center gap-6 mt-4">
                            {pieData.map((entry, index) => (
                                <div key={entry.name} className="flex items-center gap-2">
                                    <div 
                                        className="w-3 h-3 rounded-sm" 
                                        style={{ backgroundColor: CHART_COLORS[index] }}
                                    />
                                    <span className="text-xs text-muted-foreground uppercase tracking-wider">
                                        {entry.name}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>

                {/* Quick Stats */}
                <Card className="industrial-card lg:col-span-2" data-testid="quick-stats">
                    <CardHeader>
                        <CardTitle className="font-display text-xl font-bold tracking-tight uppercase">
                            Quick Stats
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="p-4 bg-secondary/50 rounded-sm border border-border">
                                <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                                    Raw Material Used
                                </p>
                                <p className="font-display text-2xl font-bold mt-1">
                                    {formatNumber(stats?.printing_coating?.raw_material_used || 0)} kg
                                </p>
                            </div>
                            <div className="p-4 bg-secondary/50 rounded-sm border border-border">
                                <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                                    Pending Jobs
                                </p>
                                <p className="font-display text-2xl font-bold mt-1">
                                    {formatNumber(stats?.printing_coating?.pending_jobs || 0)}
                                </p>
                            </div>
                            <div className="p-4 bg-secondary/50 rounded-sm border border-border">
                                <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                                    Total Produced
                                </p>
                                <p className="font-display text-2xl font-bold mt-1">
                                    {formatNumber(stats?.finished_goods?.total_produced || 0)}
                                </p>
                            </div>
                            <div className="p-4 bg-secondary/50 rounded-sm border border-border">
                                <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                                    Total Dispatched
                                </p>
                                <p className="font-display text-2xl font-bold mt-1">
                                    {formatNumber(stats?.dispatch?.total_dispatched || 0)}
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};

export default Dashboard;
