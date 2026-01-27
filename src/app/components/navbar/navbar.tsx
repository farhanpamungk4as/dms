import React, { useState, useEffect } from 'react';
import apiClient from '@/lib/config/interceptor';
import { useAuth } from '@/hooks/useAuth';

interface NavbarProps {
  onSidebarToggle?: () => void;
  isSidebarOpen?: boolean;
}

interface User {
  id: number;
  code: string;
  sales_code: string;
  employee_code: string;
  identification_number: string;
  hire_date: string;
  username: string;
  email: string;
  enabled: boolean;
  first_name: string;
  full_name: string;
  gender: string;
  birth_date: string;
  phone: string;
  location: string; 
  territory: string;
  role_id: number;
  role: string;
  user_type: string;
  created_at: string;
  updated_at: string;
}

interface ApiResponse {
  code: number;
  data: User;
  message: string;
  status: string;
}

const generateBreadcrumbs = (pathname: string) => {
  const paths = pathname.split('/').filter(p => p);
  
  const pathNameMap: { [key: string]: string } = {
    'dashboard': 'Dashboard',
    'users': 'Users',
    'products': 'Products',
    'orders': 'Orders',
    'settings': 'Settings',
    'profile': 'Profile',
    'analytics': 'Analytics',
    'reports': 'Reports',
    'inventory': 'Inventory',
    'customers': 'Customers',
    'new': 'New',
    'edit': 'Edit',
    'view': 'View',
    'list': 'List',
  };
  
  const breadcrumbs = paths.map((path, index) => {
    const href = '/' + paths.slice(0, index + 1).join('/');
    const label = pathNameMap[path.toLowerCase()] || 
                  path.charAt(0).toUpperCase() + path.slice(1).replace(/-/g, ' ');
    
    return {
      label,
      href,
      isActive: index === paths.length - 1
    };
  });
  
  // Jika di root, tambahkan Dashboard sebagai default
  if (breadcrumbs.length === 0) {
    breadcrumbs.push({
      label: 'Dashboard',
      href: '/',
      isActive: true
    });
  }
  
  return breadcrumbs;
};

// Fungsi untuk mendapatkan page title dari path
const getPageTitle = (pathname: string) => {
  const paths = pathname.split('/').filter(p => p);
  
  if (paths.length === 0) return 'Dashboard Overview';
  
  // Special cases untuk kombinasi path
  if (paths.includes('users')) {
    if (paths.includes('new')) return 'Add New User';
    if (paths.includes('edit')) return 'Edit User';
    return 'User Management';
  }
  
  if (paths.includes('products')) {
    if (paths.includes('new')) return 'Add New Product';
    if (paths.includes('edit')) return 'Edit Product';
    if (paths.includes('inventory')) return 'Product Inventory';
    return 'Product Management';
  }
  
  if (paths.includes('orders')) {
    if (paths.includes('pending')) return 'Pending Orders';
    if (paths.includes('completed')) return 'Completed Orders';
    return 'Order Management';
  }
  
  if (paths.includes('analytics')) return 'Analytics Dashboard';
  if (paths.includes('reports')) return 'Reports Center';
  if (paths.includes('settings')) return 'System Settings';
  if (paths.includes('profile')) return 'User Profile';
  
  // Default: capitalize last path segment
  const lastPath = paths[paths.length - 1];
  return lastPath.charAt(0).toUpperCase() + lastPath.slice(1).replace(/-/g, ' ');
};

// Helper function untuk mendapatkan initial dari nama
const getInitials = (name: string): string => {
  const parts = name.trim().split(' ');
  if (parts.length >= 2) {
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  }
  return name.charAt(0).toUpperCase();
};

// Helper function untuk format role
const formatRole = (role: string): string => {
  // Capitalize first letter of each word
  return role.split('_').map(word => 
    word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
  ).join(' ');
};

// Helper function untuk format date
const formatDate = (dateString: string): string => {
  if (!dateString) return '';
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString('id-ID', { 
      day: 'numeric', 
      month: 'short', 
      year: 'numeric' 
    });
  } catch {
    return dateString;
  }
};

export default function Navbar({ onSidebarToggle, isSidebarOpen = true }: NavbarProps) {
  const { logout } = useAuth();
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [currentPath, setCurrentPath] = useState('/');
  const [breadcrumbs, setBreadcrumbs] = useState<Array<{label: string, href: string, isActive: boolean}>>([]);
  const [pageTitle, setPageTitle] = useState('Dashboard Overview');
  
  // State untuk user data
  const [userData, setUserData] = useState<User | null>(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  // const handlelogout =  

  // Fetch user profile data
  const fetchUserProfile = async () => {
    setIsLoadingProfile(true);
    setProfileError(null);
    
    try {
      const response = await apiClient.get<ApiResponse>('/api/v1/profile');
      
      // FIXED TYPO: "success" not "succes"
      if (response.data.status === "success" && response.data.code === 200 && response.data.data) {
        setUserData(response.data.data);
        console.log('Profile data loaded:', response.data.data);
      } else {
        throw new Error(response.data.message || 'Failed to load profile');
      }
    } catch (error) {
      console.error('Error fetching user profile:', error);
      setProfileError(error instanceof Error ? error.message : 'Failed to load profile');
      // Fallback to default values if API fails
      setUserData(null);
    } finally {
      setIsLoadingProfile(false);
    }
  };

  // Fetch profile data on component mount
  useEffect(() => {
    fetchUserProfile();
  }, []);

  // Refresh profile when dropdown opens (optional)
  useEffect(() => {
    if (isProfileDropdownOpen && !userData && !isLoadingProfile && !profileError) {
      fetchUserProfile();
    }
  }, [isProfileDropdownOpen]);

  const notifications = [
    { id: 1, title: 'New order received', time: '2 min ago', type: 'order' },
    { id: 2, title: 'Payment confirmed', time: '5 min ago', type: 'payment' },
    { id: 3, title: 'New user registered', time: '10 min ago', type: 'user' },
  ];

  // Effect untuk mendeteksi perubahan URL
  useEffect(() => {
    // Fungsi untuk update path
    const updatePath = () => {
      const pathname = window.location.pathname;
      setCurrentPath(pathname);
      setBreadcrumbs(generateBreadcrumbs(pathname));
      setPageTitle(getPageTitle(pathname));
    };

    // Initial update
    updatePath();

    // Listen untuk popstate (browser back/forward)
    window.addEventListener('popstate', updatePath);

    // Listen untuk custom event jika menggunakan client-side routing
    window.addEventListener('pathchange', updatePath);

    // Observe untuk perubahan URL menggunakan MutationObserver
    const observer = new MutationObserver(() => {
      if (window.location.pathname !== currentPath) {
        updatePath();
      }
    });

    // Start observing
    observer.observe(document, { subtree: true, childList: true });

    // Cleanup
    return () => {
      window.removeEventListener('popstate', updatePath);
      window.removeEventListener('pathchange', updatePath);
      observer.disconnect();
    };
  }, [currentPath]);

  // Fungsi untuk handle navigation (jika menggunakan client-side routing)
  const handleNavigation = (href: string) => {
    // List of available routes (with /dashboard prefix)
    const availableRoutes = [
      '/dashboard',
      '/dashboard/users',
      '/dashboard/user-list',
      '/dashboard/products', 
      '/dashboard/orders',
      '/dashboard/analytics',
      '/dashboard/reports',
      '/dashboard/inventory',
      '/dashboard/customers',
      '/dashboard/settings',
    ];

    // Check if route is available
    const isAvailable = availableRoutes.some(route => 
      href.startsWith(route) || href === '/'
    );

    // Routes that should show coming soon
    const comingSoonRoutes = [
      '/profile',
      '/settings', 
      '/help',
      // '/notifications'
    ];

    if (comingSoonRoutes.includes(href)) {
      // Show coming soon message
      showComingSoonModal(href);
      return;
    }

    if (!isAvailable && !href.startsWith('/dashboard')) {
      // Show coming soon for unavailable routes
      showComingSoonModal(href);
      return;
    }

    // Navigate normally for available routes
    window.history.pushState({}, '', href);
    window.dispatchEvent(new Event('pathchange'));
    
    // Atau jika menggunakan React Router hooks:
    // navigate(href);
  };

  // Function to show Coming Soon modal
  const showComingSoonModal = (route: string) => {
    // Get feature name from route
    const featureName = route.split('/').pop()?.replace(/-/g, ' ') || 'Feature';
    const formattedName = featureName.charAt(0).toUpperCase() + featureName.slice(1);

    // Create modal element
    const modalHtml = `
      <div id="coming-soon-modal" style="
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0, 0, 0, 0.5);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 9999;
        animation: fadeIn 0.2s ease-out;
      ">
        <div style="
          background: white;
          border-radius: 12px;
          padding: 32px;
          max-width: 400px;
          width: 90%;
          box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
          animation: slideUp 0.3s ease-out;
        ">
          <div style="text-align: center;">
            <div style="
              width: 64px;
              height: 64px;
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              border-radius: 50%;
              margin: 0 auto 16px;
              display: flex;
              align-items: center;
              justify-content: center;
            ">
              <svg width="32" height="32" fill="white" viewBox="0 0 24 24">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
              </svg>
            </div>
            <h2 style="
              font-size: 24px;
              font-weight: 600;
              color: #1f2937;
              margin: 0 0 8px 0;
            ">Coming Soon!</h2>
            <p style="
              color: #6b7280;
              font-size: 16px;
              margin: 0 0 24px 0;
              line-height: 1.5;
            ">
              The <strong>${formattedName}</strong> feature is currently under development. 
              We're working hard to bring you this feature soon!
            </p>
            <div style="
              padding: 12px;
              background: #f3f4f6;
              border-radius: 8px;
              margin-bottom: 24px;
            ">
              <p style="
                color: #4b5563;
                font-size: 14px;
                margin: 0;
              ">
                Expected release: <strong>Q1 2025</strong>
              </p>
            </div>
            <button onclick="document.getElementById('coming-soon-modal').remove()" style="
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              color: white;
              border: none;
              padding: 12px 32px;
              border-radius: 8px;
              font-size: 16px;
              font-weight: 500;
              cursor: pointer;
              transition: transform 0.2s;
            " onmouseover="this.style.transform='scale(1.05)'" onmouseout="this.style.transform='scale(1)'">
              Got it!
            </button>
          </div>
        </div>
      </div>
      <style>
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slideUp {
          from { 
            opacity: 0;
            transform: translateY(20px);
          }
          to { 
            opacity: 1;
            transform: translateY(0);
          }
        }
      </style>
    `;

    // Remove existing modal if any
    const existingModal = document.getElementById('coming-soon-modal');
    if (existingModal) {
      existingModal.remove();
    }

    // Add modal to body
    document.body.insertAdjacentHTML('beforeend', modalHtml);

    // Add click outside to close
    setTimeout(() => {
      const modal = document.getElementById('coming-soon-modal');
      if (modal) {
        modal.addEventListener('click', (e) => {
          if (e.target === modal) {
            modal.remove();
          }
        });
      }
    }, 100);
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest('.profile-dropdown') && !target.closest('.notification-dropdown')) {
        setIsProfileDropdownOpen(false);
        // setIsNotificationOpen(false);
      }
    };

    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, []);

  // Get display values from userData or use defaults
  const displayName = userData?.full_name || userData?.first_name || userData?.username || 'Guest User';
  const displayRole = userData?.role ? formatRole(userData.role) : 'User';
  const displayInitials = userData ? getInitials(userData.full_name || userData.first_name || userData.username) : 'G';
  const userEmail = userData?.email || '';
  const userLocation = userData?.location || '';
  const userTerritory = userData?.territory || '';
  const userCode = userData?.code || '';
  const employeeCode = userData?.employee_code || '';

  return (
    <nav className={`fixed bg-white border-b border-gray-200 transition-all duration-300 z-30 ml-3 ${
      isSidebarOpen ? 'left-64' : 'left-0'
    }`}
    style={{ 
      top: '0px',
      right: '0px',
      backgroundColor: '#ffffff',
      borderBottomWidth: '1px',
      borderBottomColor: '#e5e7eb',
      height: '64px'
    }}>
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Left Section - Toggle & Breadcrumb */}
          <div className="flex items-center space-x-4">
            {/* Sidebar Toggle */}
            <button
              onClick={onSidebarToggle}
              className="p-2 rounded-lg text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors duration-200"
              aria-label="Toggle sidebar"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>

            {/* Dynamic Breadcrumb */}
            <div className="flex flex-col">
              <nav className="flex" aria-label="Breadcrumb">
                <ol className="flex items-center space-x-1 text-sm text-gray-500">
                  {breadcrumbs.map((crumb, index) => (
                    <React.Fragment key={crumb.href}>
                      {index > 0 && (
                        <li>
                          <svg className="w-4 h-4 mx-1" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z" clipRule="evenodd" />
                          </svg>
                        </li>
                      )}
                      <li>
                        {crumb.isActive ? (
                          <span className="text-gray-900 font-medium">{crumb.label}</span>
                        ) : (
                          <a 
                            href={crumb.href}
                            onClick={(e) => {
                              e.preventDefault();
                              handleNavigation(crumb.href);
                            }}
                            className="hover:text-gray-700 transition-colors cursor-pointer"
                          >
                            {crumb.label}
                          </a>
                        )}
                      </li>
                    </React.Fragment>
                  ))}
                </ol>
              </nav>
              {/* Page Title - Hidden on mobile */}
              <h1 className="hidden md:block text-xs text-gray-400 mt-1">{pageTitle}</h1>
            </div>
          </div>

          {/* Right Section - Actions & Profile */}
          <div className="flex items-center space-x-3">
            {/* Notifications */}

            {/* Settings */}
            <button 
              className="p-2 rounded-lg text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors duration-200"
              onClick={() => handleNavigation('/settings')}
              aria-label="Settings"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </button>

            {/* Profile Dropdown */}
            <div className="relative profile-dropdown">
              <button
                onClick={() => setIsProfileDropdownOpen(!isProfileDropdownOpen)}
                className="flex items-center space-x-3 p-2 rounded-lg hover:bg-gray-100 transition-colors duration-200"
              >
                <div className="w-8 h-8 bg-gradient-to-r from-blue-600 to-blue-700 rounded-full flex items-center justify-center shadow-sm">
                  {isLoadingProfile ? (
                    <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                  ) : (
                    <span className="text-white text-sm font-medium">
                      {displayInitials}
                    </span>
                  )}
                </div>
                <div className="hidden md:block text-left">
                  <div className="text-sm font-medium text-gray-900">
                    {isLoadingProfile ? (
                      <span className="inline-block bg-gray-200 animate-pulse rounded h-4 w-24"></span>
                    ) : (
                      displayName
                    )}
                  </div>
                  <div className="text-xs text-gray-500">
                    {isLoadingProfile ? (
                      <span className="inline-block bg-gray-200 animate-pulse rounded h-3 w-16 mt-1"></span>
                    ) : (
                      displayRole
                    )}
                  </div>
                </div>
                <svg className={`w-4 h-4 text-gray-400 transition-transform duration-200 ${isProfileDropdownOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {/* Profile Dropdown Menu */}
              {isProfileDropdownOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-lg border border-gray-200 z-50">
                  {/* User Info Section */}
                  {userData && (
                    <div className="px-4 py-3 border-b border-gray-200">
                      <div className="flex items-start space-x-3">
                        <div className="w-12 h-12 bg-gradient-to-r from-blue-600 to-blue-700 rounded-full flex items-center justify-center shadow-sm flex-shrink-0">
                          <span className="text-white text-sm font-medium">
                            {displayInitials}
                          </span>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-gray-900 truncate">
                            {displayName}
                          </p>
                          <p className="text-xs text-gray-600 truncate">
                            {userEmail}
                          </p>
                          <div className="mt-2 space-y-1">
                            <div className="flex items-center text-xs text-gray-500">
                              <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2" />
                              </svg>
                              <span>{employeeCode || userCode}</span>
                              {userData.sales_code && (
                                <>
                                  <span className="mx-1">•</span>
                                  <span>{userData.sales_code}</span>
                                </>
                              )}
                            </div>
                            <div className="flex items-center text-xs text-gray-500">
                              <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                              </svg>
                              <span>{displayRole}</span>
                              {userData.user_type && (
                                <>
                                  <span className="mx-1">•</span>
                                  <span className="capitalize">{userData.user_type}</span>
                                </>
                              )}
                            </div>
                            {(userLocation || userTerritory) && (
                              <div className="flex items-center text-xs text-gray-500">
                                <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                                </svg>
                                <span>{userLocation}</span>
                                {userTerritory && (
                                  <>
                                    <span className="mx-1">•</span>
                                    <span>{userTerritory}</span>
                                  </>
                                )}
                              </div>
                            )}
                            {userData.phone && (
                              <div className="flex items-center text-xs text-gray-500">
                                <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                                </svg>
                                <span>{userData.phone}</span>
                                {userData.hire_date && (
                                  <>
                                    <span className="mx-1">•</span>
                                    <span>Since {formatDate(userData.hire_date)}</span>
                                  </>
                                )}
                              </div>
                            )}
                            <div className="flex items-center text-xs">
                              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                                userData.enabled 
                                  ? 'bg-green-100 text-green-800' 
                                  : 'bg-red-100 text-red-800'
                              }`}>
                                {userData.enabled ? 'Active' : 'Inactive'}
                              </span>
                              {userData.gender && (
                                <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800 capitalize">
                                  {userData.gender}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Menu Items */}
                  <div className="py-1">
                    <a 
                      href="/profile"
                      onClick={(e) => {
                        e.preventDefault();
                        handleNavigation('/profile');
                        setIsProfileDropdownOpen(false);
                      }}
                      className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                    >
                      <div className="flex items-center space-x-2">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                        <span>View Profile</span>
                      </div>
                    </a>
                    <a 
                      href="/settings"
                      onClick={(e) => {
                        e.preventDefault();
                        handleNavigation('/settings');
                        setIsProfileDropdownOpen(false);
                      }}
                      className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                    >
                      <div className="flex items-center space-x-2">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        <span>Settings</span>
                      </div>
                    </a>
                    <a 
                      href="/help"
                      onClick={(e) => {
                        e.preventDefault();
                        handleNavigation('/help');
                        setIsProfileDropdownOpen(false);
                      }}
                      className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
                    >
                      <div className="flex items-center space-x-2">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span>Help & Support</span>
                      </div>
                    </a>
                    <div className="border-t border-gray-100"></div>
                    <button
                      onClick={() => {
                        // Reload profile data
                        fetchUserProfile();
                      }}
                      className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 transition-colors disabled:opacity-50"
                      disabled={isLoadingProfile}
                    >
                      <div className="flex items-center space-x-2">
                        {isLoadingProfile ? (
                          <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                          </svg>
                        ) : (
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                          </svg>
                        )}
                        <span>{isLoadingProfile ? 'Refreshing...' : 'Refresh Profile'}</span>
                      </div>
                    </button>
                    <div className="border-t border-gray-100"></div>
                    <a 
                      href="/logout"
                      onClick={(e) => {
                        e.preventDefault();
                        // Handle logout logic here
                        console.log('Logging out...');
                  
                        // Redirect to login page
                        window.location.href = '/login';
                      }}
                      className="block px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <div className="flex items-center space-x-2">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                        </svg>
                        <span>Sign out</span>
                      </div>
                    </a>
                  </div>

                  {/* Error Message */}
                  {profileError && (
                    <div className="px-4 py-2 bg-red-50 border-t border-red-100">
                      <p className="text-xs text-red-600">{profileError}</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}