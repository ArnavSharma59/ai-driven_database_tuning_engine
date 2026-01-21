interface TuningAction {
  _id: string;
  type: string;
  action: string;
  reason: string;
  status: string;
  timestamp: number;
  parameters?: {
    tableName?: string;
    indexName?: string;
    columns?: string[];
    oldValue?: string;
    newValue?: string;
  };
}

interface TuningActionsPanelProps {
  actions: TuningAction[];
}

export function TuningActionsPanel({ actions }: TuningActionsPanelProps) {
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'applied': return 'text-green-600 bg-green-50 border-green-200';
      case 'pending': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'failed': return 'text-red-600 bg-red-50 border-red-200';
      case 'reverted': return 'text-gray-600 bg-gray-50 border-gray-200';
      default: return 'text-blue-600 bg-blue-50 border-blue-200';
    }
  };

  const getActionIcon = (type: string) => {
    switch (type) {
      case 'index_creation': return '📊';
      case 'index_removal': return '🗑️';
      case 'cache_resize': return '💾';
      case 'query_optimization': return '⚡';
      default: return '🔧';
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-sm border">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-medium">Auto-Tuning Actions</h3>
        <div className="text-sm text-gray-500">
          {actions.length} recent action{actions.length !== 1 ? 's' : ''}
        </div>
      </div>

      {actions.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          <div className="text-4xl mb-2">⚙️</div>
          <p>No tuning actions yet</p>
          <p className="text-sm">AI will automatically optimize your database</p>
        </div>
      ) : (
        <div className="space-y-3">
          {actions.map((action) => (
            <div
              key={action._id}
              className="p-4 rounded-lg border border-gray-200 hover:border-gray-300 transition-colors"
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <span className="text-lg">{getActionIcon(action.type)}</span>
                  <span className="font-medium capitalize">
                    {action.type.replace('_', ' ')}
                  </span>
                  <span className={`px-2 py-1 text-xs rounded-full font-medium ${getStatusColor(action.status)}`}>
                    {action.status}
                  </span>
                </div>
                <div className="text-sm text-gray-500">
                  {new Date(action.timestamp).toLocaleTimeString()}
                </div>
              </div>
              
              <p className="text-sm text-gray-700 mb-2">{action.action}</p>
              
              {action.parameters && (
                <div className="text-xs text-gray-600 space-y-1">
                  {action.parameters.tableName && (
                    <div>Table: <span className="font-mono">{action.parameters.tableName}</span></div>
                  )}
                  {action.parameters.indexName && (
                    <div>Index: <span className="font-mono">{action.parameters.indexName}</span></div>
                  )}
                  {action.parameters.columns && (
                    <div>Columns: <span className="font-mono">{action.parameters.columns.join(', ')}</span></div>
                  )}
                </div>
              )}
              
              <div className="text-xs text-gray-500 mt-2 italic">
                {action.reason}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
