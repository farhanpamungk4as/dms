'use client';

import { useState, useEffect } from 'react';
import { Form, Input, Button, Select, Card, message } from 'antd';
import { LeftOutlined, SaveOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter } from "next/navigation";

const { Option } = Select;

interface User {
  id: number;
  code: string;
  sales_code: string;
  employee_code: string;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  phone: string;
  location: string;
  role_id: number;
  role: string;
  branch_id: number;
  branch_name: string;
  branch_code: string;
  territory: string;
  user_type: string;
}

interface Branch {
  id: number;
  code: string;
  name: string;
  address: string;
  territory: string;
  distributor_id: number;
  distributor_code: string;
  distributor: {
    id: number;
    code: string;
    name: string;
    address: string;
  };
}

interface BranchAccessPayload {
  user_id: number;
  branch_id: number;
}

interface ApiResponse<T> {
  code: number;
  status: string;
  message: string;
  data: T;
}

export default function AddBranchAccessPage() {
  const router = useRouter();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [users, setUsers] = useState<User[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);

  // Initial load - fetch users and branches
  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        setInitialLoading(true);
        
        // Fetch users and branches simultaneously
        const [usersRes, branchesRes] = await Promise.all([
          apiClient.get<ApiResponse<User[]>>('/api/v1/users'),
          apiClient.get<ApiResponse<Branch[]>>('/api/v1/branches')
        ]);

        if (usersRes.data.data) {
          setUsers(usersRes.data.data);
        }

        if (branchesRes.data.data) {
          setBranches(branchesRes.data.data);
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

  const handleBranchesSelect = (branchId: number) => {
    const selectedbranch = branches.find(branch => branch.id == branchId)
    if (selectedbranch) {
      form.setFieldsValue({
        territory: selectedbranch.name
      })
    }
  }

  const handleSalesmanSelect = (salesmanId: number) => {
    const selectedUser = users.find(user => user.id === salesmanId);
    if (selectedUser) {
      form.setFieldsValue({
        salesman_name: selectedUser.full_name
      });
    }
  };

  const handleSubmit = async (values: any) => {
    try {
      setLoading(true);

      const payload: BranchAccessPayload = {
        user_id: values.user_id,
        branch_id: values.branch_id
      };

      await apiClient.post('/api/v1/branch-access/assign', payload);
      
      message.success('Branch access assigned successfully!');
      router.push('/dashboard/user/branch-restriction');
      
    } catch (error: any) {
      console.error('Error assigning branch access:', error);
      message.error(error.response?.data?.message || 'Failed to assign branch access');
    } finally {
      setLoading(false);
    }
  };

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
                onClick={() => router.push('/dashboard/branch-access')}
              >
                Back
              </Button>
              <h1 className="text-2xl font-semibold text-gray-800">Assign Branch Access</h1>
            </div>
          </div>

          {/* Form Card */}
          <Card className="bg-white rounded-xl shadow-sm border border-gray-200">
            <Form
              form={form}
              layout="vertical"
              onFinish={handleSubmit}
              className="space-y-6"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* User Selection */}
                <Form.Item
                    label="Salesman"
                    name="user_id"
                    rules={[
                      { required: true, message: 'Please select salesman!' }
                    ]}
                  >
                    <Select 
                      placeholder="Select salesman"
                      style={{ 
                        height: '40px'
                      }}
                      showSearch
                      filterOption={(input: string, option: any) => {
                        if (option && option.children && typeof option.children === 'string') {
                          return option.children.toLowerCase().includes(input.toLowerCase());
                        }
                        return false;
                      }}
                      onChange={handleSalesmanSelect}
                      onDropdownVisibleChange={(open) => {
                        if (open) {
                          console.log('🔽 Salesman dropdown opened, available users:', users);
                        }
                      }}
                    >
                      {users.map(user => {
                        console.log('👤 Rendering user option:', user);
                        return (
                          <Option key={user.id} value={user.id}>
                            {user.code ? `${user.sales_code} - ${user.full_name}` : user.full_name}
                          </Option>
                        );
                      })}
                    </Select>
                  </Form.Item>
  

                {/* Branch Selection */}
<Form.Item
                    label="Branch"
                    name="branch_id"
                    rules={[
                      { required: true, message: 'Please select branch!' }
                    ]}
                  >
                    <Select 
                      placeholder="Select branch"
                      style={{ 
                        height: '40px'
                      }}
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
              </div>

              {/* Submit Button */}
              <div className="flex justify-end space-x-4 pt-6 border-t border-gray-200">
                <Button
                  type="default"
                  onClick={() => router.push('/dashboard/user/branch-access')}
                  style={{ height: '40px', minWidth: '100px' }}
                >
                  Cancel
                </Button>
                <Button
                  type="primary"
                  htmlType="submit"
                  loading={loading}
                  icon={<SaveOutlined />}
                  style={{ 
                    backgroundColor: '#F97316', 
                    borderColor: '#F97316',
                    height: '40px',
                    minWidth: '120px'
                  }}
                  className="hover:bg-orange-600"
                >
                  Assign Access
                </Button>
              </div>
            </Form>
          </Card>

          {/* Information Card */}


          {/* Summary Cards */}


          {/* Footer */}
          <div className="mt-8 text-center text-sm text-gray-500">
            Copyright © 2025 Rama Putra Djaya. All Rights Reserved
          </div>
        </main>
      </div>
    </div>
  );
}