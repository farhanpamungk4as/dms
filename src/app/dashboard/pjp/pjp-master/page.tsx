'use client';
import { useState, useEffect } from 'react';
import { Table, Button, Input, Select, Space, Tag, message } from 'antd';
import { SearchOutlined, LeftOutlined, EyeOutlined, EditOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter } from "next/navigation";

const { Option } = Select;

interface Salesman {
  id: number;
  username: string;
  name: string;
  email: string;
}

interface Branch {
  id: number;
  code: string;
  name: string;
  address: string;
  territory: string;
}

interface Customer {
  id: number;
  code: string;
  name: string;
  category_id: number | null;
  terms_of_payment_id: number | null;
  branch_id: number;
  customer_mapping: string;
  main_channel: string;
  branch: Branch;
  disabled: boolean;
  is_blocked: boolean;
  latitude: string;
  longitude: string;
  address: string;
  created_at: string;
  updated_at: string;
}

interface PJPMaster {
  id: number;
  salesman_id: number;
  customer_id: number;
  day_of_week: number;
  week_cycle: string;
  sequence: number;
  preferred_time: string;
  active: boolean;
  created_at: string;
  created_by: number;
  updated_at: string;
  updated_by: number;
  deleted_at: string | null;
  deleted_by: number | null;
  salesman: Salesman;
  customer: Customer;
}

interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
}

interface ApiResponse {
  code: number;
  status: string;
  message: string;
  data: PJPMaster[];
  pagination: PaginationInfo;
}

interface User {
  id: number;
  name: string;
  email: string;
  role: string;
  created_at: string;
  updated_at: string;
  full_name: string;
}

interface ApiResponseUser {
  code: number;
  status: string;
  message: string;
  data: User[];
}

interface ApiResponseCustomer {
  code: number;
  status: string;
  message: string;
  data: Customer[];
}

export default function PJPMastersPage() {
  const router = useRouter();
  const [pjpMasters, setPjpMasters] = useState<PJPMaster[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('');
  
  // Pagination state
  const [pagination, setPagination] = useState<PaginationInfo>({
    page: 1,
    limit: 10,
    total: 0,
    total_pages: 0,
  });
  
  // Filter states
  const [salesmanFilter, setSalesmanFilter] = useState<number | undefined>();
  const [customerFilter, setCustomerFilter] = useState<number | undefined>();
  const [dayOfWeekFilter, setDayOfWeekFilter] = useState<number | undefined>();
  const [weekCycleFilter, setWeekCycleFilter] = useState<string | undefined>();
  const [activeFilter, setActiveFilter] = useState<boolean | undefined>();

  // Options for dropdowns
  const [salesmanOptions, setSalesmanOptions] = useState<User[]>([]);
  const [customerOptions, setCustomerOptions] = useState<Customer[]>([]);

  // Summary stats
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    inactive: 0,
    uniqueSalesmen: 0
  });

  const dayOfWeekOptions = [
    { value: 1, label: 'Monday' },
    { value: 2, label: 'Tuesday' },
    { value: 3, label: 'Wednesday' },
    { value: 4, label: 'Thursday' },
    { value: 5, label: 'Friday' },
    { value: 6, label: 'Saturday' },
    { value: 7, label: 'Sunday' }
  ];

  const weekCycleOptions = [
    { value: 'F2-Ganjil', label: 'F2-Ganjil' },
    { value: 'F2-Genap', label: 'F2-Genap' }
  ];

  // Debounce search term
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm);
    }, 500);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  // Fetch Salesman Options
  useEffect(() => {
    const fetchSalesman = async () => {
      try {
        const response = await apiClient.get<ApiResponseUser>('/api/v1/users');
        if (response.data.data) {
          setSalesmanOptions(response.data.data);
        }
      } catch (error) {
        console.error('Error fetching salesman:', error);
        message.error('Failed to fetch salesman list');
      }
    };

    fetchSalesman();
  }, []);

  // Fetch Customer Options
  useEffect(() => {
    const fetchCustomers = async () => {
      try {
        const response = await apiClient.get<ApiResponseCustomer>('/api/v1/customers');
        if (response.data.data) {
          setCustomerOptions(response.data.data);
        }
      } catch (error) {
        console.error('Error fetching customers:', error);
        message.error('Failed to fetch customer list');
      }
    };

    fetchCustomers();
  }, []);

  // Fetch PJP Masters with filters and pagination
  const fetchPJPMasters = async (
    page: number = 1,
    limit: number = 10,
    filters: {
      search?: string;
      salesman_id?: number;
      customer_id?: number;
      day_of_week?: number;
      week_cycle?: string;
      active?: boolean;
    } = {}
  ) => {
    try {
      setLoading(true);
      
      // Build query parameters
      const params: any = {
        page,
        limit,
      };

      if (filters.search) params.search = filters.search;
      if (filters.salesman_id) params.salesman_id = filters.salesman_id;
      if (filters.customer_id) params.customer_id = filters.customer_id;
      if (filters.day_of_week) params.day_of_week = filters.day_of_week;
      if (filters.week_cycle) params.week_cycle = filters.week_cycle;
      if (filters.active !== undefined) params.active = filters.active;

      console.log('Fetching PJP Masters with params:', params);

      const response = await apiClient.get<ApiResponse>('/api/v1/pjp-masters', { params });
      
      if (response.data.status === 'success' && response.data.data) {
        setPjpMasters(response.data.data);
        
        // Update pagination
        if (response.data.pagination) {
          setPagination(response.data.pagination);
        }

        // Calculate stats
        const uniqueSalesmen = new Set(response.data.data.map(item => item.salesman_id)).size;
        setStats({
          total: response.data.pagination.total,
          active: response.data.data.filter(item => item.active).length,
          inactive: response.data.data.filter(item => !item.active).length,
          uniqueSalesmen: uniqueSalesmen
        });
      } else {
        setPjpMasters([]);
        setStats({ total: 0, active: 0, inactive: 0, uniqueSalesmen: 0 });
      }
    } catch (error: any) {
      console.error('Error fetching PJP Masters:', error);
      message.error('Failed to fetch PJP Masters');
      setPjpMasters([]);
      setStats({ total: 0, active: 0, inactive: 0, uniqueSalesmen: 0 });
    } finally {
      setLoading(false);
    }
  };

  // Initial fetch
  useEffect(() => {
    fetchPJPMasters(1, 10);
  }, []);

  // Fetch when filters change - reset to page 1
  useEffect(() => {
    fetchPJPMasters(1, pagination.limit, {
      search: debouncedSearchTerm,
      salesman_id: salesmanFilter,
      customer_id: customerFilter,
      day_of_week: dayOfWeekFilter,
      week_cycle: weekCycleFilter,
      active: activeFilter,
    });
  }, [debouncedSearchTerm, salesmanFilter, customerFilter, dayOfWeekFilter, weekCycleFilter, activeFilter]);

  // Handle table pagination change
  const handleTableChange = (paginationConfig: any) => {
    const newPage = paginationConfig.current;
    const newLimit = paginationConfig.pageSize;
    
    fetchPJPMasters(newPage, newLimit, {
      search: debouncedSearchTerm,
      salesman_id: salesmanFilter,
      customer_id: customerFilter,
      day_of_week: dayOfWeekFilter,
      week_cycle: weekCycleFilter,
      active: activeFilter,
    });
  };

  const formatTime = (time: string) => {
    if (!time) return '-';
    return time.substring(0, 5); // Show only HH:MM
  };

  const getDayOfWeekName = (dayNumber: number) => {
    const day = dayOfWeekOptions.find(d => d.value === dayNumber);
    return day ? day.label : `Day ${dayNumber}`;
  };

  const getWeekCycleTag = (cycle: string) => {
    const color = cycle.includes('Ganjil') ? 'blue' : 'green';
    return <Tag color={color}>{cycle}</Tag>;
  };

  const getActiveStatusTag = (active: boolean) => {
    return (
      <Tag color={active ? 'green' : 'red'}>
        {active ? 'Active' : 'Inactive'}
      </Tag>
    );
  };

  const columns = [
    {
      title: 'Sequence',
      dataIndex: 'sequence',
      key: 'sequence',
      width: '8%',
      render: (sequence: number) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '600' }}>
          {sequence}
        </span>
      ),
    },
    {
      title: 'Salesman',
      key: 'salesman',
      width: '15%',
      render: (_: any, record: PJPMaster) => {
        const salesmanData = salesmanOptions.find(s => s.id === record.salesman_id);
        return (
          <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
            {salesmanData ? salesmanData.full_name : record.salesman?.name || '-'}
          </span>
        );
      }
    },
    {
      title: 'Customer',
      key: 'customer',
      width: '25%',
      render: (_: any, record: PJPMaster) => (
        <div>
          <div style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
            {record.customer?.name || 'Unknown'}
          </div>
          <div style={{ color: '#6B7280', fontSize: '12px' }}>
            {record.customer?.code || '-'}
          </div>
        </div>
      ),
    },
    {
      title: 'Day of Week',
      dataIndex: 'day_of_week',
      key: 'day_of_week',
      width: '12%',
      render: (dayOfWeek: number) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {getDayOfWeekName(dayOfWeek)}
        </span>
      ),
    },
    {
      title: 'Week Cycle',
      dataIndex: 'week_cycle',
      key: 'week_cycle',
      width: '10%',
      render: (weekCycle: string) => getWeekCycleTag(weekCycle),
    },
    {
      title: 'Preferred Time',
      dataIndex: 'preferred_time',
      key: 'preferred_time',
      width: '12%',
      render: (time: string) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
          {formatTime(time)}
        </span>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'active',
      key: 'active',
      width: '8%',
      render: (active: boolean) => getActiveStatusTag(active),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: '10%',
      render: (_: any, record: PJPMaster) => (
        <Space size="small">
          <Button
            type="text"
            icon={<EyeOutlined />}
            size="small"
            className="text-blue-600 hover:text-blue-800"
            onClick={() => {
              console.log('View PJP Master:', record);
            }}
          />
          <Button
            type="text"
            icon={<EditOutlined />}
            size="small"
            className="text-green-600 hover:text-green-800"
            onClick={() => {
              router.push(`/dashboard/pjp/pjp-master/edit-pjp-master/${record.id}`);
            }}
          />
        </Space>
      ),
    },
  ];

  const handleClearFilters = () => {
    setSalesmanFilter(undefined);
    setCustomerFilter(undefined);
    setDayOfWeekFilter(undefined);
    setWeekCycleFilter(undefined);
    setActiveFilter(undefined);
    setSearchTerm('');
  };

  return (
    <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
      <Sidebar />
      
      <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
        <Navbar />
        
        {/* Main content */}
        <main className="flex-1 overflow-y-auto p-6 pt-23">
          {/* Header Section */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <Button 
                type="text" 
                icon={<LeftOutlined />}
                className="flex items-center text-gray-600 hover:text-gray-800"
                style={{ fontSize: '14px' }}
                onClick={() => router.push('/dashboard')}
              >
                Back
              </Button>
              <h1 className="text-2xl font-semibold text-gray-800">PJP Masters</h1>
            </div>
            <Button
              type="primary"
              className="bg-blue-600 hover:bg-blue-700"
              onClick={() => {
                router.push('/dashboard/pjp/pjp-master/add-pjp-master');
              }}
            >
              Add New PJP Master
            </Button>
          </div> 

          {/* Card with Filters and Table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            {/* Search and Filters */}
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-6">
              <Input
                placeholder="Search..."
                prefix={<SearchOutlined className="text-gray-400" />}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ 
                  borderRadius: '6px',
                  height: '36px',
                  fontSize: '14px',
                }}
              />

              <Select
                placeholder="Select Customer"
                value={customerFilter}
                onChange={setCustomerFilter}
                allowClear
                style={{ 
                  height: '36px'
                }}
                showSearch
                optionFilterProp="children"
                filterOption={(input, option) => {
                  if (!option || !option.children) return false;
                  return String(option.children).toLowerCase().includes(input.toLowerCase());
                }}
              >
                {customerOptions.map(customer => (
                  <Option key={customer.id} value={customer.id}>
                    {customer.name} ({customer.code})
                  </Option>
                ))}
              </Select>

              <Select
                placeholder="Week Cycle"
                value={weekCycleFilter}
                onChange={setWeekCycleFilter}
                allowClear
                style={{ 
                  height: '36px'
                }}
              >
                {weekCycleOptions.map(cycle => (
                  <Option key={cycle.value} value={cycle.value}>
                    {cycle.label}
                  </Option>
                ))}
              </Select>
            </div>

            <div className="flex justify-between items-center mb-4">
              <Button
                type="default"
                onClick={handleClearFilters}
                style={{ height: '36px' }}
              >
                Clear All Filters
              </Button>
              
              <div className="text-sm text-gray-500">
                Showing {pjpMasters.length} of {stats.total} records
              </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-4 gap-4 mb-6">
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                <div className="text-blue-600 text-sm font-medium">Total Records</div>
                <div className="text-blue-800 text-2xl font-bold">
                  {stats.total}
                </div>
              </div>
              <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                <div className="text-green-600 text-sm font-medium">Active</div>
                <div className="text-green-800 text-2xl font-bold">
                  {stats.active}
                </div>
              </div>
              <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                <div className="text-red-600 text-sm font-medium">Inactive</div>
                <div className="text-red-800 text-2xl font-bold">
                  {stats.inactive}
                </div>
              </div>
              <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                <div className="text-purple-600 text-sm font-medium">Unique Salesmen</div>
                <div className="text-purple-800 text-2xl font-bold">
                  {stats.uniqueSalesmen}
                </div>
              </div>
            </div>

            {/* Table */}
            <Table
              columns={columns}
              dataSource={pjpMasters}
              loading={loading}
              rowKey="id"
              size="middle"
              scroll={{ x: 1000 }}
              onChange={handleTableChange}
              pagination={{
                current: pagination.page,
                pageSize: pagination.limit,
                total: pagination.total,
                showSizeChanger: true,
                showQuickJumper: false,
                showTotal: (total, range) => 
                  `Showing ${range[0]} - ${range[1]} of ${total}`,
                pageSizeOptions: ['10', '25', '50', '100'],
                className: "custom-pagination",
                itemRender: (current, type, originalElement) => {
                  if (type === 'page') {
                    return (
                      <Button
                        size="small"
                        type="default"
                        className="bg-transparent border-gray-300 text-gray-500 text-sm w-8 h-8"
                      >
                        {current}
                      </Button>
                    );
                  }
                  if (type === 'prev' || type === 'next') {
                    return (
                      <Button
                        size="small"
                        type="default"
                        className="bg-transparent border-gray-300 text-gray-500 text-sm w-8 h-8"
                      >
                        {type === 'prev' ? '<' : '>'}
                      </Button>
                    );
                  }
                  return originalElement;
                },
              }}
              className="ant-table-custom"
              style={{
                fontSize: '14px'
              }}
            />
          </div>

          {/* Footer */}
          <div className="mt-8 text-center text-sm text-gray-500">
            Copyright © 2025 Rama Putra Djaya. All Rights Reserved
          </div>
        </main>
      </div>
    </div>
  );
}