import React, { useCallback, useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import { checkApiHealth, fetchCategories } from '../services/api';
import { useCart } from '../context/CartContext';

const CustomerLayout = () => {
  const { itemCount } = useCart();
  const [health, setHealth] = useState(null);
  const [healthError, setHealthError] = useState(null);
  const [healthLoading, setHealthLoading] = useState(true);
  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState(null);

  const loadHealth = useCallback(async () => {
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
  }, []);

  const loadCategories = useCallback(async () => {
    setCategoriesLoading(true);
    setCategoriesError(null);
    try {
      const list = await fetchCategories();
      setCategories(list);
    } catch (error) {
      setCategories([]);
      setCategoriesError(
        error?.response?.data?.message || error.message || 'Unable to load categories.'
      );
    } finally {
      setCategoriesLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHealth();
    loadCategories();
  }, [loadHealth, loadCategories]);

  return (
    <div className="flex min-h-screen flex-col bg-rk-bg">
      <Navbar cartCount={itemCount} categories={categories} deliveryThreshold={health?.store?.freeDeliveryThreshold ?? 3000} />
      <main className="flex-1">
        <Outlet
          context={{
            health,
            healthError,
            healthLoading,
            refreshHealth: loadHealth,
            categories,
            categoriesLoading,
            categoriesError,
            refreshCategories: loadCategories,
          }}
        />
      </main>
      <Footer health={health} />
    </div>
  );
};

export default CustomerLayout;
