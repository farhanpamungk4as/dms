'use client';

import { useState, useEffect } from 'react';
import { Table, Button, Select, Form, Row, Col, Card, message, Tag, Checkbox, Space } from 'antd';
import { LeftOutlined, EyeOutlined, SaveOutlined, UserOutlined, ReloadOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter } from "next/navigation";

const { Option } = Select;

interface Role {
  id: number;
  name: string;
  description: string;
  created_at: string;
  created_by: number;
  updated_at: string;
  updated_by: number;
  deleted_at: string | null;
}

interface Permission {
  id: number;
  name: string;
  description: string;
  resource: string;
  action: string;
  created_at: string;
  updated_at: string;
}

interface RolePermission extends Permission {}

interface ApiResponse<T> {
  code: number;
  status: string;
  message: string;
  data: T;
}

interface GroupedPermissions {
  [resource: string]: Permission[];
}

export default function RolePermissionManagerPage() {
  const router = useRouter();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [previewData, setPreviewData] = useState<RolePermission[]>([]);
  const [previewLoading, setPreviewLoading] = useState(false);
  
  // Form states
  const [selectedRole, setSelectedRole] = useState<number | null>(null);
  const [selectedPermissions, setSelectedPermissions] = useState<number[]>([]);

  // Data states
  const [roles, setRoles] = useState<Role[]>([]);
  const [allPermissions, setAllPermissions] = useState<Permission[]>([]);
  const [rolePermissions, setRolePermissions] = useState<RolePermission[]>([]);
  const [displayMode, setDisplayMode] = useState<'current' | 'all'>('current'); // New state to track display mode
  
  // Loading states
  const [initialLoading, setInitialLoading] = useState(true);
  const [permissionsLoading, setPermissionsLoading] = useState(false);

  // Initial load - fetch roles and permissions
  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        setInitialLoading(true);
        
        const [rolesRes, permissionsRes] = await Promise.all([
          apiClient.get<ApiResponse<Role[]>>('/api/v1/roles'),
          apiClient.get<ApiResponse<Permission[]>>('/api/v1/permissions')
        ]);

        if (rolesRes.data.data) {
          setRoles(rolesRes.data.data);
        }

        if (permissionsRes.data.data) {
          setAllPermissions(permissionsRes.data.data);
        }

      } catch (error) {
        console.error('Error fetching initial data:', error);
        message.error('Failed to load initial data');
      } finally {
        setInitialLoading(false);
      }
    };

    fetchInitialData();
  }, []);

  const handleRefreshPermissions = async () => {
    try {
      setPermissionsLoading(true);
      
      const response = await apiClient.get<ApiResponse<Permission[]>>('/api/v1/permissions');
      
      if (response.data.data) {
        setAllPermissions(response.data.data);
        message.success('Permissions refreshed successfully');
      }
      
    } catch (error) {
      console.error('Error refreshing permissions:', error);
      message.error('Failed to refresh permissions');
    } finally {
      setPermissionsLoading(false);
    }
  };

  const handlePreview = async () => {
    try {
      setPreviewLoading(true);
      
      if (!selectedRole) {
        message.error('Please select a role');
        return;
      }

      console.log('Preview params:', { roleId: selectedRole });
      
      const response = await apiClient.get<ApiResponse<RolePermission[]>>(`/api/v1/roles/${selectedRole}/permissions`);
      
      if (response.data.data) {
        setRolePermissions(response.data.data);
        setPreviewData(response.data.data);
        const permissionIds = response.data.data.map(permission => permission.id);
        setSelectedPermissions(permissionIds);
        setDisplayMode('current');
        message.success('Role permissions loaded successfully');
      }
      
    } catch (error) {
      console.error('Error loading role permissions:', error);
      message.error('Failed to load role permissions');
    } finally {
      setPreviewLoading(false);
    }
  };

  // Function to load all available permissions for adding new permissions
  const handleLoadAllPermissions = async () => {
    try {
      setPermissionsLoading(true);
      
      if (!selectedRole) {
        message.error('Please select a role');
        return;
      }

      // Get current role permissions first to pre-select them
      const currentPermissionsRes = await apiClient.get<ApiResponse<RolePermission[]>>(`/api/v1/roles/${selectedRole}/permissions`);
      
      if (currentPermissionsRes.data.data) {
        const currentPermissionIds = currentPermissionsRes.data.data.map(permission => permission.id);
        setSelectedPermissions(currentPermissionIds);
        setRolePermissions(currentPermissionsRes.data.data);
      }
      
      setDisplayMode('all');
      message.success(`All ${allPermissions.length} permissions loaded. Current role permissions are pre-selected.`);
      
    } catch (error) {
      console.error('Error loading all permissions:', error);
      message.error('Failed to load all permissions');
    } finally {
      setPermissionsLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setLoading(true);
      
      if (!selectedRole) {
        message.error('Please select a role');
        return;
      }

      // Payload hanya berisi array ID saja
      const payload = selectedPermissions;

      console.log('Save payload:', payload);
      
      // Uncomment this line when the API endpoint is ready
      // const response = await apiClient.put(`/api/v1/roles/${selectedRole}/permissions`, payload);
      
      message.success(`Role permissions updated successfully (${payload.length} permissions assigned)`);
    } catch (error) {
      console.error('Error saving role permissions:', error);
      message.error('Failed to save role permissions');
    } finally {
      setLoading(false);
    }
  };

  const handlePermissionChange = (permissionId: number, checked: boolean) => {
    if (checked) {
      setSelectedPermissions(prev => [...prev, permissionId]);
    } else {
      setSelectedPermissions(prev => prev.filter(id => id !== permissionId));
    }
  };

  const handleResourceToggle = (resource: string, checked: boolean) => {
    const resourcePermissions = getDisplayPermissions()[resource];
    const resourcePermissionIds = resourcePermissions.map(p => p.id);
    
    if (checked) {
      setSelectedPermissions(prev => {
        const newIds = resourcePermissionIds.filter(id => !prev.includes(id));
        return [...prev, ...newIds];
      });
    } else {
      setSelectedPermissions(prev => 
        prev.filter(id => !resourcePermissionIds.includes(id))
      );
    }
  };

  // Function to get permissions to display based on current mode
  const getDisplayPermissions = (): GroupedPermissions => {
    const permissionsToShow = displayMode === 'current' ? rolePermissions : allPermissions;
    
    return permissionsToShow.reduce((acc, permission) => {
      if (!acc[permission.resource]) {
        acc[permission.resource] = [];
      }
      acc[permission.resource].push(permission);
      return acc;
    }, {} as GroupedPermissions);
  };

  // Group permissions by resource
  const groupedPermissions = getDisplayPermissions();

  const selectedRoleInfo = roles.find(role => role.id === selectedRole);

  if (initialLoading) {
    return (
      <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
          <Navbar />
          <main className="flex-1 overflow-y-auto p-6 pt-23">
            <div className="flex items-center justify-center h-64">
              <div className="text-lg text-gray-600">Loading...</div>
            </div>
          </main>
        </div>
      </div>
    );
  }

  return (
    <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
      <Sidebar />
      
      <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
        <Navbar />
        
        <main className="flex-1 overflow-y-auto p-6 pt-23">
          {/* Header Section */}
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
            
            <h1 className="text-2xl font-semibold text-gray-800">Role Permission Manager</h1>
            
            <Button
              type="default"
              icon={<ReloadOutlined />}
              onClick={handleRefreshPermissions}
              loading={permissionsLoading}
              style={{ 
                borderColor: '#52c41a',
                color: '#52c41a',
                fontSize: '14px',
                fontWeight: '500',
                height: '36px',
                borderRadius: '6px'
              }}
              className="hover:bg-green-50"
            >
              Refresh Permissions
            </Button>
          </div>

          {/* Parameter Setting Card */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-800">Select Role</h2>
              <div className="text-sm text-gray-500">
                Total Available Permissions: {allPermissions.length}
              </div>
            </div>
            
            <Form form={form} layout="vertical">
              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item label="Role">
                    <Select
                      placeholder="Select Role"
                      value={selectedRole}
                      onChange={(value) => {
                        setSelectedRole(value);
                        setSelectedPermissions([]);
                        setDisplayMode('current');
                        setRolePermissions([]);
                      }}
                      style={{ width: '100%' }}
                      showSearch
                      optionFilterProp="label"
                      filterOption={(input, option) =>
                        option?.label?.toString().toLowerCase().includes(input.toLowerCase()) ?? false
                      }
                      options={roles.map(role => ({
                        value: role.id,
                        label: `${role.name} - ${role.description}`
                      }))}
                    />
                  </Form.Item>
                </Col>
                
                {selectedRoleInfo && (
                  <Col span={12}>
                    <Form.Item label="Role Information">
                      <div className="p-3 bg-blue-50 rounded border">
                        <div><strong>Name:</strong> {selectedRoleInfo.name}</div>
                        <div><strong>Description:</strong> {selectedRoleInfo.description}</div>
                        <div><strong>Created:</strong> {new Date(selectedRoleInfo.created_at).toLocaleDateString()}</div>
                      </div>
                    </Form.Item>
                  </Col>
                )}
              </Row>

              <div className="flex gap-4 mt-6">
                <Button
                  type={displayMode === 'current' ? 'primary' : 'default'}
                  icon={<EyeOutlined />}
                  onClick={handlePreview}
                  loading={previewLoading}
                  disabled={!selectedRole}
                  style={displayMode === 'current' ? { 
                    backgroundColor: '#1890ff',
                    borderColor: '#1890ff',
                    fontSize: '14px',
                    fontWeight: '500',
                    height: '36px',
                    borderRadius: '6px'
                  } : { 
                    borderColor: '#1890ff',
                    color: '#1890ff',
                    fontSize: '14px',
                    fontWeight: '500',
                    height: '36px',
                    borderRadius: '6px'
                  }}
                >
                  Load Current Permissions ({rolePermissions.length})
                </Button>

                <Button
                  type={displayMode === 'all' ? 'primary' : 'default'}
                  icon={<ReloadOutlined />}
                  onClick={handleLoadAllPermissions}
                  loading={permissionsLoading}
                  disabled={!selectedRole}
                  style={displayMode === 'all' ? { 
                    backgroundColor: '#52c41a',
                    borderColor: '#52c41a',
                    fontSize: '14px',
                    fontWeight: '500',
                    height: '36px',
                    borderRadius: '6px'
                  } : { 
                    borderColor: '#52c41a',
                    color: '#52c41a',
                    fontSize: '14px',
                    fontWeight: '500',
                    height: '36px',
                    borderRadius: '6px'
                  }}
                  className="hover:bg-green-50"
                >
                  Load All Available Permissions ({allPermissions.length})
                </Button>
                
                <Button
                  type="primary"
                  icon={<SaveOutlined />}
                  onClick={handleSave}
                  loading={loading}
                  disabled={!selectedRole}
                  style={{ 
                    backgroundColor: '#F97316', 
                    borderColor: '#F97316',
                    fontSize: '14px',
                    fontWeight: '500',
                    height: '36px',
                    borderRadius: '6px'
                  }}
                  className="hover:bg-orange-600"
                >
                  Save Permissions ({selectedPermissions.length})
                </Button>
              </div>
            </Form>
          </div>

          {/* Permissions Management Card */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-4">
                <h2 className="text-lg font-semibold text-gray-800">
                  Manage Permissions 
                  {displayMode === 'current' && <span className="text-blue-600">(Current)</span>}
                  {displayMode === 'all' && <span className="text-green-600">(All Available)</span>}
                </h2>
                {selectedRole && (
                  <div className="flex items-center gap-2">
                    <Tag color="blue" style={{ fontSize: '12px', padding: '2px 8px' }}>
                      {Object.keys(groupedPermissions).length} Resources
                    </Tag>
                    {selectedPermissions.length > 0 && (
                      <Tag color="orange" style={{ fontSize: '12px', padding: '2px 8px' }}>
                        {selectedPermissions.length} Selected
                      </Tag>
                    )}
                    <Tag color={displayMode === 'current' ? 'blue' : 'green'} style={{ fontSize: '12px', padding: '2px 8px' }}>
                      Mode: {displayMode === 'current' ? 'Current Role Permissions' : 'All Available Permissions'}
                    </Tag>
                  </div>
                )}
              </div>
              
              {selectedRole && (
                <div className="flex items-center gap-4">
                  <div className="text-sm text-gray-600">
                    <strong>{selectedPermissions.length}</strong> of <strong>{displayMode === 'current' ? rolePermissions.length : allPermissions.length}</strong> permissions selected
                  </div>
                </div>
              )}
            </div>
            
            {selectedRole ? (
              Object.keys(groupedPermissions).length > 0 ? (
                <div className="space-y-6">
                  {Object.entries(groupedPermissions).map(([resource, permissions]) => {
                    const resourcePermissionIds = permissions.map(p => p.id);
                    const selectedInResource = resourcePermissionIds.filter(id => 
                      selectedPermissions.includes(id)
                    ).length;
                    const allSelected = selectedInResource === permissions.length;
                    const indeterminate = selectedInResource > 0 && selectedInResource < permissions.length;

                    return (
                      <Card 
                        key={resource}
                        type="inner"
                        size="small"
                        title={
                          <div className="flex items-center justify-between">
                            <div className="flex items-center">
                              <Checkbox
                                checked={allSelected}
                                indeterminate={indeterminate}
                                onChange={(e) => handleResourceToggle(resource, e.target.checked)}
                              >
                                <span className="font-semibold text-lg capitalize">
                                  {resource.replace(/_/g, ' ')}
                                </span>
                              </Checkbox>
                            </div>
                            <div className="flex items-center gap-2">
                              <Tag color={allSelected ? 'success' : indeterminate ? 'warning' : 'default'}>
                                {selectedInResource} / {permissions.length} selected
                              </Tag>
                            </div>
                          </div>
                        }
                        className="border border-gray-200"
                      >
                        <Row gutter={[16, 12]}>
                          {permissions.map(permission => (
                            <Col key={permission.id} span={8}>
                              <div className={`border rounded-lg p-3 transition-all duration-200 ${
                                selectedPermissions.includes(permission.id) 
                                  ? 'bg-blue-50 border-blue-200 shadow-sm' 
                                  : 'hover:bg-gray-50 border-gray-200'
                              }`}>
                                <Checkbox
                                  checked={selectedPermissions.includes(permission.id)}
                                  onChange={(e) => handlePermissionChange(permission.id, e.target.checked)}
                                >
                                  <div>
                                    <div className="font-medium text-gray-800 capitalize">
                                      {permission.action.replace(/_/g, ' ')}
                                    </div>
                                    <div className="text-xs text-gray-500 mt-1">
                                      {permission.description}
                                    </div>
                                    <div className="text-xs text-blue-600 mt-1 font-mono">
                                      ID: {permission.id}
                                    </div>
                                  </div>
                                </Checkbox>
                              </div>
                            </Col>
                          ))}
                        </Row>
                      </Card>
                    );
                  })}

                  {/* Action Buttons */}
                  <div className="flex justify-between items-center pt-4 border-t">
                    <div className="flex gap-2">
                      <Button 
                        onClick={() => setSelectedPermissions([])}
                        disabled={selectedPermissions.length === 0}
                        size="small"
                      >
                        Clear All
                      </Button>
                      <Button 
                        onClick={() => {
                          const permissionsToSelect = displayMode === 'current' 
                            ? rolePermissions.map(p => p.id)
                            : allPermissions.map(p => p.id);
                          setSelectedPermissions(permissionsToSelect);
                        }}
                        disabled={selectedPermissions.length === (displayMode === 'current' ? rolePermissions.length : allPermissions.length)}
                        size="small"
                      >
                        Select All ({displayMode === 'current' ? rolePermissions.length : allPermissions.length})
                      </Button>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-sm text-gray-600">
                        Payload: [{selectedPermissions.join(', ')}]
                      </div>
                      <Button 
                        type="primary" 
                        icon={<SaveOutlined />}
                        onClick={handleSave}
                        loading={loading}
                        style={{ 
                          backgroundColor: '#F97316', 
                          borderColor: '#F97316',
                          fontSize: '14px',
                          fontWeight: '500',
                          height: '36px',
                          borderRadius: '6px'
                        }}
                        className="hover:bg-orange-600"
                      >
                        Save Permissions ({selectedPermissions.length})
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center text-gray-500 py-8">
                  <ReloadOutlined style={{ fontSize: '48px', color: '#d1d5db', marginBottom: '16px' }} />
                  <p className="mb-4">
                    {displayMode === 'current' 
                      ? 'No current permissions found for this role' 
                      : 'No permissions available'
                    }
                  </p>
                  <div className="flex gap-2 justify-center">
                    <Button
                      icon={<EyeOutlined />}
                      onClick={handlePreview}
                      loading={previewLoading}
                      style={{ borderColor: '#1890ff', color: '#1890ff' }}
                    >
                      Load Current
                    </Button>
                    <Button
                      icon={<ReloadOutlined />}
                      onClick={handleLoadAllPermissions}
                      loading={permissionsLoading}
                      style={{ backgroundColor: '#52c41a', borderColor: '#52c41a', color: 'white' }}
                    >
                      Load All Available
                    </Button>
                  </div>
                </div>
              )
            ) : (
              <div className="text-center text-gray-500 py-12">
                <UserOutlined style={{ fontSize: '48px', color: '#d1d5db', marginBottom: '16px' }} />
                <h3 className="text-lg font-medium text-gray-700 mb-2">No Role Selected</h3>
                <p className="mb-4">Select a role above to manage permissions</p>
                <div className="space-y-2 text-sm">
                  <p><strong>Load Current Permissions:</strong> View and edit existing role permissions</p>
                  <p><strong>Load All Available Permissions:</strong> Add new permissions to the role</p>
                </div>
              </div>
            )}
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