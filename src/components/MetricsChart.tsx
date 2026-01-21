import { useMemo } from "react";

interface MetricsChartProps {
  metrics: Array<{
    timestamp: number;
    cpuUsage: number;
    memoryUsage: number;
    queryLatency: number;
    throughput: number;
    cacheHitRatio: number;
  }>;
}

export function MetricsChart({ metrics }: MetricsChartProps) {
  const chartData = useMemo(() => {
    if (!metrics.length) return [];
    
    return metrics
      .slice(-20) // Last 20 data points
      .map(m => ({
        time: new Date(m.timestamp).toLocaleTimeString(),
        cpu: m.cpuUsage,
        memory: m.memoryUsage,
        latency: m.queryLatency / 10, // Scale down for visibility
        cache: m.cacheHitRatio,
      }));
  }, [metrics]);

  const maxValues = useMemo(() => {
    if (!chartData.length) return { cpu: 100, memory: 100, latency: 100, cache: 100 };
    
    return {
      cpu: Math.max(...chartData.map(d => d.cpu), 100),
      memory: Math.max(...chartData.map(d => d.memory), 100),
      latency: Math.max(...chartData.map(d => d.latency), 100),
      cache: 100,
    };
  }, [chartData]);

  if (!chartData.length) {
    return (
      <div className="bg-white p-6 rounded-lg shadow-sm border">
        <h3 className="text-lg font-medium mb-4">Performance Metrics</h3>
        <div className="flex items-center justify-center h-64 text-gray-500">
          No metrics data available. Start monitoring to see charts.
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white p-6 rounded-lg shadow-sm border">
      <h3 className="text-lg font-medium mb-4">Performance Metrics</h3>
      
      <div className="space-y-6">
        {/* CPU Usage */}
        <div>
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-medium text-gray-700">CPU Usage (%)</span>
            <span className="text-sm text-gray-500">
              Current: {chartData[chartData.length - 1]?.cpu.toFixed(1)}%
            </span>
          </div>
          <div className="h-16 flex items-end space-x-1">
            {chartData.map((point, i) => (
              <div
                key={i}
                className="bg-blue-500 rounded-t flex-1 min-w-0"
                style={{ height: `${(point.cpu / maxValues.cpu) * 100}%` }}
                title={`${point.time}: ${point.cpu.toFixed(1)}%`}
              />
            ))}
          </div>
        </div>

        {/* Memory Usage */}
        <div>
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-medium text-gray-700">Memory Usage (%)</span>
            <span className="text-sm text-gray-500">
              Current: {chartData[chartData.length - 1]?.memory.toFixed(1)}%
            </span>
          </div>
          <div className="h-16 flex items-end space-x-1">
            {chartData.map((point, i) => (
              <div
                key={i}
                className="bg-green-500 rounded-t flex-1 min-w-0"
                style={{ height: `${(point.memory / maxValues.memory) * 100}%` }}
                title={`${point.time}: ${point.memory.toFixed(1)}%`}
              />
            ))}
          </div>
        </div>

        {/* Query Latency */}
        <div>
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-medium text-gray-700">Query Latency (ms)</span>
            <span className="text-sm text-gray-500">
              Current: {(chartData[chartData.length - 1]?.latency * 10).toFixed(0)}ms
            </span>
          </div>
          <div className="h-16 flex items-end space-x-1">
            {chartData.map((point, i) => (
              <div
                key={i}
                className="bg-yellow-500 rounded-t flex-1 min-w-0"
                style={{ height: `${(point.latency / maxValues.latency) * 100}%` }}
                title={`${point.time}: ${(point.latency * 10).toFixed(0)}ms`}
              />
            ))}
          </div>
        </div>

        {/* Cache Hit Ratio */}
        <div>
          <div className="flex justify-between items-center mb-2">
            <span className="text-sm font-medium text-gray-700">Cache Hit Ratio (%)</span>
            <span className="text-sm text-gray-500">
              Current: {chartData[chartData.length - 1]?.cache.toFixed(1)}%
            </span>
          </div>
          <div className="h-16 flex items-end space-x-1">
            {chartData.map((point, i) => (
              <div
                key={i}
                className="bg-purple-500 rounded-t flex-1 min-w-0"
                style={{ height: `${point.cache}%` }}
                title={`${point.time}: ${point.cache.toFixed(1)}%`}
              />
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 flex justify-center space-x-4 text-xs text-gray-500">
        <div className="flex items-center space-x-1">
          <div className="w-3 h-3 bg-blue-500 rounded"></div>
          <span>CPU</span>
        </div>
        <div className="flex items-center space-x-1">
          <div className="w-3 h-3 bg-green-500 rounded"></div>
          <span>Memory</span>
        </div>
        <div className="flex items-center space-x-1">
          <div className="w-3 h-3 bg-yellow-500 rounded"></div>
          <span>Latency</span>
        </div>
        <div className="flex items-center space-x-1">
          <div className="w-3 h-3 bg-purple-500 rounded"></div>
          <span>Cache</span>
        </div>
      </div>
    </div>
  );
}
