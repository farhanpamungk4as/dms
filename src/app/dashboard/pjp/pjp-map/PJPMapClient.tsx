'use client';

import { useState, useEffect, useRef } from 'react';
import { Button, Input, Select, Space, Modal, message, Spin, Card } from 'antd';
import { SearchOutlined, LeftOutlined, UnorderedListOutlined, EnvironmentOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter } from "next/navigation";
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';

// Set Mapbox access token
mapboxgl.accessToken = 'pk.eyJ1Ijoia3VqYW5nNDUzMSIsImEiOiJjbWc2MGh5YWUwNnE0MnFwd2g0ZmNpaGdvIn0.HaifQA7B18ZFvm9CWl549Q';

const { Option } = Select;

interface User {
  id: number;
  territory: string;
  address: string;
  name: string;
  code: string;
  disable: boolean;
  customer_mapping: string;
  latitude?: number;
  longitude?: number;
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

export default function CustomerMapPage() {
  const router = useRouter();
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const markers = useRef<mapboxgl.Marker[]>([]);
  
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
  const [selectedCustomer, setSelectedCustomer] = useState<User | null>(null);
  const [mapCenter, setMapCenter] = useState<[number, number]>([106.8456, -6.2088]); // Default Jakarta [lng, lat]
  const [searchTimeout, setSearchTimeout] = useState<NodeJS.Timeout | null>(null);

  // Initialize map
  useEffect(() => {
    if (map.current) return; // Initialize map only once
    
    if (mapContainer.current) {
      map.current = new mapboxgl.Map({
        container: mapContainer.current,
        style: 'mapbox://styles/mapbox/streets-v12',
        center: mapCenter,
        zoom: 12
      });

      // Add navigation controls
      map.current.addControl(new mapboxgl.NavigationControl(), 'top-right');
    }

    return () => {
      if (map.current) {
        map.current.remove();
        map.current = null;
      }
    };
  }, []);

  // Update markers when users change
  useEffect(() => {
    if (!map.current) return;

    // Clear existing markers
    markers.current.forEach(marker => marker.remove());
    markers.current = [];

    // Add new markers
    const customersWithCoords = users.filter(
      (user) => user.latitude && user.longitude
    );

    customersWithCoords.forEach((user) => {
      // Create popup content
      const popupContent = document.createElement('div');
      popupContent.style.minWidth = '200px';
      popupContent.innerHTML = `
        <div>
          <h3 style="font-weight: bold; margin-bottom: 8px; color: #1890ff;">
            ${user.name}
          </h3>
          <p style="margin: 4px 0; font-size: 12px;">
            <strong>Code:</strong> ${user.customer_mapping || '-'}
          </p>
          <p style="margin: 4px 0; font-size: 12px;">
            <strong>Branch:</strong> ${user.branch?.name || '-'}
          </p>
          <p style="margin: 4px 0; font-size: 12px;">
            <strong>Address:</strong> ${user.address || '-'}
          </p>
          <p style="margin: 4px 0; font-size: 12px;">
            <strong>Status:</strong>
            <span style="color: ${!user.disable ? '#059669' : '#DC2626'}">
              ${!user.disable ? 'Active' : 'Inactive'}
            </span>
          </p>
          <button 
            id="view-details-${user.id}"
            style="
              margin-top: 8px; 
              width: 100%; 
              background-color: #1890ff;
              color: white;
              border: none;
              padding: 6px 12px;
              border-radius: 4px;
              cursor: pointer;
              font-size: 12px;
            "
          >
            View Details
          </button>
        </div>
      `;

      // Create popup
      const popup = new mapboxgl.Popup({ offset: 25 })
        .setDOMContent(popupContent);

      // Add event listener after popup is added to DOM
      popup.on('open', () => {
        const button = document.getElementById(`view-details-${user.id}`);
        if (button) {
          button.addEventListener('click', () => {
            router.push(`/dashboard/customer/customer-list/edit-customer/${user.id}`);
          });
        }
      });

      // Create marker
      const marker = new mapboxgl.Marker({ color: '#F97316' })
        .setLngLat([user.longitude!, user.latitude!])
        .setPopup(popup)
        .addTo(map.current!);

      markers.current.push(marker);
    });

    // Fit bounds to show all markers
    if (customersWithCoords.length > 0) {
      const bounds = new mapboxgl.LngLatBounds();
      customersWithCoords.forEach(user => {
        bounds.extend([user.longitude!, user.latitude!]);
      });
      map.current.fitBounds(bounds, { padding: 50, maxZoom: 15 });
    }
  }, [users, router]);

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
    
    params.append('page', '1');
    params.append('limit', '1000');
    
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
    
    return `/api/v1/customers?${params.toString()}`;
  };

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const url = buildApiUrl();
      
      const response = await apiClient.get<ApiResponse>(url);
      
      if (response.data.status === 'success') {
        setUsers(response.data.data || []);
        
        const firstCustomerWithCoords = response.data.data.find(
          (user) => user.latitude && user.longitude
        );
        if (firstCustomerWithCoords && firstCustomerWithCoords.latitude && firstCustomerWithCoords.longitude) {
          setMapCenter([firstCustomerWithCoords.longitude, firstCustomerWithCoords.latitude]);
        }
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

  const customersWithCoords = users.filter(
    (user) => user.latitude && user.longitude
  );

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
                  backgroundColor: '#F97316', 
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
            <div className="flex gap-4 mb-6 flex-wrap">
              <Input
                placeholder="Search by Customer Name"
                prefix={<SearchOutlined className="text-gray-400" />}
                value={searchName}
                onChange={(e) => setSearchName(e.target.value)}
                style={{ 
                  borderRadius: '6px',
                  height: '36px',
                  fontSize: '14px',
                  width: '250px'
                }}
              />
              
              <Input
                placeholder="Search by Customer Code"
                prefix={<SearchOutlined className="text-gray-400" />}
                value={searchCode}
                onChange={(e) => setSearchCode(e.target.value)}
                style={{ 
                  borderRadius: '6px',
                  height: '36px',
                  fontSize: '14px',
                  width: '250px'
                }}
              />
              
              <Select
                value={territoryFilter || 'All Branch'}
                onChange={setTerritoryFilter}
                style={{ 
                  width: 180,
                  height: '36px'
                }}
              >
                <Option value="All Branch">All Branch</Option>
                {branch.map((branchs) => 
                  <Option key={branchs.id} value={branchs.id}>
                    {branchs.code ? `${branchs.code} - ${branchs.name}` : branchs.name}
                  </Option>
                )}
              </Select>

              <Select
                value={salesmanfilter ?? 'All Salesman'}
                onChange={(value) => setSalesmanFilter(value === 'All Salesman' ? null : Number(value))}
                style={{ 
                  width: 180,
                  height: '36px'
                }}
                showSearch
                optionFilterProp="children"
                filterOption={(input, option) =>
                  (option?.children as unknown as string).toLowerCase().includes(input.toLowerCase())
                }
              >
                <Option value="All Salesman">All Salesman</Option>
                {salesman.map((sales) => 
                  <Option key={sales.id} value={sales.id}>
                    {sales.full_name ? `${sales.full_name} - ${sales.role}` : sales.role}
                  </Option>
                )}
              </Select>

              <Button 
                type="default"
                onClick={clearFilters}
                style={{ 
                  height: '36px',
                  borderRadius: '6px'
                }}
              >
                Clear Filters
              </Button>
            </div>

            <div className="mb-4 p-4 bg-blue-50 rounded-lg">
              <div className="flex gap-6">
                <div>
                  <span className="text-gray-600 text-sm">Total Customers: </span>
                  <span className="font-semibold text-gray-800">{users.length}</span>
                </div>
                <div>
                  <span className="text-gray-600 text-sm">With Coordinates: </span>
                  <span className="font-semibold text-green-600">{customersWithCoords.length}</span>
                </div>
                <div>
                  <span className="text-gray-600 text-sm">Without Coordinates: </span>
                  <span className="font-semibold text-orange-600">{users.length - customersWithCoords.length}</span>
                </div>
              </div>
            </div>

            {loading ? (
              <div className="flex items-center justify-center h-96">
                <Spin size="large" />
              </div>
            ) : (
              <div 
                ref={mapContainer} 
                style={{ 
                  height: '600px', 
                  width: '100%', 
                  borderRadius: '8px', 
                  overflow: 'hidden' 
                }}
              />
            )}

            {users.length - customersWithCoords.length > 0 && (
              <div className="mt-4 p-4 bg-orange-50 border border-orange-200 rounded-lg">
                <p className="text-orange-800 text-sm">
                  ⚠️ {users.length - customersWithCoords.length} customer(s) tidak ditampilkan di peta karena tidak memiliki koordinat latitude/longitude.
                </p>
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