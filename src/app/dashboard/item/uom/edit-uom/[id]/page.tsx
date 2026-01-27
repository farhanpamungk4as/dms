'use client';

import { useState, useEffect } from 'react';
import { Form, Button, Input, Space, message, Switch, Spin } from 'antd';
import { LeftOutlined, FileTextOutlined, TagOutlined } from '@ant-design/icons';
import { useRouter, useParams } from 'next/navigation';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import SuccessModal from '@/app/components/dialog-box/dialog-box';

const { TextArea } = Input;

interface UOMData {
  id: number;
  name: string;
  description: string;
  category: string;
  disabled: boolean;
  created_at: string;
  updated_at: string;
}

interface UpdateUOMData {
  name: string;
  description: string;
  category: string;
  disabled: boolean;
}

export default function EditUOMPage() {
  const router = useRouter();
  const params = useParams();
  const uomId = params?.uomId as string;
  
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(true);
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [updatedUOMName, setUpdatedUOMName] = useState('');
  const [uomData, setUomData] = useState<UOMData | null>(null);

  // Fetch existing UOM data
  useEffect(() => {
    const fetchUOMData = async () => {

      try {
        setFetchLoading(true);
        const response = await apiClient.get(`/api/v1/uoms/${uomId}`);
        
        if (response.data.status === 'success' && response.data.data) {
          const data = response.data.data;
          setUomData(data);
          
          // Populate form with existing data
          form.setFieldsValue({
            name: data.name,
            description: data.description,
            category: data.category || '',
            disabled: data.disabled || false,
          });
        } else {
          message.error('UOM not found');
        }
      } catch (error: any) {
        console.error('Error fetching UOM data:', error);
        message.error('Failed to load UOM data');

      } finally {
        setFetchLoading(false);
      }
    };

    fetchUOMData();
  }, [uomId, form, router]);

  const handleSubmit = async (values: any) => {
    setLoading(true);
    try {
      // Prepare data
      const uomUpdateData: UpdateUOMData = {
        name: values.name,
        description: values.description,
        category: values.category || '',
        disabled: values.disabled || false,
      };

      console.log('Updating UOM with data:', uomUpdateData);
      
      const response = await apiClient.put(`/api/v1/uoms/${uomId}`, uomUpdateData);
      
      console.log('Response:', response.data);
      
      if (response.data.status === 'success') {
        setUpdatedUOMName(values.name);
        setSuccessModalVisible(true);
      } else {
        message.error(response.data.message || 'Failed to update UOM');
      }
    } catch (error: any) {
      console.error("Error updating UOM:", error);
      
      // Display backend error message
      if (error.response?.data) {
        const errorData = error.response.data;
        if (errorData.error) {
          message.error(`Update failed: ${errorData.error}`);
        } else if (errorData.message) {
          message.error(`Error: ${errorData.message}`);
        } else {
          message.error('Failed to update UOM');
        }
      } else {
        message.error('Network error or server unavailable');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    router.push('/dashboard/item/uom');
  };

  const handleSuccessModalOk = () => {
    setSuccessModalVisible(false);
    router.push('/dashboard/item/uom');
  };

  if (fetchLoading) {
    return (
      <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
          <Navbar />
          <main className="flex-1 overflow-y-auto p-6 pt-23">
            <div className="flex items-center justify-center h-full">
              <Spin size="large" />
              <span className="ml-3 text-gray-600">Loading UOM data...</span>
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
              <h1 className="text-2xl font-semibold text-gray-800 mb-2">Edit UOM</h1>
              <p className="text-gray-600">Update Unit of Measure information</p>
              {uomData && (
                <div className="mt-2 text-sm text-gray-500">
                  ID: {uomData.id} • Created: {new Date(uomData.created_at).toLocaleDateString('id-ID')}
                </div>
              )}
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
                  
                  {/* UOM Name */}
                  <Form.Item
                    label="UOM Name"
                    name="name"
                    rules={[
                      { required: true, message: 'Please input UOM name!' },
                      { min: 2, message: 'UOM name must be at least 2 characters!' },
                      { max: 50, message: 'UOM name cannot exceed 50 characters!' }
                    ]}
                  >
                    <Input 
                      placeholder="e.g. Pieces, Kilograms, Liters"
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
                      { min: 5, message: 'Description must be at least 5 characters!' },
                      { max: 200, message: 'Description cannot exceed 200 characters!' }
                    ]}
                  >
                    <TextArea 
                      placeholder="e.g. Unit for counting individual items, Standard unit for measuring weight"
                      rows={4}
                      style={{ 
                        borderRadius: '6px',
                        fontSize: '14px'
                      }}
                    />
                  </Form.Item>
                </div>

                {/* Kolom Kanan - Classification & Status */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium text-gray-800 mb-4 border-b pb-2">
                    <TagOutlined className="mr-2" />
                    Classification & Status
                  </h3>
                  
                  {/* Category */}
                  <Form.Item
                    label="Category"
                    name="category"
                    rules={[
                      { max: 100, message: 'Category cannot exceed 100 characters!' }
                    ]}
                  >
                    <Input 
                      placeholder="e.g. Weight, Volume, Length, Count (Optional)"
                      style={{ 
                        borderRadius: '6px',
                        height: '40px',
                        fontSize: '14px'
                      }}
                    />
                  </Form.Item>

                  {/* Status */}
                  <Form.Item
                    label="Status"
                    name="disabled"
                    valuePropName="checked"
                  >
                    <div className="flex items-center space-x-2">
                      <Switch 
                        checkedChildren="Disabled" 
                        unCheckedChildren="Active"
                      />
                      <span className="text-sm text-gray-600">
                        {form.getFieldValue('disabled') ? 'UOM will be disabled' : 'UOM will be active'}
                      </span>
                    </div>
                  </Form.Item>

                  {/* Examples Box */}
                  <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                    <h4 className="text-sm font-medium text-blue-800 mb-2">Examples:</h4>
                    <ul className="text-xs text-blue-700 space-y-1">
                      <li><strong>Pcs</strong> - Individual pieces or units</li>
                      <li><strong>Kg</strong> - Kilograms for weight measurement</li>
                      <li><strong>Liter</strong> - Volume measurement for liquids</li>
                      <li><strong>Meter</strong> - Length measurement</li>
                      <li><strong>Box</strong> - Packaging unit</li>
                      <li><strong>Pack</strong> - Grouped items</li>
                    </ul>
                  </div>

                  {/* Audit Information */}
                  {uomData && (
                    <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                      <h4 className="text-sm font-medium text-gray-800 mb-2">Audit Information</h4>
                      <div className="text-xs text-gray-600 space-y-1">
                        <div><strong>Created:</strong> {new Date(uomData.created_at).toLocaleString('id-ID')}</div>
                        <div><strong>Last Updated:</strong> {new Date(uomData.updated_at).toLocaleString('id-ID')}</div>
                        <div><strong>Current Status:</strong> {!uomData.disabled ? 'Active' : 'Disabled'}</div>
                      </div>
                    </div>
                  )}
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
                    Update UOM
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
        userName={updatedUOMName}
        title="UOM Updated Successfully!"
        message="has been updated successfully."
      />
    </div>
  );
}