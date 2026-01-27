'use client';

import { useState } from 'react';
import { Form, Button, Input, Space, message } from 'antd';
import { LeftOutlined, FileTextOutlined } from '@ant-design/icons';
import { useRouter } from 'next/navigation';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import SuccessModal from '@/app/components/dialog-box/dialog-box';

const { TextArea } = Input;

interface CreateTermsOfPaymentData {
  name: string;
  description: string;
}

export default function AddTermsOfPaymentPage() {
  const router = useRouter();
  
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [createdTermName, setCreatedTermName] = useState('');

  const handleSubmit = async (values: any) => {
    setLoading(true);
    try {
      // Prepare data
      const termData: CreateTermsOfPaymentData = {
        name: values.name,
        description: values.description,
      };

      console.log('Creating terms of payment with data:', termData);
      
      const response = await apiClient.post('/api/v1/terms-of-payment', termData);
      
      console.log('Response:', response.data);
      
      if (response.data.status === 'success') {
        setCreatedTermName(values.name);
        setSuccessModalVisible(true);
        form.resetFields();
      } else {
        message.error(response.data.message || 'Failed to create terms of payment');
      }
    } catch (error: any) {
      console.error("Error creating terms of payment:", error);
      
      // Display backend error message
      if (error.response?.data) {
        const errorData = error.response.data;
        if (errorData.error) {
          message.error(`Creation failed: ${errorData.error}`);
        } else if (errorData.message) {
          message.error(`Error: ${errorData.message}`);
        } else {
          message.error('Failed to create terms of payment');
        }
      } else {
        message.error('Network error or server unavailable');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    router.push('/dashboard/TOP/TOP-list');
  };

  const handleSuccessModalOk = () => {
    setSuccessModalVisible(false);
    router.push('/dashboard/TOP/TOP-list');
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
              <h1 className="text-2xl font-semibold text-gray-800 mb-2">Add New Terms of Payment</h1>
              <p className="text-gray-600">Create a new terms of payment for your business</p>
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
                    <FileTextOutlined className="mr-2" />
                    Basic Information
                  </h3>
                  
                  {/* Terms of Payment Name */}
                  <Form.Item
                    label="Terms of Payment Name"
                    name="name"
                    rules={[
                      { required: true, message: 'Please input terms of payment name!' },
                      { min: 1, message: 'Terms of payment name must be at least 1 character!' },
                      { max: 100, message: 'Terms of payment name cannot exceed 100 characters!' }
                    ]}
                  >
                    <Input 
                      placeholder="e.g. 30, 45, 60"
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
                    rules={[
                      { required: true, message: 'Please input description!' },
                      { min: 10, message: 'Description must be at least 10 characters!' },
                      { max: 500, message: 'Description cannot exceed 500 characters!' }
                    ]}
                  >
                    <TextArea 
                      placeholder="e.g. Payment due within 30 days"
                      rows={6}
                      showCount
                      maxLength={500}
                      style={{ 
                        borderRadius: '6px',
                        fontSize: '14px'
                      }}
                    />
                  </Form.Item>

        
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex justify-end mt-8 pt-6 border-t">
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
                    Create Terms of Payment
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
        userName={createdTermName}
        title="Terms of Payment Created Successfully!"
        message="has been created successfully."
      />
    </div>
  );
}