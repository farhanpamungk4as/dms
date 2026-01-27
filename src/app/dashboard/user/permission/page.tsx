'use client';
import { useState, useEffect } from 'react';
import { Table, Button, Input, Select, Space, Tag } from 'antd';
import { SearchOutlined, LeftOutlined, EyeOutlined, EditOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter } from "next/navigation";

const { Option } = Select;

interface Permission {
  id: number;
  name: string;
  description: string;
  resource: string;
  action: string;
  created_at: string;
  updated_at: string;
}

interface ApiResponse {
  code: number;
  data: Permission[];
}

interface FilterParams {
  resource?: string;
  action?: string;
}

export default function PermissionsPage() {
  const router = useRouter();
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [filteredPermissions, setFilteredPermissions] = useState<Permission[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Filter states
  const [resourceFilter, setResourceFilter] = useState<string | undefined>();
  const [actionFilter, setActionFilter] = useState<string | undefined>();

  // Options for dropdowns
  const [resourceOptions, setResourceOptions] = useState<string[]>([]);
  const [actionOptions, setActionOptions] = useState<string[]>([]);

  // Get unique values for filter options from loaded data
  const getResourceOptions = () => {
    const resources = [...new Set(permissions.map(item => item.resource))];
    return resources.sort();
  };

  const getActionOptions = () => {
    const actions = [...new Set(permissions.map(item => item.action))];
    return actions.sort();
  };

  const handleEditRole = (roleId: number) => {
    console.log('Edit role clicked, navigating to:', `/dashboard/user/role-and-privilege/edit-role/${roleId}`);
    router.push(`/dashboard/user/permission/edit-pjp-master/${roleId}`);
  };

  useEffect(() => {
    const fetchPermissions = async () => {
      try {
        setLoading(true);
        
        // Build query parameters
        const params = new URLSearchParams();
        if (resourceFilter) params.append('resource', resourceFilter);
        if (actionFilter) params.append('action', actionFilter);
        
        const queryString = params.toString();
        const url = `/api/v1/permissions${queryString ? `?${queryString}` : ''}`;
        
        const response = await apiClient.get<ApiResponse>(url);
        
        if (response.data.data && response.data.data.length > 0) {
          setPermissions(response.data.data);
          setFilteredPermissions(response.data.data);
        } else {
          setPermissions([]);
          setFilteredPermissions([]);
        }
      } catch (error) {
        console.error('Error fetching Permissions:', error);
        setPermissions([]);
        setFilteredPermissions([]);
      } finally {
        setLoading(false);
      }
    };
    
    fetchPermissions();
  }, [resourceFilter, actionFilter]);

  useEffect(() => {
    // Update options when data changes
    setResourceOptions(getResourceOptions());
    setActionOptions(getActionOptions());
  }, [permissions]);

  useEffect(() => {
    // Filter by search term
    let filtered = permissions.filter(item =>
      (item.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.description || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.resource || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.action || '').toLowerCase().includes(searchTerm.toLowerCase())
    );
    
    setFilteredPermissions(filtered);
  }, [searchTerm, permissions]);

  const formatDateTime = (dateTimeString: string) => {
    if (!dateTimeString) return '-';
    const date = new Date(dateTimeString);
    return date.toLocaleDateString('id-ID', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getResourceTag = (resource: string) => {
    const colors = [
      'blue', 'green', 'orange', 'red', 'purple', 'cyan', 'magenta', 'gold'
    ];
    const colorIndex = resource.length % colors.length;
    return <Tag color={colors[colorIndex]}>{resource}</Tag>;
  };

  const getActionTag = (action: string) => {
    const actionColors: { [key: string]: string } = {
      'create': 'green',
      'read': 'blue',
      'update': 'orange',
      'delete': 'red',
      'full_access': 'purple'
    };
    
    return (
      <Tag color={actionColors[action] || 'default'}>
        {action.replace('_', ' ').toUpperCase()}
      </Tag>
    );
  };

  const columns = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: '8%',
      render: (id: number) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '600' }}>
          {id}
        </span>
      ),
    },
    {
      title: 'Permission Name',
      dataIndex: 'name',
      key: 'name',
      width: '20%',
      render: (name: string) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
          {name}
        </span>
      ),
    },
    {
      title: 'Description',
      dataIndex: 'description',
      key: 'description',
      width: '25%',
      render: (description: string) => (
        <span style={{ color: '#6B7280', fontSize: '14px' }}>
          {description || '-'}
        </span>
      ),
    },
    {
      title: 'Resource',
      dataIndex: 'resource',
      key: 'resource',
      width: '15%',
      render: (resource: string) => getResourceTag(resource),
    },
    {
      title: 'Action',
      dataIndex: 'action',
      key: 'action',
      width: '12%',
      render: (action: string) => getActionTag(action),
    },
    {
      title: 'Created At',
      dataIndex: 'created_at',
      key: 'created_at',
      width: '12%',
      render: (createdAt: string) => (
        <span style={{ color: '#6B7280', fontSize: '12px' }}>
          {formatDateTime(createdAt)}
        </span>
      ),
    },
    {
      title: 'Actions',
      key: 'actions',
      width: '8%',
      render: (_: any, record: Permission) => (
        <Space size="small">
          <Button
            type="text"
            icon={<EyeOutlined />}
            size="small"
            className="text-blue-600 hover:text-blue-800"
            onClick={() => {
              // Handle view action
              console.log('View Permission:', record);
            }}
          />
          <Button
            type="text"
            icon={<EditOutlined />}
            size="small"
            className="text-green-600 hover:text-green-800"
            onClick={() => {
              handleEditRole(record.id);
              console.log('Edit Permission:', record);
            }}
          />
        </Space>
      ),
    },
  ];

  const handleClearFilters = () => {
    setResourceFilter(undefined);
    setActionFilter(undefined);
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
              <h1 className="text-2xl font-semibold text-gray-800">Permissions Management</h1>
            </div>
            <Button
              type="primary"
              className="bg-blue-600 hover:bg-blue-700"
              onClick={()=> router.push('/dashboard/user/permission/add-permission')}
            >
              Add New Permission
            </Button>
          </div>

          {/* Card with Filters and Table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            {/* Search and Filters */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              <Input
                placeholder="Search permissions..."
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
                placeholder="Select Resource"
                value={resourceFilter}
                onChange={setResourceFilter}
                allowClear
                style={{ 
                  height: '36px'
                }}
                showSearch
                optionFilterProp="children"
              >
                {resourceOptions.map(resource => (
                  <Option key={resource} value={resource}>
                    {resource}
                  </Option>
                ))}
              </Select>

              <Select
                placeholder="Select Action"
                value={actionFilter}
                onChange={setActionFilter}
                allowClear
                style={{ 
                  height: '36px'
                }}
                showSearch
                optionFilterProp="children"
              >
                {actionOptions.map(action => (
                  <Option key={action} value={action}>
                    {action.replace('_', ' ').toUpperCase()}
                  </Option>
                ))}
              </Select>

              <Button
                type="default"
                onClick={handleClearFilters}
                style={{ height: '36px' }}
              >
                Clear Filters
              </Button>
            </div>

            <div className="flex justify-between items-center mb-4">
              <div></div>
              
              <div className="text-sm text-gray-500">
                Showing {filteredPermissions.length} of {permissions.length} records
              </div>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-4 gap-4 mb-6">
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                <div className="text-blue-600 text-sm font-medium">Total Permissions</div>
                <div className="text-blue-800 text-2xl font-bold">
                  {filteredPermissions.length}
                </div>
              </div>
              <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                <div className="text-green-600 text-sm font-medium">Resources</div>
                <div className="text-green-800 text-2xl font-bold">
                  {resourceOptions.length}
                </div>
              </div>
              <div className="bg-orange-50 p-4 rounded-lg border border-orange-200">
                <div className="text-orange-600 text-sm font-medium">Actions</div>
                <div className="text-orange-800 text-2xl font-bold">
                  {actionOptions.length}
                </div>
              </div>
              <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                <div className="text-purple-600 text-sm font-medium">Admin Access</div>
                <div className="text-purple-800 text-2xl font-bold">
                  {filteredPermissions.filter(item => item.action === 'full_access').length}
                </div>
              </div>
            </div>

            {/* Table */}
            <Table
              columns={columns}
              dataSource={filteredPermissions}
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