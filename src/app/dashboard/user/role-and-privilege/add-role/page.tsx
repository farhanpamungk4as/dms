'use client';

import { useState, useEffect } from 'react';
import { Form, Button, Input, Select, Space, message, Upload } from 'antd';
import { LeftOutlined, CameraOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import SuccessModal from '@/app/components/dialog-box/dialog-box';
import { useRouter } from 'next/navigation';


const { Option } = Select;

interface Role {
  id: number;
  name: string;
  description: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

interface CreateUserData {
    role: string;
    description: string;
}

export default function CreateUserPage() {
    
  const router = useRouter();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [createdUserName, setCreatedUserName] = useState('');


  const handleSubmit = async (values: any) => {
    setLoading(true);
    try {
      const userData: CreateUserData = {
        ...values,
      };

      console.log('Sending data:', userData);
      
      const response = await apiClient.post('/api/v1/roles', userData);
      
      console.log('Response:', response.data);
      
      if (response.data.status === 'success') {
        setCreatedUserName(values.role);
        setSuccessModalVisible(true);
        form.resetFields();
      } else {
        message.error(response.data.message || 'Failed to create user');
      }
    } catch (error: any) {
      console.error("Error creating user:", error);
      
      if (error.response?.data) {
        const errorData = error.response.data;
        if (errorData.error) {
          message.error(`Registration failed: ${errorData.error}`);
        } else if (errorData.message) {
          message.error(`Error: ${errorData.message}`);
        } else {
          message.error('Failed to create user');
        }
      } else {
        message.error('Network error or server unavailable');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    window.history.back();
  };

  const handleSuccessModalOk = () => {
    setSuccessModalVisible(false);
    router.push('/dashboard/user/role-and-privilege');
    // Optional: redirect to user list
    // window.location.href = '/users';
  };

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
            <div className="text-left mb-8">
              <h1 className="text-2xl font-semibold text-gray-800 mb-2">Add Role</h1>
            </div>

            <div className="flex gap-8">
              <div className="flex-1">
                <Form
                  form={form}
                  layout="vertical"
                  onFinish={handleSubmit}
                  initialValues={{
                    enabled: true,
                    user_type: 'regular'
                  }}
                >
                    <h3 className="text-lg font-medium text-gray-800 mb-4 border-b pb-2">Role Information</h3>
                  <div className="flex gap-8">
                    <div className="w-1/2 space-y-4">
                      <Form.Item
                        label="Role"
                        name="name"
                        rules={[
                          { required: true, message: 'Please input role' },
                        ]}
                      >
                        <Input 
                          placeholder="Masukkan Role"
                          style={{ 
                            borderRadius: '6px',
                            height: '40px',
                            fontSize: '14px'
                          }}
                        />
                      </Form.Item>
                    </div>

                    <div className="w-1/2 space-y-4">
                      <Form.Item
                        label="description"
                        name="description"
                      >
                        <Input 
                          placeholder="Masukkan description"
                          style={{ 
                            borderRadius: '6px',
                            height: '40px',
                            fontSize: '14px'
                          }}
                        />
                      </Form.Item>  
                    </div>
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
                        Create Role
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
        userName={createdUserName}
        title="Registration Successful!"
        message="has been created successfully."
      />
    </div>
  );
}