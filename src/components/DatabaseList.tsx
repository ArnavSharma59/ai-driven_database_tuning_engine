import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { useState } from "react";
import { toast } from "sonner";
import { SystemOverview } from "./SystemOverview";

interface DatabaseListProps {
  onSelectDatabase: (databaseId: string) => void;
}

export function DatabaseList({ onSelectDatabase }: DatabaseListProps) {
  const databases = useQuery(api.databases.list) || [];
  const createDatabase = useMutation(api.databases.create);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    type: "postgresql",
    connectionString: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createDatabase(formData);
      setFormData({ name: "", type: "postgresql", connectionString: "" });
      setShowForm(false);
      toast.success("Database added successfully!");
    } catch (error) {
      toast.error("Failed to add database");
    }
  };

  return (
    <div className="space-y-6">
      <SystemOverview />
      
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-semibold text-gray-900">Your Databases</h2>
        <button
          onClick={() => setShowForm(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
        >
          Add Database
        </button>
      </div>

      {showForm && (
        <div className="bg-white p-6 rounded-lg shadow-sm border">
          <h3 className="text-lg font-medium mb-4">Add New Database</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Database Name
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Production DB"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Database Type
              </label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="postgresql">PostgreSQL</option>
                <option value="mysql">MySQL</option>
                <option value="mongodb">MongoDB</option>
                <option value="redis">Redis</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Connection String
              </label>
              <input
                type="text"
                value={formData.connectionString}
                onChange={(e) => setFormData({ ...formData, connectionString: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="postgresql://user:pass@host:5432/dbname"
                required
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
              >
                Add Database
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="bg-gray-300 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-400 transition-colors"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {databases.map((db) => (
          <DatabaseCard
            key={db._id}
            database={db}
            onSelect={() => onSelectDatabase(db._id)}
          />
        ))}
      </div>

      {databases.length === 0 && !showForm && (
        <div className="text-center py-12">
          <div className="text-gray-400 text-6xl mb-4">🗄️</div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No databases yet</h3>
          <p className="text-gray-600 mb-4">Add your first database to start monitoring</p>
          <button
            onClick={() => setShowForm(true)}
            className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
          >
            Add Your First Database
          </button>
        </div>
      )}
    </div>
  );
}

function DatabaseCard({ database, onSelect }: { database: any; onSelect: () => void }) {
  const status = useQuery(api.databases.getCurrentStatus, { databaseId: database._id });

  const getStatusColor = () => {
    if (!status?.latestMetrics) return "gray";
    const cpu = status.latestMetrics.cpuUsage;
    if (cpu > 80) return "red";
    if (cpu > 60) return "yellow";
    return "green";
  };

  const statusColor = getStatusColor();

  return (
    <div
      onClick={onSelect}
      className="bg-white p-6 rounded-lg shadow-sm border hover:shadow-md transition-shadow cursor-pointer"
    >
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-medium text-gray-900">{database.name}</h3>
        <div className={`w-3 h-3 rounded-full ${
          statusColor === "green" ? "bg-green-500" :
          statusColor === "yellow" ? "bg-yellow-500" :
          statusColor === "red" ? "bg-red-500" : "bg-gray-400"
        }`} />
      </div>
      
      <div className="space-y-2 text-sm text-gray-600">
        <div className="flex justify-between">
          <span>Type:</span>
          <span className="font-medium">{database.type}</span>
        </div>
        
        {status?.latestMetrics && (
          <>
            <div className="flex justify-between">
              <span>CPU:</span>
              <span className="font-medium">{status.latestMetrics.cpuUsage.toFixed(1)}%</span>
            </div>
            <div className="flex justify-between">
              <span>Memory:</span>
              <span className="font-medium">{status.latestMetrics.memoryUsage.toFixed(1)}%</span>
            </div>
            <div className="flex justify-between">
              <span>Latency:</span>
              <span className="font-medium">{status.latestMetrics.queryLatency.toFixed(0)}ms</span>
            </div>
          </>
        )}
        
        {status?.unreadAlerts && status.unreadAlerts.length > 0 && (
          <div className="mt-3 text-red-600 text-xs">
            {status.unreadAlerts.length} unread alert{status.unreadAlerts.length !== 1 ? 's' : ''}
          </div>
        )}
      </div>
    </div>
  );
}
