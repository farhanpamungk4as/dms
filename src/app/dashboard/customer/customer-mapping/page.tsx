'use client';

import { useState, useEffect, useRef } from 'react';
import { Button, Input, Select, Space, message, Spin, Radio, Card } from 'antd';
import { SearchOutlined, LeftOutlined, UnorderedListOutlined, EnvironmentOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter } from "next/navigation";
import API_CONFIG from '@/lib/config/api-config';

const { Option } = Select;

// Declare google types untuk TypeScript
declare global {
  interface Window {
    google: any;
    markerClick: (userId: number) => void;
  }
}

interface User {
  is_active_transaction: boolean;
  id: number;
  territory: string;
  address: string;
  name: string;
  code: string;
  disable: boolean;
  customer_mapping: string;
  latitude?: string | number;
  longitude?: string | number;
  branch: {
    id: number;
    code: string;
    name: string;
    address: string;
  };
  customer_coverages: any[];
}

interface ApiResponse {
  pagination: {
    page: number;
    limit: number;
    total_pages: number;
    total: number;
  };
  total: number;
  code: number;
  data: User[];
  message: string;
  status: string;
}

type Branch = {
  id: number;
  code: string;
  name: string;
  address: string;
  territory: string;
  distributor_id: number;
  distributor_code: string;
  created_at: string;
  created_by: number;
  updated_at: string;
  updated_by: number;
  deleted_at: string | null;
  deleted_by: number | null;
  distributor: {
    id: number;
    code: string;
    name: string;
    address: string;
    created_at: string;
    created_by: number;
    updated_at: string;
    updated_by: number;
    deleted_at: string | null;
  };
};

type BranchResponse = {
  code: number;
  status: string;
  message: string;
  data: Branch[];
};

interface Salesman {
  id: number;
  name: string;
  email: string;
  role: string;
  created_at: string;
  updated_at: string;
  full_name: string;
}

interface ApiResponseSalesman {
  code: number;
  status: string;
  message: string;
  data: Salesman[];
}

type ViewMode = 'transaction' | 'branch';

// Color palette untuk branch (20 warna berbeda)
const BRANCH_COLORS = [
  '#EF4444', '#3B82F6', '#10B981', '#F59E0B', '#8B5CF6',
  '#EC4899', '#14B8A6', '#F97316', '#6366F1', '#84CC16',
  '#06B6D4', '#F43F5E', '#8B5A2B', '#6B7280', '#DC2626',
  '#7C3AED', '#059669', '#D97706', '#BE185D', '#0891B2',
];

// Transaction status colors
const TRANSACTION_COLORS = {
  active: '#10B981',    // Green
  inactive: '#EF4444'   // Red
};

// Function to get color for branch
const getBranchColor = (branchId: number, allBranches: Branch[]): string => {
  const index = allBranches.findIndex(b => b.id === branchId);
  return BRANCH_COLORS[index % BRANCH_COLORS.length];
};

// Simple Google Maps component
const GoogleMap = ({ 
  users, 
  onMarkerClick, 
  viewMode,
  allBranches 
}: { 
  users: User[], 
  onMarkerClick: (user: User) => void,
  viewMode: ViewMode,
  allBranches: Branch[]
}) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<any>(null);
  const [markers, setMarkers] = useState<any[]>([]);

  // Function to create SVG marker
  const createMarkerSVG = (color: string, label?: string): string => {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40">
      <circle cx="20" cy="20" r="18" fill="${color}" stroke="white" stroke-width="3"/>
      ${label ? `<text x="20" y="26" text-anchor="middle" fill="white" font-size="14" font-weight="bold">${label}</text>` : ''}
    </svg>`;
  };

  useEffect(() => {
    // Load Google Maps script
    const loadGoogleMaps = () => {
      if (window.google && window.google.maps) {
        initializeMap();
        return;
      }

      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=AIzaSyAiztnO2LF7V1061-lmIQNByOJkjzMwHzQ&libraries=places`;
      script.async = true;
      script.defer = true;
      script.onload = initializeMap;
      script.onerror = () => {
        console.error('Failed to load Google Maps script');
        message.error('Failed to load Google Maps. Please check your API key.');
      };
      document.head.appendChild(script);
    };

    const initializeMap = () => {
      if (!mapRef.current) return;

      const googleMap = new window.google.maps.Map(mapRef.current, {
        center: { lat: -6.2088, lng: 106.8458 }, // Jakarta
        zoom: 10,
        styles: [
          {
            featureType: "poi",
            elementType: "labels",
            stylers: [{ visibility: "on" }]
          }
        ]
      });

      setMap(googleMap);
    };

    loadGoogleMaps();

    return () => {
      // Cleanup markers when component unmounts
      markers.forEach(marker => marker.setMap(null));
    };
  }, []);

  useEffect(() => {
    if (!map || !window.google) return;

    // Clear existing markers
    markers.forEach(marker => marker.setMap(null));
    const newMarkers: any[] = [];

    console.log('Displaying markers for:', users.length, 'customers in', viewMode, 'mode');

    users.forEach(user => {
      // Double check branch exists (safety check)
      if (!user.branch || !user.branch.id) return;
      
      const lat = parseFloat(user.latitude as string);
      const lng = parseFloat(user.longitude as string);
      
      // Determine color based on view mode
      let markerColor: string;
      let markerLabel: string = '';
      
      if (viewMode === 'transaction') {
        markerColor = user.is_active_transaction ? TRANSACTION_COLORS.active : TRANSACTION_COLORS.inactive;
        markerLabel = user.is_active_transaction ? '✓' : '✗';
      } else {
        markerColor = getBranchColor(user.branch.id, allBranches);
      }
      
      const marker = new window.google.maps.Marker({
        position: { lat, lng },
        map: map,
        title: user.name,
        icon: {
          url: 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(
            createMarkerSVG(markerColor, markerLabel)
          ))),
          scaledSize: new window.google.maps.Size(40, 40),
          anchor: new window.google.maps.Point(20, 20)
        }
      });

      const infoWindow = new window.google.maps.InfoWindow({
        content: `
          <div style="min-width: 220px; padding: 10px;">
            <h3 style="font-weight: bold; margin-bottom: 8px; color: ${markerColor};">${user.name}</h3>
            <p style="margin: 4px 0; font-size: 12px;"><strong>Code:</strong> ${user.customer_mapping || '-'}</p>
            <p style="margin: 4px 0; font-size: 12px;">
              <strong>Branch:</strong> 
              <span style="color: ${viewMode === 'branch' ? markerColor : '#1890ff'}; font-weight: bold;">${user.branch?.name || '-'}</span>
            </p>
            <p style="margin: 4px 0; font-size: 12px;"><strong>Address:</strong> ${user.address || '-'}</p>
            <p style="margin: 4px 0; font-size: 12px;">
              <strong>Transaction Status:</strong> 
              <span style="color: ${user.is_active_transaction ? '#059669' : '#DC2626'}; margin-left: 4px;">
                ${user.is_active_transaction ? '✓ Active' : '✗ Inactive'}
              </span>
            </p>
            <p style="margin: 4px 0; font-size: 12px;">
              <strong>Customer Status:</strong> 
              <span style="color: ${!user.disable ? '#059669' : '#DC2626'}; margin-left: 4px;">
                ${!user.disable ? 'Active' : 'Inactive'}
              </span>
            </p>
            <button onclick="window.markerClick(${user.id})" 
              style="margin-top: 10px; width: 100%; background-color: ${markerColor}; color: white; 
                     border: none; padding: 8px 12px; border-radius: 6px; cursor: pointer; font-size: 13px; font-weight: 500;">
              View Details
            </button>
          </div>
        `
      });

      marker.addListener('click', () => {
        infoWindow.open(map, marker);
      });

      newMarkers.push(marker);
    });

    setMarkers(newMarkers);

    // Fit bounds to show all markers hanya jika ada markers
    if (newMarkers.length > 0) {
      const bounds = new window.google.maps.LatLngBounds();
      newMarkers.forEach(marker => {
        const position = marker.getPosition();
        if (position) bounds.extend(position);
      });
      map.fitBounds(bounds, { padding: 50 });
    } else {
      // Default ke Jakarta jika tidak ada markers
      map.setCenter({ lat: -6.2088, lng: 106.8458 });
      map.setZoom(10);
    }
  }, [map, users, viewMode, allBranches, onMarkerClick]);

  return (
    <div 
      ref={mapRef} 
      style={{ 
        height: '100%', 
        width: '100%',
        borderRadius: '8px'
      }} 
    />
  );
};

// Map Legend Component
const MapLegend = ({ viewMode, branches, users }: { viewMode: ViewMode, branches: Branch[], users: User[] }) => {
  if (viewMode === 'transaction') {
    // Transaction Status Legend
    const activeCount = users.filter(u => u.is_active_transaction).length;
    const inactiveCount = users.filter(u => !u.is_active_transaction).length;
    
    return (
      <div style={{
        position: 'absolute',
        bottom: '20px',
        left: '20px',
        backgroundColor: 'white',
        padding: '16px',
        borderRadius: '8px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
        minWidth: '200px',
        zIndex: 1000
      }}>
        <h4 style={{ margin: '0 0 12px 0', fontSize: '14px', fontWeight: 'bold', color: '#374151' }}>
          Transaction Status
        </h4>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '24px',
              height: '24px',
              borderRadius: '50%',
              backgroundColor: TRANSACTION_COLORS.active,
              border: '2px solid white',
              boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white',
              fontSize: '14px',
              fontWeight: 'bold',
              flexShrink: 0
            }}>✓</div>
            <div>
              <div style={{ fontSize: '13px', color: '#374151', fontWeight: '500' }}>Active Transaction</div>
              <div style={{ fontSize: '11px', color: '#6B7280' }}>{activeCount} customers</div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '24px',
              height: '24px',
              borderRadius: '50%',
              backgroundColor: TRANSACTION_COLORS.inactive,
              border: '2px solid white',
              boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'white',
              fontSize: '14px',
              fontWeight: 'bold',
              flexShrink: 0
            }}>✗</div>
            <div>
              <div style={{ fontSize: '13px', color: '#374151', fontWeight: '500' }}>No Active Transaction</div>
              <div style={{ fontSize: '11px', color: '#6B7280' }}>{inactiveCount} customers</div>
            </div>
          </div>
        </div>
      </div>
    );
  } else {
    // Branch Legend
    // Get unique branches from users
    const userBranchIds = new Set(users.map(u => u.branch?.id).filter(Boolean));
    const displayBranches = branches.filter(b => userBranchIds.has(b.id));
    
    return (
      <div style={{
        position: 'absolute',
        bottom: '20px',
        left: '20px',
        backgroundColor: 'white',
        padding: '16px',
        borderRadius: '8px',
        boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
        maxHeight: '300px',
        overflowY: 'auto',
        minWidth: '220px',
        zIndex: 1000
      }}>
        <h4 style={{ margin: '0 0 12px 0', fontSize: '14px', fontWeight: 'bold', color: '#374151' }}>
          Branch Legend ({displayBranches.length})
        </h4>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {displayBranches.map((branch) => {
            const color = getBranchColor(branch.id, branches);
            const count = users.filter(u => u.branch?.id === branch.id).length;
            return (
              <div key={branch.id} style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div style={{
                  width: '20px',
                  height: '20px',
                  borderRadius: '50%',
                  backgroundColor: color,
                  border: '2px solid white',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                  flexShrink: 0
                }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: '12px', color: '#374151', fontWeight: '500' }}>
                    {branch.code ? `${branch.code} - ${branch.name}` : branch.name}
                  </div>
                  <div style={{ fontSize: '10px', color: '#6B7280' }}>{count} customers</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }
};

export default function CustomerMapPage() {
  const router = useRouter();
  
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchName, setSearchName] = useState('');
  const [searchCode, setSearchCode] = useState('');
  const [territoryFilter, setTerritoryFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [branch, setBranch] = useState<Branch[]>([]);
  const [salesman, setSalesman] = useState<Salesman[]>([]);
  const [salesmanfilter, setSalesmanFilter] = useState<number | null>(null);
  const [viewMode, setViewMode] = useState<'map' | 'list'>('map');
  const [searchTimeout, setSearchTimeout] = useState<NodeJS.Timeout | null>(null);
  
  // View mode state
  const [mapViewMode, setMapViewMode] = useState<ViewMode>('transaction');

  const handleMarkerClick = (user: User) => {
    router.push(`/dashboard/customer/customer-list/edit-customer/${user.id}`);
  };

  // Add global click handler
  useEffect(() => {
    window.markerClick = (userId: number) => {
      const clickedUser = users.find(u => u.id === userId);
      if (clickedUser) {
        handleMarkerClick(clickedUser);
      }
    };

    return () => {
      // Cleanup
      window.markerClick = undefined as any;
    };
  }, [users]);

  useEffect(() => {
    fetchUsers();
    fetchbranch();
  }, []);

  useEffect(() => {
    if (searchTimeout) {
      clearTimeout(searchTimeout);
    }
    
    const timeout = setTimeout(() => {
      fetchUsers();
    }, 500);

    setSearchTimeout(timeout);

    return () => {
      if (timeout) clearTimeout(timeout);
    };
  }, [searchName, searchCode]);

  useEffect(() => {
    const fetchCalls = async () => {
      try {
        const response = await apiClient.get<ApiResponseSalesman>('/api/v1/users');
        if (response.data.data) {
          setSalesman(response.data.data);
        }
      } catch (error) {
        console.error('Error fetching calls:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchCalls();
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [statusFilter, territoryFilter, salesmanfilter]);

  const buildApiUrl = () => {
    const params = new URLSearchParams();
    
    if (searchName.trim()) {
      params.append('name', searchName.trim());
    }
    
    if (searchCode.trim()) {
      params.append('code', searchCode.trim());
    }
    
    if (territoryFilter && territoryFilter !== 'All Branch') {
      params.append('branch_id', territoryFilter);
    }

    if (salesmanfilter) {
      params.append('salesman_id', salesmanfilter.toString());
    }
    
    if (statusFilter && statusFilter !== 'All Status') {
      params.append('status', statusFilter.toLowerCase());
    }
    
    return `/api/v1/distribution-points?${params.toString()}`;
  };

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const url = buildApiUrl();
      
      const response = await apiClient.get<ApiResponse>(url);
      
      if (response.data.status === 'success') {
        const usersData = response.data.data || [];
        
        // Filter langsung: hanya ambil yang punya koordinat valid DAN branch valid
        const validUsers = usersData.filter(user => {
          // Validasi branch
          if (!user.branch || !user.branch.id) return false;
          
          const lat = user.latitude;
          const lng = user.longitude;
          
          // Cek jika tidak ada value, null, undefined, atau string kosong
          if (!lat || !lng || lat === "" || lng === "") return false;
          
          // Cek jika nilainya "0" atau 0 (reject koordinat 0,0)
          if (lat === "0" || lng === "0" || lat === 0 || lng === 0) return false;
          
          // Coba konversi ke number
          const latNum = parseFloat(String(lat));
          const lngNum = parseFloat(String(lng));
          
          // Validasi angka yang valid dan dalam range yang masuk akal
          if (isNaN(latNum) || isNaN(lngNum)) return false;
          if (latNum < -90 || latNum > 90) return false;
          if (lngNum < -180 || lngNum > 180) return false;
          
          // Filter khusus untuk Indonesia
          // Indonesia latitude: -11° sampai 6°, longitude: 95° sampai 141°
          if (latNum < -11 || latNum > 6) return false;
          if (lngNum < 95 || lngNum > 141) return false;
          
          return true;
        });
        
        setUsers(validUsers);
        console.log(`Filtered: ${validUsers.length} valid customers out of ${usersData.length} total`);
        
      } else {
        message.error(response.data.message || 'Failed to fetch customers');
        setUsers([]);
      }
    } catch (error: any) {
      console.error('Error fetching users:', error);
      if (error.response?.status === 404) {
        setUsers([]);
      } else {
        message.error('Failed to fetch customers');
        setUsers([]);
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchbranch = async () => {
    try {
      setLoading(true);
      const response = await apiClient.get<BranchResponse>('/api/v1/branches');
      if (response.data.data) {
        setBranch(response.data.data || []);
      }
    } catch (error) {
      console.error('Error fetching branch', error);
    } finally {
      setLoading(false);
    }
  };

  const clearFilters = () => {
    setSearchName('');
    setSearchCode('');
    setTerritoryFilter('');
    setStatusFilter('');
    setSalesmanFilter(null);
  };

  return (
    <div style={{ backgroundColor: '#F5EFE6' }} className="flex h-screen">
      <Sidebar />
      
      <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
        <Navbar />
        
        <main className="flex-1 overflow-y-auto p-6 pt-23">
          <div className="flex items-center justify-between mb-6">
            <Button 
              type="text" 
              icon={<LeftOutlined />}
              className="flex items-center text-gray-600 hover:text-gray-800"
              style={{ fontSize: '14px' }}
              onClick={() => router.push('/dashboard')}
            >
              Back
            </Button>
            
            <Space>
              <Button
                icon={viewMode === 'map' ? <UnorderedListOutlined /> : <EnvironmentOutlined />}
                onClick={() => setViewMode(viewMode === 'map' ? 'list' : 'map')}
                style={{ 
                  height: '36px',
                  borderRadius: '6px'
                }}
              >
                {viewMode === 'map' ? 'List View' : 'Map View'}
              </Button>
              
              <Button 
                type="primary"
                style={{ 
                  backgroundColor: '#ef4444', 
                  borderColor: '#F97316',
                  fontSize: '14px',
                  fontWeight: '500',
                  height: '36px',
                  borderRadius: '6px'
                }}
                className="hover:bg-orange-600"
                onClick={() => router.push('/dashboard/customer/customer-list/add-customer')}
              >
                Add New Customer
              </Button>
            </Space>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">

            {/* View Mode Selector */}
         <Card 
  size="small" 
  className="mb-6"
  style={{ 
    background: 'linear-gradient(135deg, #991b1b 0%, #b91c1c 100%)',
    border: 'none',
    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)'
  }}
>
  <div className="flex items-center justify-between">
    <div>
      <h3 className="text-white text-base font-bold mb-1">Map View Mode</h3>
    </div>
    <Radio.Group 
      value={mapViewMode} 
      onChange={(e) => setMapViewMode(e.target.value)}
      buttonStyle="solid"
      size="large"
    >
      <Radio.Button 
        value="transaction"
        style={{
          fontWeight: '500',
          background: mapViewMode === 'transaction' ? '#ef4444' : '#fff',
          color: mapViewMode === 'transaction' ? '#fff' : '#374151',
          borderColor: mapViewMode === 'transaction' ? '#ef4444' : '#d1d5db',
          transition: 'all 0.3s ease'
        }}
      >
        Transaction Status
      </Radio.Button>

      <Radio.Button 
        value="branch"
        style={{
          fontWeight: '500',
          background: mapViewMode === 'branch' ? '#ef4444' : '#fff',
          color: mapViewMode === 'branch' ? '#fff' : '#374151',
          borderColor: mapViewMode === 'branch' ? '#ef4444' : '#d1d5db',
          transition: 'all 0.3s ease'
        }}
      >
        By Branch
      </Radio.Button>
    </Radio.Group>
  </div>
</Card>
            <div className="mb-4 p-4 bg-blue-50 rounded-lg">
              <div className="flex gap-6">
                <div>
                  <span className="text-gray-600 text-sm">Total Customers: </span>
                  <span className="font-semibold text-gray-800">{users.length}</span>
                </div>
                <div>
                  <span className="text-gray-600 text-sm">View Mode: </span>
                  <span className="font-semibold text-indigo-600">
                    {mapViewMode === 'transaction' ? 'Transaction Status' : 'Branch Colors'}
                  </span>
                </div>
              </div>
              <p className="text-xs text-gray-500 mt-2">
                {mapViewMode === 'transaction' 
                  ? '* Green markers = Active transaction, Red markers = No active transaction' 
                  : '* Each branch has a unique color. Check legend for details.'
                }
              </p>
            </div>

            {loading ? (
              <div className="flex items-center justify-center h-96">
                <Spin size="large" />
                <span className="ml-3 text-gray-600">Loading customers...</span>
              </div>
            ) : (
              <div 
                style={{ 
                  height: '600px', 
                  width: '100%', 
                  borderRadius: '8px', 
                  overflow: 'hidden',
                  backgroundColor: '#e5e7eb',
                  position: 'relative'
                }}
              >
                <GoogleMap 
                  users={users} 
                  onMarkerClick={handleMarkerClick}
                  viewMode={mapViewMode}
                  allBranches={branch}
                />
                
                {/* Map Legend */}
                <MapLegend viewMode={mapViewMode} branches={branch} users={users} />
                
                {/* Message jika tidak ada customers */}
                {users.length === 0 && !loading && (
                  <div className="absolute inset-0 flex items-center justify-center bg-gray-100 bg-opacity-80">
                    <div className="bg-white p-6 rounded-lg shadow-lg text-center">
                      <p className="text-gray-600 text-lg mb-2">📍 No customers with valid coordinates found</p>
                      <p className="text-gray-500 text-sm">
                        Make sure customers have valid latitude/longitude data
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="mt-8 text-center text-sm text-gray-500">
            Copyright © 2025 Rama Putra Djaya. All Rights Reserved
          </div>
        </main>
      </div>
    </div>
  );
}