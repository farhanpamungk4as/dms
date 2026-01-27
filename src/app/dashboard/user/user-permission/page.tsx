'use client';
import { useState, useEffect } from 'react';
import { Table, Button, Input, Select, Space, Tag, Switch } from 'antd';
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

interface Customer {
  id: number;
  code: string;
  name: string;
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

interface ApiResponse {
  code: number;
  status: string;
  message: string;
  data: PJPMaster[];
  pagination: {
    limit: number;
    page: number;
    total: number;
    total_pages: number;
  };
}

interface FilterParams {
  salesman_id?: number;
  customer_id?: number;
  day_of_week?: number;
  week_cycle?: string;
  active?: boolean;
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
  data: User[]
}



export default function PJPMastersPage() {
  const router = useRouter();
  const [pjpMasters, setPjpMasters] = useState<PJPMaster[]>([]);
  const [filteredPjpMasters, setFilteredPjpMasters] = useState<PJPMaster[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Filter states
  const [salesmanFilter, setSalesmanFilter] = useState<number | undefined>();
  const [customerFilter, setCustomerFilter] = useState<number | undefined>();
  const [dayOfWeekFilter, setDayOfWeekFilter] = useState<number | undefined>();
  const [weekCycleFilter, setWeekCycleFilter] = useState<string | undefined>();
  const [activeFilter, setActiveFilter] = useState<boolean | undefined>();

  // Options for dropdowns
  const [salesmanOptions, setSalesmanOptions] = useState<Salesman[]>([]);
  const [customerOptions, setCustomerOptions] = useState<Customer[]>([]);
  const [salesman, setSalesman] = useState<User[]>([]);

  const dayOfWeekOptions = [
    { value: "1", label: 'Monday' },
    { value: "2", label: 'Tuesday' },
    { value: "3", label: 'Wednesday' },
    { value: "4", label: 'Thursday' },
    { value: "5", label: 'Friday' },
    { value: "6", label: 'Saturday' },
    { value: "7", label: 'Sunday' }
  ];

  const weekCycleOptions = [
    { value: 'ganjil', label: 'Ganjil' },
    { value: 'genap', label: 'Genap' }
  ];

  // Get unique values for filter options from loaded data
  // const getSalesmanOptions = () => {
  //   const salesmen = [...new Map(pjpMasters.map(item => [item.salesman.id, item.salesman])).values()];
  //   return salesmen;
  // };

  const getCustomerOptions = () => {
    const customers = [...new Map(pjpMasters.map(item => [item.customer.id, item.customer])).values()];
    return customers;
  };

  useEffect(() => {
    const fetchPJPMasters = async () => {
      try {
        setLoading(true);
        
        // Build query parameters
        const params = new URLSearchParams();
        if (salesmanFilter) params.append('salesman_id', salesmanFilter.toString());
        if (customerFilter) params.append('customer_id', customerFilter.toString());
        if (dayOfWeekFilter) params.append('day_of_week', dayOfWeekFilter.toString());
        if (weekCycleFilter) params.append('week_cycle', weekCycleFilter);
        if (activeFilter !== undefined) params.append('active', activeFilter.toString());
        
        const queryString = params.toString();
        const url = `api/v1/pjp-masters${queryString ? `?${queryString}` : ''}`;
        
        const response = await apiClient.get<ApiResponse>(url);
        
        if (response.data.data && response.data.data.length > 0) {
          setPjpMasters(response.data.data);
          setFilteredPjpMasters(response.data.data);
        } else {
          setPjpMasters([]);
          setFilteredPjpMasters([]);
        }
      } catch (error) {
        console.error('Error fetching PJP Masters:', error);
        setPjpMasters([]);
        setFilteredPjpMasters([]);
      } finally {
        setLoading(false);
      }
    };
    
    fetchPJPMasters();
  }, [salesmanFilter, customerFilter, dayOfWeekFilter, weekCycleFilter, activeFilter]);

  useEffect(() => {
    // Update options when data changes
    // setSalesmanOptions(getSalesmanOptions());
    setCustomerOptions(getCustomerOptions());
  }, [pjpMasters]);

  useEffect(() => {
    const fetchSalesman = async () => {
      try {
        const response = await apiClient.get<ApiResponseUser>('/api/v1/users')
        if (response.data.data) {
          setSalesman(response.data.data);
        }
      } catch (error) {
        console.error('Error fetching salesman:', error);
      }
    };

    fetchSalesman();
  }, []);

  useEffect(() => {
    // Filter by search term
    let filtered = pjpMasters.filter(item =>
      (item.salesman?.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.customer?.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.customer?.code || '').toLowerCase().includes(searchTerm.toLowerCase())
    );
    
    setFilteredPjpMasters(filtered);
  }, [searchTerm, pjpMasters]);

  const formatTime = (time: string) => {
    if (!time) return '-';
    return time.substring(0, 5); // Show only HH:MM
  };

  const getDayOfWeekName = (dayNumber: string) => {
    const day = dayOfWeekOptions.find(d => d.value === dayNumber);
    return day ? day.label : `Day ${dayNumber}`;
  };

  const getWeekCycleTag = (cycle: string) => {
    const color = cycle === 'ganjil' ? 'blue' : 'green';
    return <Tag color={color}>{cycle.charAt(0).toUpperCase() + cycle.slice(1)}</Tag>;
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
        const salesmanData = salesman.find(s => s.id === record.salesman_id);
        return (
          <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
            {salesmanData ? salesmanData.full_name : '-'}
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
      render: (dayOfWeek: string) => (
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
              // Handle view action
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
              console.log('Edit PJP Master:', record);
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
                console.log('Add new PJP Master');
              }}
            >
              Add New PJP Master
            </Button>
          </div>

          {/* Card with Filters and Table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            {/* Search and Filters */}
            <div className="grid grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-4 mb-6">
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
                placeholder="Select Salesman"
                value={salesmanFilter}
                onChange={setSalesmanFilter}
                allowClear
                style={{ 
                  height: '36px'
                }}
                showSearch
                optionFilterProp="children"
              >
                {salesmanOptions.map(salesman => (
                  <Option key={salesman.id} value={salesman.id}>
                    {salesman.name}
                  </Option>
                ))}
              </Select>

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
              >
                {customerOptions.map(customer => (
                  <Option key={customer.id} value={customer.id}>
                    {customer.name}
                  </Option>
                ))}
              </Select>
              
              <Select
                placeholder="Day of Week"
                value={dayOfWeekFilter}
                onChange={setDayOfWeekFilter}
                allowClear
                style={{ 
                  height: '36px'
                }}
              >
                {dayOfWeekOptions.map(day => (
                  <Option key={day.value} value={day.value}>
                    {day.label}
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

              <Select
                placeholder="Status"
                value={activeFilter}
                onChange={setActiveFilter}
                allowClear
                style={{ 
                  height: '36px'
                }}
              >
                <Option value={true}>Active</Option>
                <Option value={false}>Inactive</Option>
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
                Showing {filteredPjpMasters.length} of {pjpMasters.length} records
              </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-4 gap-4 mb-6">
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                <div className="text-blue-600 text-sm font-medium">Total Records</div>
                <div className="text-blue-800 text-2xl font-bold">
                  {filteredPjpMasters.length}
                </div>
              </div>
              <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                <div className="text-green-600 text-sm font-medium">Active</div>
                <div className="text-green-800 text-2xl font-bold">
                  {filteredPjpMasters.filter(item => item.active).length}
                </div>
              </div>
              <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                <div className="text-red-600 text-sm font-medium">Inactive</div>
                <div className="text-red-800 text-2xl font-bold">
                  {filteredPjpMasters.filter(item => !item.active).length}
                </div>
              </div>
              <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                <div className="text-purple-600 text-sm font-medium">Unique Salesmen</div>
                <div className="text-purple-800 text-2xl font-bold">
                  {salesmanOptions.length}
                </div>
              </div>
            </div>

            {/* Table */}
            <Table
              columns={columns}
              dataSource={filteredPjpMasters}
              loading={loading}
              rowKey="id"
              size="middle"
              scroll={{ x: 1000 }}
              pagination={{
                showSizeChanger: true,
                showQuickJumper: false,
                showTotal: (total, range) => 
                  `Showing ${range[0]} - ${range[1]} of ${total}`,
                pageSizeOptions: ['10', '25', '50', '100'],
                defaultPageSize: 10,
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