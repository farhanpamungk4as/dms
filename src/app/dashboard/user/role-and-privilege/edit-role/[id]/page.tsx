'use client';

import { useState, useEffect } from 'react';
import { Form, Button, Input, Select, Space, message, Switch, Spin, Checkbox, Card } from 'antd';
import { LeftOutlined } from '@ant-design/icons';
import { useParams, useRouter } from 'next/navigation';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import SuccessModal from '@/app/components/dialog-box/dialog-box';


const { Option } = Select;
const { TextArea } = Input;

interface Role {
  id: number;
  name: string;
  username?: string;
  email?: string;
  full_name?: string;
  role: string;
  user_type?: string;
  enabled: boolean;
  privileges?: string[];
  description?: string;
  created_at?: string;
  updated_at?: string;
}

interface RoleResponse {
  code: number;
  data: Role;
  message: string;
  status: string;
}

interface UpdateRoleData {
  name: string;
  role: string;
  enabled: boolean;
  privileges: string[];
  description?: string;
}

// Available privileges - sesuaikan dengan kebutuhan aplikasi Anda
const availablePrivileges = [
  // User Management
  { value: 'user.view', label: 'View Users', category: 'User Management' },
  { value: 'user.create', label: 'Create Users', category: 'User Management' },
  { value: 'user.edit', label: 'Edit Users', category: 'User Management' },
  { value: 'user.delete', label: 'Delete Users', category: 'User Management' },
  
  // Customer Management
  { value: 'customer.view', label: 'View Customers', category: 'Customer Management' },
  { value: 'customer.create', label: 'Create Customers', category: 'Customer Management' },
  { value: 'customer.edit', label: 'Edit Customers', category: 'Customer Management' },
  { value: 'customer.delete', label: 'Delete Customers', category: 'Customer Management' },
  
  // Role Management
  { value: 'role.view', label: 'View Roles', category: 'Role Management' },
  { value: 'role.create', label: 'Create Roles', category: 'Role Management' },
  { value: 'role.edit', label: 'Edit Roles', category: 'Role Management' },
  { value: 'role.delete', label: 'Delete Roles', category: 'Role Management' },
  
  // Reports
  { value: 'report.view', label: 'View Reports', category: 'Reports' },
  { value: 'report.export', label: 'Export Reports', category: 'Reports' },
  
  // Settings
  { value: 'settings.view', label: 'View Settings', category: 'Settings' },
  { value: 'settings.edit', label: 'Edit Settings', category: 'Settings' },
];

export default function EditRolePage() {
  const params = useParams();
  const router = useRouter();
  const roleId = params?.id as string;
  
  const [form] = Form.useForm();
  const [role, setRole] = useState<Role | null>(null);
  const [loading, setLoading] = useState(false);
  const [roleLoading, setRoleLoading] = useState(true);
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [updatedRoleName, setUpdatedRoleName] = useState('');
  const [selectedPrivileges, setSelectedPrivileges] = useState<string[]>([]);

  // Fetch role data
  useEffect(() => {
    const fetchRole = async () => {
      if (!roleId) return;
      
      try {
        const response = await apiClient.get<RoleResponse>(`/api/v1/roles/${roleId}`);
        console.log('Role data:', response.data);
        
        if (response.data.status === 'success' && response.data.data) {
          const roleData = response.data.data;
          setRole(roleData);
          
          // Set form values
          form.setFieldsValue({
            name: roleData.name,
            role: roleData.role,
            username: roleData.username,
            email: roleData.email,
            enabled: roleData.enabled,
            description: roleData.description,
          });
          
          // Set selected privileges if they exist
          if (roleData.privileges && Array.isArray(roleData.privileges)) {
            setSelectedPrivileges(roleData.privileges);
          }
        }
      } catch (error) {
        console.error("Error fetching role:", error);
        message.error('Failed to load role data');
      } finally {
        setRoleLoading(false);
      }
    };

    fetchRole();
  }, [roleId, form]);

  const handleSubmit = async (values: any) => {
    setLoading(true);
    try {
      // Prepare data
      const roleData: UpdateRoleData = {
        name: values.name,
        role: values.role || 'user',
        enabled: values.enabled || false,
        privileges: selectedPrivileges,
        description: values.description,
      };

      console.log('Updating role with data:', roleData);
      
      const response = await apiClient.put(`/api/v1/roles/${roleId}`, roleData);
      
      console.log('Response:', response.data);
      
      if (response.data.status === 'success') {
        setUpdatedRoleName(values.name);
        setSuccessModalVisible(true);
      } else {
        message.error(response.data.message || 'Failed to update role');
      }
    } catch (error: any) {
      console.error("Error updating role:", error);
      
      // Display backend error message
      if (error.response?.data) {
        const errorData = error.response.data;
        if (errorData.error) {
          message.error(`Update failed: ${errorData.error}`);
        } else if (errorData.message) {
          message.error(`Error: ${errorData.message}`);
        } else {
          message.error('Failed to update role');
        }
      } else {
        message.error('Network error or server unavailable');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    router.push('/dashboard/user/role-and-privilege');
  };

  const handleSuccessModalOk = () => {
    setSuccessModalVisible(false);
    router.push('/dashboard/user/role-and-privilege');
  };

  const handlePrivilegeChange = (checkedValues: any) => {
    setSelectedPrivileges(checkedValues);
  };

  // Group privileges by category
  const groupedPrivileges = availablePrivileges.reduce((acc, privilege) => {
    if (!acc[privilege.category]) {
      acc[privilege.category] = [];
    }
    acc[privilege.category].push(privilege);
    return acc;
  }, {} as Record<string, typeof availablePrivileges>);

  if (roleLoading) {
    return (
      <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
          <Navbar />
          <main className="flex-1 overflow-y-auto p-6 pt-23">
            <div className="flex items-center justify-center h-full">
              <Spin size="large" tip="Loading role data..." />
            </div>
          </main>
        </div>
      </div>
    );
  }

  if (!role) {
    return (
      <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
          <Navbar />
          <main className="flex-1 overflow-y-auto p-6 pt-23">
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <h3 className="text-lg font-medium text-gray-800 mb-2">Role not found</h3>
                <p className="text-gray-600 mb-4">Role ID: {roleId}</p>
                <Button onClick={handleBack}>Back to Role List</Button>
              </div>
            </div>
          </main>
        </div>
      </div>
    );
  }

  return (
    <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
      <Sidebar />
      
      {/* Container utama dengan margin left untuk sidebar */}
      <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
        <Navbar />
        
        {/* Main content dengan padding top untuk menghindari navbar */}
        <main className="flex-1 overflow-y-auto p-6 pt-23">
          {/* Header Section */}
          <div className="flex items-center justify-between mb-6">
            <Button 
              type="text" 
              icon={<LeftOutlined />}
              onClick={handleBack}
              className="flex items-center text-gray-600 hover:text-gray-800"
              style={{ fontSize: '14px' }}
            >
              Back
            </Button>
          </div>

          {/* Main Card */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
            <div className="text-center mb-8">
              <h1 className="text-2xl font-semibold text-gray-800 mb-2">Edit Role</h1>
              <p className="text-gray-600">Update role information and privileges</p>
              <div className="mt-2 text-sm text-gray-500">
                Role ID: #{role?.id}
              </div>
            </div>

            {/* Form Container */}
            <Form
              form={form}
              layout="vertical"
              onFinish={handleSubmit}
            >
              <div className="grid grid-cols-2 gap-8">
                {/* Kolom Kiri - Basic Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium text-gray-800 mb-4 border-b pb-2">
                    Basic Information
                  </h3>
                  
                  {/* Role Name */}
                  <Form.Item
                    label="Role Name"
                    name="name"
                    rules={[
                      { required: true, message: 'Please input role name!' }
                    ]}
                  >
                    <Input 
                      placeholder="e.g. Administrator"
                      style={{ 
                        borderRadius: '6px',
                        height: '40px',
                        fontSize: '14px'
                      }}
                    />
                  </Form.Item>

                  {/* Role Type */}
                  <Form.Item
                    label="Role Type"
                    name="role"
                    rules={[
                      { message: 'Please select role type!' }
                    ]}
                  >
                    <Select
                      placeholder="Select role type"
                      style={{ 
                        height: '40px'
                      }}
                    >
                      <Option value="admin">Admin</Option>
                      <Option value="manager">Manager</Option>
                      <Option value="supervisor">Supervisor</Option>
                      <Option value="user">User</Option>
                      <Option value="viewer">Viewer</Option>
                    </Select>
                  </Form.Item>

                  {/* Username (if applicable) */}
                  <Form.Item
                    label="Username (Optional)"
                    name="username"
                  >
                    <Input 
                      placeholder="e.g. admin_user"
                      style={{ 
                        borderRadius: '6px',
                        height: '40px',
                        fontSize: '14px'
                      }}
                    />
                  </Form.Item>

                  {/* Email (if applicable) */}
                  <Form.Item
                    label="Email (Optional)"
                    name="email"
                    rules={[
                      { type: 'email', message: 'Please input valid email!' }
                    ]}
                  >
                    <Input 
                      placeholder="e.g. admin@example.com"
                      style={{ 
                        borderRadius: '6px',
                        height: '40px',
                        fontSize: '14px'
                      }}
                    />
                  </Form.Item>

                  {/* Description */}
                  <Form.Item
                    label="Description"
                    name="description"
                  >
                    <TextArea 
                      placeholder="Describe the role responsibilities..."
                      rows={4}
                      style={{ 
                        borderRadius: '6px',
                        fontSize: '14px'
                      }}
                    />
                  </Form.Item>

                  {/* Status Switch */}
                  <Form.Item
                    label="Status"
                    name="enabled"
                    valuePropName="checked"
                  >
                    <Switch 
                      checkedChildren="Active" 
                      unCheckedChildren="Inactive"
                    />
                  </Form.Item>

                  {/* Role Info */}
                  {role.created_at && (
                    <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                      <h4 className="text-sm font-medium text-gray-700 mb-2">Role Information</h4>
                      <div className="space-y-1 text-xs text-gray-600">
                        <p>Created: {new Date(role.created_at).toLocaleDateString('id-ID', { 
                          year: 'numeric', 
                          month: 'long', 
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}</p>
                        {role.updated_at && (
                          <p>Last Updated: {new Date(role.updated_at).toLocaleDateString('id-ID', { 
                            year: 'numeric', 
                            month: 'long', 
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}</p>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Kolom Kanan - Privileges */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium text-gray-800 mb-4 border-b pb-2">
                    Privileges & Permissions
                  </h3>
                  
                  <div className="space-y-4 max-h-96 overflow-y-auto pr-2">
                    <Checkbox.Group
                      value={selectedPrivileges}
                      onChange={handlePrivilegeChange}
                      className="w-full"
                    >
                      {Object.entries(groupedPrivileges).map(([category, privileges]) => (
                        <Card 
                          key={category}
                          size="small"
                          title={<span className="text-sm font-medium">{category}</span>}
                          className="mb-3"
                          style={{ borderRadius: '8px' }}
                        >
                          <div className="grid grid-cols-1 gap-2">
                            {privileges.map(privilege => (
                              <Checkbox 
                                key={privilege.value} 
                                value={privilege.value}
                                className="ml-0"
                              >
                                <span className="text-sm">{privilege.label}</span>
                              </Checkbox>
                            ))}
                          </div>
                        </Card>
                      ))}
                    </Checkbox.Group>
                  </div>

                  {/* Quick Actions */}
                  <div className="mt-4 flex gap-2">
                    <Button 
                      size="small" 
                      onClick={() => {
                        const allPrivileges = availablePrivileges.map(p => p.value);
                        setSelectedPrivileges(allPrivileges);
                      }}
                    >
                      Select All
                    </Button>
                    <Button 
                      size="small" 
                      onClick={() => setSelectedPrivileges([])}
                    >
                      Clear All
                    </Button>
                  </div>

                  {/* Selected Count */}
                  <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
                    <p className="text-sm text-blue-800">
                      <strong>{selectedPrivileges.length}</strong> privileges selected
                    </p>
                  </div>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex justify-between mt-8 pt-6 border-t">
                <Button 
                  danger
                  onClick={() => {
                    if (window.confirm('Are you sure you want to delete this role? This may affect users assigned to this role.')) {
                      // Implement delete functionality
                      apiClient.delete(`/api/v1/roles/${roleId}`)
                        .then(() => {
                          message.success('Role deleted successfully');
                          router.push('/dashboard/user/role-and-privilege');
                        })
                        .catch((error) => {
                          console.error('Error deleting role:', error);
                          message.error('Failed to delete role');
                        });
                    }
                  }}
                  style={{ 
                    borderRadius: '6px',
                    paddingLeft: '24px',
                    paddingRight: '24px'
                  }}
                >
                  Delete Role
                </Button>
                
                <Space>
                  <Button 
                    onClick={handleBack}
                    size="large"
                    style={{ 
                      borderRadius: '6px',
                      paddingLeft: '32px',
                      paddingRight: '32px'
                    }}
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="primary" 
                    htmlType="submit"
                    loading={loading}
                    size="large"
                    style={{ 
                      backgroundColor: '#1890ff',
                      borderRadius: '6px',
                      paddingLeft: '32px',
                      paddingRight: '32px'
                    }}
                  >
                    Update Role
                  </Button>
                </Space>
              </div>
            </Form>
          </div>

          <div className="mt-8 text-center text-sm text-gray-500">
            Copyright © 2025 Rama Putra Djaya. All Rights Reserved
          </div>
        </main>
      </div>

      {/* Success Modal */}
      <SuccessModal
        visible={successModalVisible}
        onOk={handleSuccessModalOk}
        userName={updatedRoleName}
        title="Role Updated Successfully!"
        message="has been updated successfully."
      />
    </div>
  );
}