'use client';

import { useState } from 'react';
import { Form, Input, Button, message, Space } from 'antd';
import { LeftOutlined, FileTextOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter } from "next/navigation";

interface CustomerGroupForm {
  name: string;
  description: string;
}

interface CreateGroupResponse {
  code: number;
  status: string;
  message: string;
  data?: any;
}

export default function AddCustomerGroupPage() {
  const router = useRouter();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (values: CustomerGroupForm) => {
    setLoading(true);
    try {
      const payload = {
        name: values.name.trim(),
        description: values.description.trim()
      };

      console.log('Creating customer group:', payload);

      const response = await apiClient.post<CreateGroupResponse>('/api/v1/customer-groups', payload);
      
      if (response.data.code === 200 || response.data.code === 201) {
        message.success('Customer group created successfully!');
        // Redirect back to customer groups list
        window.location.reload()
      } else {
        message.error(response.data.message || 'Failed to create customer group');
      }
    } catch (error: any) {
      console.error('Error creating customer group:', error);
      
      if (error.response?.data?.message) {
        message.error(error.response.data.message);
      } else if (error.response?.status === 400) {
        message.error('Invalid data provided. Please check your inputs.');
      } else if (error.response?.status === 409) {
        message.error('Customer group with this name already exists.');
      } else if (error.response?.status === 422) {
        message.error('Validation failed. Please check your inputs.');
      } else {
        message.error('Failed to create customer group. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    router.push('/dashboard/customer/customer-group');
  };

  const handleReset = () => {
    form.resetFields();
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
            <Button 
              type="text" 
              icon={<LeftOutlined />}
              className="flex items-center text-gray-600 hover:text-gray-800"
              style={{ fontSize: '14px' }}
              onClick={handleCancel}
            >
              Back to Customer Groups
            </Button>
          </div>

          {/* Main Card */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
            <div className="text-center mb-8">
              <h1 className="text-2xl font-semibold text-gray-800 mb-2">
                Add New Customer Group
              </h1>
              <p className="text-gray-600">Create a new customer group for your organization</p>
            </div>

            {/* Form Container */}
            <div className="max-w-2xl mx-auto">
              <Form
                form={form}
                layout="vertical"
                onFinish={handleSubmit}
                autoComplete="off"
                requiredMark={false}
                initialValues={{
                  name: '',
                  description: ''
                }}
              >
                <div className="space-y-6">
                  <h3 className="text-lg font-medium text-gray-800 mb-4 border-b pb-2">
                    <FileTextOutlined className="mr-2" />
                    Group Information
                  </h3>
                  
                  {/* Group Name */}
                  <Form.Item
                    label="Group Name"
                    name="name"
                    rules={[
                      { required: true, message: 'Please enter group name' },
                      { min: 2, message: 'Group name must be at least 2 characters' },
                      { max: 100, message: 'Group name must not exceed 100 characters' },
                      { pattern: /^[a-zA-Z0-9\s&.-]+$/, message: 'Group name can only contain letters, numbers, spaces, &, ., and -' }
                    ]}
                  >
                    <Input
                      placeholder="e.g., SAT, Premium Customers, VIP Members"
                      style={{ 
                        borderRadius: '6px',
                        height: '40px',
                        fontSize: '14px'
                      }}
                      maxLength={100}
                    />
                  </Form.Item>

                  {/* Description */}
                  <Form.Item
                    label="Description"
                    name="description"
                    rules={[
                      { required: true, message: 'Please enter group description' },
                      { min: 3, message: 'Description must be at least 3 characters' },
                      { max: 255, message: 'Description must not exceed 255 characters' }
                    ]}
                  >
                    <Input.TextArea
                      placeholder="e.g., Sumber Alfaria Trijaya, Premium customer segment with special pricing"
                      style={{ 
                        borderRadius: '6px',
                        fontSize: '14px'
                      }}
                      rows={4}
                      maxLength={255}
                      showCount
                    />
                  </Form.Item>


                </div>

                {/* Submit Buttons */}
                <div className="flex justify-end mt-8 pt-6 border-t">
                  <Space>
                    <Button 
                      onClick={handleReset}
                      size="large"
                      style={{ 
                        borderRadius: '6px',
                        paddingLeft: '32px',
                        paddingRight: '32px'
                      }}
                    >
                      Reset
                    </Button>
                    <Button 
                      onClick={handleCancel}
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
                        backgroundColor: '#F97316',
                        borderColor: '#F97316',
                        borderRadius: '6px',
                        paddingLeft: '32px',
                        paddingRight: '32px'
                      }}
                      className="hover:bg-orange-600"
                    >
                      {loading ? 'Creating...' : 'Create Group'}
                    </Button>
                  </Space>
                </div>
              </Form>
            </div>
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