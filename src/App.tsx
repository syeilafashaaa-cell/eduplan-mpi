/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import AdminDashboard from './components/AdminDashboard';
import AuthPortal from './components/AuthPortal';
import GuruDashboard from './components/GuruDashboard';
import SiswaDashboard from './components/SiswaDashboard';
import { apiRequest, setAuthToken, setOnUnauthorized } from './lib/api';
import type { SafeUser } from './types/eduplan';

export default function App() {
  const [currentUser, setCurrentUser] = useState<SafeUser | null>(null);

  useEffect(() => {
    setOnUnauthorized(() => {
      setAuthToken(null);
      setCurrentUser(null);
    });
    return () => {
      setOnUnauthorized(null);
    };
  }, []);

  async function handleLogout() {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network errors on logout and clear client session state
    } finally {
      setAuthToken(null);
      setCurrentUser(null);
    }
  }

  // Unauthenticated users cannot open any dashboard
  if (!currentUser) {
    return <AuthPortal onAuthenticated={(user) => setCurrentUser(user)} />;
  }

  // Strict Role-Based Routing
  if (currentUser.role === 'admin') {
    return (
      <AdminDashboard
        user={currentUser}
        onUserUpdated={(updated) => setCurrentUser(updated)}
        onLogout={() => void handleLogout()}
      />
    );
  }

  if (currentUser.role === 'guru') {
    return (
      <GuruDashboard
        user={currentUser}
        onUserUpdated={(updated) => setCurrentUser(updated)}
        onLogout={() => void handleLogout()}
      />
    );
  }

  if (currentUser.role === 'siswa') {
    return (
      <SiswaDashboard
        user={currentUser}
        onUserUpdated={(updated) => setCurrentUser(updated)}
        onLogout={() => void handleLogout()}
      />
    );
  }

  // Fallback deny
  return <AuthPortal onAuthenticated={(user) => setCurrentUser(user)} />;
}
