import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";

export function SystemOverview() {
  const databases = useQuery(api.databases.list) || [];
  
  const totalDatabases = databases.length;
  const activeDatabases = databases.filter(db => db.isActive).length;
  
  // Calculate aggregate metrics
  const aggregateStats = databases.reduce((acc, db) => {
    // This would be enhanced with actual status data
    acc.totalAlerts += 0; // Would get from status
    acc.totalPredictions += 0; // Would get from status
    acc.totalActions += 0; // Would get from status
    return acc;
  }, { totalAlerts: 0, totalPredictions: 0, totalActions: 0 });

  return (
    <div className="bg-white p-6 rounded-lg shadow-sm border mb-6">
      <h2 className="text-xl font-semibold mb-4">System Overview</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="text-center p-4 bg-blue-50 rounded-lg">
          <div className="text-2xl font-bold text-blue-600">{totalDatabases}</div>
          <div className="text-sm text-blue-800">Total Databases</div>
        </div>
        
        <div className="text-center p-4 bg-green-50 rounded-lg">
          <div className="text-2xl font-bold text-green-600">{activeDatabases}</div>
          <div className="text-sm text-green-800">Active Monitoring</div>
        </div>
        
        <div className="text-center p-4 bg-yellow-50 rounded-lg">
          <div className="text-2xl font-bold text-yellow-600">{aggregateStats.totalAlerts}</div>
          <div className="text-sm text-yellow-800">Active Alerts</div>
        </div>
        
        <div className="text-center p-4 bg-purple-50 rounded-lg">
          <div className="text-2xl font-bold text-purple-600">{aggregateStats.totalActions}</div>
          <div className="text-sm text-purple-800">Auto-Tuning Actions</div>
        </div>
      </div>
      
      <div className="mt-4 text-sm text-gray-600">
        <div className="flex items-center justify-between">
          <span>System Status:</span>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
            <span>All systems operational</span>
          </div>
        </div>
      </div>
    </div>
  );
}
