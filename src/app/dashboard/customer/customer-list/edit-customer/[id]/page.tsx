'use client';

import { useState, useEffect } from 'react';
import { Form, Button, Input, Select, Space, message, Modal, Switch, Spin, Table } from 'antd';
import { LeftOutlined, EnvironmentOutlined, PlusOutlined } from '@ant-design/icons';
import { useParams, useRouter } from 'next/navigation';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import SuccessModal from '@/app/components/dialog-box/dialog-box';

const { Option } = Select;
const { TextArea } = Input;

interface PriceList {
  id: number;
  name: string;
}

interface Category {
  id: number;
  name: string;
  description?: string;
  created_at?: string;
  updated_at?: string;
  deleted_at?: string | null;
  segment: string;
  channel: string;
  sub_channel: string;
  price_list: PriceList;
  price_list_name?: string; // For backward compatibility
}

interface Coverage {
  sales_id?: number;
  sales_name: string;
  role: string;
  start_date: string;
  end_date: string;
}

interface Customer {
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
  customer_mapping?: string;
  customer_categories?: Category | Category[];
  customer_coverages?: Coverage[] | Coverage;
  branch_id: number;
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
  customer_mapping?: string;
  customer_coverages: Coverage[];
  customer_categories: Category[];
  branch_id: number;
}

interface Branch {
  id: number;
  code: string;
  name: string;
}

export default function EditCustomerPage() {
  const params = useParams();
  const router = useRouter();
  const customerId = params?.id as string;
  
  const [form] = Form.useForm();
  const [customerCategoriesForm] = Form.useForm();
  const [customerCoverageForm] = Form.useForm();
  
  // State management
  const [categories, setCategories] = useState<Category[]>([]); // ✅ Untuk dropdown options
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [selectedCustomerCategories, setSelectedCustomerCategories] = useState<Category[]>([]); // ✅ Yang dipilih user
  const [customerCoverage, setCustomerCoverage] = useState<Coverage[]>([]);
  
  // Loading states
  const [loading, setLoading] = useState(false);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [customerLoading, setCustomerLoading] = useState(true);
  
  // Modal states
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [categoriesModalVisible, setCategoriesModalVisible] = useState(false);
  const [coverageModalVisible, setCoverageModalVisible] = useState(false);
  
  // Editing states
  const [editingCustomerCategory, setEditingCustomerCategory] = useState<number | null>(null);
  const [editingCustomerCoverage, setEditingCustomerCoverage] = useState<number | null>(null);
  const [updatedCustomerName, setUpdatedCustomerName] = useState('');
  const [branches, setBranches] = useState<Branch[]>([]);

  const handleBranchesSelect = (branchId: number) => {
    const selectedBranch = branches.find(branch => branch.id === branchId);
    if (selectedBranch) {
      form.setFieldsValue({
        territory: selectedBranch.name
      });
    }
  };

  const handleCategoriesSelect = (categoryId: any) => {
    const selectedCategory = categories.find(categ => categ.id === categoryId);
    if (selectedCategory) {
      customerCategoriesForm.setFieldsValue({
        category_id: selectedCategory.id,
        segment: selectedCategory.segment,
        channel: selectedCategory.channel,
        sub_channel: selectedCategory.sub_channel,
        price_list_name: selectedCategory.price_list.name,
        price_list_id: selectedCategory.price_list.id,
      });
    }
  };

  // Fetch customer data
  useEffect(() => {
    const fetchCustomer = async () => {
      if (!customerId) return;
      
      try {
        setCustomerLoading(true);
        const response = await apiClient.get<CustomerResponse>(`/api/v1/customers/${customerId}`);

        const branch = await apiClient.get(`/api/v1/branches`);
        setBranches(branch.data.data);
        
        if (response.data.status === 'success') {
          const customerData = response.data.data;
          setCustomer(customerData);

          // ✅ Handle customer categories - normalize to array
          if (customerData.customer_categories) {
            const categoriesArray = Array.isArray(customerData.customer_categories) 
              ? customerData.customer_categories 
              : [customerData.customer_categories];
            setSelectedCustomerCategories(categoriesArray);
          }

          // ✅ Handle customer coverages - normalize to array
          if (customerData.customer_coverages) {
            const coveragesArray = Array.isArray(customerData.customer_coverages) 
              ? customerData.customer_coverages 
              : [customerData.customer_coverages];
            setCustomerCoverage(coveragesArray);
          }
          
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
            customer_mapping: customerData.customer_mapping,
            branch_id: customerData.branch_id,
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
  
  // Fetch categories for dropdown
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await apiClient.get<CategoryApiResponse>('/api/v1/customer-categories');
        if (response.data.status === 'success') {
          setCategories(response.data.data);
          // ✅ Jangan set selectedCustomerCategories di sini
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

  // Customer Category handlers
  const handleAddCustomerCategory = () => {
    setEditingCustomerCategory(null);
    customerCategoriesForm.resetFields();
    setCategoriesModalVisible(true);
  };

  const handleAddCustomerCategorySubmit = (values: any) => {
    // ✅ Cari category yang dipilih dari dropdown
    const selectedCategory = categories.find(cat => cat.id === values.category_id);
    
    if (!selectedCategory) {
      message.error('Category not found!');
      return;
    }

    // ✅ Buat object berdasarkan category yang dipilih
    const newCustomerCategory: Category = {
      id: selectedCategory.id,
      segment: selectedCategory.segment,
      channel: selectedCategory.channel,
      sub_channel: selectedCategory.sub_channel,
      price_list: selectedCategory.price_list,
      name: selectedCategory.name,
      description: selectedCategory.description || '',
      created_at: selectedCategory.created_at,
      updated_at: selectedCategory.updated_at,
      deleted_at: selectedCategory.deleted_at,
    };

    if (editingCustomerCategory !== null) {
      // Edit existing
      const updatedCustomerCategories = [...selectedCustomerCategories];
      updatedCustomerCategories[editingCustomerCategory] = newCustomerCategory;
      setSelectedCustomerCategories(updatedCustomerCategories);
      message.success('Customer category updated successfully');
    } else {
      // Add new - cek duplikasi
      const isDuplicate = selectedCustomerCategories.some(cat => cat.id === newCustomerCategory.id);
      
      if (isDuplicate) {
        message.warning('This category has already been added!');
        return;
      }
      
      setSelectedCustomerCategories([...selectedCustomerCategories, newCustomerCategory]);
      message.success('Customer category added successfully');
    }

    setCategoriesModalVisible(false);
    customerCategoriesForm.resetFields();
    setEditingCustomerCategory(null);
  };

  // Customer Coverage handlers
  const handleAddCustomerCoverage = () => {
    setEditingCustomerCoverage(null);
    customerCoverageForm.resetFields();
    setCoverageModalVisible(true);
  };

  const handleAddCustomerCoverageSubmit = (values: any) => {
    const newCustomerCoverage: Coverage = {
      sales_id: values.sales_id,
      sales_name: values.sales_name,
      role: values.role,
      start_date: values.start_date,
      end_date: values.end_date,
    };

    if (editingCustomerCoverage !== null) {
      const updatedCustomerCoverage = [...customerCoverage];
      updatedCustomerCoverage[editingCustomerCoverage] = newCustomerCoverage;
      setCustomerCoverage(updatedCustomerCoverage);
      message.success('Customer coverage updated successfully');
    } else {
      setCustomerCoverage([...customerCoverage, newCustomerCoverage]);
      message.success('Customer coverage added successfully');
    }

    setCoverageModalVisible(false);
    customerCoverageForm.resetFields();
    setEditingCustomerCoverage(null);
  };

  // Main form submission
  const handleSubmit = async (values: any) => {
    // ✅ Validasi: Pastikan minimal ada 1 category
    if (selectedCustomerCategories.length === 0) {
      message.error('Please add at least one customer category!');
      return;
    }

    setLoading(true);
    try {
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
        customer_mapping: values.customer_mapping || null,
        branch_id: values.branch_id || null,
        customer_coverages: customerCoverage,
        customer_categories: selectedCustomerCategories, // ✅ Kirim hanya yang dipilih
      };

      console.log('Updating customer with data:', customerData);
      
      const response = await apiClient.put(`/api/v1/customers/${customerId}`, customerData);

      console.log('Update response:', response.data);
      
      if (response.data.status === 'success') {
        setUpdatedCustomerName(values.name);
        setSuccessModalVisible(true);
      } else {
        message.error(response.data.message || 'Failed to update customer');
      }
    } catch (error: any) {
      console.error("Error updating customer:", error);
      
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
    router.push('/dashboard/customer/customer-list');
  };

  const handleSuccessModalOk = () => {
    setSuccessModalVisible(false);
    router.push('/dashboard/customer/customer-list');
  };

  // Options data
  const paymentTermsOptions = [
    '7 days', '14 days', '30 days', '45 days', '60 days', '90 days',
    'Cash on Delivery', 'Net 30', 'Net 60', 'Net 90'
  ];

  // Loading state
  if (customerLoading) {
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

  // Not found state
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
      
      <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
        <Navbar />
        
        <main className="flex-1 overflow-y-auto p-6 pt-23">
          {/* Header Section */}
          <div className="flex items-center justify-between mb-6">
            <Button 
              type="text" 
              icon={<LeftOutlined />}
              onClick={handleBack}
              className="flex items-center text-gray-600 hover:text-gray-800"
            >
              Back
            </Button>
          </div>

          {/* Main Card */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
            <div className="text-center mb-8">
              <h1 className="text-2xl font-semibold text-gray-800 mb-2">Edit Customer</h1>
              <p className="text-gray-600">Update information for {customer.name}</p>
              <div className="mt-2 text-sm text-gray-500">
                Customer ID: {customer.code}
              </div>
            </div>

            <Form
              form={form}
              layout="vertical"
              onFinish={handleSubmit}
            >
              <div className="grid grid-cols-2 gap-8">
                {/* Left Column - Basic Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium text-gray-800 mb-4 border-b pb-2">
                    Basic Information
                  </h3>
                  
                  <Form.Item
                    label="Customer Code"
                    name="code"
                  >
                    <Input 
                      placeholder="e.g. CUST001"
                      style={{ borderRadius: '6px', height: '40px' }}
                      disabled
                    />
                  </Form.Item>

                  <Form.Item
                    label="Customer Name"
                    name="name"
                    rules={[{ required: true, message: 'Please input customer name!' }]}
                  >
                    <Input 
                      placeholder="e.g. PT ABC"
                      style={{ borderRadius: '6px', height: '40px' }}
                    />
                  </Form.Item>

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
                      style={{ borderRadius: '6px', height: '40px' }}
                    />
                  </Form.Item>

                  <Form.Item
                    label="Terms of Payment"
                    name="terms_of_payment"
                    rules={[{ required: true, message: 'Please select payment terms!' }]}
                  >
                    <Select placeholder="Select payment terms" style={{ height: '40px' }}>
                      {paymentTermsOptions.map(term => (
                        <Option key={term} value={term}>{term}</Option>
                      ))}
                    </Select>
                  </Form.Item>

                  <Form.Item label="Customer Mapping" name="customer_mapping">
                    <Input 
                      placeholder="e.g. C08FE08335"
                      style={{ borderRadius: '6px', height: '40px' }}
                    />
                  </Form.Item>

                  <div className="flex gap-8 mt-6">
                    <Form.Item label="Disabled" name="disabled" valuePropName="checked">
                      <Switch checkedChildren="Yes" unCheckedChildren="No" />
                    </Form.Item>
                    <Form.Item label="Blocked" name="is_blocked" valuePropName="checked">
                      <Switch checkedChildren="Yes" unCheckedChildren="No" />
                    </Form.Item>
                  </div>
                </div>

                {/* Right Column - Location Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium text-gray-800 mb-4 border-b pb-2">
                    <EnvironmentOutlined className="mr-2" />
                    Location Information
                  </h3>
                  
                  <Form.Item
                    label="Branch"
                    name="branch_id"
                    rules={[
                      { required: true, message: 'Please select branch!' }
                    ]}
                  >
                    <Select 
                      placeholder="Select branch"
                      style={{ 
                        height: '40px'
                      }}
                      showSearch
                      filterOption={(input: string, option: any) => {
                        if (option && option.children && typeof option.children === 'string') {
                          return option.children.toLowerCase().includes(input.toLowerCase());
                        }
                        return false;
                      }}
                      onChange={handleBranchesSelect}
                    >
                      {branches.map(branch => (
                        <Option key={branch.id} value={branch.id}>
                          {branch.code ? `${branch.code} - ${branch.name}` : branch.name}
                        </Option>
                      ))}
                    </Select>
                  </Form.Item>

                  <Form.Item
                    label="Territory"
                    name="territory"
                  >
                    <Input 
                      placeholder="Territory will be auto-filled based on branch selection"
                      style={{ borderRadius: '6px', height: '40px' }}
                      disabled
                    />
                  </Form.Item>

                  <Form.Item
                    label="Address"
                    name="address"
                    rules={[{ required: true, message: 'Please input address!' }]}
                  >
                    <TextArea 
                      placeholder="e.g. Jl. Sudirman No. 1, Jakarta"
                      rows={4}
                      style={{ borderRadius: '6px' }}
                    />
                  </Form.Item>

                  <div className="grid grid-cols-2 gap-4">
                    <Form.Item
                      label="Latitude"
                      name="latitude"
                      rules={[
                        { required: true, message: 'Please input latitude!' },
                        { pattern: /^-?([0-9]{1,2}|1[0-7][0-9]|180)(\.[0-9]+)?$/, message: 'Invalid latitude format!' }
                      ]}
                    >
                      <Input 
                        placeholder="e.g. -6.200000"
                        style={{ borderRadius: '6px', height: '40px' }}
                      />
                    </Form.Item>

                    <Form.Item
                      label="Longitude"
                      name="longitude"
                      rules={[
                        { required: true, message: 'Please input longitude!' },
                        { pattern: /^-?([0-9]{1,2}|1[0-7][0-9]|180)(\.[0-9]+)?$/, message: 'Invalid longitude format!' }
                      ]}
                    >
                      <Input 
                        placeholder="e.g. 106.816666"
                        style={{ borderRadius: '6px', height: '40px' }}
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

                  {/* Customer Info */}
                  {customer.created_at && (
                    <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                      <h4 className="text-sm font-medium text-gray-700 mb-2">Customer Information</h4>
                      <div className="space-y-1 text-xs text-gray-600">
                        <p>Created: {new Date(customer.created_at).toLocaleDateString('id-ID')}</p>
                        {customer.updated_at && (
                          <p>Last Updated: {new Date(customer.updated_at).toLocaleDateString('id-ID')}</p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Customer Categories Section */}
              <div className="mt-8">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-medium text-gray-800 border-b pb-2 border-gray-200">
                    Customer Categories
                  </h3>
                  <Button 
                    type="primary" 
                    icon={<PlusOutlined />}
                    onClick={handleAddCustomerCategory}
                    style={{ borderRadius: '6px' }}
                  >
                    Add Category
                  </Button>
                </div>
                
                <div className="bg-gray-50 rounded-lg p-4">
                  {selectedCustomerCategories.length > 0 ? (
                    <Table
                      columns={[
                        { title: 'Segment', dataIndex: 'segment', key: 'segment', width: 120 },
                        { title: 'Channel', dataIndex: 'channel', key: 'channel', width: 120 },
                        { title: 'Sub Channel', dataIndex: 'sub_channel', key: 'sub_channel', width: 120 },
                        { 
                          title: 'Price List', 
                          key: 'price_list_name', 
                          width: 150,
                          render: (record: Category) => record.price_list?.name || record.price_list_name || '-'
                        },
                        {
                          title: 'Action',
                          key: 'action',
                          width: 160,
                          render: (_: any, record: Category, index: number) => (
                            <Space>
                              <Button
                                size="small"
                                onClick={() => {
                                  setEditingCustomerCategory(index);
                                  customerCategoriesForm.setFieldsValue({
                                    category_id: record.id,
                                    segment: record.segment,
                                    channel: record.channel,
                                    sub_channel: record.sub_channel,
                                    price_list_name: record.price_list?.name || record.price_list_name,
                                  });
                                  setCategoriesModalVisible(true);
                                }}
                              >
                                Edit
                              </Button>
                              <Button
                                size="small"
                                danger
                                onClick={() => {
                                  const updatedCategories = selectedCustomerCategories.filter((_, i) => i !== index);
                                  setSelectedCustomerCategories(updatedCategories);
                                  message.success('Customer category removed successfully');
                                }}
                              >
                                Delete
                              </Button>
                            </Space>
                          ),
                        },
                      ]}
                      dataSource={selectedCustomerCategories}
                      rowKey="id"
                      pagination={false}
                      scroll={{ x: 870 }}
                      size="small"
                      className="bg-white rounded-lg"
                    />
                  ) : (
                    <div className="text-center py-8 text-gray-500 bg-white rounded-lg">
                      <PlusOutlined className="text-4xl mb-2" />
                      <p>No customer categories added yet</p>
                      <p className="text-sm text-gray-400 mt-1">Click "Add Category" to get started</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Customer Coverage Section */}
              <div className="mt-8">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-medium text-gray-800 border-b pb-2 border-gray-200">
                    Customer Coverage
                  </h3>
                  <Button 
                    type="primary" 
                    icon={<PlusOutlined />}
                    onClick={handleAddCustomerCoverage}
                    style={{ borderRadius: '6px' }}
                  >
                    Add Coverage
                  </Button>
                </div>
                
                <div className="bg-gray-50 rounded-lg p-4">
                  {customerCoverage.length > 0 ? (
                    <Table<Coverage>
                      columns={[
                        { title: 'Sales Name', dataIndex: 'sales_name', key: 'sales_name', width: 200 },
                        { title: 'Role', dataIndex: 'role', key: 'role', width: 120 },
                        { title: 'Start Date', dataIndex: 'start_date', key: 'start_date', width: 120 },
                        { title: 'End Date', dataIndex: 'end_date', key: 'end_date', width: 120 },
                        {
                          title: 'Action',
                          key: 'action',
                          width: 160,
                          render: (_: any, record: Coverage, index: number) => (
                            <Space>
                              <Button
                                size="small"
                                onClick={() => {
                                  setEditingCustomerCoverage(index);
                                  customerCoverageForm.setFieldsValue(record);
                                  setCoverageModalVisible(true);
                                }}
                              >
                                Edit
                              </Button>
                              <Button
                                size="small"
                                danger
                                onClick={() => {
                                  const updatedCoverage = customerCoverage.filter((_, i) => i !== index);
                                  setCustomerCoverage(updatedCoverage);
                                  message.success('Customer coverage removed successfully');
                                }}
                              >
                                Delete
                              </Button>
                            </Space>
                          ),
                        },
                      ]}
                      dataSource={customerCoverage}
                      rowKey={(_, index) => String(index)}
                      pagination={false}
                      scroll={{ x: 870 }}
                      size="small"
                      className="bg-white rounded-lg"
                    />
                  ) : (
                    <div className="text-center py-8 text-gray-500 bg-white rounded-lg">
                      <PlusOutlined className="text-4xl mb-2" />
                      <p>No customer coverage added yet</p>
                      <p className="text-sm text-gray-400 mt-1">Click "Add Coverage" to get started</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex justify-end mt-8 pt-6 border-t">
                <Space>
                  <Button onClick={handleBack} size="large" style={{ borderRadius: '6px' }}>
                    Cancel
                  </Button>
                  <Button 
                    type="primary" 
                    htmlType="submit"
                    loading={loading}
                    size="large"
                    style={{ borderRadius: '6px' }}
                  >
                    Update Customer
                  </Button>
                </Space>
              </div>
            </Form>
          </div>
        </main>
      </div>

      {/* Customer Categories Modal */}
      <Modal
        title={editingCustomerCategory !== null ? "Edit Customer Category" : "Add Customer Category"}
        open={categoriesModalVisible}
        onCancel={() => {
          setCategoriesModalVisible(false);
          customerCategoriesForm.resetFields();
          setEditingCustomerCategory(null);
        }}
        footer={null}
        width={600}
        destroyOnClose
      >
        <Form
          form={customerCategoriesForm}
          layout="vertical"
          onFinish={handleAddCustomerCategorySubmit}
          className="mt-4"
        >
          <Form.Item
            label="Customer Category"
            name="category_id"
            rules={[{ required: true, message: 'Please select a category!' }]}
          >
            <Select 
              placeholder="Select Customer Category"
              style={{ 
                height: '40px'
              }}
              showSearch
              filterOption={(input: string, option: any) => {
                if (option && option.children && typeof option.children === 'string') {
                  return option.children.toLowerCase().includes(input.toLowerCase());
                }
                return false;
              }}
              onChange={handleCategoriesSelect}
            >
              {categories.map(cat => (
                <Option key={cat.id} value={cat.id}>
                  {cat.segment} - {cat.channel} - {cat.sub_channel}
                </Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item label="Segment" name="segment">
            <Input placeholder="Segment" disabled />
          </Form.Item>

          <Form.Item label="Channel" name="channel">
            <Input placeholder="Channel" disabled />
          </Form.Item>

          <Form.Item label="Sub Channel" name="sub_channel">
            <Input placeholder="Sub Channel" disabled />
          </Form.Item>

          <Form.Item label="Price List Name" name="price_list_name">
            <Input placeholder="Price List Name" disabled />
          </Form.Item>

          <div className="flex justify-end gap-3 mt-6">
            <Button onClick={() => {
              setCategoriesModalVisible(false);
              customerCategoriesForm.resetFields();
              setEditingCustomerCategory(null);
            }}>
              Cancel
            </Button>
            <Button type="primary" htmlType="submit">
              {editingCustomerCategory !== null ? 'Update Category' : 'Add Category'}
            </Button>
          </div>
        </Form>
      </Modal>

      {/* Customer Coverage Modal */}
      <Modal
        title={editingCustomerCoverage !== null ? "Edit Customer Coverage" : "Add Customer Coverage"}
        open={coverageModalVisible}
        onCancel={() => {
          setCoverageModalVisible(false);
          customerCoverageForm.resetFields();
          setEditingCustomerCoverage(null);
        }}
        footer={null}
        width={600}
        destroyOnClose
      >
        <Form
          form={customerCoverageForm}
          layout="vertical"
          onFinish={handleAddCustomerCoverageSubmit}
          className="mt-4"
        >
          <Form.Item
            label="Sales ID"
            name="sales_id"
            rules={[{ required: true, message: 'Please input sales ID!' }]}
          >
            <Input type="number" placeholder="e.g. 123" />
          </Form.Item>

          <Form.Item
            label="Sales Name"
            name="sales_name"
            rules={[{ required: true, message: 'Please input sales name!' }]}
          >
            <Input placeholder="e.g. John Doe" />
          </Form.Item>

          <Form.Item
            label="Role"
            name="role"
            rules={[{ required: true, message: 'Please input role!' }]}
          >
            <Input placeholder="e.g. Admin, Manager, Sales" />
          </Form.Item>

          <div className="grid grid-cols-2 gap-4">
            <Form.Item
              label="Start Date"
              name="start_date"
              rules={[{ required: true, message: 'Please select start date!' }]}
            >
              <Input type="date" />
            </Form.Item>

            <Form.Item
              label="End Date"
              name="end_date"
            >
              <Input type="date" />
            </Form.Item>
          </div>

          <div className="flex justify-end gap-3 mt-6">
            <Button 
              onClick={() => {
                setCoverageModalVisible(false);
                customerCoverageForm.resetFields();
                setEditingCustomerCoverage(null);
              }}
            >
              Cancel
            </Button>
            <Button 
              type="primary" 
              htmlType="submit"
            >
              {editingCustomerCoverage !== null ? 'Update Coverage' : 'Add Coverage'}
            </Button>
          </div>
        </Form>
      </Modal>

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