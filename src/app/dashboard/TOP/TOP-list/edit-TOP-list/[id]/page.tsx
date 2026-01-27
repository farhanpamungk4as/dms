'use client';

import { useState, useEffect } from 'react';
import { Form, Button, Input, Space, message, Spin } from 'antd';
import { LeftOutlined, FileTextOutlined } from '@ant-design/icons';
import { useParams, useRouter } from 'next/navigation';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import SuccessModal from '@/app/components/dialog-box/dialog-box';

const { TextArea } = Input;

interface TermsOfPayment {
  id: number;
  name: string;
  description: string;
  created_at: string;
  created_by: number;
  updated_at: string;
  updated_by: number;
  deleted_at: string | null;
  deleted_by: number | null;
}

interface TermsOfPaymentResponse {
  code: number;
  data: TermsOfPayment;
  message: string;
  status: string;
}

interface UpdateTermsOfPaymentData {
  name: string;
  description: string;
}

export default function EditTermsOfPaymentPage() {
  const params = useParams();
  const router = useRouter();
  const termId = params?.id as string;
  
  const [form] = Form.useForm();
  const [termsOfPayment, setTermsOfPayment] = useState<TermsOfPayment | null>(null);
  const [loading, setLoading] = useState(false);
  const [termLoading, setTermLoading] = useState(true);
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [updatedTermName, setUpdatedTermName] = useState('');

  // Debug state terms of payment setiap kali berubah
  useEffect(() => {
    console.log("🔍 Current terms of payment state:", termsOfPayment);
    console.log("🔍 Terms of payment loading state:", termLoading);
  }, [termsOfPayment, termLoading]);

  // Fetch terms of payment data
  useEffect(() => {
    const fetchTermsOfPayment = async () => {
      if (!termId) return;

      console.log(`Fetching terms of payment with ID: ${termId}`)
      
      try {
        const response = await apiClient.get<TermsOfPaymentResponse>(`/api/v1/terms-of-payment/${termId}`);
        console.log(`Response:`, response.data);
        
        const termData = response.data.data;
        if (termData) {
          console.log(`Terms of payment data:`, termData);
          setTermsOfPayment(termData);

          // Set form values
          form.setFieldsValue({
            name: termData.name,
            description: termData.description,
          });
        }
      } catch (error) {
        console.error("Error fetching terms of payment:", error);
        message.error('Failed to load terms of payment data');
      } finally {
        setTermLoading(false);
      }
    };

    fetchTermsOfPayment();
  }, [termId, form]);

  const handleSubmit = async (values: any) => {
    setLoading(true);
    try {
      // Prepare data
      const termData: UpdateTermsOfPaymentData = {
        name: values.name,
        description: values.description,
      };

      console.log('Updating terms of payment with data:', termData);
      
      const response = await apiClient.put(`/api/v1/terms-of-payment/${termId}`, termData);
      
      console.log('Response:', response.data);
      
      if (response.data.status === 'success') {
        setUpdatedTermName(values.name);
        setSuccessModalVisible(true);
      } else {
        message.error(response.data.message || 'Failed to update terms of payment');
      }
    } catch (error: any) {
      console.error("Error updating terms of payment:", error);
      
      // Display backend error message
      if (error.response?.data) {
        const errorData = error.response.data;
        if (errorData.error) {
          message.error(`Update failed: ${errorData.error}`);
        } else if (errorData.message) {
          message.error(`Error: ${errorData.message}`);
        } else {
          message.error('Failed to update terms of payment');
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

  if (termLoading) {
    return (
      <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
          <Navbar />
          <main className="flex-1 overflow-y-auto p-6 pt-23">
            <div className="flex items-center justify-center h-full">
              <Spin size="large" tip="Loading terms of payment data..." />
            </div>
          </main>
        </div>
      </div>
    );
  }

  if (!termsOfPayment) {
    return (
      <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
          <Navbar />
          <main className="flex-1 overflow-y-auto p-6 pt-23">
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <h3 className="text-lg font-medium text-gray-800 mb-2">Terms of Payment not found</h3>
                <p className="text-gray-600 mb-4">Terms of Payment ID: {termId}</p>
                <p className="text-sm text-gray-500 mb-4">Please check the console for debugging information</p>
                <Button onClick={handleBack}>Back to Terms of Payment</Button>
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
              <h1 className="text-2xl font-semibold text-gray-800 mb-2">Edit Terms of Payment</h1>
              <p className="text-gray-600">Update information for {termsOfPayment?.name || 'Loading...'}</p>
              <div className="mt-2 text-sm text-gray-500">
                Terms of Payment ID: {termsOfPayment?.id || 'Loading...'}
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

                  {/* Info Box */}


                </div>

                {/* Kolom Kanan - Additional Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium text-gray-800 mb-4 border-b pb-2">
                    Additional Information
                  </h3>
                  
                  {/* Terms of Payment Info */}
                  {termsOfPayment.created_at && (
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <h4 className="text-sm font-medium text-gray-700 mb-2">Terms of Payment Information</h4>
                      <div className="space-y-1 text-xs text-gray-600">
                        <p>Created: {new Date(termsOfPayment.created_at).toLocaleDateString('id-ID', { 
                          year: 'numeric', 
                          month: 'long', 
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}</p>
                        <p>Created by User ID: {termsOfPayment.created_by}</p>
                        {termsOfPayment.updated_at && (
                          <>
                            <p>Last Updated: {new Date(termsOfPayment.updated_at).toLocaleDateString('id-ID', { 
                              year: 'numeric', 
                              month: 'long', 
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}</p>
                            <p>Updated by User ID: {termsOfPayment.updated_by}</p>
                          </>
                        )}
                        <p>Status: <span className={`font-medium ${termsOfPayment.deleted_at === null ? 'text-green-600' : 'text-red-600'}`}>
                          {termsOfPayment.deleted_at === null ? 'Active' : 'Inactive'}
                        </span></p>
                      </div>
                    </div>
                  )}

                  {/* Examples Box */}

                  {/* Guidelines Box */}

                  {/* Status Info */}

                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex justify-between mt-8 pt-6 border-t">
                <Button 
                  danger
                  onClick={() => {
                    if (window.confirm('Are you sure you want to delete this terms of payment?')) {
                      // Implement delete functionality
                      message.info('Delete functionality to be implemented');
                    }
                  }}
                  style={{ 
                    borderRadius: '6px',
                    paddingLeft: '24px',
                    paddingRight: '24px'
                  }}
                >
                  Delete Terms of Payment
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
                    Update Terms of Payment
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
        userName={updatedTermName}
        title="Terms of Payment Updated Successfully!"
        message="has been updated successfully."
      />
    </div>
  );
}