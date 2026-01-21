import { Authenticated, Unauthenticated, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { SignInForm } from "./SignInForm";
import { SignOutButton } from "./SignOutButton";
import { Toaster } from "sonner";
import { DatabaseDashboard } from "./components/DatabaseDashboard";
import { DatabaseList } from "./components/DatabaseList";
import { useState } from "react";

export default function App() {
  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <header className="sticky top-0 z-10 bg-white/80 backdrop-blur-sm h-16 flex justify-between items-center border-b shadow-sm px-4">
        <h2 className="text-xl font-semibold text-primary">AI Database Tuning Engine</h2>
        <SignOutButton />
      </header>
      <main className="flex-1 p-6">
        <Content />
      </main>
      <Toaster />
    </div>
  );
}

function Content() {
  const loggedInUser = useQuery(api.auth.loggedInUser);
  const [selectedDatabaseId, setSelectedDatabaseId] = useState<string | null>(null);

  if (loggedInUser === undefined) {
    return (
      <div className="flex justify-center items-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto">
      <Authenticated>
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Database Performance Monitor
          </h1>
          <p className="text-gray-600">
            AI-powered autonomous database tuning and optimization
          </p>
        </div>

        {selectedDatabaseId ? (
          <DatabaseDashboard 
            databaseId={selectedDatabaseId}
            onBack={() => setSelectedDatabaseId(null)}
          />
        ) : (
          <DatabaseList onSelectDatabase={setSelectedDatabaseId} />
        )}
      </Authenticated>

      <Unauthenticated>
        <div className="max-w-md mx-auto mt-20">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-gray-900 mb-4">
              AI Database Tuning
            </h1>
            <p className="text-xl text-gray-600">
              Sign in to monitor and optimize your databases
            </p>
          </div>
          <SignInForm />
        </div>
      </Unauthenticated>
    </div>
  );
}
