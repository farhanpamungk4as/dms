'use client';
import { useState, useEffect } from 'react';
import { Table, Button, Input, Select, Space, Tag, Switch } from 'antd';
import { SearchOutlined, LeftOutlined, EyeOutlined, EditOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter } from "next/navigation";

const { Option } = Select;

interface NamingSeries {
  id: number;
  module: string;
  display_name: string;
  prefix: string;
  sep: string;
  digits: number;
  current_counter: number;
  date_format: string;
  reset_period: string;
  last_reset_date: string;
  format_pattern: string;
  use_branch: boolean;
  is_active: boolean;
  created_by: string;
  created_at: string;
  updated_at: string;
}

interface ApiResponse {
  code: number;
  status: string;
  message: string;
  data: NamingSeries[];
}

export default function NamingSeriesPage() {
  const router = useRouter();
  const [namingSeries, setNamingSeries] = useState<NamingSeries[]>([]);
  const [filteredNamingSeries, setFilteredNamingSeries] = useState<NamingSeries[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Filter states
  const [moduleFilter, setModuleFilter] = useState<string | undefined>();
  const [resetPeriodFilter, setResetPeriodFilter] = useState<string | undefined>();
  const [activeFilter, setActiveFilter] = useState<boolean | undefined>();

  const resetPeriodOptions = [
    { value: 'yearly', label: 'Yearly' },
    { value: 'monthly', label: 'Monthly' },
    { value: 'daily', label: 'Daily' },
    { value: 'never', label: 'Never' }
  ];

  // Get unique modules from data
  const getModuleOptions = () => {
    const modules = [...new Set(namingSeries.map(item => item.module))];
    return modules.map(module => ({
      value: module,
      label: module.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')
    }));
  };

  useEffect(() => {
    const fetchNamingSeries = async () => {
      try {
        setLoading(true);
        
        const response = await apiClient.get<ApiResponse>('/api/v1/naming-series');
        
        if (response.data.data && response.data.data.length > 0) {
          setNamingSeries(response.data.data);
          setFilteredNamingSeries(response.data.data);
        } else {
          setNamingSeries([]);
          setFilteredNamingSeries([]);
        }
      } catch (error) {
        console.error('Error fetching Naming Series:', error);
        setNamingSeries([]);
        setFilteredNamingSeries([]);
      } finally {
        setLoading(false);
      }
    };
    
    fetchNamingSeries();
  }, []);

  useEffect(() => {
    // Apply all filters
    let filtered = namingSeries;

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(item =>
        (item.display_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.module || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.prefix || '').toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Module filter
    if (moduleFilter) {
      filtered = filtered.filter(item => item.module === moduleFilter);
    }

    // Reset period filter
    if (resetPeriodFilter) {
      filtered = filtered.filter(item => item.reset_period === resetPeriodFilter);
    }

    // Active status filter
    if (activeFilter !== undefined) {
      filtered = filtered.filter(item => item.is_active === activeFilter);
    }
    
    setFilteredNamingSeries(filtered);
  }, [searchTerm, moduleFilter, resetPeriodFilter, activeFilter, namingSeries]);

  const getResetPeriodTag = (period: string) => {
    const colorMap: Record<string, string> = {
      yearly: 'blue',
      monthly: 'green',
      daily: 'orange',
      never: 'gray'
    };
    return (
      <Tag color={colorMap[period] || 'default'}>
        {period.charAt(0).toUpperCase() + period.slice(1)}
      </Tag>
    );
  };

  const getActiveStatusTag = (active: boolean) => {
    return (
      <Tag color={active ? 'green' : 'red'}>
        {active ? 'Active' : 'Inactive'}
      </Tag>
    );
  };

  const formatPattern = (item: NamingSeries) => {
    const pattern = item.format_pattern || `${item.prefix}${item.sep}`;
    const example = `${pattern}${'0'.repeat(item.digits)}`;
    return example;
  };

  const columns = [
    {
      title: 'Display Name',
      dataIndex: 'display_name',
      key: 'display_name',
      width: '15%',
      render: (displayName: string) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '600' }}>
          {displayName}
        </span>
      ),
    },
    {
      title: 'Module',
      dataIndex: 'module',
      key: 'module',
      width: '12%',
      render: (module: string) => (
        <span style={{ color: '#6B7280', fontSize: '13px' }}>
          {module.split('_').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')}
        </span>
      ),
    },
    {
      title: 'Format Pattern',
      key: 'format',
      width: '15%',
      render: (_: any, record: NamingSeries) => (
        <div>
          <div style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
            {formatPattern(record)}
          </div>
          <div style={{ color: '#6B7280', fontSize: '12px' }}>
            Prefix: {record.prefix} | Digits: {record.digits}
          </div>
        </div>
      ),
    },
    {
      title: 'Current Counter',
      dataIndex: 'current_counter',
      key: 'current_counter',
      width: '10%',
      render: (counter: number) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
          {counter.toLocaleString()}
        </span>
      ),
    },
    {
      title: 'Reset Period',
      dataIndex: 'reset_period',
      key: 'reset_period',
      width: '10%',
      render: (period: string) => getResetPeriodTag(period),
    },
    {
      title: 'Date Format',
      dataIndex: 'date_format',
      key: 'date_format',
      width: '10%',
      render: (dateFormat: string) => (
        <span style={{ color: '#374151', fontSize: '13px' }}>
          {dateFormat || '-'}
        </span>
      ),
    },
    {
      title: 'Use Branch',
      dataIndex: 'use_branch',
      key: 'use_branch',
      width: '8%',
      render: (useBranch: boolean) => (
        <Tag color={useBranch ? 'blue' : 'default'}>
          {useBranch ? 'Yes' : 'No'}
        </Tag>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'is_active',
      key: 'is_active',
      width: '8%',
      render: (isActive: boolean) => getActiveStatusTag(isActive),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: '10%',
      render: (_: any, record: NamingSeries) => (
        <Space size="small">
          <Button
            type="text"
            icon={<EyeOutlined />}
            size="small"
            className="text-blue-600 hover:text-blue-800"
            onClick={() => {
              console.log('View Naming Series:', record);
            }}
          />
          <Button
            type="text"
            icon={<EditOutlined />}
            size="small"
            className="text-green-600 hover:text-green-800"
            onClick={() => {
              router.push(`/dashboard/naming-series/edit-naming-series/${record.id}`);
            }}
          />
        </Space>
      ),
    },
  ];

  const handleClearFilters = () => {
    setModuleFilter(undefined);
    setResetPeriodFilter(undefined);
    setActiveFilter(undefined);
    setSearchTerm('');
  };

  return (
    <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
      <Sidebar />
      
      <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
        <Navbar />
        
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
              <h1 className="text-2xl font-semibold text-gray-800">Naming Series</h1>
            </div>
            <Button
              type="primary"
              className="bg-blue-600 hover:bg-blue-700"
              onClick={() => {
                router.push('/dashboard/naming-series/add-naming-series');
              }}
            >
              Add New Naming Series
            </Button>
          </div>

          {/* Card with Filters and Table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            {/* Search and Filters */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <Input
                placeholder="Search by name, module, or prefix..."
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
                placeholder="Select Module"
                value={moduleFilter}
                onChange={setModuleFilter}
                allowClear
                style={{ height: '36px' }}
                showSearch
                optionFilterProp="children"
              >
                {getModuleOptions().map(option => (
                  <Option key={option.value} value={option.value}>
                    {option.label}
                  </Option>
                ))}
              </Select>

              <Select
                placeholder="Reset Period"
                value={resetPeriodFilter}
                onChange={setResetPeriodFilter}
                allowClear
                style={{ height: '36px' }}
              >
                {resetPeriodOptions.map(option => (
                  <Option key={option.value} value={option.value}>
                    {option.label}
                  </Option>
                ))}
              </Select>

              <Select
                placeholder="Status"
                value={activeFilter}
                onChange={setActiveFilter}
                allowClear
                style={{ height: '36px' }}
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
                Showing {filteredNamingSeries.length} of {namingSeries.length} records
              </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-4 gap-4 mb-6">
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                <div className="text-blue-600 text-sm font-medium">Total Series</div>
                <div className="text-blue-800 text-2xl font-bold">
                  {filteredNamingSeries.length}
                </div>
              </div>
              <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                <div className="text-green-600 text-sm font-medium">Active</div>
                <div className="text-green-800 text-2xl font-bold">
                  {filteredNamingSeries.filter(item => item.is_active).length}
                </div>
              </div>
              <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                <div className="text-red-600 text-sm font-medium">Inactive</div>
                <div className="text-red-800 text-2xl font-bold">
                  {filteredNamingSeries.filter(item => !item.is_active).length}
                </div>
              </div>
              <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                <div className="text-purple-600 text-sm font-medium">Unique Modules</div>
                <div className="text-purple-800 text-2xl font-bold">
                  {getModuleOptions().length}
                </div>
              </div>
            </div>

            {/* Table */}
            <Table
              columns={columns}
              dataSource={filteredNamingSeries}
              loading={loading}
              rowKey="id"
              size="middle"
              scroll={{ x: 1200 }}
              pagination={{
                showSizeChanger: true,
                showQuickJumper: false,
                showTotal: (total, range) => 
                  `Showing ${range[0]} - ${range[1]} of ${total}`,
                pageSizeOptions: ['10', '25', '50', '100'],
                defaultPageSize: 10,
                className: "custom-pagination",
              }}
              className="ant-table-custom"
              style={{ fontSize: '14px' }}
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