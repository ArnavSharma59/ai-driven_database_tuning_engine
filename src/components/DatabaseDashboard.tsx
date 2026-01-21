import { useQuery, useAction } from "convex/react";
import { api } from "../../convex/_generated/api";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { MetricsChart } from "./MetricsChart";
import { PredictionsPanel } from "./PredictionsPanel";
import { TuningActionsPanel } from "./TuningActionsPanel";
import { AlertsPanel } from "./AlertsPanel";
import { Id } from "../../convex/_generated/dataModel";

interface DatabaseDashboardProps {
  databaseId: string;
  onBack: () => void;
}

export function DatabaseDashboard({ databaseId, onBack }: DatabaseDashboardProps) {
  const databases = useQuery(api.databases.list) || [];
  const metrics = useQuery(api.databases.getMetrics, { databaseId: databaseId as Id<"databases"> });
  const status = useQuery(api.databases.getCurrentStatus, { databaseId: databaseId as Id<"databases"> });
  const startMonitoring = useAction(api.monitoring.startMonitoring);
  
  const database = databases.find(db => db._id === databaseId);
  const [isMonitoring, setIsMonitoring] = useState(false);

  useEffect(() => {
    // Auto-refresh monitoring every 30 seconds
    const interval = setInterval(async () => {
      if (isMonitoring) {
        try {
          await startMonitoring({ databaseId: databaseId as Id<"databases"> });
        } catch (error) {
          console.error("Monitoring error:", error);
        }
      }
    }, 30000);

    return () => clearInterval(interval);
  }, [isMonitoring, databaseId, startMonitoring]);

  const handleStartMonitoring = async () => {
    try {
      setIsMonitoring(true);
      await startMonitoring({ databaseId: databaseId as Id<"databases"> });
      toast.success("Monitoring started");
    } catch (error) {
      setIsMonitoring(false);
      toast.error("Failed to start monitoring");
    }
  };

  if (!database) {
    return <div>Database not found</div>;
  }

  const latestMetrics = status?.latestMetrics;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={onBack}
            className="text-gray-600 hover:text-gray-900 transition-colors"
          >
            ← Back
          </button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{database.name}</h1>
            <p className="text-gray-600">{database.type} database</p>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className={`w-3 h-3 rounded-full ${isMonitoring ? 'bg-green-500' : 'bg-gray-400'}`} />
            <span className="text-sm text-gray-600">
              {isMonitoring ? 'Monitoring Active' : 'Monitoring Inactive'}
            </span>
          </div>
          
          {!isMonitoring && (
            <button
              onClick={handleStartMonitoring}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Start Monitoring
            </button>
          )}
        </div>
      </div>

      {/* Current Status Cards */}
      {latestMetrics && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatusCard
            title="CPU Usage"
            value={`${latestMetrics.cpuUsage.toFixed(1)}%`}
            status={latestMetrics.cpuUsage > 80 ? 'critical' : latestMetrics.cpuUsage > 60 ? 'warning' : 'good'}
          />
          <StatusCard
            title="Memory Usage"
            value={`${latestMetrics.memoryUsage.toFixed(1)}%`}
            status={latestMetrics.memoryUsage > 85 ? 'critical' : latestMetrics.memoryUsage > 70 ? 'warning' : 'good'}
          />
          <StatusCard
            title="Query Latency"
            value={`${latestMetrics.queryLatency.toFixed(0)}ms`}
            status={latestMetrics.queryLatency > 1000 ? 'critical' : latestMetrics.queryLatency > 500 ? 'warning' : 'good'}
          />
          <StatusCard
            title="Cache Hit Ratio"
            value={`${latestMetrics.cacheHitRatio.toFixed(1)}%`}
            status={latestMetrics.cacheHitRatio < 80 ? 'critical' : latestMetrics.cacheHitRatio < 90 ? 'warning' : 'good'}
          />
        </div>
      )}

      {/* Main Dashboard Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Performance Metrics Chart */}
        <div className="lg:col-span-2">
          <MetricsChart metrics={metrics || []} />
        </div>

        {/* Alerts Panel */}
        <div>
          <AlertsPanel databaseId={databaseId as Id<"databases">} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* AI Predictions */}
        <PredictionsPanel predictions={status?.predictions || []} />

        {/* Tuning Actions */}
        <TuningActionsPanel actions={status?.recentActions || []} />
      </div>

      {/* Production Readiness */}
      <div className="bg-gradient-to-r from-green-50 to-blue-50 p-6 rounded-lg border">
        <div className="text-center">
          <h3 className="text-lg font-semibold text-gray-900 mb-2">🚀 Production-Ready AI Database Tuning Engine</h3>
          <div className="flex justify-center space-x-6 text-sm">
            <span className="text-green-600">🧱 Ground Truth ✅</span>
            <span className="text-green-600">🛑 Safety System ✅</span>
            <span className="text-green-600">🧠 Root Cause Analysis ✅</span>
            <span className="text-green-600">🔁 Workload Awareness ✅</span>
          </div>
          <p className="text-xs text-gray-600 mt-2">Enterprise-grade autonomous database optimization with full safety guarantees</p>
        </div>
      </div>
    </div>
  );
}

function StatusCard({ title, value, status }: { title: string; value: string; status: 'good' | 'warning' | 'critical' }) {
  const getStatusColor = () => {
    switch (status) {
      case 'good': return 'text-green-600 bg-green-50 border-green-200';
      case 'warning': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'critical': return 'text-red-600 bg-red-50 border-red-200';
    }
  };

  return (
    <div className={`p-4 rounded-lg border ${getStatusColor()}`}>
      <div className="text-sm font-medium opacity-75">{title}</div>
      <div className="text-2xl font-bold mt-1">{value}</div>
    </div>
  );
}
