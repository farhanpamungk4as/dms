'use client';

import { useState, useEffect } from 'react';
import { Form, Button, Input, Space, message, Spin } from 'antd';
import { LeftOutlined, UserOutlined, HomeOutlined, NumberOutlined } from '@ant-design/icons';
import { useParams, useRouter } from 'next/navigation';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import SuccessModal from '@/app/components/dialog-box/dialog-box';

const { TextArea } = Input;

interface Distributor {
  id: number;
  code: string;
  name: string;
  address: string;
  created_at: string;
  updated_at: string;
}

interface DistributorResponse {
  code: number;
  status: string;
  message: string;
  data: Distributor;
}

interface UpdateDistributorData {
  code: string;
  name: string;
  address: string;
}

export default function EditDistributorPage() {
  const params = useParams();
  const router = useRouter();
  const distributorId = params?.id as string;
  
  const [form] = Form.useForm();
  const [distributor, setDistributor] = useState<Distributor | null>(null);
  const [loading, setLoading] = useState(false);
  const [distributorLoading, setDistributorLoading] = useState(true);
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [updatedDistributorName, setUpdatedDistributorName] = useState('');

  // Debug state distributor setiap kali berubah
  useEffect(() => {
    console.log("🔍 Current distributor state:", distributor);
    console.log("🔍 Distributor loading state:", distributorLoading);
  }, [distributor, distributorLoading]);

  // Fetch distributor data
  useEffect(() => {
    const fetchDistributor = async () => {
      if (!distributorId) return;

      console.log(`Fetching distributor with ID: ${distributorId}`)
      
      try {
        const response = await apiClient.get<DistributorResponse>(`/api/v1/distributors/${distributorId}`);
        console.log(`Response:`, response.data);
        
        const distributorData = response.data.data;
        if (distributorData) {
          console.log(`Distributor data:`, distributorData);
          setDistributor(distributorData);

          // Set form values
          form.setFieldsValue({
            code: distributorData.code,
            name: distributorData.name,
            address: distributorData.address,
          });
        }
      } catch (error) {
        console.error("Error fetching distributor:", error);
        message.error('Failed to load distributor data');
      } finally {
        setDistributorLoading(false);
      }
    };

    fetchDistributor();
  }, [distributorId, form]);

  const handleSubmit = async (values: any) => {
    setLoading(true);
    try {
      // Prepare data
      const distributorData: UpdateDistributorData = {
        code: values.code,
        name: values.name,
        address: values.address,
      };

      console.log('Updating distributor with data:', distributorData);
      
      const response = await apiClient.put(`/api/v1/distributors/${distributorId}`, distributorData);
      
      console.log('Response:', response.data);
      
      if (response.data.status === 'success') {
        setUpdatedDistributorName(values.name);
        setSuccessModalVisible(true);
      } else {
        message.error(response.data.message || 'Failed to update distributor');
      }
    } catch (error: any) {
      console.error("Error updating distributor:", error);
      
      // Display backend error message
      if (error.response?.data) {
        const errorData = error.response.data;
        if (errorData.error) {
          message.error(`Update failed: ${errorData.error}`);
        } else if (errorData.message) {
          message.error(`Error: ${errorData.message}`);
        } else {
          message.error('Failed to update distributor');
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
    router.push('/dashboard/customer/distributor');
  };

  if (distributorLoading) {
    return (
      <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
          <Navbar />
          <main className="flex-1 overflow-y-auto p-6 pt-23">
            <div className="flex items-center justify-center h-full">
              <Spin size="large" tip="Loading distributor data..." />
            </div>
          </main>
        </div>
      </div>
    );
  }

  if (!distributor) {
    return (
      <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
          <Navbar />
          <main className="flex-1 overflow-y-auto p-6 pt-23">
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <h3 className="text-lg font-medium text-gray-800 mb-2">Distributor not found</h3>
                <p className="text-gray-600 mb-4">Distributor ID: {distributorId}</p>
                <p className="text-sm text-gray-500 mb-4">Please check the console for debugging information</p>
                <Button onClick={handleBack}>Back to Distributor List</Button>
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
              <h1 className="text-2xl font-semibold text-gray-800 mb-2">Edit Distributor</h1>
              <p className="text-gray-600">Update information for {distributor?.name || 'Loading...'}</p>
              <div className="mt-2 text-sm text-gray-500">
                Distributor ID: {distributor?.id || 'Loading...'}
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
                      // prefix={<HomeOutlined className="text-gray-400" />}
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

                {/* Kolom Kanan - Additional Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium text-gray-800 mb-4 border-b pb-2">
                    Additional Information
                  </h3>
                  
                  {/* Distributor Info */}
                  {distributor.created_at && (
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <h4 className="text-sm font-medium text-gray-700 mb-2">Distributor Information</h4>
                      <div className="space-y-1 text-xs text-gray-600">
                        <p>Created: {new Date(distributor.created_at).toLocaleDateString('id-ID', { 
                          year: 'numeric', 
                          month: 'long', 
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}</p>
                        {distributor.updated_at && (
                          <p>Last Updated: {new Date(distributor.updated_at).toLocaleDateString('id-ID', { 
                            year: 'numeric', 
                            month: 'long', 
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}</p>
                        )}
                        <p>Status: <span className="font-medium text-green-600">Active</span></p>
                      </div>
                    </div>
                  )}

                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex justify-between mt-8 pt-6 border-t">
                <Button 
                  danger
                  onClick={() => {
                    if (window.confirm('Are you sure you want to delete this distributor?')) {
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
                  Delete Distributor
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
                    Update Distributor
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
        userName={updatedDistributorName}
        title="Distributor Updated Successfully!"
        message="has been updated successfully."
      />
    </div>
  );
}