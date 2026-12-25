import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  KeyRound,
  Loader2,
  LogOut,
  MapPin,
  Package,
  Pencil,
  Plus,
  Trash2,
  User,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  changeUserPassword,
  createAddress,
  deleteAddress,
  fetchAddresses,
  updateAddress,
  updateProfile,
} from '../../services/api';

const EMPTY_ADDRESS = {
  label: 'Home',
  recipientName: '',
  phone: '',
  streetAddress: '',
  area: '',
  city: 'Karachi',
  landmark: '',
  postalCode: '',
  isDefault: false,
};

const MyAccountPage = () => {
  const { user, setUser, logout, isAdmin, isCashierOrAbove } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('profile');

  // Profile form
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
  });
  const [profileMsg, setProfileMsg] = useState({ type: '', text: '' });
  const [profileSaving, setProfileSaving] = useState(false);

  // Addresses state
  const [addresses, setAddresses] = useState([]);
  const [addrLoading, setAddrLoading] = useState(false);
  const [addrForm, setAddrForm] = useState(EMPTY_ADDRESS);
  const [editingAddrId, setEditingAddrId] = useState(null);
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [addrMsg, setAddrMsg] = useState({ type: '', text: '' });
  const [addrSaving, setAddrSaving] = useState(false);

  // Password form
  const [pwdForm, setPwdForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [pwdMsg, setPwdMsg] = useState({ type: '', text: '' });
  const [pwdSaving, setPwdSaving] = useState(false);

  useEffect(() => {
    setProfileForm({
      name: user?.name || '',
      phone: user?.phone || '',
    });
  }, [user]);

  const loadAddresses = useCallback(async () => {
    setAddrLoading(true);
    try {
      const list = await fetchAddresses();
      setAddresses(list);
    } catch (err) {
      setAddrMsg({
        type: 'error',
        text: err?.response?.data?.message || 'Failed to load addresses.',
      });
    } finally {
      setAddrLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'addresses') {
      loadAddresses();
    }
  }, [activeTab, loadAddresses]);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileMsg({ type: '', text: '' });
    setProfileSaving(true);
    try {
      const res = await updateProfile(profileForm);
      setUser(res.user);
      setProfileMsg({ type: 'success', text: 'Profile updated successfully.' });
    } catch (err) {
      setProfileMsg({
        type: 'error',
        text: err?.response?.data?.message || 'Could not update profile.',
      });
    } finally {
      setProfileSaving(false);
    }
  };

  const handleAddressSubmit = async (e) => {
    e.preventDefault();
    setAddrMsg({ type: '', text: '' });
    setAddrSaving(true);
    try {
      if (editingAddrId) {
        await updateAddress(editingAddrId, addrForm);
        setAddrMsg({ type: 'success', text: 'Address updated.' });
      } else {
        await createAddress(addrForm);
        setAddrMsg({ type: 'success', text: 'Address added.' });
      }
      setShowAddrForm(false);
      setEditingAddrId(null);
      setAddrForm(EMPTY_ADDRESS);
      await loadAddresses();
    } catch (err) {
      setAddrMsg({
        type: 'error',
        text: err?.response?.data?.message || 'Could not save address.',
      });
    } finally {
      setAddrSaving(false);
    }
  };

  const handleEditAddress = (addr) => {
    setEditingAddrId(addr._id);
    setAddrForm({
      label: addr.label || 'Home',
      recipientName: addr.recipientName || '',
      phone: addr.phone || '',
      streetAddress: addr.streetAddress || '',
      area: addr.area || '',
      city: addr.city || '',
      landmark: addr.landmark || '',
      postalCode: addr.postalCode || '',
      isDefault: Boolean(addr.isDefault),
    });
    setShowAddrForm(true);
    setAddrMsg({ type: '', text: '' });
  };

  const handleDeleteAddress = async (id) => {
    setAddrMsg({ type: '', text: '' });
    try {
      await deleteAddress(id);
      setAddrMsg({ type: 'success', text: 'Address removed.' });
      await loadAddresses();
    } catch (err) {
      setAddrMsg({
        type: 'error',
        text: err?.response?.data?.message || 'Could not delete address.',
      });
    }
  };

  const handleSetDefault = async (id) => {
    try {
      await updateAddress(id, { isDefault: true });
      await loadAddresses();
    } catch (err) {
      setAddrMsg({
        type: 'error',
        text: err?.response?.data?.message || 'Could not set default address.',
      });
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPwdMsg({ type: '', text: '' });
    if (pwdForm.newPassword.length < 8) {
      setPwdMsg({ type: 'error', text: 'New password must be at least 8 characters.' });
      return;
    }
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      setPwdMsg({ type: 'error', text: 'New passwords do not match.' });
      return;
    }
    setPwdSaving(true);
    try {
      await changeUserPassword({
        currentPassword: pwdForm.currentPassword,
        newPassword: pwdForm.newPassword,
      });
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setPwdMsg({ type: 'success', text: 'Password updated successfully.' });
    } catch (err) {
      setPwdMsg({
        type: 'error',
        text: err?.response?.data?.message || 'Could not change password.',
      });
    } finally {
      setPwdSaving(false);
    }
  };

  const handleSignOut = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  const Alert = ({ msg }) =>
    msg.text ? (
      <div
        className={`mb-4 rounded-xl border px-4 py-3 text-xs font-medium ${
          msg.type === 'success'
            ? 'border-emerald-200 bg-emerald-50 text-rk-green-dark'
            : 'border-red-200 bg-red-50 text-rk-red'
        }`}
      >
        {msg.text}
      </div>
    ) : null;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rk-green text-xl font-extrabold text-white">
            {(user?.name || 'U').charAt(0).toUpperCase()}
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
              {user?.name}
            </h1>
            <p className="text-xs text-slate-500">
              {user?.email} •{' '}
              <span className="inline-block rounded-full bg-rk-green-light px-2 py-0.5 text-[11px] font-bold uppercase text-rk-green">
                {user?.role}
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {isAdmin && (
            <Link
              to="/admin"
              className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
            >
              Admin Dashboard
            </Link>
          )}
          {isCashierOrAbove && (
            <Link
              to="/pos"
              className="rounded-xl bg-rk-orange px-4 py-2 text-xs font-bold text-white hover:bg-rk-orange-dark"
            >
              Open POS
            </Link>
          )}
          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-red-50 hover:text-rk-red"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="mt-6 grid gap-6 md:grid-cols-12">
        {/* Sidebar Tabs */}
        <aside className="space-y-1.5 md:col-span-3">
          {[
            { id: 'profile', label: 'Profile Details', icon: User },
            { id: 'addresses', label: 'Delivery Addresses', icon: MapPin },
            { id: 'security', label: 'Change Password', icon: KeyRound },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex w-full items-center gap-2.5 rounded-xl px-4 py-3 text-left text-sm font-semibold transition ${
                activeTab === tab.id
                  ? 'bg-rk-green text-white shadow-xs'
                  : 'bg-white text-slate-700 hover:bg-rk-green-light hover:text-rk-green'
              }`}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
            </button>
          ))}
          <Link
            to="/my-orders"
            className="flex w-full items-center gap-2.5 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-rk-green-light hover:text-rk-green"
          >
            <Package className="h-4 w-4" />
            My Orders
          </Link>
        </aside>

        {/* Main Panel */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs md:col-span-9">
          {activeTab === 'profile' && (
            <form onSubmit={handleProfileSave} className="max-w-lg space-y-4">
              <h2 className="text-lg font-extrabold text-slate-900">Profile Details</h2>
              <Alert msg={profileMsg} />
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={profileForm.name}
                  onChange={(e) =>
                    setProfileForm((p) => ({ ...p, name: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-rk-bg px-3.5 py-2.5 text-sm focus:border-rk-green focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Email Address (read-only)
                </label>
                <input
                  type="email"
                  disabled
                  value={user?.email || ''}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm text-slate-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Mobile Number (Pakistan)
                </label>
                <input
                  type="tel"
                  required
                  value={profileForm.phone}
                  onChange={(e) =>
                    setProfileForm((p) => ({ ...p, phone: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-rk-bg px-3.5 py-2.5 text-sm focus:border-rk-green focus:bg-white focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={profileSaving}
                className="inline-flex items-center gap-2 rounded-xl bg-rk-green px-5 py-2.5 text-sm font-bold text-white transition hover:bg-rk-green-dark disabled:opacity-60"
              >
                {profileSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Changes
              </button>
            </form>
          )}

          {activeTab === 'addresses' && (
            <div>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-extrabold text-slate-900">
                  Delivery Addresses
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setEditingAddrId(null);
                    setAddrForm({
                      ...EMPTY_ADDRESS,
                      recipientName: user?.name || '',
                      phone: user?.phone || '',
                    });
                    setShowAddrForm((prev) => !prev);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rk-orange px-4 py-2 text-xs font-bold text-white hover:bg-rk-orange-dark"
                >
                  <Plus className="h-4 w-4" />
                  {showAddrForm ? 'Close Form' : 'Add Address'}
                </button>
              </div>

              <Alert msg={addrMsg} />

              {showAddrForm && (
                <form
                  onSubmit={handleAddressSubmit}
                  className="mb-6 grid gap-3.5 rounded-2xl border border-slate-200 bg-rk-bg p-4 sm:grid-cols-2"
                >
                  <div>
                    <label className="text-xs font-bold text-slate-600">Label</label>
                    <select
                      value={addrForm.label}
                      onChange={(e) =>
                        setAddrForm((p) => ({ ...p, label: e.target.value }))
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                    >
                      <option value="Home">Home</option>
                      <option value="Work">Work</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-600">
                      Recipient Name
                    </label>
                    <input
                      type="text"
                      required
                      value={addrForm.recipientName}
                      onChange={(e) =>
                        setAddrForm((p) => ({ ...p, recipientName: e.target.value }))
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-600">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="03001234567"
                      value={addrForm.phone}
                      onChange={(e) =>
                        setAddrForm((p) => ({ ...p, phone: e.target.value }))
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-600">City</label>
                    <input
                      type="text"
                      required
                      value={addrForm.city}
                      onChange={(e) =>
                        setAddrForm((p) => ({ ...p, city: e.target.value }))
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-600">
                      Area / Block / Sector
                    </label>
                    <input
                      type="text"
                      required
                      value={addrForm.area}
                      onChange={(e) =>
                        setAddrForm((p) => ({ ...p, area: e.target.value }))
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-600">
                      Landmark (optional)
                    </label>
                    <input
                      type="text"
                      value={addrForm.landmark}
                      onChange={(e) =>
                        setAddrForm((p) => ({ ...p, landmark: e.target.value }))
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-xs font-bold text-slate-600">
                      Street / House / Flat Address
                    </label>
                    <input
                      type="text"
                      required
                      value={addrForm.streetAddress}
                      onChange={(e) =>
                        setAddrForm((p) => ({ ...p, streetAddress: e.target.value }))
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                    />
                  </div>
                  <label className="flex items-center gap-2 text-xs font-medium text-slate-700 sm:col-span-2">
                    <input
                      type="checkbox"
                      checked={addrForm.isDefault}
                      onChange={(e) =>
                        setAddrForm((p) => ({ ...p, isDefault: e.target.checked }))
                      }
                      className="rounded border-slate-300 text-rk-green"
                    />
                    Set as default delivery address
                  </label>
                  <div className="flex gap-2 sm:col-span-2">
                    <button
                      type="submit"
                      disabled={addrSaving}
                      className="rounded-xl bg-rk-green px-5 py-2 text-xs font-bold text-white hover:bg-rk-green-dark disabled:opacity-60"
                    >
                      {addrSaving ? 'Saving...' : editingAddrId ? 'Update Address' : 'Save Address'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddrForm(false);
                        setEditingAddrId(null);
                      }}
                      className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {addrLoading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-rk-green" />
                </div>
              ) : addresses.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-sm text-slate-500">
                  No delivery addresses saved yet. Add your first address above.
                </p>
              ) : (
                <div className="grid gap-3.5 sm:grid-cols-2">
                  {addresses.map((addr) => (
                    <div
                      key={addr._id}
                      className={`rounded-2xl border p-4 ${
                        addr.isDefault
                          ? 'border-rk-green bg-rk-green-light/40'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-md bg-slate-900 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                          {addr.label}
                        </span>
                        {addr.isDefault && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rk-green">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Default
                          </span>
                        )}
                      </div>
                      <p className="mt-2 text-sm font-bold text-slate-900">
                        {addr.recipientName}
                      </p>
                      <p className="text-xs text-slate-600">{addr.phone}</p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">
                        {addr.streetAddress}, {addr.area}, {addr.city}
                        {addr.landmark ? ` (Near ${addr.landmark})` : ''}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-200/70 pt-3">
                        <button
                          type="button"
                          onClick={() => handleEditAddress(addr)}
                          className="inline-flex items-center gap-1 text-xs font-bold text-slate-700 hover:text-rk-green"
                        >
                          <Pencil className="h-3 w-3" /> Edit
                        </button>
                        {!addr.isDefault && (
                          <button
                            type="button"
                            onClick={() => handleSetDefault(addr._id)}
                            className="text-xs font-bold text-rk-green hover:underline"
                          >
                            Set Default
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteAddress(addr._id)}
                          className="ml-auto inline-flex items-center gap-1 text-xs font-bold text-rk-red hover:underline"
                        >
                          <Trash2 className="h-3 w-3" /> Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'security' && (
            <form onSubmit={handlePasswordChange} className="max-w-lg space-y-4">
              <h2 className="text-lg font-extrabold text-slate-900">Change Password</h2>
              <Alert msg={pwdMsg} />
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Current Password
                </label>
                <input
                  type="password"
                  required
                  value={pwdForm.currentPassword}
                  onChange={(e) =>
                    setPwdForm((p) => ({ ...p, currentPassword: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-rk-bg px-3.5 py-2.5 text-sm focus:border-rk-green focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={pwdForm.newPassword}
                  onChange={(e) =>
                    setPwdForm((p) => ({ ...p, newPassword: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-rk-bg px-3.5 py-2.5 text-sm focus:border-rk-green focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  required
                  value={pwdForm.confirmPassword}
                  onChange={(e) =>
                    setPwdForm((p) => ({ ...p, confirmPassword: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-rk-bg px-3.5 py-2.5 text-sm focus:border-rk-green focus:bg-white focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={pwdSaving}
                className="inline-flex items-center gap-2 rounded-xl bg-rk-green px-5 py-2.5 text-sm font-bold text-white hover:bg-rk-green-dark disabled:opacity-60"
              >
                {pwdSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                Update Password
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default MyAccountPage;
