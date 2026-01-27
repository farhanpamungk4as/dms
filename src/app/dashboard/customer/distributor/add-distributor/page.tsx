'use client';

import { useState } from 'react';
import { Form, Button, Input, Space, message } from 'antd';
import { LeftOutlined, UserOutlined, HomeOutlined, NumberOutlined } from '@ant-design/icons';
import { useRouter } from 'next/navigation';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import SuccessModal from '@/app/components/dialog-box/dialog-box';

const { TextArea } = Input;

interface CreateDistributorData {
  code: string;
  name: string;
  address: string;
}

export default function AddDistributorPage() {
  const router = useRouter();
  
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [createdDistributorName, setCreatedDistributorName] = useState('');

  const handleSubmit = async (values: any) => {
    setLoading(true);
    try {
      // Prepare data
      const distributorData: CreateDistributorData = {
        code: values.code,
        name: values.name,
        address: values.address,
      };

      console.log('Creating distributor with data:', distributorData);
      
      const response = await apiClient.post('/api/v1/distributors', distributorData);
      
      console.log('Response:', response.data);
      
      if (response.data.status === 'success') {
        setCreatedDistributorName(values.name);
        setSuccessModalVisible(true);
        form.resetFields(); // Reset form after successful creation
      } else {
        message.error(response.data.message || 'Failed to create distributor');
      }
    } catch (error: any) {
      console.error("Error creating distributor:", error);
      
      // Display backend error message
      if (error.response?.data) {
        const errorData = error.response.data;
        if (errorData.error) {
          message.error(`Creation failed: ${errorData.error}`);
        } else if (errorData.message) {
          message.error(`Error: ${errorData.message}`);
        } else {
          message.error('Failed to create distributor');
        }
      } else {
        message.error('Network error or server unavailable');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    router.push('/dashboard/customer/distributor');
  };

  const handleSuccessModalOk = () => {
    setSuccessModalVisible(false);
    window.location.reload()
  };

  const handleReset = () => {
    form.resetFields();
    message.info('Form has been reset');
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
            <div className="text-center mb-8">
              <h1 className="text-2xl font-semibold text-gray-800 mb-2">Add New Distributor</h1>
              <p className="text-gray-600">Create a new distributor by filling the information below</p>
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
                    <UserOutlined className="mr-2" />
                    Distributor Information
                  </h3>
                  
                  {/* Distributor Code */}
                  <Form.Item
                    label="Distributor Code"
                    name="code"
                    rules={[
                      { required: true, message: 'Please input distributor code!' },
                      { min: 3, message: 'Code must be at least 3 characters!' },
                      { max: 20, message: 'Code cannot exceed 20 characters!' },
                      { pattern: /^[A-Z0-9]+$/, message: 'Code must contain only uppercase letters and numbers!' }
                    ]}
                  >
                    <Input 
                      placeholder="e.g. DIST001"
                      prefix={<NumberOutlined className="text-gray-400" />}
                      style={{ 
                        borderRadius: '6px',
                        height: '40px',
                        fontSize: '14px'
                      }}
                    />
                  </Form.Item>

                  {/* Distributor Name */}
                  <Form.Item
                    label="Distributor Name"
                    name="name"
                    rules={[
                      { required: true, message: 'Please input distributor name!' },
                      { min: 3, message: 'Name must be at least 3 characters!' },
                      { max: 100, message: 'Name cannot exceed 100 characters!' }
                    ]}
                  >
                    <Input 
                      placeholder="e.g. Distributor Ramaputra Jakarta"
                      prefix={<UserOutlined className="text-gray-400" />}
                      style={{ 
                        borderRadius: '6px',
                        height: '40px',
                        fontSize: '14px'
                      }}
                    />
                  </Form.Item>

                  {/* Address */}
                  <Form.Item
                    label="Address"
                    name="address"
                    rules={[
                      { required: true, message: 'Please input address!' },
                      { min: 10, message: 'Address must be at least 10 characters!' },
                      { max: 500, message: 'Address cannot exceed 500 characters!' }
                    ]}
                  >
                    <TextArea 
                      placeholder="e.g. Jl. Sudirman No. 123, Jakarta Pusat"
                      rows={4}
                      showCount
                      maxLength={500}
                      style={{ 
                        borderRadius: '6px',
                        fontSize: '14px'
                      }}
                    />
                  </Form.Item>
                </div>

                {/* Kolom Kanan - Guidelines & Information */}

              </div>

              {/* Submit Buttons */}
              <div className="flex justify-end mt-8 pt-6 border-t">
                <Space>
                  <Button 
                    onClick={handleReset}
                    size="large"
                    style={{ 
                      borderRadius: '6px',
                      paddingLeft: '24px',
                      paddingRight: '24px'
                    }}
                  >
                    Reset Form
                  </Button>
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
                      backgroundColor: '#F97316',
                      borderColor: '#F97316',
                      borderRadius: '6px',
                      paddingLeft: '32px',
                      paddingRight: '32px'
                    }}
                    className="hover:bg-orange-600"
                  >
                    Create Distributor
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
        userName={createdDistributorName}
        title="Distributor Created Successfully!"
        message="has been created successfully."
      />
    </div>
  );
}