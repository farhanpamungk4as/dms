'use client';

import { useState, useEffect } from 'react';
import { Form, Input, Select, Button, message, Space } from 'antd';
import { LeftOutlined, FileTextOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter } from "next/navigation";

const { Option } = Select;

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

interface PriceListApiResponse {
  code: number;
  data: PriceList[];
  message: string;
  status: string;
}

interface CustomerCategoryForm {
  segment: string;
  channel: string;
  sub_channel?: string;
  price_list_id: number;
}

interface CreateCategoryResponse {
  code: number;
  status: string;
  message: string;
  data?: any;
}

export default function AddCustomerCategoryPage() {
  const router = useRouter();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [priceLists, setPriceLists] = useState<PriceList[]>([]);
  const [loadingPriceLists, setLoadingPriceLists] = useState(true);

  // Fetch price lists for dropdown
  useEffect(() => {
    const fetchPriceLists = async () => {
      try {
        const response = await apiClient.get<PriceListApiResponse>('/api/v1/price-lists');
        if (response.data.data.length > 0) {
          // Filter only active price lists
          const activePriceLists = response.data.data.filter(priceList => priceList.deleted_at === null);
          setPriceLists(activePriceLists);
        }
      } catch (error) {
        console.error('Error fetching price lists:', error);
        message.error('Failed to load price lists');
      } finally {
        setLoadingPriceLists(false);
      }
    };

    fetchPriceLists();
  }, []);

  const handleSubmit = async (values: CustomerCategoryForm) => {
    setLoading(true);
    try {
      const payload = {
        segment: values.segment.trim(),
        channel: values.channel.trim(),
        sub_channel: values.sub_channel?.trim() || '',
        price_list_id: values.price_list_id
      };

      console.log('Submitting customer category data:', payload);

      const response = await apiClient.post<CreateCategoryResponse>('/api/v1/customer-categories', payload);
      
      if (response.data.code === 200 || response.data.code === 201) {
        message.success('Customer category created successfully!');
        // Redirect back to customer categories list
        router.push('/dashboard/customer/customer-category-list');
      } else {
        message.error(response.data.message || 'Failed to create customer category');
      }
    } catch (error: any) {
      console.error('Error creating customer category:', error);
      
      if (error.response?.data?.message) {
        message.error(error.response.data.message);
      } else if (error.response?.status === 400) {
        message.error('Invalid data provided. Please check your inputs.');
      } else if (error.response?.status === 409) {
        message.error('Customer category with this configuration already exists.');
      } else {
        message.error('Failed to create customer category. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    router.push('/dashboard/customer/customer-category-list');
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
              Back to Customer Categories
            </Button>
          </div>

          {/* Main Card */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
            <div className="text-center mb-8">
              <h1 className="text-2xl font-semibold text-gray-800 mb-2">Add New Customer Category</h1>
              <p className="text-gray-600">Create a new customer category with segment and channel information</p>
            </div>

            {/* Form Container */}
            <Form
              form={form}
              layout="vertical"
              onFinish={handleSubmit}
              autoComplete="off"
              requiredMark={false}
            >
              <div className="grid grid-cols-2 gap-8">
                {/* Kolom Kiri - Basic Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium text-gray-800 mb-4 border-b pb-2">
                    <FileTextOutlined className="mr-2" />
                    Category Information
                  </h3>
                  
                  {/* Segment */}
                  <Form.Item
                    label="Segment"
                    name="segment"
                    rules={[
                      { required: true, message: 'Please enter segment name' },
                      { min: 2, message: 'Segment must be at least 2 characters' },
                      { max: 100, message: 'Segment must not exceed 100 characters' }
                    ]}
                  >
                    <Input
                      placeholder="e.g., Big Agent, Small Agent"
                      style={{ 
                        borderRadius: '6px',
                        height: '40px',
                        fontSize: '14px'
                      }}
                    />
                  </Form.Item>

                  {/* Channel */}
                  <Form.Item
                    label="Channel"
                    name="channel"
                    rules={[
                      { required: true, message: 'Please enter channel name' },
                      { min: 2, message: 'Channel must be at least 2 characters' },
                      { max: 100, message: 'Channel must not exceed 100 characters' }
                    ]}
                  >
                    <Input
                      placeholder="e.g., General Trade, Modern Trade"
                      style={{ 
                        borderRadius: '6px',
                        height: '40px',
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
                  
                  {/* Sub Channel */}
                  <Form.Item
                    label={
                      <span>
                        Sub Channel <span style={{ color: '#9CA3AF' }}>(Optional)</span>
                      </span>
                    }
                    name="sub_channel"
                    rules={[
                      { max: 100, message: 'Sub channel must not exceed 100 characters' }
                    ]}
                  >
                    <Input
                      placeholder="Enter sub channel name (optional)"
                      style={{ 
                        borderRadius: '6px',
                        height: '40px',
                        fontSize: '14px'
                      }}
                    />
                  </Form.Item>

                  {/* Price List */}
                  <Form.Item
                    label="Price List"
                    name="price_list_id"
                    rules={[
                      { required: true, message: 'Please select a price list' }
                    ]}
                  >
                    <Select
                      placeholder="Select price list"
                      loading={loadingPriceLists}
                      style={{ 
                        height: '40px',
                        fontSize: '14px'
                      }}
                      showSearch
                      optionFilterProp="children"
                      filterOption={(input, option) =>
                        (option?.children as unknown as string)?.toLowerCase().includes(input.toLowerCase())
                      }
                    >
                      {priceLists.map(priceList => (
                        <Option key={priceList.id} value={priceList.id}>
                          <div>
                            <div style={{ fontWeight: '500' }}>{priceList.name}</div>
                            <div style={{ fontSize: '12px', color: '#6B7280' }}>
                              {priceList.description}
                            </div>
                          </div>
                        </Option>
                      ))}
                    </Select>
                  </Form.Item>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex justify-end mt-8 pt-6 border-t">
                <Space>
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
                    {loading ? 'Creating...' : 'Create Category'}
                  </Button>
                </Space>
              </div>
            </Form>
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