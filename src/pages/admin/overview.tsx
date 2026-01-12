/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { useEffect, useState, useMemo } from 'react';
import { Spinner, Chip } from '@nextui-org/react';
import { Icon } from '@iconify/react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
} from 'recharts';
import { fetchOrders, Order } from '@/lib/db/orders';
import { fetchAllProducts } from '@/lib/db/products';
import { fetchCategories, Category } from '@/lib/db/categories';
import { Product } from '@/utils/types/product';
import { getCurrencySymbol, parseToMoney } from '@/utils/helper';

type DateRange = '7d' | '30d' | '90d' | '365d' | 'all';

const DATE_RANGES = [
  { key: '7d', label: 'Last 7 Days' },
  { key: '30d', label: 'Last 30 Days' },
  { key: '90d', label: 'Last 90 Days' },
  { key: '365d', label: 'Last Year' },
  { key: 'all', label: 'All Time' },
];

const STATUS_COLORS: Record<string, string> = {
  pending: '#f5a524',
  delivered: '#17c964',
  returned: '#9353d3',
  cancelled: '#f31260',
  lost: '#71717a',
};

const CHART_COLORS = [
  '#f5a524',
  '#17c964',
  '#006fee',
  '#9353d3',
  '#f31260',
  '#71717a',
];

export default function AdminOverview() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState<DateRange>('30d');

  useEffect(() => {
    const loadData = async () => {
      try {
        const [ordersData, productsData, categoriesData] = await Promise.all([
          fetchOrders(),
          fetchAllProducts(),
          fetchCategories(),
        ]);
        setOrders(ordersData);
        setProducts(productsData);
        setCategories(categoriesData);
      } catch (err) {
        console.error('Failed to load dashboard data', err);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  // Filter orders by date range
  const filteredOrders = useMemo(() => {
    if (dateRange === 'all') return orders;

    const now = new Date();
    const days = parseInt(dateRange);
    const startDate = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

    return orders.filter((order) => new Date(order.created_at) >= startDate);
  }, [orders, dateRange]);

  // Calculate stats
  const stats = useMemo(() => {
    const totalRevenue = filteredOrders
      .filter((o) => o.status === 'delivered')
      .reduce((sum, o) => sum + o.total, 0);

    const totalOrders = filteredOrders.length;
    const pendingOrders = filteredOrders.filter(
      (o) => o.status === 'pending',
    ).length;
    const deliveredOrders = filteredOrders.filter(
      (o) => o.status === 'delivered',
    ).length;

    const inStockProducts = products.filter((p) => p.in_stock).length;
    const outOfStockProducts = products.filter((p) => !p.in_stock).length;

    return {
      totalRevenue,
      totalOrders,
      pendingOrders,
      deliveredOrders,
      totalProducts: products.length,
      inStockProducts,
      outOfStockProducts,
      totalCategories: categories.length,
    };
  }, [filteredOrders, products, categories]);

  // Sales chart data (grouped by day)
  const salesChartData = useMemo(() => {
    const deliveredOrders = filteredOrders.filter(
      (o) => o.status === 'delivered',
    );

    const groupedByDate: Record<string, number> = {};

    deliveredOrders.forEach((order) => {
      const date = new Date(order.created_at).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      });
      groupedByDate[date] = (groupedByDate[date] || 0) + order.total;
    });

    return Object.entries(groupedByDate)
      .map(([date, total]) => ({ date, total }))
      .slice(-30); // Last 30 data points max
  }, [filteredOrders]);

  // Order status distribution
  const orderStatusData = useMemo(() => {
    const statusCounts: Record<string, number> = {};

    filteredOrders.forEach((order) => {
      const status = order.status || 'pending';
      statusCounts[status] = (statusCounts[status] || 0) + 1;
    });

    return Object.entries(statusCounts).map(([name, value]) => ({
      name: name.charAt(0).toUpperCase() + name.slice(1),
      value,
      color: STATUS_COLORS[name] || '#71717a',
    }));
  }, [filteredOrders]);

  // Products by category
  const categoryData = useMemo(() => {
    const categoryCounts: Record<string, number> = {};

    products.forEach((product) => {
      const category = product.category || 'Uncategorized';
      categoryCounts[category] = (categoryCounts[category] || 0) + 1;
    });

    return Object.entries(categoryCounts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [products]);

  // Inventory status data
  const inventoryData = useMemo(() => {
    return [
      { name: 'In Stock', value: stats.inStockProducts, color: '#17c964' },
      {
        name: 'Out of Stock',
        value: stats.outOfStockProducts,
        color: '#f31260',
      },
    ];
  }, [stats]);

  // Recent orders
  const recentOrders = useMemo(() => {
    return filteredOrders.slice(0, 5);
  }, [filteredOrders]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center flex-col gap-3 justify-center">
        <Spinner size="lg" color="warning" />
        <p className="text-gray-600 font-medium">Loading dashboard...</p>
      </div>
    );
  }

  // Stat Card Component
  const StatCard = ({
    icon,
    label,
    value,
    subValue,
    gradient,
  }: {
    icon: string;
    label: string;
    value: string | number;
    subValue?: string;
    gradient: string;
  }) => (
    <div
      className="relative overflow-hidden rounded-2xl p-5 md:p-6 text-white shadow-lg transition-transform hover:scale-[1.02] hover:shadow-xl"
      style={{
        background: gradient,
      }}
    >
      {/* Background Pattern */}
      <div className="absolute top-0 right-0 -mt-4 -mr-4 w-24 h-24 md:w-32 md:h-32 opacity-20">
        <Icon icon={icon} className="w-full h-full" />
      </div>

      {/* Content */}
      <div className="relative z-10">
        <div
          className="w-11 h-11 md:w-14 md:h-14 rounded-2xl flex items-center justify-center mb-4"
          style={{ backgroundColor: 'rgba(255,255,255,0.2)' }}
        >
          <Icon icon={icon} className="text-2xl md:text-3xl text-white" />
        </div>

        <p className="text-white/80 text-xs md:text-sm font-medium uppercase tracking-wider">
          {label}
        </p>
        <p className="text-2xl md:text-3xl lg:text-4xl font-bold mt-1 tracking-tight">
          {value}
        </p>
        {subValue && (
          <div className="flex items-center gap-1.5 mt-2">
            <div className="w-1.5 h-1.5 rounded-full bg-white/60" />
            <p className="text-xs md:text-sm text-white/70">{subValue}</p>
          </div>
        )}
      </div>

      {/* Decorative circles */}
      <div
        className="absolute -bottom-6 -left-6 w-20 h-20 rounded-full opacity-10"
        style={{ backgroundColor: 'white' }}
      />
      <div
        className="absolute -bottom-3 -left-3 w-12 h-12 rounded-full opacity-10"
        style={{ backgroundColor: 'white' }}
      />
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl md:text-2xl font-bold text-gray-900">
            Dashboard Overview
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            Welcome back! Here's what's happening with your store.
          </p>
        </div>
        {/* Expanded date filter tabs - Desktop */}
        <div className="hidden md:flex items-center gap-1 bg-gray-100 p-1 rounded-xl">
          {DATE_RANGES.map((range) => (
            <button
              key={range.key}
              onClick={() => setDateRange(range.key as DateRange)}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-all duration-200 ${
                dateRange === range.key
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              }`}
            >
              {range.label}
            </button>
          ))}
        </div>

        {/* Scrollable date filter tabs - Mobile */}
        <div className="flex md:hidden w-full overflow-x-auto scrollbar-hide">
          <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-xl min-w-max">
            {DATE_RANGES.map((range) => (
              <button
                key={range.key}
                onClick={() => setDateRange(range.key as DateRange)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap transition-all duration-200 ${
                  dateRange === range.key
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {range.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
        <StatCard
          icon="mdi:cash-multiple"
          label="Total Revenue"
          value={`${getCurrencySymbol('GHS')} ${parseToMoney(
            stats.totalRevenue,
          )}`}
          subValue="From delivered orders"
          gradient="linear-gradient(135deg, #059669 0%, #10b981 50%, #34d399 100%)"
        />
        <StatCard
          icon="mdi:cart-check"
          label="Total Orders"
          value={stats.totalOrders}
          subValue={`${stats.pendingOrders} pending`}
          gradient="linear-gradient(135deg, #d97706 0%, #f59e0b 50%, #fbbf24 100%)"
        />
        <StatCard
          icon="mdi:package-variant-closed"
          label="Products"
          value={stats.totalProducts}
          subValue={`${stats.inStockProducts} in stock`}
          gradient="linear-gradient(135deg, #1d4ed8 0%, #3b82f6 50%, #60a5fa 100%)"
        />
        <StatCard
          icon="mdi:shape"
          label="Categories"
          value={stats.totalCategories}
          subValue={`Active collections`}
          gradient="linear-gradient(135deg, #7c3aed 0%, #8b5cf6 50%, #a78bfa 100%)"
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
        {/* Sales Trend Chart */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-100 p-4 md:p-6">
          <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <Icon icon="mdi:chart-line" className="text-yellow-500" />
            Sales Trend
          </h3>
          <div className="h-64 md:h-80">
            {salesChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={salesChartData}>
                  <defs>
                    <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f5a524" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#f5a524" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11, fill: '#888' }}
                    tickLine={false}
                    axisLine={{ stroke: '#e0e0e0' }}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#888' }}
                    tickLine={false}
                    axisLine={{ stroke: '#e0e0e0' }}
                    tickFormatter={(value) => `₵${value}`}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#fff',
                      border: '1px solid #e0e0e0',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                    formatter={(value: any) => [
                      `₵${parseToMoney(value)}`,
                      'Sales',
                    ]}
                  />
                  <Area
                    type="monotone"
                    dataKey="total"
                    stroke="#f5a524"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorSales)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-gray-400">
                <div className="text-center">
                  <Icon
                    icon="mdi:chart-line-variant"
                    className="text-4xl mb-2"
                  />
                  <p>No sales data for this period</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Order Status Pie Chart */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 md:p-6">
          <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <Icon icon="mdi:chart-pie" className="text-yellow-500" />
            Order Status
          </h3>
          <div className="h-48 md:h-56">
            {orderStatusData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={orderStatusData}
                    cx="50%"
                    cy="50%"
                    innerRadius={40}
                    outerRadius={70}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {orderStatusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#fff',
                      border: '1px solid #e0e0e0',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-gray-400">
                No orders yet
              </div>
            )}
          </div>
          {/* Legend */}
          <div className="flex flex-wrap gap-2 mt-2 justify-center">
            {orderStatusData.map((item, i) => (
              <div key={i} className="flex items-center gap-1.5 text-xs">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-gray-600">
                  {item.name} ({item.value})
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
        {/* Products by Category */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 md:p-6">
          <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <Icon icon="mdi:chart-bar" className="text-yellow-500" />
            Products by Category
          </h3>
          <div className="h-64 md:h-72">
            {categoryData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={categoryData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis type="number" tick={{ fontSize: 11, fill: '#888' }} />
                  <YAxis
                    dataKey="name"
                    type="category"
                    tick={{ fontSize: 11, fill: '#888' }}
                    width={80}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#fff',
                      border: '1px solid #e0e0e0',
                      borderRadius: '8px',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" radius={[0, 4, 4, 0]}>
                    {categoryData.map((_, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={CHART_COLORS[index % CHART_COLORS.length]}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-gray-400">
                No category data
              </div>
            )}
          </div>
        </div>

        {/* Inventory Status */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 md:p-6 h-full">
          <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
            <Icon
              icon="mdi:package-variant-closed"
              className="text-yellow-500"
            />
            Inventory Status
          </h3>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div className="bg-green-50 rounded-lg p-4 text-center">
              <p className="text-3xl md:text-4xl font-bold text-green-600">
                {stats.inStockProducts}
              </p>
              <p className="text-sm text-green-700 mt-1">In Stock</p>
            </div>
            <div className="bg-red-50 rounded-lg p-4 text-center">
              <p className="text-3xl md:text-4xl font-bold text-red-600">
                {stats.outOfStockProducts}
              </p>
              <p className="text-sm text-red-700 mt-1">Out of Stock</p>
            </div>
          </div>
          <div className="h-32 md:h-48 flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={inventoryData}
                  cx="50%"
                  cy="50%"
                  innerRadius={50}
                  outerRadius={70}
                  paddingAngle={4}
                  dataKey="value"
                  label={({ name, percent }) =>
                    `${name} ${((percent || 0) * 100).toFixed(0)}%`
                  }
                  labelLine={false}
                >
                  {inventoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Orders */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 md:p-6">
        <h3 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <Icon icon="mdi:receipt" className="text-yellow-500" />
          Recent Orders
        </h3>
        {recentOrders.length > 0 ? (
          <div className="space-y-3">
            {recentOrders.map((order) => (
              <div
                key={order.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-gray-50 rounded-lg"
              >
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900">
                    {order.first_name} {order.last_name}
                  </p>
                  <p className="text-sm text-gray-500 truncate">
                    {(order.items || []).map((i) => i.name).join(', ') ||
                      'No items'}
                  </p>
                </div>
                <div className="flex items-center gap-3 sm:gap-4">
                  <Chip
                    size="sm"
                    variant="flat"
                    color={
                      order.status === 'delivered'
                        ? 'success'
                        : order.status === 'pending'
                        ? 'warning'
                        : order.status === 'returned'
                        ? 'secondary'
                        : 'danger'
                    }
                    className="capitalize"
                  >
                    {order.status || 'pending'}
                  </Chip>
                  <p className="font-semibold text-gray-900 whitespace-nowrap">
                    {getCurrencySymbol('GHS')} {parseToMoney(order.total)}
                  </p>
                  <p className="text-xs text-gray-400 whitespace-nowrap hidden md:block">
                    {new Date(order.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 text-gray-400">
            <Icon icon="mdi:receipt-text-outline" className="text-4xl mb-2" />
            <p>No orders in this period</p>
          </div>
        )}
      </div>
    </div>
  );
}
