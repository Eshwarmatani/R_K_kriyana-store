import React, { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { checkApiHealth } from '../services/api';

const CustomerLayout = () => {
  const [health, setHealth] = useState(null);
  const [healthError, setHealthError] = useState(null);
  const [healthLoading, setHealthLoading] = useState(true);

  const loadHealth = async () => {
    setHealthLoading(true);
    setHealthError(null);
    try {
      const data = await checkApiHealth();
      setHealth(data);
    } catch (error) {
      setHealth(null);
      setHealthError(
        error?.response?.data?.message || error.message || 'Unable to reach backend API.'
      );
    } finally {
      setHealthLoading(false);
    }
  };

  useEffect(() => {
    loadHealth();
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-rk-bg">
      <Navbar cartCount={0} />
      <main className="flex-1">
        <Outlet context={{ health, healthError, healthLoading, refreshHealth: loadHealth }} />
      </main>
      <Footer health={health} />
    </div>
  );
};

export default CustomerLayout;
