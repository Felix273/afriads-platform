// src/components/Navbar.js
import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  ShieldCheck,
  WalletCards,
  X,
  DollarSign
} from 'lucide-react';
import Notifications from './Notifications';
import { useAuth } from '../contexts/AuthContext';

const Navbar = ({ transparent = false }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated, logout, isAdvertiser, isPublisher, isAdmin } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const isActiveLink = (href) => {
    const [path, hash] = href.split('#');
    const currentHash = location.hash.replace('#', '');

    if (hash) {
      return location.pathname === (path || '/') && currentHash === hash;
    }

    return location.pathname === href;
  };

  const navLinks = (() => {
    if (!isAuthenticated) {
      return [
        { name: 'Network', href: '/#network' },
        { name: 'Formats', href: '/#formats' },
        { name: 'How It Works', href: '/#workflow' },
        { name: 'Advertisers', href: '/#advertisers' },
        { name: 'Publishers', href: '/#publishers' },
      ];
    }

    if (isAdvertiser) {
      return [
        { name: 'Campaigns', href: '/dashboard' },
        { name: 'Analytics', href: '/analytics' },
        { name: 'Wallet & M-Pesa', href: '/payments' },
      ];
    }

    if (isPublisher) {
      return [
        { name: 'Websites & Zones', href: '/publisher/dashboard' },
        { name: 'Earnings', href: '/publisher/earnings' },
        { name: 'Payouts', href: '/payouts' },
      ];
    }

    if (isAdmin) {
      return [
        { name: 'Ad Ops Overview', href: '/admin/ad-ops' },
        { name: 'Approvals Queue', href: '/admin/ad-ops' },
        { name: 'Fraud Defense', href: '/admin/ad-ops' },
      ];
    }

    return [];
  })();

  const homePath = isAdmin ? '/admin/ad-ops' : isPublisher ? '/publisher/dashboard' : isAdvertiser ? '/dashboard' : '/';

  const userBalance = Number(user?.balance || 0);

  return (
    <nav className={`sticky top-0 z-50 border-b border-slate-200/80 bg-white/85 backdrop-blur-md transition-all`}>
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        
        {/* Brand Logo & Name */}
        <Link to={homePath} className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-white font-bold text-sm shadow-sm transition-transform group-hover:scale-105">
            <span className="tracking-tight text-white">AA</span>
          </div>
          <div className="flex flex-col">
            <span className="text-base font-bold tracking-tight text-slate-900 flex items-center gap-1.5">
              AfriAds
              <span className="rounded bg-indigo-50 px-1.5 py-0.2 text-[9px] font-bold text-indigo-600 border border-indigo-200/50">
                KENYA
              </span>
            </span>
          </div>
        </Link>

        {/* Desktop Navigation Links */}
        <div className="hidden items-center gap-1 md:flex">
          {navLinks.map((link) => (
            <Link
              key={link.name}
              to={link.href}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
                isActiveLink(link.href) 
                  ? 'bg-slate-100 text-slate-900 font-semibold' 
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              {link.name}
            </Link>
          ))}
        </div>

        {/* Right Action Stack */}
        <div className="hidden items-center gap-3 md:flex">
          {!isAuthenticated ? (
            <>
              <button 
                onClick={() => navigate('/login')} 
                className="btn-secondary py-2 px-3.5 text-xs font-semibold"
              >
                Sign in
              </button>
              <button 
                onClick={() => navigate('/register')} 
                className="btn-primary py-2 px-4 text-xs font-semibold"
              >
                Create Account
              </button>
            </>
          ) : (
            <>
              {/* Wallet Live Balance Chip */}
              {(isAdvertiser || isPublisher) && (
                <Link
                  to={isAdvertiser ? '/payments' : '/payouts'}
                  className="flex items-center gap-2 rounded-lg border border-emerald-200/80 bg-emerald-50/70 px-3 py-1.5 text-xs font-semibold text-emerald-800 shadow-sm transition hover:bg-emerald-100/70 active:scale-95"
                  title="Your live wallet balance"
                >
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="font-mono font-bold tracking-tight">
                    KES {userBalance.toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </Link>
              )}

              {/* Quick Action Button */}
              {isAdvertiser && (
                <button 
                  onClick={() => navigate('/campaigns/new')} 
                  className="btn-primary py-1.5 px-3 text-xs"
                >
                  <Plus className="mr-1.5 h-3.5 w-3.5 stroke-[2.5]" />
                  New Campaign
                </button>
              )}

              <Notifications />

              {/* User Dropdown */}
              <div className="relative">
                <button
                  onClick={() => setIsProfileOpen(!isProfileOpen)}
                  className="flex items-center gap-2.5 rounded-lg border border-slate-200 bg-white p-1.5 pr-2.5 text-left text-xs shadow-sm transition hover:border-slate-300 hover:bg-slate-50 active:scale-95"
                >
                  <div className="flex h-7 w-7 items-center justify-center rounded-md bg-indigo-600 font-bold text-white text-xs">
                    {user?.first_name?.charAt(0)?.toUpperCase() || user?.email?.charAt(0)?.toUpperCase() || 'U'}
                  </div>
                  <div className="hidden sm:block">
                    <span className="block font-semibold text-slate-900 leading-tight">
                      {user?.first_name || user?.email?.split('@')[0]}
                    </span>
                    <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {user?.user_type}
                    </span>
                  </div>
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                </button>

                {isProfileOpen && (
                  <>
                    <div 
                      className="fixed inset-0 z-40" 
                      onClick={() => setIsProfileOpen(false)}
                    />
                    <div className="absolute right-0 z-50 mt-2 w-64 overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-xl">
                      <div className="border-b border-slate-100 bg-slate-50/70 px-4 py-3">
                        <p className="text-xs font-bold text-slate-900">
                          {user?.first_name ? `${user.first_name} ${user.last_name || ''}` : user?.email}
                        </p>
                        <p className="mt-0.5 text-[11px] font-mono text-slate-500 truncate">{user?.email}</p>
                        <div className="mt-2">
                          <span className={`inline-block px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider rounded-full ${
                            isAdmin ? 'bg-purple-100 text-purple-700' : isAdvertiser ? 'bg-indigo-100 text-indigo-700' : 'bg-emerald-100 text-emerald-700'
                          }`}>
                            {user?.user_type} Account
                          </span>
                        </div>
                      </div>

                      <div className="p-1.5">
                        <Link 
                          to={homePath} 
                          onClick={() => setIsProfileOpen(false)}
                          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
                        >
                          <LayoutDashboard className="h-4 w-4 text-slate-400" />
                          Dashboard
                        </Link>
                        {isAdvertiser && (
                          <Link 
                            to="/payments" 
                            onClick={() => setIsProfileOpen(false)}
                            className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
                          >
                            <WalletCards className="h-4 w-4 text-slate-400" />
                            Wallet & M-Pesa
                          </Link>
                        )}
                        {isPublisher && (
                          <Link 
                            to="/payouts" 
                            onClick={() => setIsProfileOpen(false)}
                            className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
                          >
                            <DollarSign className="h-4 w-4 text-slate-400" />
                            Withdraw Payouts
                          </Link>
                        )}
                        {isAdmin && (
                          <Link 
                            to="/admin/ad-ops" 
                            onClick={() => setIsProfileOpen(false)}
                            className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100 hover:text-slate-900"
                          >
                            <ShieldCheck className="h-4 w-4 text-slate-400" />
                            Ad Ops Console
                          </Link>
                        )}
                        <div className="my-1 border-t border-slate-100" />
                        <button 
                          onClick={handleLogout} 
                          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
                        >
                          <LogOut className="h-4 w-4" />
                          Sign out
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </>
          )}
        </div>

        {/* Mobile Hamburger Toggle */}
        <button
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 shadow-sm md:hidden"
          aria-label="Toggle menu"
        >
          {isMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {isMenuOpen && (
        <div className="border-t border-slate-200/80 bg-white px-4 py-4 md:hidden">
          <div className="grid gap-1">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                to={link.href}
                onClick={() => setIsMenuOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                {link.name}
              </Link>
            ))}
            {isAuthenticated ? (
              <>
                <div className="my-2 border-t border-slate-100 pt-2">
                  <div className="flex items-center justify-between px-3 py-1">
                    <span className="text-xs font-medium text-slate-500">Wallet Balance:</span>
                    <span className="font-mono font-bold text-xs text-emerald-700">
                      KES {userBalance.toLocaleString('en-KE', { minimumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>
                <button 
                  onClick={handleLogout} 
                  className="rounded-lg px-3 py-2 text-left text-sm font-semibold text-rose-600 hover:bg-rose-50"
                >
                  Sign out
                </button>
              </>
            ) : (
              <div className="mt-3 grid gap-2">
                <button onClick={() => navigate('/login')} className="btn-secondary justify-center text-xs">Sign in</button>
                <button onClick={() => navigate('/register')} className="btn-primary justify-center text-xs">Create Account</button>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
