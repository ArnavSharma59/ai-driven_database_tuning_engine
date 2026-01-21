interface Prediction {
  _id: string;
  type: string;
  severity: string;
  prediction: string;
  confidence: number;
  predictedTime: number;
  timestamp: number;
}

interface PredictionsPanelProps {
  predictions: Prediction[];
}

export function PredictionsPanel({ predictions }: PredictionsPanelProps) {
  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'text-red-600 bg-red-50 border-red-200';
      case 'high': return 'text-orange-600 bg-orange-50 border-orange-200';
      case 'medium': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'low': return 'text-blue-600 bg-blue-50 border-blue-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getTimeUntil = (predictedTime: number) => {
    const now = Date.now();
    const diff = predictedTime - now;
    
    if (diff < 0) return 'Overdue';
    
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow-sm border">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-medium">AI Predictions</h3>
        <div className="text-sm text-gray-500">
          {predictions.length} active prediction{predictions.length !== 1 ? 's' : ''}
        </div>
      </div>

      {predictions.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          <div className="text-4xl mb-2">🤖</div>
          <p>No predictions yet</p>
          <p className="text-sm">AI will analyze patterns and make predictions</p>
        </div>
      ) : (
        <div className="space-y-3">
          {predictions.map((prediction) => (
            <div
              key={prediction._id}
              className={`p-4 rounded-lg border ${getSeverityColor(prediction.severity)}`}
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <span className="font-medium capitalize">
                    {prediction.type.replace('_', ' ')}
                  </span>
                  <span className={`px-2 py-1 text-xs rounded-full font-medium ${getSeverityColor(prediction.severity)}`}>
                    {prediction.severity}
                  </span>
                </div>
                <div className="text-sm opacity-75">
                  {getTimeUntil(prediction.predictedTime)}
                </div>
              </div>
              
              <p className="text-sm mb-2">{prediction.prediction}</p>
              
              <div className="flex items-center justify-between text-xs opacity-75">
                <span>Confidence: {(prediction.confidence * 100).toFixed(0)}%</span>
                <span>{new Date(prediction.timestamp).toLocaleString()}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
