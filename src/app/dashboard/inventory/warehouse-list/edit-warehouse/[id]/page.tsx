'use client';

import { useState, useEffect } from 'react';
import { Form, Button, Input, Select, Space, message, Switch, Spin } from 'antd';
import { LeftOutlined, EnvironmentOutlined } from '@ant-design/icons';
import { useParams, useRouter } from 'next/navigation';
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

interface Warehouse {
  id: number;
  warehouse_code: string;
  warehouse_name: string;
  customer_id: number;
  address: string;
  warehouse_type: string;
  active: boolean;
  created_at: string;
  created_by: number;
  updated_at: string;
  updated_by: number;
  customer: Customer;
}

interface WarehouseResponse {
  code: number;
  data: Warehouse;
  message: string;
  status: string;
}

interface UpdateWarehouseData {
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

export default function EditWarehousePage() {
  const params = useParams();
  const router = useRouter();
  const warehouseId = params?.id as string;
  
  const [form] = Form.useForm();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [warehouse, setWarehouse] = useState<Warehouse | null>(null);
  const [loading, setLoading] = useState(false);
  const [warehouseLoading, setWarehouseLoading] = useState(true);
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [updatedWarehouseName, setUpdatedWarehouseName] = useState('');
  const [customerLoading, setCustomerLoading] = useState(false);
  const [customerSearched, setCustomerSearched] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  
  // State untuk track active status
  const [isActive, setIsActive] = useState(true);

  // Debug state warehouse setiap kali berubah
  useEffect(() => {
    console.log("🔍 Current warehouse state:", warehouse);
    console.log("🔍 Warehouse loading state:", warehouseLoading);
  }, [warehouse, warehouseLoading]);

  // Fetch warehouse data
  useEffect(() => {
    const fetchWarehouse = async () => {
      if (!warehouseId) return;

      console.log(`📥 Fetching warehouse with ID: ${warehouseId}`)
      
      try {
        const response = await apiClient.get<WarehouseResponse>(`/api/v1/warehouses/${warehouseId}`);
        console.log(`✅ Warehouse response:`, response.data);
        
        const warehouseData = response.data.data;
        if (warehouseData) {
          console.log(`📦 Warehouse data:`, warehouseData);
          setWarehouse(warehouseData);
          setIsActive(warehouseData.active);
          
          // Set form values
          form.setFieldsValue({
            warehouse_code: warehouseData.warehouse_code,
            warehouse_name: warehouseData.warehouse_name,
            customer_id: warehouseData.customer_id,
            address: warehouseData.address,
            warehouse_type: warehouseData.warehouse_type,
            active: warehouseData.active,
          });

          console.log('✅ Form values set successfully');
        }
      } catch (error: any) {
        console.error("❌ Error fetching warehouse:", error);
        if (error.response?.status === 404) {
          message.error('Warehouse not found');
        } else {
          message.error('Failed to load warehouse data');
        }
      } finally {
        setWarehouseLoading(false);
      }
    };

    fetchWarehouse();
  }, [warehouseId, form]);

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

  // Handle customer selection dengan auto-fill address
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

  // Handle switch change
  const handleActiveChange = (checked: boolean) => {
    console.log('🔄 Active switch changed to:', checked);
    setIsActive(checked);
    form.setFieldValue('active', checked);
  };

  const handleSubmit = async (values: any) => {
    setLoading(true);
    
    console.log('📝 Form values received:', values);
    console.log('📝 Current isActive state:', isActive);
    
    try {
      // Prepare data - gunakan state isActive yang sudah di-track
      const warehouseData: UpdateWarehouseData = {
        warehouse_code: values.warehouse_code,
        warehouse_name: values.warehouse_name,
        customer_id: Number(values.customer_id),
        address: values.address,
        warehouse_type: values.warehouse_type,
        active: isActive, // Gunakan state, bukan values.active
      };

      console.log('📤 Updating warehouse with data:', warehouseData);
      
      const response = await apiClient.put(`/api/v1/warehouses/${warehouseId}`, warehouseData);
      
      console.log('✅ Response:', response.data);
      
      if (response.data.status === 'success') {
        setUpdatedWarehouseName(values.warehouse_name);
        setSuccessModalVisible(true);
      } else {
        message.error(response.data.message || 'Failed to update warehouse');
      }
    } catch (error: any) {
      console.error("❌ Error updating warehouse:", error);
      
      // Display backend error message
      if (error.response?.data) {
        const errorData = error.response.data;
        if (errorData.error) {
          message.error(`Update failed: ${errorData.error}`);
        } else if (errorData.message) {
          message.error(`Error: ${errorData.message}`);
        } else {
          message.error('Failed to update warehouse');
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
    window.location.reload()
  };

  // Warehouse type options
  const warehouseTypeOptions = [
    'Gudang Standard',
    'Gudang Bad Stock',
  ];

  if (warehouseLoading) {
    return (
      <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
          <Navbar />
          <main className="flex-1 overflow-y-auto p-6 pt-23">
            <div className="flex items-center justify-center h-full">
              <Spin size="large" tip="Loading warehouse data..." />
            </div>
          </main>
        </div>
      </div>
    );
  }

  if (!warehouse) {
    return (
      <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
          <Navbar />
          <main className="flex-1 overflow-y-auto p-6 pt-23">
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <h3 className="text-lg font-medium text-gray-800 mb-2">Warehouse not found</h3>
                <p className="text-gray-600 mb-4">Warehouse ID: {warehouseId}</p>
                <Button type="primary" onClick={handleBack}>Back to Warehouse List</Button>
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
              <h1 className="text-2xl font-semibold text-gray-800 mb-2">Edit Warehouse</h1>
              <p className="text-gray-600">Update information for {warehouse?.warehouse_name}</p>
              <div className="mt-2 text-sm text-gray-500">
                Warehouse Code: {warehouse?.warehouse_code} | Warehouse ID: {warehouse?.id}
              </div>
            </div>

            {/* Form Container */}
            <Form
              form={form}
              layout="vertical"
              onFinish={handleSubmit}
              onValuesChange={(changedValues, allValues) => {
                console.log('📋 Form values changed:', changedValues);
              }}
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
                      placeholder="e.g. WH001"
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
                    label="Warehouse Type"
                    name="warehouse_name"
                    rules={[
                      { required: true, message: 'Please select warehouse type!' }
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
                          {type}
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
                  <Form.Item
                    label="Active Status"
                    name="active"
                    valuePropName="checked"
                  >
                    <div className="flex items-center space-x-2">
                      <Switch 
                        checked={isActive}
                        onChange={handleActiveChange}
                        checkedChildren="Active" 
                        unCheckedChildren="Inactive"
                      />
                      <span className="text-sm text-gray-600">
                        {isActive ? 'Warehouse is active' : 'Warehouse is inactive'}
                      </span>
                    </div>
                  </Form.Item>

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
                      Change customer to auto-fill new address, or edit manually if needed.
                    </p>
                  </div>

                  {/* Warehouse Info */}
                  {warehouse.created_at && (
                    <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                      <h4 className="text-sm font-medium text-gray-700 mb-2">Warehouse Information</h4>
                      <div className="space-y-1 text-xs text-gray-600">
                        <div className="flex justify-between">
                          <span>Created:</span>
                          <span className="font-medium text-gray-800">
                            {new Date(warehouse.created_at).toLocaleDateString('id-ID', { 
                              year: 'numeric', 
                              month: 'short', 
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </span>
                        </div>
                        {warehouse.updated_at && (
                          <div className="flex justify-between">
                            <span>Last Updated:</span>
                            <span className="font-medium text-gray-800">
                              {new Date(warehouse.updated_at).toLocaleDateString('id-ID', { 
                                year: 'numeric', 
                                month: 'short', 
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </span>
                          </div>
                        )}
                        <div className="flex justify-between pt-2 border-t border-gray-200">
                          <span>Current Status:</span>
                          <span className={`font-medium ${isActive ? 'text-green-600' : 'text-red-600'}`}>
                            {isActive ? 'Active' : 'Inactive'}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Current Customer Info */}
                  {warehouse.customer && (
                    <div className="p-4 bg-green-50 rounded-lg border border-green-200">
                      <h4 className="text-sm font-medium text-green-700 mb-2">Current Customer</h4>
                      <div className="space-y-1 text-xs text-green-600">
                        <p><strong>Code:</strong> {warehouse.customer.code}</p>
                        <p><strong>Name:</strong> {warehouse.customer.name}</p>
                        <p><strong>ID:</strong> {warehouse.customer.id}</p>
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
                    Update Warehouse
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
        userName={updatedWarehouseName}
        title="Warehouse Updated Successfully!"
        message="has been updated successfully."
      />
    </div>
  );
}