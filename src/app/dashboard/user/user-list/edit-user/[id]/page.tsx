'use client';

import { useState, useEffect } from 'react';
import { Form, Button, Input, Select, Space, message, Modal, Spin, Table } from 'antd';
import { LeftOutlined, CameraOutlined, ExclamationCircleOutlined, PlusOutlined } from '@ant-design/icons';
import { useParams, useRouter } from 'next/navigation';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import SuccessModal from '@/app/components/dialog-box/dialog-box';

const { Option } = Select;

interface Role {
  id: number;
  name: string;
  description: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

interface User {
  id: number;
  code: string;
  sales_code: string;
  employee_code: string;
  identification_number: string;
  hire_date?: string;
  username: string;
  email: string;
  enabled: boolean;
  first_name: string;
  middle_name?: string;
  last_name?: string;
  full_name: string;
  gender?: string;
  birth_date?: string;
  phone?: string;
  location?: string;
  territory?: string;
  role_id: number;
  user_type: string;
  role?: Role;
  user_branches?: UserBranches[];
}

interface ApiResponse {
  code: number;
  data: Role[];
  message: string;
  status: string;
}

interface UserResponse {
  code: number;
  data: User;
  message: string;
  status: string;
}

interface UpdateUserData {
  code: string;
  sales_code: string;
  employee_code: string;
  identification_number: string;
  hire_date?: string;
  username: string;
  email: string;
  password?: string;
  enabled: boolean;
  first_name: string;
  middle_name?: string;
  last_name?: string;
  full_name: string;
  gender?: string;
  birth_date?: string;
  phone?: string;
  location?: string;
  territory?: string;
  role_id: number;
  user_type: string;
  user_branches?: Array<{
    branch_id: number;
    crm_sales_code: string;
    crm_branch_code: string;
  }>;
}

interface UserBranches {
  branch_id: number;
  branch_name: string;
  crm_sales_code: string;
  crm_branch_code: string;
}

interface Branch {
  id: number;
  code: string;
  name: string;
}

export default function EditUserPage() {
  const params = useParams();
  const router = useRouter();
  const userId = params?.id as string;
  
  const [form] = Form.useForm();
  const [userBranchesForm] = Form.useForm();
  const [roles, setRoles] = useState<Role[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(false);
  const [rolesLoading, setRolesLoading] = useState(true);
  const [userLoading, setUserLoading] = useState(true);
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [updatedUserName, setUpdatedUserName] = useState('');
  const [branches, setBranches] = useState<Branch[]>([]);
  const [errorModalVisible, setErrorModalVisible] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [errorDetails, setErrorDetails] = useState('');
  const [editingUserBranches, setEditingUserBranches] = useState<number | null>(null);
  const [userBranchVisible, setUserBranchVisible] = useState(false);
  const [UserBranches, setUserBranches] = useState<UserBranches[]>([]);

  // Fetch user data
  useEffect(() => {
    const fetchUser = async () => {
      if (!userId) return;
      
      try {
        const response = await apiClient.get<UserResponse>(`/api/v1/users/${userId}`);
        if (response.data.status === 'success') {
          const userData = response.data.data;
          setUser(userData);
          
          // Set form values
          form.setFieldsValue({
            code: userData.code,
            sales_code: userData.sales_code,
            employee_code: userData.employee_code,
            identification_number: userData.identification_number,
            hire_date: userData.hire_date,
            username: userData.username,
            email: userData.email,
            enabled: userData.enabled,
            first_name: userData.first_name,
            middle_name: userData.middle_name,
            last_name: userData.last_name,
            full_name: userData.full_name,
            gender: userData.gender,
            birth_date: userData.birth_date,
            phone: userData.phone,
            location: userData.location,
            role_id: userData.role_id,
            user_type: userData.user_type,
          });

          // Set user branches if available
          if (userData.user_branches && userData.user_branches.length > 0) {
            setUserBranches(userData.user_branches);
          }
        }
      } catch (error) {
        console.error("Error fetching user:", error);
        message.error('Failed to load user data');
      } finally {
        setUserLoading(false);
      }
    };

    fetchUser();
  }, [userId, form]);

  // Fetch roles and branches
  useEffect(() => {
    const fetchRoles = async () => {
      try {
        const response = await apiClient.get<ApiResponse>('/api/v1/roles');
        if (response.data.status === 'success') {
          setRoles(response.data.data);
        }
        const branchResponse = await apiClient.get('/api/v1/branches');
        setBranches(branchResponse.data.data);
      } catch (error) {
        console.error("Error fetching roles:", error);
        message.error('Failed to load roles');
      } finally {
        setRolesLoading(false);
      }
    };
    fetchRoles();
  }, []);

  const handleSubmit = async (values: any) => {
    setLoading(true);
    try {
      // Prepare user branches payload
      const userBranchesPayload = UserBranches.map(branch => ({
        branch_id: branch.branch_id,
        crm_sales_code: branch.crm_sales_code,
        crm_branch_code: branch.crm_branch_code
      }));

      // Prepare data
      const userData: UpdateUserData = {
        ...values,
        enabled: values.enabled,
        user_type: values.user_type || 'regular',
        user_branches: userBranchesPayload,
        // Remove empty optional fields
        hire_date: values.hire_date || undefined,
        middle_name: values.middle_name || undefined,
        last_name: values.last_name || undefined,
        gender: values.gender || undefined,
        birth_date: values.birth_date || undefined,
        phone: values.phone || undefined,
        location: values.location || undefined,
      };

      // Only include password if it's provided
      if (values.password && values.password.trim()) {
        userData.password = values.password;
      }

      console.log('Updating user with data:', userData);
      
      const response = await apiClient.put(`/api/v1/users/${userId}`, userData);
      
      console.log('Response:', response.data);
      
      if (response.data.status === 'success') {
        setUpdatedUserName(values.full_name || values.username);
        setSuccessModalVisible(true);
      } else {
        const errorResponse = response.data;
        setErrorMessage(errorResponse.message || 'Failed to update user');
        setErrorDetails(errorResponse.error || '');
        setErrorModalVisible(true);
      }
    } catch (error: any) {
      console.error("Error updating user:", error);
      
      if (error.response?.data) {
        const errorResponse = error.response.data;
        setErrorMessage(errorResponse.message || 'Failed to update user');
        setErrorDetails(errorResponse.error || '');
        setErrorModalVisible(true);
      } else {
        message.error('Network error or server unavailable');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAddUserBranches = () => {
    setEditingUserBranches(null);
    userBranchesForm.resetFields();
    setUserBranchVisible(true);
  };

  const handleBranchesSelect = (branchId: number) => {
    const selectedBranch = branches.find(branch => branch.id === branchId);
    if (selectedBranch) {
      userBranchesForm.setFieldsValue({
        branch_name: selectedBranch.name
      });
    }
  };

  const handleAddUserBranchesSubmit = (values: any) => {
    const selectedBranch = branches.find(b => b.id === values.branch_id);
    
    const payload: UserBranches = {
      branch_id: values.branch_id,
      branch_name: selectedBranch ? selectedBranch.name : '',
      crm_branch_code: values.crm_branch_code,
      crm_sales_code: values.crm_sales_code
    };

    if (editingUserBranches !== null) {
      const updatedUserBranches = [...UserBranches];
      updatedUserBranches[editingUserBranches] = payload;
      setUserBranches(updatedUserBranches);
      message.success('User Branch updated successfully');
    } else {
      setUserBranches([...UserBranches, payload]);
      message.success('User Branch added successfully');
    }
    setUserBranchVisible(false);
    userBranchesForm.resetFields();
    setEditingUserBranches(null);
  };

  const handleBack = () => {
    router.push('/dashboard/user/user-list');
  };

  const handleSuccessModalOk = () => {
    setSuccessModalVisible(false);
    window.location.reload()
  };

  if (userLoading) {
    return (
      <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
          <Navbar />
          <main className="flex-1 overflow-y-auto p-6 pt-23">
            <div className="flex items-center justify-center h-full">
              <Spin size="large" />
            </div>
          </main>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
          <Navbar />
          <main className="flex-1 overflow-y-auto p-6 pt-23">
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <h3 className="text-lg font-medium text-gray-800 mb-2">User not found</h3>
                <Button onClick={handleBack}>Back to User List</Button>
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
      
      <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
        <Navbar />
        
        <main className="flex-1 overflow-y-auto p-6 pt-23">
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

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
            <div className="text-center mb-8">
              <h1 className="text-2xl font-semibold text-gray-800 mb-2">Edit User</h1>
              <p className="text-gray-600">Update user information for {user.full_name || user.username}</p>
            </div>

            <div className="flex gap-8">
              <div className="flex-1">
                <Form
                  form={form}
                  layout="vertical"
                  onFinish={handleSubmit}
                >
                  <div className="flex gap-8">
                    {/* Kolom Kiri - Account Information */}
                    <div className="w-1/2 space-y-4">
                      <h3 className="text-lg font-medium text-gray-800 mb-4 border-b pb-2">Account Information</h3>
                      
                      <Form.Item
                        label="Code"
                        name="code"
                        rules={[{ required: true, message: 'Please input code!' }]}
                      >
                        <Input 
                          placeholder="Masukkan code (e.g. USR001)"
                          style={{ borderRadius: '6px', height: '40px', fontSize: '14px' }}
                          readOnly
                        />
                      </Form.Item>

                      <Form.Item
                        label="Sales Code"
                        name="sales_code"
                        rules={[{ required: true, message: 'Please input sales code!' }]}
                      >
                        <Input 
                          placeholder="Masukkan sales code (e.g. SLS001)"
                          style={{ borderRadius: '6px', height: '40px', fontSize: '14px' }}
                        />
                      </Form.Item>

                      <Form.Item
                        label="Employee Code"
                        name="employee_code"
                        rules={[{ required: true, message: 'Please input employee code!' }]}
                      >
                        <Input 
                          placeholder="Masukkan employee code (e.g. EMP001)"
                          style={{ borderRadius: '6px', height: '40px', fontSize: '14px' }}
                        />
                      </Form.Item>

                      <Form.Item
                        label="Identification Number"
                        name="identification_number"
                        rules={[{ required: true, message: 'Please input identification number!' }]}
                      >
                        <Input 
                          placeholder="Masukkan ID number (e.g. ID123456789)"
                          style={{ borderRadius: '6px', height: '40px', fontSize: '14px' }}
                        />
                      </Form.Item>

                      <Form.Item
                        label="Username"
                        name="username"
                        rules={[
                          { required: true, message: 'Please input username!' },
                          { min: 3, message: 'Username must be at least 3 characters!' }
                        ]}
                      >
                        <Input 
                          placeholder="Masukkan username"
                          style={{ borderRadius: '6px', height: '40px', fontSize: '14px' }}
                        />
                      </Form.Item>

                      <Form.Item
                        label="Password (Leave empty to keep current password)"
                        name="password"
                        rules={[{ min: 6, message: 'Password must be at least 6 characters!' }]}
                      >
                        <Input.Password 
                          placeholder="Masukkan password baru (opsional)"
                          style={{ borderRadius: '6px', height: '40px', fontSize: '14px' }}
                        />
                      </Form.Item>

                      <Form.Item
                        label="Email"
                        name="email"
                        rules={[
                          { required: true, message: 'Please input email!' },
                          { type: 'email', message: 'Please enter a valid email!' }
                        ]}
                      >
                        <Input 
                          placeholder="Masukkan email"
                          style={{ borderRadius: '6px', height: '40px', fontSize: '14px' }}
                        />
                      </Form.Item>

                      <Form.Item
                        label="Status"
                        name="enabled"
                        rules={[{ required: true, message: 'Please select status!' }]}
                      >
                        <Select style={{ height: '40px' }}>
                          <Option value={true}>Active</Option>
                          <Option value={false}>Inactive</Option>
                        </Select>
                      </Form.Item>
                    </div>

                    {/* Kolom Kanan - Personal Information */}
                    <div className="w-1/2 space-y-4">
                      <h3 className="text-lg font-medium text-gray-800 mb-4 border-b pb-2">Personal Information</h3>
                      
                      <Form.Item
                        label="First Name"
                        name="first_name"
                        rules={[{ required: true, message: 'Please input first name!' }]}
                      >
                        <Input 
                          placeholder="Masukkan nama depan"
                          style={{ borderRadius: '6px', height: '40px', fontSize: '14px' }}
                        />
                      </Form.Item>

                      <Form.Item label="Middle Name (Optional)" name="middle_name">
                        <Input 
                          placeholder="Masukkan nama tengah"
                          style={{ borderRadius: '6px', height: '40px', fontSize: '14px' }}
                        />
                      </Form.Item>

                      <Form.Item label="Last Name (Optional)" name="last_name">
                        <Input 
                          placeholder="Masukkan nama belakang"
                          style={{ borderRadius: '6px', height: '40px', fontSize: '14px' }}
                        />
                      </Form.Item>

                      <Form.Item
                        label="Full Name"
                        name="full_name"
                        rules={[{ required: true, message: 'Please input full name!' }]}
                      >
                        <Input 
                          placeholder="Masukkan nama lengkap"
                          style={{ borderRadius: '6px', height: '40px', fontSize: '14px' }}
                        />
                      </Form.Item>

                      <Form.Item label="Phone (Optional)" name="phone">
                        <Input 
                          placeholder="Masukkan nomor telepon"
                          style={{ borderRadius: '6px', height: '40px', fontSize: '14px' }}
                        />
                      </Form.Item>

                      <Form.Item label="Location (Optional)" name="location">
                        <Input 
                          placeholder="Masukkan lokasi"
                          style={{ borderRadius: '6px', height: '40px', fontSize: '14px' }}
                        />
                      </Form.Item>

                      <Form.Item
                        label="User Role"
                        name="role_id"
                        rules={[{ required: true, message: 'Please select a role!' }]}
                      >
                        <Select
                          placeholder="Select role type"
                          loading={rolesLoading}
                          style={{ height: '40px' }}
                        >
                          {roles.map(role => (
                            <Option key={role.id} value={role.id}>
                              {role.name}
                            </Option>
                          ))}
                        </Select>
                      </Form.Item>

                      <Form.Item
                        label="User Type"
                        name="user_type"
                        rules={[{ required: true, message: 'Please select user type!' }]}
                      >
                        <Select style={{ height: '40px' }}>
                          <Option value="regular">Regular</Option>
                          <Option value="admin">Admin</Option>
                          <Option value="manager">Manager</Option>
                        </Select>
                      </Form.Item>
                    </div>
                  </div>

                  {/* User Branches Section */}
                  <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 mt-6">
                    <div className="flex items-center justify-between mb-6">
                      <h2 className="text-xl font-semibold text-gray-800">User Branches</h2>
                      <Button 
                        type="primary"
                        icon={<PlusOutlined />}
                        onClick={handleAddUserBranches}
                        style={{ borderRadius: '6px', height: '40px' }}
                      >
                        Add Branch
                      </Button>
                    </div>

                    <Table
                      dataSource={UserBranches}
                      columns={[
                        {
                          title: 'Branch',
                          dataIndex: 'branch_name',
                          key: 'branch',
                        },
                        {
                          title: 'CRM Sales Code',
                          dataIndex: 'crm_sales_code',
                          key: 'crm_sales_code',
                        },
                        {
                          title: 'CRM Branch Code',
                          dataIndex: 'crm_branch_code',
                          key: 'crm_branch_code',
                        },
                        {
                          title: 'Action',
                          key: 'action',
                          render: (_, record, index) => (
                            <Space>
                              <Button 
                                type="link" 
                                onClick={() => {
                                  setEditingUserBranches(index);
                                  userBranchesForm.setFieldsValue(record);
                                  setUserBranchVisible(true);
                                }}
                              >
                                Edit
                              </Button>
                              <Button 
                                type="link" 
                                danger
                                onClick={() => {
                                  const updatedBranches = UserBranches.filter((_, i) => i !== index);
                                  setUserBranches(updatedBranches);
                                  message.success('Branch deleted successfully');
                                }}
                              >
                                Delete
                              </Button>
                            </Space>
                          ),
                        },
                      ]}
                      pagination={false}
                      locale={{ emptyText: 'No branches added yet' }}
                    />
                  </div>

                  {/* Submit Button */}
                  <div className="flex justify-end mt-8">
                    <Space>
                      <Button 
                        onClick={handleBack}
                        style={{ 
                          borderRadius: '6px',
                          height: '40px',
                          paddingLeft: '24px',
                          paddingRight: '24px'
                        }}
                      >
                        Cancel
                      </Button>
                      <Button 
                        type="primary" 
                        htmlType="submit"
                        loading={loading}
                        style={{ 
                          backgroundColor: '#1890ff',
                          borderRadius: '6px',
                          height: '40px',
                          paddingLeft: '24px',
                          paddingRight: '24px'
                        }}
                      >
                        Update User
                      </Button>
                    </Space>
                  </div>
                </Form>
              </div>
            </div>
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
        userName={updatedUserName}
        title="Update Successful!"
        message="has been updated successfully."
      />

      {/* Error Modal */}
      <Modal
        title={
          <div className="flex items-center">
            <ExclamationCircleOutlined className="text-red-500 mr-2" />
            <span>Error</span>
          </div>
        }
        open={errorModalVisible}
        onOk={() => setErrorModalVisible(false)}
        onCancel={() => setErrorModalVisible(false)}
        footer={[
          <Button key="ok" type="primary" danger onClick={() => setErrorModalVisible(false)}>
            Close
          </Button>
        ]}
        centered
      >
        <div className="py-4">
          <p className="text-gray-800 mb-3">{errorMessage}</p>
          {errorDetails && (
            <div className="bg-red-50 border border-red-200 rounded p-3">
              <p className="text-sm text-red-700 font-medium mb-1">Technical Details:</p>
              <p className="text-sm text-red-600">{errorDetails}</p>
            </div>
          )}
        </div>
      </Modal>

      {/* Add/Edit Branch Modal */}
      <Modal
        title={editingUserBranches !== null ? "Edit User Branch" : "Add User Branch"}
        open={userBranchVisible}
        onCancel={() => {
          setUserBranchVisible(false);
          userBranchesForm.resetFields();
          setEditingUserBranches(null);
        }}
        footer={null}
        width={600}
        destroyOnClose
      >
        <Form
          form={userBranchesForm}
          layout="vertical"
          onFinish={handleAddUserBranchesSubmit}
          className="mt-4"
        >
          <Form.Item
            label="Branch"
            name="branch_id"
            rules={[{ required: true, message: 'Please select branch!' }]}
          >
            <Select 
              placeholder="Select branch"
              style={{ height: '40px' }}
              showSearch
              filterOption={(input: string, option: any) => {
                if (option && option.children && typeof option.children === 'string') {
                  return option.children.toLowerCase().includes(input.toLowerCase());
                }
                return false;
              }}
              onChange={handleBranchesSelect}
            >
              {branches.map(branch => (
                <Option key={branch.id} value={branch.id}>
                  {branch.code ? `${branch.code} - ${branch.name}` : branch.name}
                </Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            label="CRM Sales Code"
            name="crm_sales_code"
            rules={[{ required: true, message: 'Please input CRM sales code!' }]}
          >
            <Input placeholder="e.g. SLS001, SLS002" />
          </Form.Item>

          <Form.Item
            label="CRM Branch Code"
            name="crm_branch_code"
            rules={[{ required: true, message: 'Please input CRM branch code!' }]}
          >
            <Input placeholder="e.g. BRN001, BRN002" />
          </Form.Item>

          <div className="flex justify-end gap-3 mt-6">
            <Button 
              onClick={() => {
                setUserBranchVisible(false);
                userBranchesForm.resetFields();
                setEditingUserBranches(null);
              }}
            >
              Cancel
            </Button>
            <Button 
              type="primary" 
              htmlType="submit"
            >
              {editingUserBranches !== null ? 'Update Branch' : 'Add Branch'}
            </Button>
          </div>
        </Form>
      </Modal>
    </div>
  );
}