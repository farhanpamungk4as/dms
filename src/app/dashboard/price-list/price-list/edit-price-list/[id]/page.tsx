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

interface PriceList {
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

interface PriceListResponse {
  code: number;
  data: PriceList;
  message: string;
  status: string;
}

interface UpdatePriceListData {
  name: string;
  description: string;
}

export default function EditPriceListPage() {
  const params = useParams();
  const router = useRouter();
  const priceListId = params?.id as string;
  
  const [form] = Form.useForm();
  const [priceList, setPriceList] = useState<PriceList | null>(null);
  const [loading, setLoading] = useState(false);
  const [priceListLoading, setPriceListLoading] = useState(true);
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [updatedPriceListName, setUpdatedPriceListName] = useState('');

  // Debug state price list setiap kali berubah
  useEffect(() => {
    console.log("🔍 Current price list state:", priceList);
    console.log("🔍 Price list loading state:", priceListLoading);
  }, [priceList, priceListLoading]);

  // Fetch price list data
  useEffect(() => {
    const fetchPriceList = async () => {
      if (!priceListId) return;

      console.log(`Fetching price list with ID: ${priceListId}`)
      
      try {
        const response = await apiClient.get<PriceListResponse>(`/api/v1/price-lists/${priceListId}`);
        console.log(`Response:`, response.data);
        
        const priceListData = response.data.data;
        if (priceListData) {
          console.log(`Price list data:`, priceListData);
          setPriceList(priceListData);

          // Set form values
          form.setFieldsValue({
            name: priceListData.name,
            description: priceListData.description,
          });
        }
      } catch (error) {
        console.error("Error fetching price list:", error);
        message.error('Failed to load price list data');
      } finally {
        setPriceListLoading(false);
      }
    };

    fetchPriceList();
  }, [priceListId, form]);

  const handleSubmit = async (values: any) => {
    setLoading(true);
    try {
      // Prepare data
      const priceListData: UpdatePriceListData = {
        name: values.name,
        description: values.description,
      };

      console.log('Updating price list with data:', priceListData);
      
      const response = await apiClient.put(`/api/v1/price-lists/${priceListId}`, priceListData);
      
      console.log('Response:', response.data);
      
      if (response.data.status === 'success') {
        setUpdatedPriceListName(values.name);
        setSuccessModalVisible(true);
      } else {
        message.error(response.data.message || 'Failed to update price list');
      }
    } catch (error: any) {
      console.error("Error updating price list:", error);
      
      // Display backend error message
      if (error.response?.data) {
        const errorData = error.response.data;
        if (errorData.error) {
          message.error(`Update failed: ${errorData.error}`);
        } else if (errorData.message) {
          message.error(`Error: ${errorData.message}`);
        } else {
          message.error('Failed to update price list');
        }
      } else {
        message.error('Network error or server unavailable');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    router.push('/dashboard/price-list/price-list');
  };

  const handleSuccessModalOk = () => {
    setSuccessModalVisible(false);
    window.location.reload()
  };

  if (priceListLoading) {
    return (
      <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
          <Navbar />
          <main className="flex-1 overflow-y-auto p-6 pt-23">
            <div className="flex items-center justify-center h-full">
              <Spin size="large" tip="Loading price list data..." />
            </div>
          </main>
        </div>
      </div>
    );
  }

  if (!priceList) {
    return (
      <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
          <Navbar />
          <main className="flex-1 overflow-y-auto p-6 pt-23">
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <h3 className="text-lg font-medium text-gray-800 mb-2">Price List not found</h3>
                <p className="text-gray-600 mb-4">Price List ID: {priceListId}</p>
                <p className="text-sm text-gray-500 mb-4">Please check the console for debugging information</p>
                <Button onClick={handleBack}>Back to Price List</Button>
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
              <h1 className="text-2xl font-semibold text-gray-800 mb-2">Edit Price List</h1>
              <p className="text-gray-600">Update information for {priceList?.name || 'Loading...'}</p>
              <div className="mt-2 text-sm text-gray-500">
                Price List ID: {priceList?.id || 'Loading...'}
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
                  
                  {/* Price List Name */}
                  <Form.Item
                    label="Price List Name"
                    name="name"
                    rules={[
                      { required: true, message: 'Please input price list name!' },
                      { min: 3, message: 'Price list name must be at least 3 characters!' },
                      { max: 100, message: 'Price list name cannot exceed 100 characters!' }
                    ]}
                  >
                    <Input 
                      placeholder="e.g. Harga Modern Trade"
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
                      placeholder="e.g. Daftar harga untuk Modern Trade"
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
                  
                  {/* Price List Info */}
                  {priceList.created_at && (
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <h4 className="text-sm font-medium text-gray-700 mb-2">Price List Information</h4>
                      <div className="space-y-1 text-xs text-gray-600">
                        <p>Created: {new Date(priceList.created_at).toLocaleDateString('id-ID', { 
                          year: 'numeric', 
                          month: 'long', 
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}</p>
                        <p>Created by User ID: {priceList.created_by}</p>
                        {priceList.updated_at && (
                          <>
                            <p>Last Updated: {new Date(priceList.updated_at).toLocaleDateString('id-ID', { 
                              year: 'numeric', 
                              month: 'long', 
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}</p>
                            <p>Updated by User ID: {priceList.updated_by}</p>
                          </>
                        )}
                        <p>Status: <span className={`font-medium ${priceList.deleted_at === null ? 'text-green-600' : 'text-red-600'}`}>
                          {priceList.deleted_at === null ? 'Active' : 'Inactive'}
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
                    if (window.confirm('Are you sure you want to delete this price list?')) {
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
                  Delete Price List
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
                    Update Price List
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
        userName={updatedPriceListName}
        title="Price List Updated Successfully!"
        message="has been updated successfully."
      />
    </div>
  );
}