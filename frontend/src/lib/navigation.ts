import type { NavItem } from '../types';

export const NAV_ITEMS: NavItem[] = [
  {
    id: 'home',
    label: 'Overview',
    shortLabel: 'Home',
    path: '/',
    roles: ['guest', 'user', 'organization', 'super_admin'],
  },
  {
    id: 'dashboard',
    label: 'Dashboard',
    shortLabel: 'Dash',
    path: '/dashboard',
    roles: ['user', 'organization', 'super_admin'],
  },
  {
    id: 'scanner',
    label: 'URL Scanner',
    shortLabel: 'Scan',
    path: '/scanner',
    roles: ['guest', 'user', 'organization', 'super_admin'],
  },
  {
    id: 'history',
    label: 'Scan History',
    shortLabel: 'History',
    path: '/history',
    roles: ['user', 'organization', 'super_admin'],
  },
  {
    id: 'reports',
    label: 'Threat Reports',
    shortLabel: 'Reports',
    path: '/reports',
    roles: ['user', 'organization', 'super_admin'],
  },
  {
    id: 'explorer',
    label: 'Blockchain Explorer',
    shortLabel: 'Chain',
    path: '/explorer',
    roles: ['guest', 'user', 'organization', 'super_admin'],
  },
  {
    id: 'ai-evidence',
    label: 'AI Evidence',
    shortLabel: 'AI',
    path: '/ai-evidence',
    roles: ['user', 'organization', 'super_admin'],
  },
  {
    id: 'organization',
    label: 'Organization',
    shortLabel: 'Org',
    path: '/organization',
    roles: ['organization', 'super_admin'],
  },
  {
    id: 'admin',
    label: 'Super Admin',
    shortLabel: 'Admin',
    path: '/admin',
    roles: ['super_admin'],
  },
];

export const PHASE_ROUTES = [
  { path: '/', name: 'Public Landing Page', phase: 8 },
  { path: '/auth', name: 'Login & Registration', phase: 3 },
  { path: '/dashboard', name: 'User Dashboard', phase: 7 },
  { path: '/scanner', name: 'URL Scanner', phase: 4 },
  { path: '/history', name: 'Scan History', phase: 4 },
  { path: '/reports', name: 'Threat Reports', phase: 5 },
  { path: '/ai-evidence', name: 'AI Evaluation & Evidence', phase: 7 },
  { path: '/organization', name: 'Organization Dashboard', phase: 7 },
  { path: '/explorer', name: 'Blockchain Explorer', phase: 6 },
  { path: '/admin', name: 'Super Admin Dashboard', phase: 7 },
  { path: '/profile', name: 'Profile & Settings', phase: 3 },
];
