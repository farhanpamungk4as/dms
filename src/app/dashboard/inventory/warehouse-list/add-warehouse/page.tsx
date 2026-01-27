'use client';

import { useState, useEffect } from 'react';
import { Form, Button, Input, Select, Space, message, Switch } from 'antd';
import { LeftOutlined, EnvironmentOutlined } from '@ant-design/icons';
import { useRouter } from 'next/navigation';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import SuccessModal from '@/app/components/dialog-box/dialog-box';

const { Option } = Select;
const { TextArea } = Input;

interface Branch {
  id: number;
  code: string;
  name: string;
  address: string;
  territory: string;
}

interface Customer {
  id: number;
  code: string;
  name: string;
  address: string;
  branch_id: number;
  branch: Branch;
  city: string;
  province: string;
  district: string;
  sub_district: string;
  zip_code: string;
  country: string;
}

interface CustomersApiResponse {
  code: number;
  data: Customer[];
  message: string;
  status: string;
}

interface CreateWarehouseData {
  warehouse_code: string;
  warehouse_name: string;
  customer_id: number;
  address: string;
  warehouse_type: string;
  active: boolean;
}

interface ApiResponse<T> {
  code: number;
  status: string;
  message: string;
  data: T;
}

export default function AddWarehousePage() {
  const router = useRouter();
  
  const [form] = Form.useForm();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(false);
  const [customersLoading, setCustomersLoading] = useState(true);
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [newWarehouseName, setNewWarehouseName] = useState('');
  const [customerLoading, setCustomerLoading] = useState(false);
  const [customerSearched, setCustomerSearched] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);

  // Fetch customers
  const fetchCustomers = async (searchValue: string) => {
    if (!searchValue || searchValue.trim().length < 2) {
      // Jika search kurang dari 2 karakter, kosongkan customer list
      setCustomers([]);
      setCustomerSearched(false);
      return;
    }

    try {
      setCustomerLoading(true);
      
      const params = new URLSearchParams();
      params.append('name', searchValue.trim());
      
      const customersRes = await apiClient.get<ApiResponse<Customer[]>>(
        `/api/v1/customers?${params.toString()}`
      );

      if (customersRes.data.data) {
        setCustomers(customersRes.data.data);
        setCustomerSearched(true);
      }

    } catch (error) {
      console.error('Error fetching customers:', error);
      message.error('Failed to load customers');
    } finally {
      setCustomerLoading(false);
    }
  };

  const debounce = (func: Function, delay: number) => {
    let timeoutId: NodeJS.Timeout;
    return (...args: any[]) => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => func.apply(null, args), delay);
    };
  };

  const debouncedFetchCustomers = debounce(fetchCustomers, 500);

  const handleCustomerSearch = (value: string) => {
    debouncedFetchCustomers(value);
  };

  // Handle customer selection
  const handleCustomerChange = (customerId: number) => {
    console.log('Customer selected:', customerId);
    
    // Find the selected customer from the list
    const customer = customers.find(c => c.id === customerId);
    
    if (customer) {
      console.log('Customer data:', customer);
      setSelectedCustomer(customer);
      
      // Auto-fill address
      const customerAddress = customer.address || '';
      
      // Build complete address if available
      let fullAddress = customerAddress;
      
      // Add additional address components if available
      const addressParts = [
        customer.sub_district,
        customer.district,
        customer.city,
        customer.province,
        customer.zip_code,
        customer.country
      ].filter(part => part && part.trim() !== '');
      
      if (addressParts.length > 0) {
        fullAddress = customerAddress 
          ? `${customerAddress}, ${addressParts.join(', ')}`
          : addressParts.join(', ');
      }
      
      console.log('Setting address:', fullAddress);
      
      // Set the address field
      form.setFieldsValue({
        address: fullAddress || 'No address available'
      });
      
      message.success(`Address auto-filled from customer "${customer.name}"`);
    }
  };

  // Set default form values
  useEffect(() => {
    form.setFieldsValue({
      warehouse_code: '',
      warehouse_name: '',
      customer_id: undefined,
      address: '',
      warehouse_type: 'customer',
      active: true,
    });
  }, [form]);

  const handleSubmit = async (values: any) => {
    setLoading(true);
    try {
      // Prepare data
      const warehouseData: CreateWarehouseData = {
        warehouse_code: values.warehouse_code,
        warehouse_name: values.warehouse_name,
        customer_id: values.customer_id,
        address: values.address,
        warehouse_type: values.warehouse_type,
        active: values.active || false,
      };

      console.log('Creating warehouse with data:', warehouseData);
      
      const response = await apiClient.post('/api/v1/warehouses', warehouseData);
      
      console.log('Response:', response.data);
      
      if (response.data.status === 'success') {
        setNewWarehouseName(values.warehouse_name);
        setSuccessModalVisible(true);
      } else {
        message.error(response.data.message || 'Failed to create warehouse');
      }
    } catch (error: any) {
      console.error("Error creating warehouse:", error);
      
      // Display backend error message
      if (error.response?.data) {
        const errorData = error.response.data;
        if (errorData.error) {
          message.error(`Creation failed: ${errorData.error}`);
        } else if (errorData.message) {
          message.error(`Error: ${errorData.message}`);
        } else {
          message.error('Failed to create warehouse');
        }
      } else {
        message.error('Network error or server unavailable');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    router.push('/dashboard/inventory/warehouse-list');
  };

  const handleSuccessModalOk = () => {
    setSuccessModalVisible(false);
    router.push('/dashboard/inventory/warehouse-list');
  };

  // Warehouse type options
  const warehouseTypeOptions = [
    'Gudang Standard',
    'Gudang Bad Stock',
  ];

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
              <h1 className="text-2xl font-semibold text-gray-800 mb-2">Add New Warehouse</h1>
              <p className="text-gray-600">Create a new warehouse entry in the system</p>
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
                  
                  {/* Warehouse Code */}
                  <Form.Item
                    label="Warehouse Code"
                    name="warehouse_code"
                  >
                    <Input 
                      placeholder="Auto Generated"
                      style={{ 
                        borderRadius: '6px',
                        height: '40px',
                        fontSize: '14px'
                      }}
                      disabled
                    />
                  </Form.Item>

                  {/* Warehouse Name */}
                  <Form.Item
                    label="Warehouse Name"
                    name="warehouse_name"
                    rules={[
                      { required: true, message: 'Please input warehouse name!' }
                    ]}
                  >
                    <Select
                      placeholder="Select warehouse type"
                      style={{ 
                        height: '40px'
                      }}
                    >
                      {warehouseTypeOptions.map(type => (
                        <Option key={type} value={type}>
                          {type.charAt(0).toUpperCase() + type.slice(1)}
                        </Option>
                      ))}
                    </Select>
                  </Form.Item>

                  {/* Customer */}
                  <Form.Item
                    label={<span className="text-gray-700 font-medium">Customer</span>}
                    name="customer_id"
                    rules={[{ required: true, message: 'Please select a customer!' }]}
                  >
                    <Select
                      placeholder="Type to search customer (minimum 2 characters)"
                      style={{ height: '40px' }}
                      showSearch
                      loading={customerLoading}
                      onSearch={handleCustomerSearch}
                      onChange={handleCustomerChange}
                      filterOption={false}
                      notFoundContent={
                        customerLoading ? 
                          'Loading...' : 
                          customerSearched ? 
                            'No customers found' : 
                            'Type to search customers'
                      }
                    >
                      {customers.map(customer => (
                        <Option key={customer.id} value={customer.id}>
                          {customer.name} - {customer.code}
                        </Option>
                      ))}
                    </Select>
                  </Form.Item>

                  {/* Status Switch */}
                  <div className="flex gap-8 mt-6">
                    <Form.Item
                      label="Active Status"
                      name="active"
                      valuePropName="checked"
                    >
                      <Switch 
                        checkedChildren="Active" 
                        unCheckedChildren="Inactive"
                        defaultChecked={true}
                      />
                    </Form.Item>
                  </div>

                  {/* Customer Info Box (if selected) */}
                  {selectedCustomer && (
                    <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
                      <h4 className="text-sm font-medium text-blue-800 mb-2">Selected Customer Info</h4>
                      <div className="space-y-1 text-xs text-blue-700">
                        <p><strong>Code:</strong> {selectedCustomer.code}</p>
                        <p><strong>Name:</strong> {selectedCustomer.name}</p>
                        {selectedCustomer.branch && (
                          <p><strong>Branch:</strong> {selectedCustomer.branch.name} - {selectedCustomer.branch.territory}</p>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Kolom Kanan - Location Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium text-gray-800 mb-4 border-b pb-2">
                    <EnvironmentOutlined className="mr-2" />
                    Location Information
                  </h3>
                  
                  {/* Address */}
                  <Form.Item
                    label={
                      <span>
                        Address 
                        <span className="text-xs text-gray-500 ml-2">
                          (Auto-filled from customer)
                        </span>
                      </span>
                    }
                    name="address"
                    rules={[
                      { required: true, message: 'Please input address!' }
                    ]}
                  >
                    <TextArea 
                      placeholder="Select a customer to auto-fill address"
                      rows={6}
                      style={{ 
                        borderRadius: '6px',
                        fontSize: '14px'
                      }}
                    />
                  </Form.Item>

                  {/* Info Box */}
                  <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                    <h4 className="text-sm font-medium text-gray-700 mb-2">
                      📍 Address Information
                    </h4>
                    <p className="text-xs text-gray-600">
                      The address will be automatically filled when you select a customer. 
                      You can edit it if needed.
                    </p>
                  </div>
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
                    Create Warehouse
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
        userName={newWarehouseName}
        title="Warehouse Created Successfully!"
        message="has been created successfully."
      />
    </div>
  );
}