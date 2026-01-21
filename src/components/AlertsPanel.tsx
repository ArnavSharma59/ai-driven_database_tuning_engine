import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Id } from "../../convex/_generated/dataModel";

interface AlertsPanelProps {
  databaseId: Id<"databases">;
}

export function AlertsPanel({ databaseId }: AlertsPanelProps) {
  const alerts = useQuery(api.alerts.getUnreadAlerts, { databaseId }) || [];
  const markAsRead = useMutation(api.alerts.markAsRead);

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'text-red-600 bg-red-50 border-red-200';
      case 'high': return 'text-orange-600 bg-orange-50 border-orange-200';
      case 'medium': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'low': return 'text-blue-600 bg-blue-50 border-blue-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getAlertIcon = (type: string) => {
    switch (type) {
      case 'performance_alert': return '⚠️';
      case 'prediction_alert': return '🔮';
      case 'tuning_alert': return '🔧';
      default: return '📢';
    }
  };

  const handleMarkAsRead = async (alertId: Id<"alerts">) => {
    try {
      await markAsRead({ alertId });
    } catch (error) {
      console.error("Failed to mark alert as read:", error);
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-sm border">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-medium">Active Alerts</h3>
        <div className="text-sm text-gray-500">
          {alerts.length} unread alert{alerts.length !== 1 ? 's' : ''}
        </div>
      </div>

      {alerts.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          <div className="text-4xl mb-2">✅</div>
          <p>No active alerts</p>
          <p className="text-sm">Your database is running smoothly</p>
        </div>
      ) : (
        <div className="space-y-3 max-h-96 overflow-y-auto">
          {alerts.map((alert) => (
            <div
              key={alert._id}
              className={`p-4 rounded-lg border ${getSeverityColor(alert.severity)}`}
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <span className="text-lg">{getAlertIcon(alert.type)}</span>
                  <span className="font-medium">{alert.title}</span>
                  <span className={`px-2 py-1 text-xs rounded-full font-medium ${getSeverityColor(alert.severity)}`}>
                    {alert.severity}
                  </span>
                </div>
                <button
                  onClick={() => handleMarkAsRead(alert._id)}
                  className="text-xs text-gray-500 hover:text-gray-700 transition-colors"
                >
                  Mark as read
                </button>
              </div>
              
              <p className="text-sm mb-2">{alert.message}</p>
              
              <div className="text-xs text-gray-500">
                {new Date(alert.timestamp).toLocaleString()}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
