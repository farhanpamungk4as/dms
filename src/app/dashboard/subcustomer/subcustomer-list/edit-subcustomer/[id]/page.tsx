'use client';

import { useState, useEffect } from 'react';
import { Form, Button, Input, Select, Space, message, Switch, Spin, InputNumber } from 'antd';
import { LeftOutlined, EnvironmentOutlined } from '@ant-design/icons';
import { useParams, useRouter } from 'next/navigation';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import SuccessModal from '@/app/components/dialog-box/dialog-box';

const { Option } = Select;
const { TextArea } = Input;

interface Category {
  id: number;
  name: string;
  description?: string;
  created_at?: string;
  updated_at?: string;
  deleted_at?: string | null;
}

interface Customer {
  length: number;
  id: number;
  code: string;
  name: string;
  category_id: number;
  disabled: boolean;
  is_blocked: boolean;
  latitude: string;
  longitude: string;
  address: string;
  terms_of_payment: string;
  nik: string;
  last_sub_channel: string;
  territory: string;
  category?: Category;
  created_at?: string;
  updated_at?: string;
  main_customer_id: number;
}

interface CategoryApiResponse {
  code: number;
  data: Category[];
  message: string;
  status: string;
}

interface CustomerResponse {
  code: number;
  data: Customer;
  message: string;
  status: string;
}

interface UpdateCustomerData {
  code: string;
  name: string;
  category_id: number;
  disabled: boolean;
  is_blocked: boolean;
  latitude: string;
  longitude: string;
  address: string;
  terms_of_payment: string;
  nik: string;
  last_sub_channel: string;
  territory: string;
  main_customer_id: number;
}

export default function EditCustomerPage() {
  const params = useParams();
  const router = useRouter();
  const customerId = params?.id as string;
  
  const [form] = Form.useForm();
  const [categories, setCategories] = useState<Category[]>([]);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loading, setLoading] = useState(false);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [customerLoading, setCustomerLoading] = useState(true);
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [updatedCustomerName, setUpdatedCustomerName] = useState('');

  // Debug state customer setiap kali berubah
  useEffect(() => {
    console.log("🔍 Current customer state:", customer);
    console.log("🔍 Customer loading state:", customerLoading);
  }, [customer, customerLoading]);

  // Fetch customer data
  useEffect(() => {
    const fetchCustomer = async () => {
      if (!customerId) return;

      console.log(`sdfdsfdsfd${customerId}`)
      
      try {
        const response = await apiClient.get<CustomerResponse>(`/api/v1/sub-customers/${customerId}`);
        console.log(`sfddsfsdfdsfsdfjhdfjd${response}`)
        const customerData = response.data.data;
        if (customerData) {
          const coba = response.data.data.length
          console.log(`daaaaaaa${coba}`)
          const customerData = response.data.data;
          console.log(`nih datana${customerData}`)
          setCustomer(customerData);
          console.log(`nih datana${customer}`)

          
          // Set form values
          form.setFieldsValue({
            code: customerData.code,
            name: customerData.name,
            category_id: customerData.category_id,
            disabled: customerData.disabled,
            is_blocked: customerData.is_blocked,
            latitude: customerData.latitude,
            longitude: customerData.longitude,
            address: customerData.address,
            terms_of_payment: customerData.terms_of_payment,
            nik: customerData.nik,
            last_sub_channel: customerData.last_sub_channel,
            territory: customerData.territory,
            main_customer_id: customerData.main_customer_id,
          });
        }
      } catch (error) {
        console.error("Error fetching customer:", error);
        message.error('Failed to load customer data');
      } finally {
        setCustomerLoading(false);
      }
    };

    fetchCustomer();
  }, [customerId, form]);

  // Fetch categories
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        // Sesuaikan endpoint dengan API kategori customer Anda
        const response = await apiClient.get<CategoryApiResponse>('/api/v1/sub-customers');
        if (response.data.status === 'success') {
          setCategories(response.data.data);
        }
      } catch (error) {
        console.error("Error fetching categories:", error);
        message.error('Failed to load categories');
      } finally {
        setCategoriesLoading(false);
      }
    };
    fetchCategories();
  }, []);

  const handleSubmit = async (values: any) => {
    setLoading(true);
    try {
      // Prepare data
      const customerData: UpdateCustomerData = {
        code: values.code,
        name: values.name,
        category_id: values.category_id,
        disabled: values.disabled || false,
        is_blocked: values.is_blocked || false,
        latitude: values.latitude ? values.latitude.toString() : "0",
        longitude: values.longitude ? values.longitude.toString() : "0",
        address: values.address,
        terms_of_payment: values.terms_of_payment,
        nik: values.nik,
        last_sub_channel: values.last_sub_channel,
        territory: values.territory,
        main_customer_id: values.main_customer_id,
      };

      console.log('Updating customer with data:', customerData);
      
      const response = await apiClient.put(`/api/v1/sub-customers/${customerId}`, customerData);
      
      console.log('Response:', response.data);
      
      if (response.data.status === 'success') {
        setUpdatedCustomerName(values.name);
        setSuccessModalVisible(true);
      } else {
        message.error(response.data.message || 'Failed to update customer');
      }
    } catch (error: any) {
      console.error("Error updating customer:", error);
      
      // Display backend error message
      if (error.response?.data) {
        const errorData = error.response.data;
        if (errorData.error) {
          message.error(`Update failed: ${errorData.error}`);
        } else if (errorData.message) {
          message.error(`Error: ${errorData.message}`);
        } else {
          message.error('Failed to update customer');
        }
      } else {
        message.error('Network error or server unavailable');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    router.push('/dashboard/subcustomer/subcustomer-list');
  };

  const handleSuccessModalOk = () => {
    setSuccessModalVisible(false);
    window.location.reload()
  };

  // Payment terms options
  const paymentTermsOptions = [
    '7 days',
    '14 days',
    '30 days',
    '45 days',
    '60 days',
    '90 days',
    'Cash on Delivery',
    'Net 30',
    'Net 60',
    'Net 90'
  ];

  // Sub channel options
  const subChannelOptions = [
    'Premium',
    'Regular',
    'Basic',
    'Gold',
    'Silver',
    'Bronze',
    'Enterprise',
    'SME',
    'Retail'
  ];

  if (customerLoading) {
    console.log("🎨 RENDERING: Customer exists, showing form. Customer:", customer);

  return (
      <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
          <Navbar />
          <main className="flex-1 overflow-y-auto p-6 pt-23">
            <div className="flex items-center justify-center h-full">
              <Spin size="large" tip="Loading customer data..." />
            </div>
          </main>
        </div>
      </div>
    );
  }

  if (!customer) {
    return (
      <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
          <Navbar />
          <main className="flex-1 overflow-y-auto p-6 pt-23">
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <h3 className="text-lg font-medium text-gray-800 mb-2">Customer not found</h3>
                <p className="text-gray-600 mb-4">Customer ID: {customerId}</p>
                <p className="text-sm text-gray-500 mb-4">Please check the console for debugging information</p>
                <Button onClick={handleBack}>Back to Customer List</Button>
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
              <h1 className="text-2xl font-semibold text-gray-800 mb-2">Edit Customer</h1>
              <p className="text-gray-600">Update information for {customer?.name || 'Loading...'}</p>
              <div className="mt-2 text-sm text-gray-500">
                Customer ID: {customer?.code || 'Loading...'}
              </div>
              {/* Debug info - remove after testing */}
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
                    Basic Information
                  </h3>
                  
                  {/* Customer Code */}
                  <Form.Item
                    label="Customer Code"
                    name="code"
                  >
                    <Input 
                      placeholder="e.g. CUST001"
                      style={{ 
                        borderRadius: '6px',
                        height: '40px',
                        fontSize: '14px'
                      }}
                    />
                  </Form.Item>

                  <Form.Item
                    label="Main Customer Id"
                    name="main_customer_id"
                    rules={[
                      { required: true },
                      { pattern: /^[0-9]+$/, message: 'NIK must be numbers only!' }
                    ]}
                  >
                    <InputNumber
                      placeholder="e.g. 1"
                      style={{ 
                        borderRadius: '6px',
                        height: '40px',
                        fontSize: '14px'
                      }}
                    />
                  </Form.Item>

                  {/* Customer Name */}
                  <Form.Item
                    label="Customer Name"
                    name="name"
                    rules={[
                      { required: true, message: 'Please input customer name!' }
                    ]}
                  >
                    <Input 
                      placeholder="e.g. PT ABC"
                      style={{ 
                        borderRadius: '6px',
                        height: '40px',
                        fontSize: '14px'
                      }}
                    />
                  </Form.Item>

                  {/* NIK */}
                  <Form.Item
                    label="NIK (Identity Number)"
                    name="nik"
                    rules={[
                      { required: true, message: 'Please input NIK!' },
                      { pattern: /^[0-9]+$/, message: 'NIK must be numbers only!' }
                    ]}
                  >
                    <Input 
                      placeholder="e.g. 1234567890"
                      maxLength={16}
                      style={{ 
                        borderRadius: '6px',
                        height: '40px',
                        fontSize: '14px'
                      }}
                    />
                  </Form.Item>

                  {/* Category */}
                  <Form.Item
                    label="Customer Category"
                    name="category_id"
                    rules={[
                      { required: true, message: 'Please select a category!' }
                    ]}
                  >
                    <Select
                      placeholder="Select customer category"
                      loading={categoriesLoading}
                      style={{ 
                        height: '40px'
                      }}
                    >
                      {/* Jika categories belum tersedia dari API, gunakan contoh statis */}
                      {categories.length > 0 ? (
                        categories.map(category => (
                          <Option key={category.id} value={category.id}>
                            {category.name}
                          </Option>
                        ))
                      ) : (
                        <>
                          <Option value={12}>Corporate</Option>
                          <Option value={13}>Retail</Option>
                          <Option value={14}>Wholesale</Option>
                          <Option value={15}>Distributor</Option>
                        </>
                      )}
                    </Select>
                  </Form.Item>

                  {/* Sub Channel */}
                  <Form.Item
                    label="Sub Channel"
                    name="last_sub_channel"
                    rules={[
                      { required: true, message: 'Please select sub channel!' }
                    ]}
                  >
                    <Select
                      placeholder="Select sub channel"
                      style={{ 
                        height: '40px'
                      }}
                    >
                      {subChannelOptions.map(channel => (
                        <Option key={channel} value={channel}>
                          {channel}
                        </Option>
                      ))}
                    </Select>
                  </Form.Item>

                  {/* Terms of Payment */}
                  <Form.Item
                    label="Terms of Payment"
                    name="terms_of_payment"
                    rules={[
                      { required: true, message: 'Please select payment terms!' }
                    ]}
                  >
                    <Select
                      placeholder="Select payment terms"
                      style={{ 
                        height: '40px'
                      }}
                    >
                      {paymentTermsOptions.map(term => (
                        <Option key={term} value={term}>
                          {term}
                        </Option>
                      ))}
                    </Select>
                  </Form.Item>

                  {/* Status Switches */}
                  <div className="flex gap-8 mt-6">
                    <Form.Item
                      label="Disabled"
                      name="disabled"
                      valuePropName="checked"
                    >
                      <Switch 
                        checkedChildren="Yes" 
                        unCheckedChildren="No"
                      />
                    </Form.Item>

                    <Form.Item
                      label="Blocked"
                      name="is_blocked"
                      valuePropName="checked"
                    >
                      <Switch 
                        checkedChildren="Yes" 
                        unCheckedChildren="No"
                      />
                    </Form.Item>
                  </div>

                </div>

                {/* Kolom Kanan - Location Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium text-gray-800 mb-4 border-b pb-2">
                    <EnvironmentOutlined className="mr-2" />
                    Location Information
                  </h3>
                  

                  {/* Address */}
                  <Form.Item
                    label="Address"
                    name="address"
                    rules={[
                      { required: true, message: 'Please input address!' }
                    ]}
                  >
                    <TextArea 
                      placeholder="e.g. Jl. Sudirman No. 1, Jakarta"
                      rows={4}
                      style={{ 
                        borderRadius: '6px',
                        fontSize: '14px'
                      }}
                    />
                  </Form.Item>

                  {/* Coordinates */}
                  <div className="grid grid-cols-2 gap-4">
                    <Form.Item
                      label="Latitude"
                      name="latitude"
                      rules={[
                        { required: true, message: 'Please input latitude!' },
                        { 
                          pattern: /^-?([0-9]{1,2}|1[0-7][0-9]|180)(\.[0-9]+)?$/, 
                          message: 'Invalid latitude format!' 
                        }
                      ]}
                    >
                      <Input 
                        placeholder="e.g. -6.200000"
                        style={{ 
                          borderRadius: '6px',
                          height: '40px',
                          fontSize: '14px'
                        }}
                      />
                    </Form.Item>

                    <Form.Item
                      label="Longitude"
                      name="longitude"
                      rules={[
                        { required: true, message: 'Please input longitude!' },
                        { 
                          pattern: /^-?([0-9]{1,2}|1[0-7][0-9]|180)(\.[0-9]+)?$/, 
                          message: 'Invalid longitude format!' 
                        }
                      ]}
                    >
                      <Input 
                        placeholder="e.g. 106.816666"
                        style={{ 
                          borderRadius: '6px',
                          height: '40px',
                          fontSize: '14px'
                        }}
                      />
                    </Form.Item>
                  </div>

                  {/* Map Placeholder */}
                  <div className="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
                    <div className="text-center text-gray-400">
                      <EnvironmentOutlined className="text-4xl mb-2" />
                      <p className="text-sm">Map preview will appear here</p>
                      <p className="text-xs mt-1">Current location: {customer.latitude}, {customer.longitude}</p>
                    </div>
                  </div>

                  {/* Info Box */}
                  <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
                    <p className="text-sm text-blue-800">
                      <strong>Tips:</strong> You can get coordinates from Google Maps by right-clicking on a location
                    </p>
                  </div>

                  {/* Customer Info */}
                  {customer.created_at && (
                    <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                      <h4 className="text-sm font-medium text-gray-700 mb-2">Customer Information</h4>
                      <div className="space-y-1 text-xs text-gray-600">
                        <p>Created: {new Date(customer.created_at).toLocaleDateString('id-ID', { 
                          year: 'numeric', 
                          month: 'long', 
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}</p>
                        {customer.updated_at && (
                          <p>Last Updated: {new Date(customer.updated_at).toLocaleDateString('id-ID', { 
                            year: 'numeric', 
                            month: 'long', 
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })}</p>
                        )}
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
                    if (window.confirm('Are you sure you want to delete this customer?')) {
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
                  Delete Customer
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
                    Update Customer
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
        userName={updatedCustomerName}
        title="Customer Updated Successfully!"
        message="has been updated successfully."
      />
    </div>
  );
}