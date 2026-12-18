// src/components/Navbar.js
import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  BarChart3,
  ChevronDown,
  CircleDollarSign,
  FileCheck2,
  Globe2,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  ShieldAlert,
  Users,
  X,
} from 'lucide-react';
import Notifications from './Notifications';
import { useAuth } from '../contexts/AuthContext';
import { getAdminPath, isAdminDomain } from '../utils/domain';

const Navbar = ({ transparent = false }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated, logout, isAdvertiser, isPublisher, isAdmin } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate(isAdminDomain() ? '/login' : '/');
  };

  const navLinks = (() => {
    if (!isAuthenticated) {
      return [
        { name: 'Network', href: '/#network' },
        { name: 'Formats', href: '/#formats' },
        { name: 'How it works', href: '/#workflow' },
      ];
    }

    if (isAdmin) {
      return [
        { name: 'Ad ops', href: getAdminPath('ad-ops'), icon: LayoutDashboard },
        { name: 'Approvals', href: getAdminPath('approvals'), icon: FileCheck2 },
        { name: 'Payments', href: getAdminPath('payments'), icon: CircleDollarSign },
        { name: 'Users', href: getAdminPath('users'), icon: Users },
        { name: 'Fraud defense', href: getAdminPath('fraud'), icon: ShieldAlert },
      ];
    }

    if (isPublisher) {
      return [
        { name: 'Websites & zones', href: '/publisher/dashboard', icon: Globe2 },
        { name: 'Earnings', href: '/publisher/earnings', icon: BarChart3 },
        { name: 'Payouts', href: '/payouts', icon: CircleDollarSign },
      ];
    }

    if (isAdvertiser) {
      return [
        { name: 'Campaigns', href: '/dashboard', icon: LayoutDashboard },
        { name: 'Analytics', href: '/analytics', icon: BarChart3 },
        { name: 'Wallet & payments', href: '/payments', icon: CircleDollarSign },
      ];
    }

    return [];
  })();

  const homePath = isAdmin ? getAdminPath('ad-ops') : isPublisher ? '/publisher/dashboard' : isAdvertiser ? '/dashboard' : '/';
  const userBalance = Number(user?.balance || 0);
  const displayName = user?.first_name || user?.email?.split('@')[0] || 'Account';
  const initials = `${user?.first_name?.[0] || user?.email?.[0] || 'A'}${user?.last_name?.[0] || ''}`.toUpperCase();
  const isActiveLink = (href) => (
    location.pathname === href
    || (href !== '/' && location.pathname.startsWith(`${href}/`))
    || (href === '/dashboard' && location.pathname.startsWith('/campaigns/'))
    || (href === '/publisher/dashboard' && location.pathname.startsWith('/publisher/websites/'))
  );

  if (!isAuthenticated) {
    return (
      <nav className={`aa-public-nav ${transparent ? 'aa-public-nav--over-hero' : ''}`}>
        <div className="aa-public-nav__inner">
          <Link to="/" className={`aa-brand ${transparent ? 'aa-brand--inverse' : ''}`} aria-label="AfriAds home">
            <span className="aa-brand__mark">A</span>
            <span className="aa-brand__name">afriads<span>.</span></span>
          </Link>

          <div className="aa-public-nav__links">
            {navLinks.map((link) => (
              <a key={link.name} href={link.href}>{link.name}</a>
            ))}
          </div>

          <div className="aa-public-nav__actions">
            <Link to="/login" className="aa-public-nav__signin">Sign in</Link>
            <Link to="/register" className="aa-public-nav__cta">
              Get started <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>

          <button
            type="button"
            className="aa-public-nav__menu"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            aria-label={isMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={isMenuOpen}
          >
            {isMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
        {isMenuOpen && (
          <div className="aa-public-nav__mobile">
            {navLinks.map((link) => (
              <a key={link.name} href={link.href} onClick={() => setIsMenuOpen(false)}>{link.name}</a>
            ))}
            <Link to="/login" onClick={() => setIsMenuOpen(false)}>Sign in</Link>
            <Link to="/register" onClick={() => setIsMenuOpen(false)}>Create an account</Link>
          </div>
        )}
      </nav>
    );
  }

  return (
    <nav className="aa-app-nav">
      <div className="aa-app-nav__top">
        <Link to={homePath} className="aa-brand aa-brand--inverse" aria-label="AfriAds workspace">
          <span className="aa-brand__mark">A</span>
          <span className="aa-brand__name">afriads<span>.</span></span>
        </Link>
        <span className="aa-app-nav__edition">MEDIA NETWORK <i /> EAST AFRICA</span>
      </div>

      <div className="aa-app-nav__workspace">
        <span className="aa-app-nav__eyebrow">Workspace</span>
        {navLinks.map(({ name, href, icon: Icon }) => (
          <Link
            key={name}
            to={href}
            className={`aa-app-nav__link ${isActiveLink(href) ? 'is-active' : ''}`}
            aria-current={isActiveLink(href) ? 'page' : undefined}
          >
            <Icon className="h-[18px] w-[18px]" strokeWidth={1.8} />
            <span>{name}</span>
            {isActiveLink(href) && <span className="aa-app-nav__active-mark" />}
          </Link>
        ))}
      </div>

      {isAdvertiser && (
        <button type="button" className="aa-app-nav__create" onClick={() => navigate('/campaigns/new')}>
          <Plus className="h-4 w-4" /> New campaign
        </button>
      )}

      <div className="aa-app-nav__bottom">
        {(isAdvertiser || isPublisher) && (
          <Link to={isAdvertiser ? '/payments' : '/payouts'} className="aa-balance">
            <span className="aa-balance__label">Available balance</span>
            <span className="aa-balance__value">
              KES {userBalance.toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </Link>
        )}

        <div className="aa-account">
          <span className="aa-account__avatar">{initials}</span>
          <span className="aa-account__copy">
            <span>{displayName}</span>
            <small>{user?.user_type || 'Member'}</small>
          </span>
          <div className="aa-account__actions">
            <Notifications />
            <button type="button" onClick={() => setIsProfileOpen(!isProfileOpen)} aria-label="Account options">
              <ChevronDown className="h-4 w-4" />
            </button>
          </div>
        </div>

        {isProfileOpen && (
          <div className="aa-account-menu">
            <p>{user?.email}</p>
            <Link to={homePath} onClick={() => setIsProfileOpen(false)}>Open workspace</Link>
            <button type="button" onClick={handleLogout}><LogOut className="h-4 w-4" /> Sign out</button>
          </div>
        )}
      </div>

      <div className="aa-app-nav__mobile">
        <Link to={homePath} className="aa-brand aa-brand--inverse" aria-label="AfriAds workspace">
          <span className="aa-brand__mark">A</span>
          <span className="aa-brand__name">afriads<span>.</span></span>
        </Link>
        <div className="aa-app-nav__mobile-actions">
          <Notifications />
          <button
            type="button"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            aria-label={isMenuOpen ? 'Close navigation' : 'Open navigation'}
            aria-expanded={isMenuOpen}
          >
            {isMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {isMenuOpen && (
        <div className="aa-app-nav__mobile-drawer">
          <span className="aa-app-nav__eyebrow">Workspace</span>
          {navLinks.map(({ name, href, icon: Icon }) => (
            <Link key={name} to={href} onClick={() => setIsMenuOpen(false)} className="aa-app-nav__link">
              <Icon className="h-[18px] w-[18px]" />
              {name}
            </Link>
          ))}
          {isAdvertiser && (
            <Link to="/campaigns/new" onClick={() => setIsMenuOpen(false)} className="aa-app-nav__create">
              <Plus className="h-4 w-4" /> New campaign
            </Link>
          )}
          <div className="aa-app-nav__mobile-user">
            <span>{displayName} · {user?.user_type}</span>
            <button type="button" onClick={handleLogout}><LogOut className="h-4 w-4" /> Sign out</button>
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
