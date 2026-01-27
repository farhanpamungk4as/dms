import React, { useState, useEffect } from "react";
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from "@/hooks/useAuth";
import Image from "next/image";

type ExpandedMenus = {
  dashboard: boolean;
  user: boolean;
  logs: boolean;
  shift_attendance: boolean;
  pjp: boolean;
  master_product: boolean;
  pricelist: boolean;
  inventory: boolean;
  customer: boolean;
  sub_customer: boolean;
  customer_registration: boolean; 
  sub_customer_registration: boolean;
  sales: boolean;
  sub_sales: boolean;
  data_import: boolean;
  isexpanded: boolean;
};

export default function Sidebar() {
  const { logout } = useAuth();
  type MenuKey = keyof ExpandedMenus;
  const router = useRouter();
  const pathname = usePathname();

  const sidebarMenus = [
    {
      id: 'dashboard',
      title: 'Dashboard',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2H5a2 2 0 00-2-2z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5v14" />
        </svg>
      ),
      hasChildren: true,
      children: [
        { id: 'overview', title: 'Overview', path: '/dashboard' },
      ]
    },

    {
      id: 'user',
      title: 'User',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
        </svg>
      ),
      hasChildren: true,
      children: [
        { id: 'user_list', title: 'User List', path: '/dashboard/user/user-list' },
        { id: 'role_privilege', title: 'Role & Privilege', path: '/dashboard/user/role-and-privilege' },
      ]
    },
    {
      id: 'userr',
      title: 'Role & Permission',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
        </svg>
      ),
      hasChildren: true,
      children: [
        { id: 'role_privilege', title: 'Permission', path: '/dashboard/user/permission' },
        { id: 'branch', title: 'Branch Restriction', path: '/dashboard/user/branch-restriction' },
        { id: 'role', title: 'Role Permission', path: '/dashboard/user/role-permission' },
      ]
    },
    {
      id: 'logs',
      title: 'Log',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
        </svg>
      ),
      hasChildren: true,
      children: [
        { id: 'activity_logs', title: 'Integration Logs', path: '/dashboard/log/integration-log'},
      ]
    },
    {
      id: 'shift_attendance',
      title: 'Shift & Attendance',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      ),
      hasChildren: true,
      children: [
        { id: 'shift_master', title: 'Shift Master', path: '/dashboard/shift-attendance/shift-master' },
        { id: 'shift_schedule', title: 'Shift Schedule', path: '/dashboard/shift-attendance/shift-schedule' },
        { id: 'attendance_list', title: 'Attendance Logs', path: '/dashboard/shift-attendance/attendance-logs' },
        { id: 'attendance_report', title: 'Attendance Record', path: '/dashboard/shift-attendance/attendance-record' },
        { id: 'attendance_report', title: 'Generate Attendance', path: '/dashboard/shift-attendance/generate-attendance' },
      ]
    },
    {
      id: 'pjp',
      title: 'PJP',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
        </svg>
      ),
      hasChildren: true,
      children: [
        { id: 'pjp_schedules', title: 'PJP Schedules', path: '/dashboard/pjp/pjp-list' },
        { id: 'pjp_master', title: 'PJP Master', path: '/dashboard/pjp/pjp-master' },
        { id: 'pjp_calls', title: 'PJP Calls', path: '/dashboard/pjp/pjp-calls' },
        { id: 'pjp_report', title: 'PJP Report', path: '/dashboard/pjp/pjp-report' },
        { id: 'pjp_generator', title: 'PJP Generator', path: '/dashboard/pjp/pjp-generator' },
        { id: 'pjp_live', title: 'PJP Live Tracking', path: '/dashboard/pjp/pjp-live-tracking' },
      ]
    },
    {
      id: 'master_product',
      title: 'Master Product',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
        </svg>
      ),
      hasChildren: true,
      children: [
        { id: 'item_category', title: 'Item Category', path: '/dashboard/item/item-group-list' },
        { id: 'item_brand', title: 'Item Brand', path: '/dashboard/item/item-brand-list' },
        { id: 'item_list', title: 'Item List', path: '/dashboard/item/item-list'},
      ]
    },
    {
      id: 'pricelist',
      title: 'Price Management',
      icon: (
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
          <circle cx="12" cy="12" r="9" strokeWidth={1.5} />
        </svg>
      ),
      hasChildren: true,
      children: [
        { id: 'pricelist_management', title: 'Pricelist ', path: '/dashboard/price-list/price-list' },
        { id: 'item-price', title: 'Item Price', path: '/dashboard/item-price' },
      ]
    },
    {
      id: 'inventory',
      title: 'Inventory',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
        </svg>
      ),
      hasChildren: true,
      children: [
        { id: 'warehouse_list', title: 'Warehouse List', path: '/dashboard/inventory/warehouse-list' },
        { id: 'Stock Take', title: 'Stock Take', path: '/dashboard/inventory/stock-take-list' },
        { id: 'Stock Entry', title: 'Stock Entry', path: '/dashboard/inventory/stock-entry-list' },
        { id: 'Stock Positiions', title: 'Stock Positions', path: '/dashboard/inventory/stock-positions-list' },
        { id: 'Stock Movements', title: 'Stock Movements', path: '/dashboard/inventory/stock-movements-list' },
      ]
    },
    {
      id: 'customer',
      title: 'Customer',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
      ),
      hasChildren: true,
      children: [
        { id: 'customer_list', title: 'Customer List', path: '/dashboard/customer/customer-list' },
        { id: 'customer_group', title: 'Customer Group', path: '/dashboard/customer/customer-group' },
        { id: 'customer_category', title: 'Customer Category', path: '/dashboard/customer/customer-category-list' },
        { id: 'TOPs', title: 'Customer Map', path: '/dashboard/customer/customer-mapping' },
        { id: 'sub_customer_list', title: 'Sub-Customer List', path: '/dashboard/subcustomer/subcustomer-list' },
        { id: 'distributor_agent', title: 'Distributor', path: '/dashboard/customer/distributor' },
        { id: 'branch', title: 'Branch', path: '/dashboard/branch/branch-list' },
        { id: 'TOP', title: 'Terms-of-payment', path: '/dashboard/TOP/TOP-list' },

      ]
    },
    {
      id: 'customer_registration',
      title: 'Registration',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
        </svg>
      ),
      hasChildren: true,
      children: [
        { id: 'registration_list', title: 'Registration List', path: '/dashboard/customer-registration' },
        { id: 'sub_registration_list', title: 'Sub-Registration List', path: '/dashboard/sub-customer-registration' },
      ]
    },
    {
      id: 'sales',
      title: 'Sales',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
        </svg>
      ),
      hasChildren: true,
      children: [
        { id: 'sales_list', title: 'Sales Order', path: '/dashboard/sales/sales-order' },
        { id: 'sales_list', title: 'Sub Sales Order', path: '/dashboard/sales/sub-sales-order' },
      ]
    },
     {
      id: 'report',
      title: 'Report',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
        </svg>
      ),
      hasChildren: true,
      children: [
        { id: 'sales_report', title: 'Sales Report', path: '/dashboard/report/sales-report' },
        { id: 'salesman_performance_report', title: 'Salesman Performance Report', path: '/dashboard/report/sales-performance-report' },
      ]
    },
    {
      id: 'data_import',
      title: 'Data-Import',
      path: '/dashboard/data-import',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
        </svg>
      ),  

    },
       {
      id: 'master_settings',
      title: 'Master Settings',
      icon: (
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
        </svg>
      ),
      hasChildren: true,
      children: [
        { id: 'master_settings', title: 'Master Settings', path: '/dashboard/master-settings/master-settings-list'},
        { id: 'master_settingss', title: 'Module Settings', path: '/dashboard/module'},
        { id: 'master_settingss', title: 'Naming Series Settings', path: '/dashboard/naming-series'},
      ]
    },
  ];

  const findParentMenu = (path: string) => {
    for (const menu of sidebarMenus) {
      if (menu.hasChildren && menu.children) {
        const childFound = menu.children.some(child => child.path === path);
        if (childFound) {
          return menu.id;
        }
      }
    }
    return null;
  };

  const initializeExpandedMenus = () => {
    const initialState: ExpandedMenus = {
      dashboard: false,
      user: false,
      logs: false,
      shift_attendance: false,
      pjp: false,
      master_product: false,
      pricelist: false,
      inventory: false,
      customer: false,
      sub_customer: false,
      customer_registration: false,
      sub_customer_registration: false,
      sales: false,
      sub_sales: false,
      data_import: false,
      isexpanded: false
    };


    const parentMenuId = findParentMenu(pathname);
    if (parentMenuId) {
      initialState[parentMenuId as keyof ExpandedMenus] = true;
    }

    return initialState;
  };
  
  const [expandedMenus, setExpandedMenus] = useState<ExpandedMenus>(initializeExpandedMenus);

  // Auto-expand parent menu when pathname changes
  useEffect(() => {
    const parentMenuId = findParentMenu(pathname);
    if (parentMenuId) {
      setExpandedMenus(prev => ({
        ...prev,
        [parentMenuId]: true
      }));
    }
  }, [pathname]);

  const handleLogout = async () => {
    try {
      const result = await logout();
      console.log(`resulttttt${result?.success}`)
      if (result?.success == true) {
        router.push('/login')
      }
    } catch (err) {
      console.error('Logout failed:', err);
    }
  };

  const toggleMenu = (menuId: string) => {
    setExpandedMenus(prev => ({
      ...prev,
      [menuId as keyof ExpandedMenus]: !prev[menuId as keyof ExpandedMenus]
    }));
  };

  const handleMenuClick = (menu: any) => {
    if (menu.hasChildren) {
      toggleMenu(menu.id);
    } else {
      router.push(menu.path);
    }
  };

  const handleSubmenuClick = (child: any) => {
    router.push(child.path);
  };

  const renderMenuItem = (menu: any, isChild = false) => {
    // Check if current item or any of its children is active
    const isDirectlyActive = pathname === menu.path;
    const isChildActive = menu.hasChildren && menu.children?.some((child: any) => pathname === child.path);
    const isActive = isDirectlyActive || (isChild && isDirectlyActive);
    const isParentActive = !isChild && isChildActive;
    
    const isExpanded = expandedMenus[menu.id as MenuKey];

    return (
      <div key={menu.id} className="relative">
        <button
          type="button"
          onClick={() => {
            if (isChild) {
              handleSubmenuClick(menu);
            } else {
              handleMenuClick(menu);
            }
          }}
          className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl transition-all duration-300 ease-in-out group relative ${isChild ? 'pl-12 ml-2 mr-2' : ''} ${
            isActive 
              ? 'bg-white text-red-700 shadow-lg transform scale-[1.02]' 
              : 'text-white/80 hover:bg-white/10 hover:text-white hover:scale-[1.02]'
          }`}
          style={{
            animation: isActive ? 'slideIn 0.3s ease-out' : undefined,
          }}
        >
          <div className="flex items-center space-x-3">
            <span className={`transition-all duration-300 ${isActive || isParentActive ? 'text-red-700' : ''}`}>
              {menu.icon}
            </span>
            <span className={`font-medium text-sm transition-all duration-300 ${isActive || isParentActive ? 'font-semibold' : ''}`}>
              {menu.title}
            </span>
          </div>
          <div className="flex items-center space-x-2">
            {menu.notification && (
              <span className={`text-xs rounded-full h-5 w-5 flex items-center justify-center transition-all duration-300 ${isActive || isParentActive ? 'bg-red-700 text-white' : 'bg-blue-500 text-white'}`}>
                {menu.notification}
              </span>
            )}
            
            {menu.badge && (
              <span className={`text-xs px-2 py-1 rounded font-medium transition-all duration-300 ${isActive || isParentActive ? 'bg-red-700 text-white' : 'bg-orange-500 text-white'}`}>
                {menu.badge}
              </span>
            )}
            {menu.hasChildren && (
              <span className={`text-sm transition-all duration-300 ${isExpanded ? 'rotate-90' : ''} ${isActive || isParentActive ? 'text-red-700' : 'text-white/60'}`}>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </span>
            )}
          </div>
        </button>
        
        {/* Animated submenu container */}
        {menu.hasChildren && (
          <div 
            className={`
              overflow-hidden transition-all duration-300 ease-in-out
              ${isExpanded ? 'max-h-96 opacity-100 mt-1' : 'max-h-0 opacity-0'}
            `}
          >
            <div className="space-y-1">
              {menu.children?.map((child: any) => renderMenuItem(child, true))}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      {/* Add custom animations */}
      <style jsx>{`
        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateX(-10px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }

        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        /* Custom scrollbar styling */
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }

        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(255, 255, 255, 0.1);
          border-radius: 10px;
        }

        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.3);
          border-radius: 10px;
        }

        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.5);
        }
      `}</style>

      <div
        className="w-72 h-screen fixed left-0 top-0 z-50 flex flex-col border-r border-red-800/50 backdrop-blur-sm"
        style={{ 
          backgroundColor: '#A11116',
          background: 'linear-gradient(180deg, #A11116 0%, #8B0E13 100%)'
        }}
      >
        <div className="p-6 border-b border-red-900/30">
          <div className="flex items-center space-x-3">
            <div>
              <div className="flex justify-center items-center ml-10 -mt-5">
                <img 
                  src="/Logo.svg" 
                  alt="Logo" 
                  className="w-32 transition-transform duration-300 hover:scale-105" 
                />
              </div>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto custom-scrollbar">
          {sidebarMenus.map((menu) => renderMenuItem(menu))}
        </nav>

        <div className="p-4 border-t border-red-900/30 space-y-2">
          <button
            onClick={handleLogout}
            className="w-full flex items-center space-x-3 px-4 py-3 text-white/70 hover:bg-white/10 hover:text-white rounded-2xl transition-all duration-300 hover:scale-[1.02]"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            <span className="font-medium text-sm">Sign Out</span>
          </button>
        </div>
      </div>
    </>
  );
}