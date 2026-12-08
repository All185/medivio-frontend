'use client';
import { useEffect, useState } from 'react';

interface Alert {
  id: string;
  handled: boolean;
  created_at: string;
}

export default function EmergencyBanner() {
  const [alerts, setAlerts] = useState<Alert[]>([]);

  useEffect(() => {
    fetchAlerts();
    const interval = setInterval(fetchAlerts, 30000);
    return () => clearInterval(interval);
  }, []);

  async function fetchAlerts() {
    try {
      const token = localStorage.getItem('access_token');
      const res = await fetch('/api/emergency/active', {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (res.ok) setAlerts(await res.json());
    } catch {}
  }

  if (alerts.length === 0) return null;

  return (
    <div className="bg-red-600 text-white px-4 py-3">
      <div className="max-w-7xl mx-auto flex items-center gap-3">
        <span className="font-semibold text-sm">
          {alerts.length} demande{alerts.length > 1 ? 's' : ''} urgente{alerts.length > 1 ? 's' : ''} en attente
        </span>
        <a href="/emergency/list" className="ml-auto text-xs underline whitespace-nowrap">
          Voir tout
        </a>
      </div>
    </div>
  );
}
