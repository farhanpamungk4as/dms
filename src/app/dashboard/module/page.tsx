'use client';
import { useState, useEffect } from 'react';
import { Table, Button, Input, Select, Space, Tag, Switch, message } from 'antd';
import { SearchOutlined, LeftOutlined, EyeOutlined, EditOutlined, AppstoreOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter } from "next/navigation";

const { Option } = Select;

interface Module {
  id: number;
  name: string;
  display_name: string;
  description: string;
  category: string;
  is_active: boolean;
  sort_order: number;
  icon: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

interface ApiResponse {
  code: number;
  status: string;
  message: string;
  data: Module[];
}

export default function ModulesManagementPage() {
  const router = useRouter();
  const [modules, setModules] = useState<Module[]>([]);
  const [filteredModules, setFilteredModules] = useState<Module[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Filter states
  const [categoryFilter, setCategoryFilter] = useState<string | undefined>();
  const [statusFilter, setStatusFilter] = useState<boolean | undefined>();

  // Category options
  const categoryOptions = [
    { value: 'hr', label: 'HR' },
    { value: 'finance', label: 'Finance' },
    { value: 'sales', label: 'Sales' },
    { value: 'operations', label: 'Operations' },
    { value: 'inventory', label: 'Inventory' },
    { value: 'crm', label: 'CRM' },
  ];

  useEffect(() => {
    const fetchModules = async () => {
      try {
        setLoading(true);
        
        const response = await apiClient.get<ApiResponse>('/api/v1/modules');
        
        if (response.data.data && response.data.data.length > 0) {
          setModules(response.data.data);
          setFilteredModules(response.data.data);
        } else {
          setModules([]);
          setFilteredModules([]);
        }
      } catch (error) {
        console.error('Error fetching Modules:', error);
        message.error('Failed to fetch modules');
        setModules([]);
        setFilteredModules([]);
      } finally {
        setLoading(false);
      }
    };
    
    fetchModules();
  }, []);

  useEffect(() => {
    // Apply filters
    let filtered = modules;

    // Filter by category
    if (categoryFilter) {
      filtered = filtered.filter(item => item.category === categoryFilter);
    }

    // Filter by status
    if (statusFilter !== undefined) {
      filtered = filtered.filter(item => item.is_active === statusFilter);
    }

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(item =>
        (item.display_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (item.description || '').toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    
    setFilteredModules(filtered);
  }, [searchTerm, categoryFilter, statusFilter, modules]);

  const handleStatusToggle = async (record: Module, checked: boolean) => {
    try {
      // API call to update module status
      await apiClient.patch(`/api/v1/modules/${record.id}`, {
        is_active: checked
      });
      
      // Update local state
      setModules(prevModules =>
        prevModules.map(module =>
          module.id === record.id ? { ...module, is_active: checked } : module
        )
      );
      
      message.success(`Module ${checked ? 'activated' : 'deactivated'} successfully`);
    } catch (error) {
      console.error('Error updating module status:', error);
      message.error('Failed to update module status');
    }
  };

  const getCategoryTag = (category: string) => {
    const colorMap: Record<string, string> = {
      hr: 'blue',
      finance: 'green',
      sales: 'orange',
      operations: 'purple',
      inventory: 'cyan',
      crm: 'magenta',
    };
    
    return (
      <Tag color={colorMap[category] || 'default'}>
        {category.toUpperCase()}
      </Tag>
    );
  };

  const getStatusTag = (isActive: boolean) => {
    return (
      <Tag color={isActive ? 'green' : 'red'}>
        {isActive ? 'Active' : 'Inactive'}
      </Tag>
    );
  };

  const columns = [
    {
      title: 'Sort Order',
      dataIndex: 'sort_order',
      key: 'sort_order',
      width: '8%',
      sorter: (a: Module, b: Module) => a.sort_order - b.sort_order,
      render: (sortOrder: number) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '600' }}>
          {sortOrder}
        </span>
      ),
    },
    {
      title: 'Icon',
      dataIndex: 'icon',
      key: 'icon',
      width: '8%',
      render: (icon: string) => (
        <div className="flex items-center justify-center">
          <AppstoreOutlined style={{ fontSize: '20px', color: '#3B82F6' }} />
        </div>
      ),
    },
    {
      title: 'Module Name',
      key: 'module_name',
      width: '20%',
      render: (_: any, record: Module) => (
        <div>
          <div style={{ color: '#374151', fontSize: '14px', fontWeight: '600' }}>
            {record.display_name}
          </div>
          <div style={{ color: '#6B7280', fontSize: '12px' }}>
            {record.name}
          </div>
        </div>
      ),
    },
    {
      title: 'Description',
      dataIndex: 'description',
      key: 'description',
      width: '25%',
      render: (description: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {description || '-'}
        </span>
      ),
    },
    {
      title: 'Category',
      dataIndex: 'category',
      key: 'category',
      width: '10%',
      render: (category: string) => getCategoryTag(category),
    },
    {
      title: 'Status',
      dataIndex: 'is_active',
      key: 'is_active',
      width: '10%',
      render: (isActive: boolean) => getStatusTag(isActive),
    },
    {
      title: 'Active Toggle',
      key: 'toggle',
      width: '10%',
      render: (_: any, record: Module) => (
        <Switch
          checked={record.is_active}
          onChange={(checked) => handleStatusToggle(record, checked)}
          checkedChildren="ON"
          unCheckedChildren="OFF"
        />
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: '9%',
      render: (_: any, record: Module) => (
        <Space size="small">
          <Button
            type="text"
            icon={<EyeOutlined />}
            size="small"
            className="text-blue-600 hover:text-blue-800"
            onClick={() => {
              console.log('View Module:', record);
              message.info(`Viewing module: ${record.display_name}`);
            }}
          />
          <Button
            type="text"
            icon={<EditOutlined />}
            size="small"
            className="text-green-600 hover:text-green-800"
            onClick={() => {
              router.push(`/dashboard/module/edit-module-master/${record.id}`);
              console.log('Edit Module:', record);
            }}
          />
        </Space>
      ),
    },
  ];

  const handleClearFilters = () => {
    setCategoryFilter(undefined);
    setStatusFilter(undefined);
    setSearchTerm('');
  };

  const getUniqueCategories = () => {
    return [...new Set(modules.map(m => m.category))];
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
              <h1 className="text-2xl font-semibold text-gray-800">Modules Management</h1>
            </div>
            <Button
              type="primary"
              className="bg-blue-600 hover:bg-blue-700"
              onClick={() => {
                router.push('/dashboard/module/add-module-master');
                console.log('Add new Module');
              }}
            >
              Add New Module
            </Button>
          </div>

          {/* Card with Filters and Table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            {/* Search and Filters */}
            <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mb-6">
              <Input
                placeholder="Search modules..."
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
                placeholder="Select Category"
                value={categoryFilter}
                onChange={setCategoryFilter}
                allowClear
                style={{ 
                  height: '36px'
                }}
              >
                {getUniqueCategories().map(category => (
                  <Option key={category} value={category}>
                    {category.toUpperCase()}
                  </Option>
                ))}
              </Select>

              <Select
                placeholder="Status"
                value={statusFilter}
                onChange={setStatusFilter}
                allowClear
                style={{ 
                  height: '36px'
                }}
              >
                <Option value={true}>Active</Option>
                <Option value={false}>Inactive</Option>
              </Select>

              <Button
                type="default"
                onClick={handleClearFilters}
                style={{ height: '36px' }}
              >
                Clear All Filters
              </Button>
            </div>

            <div className="flex justify-between items-center mb-4">
              <div className="text-sm text-gray-500">
                Showing {filteredModules.length} of {modules.length} modules
              </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-4 gap-4 mb-6">
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                <div className="text-blue-600 text-sm font-medium">Total Modules</div>
                <div className="text-blue-800 text-2xl font-bold">
                  {filteredModules.length}
                </div>
              </div>
              <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                <div className="text-green-600 text-sm font-medium">Active</div>
                <div className="text-green-800 text-2xl font-bold">
                  {filteredModules.filter(item => item.is_active).length}
                </div>
              </div>
              <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                <div className="text-red-600 text-sm font-medium">Inactive</div>
                <div className="text-red-800 text-2xl font-bold">
                  {filteredModules.filter(item => !item.is_active).length}
                </div>
              </div>
              <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                <div className="text-purple-600 text-sm font-medium">Categories</div>
                <div className="text-purple-800 text-2xl font-bold">
                  {getUniqueCategories().length}
                </div>
              </div>
            </div>

            {/* Table */}
            <Table
              columns={columns}
              dataSource={filteredModules}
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