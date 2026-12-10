import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Calendar, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import api from './services/api';

function FoundationCheckPage() {
  const [status, setStatus] = useState({ loading: true, data: null, error: null });

  useEffect(() => {
    let active = true;
    api
      .get('/health/')
      .then((res) => {
        if (active) setStatus({ loading: false, data: res.data, error: null });
      })
      .catch((err) => {
        if (active) {
          setStatus({
            loading: false,
            data: null,
            error: err?.message || 'Unable to reach Django API',
          });
        }
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="max-w-lg w-full bg-white rounded-2xl border border-slate-200 shadow-sm p-8">
        <div className="flex items-center gap-3 mb-4">
          <div className="h-10 w-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
            <Calendar className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">EventFlow SaaS Platform</h1>
            <p className="text-sm text-slate-500">Phase 1 Foundation &amp; API Connectivity</p>
          </div>
        </div>

        <div className="mt-6 p-4 rounded-xl bg-slate-50 border border-slate-200">
          {status.loading && (
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <Loader2 className="h-4 w-4 animate-spin text-indigo-600" />
              <span>Checking Django REST API connectivity...</span>
            </div>
          )}
          {!status.loading && status.data && (
            <div className="flex items-start gap-2 text-sm text-emerald-700">
              <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0" />
              <div>
                <p className="font-semibold">Backend Connected</p>
                <p className="text-xs text-slate-600 mt-1">
                  Service: {status.data.service} | DB: {status.data.database}
                </p>
              </div>
            </div>
          )}
          {!status.loading && status.error && (
            <div className="flex items-start gap-2 text-sm text-amber-700">
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <div>
                <p className="font-semibold">Backend Not Running Yet</p>
                <p className="text-xs text-slate-600 mt-1">{status.error}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="*" element={<FoundationCheckPage />} />
      </Routes>
    </BrowserRouter>
  );
}
