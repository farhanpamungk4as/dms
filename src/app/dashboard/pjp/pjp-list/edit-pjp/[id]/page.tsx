'use client';

import { useState, useEffect } from 'react';
import { Form, Button, Input, Select, Space, message, DatePicker, Table, Tag, Modal, Popconfirm, Spin } from 'antd';
import { LeftOutlined, UserOutlined, EnvironmentOutlined, CalendarOutlined, EditOutlined, DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import { useRouter, useParams } from 'next/navigation';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import SuccessModal from '@/app/components/dialog-box/dialog-box';
import dayjs from 'dayjs';

const { Option } = Select;
const { TextArea } = Input;

interface PJPStop {
  tempId?: string; 
  pjp_stop_type: string;
  customer_id?: number;
  sub_customer_id?: number | null;
  customer_name: string;
  sub_customer_name: string;
  customer_phone_number: string;
  sub_customer_phone_number: string;
  customer_owner: string;
  sub_customer_owner: string;
  customer_address: string;
  sub_customer_address: string;
  remark: string;
}

interface UpdatePJPData {
  code: string;
  branch_id: string;
  salesman_id: number;
  posting_date: string;
  pjp_type: string;
  pjp_stops: Omit<PJPStop, 'tempId'>[];
}

interface PJPDetailResponse {
  id: number;
  pjp_name: string;
  branch_id: string;
  branch_name: string
  salesman: {
    salesman_id: number;
    salesman_name: string;
    sales_code: string;
  };
  posting_date: string;
  pjp_type: string;
  pjp_stops?: PJPStop[];
}

interface User {
  id: number;
  code: string;
  full_name: string;
  username?: string;
  email?: string;
  first_name?: string;
  last_name?: string;
  employee_code?: string;
}

interface Branch {
  id: number;
  code: string;
  name: string;
}

interface Customer {
  id: number;
  code: string;
  name: string;
  phone_number?: string;
  owner?: string;
  address: string;
  territory?: string;
  channel?: string;
  sub_channel?: string;
  customer_mapping:string;
}

interface SubCustomer {
  id: number;
  code: string;
  name: string;
  main_customer_id: number;
  address: string;
  territory?: string;
  channel?: string;
  sub_channel?: string;
  last_sub_channel?: string;
  latitude?: string;
  longitude?: string;
  terms_of_payment?: string;
  nik?: string;
  phone_number?: string;
  owner?: string;
}

export default function EditPermanentJourneyPlanPage() {
  const router = useRouter();
  const params = useParams();
  const pjpId = params?.id as string;
  
  const [form] = Form.useForm();
  const [stopForm] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [updatedPjpName, setUpdatedPjpName] = useState('');
  const [stopModalVisible, setStopModalVisible] = useState(false);
  const [editingStopIndex, setEditingStopIndex] = useState<number | null>(null);
  const [pjpStops, setPjpStops] = useState<PJPStop[]>([]);
  const [originalData, setOriginalData] = useState<PJPDetailResponse | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [branches, setBranches] = useState<Branch[]>([])
  const [isdisable, setIsdisable] = useState(false)
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [subCustomers, setSubCustomers] = useState<SubCustomer[]>([]);
  // Tambahkan setelah state yang sudah ada
  const [customerLoading, setCustomerLoading] = useState(false);
  const [customerSearched, setCustomerSearched] = useState(false);


  const handleSalesmanSelect = (salesmanId: number) => {
    const selectedUser = users.find(user => user.id === salesmanId);
    if (selectedUser) {
      form.setFieldsValue({
        salesman_name: selectedUser.full_name
      });
    }
  };

  const handleBranchesSelect =(branchId: number) => {
    const selectedbranch = branches.find(branch => branch.id == branchId)
    if (selectedbranch) {
      form.setFieldsValue({
        branch: selectedbranch.name
      })
    }
  }

  const handleCustomerSelect = (customerId: number, type: 'customer' | 'sub_customer') => {
    if (type === 'customer') {
      const selectedCustomer = customers.find(customer => customer.id === customerId);
      if (selectedCustomer) {
        stopForm.setFieldsValue({
          customer_name: selectedCustomer.name,
          customer_phone_number: selectedCustomer.phone_number || '',
          customer_owner: selectedCustomer.owner || '',
          customer_address: selectedCustomer.address,
          customer_id: selectedCustomer.id
        });
      }
    } else {
      const selectedSubCustomer = subCustomers.find(subCustomer => subCustomer.id === customerId);
      if (selectedSubCustomer) {
        stopForm.setFieldsValue({
          sub_customer_name: selectedSubCustomer.name,
          sub_customer_phone_number: selectedSubCustomer.phone_number || '',
          sub_customer_owner: selectedSubCustomer.owner || '',
          sub_customer_address: selectedSubCustomer.address,
          sub_customer_id: selectedSubCustomer.id
        });
      }
    }
  };

  useEffect(() => {
    if (pjpId) {
      fetchPJPData();
    }
  }, [pjpId]);

  const fetchCustomers = async (searchValue: string) => {
  if (!searchValue || searchValue.trim().length < 2) {
    setCustomers([]);
    setCustomerSearched(false);
    return;
  }

  try {
    setCustomerLoading(true);
    
    const params = new URLSearchParams();
    params.append('search', searchValue.trim());
    
    const customersRes = await apiClient.get<any>(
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

  const fetchPJPData = async () => {
    try {
      setPageLoading(true);
      console.log('🔄 Fetching PJP data for ID:', pjpId);
      
      const response = await apiClient.get(`/api/v1/permanent-journey-plans/${pjpId}`);
      const userData = await apiClient.get('/api/v1/users');
      setUsers(userData.data.data || []);
      const branch = await apiClient.get(`/api/v1/branches`)
      setBranches(branch.data.data)

      const subCustomersResponse = await apiClient.get('/api/v1/sub-customers');
        
        if (subCustomersResponse.data.data && subCustomersResponse.data.data.length > 0) {
          console.log('Setting sub-customers:', subCustomersResponse.data.data);
          setSubCustomers(subCustomersResponse.data.data);
          console.log('Sub-customers set successfully:', subCustomersResponse.data.data.length);
        } else {
          console.log('Sub-customers data empty or null');
        }
      if (response.data && (response.data.status === 'success' || response.status === 200)) {
        const pjpData: PJPDetailResponse = response.data.data || response.data;
        console.log('✅ PJP Data fetched:', pjpData);
        
        setOriginalData(pjpData);
        
        // Populate form with fetched data
        form.setFieldsValue({
          pjp_name: pjpData.pjp_name,
          branch_id: pjpData.branch_id || "No Branch Founded",
          salesman_id: pjpData.salesman.salesman_id,
          salesman_name: pjpData.salesman.salesman_name,
          posting_date: pjpData.posting_date ? dayjs(pjpData.posting_date) : null,
          pjp_type: pjpData.pjp_type,
        });

        // Set PJP stops with temp IDs for table rendering
        if (pjpData.pjp_stops && pjpData.pjp_stops.length > 0) {
          const stopsWithTempIds = pjpData.pjp_stops.map((stop, index) => ({
            tempId: `existing_${index}`,
            pjp_stop_type: stop.pjp_stop_type,
            customer_id: stop.customer_id,
            sub_customer_id: stop.sub_customer_id ?? null,
            customer_name: stop.customer_name,
            sub_customer_name: stop.sub_customer_name || '',
            customer_phone_number: stop.customer_phone_number || '',
            sub_customer_phone_number: stop.sub_customer_phone_number || '',
            customer_owner: stop.customer_owner || '',
            sub_customer_owner: stop.sub_customer_owner || '',
            customer_address: stop.customer_address,
            sub_customer_address: stop.sub_customer_address || '',
            remark: stop.remark || '',
          }));

          setPjpStops(stopsWithTempIds);
        }

        message.success('PJP data loaded successfully');
      } else {
        message.error('Failed to load PJP data');
        router.push('/dashboard/permanent-journey-plans');
      }
    } catch (error: any) {
      console.error('❌ Error fetching PJP data:', error);
      
      if (error.response?.status === 404) {
        message.error('Permanent Journey Plan not found');
      } else if (error.response?.data?.message) {
        message.error(`Error: ${error.response.data.message}`);
      } else {
        message.error('Failed to load PJP data');
      }
      
      router.push('/dashboard/permanent-journey-plans');
    } finally {
      setPageLoading(false);
    }
  };

  const handleSubmit = async (values: any) => {
    if (pjpStops.length === 0) {
      message.error('Please add at least one customer stop');
      return;
    }

    setLoading(true);
    try {
      // Fix: Handle datetime conversion more carefully
      let formattedDate = '';
    if (values.posting_date) {
      // Jika menggunakan dayjs object
      if (dayjs.isDayjs(values.posting_date)) {
        formattedDate = values.posting_date.format('YYYY-MM-DD');
      } 
      // Jika menggunakan Date object
      else if (values.posting_date instanceof Date) {
        formattedDate = dayjs(values.posting_date).format('YYYY-MM-DD');
      } 
      // Jika sudah string
      else {
        formattedDate = dayjs(values.posting_date).format('YYYY-MM-DD');
      }
    }



      // Convert salesman_id from string to number if needed
      let salesmanId: number;
      if (typeof values.salesman_id === 'string') {
        const match = values.salesman_id.match(/\d+/);
        if (match) {
          salesmanId = parseInt(match[0], 10);
        } else {
          salesmanId = parseInt(values.salesman_id, 10);
          if (isNaN(salesmanId)) {
            message.error('Invalid salesman ID format');
            return;
          }
        }
      } else {
        salesmanId = values.salesman_id;
      }

      // FIX: Properly map pjp_stops data by removing tempId and ensuring all fields are properly set
      const processedStops = pjpStops.map(stop => {
        // Remove tempId and ensure all required fields are present
        const { tempId, ...stopData } = stop;
        
        return {
          pjp_stop_type: stopData.pjp_stop_type || '',
          customer_id: stopData.customer_id || 0,
          sub_customer_id: stopData.sub_customer_id || null,
          customer_name: stopData.customer_name || '',
          sub_customer_name: stopData.sub_customer_name || '',
          customer_phone_number: stopData.customer_phone_number || '',
          sub_customer_phone_number: stopData.sub_customer_phone_number || '',
          customer_owner: stopData.customer_owner || '',
          sub_customer_owner: stopData.sub_customer_owner || '',
          customer_address: stopData.customer_address || '',
          sub_customer_address: stopData.sub_customer_address || '',
          remark: stopData.remark || '',
        };
      });

      const pjpData: UpdatePJPData = {
        code: values.pjp_name,
        branch_id: values.branch_id || "",
        salesman_id: values.salesman_id,
        posting_date: formattedDate,
        pjp_type: values.pjp_type,
        pjp_stops: processedStops // Use the processed stops
      };

      console.log('🚀 Updating PJP with corrected data:', JSON.stringify(pjpData, null, 2));
      console.log('🛑 PJP Stops being sent:', processedStops);
      console.log('📊 Original pjpStops state:', pjpStops);
      
      const response = await apiClient.put(`/api/v1/permanent-journey-plans/${pjpId}`, pjpData);
      
      console.log('✅ Success Response:', response.data);
      
      if (response.data.status === 'success' || response.status === 200 || response.status === 201) {
        setUpdatedPjpName(values.pjp_name);
        setSuccessModalVisible(true);
        message.success('Permanent Journey Plan updated successfully!');
        console.log('✅ Success Response:', response.data);
      } else {
        message.error(response.data.message || 'Failed to update permanent journey plan');
        console.log('errro Response:', response.data);
      }
    } catch (error: any) {
      console.error("❌ Error updating PJP:", error);
      
      if (error.response?.data) {
        console.error('📋 Error Data:', error.response.data);
        const errorData = error.response.data;
        
        if (errorData?.error && errorData.error.includes('parsing time')) {
          message.error('Invalid date format. Please select a valid date and time.');
          return;
        }
        
        let errorMessage = 'Failed to update permanent journey plan';
        
        if (errorData.error) {
          errorMessage = `Update failed: ${errorData.error}`;
        } else if (errorData.message) {
          errorMessage = `Error: ${errorData.message}`;
        } else if (errorData.errors) {
          if (Array.isArray(errorData.errors)) {
            errorMessage = `Validation errors: ${errorData.errors.join(', ')}`;
          } else if (typeof errorData.errors === 'object') {
            const errorList = Object.entries(errorData.errors).map(([field, msg]) => `${field}: ${msg}`);
            errorMessage = `Validation errors: ${errorList.join(', ')}`;
          }
        }
        
        message.error(errorMessage);
      } else {
        message.error('Network error or server unavailable');
      }
    } finally {
      setLoading(false);
    }
  };

const handleAddStop = () => {
  setEditingStopIndex(null);
  stopForm.resetFields();
  // Tambahkan ini untuk clear customer lists
  setCustomers([]);
  // setSubCustomers([]);
  setCustomerSearched(false);

  setStopModalVisible(true);
};

const handleEditStop = (index: number) => {
  const stop = pjpStops[index];
  setEditingStopIndex(index);
  stopForm.setFieldsValue(stop);
  // Tambahkan ini untuk clear customer lists
  setCustomers([]);
  // setSubCustomers([]);
  setCustomerSearched(false);

  setStopModalVisible(true);
};

  const handleStopSubmit = (values: any) => {
    // FIX: Make sure all values are properly captured and not empty strings
    const newStop: PJPStop = {
      tempId: editingStopIndex !== null ? pjpStops[editingStopIndex].tempId : `new_${Date.now()}`,
      pjp_stop_type: values.pjp_stop_type || '',
      customer_id: values.customer_id || 0,
      sub_customer_id: values.sub_customer_id || null,
      customer_name: values.customer_name || '',
      sub_customer_name: values.sub_customer_name || '',
      customer_phone_number: values.customer_phone_number || '',
      sub_customer_phone_number: values.sub_customer_phone_number || '',
      customer_owner: values.customer_owner || '',
      sub_customer_owner: values.sub_customer_owner || '',
      customer_address: values.customer_address || '',
      sub_customer_address: values.sub_customer_address || '',
      remark: values.remark || '',
    };

    console.log('🆕 Adding/Editing Stop:', newStop);
    console.log('📝 Form values received:', values);

    if (editingStopIndex !== null) {
      // Edit existing stop
      const updatedStops = [...pjpStops];
      updatedStops[editingStopIndex] = newStop;
      setPjpStops(updatedStops);
      message.success('Customer stop updated successfully');
      console.log('✏️ Updated stop at index', editingStopIndex);
    } else {
      // Add new stop
      setPjpStops(prevStops => {
        const newStops = [...prevStops, newStop];
        console.log('➕ Added new stop. Total stops now:', newStops.length);
        return newStops;
      });
      message.success('Customer stop added successfully');
    }

    setStopModalVisible(false);
    stopForm.resetFields();
  };

  const handleDeleteStop = (index: number) => {
    const updatedStops = pjpStops.filter((_, i) => i !== index);
    setPjpStops(updatedStops);
    message.success('Customer stop deleted successfully');
  };

  const handleBack = () => {
    router.push('/dashboard/pjp/pjp-list');
  };

  const handleSuccessModalOk = () => {
    setSuccessModalVisible(false);
    window.location.reload()
    // router.push('/dashboard/pjp/pjp-list/edit-pjp');
  };

  // PJP Type options
  const pjpTypeOptions = [
    'Sales',
    'Collection',
    'Delivery',
    'Merchandising',
    'Survey',
    'Training'
  ];

  // Table columns for PJP Stops
  const columns = [
    {
      title: 'NO',
      dataIndex: 'index',
      key: 'index',
      width: 60,
      render: (_: any, __: any, index: number) => index + 1,
    },
    {
      title: 'STOP TYPE',
      dataIndex: 'pjp_stop_type',
      key: 'pjp_stop_type',
      width: 120,
      render: (type: string) => (
        <Tag color={type === 'Customer' ? 'blue' : 'green'}>
          {type}
        </Tag>
      ),
    },
    {
      title: 'CUSTOMER NAME',
      dataIndex: 'customer_name',
      key: 'customer_name',
      width: 200,
    },
    {
      title: 'SUB CUSTOMER',
      dataIndex: 'sub_customer_name',
      key: 'sub_customer_name',
      width: 150,
      render: (text: string) => text || '-',
    },
    {
      title: 'ADDRESS',
      dataIndex: 'customer_address',
      key: 'customer_address',
      width: 300,
      ellipsis: true,
    },
    {
      title: 'PHONE',
      dataIndex: 'customer_phone_number',
      key: 'customer_phone_number',
      width: 150,
      render: (text: string) => text || '-',
    },
    {
      title: 'REMARK',
      dataIndex: 'remark',
      key: 'remark',
      width: 200,
      ellipsis: true,
      render: (text: string) => text || '-',
    },
    {
      title: 'ACTION',
      key: 'action',
      width: 120,
      render: (_: any, __: any, index: number) => (
        <Space>
          <Button 
            type="primary" 
            size="small" 
            icon={<EditOutlined />}
            onClick={() => handleEditStop(index)}
          >
            Edit
          </Button>
          <Popconfirm
            title="Are you sure to delete this stop?"
            onConfirm={() => handleDeleteStop(index)}
            okText="Yes"
            cancelText="No"
          >
            <Button 
              danger 
              size="small" 
              icon={<DeleteOutlined />}
            >
              Delete
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  // Show loading spinner while fetching data
  if (pageLoading) {
    return (
      <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
          <Navbar />
          <main className="flex-1 overflow-y-auto p-6 pt-23">
            <div className="flex justify-center items-center h-full">
              <Spin size="large" />
              <span className="ml-4 text-lg">Loading PJP data...</span>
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
              style={{ fontSize: '14px' }}
            >
              Back
            </Button>
          </div>

          {/* Main Card */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
            <div className="text-center mb-8">
              <h1 className="text-2xl font-semibold text-gray-800 mb-2">Edit Permanent Journey Plan</h1>
              <p className="text-gray-600">Update the information for this permanent journey plan</p>
              {originalData && (
                <p className="text-sm text-blue-600 mt-2">
                  Currently editing: <strong>{originalData.pjp_name}</strong>
                </p>
              )}
            </div>

            {/* Form Container */}
            <Form
              form={form}
              layout="vertical"
              onFinish={handleSubmit}
            >
              <div className="grid grid-cols-2 gap-8 mb-8">
                {/* Kolom Kiri - Basic Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium text-gray-800 mb-4 border-b pb-2">
                    <CalendarOutlined className="mr-2" />
                    Journey Plan Information
                  </h3>
                  
                  {/* PJP Name */}
                  <Form.Item
                    label="PJP Name"
                    name="pjp_name"
                    rules={[
                      { required: true, message: 'Please input PJP name!' }
                    ]}
                  >
                    <Input 
                      placeholder="e.g. PJP0001"
                      style={{ 
                        borderRadius: '6px',
                        height: '40px',
                        fontSize: '14px'
                      }}
                    />
                  </Form.Item>

                  {/* Branch */}
                 <Form.Item
                    label="Branch"
                    name="branch_id"
                    rules={[
                      { required: true, message: 'Please select brnach!' }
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
                      onDropdownVisibleChange={(open) => {
                        if (open) {
                          console.log('🔽 Salesman dropdown opened, available users:', users);
                        }
                      }}
                    >
                      {branches.map(user => {
                        console.log('👤 Rendering user option:', user);
                        return (
                          <Option key={user.id} value={user.id}>
                            {user.code ? `${user.code} - ${user.name}` : user.name}
                          </Option>
                        );
                      })}
                    </Select>
                  </Form.Item>

                  {/* Posting Date */}
                  <Form.Item
                    label="Posting Date"
                    name="posting_date"
                    rules={[
                      { required: true, message: 'Please select posting date!' }
                    ]}
                  >
                    <DatePicker
                      format="YYYY-MM-DD"
                      placeholder="Select date and time"
                      style={{ 
                        width: '100%',
                        height: '40px'
                      }}
                    />
                  </Form.Item>

                  {/* PJP Type */}
                  <Form.Item
                    label="PJP Type"
                    name="pjp_type"
                    rules={[
                      { required: true, message: 'Please select PJP type!' }
                    ]}
                  >
                    <Select
                      placeholder="Select PJP type"
                      style={{ 
                        height: '40px'
                      }}
                    >
                      {pjpTypeOptions.map(type => (
                        <Option key={type} value={type}>
                          {type}
                        </Option>
                      ))}
                    </Select>
                  </Form.Item>
                </div>

                {/* Kolom Kanan - Salesman Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium text-gray-800 mb-4 border-b pb-2">
                    <UserOutlined className="mr-2" />
                    Salesman Information
                  </h3>
                  
                  {/* Salesman ID */}
                  <Form.Item
                    label="Salesman ID"
                    name="salesman_id"
                    rules={[
                      { required: true, message: 'Please input salesman ID!' }
                    ]}
                  >
                    <Select 
                    placeholder="Select salesman"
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
                      onChange={handleSalesmanSelect}
                      onDropdownVisibleChange={(open) => {
                        if (open) {
                          console.log('🔽 Salesman dropdown opened, available users:', users);
                        }
                      }}
                    >
                      {users.map(user => (
                        <Option key={user.id} value={user.id}>
                          {user.code ? `${user.code} - ${user.full_name}` : user.full_name}
                        </Option>
                      ))}
                    
                    </Select>
                  </Form.Item>
                  
                  <div className="text-xs text-gray-500 -mt-3 mb-3">
                    Enter salesman ID (numeric part will be extracted automatically)
                  </div>

                  {/* Salesman Name */}
                  <Form.Item
                    label="Salesman Name"
                    name="salesman_name"
                    rules={[
                      { required: true, message: 'Please input salesman name!' }
                    ]}
                  >
                    <Input 
                      placeholder="e.g. John Doe"
                      style={{ 
                        borderRadius: '6px',
                        height: '40px',
                        fontSize: '14px'
                      }}
                    />
                  </Form.Item>

                  {/* Info Box */}
                  <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
                    <h4 className="text-sm font-medium text-blue-800 mb-2">Journey Plan Summary</h4>
                    <div className="space-y-1 text-sm text-blue-700">
                      <p>Total Stops: {pjpStops.length}</p>
                      <p>Customer Stops: {pjpStops.filter(stop => stop.pjp_stop_type === 'Customer').length}</p>
                      <p>Sub-Customer Stops: {pjpStops.filter(stop => stop.pjp_stop_type === 'Sub-Customer').length}</p>
                    </div>
                  </div>

                  {/* Tips Box */}
                  <div className="p-3 bg-yellow-50 rounded-lg border border-yellow-200">
                    <p className="text-sm text-yellow-800">
                      <strong>Tips:</strong> You can add, edit, or remove customer stops as needed
                    </p>
                  </div>
                </div>
              </div>

              {/* Customer Stops Section */}
              <div className="mb-8">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-medium text-gray-800 border-b pb-2">
                    <EnvironmentOutlined className="mr-2" />
                    Customer Stops
                  </h3>
                  <Button 
                    type="primary" 
                    icon={<PlusOutlined />}
                    onClick={handleAddStop}
                  >
                    Add Stop
                  </Button>
                </div>
                
                <div className="bg-gray-50 rounded-lg p-4">
                  <Table
                    columns={columns}
                    dataSource={pjpStops}
                    rowKey="tempId"
                    pagination={false}
                    scroll={{ x: 1400 }}
                    size="small"
                    className="bg-white rounded-lg"
                  />
                  
                  {pjpStops.length === 0 && (
                    <div className="text-center py-8 text-gray-500 bg-white rounded-lg">
                      <EnvironmentOutlined className="text-4xl mb-2" />
                      <p>No customer stops added yet</p>
                      <p className="text-sm mt-2">Click "Add Stop" to add your first customer stop</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex justify-end pt-6 border-t">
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
                    Update Journey Plan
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

      <Modal
        title={editingStopIndex !== null ? "Edit Customer Stop" : "Add Customer Stop"}
        open={stopModalVisible}
        onCancel={() => setStopModalVisible(false)}
        footer={null}
        width={800}
      >
        <Form
          form={stopForm}
          layout="vertical"
          onFinish={handleStopSubmit}
          onValuesChange={() => {
            setIsdisable(stopForm.getFieldValue("pjp_stop_type") === "Customer");
          }}
        >
          {/* Stop Type */}
          <Form.Item
            label="Stop Type"
            name="pjp_stop_type"
            rules={[{ required: true, message: 'Please select stop type!' }]}
          >
            <Select placeholder="Select stop type">
              <Option value="Customer">Customer</Option>
              <Option value="Sub-Customer">Sub-Customer</Option>
            </Select>
          </Form.Item>

          {/* Customer Selection */}
          <div className="grid grid-cols-2 gap-4">
<Form.Item
  label="Select Customer"
  name="customer_id"
>
  <Select 
    placeholder="Type to search customer (minimum 2 characters)"
    showSearch
    allowClear
    loading={customerLoading}
    onSearch={handleCustomerSearch}
    filterOption={false}
    notFoundContent={
      customerLoading ? 
        'Loading...' : 
        customerSearched ? 
          'No customers found' : 
          'Type to search customers'
    }
    onChange={(value) => value && handleCustomerSelect(value, 'customer')}
  >
    {customers.map(customer => (
      <Option key={customer.id} value={customer.id}>
        {customer.code ? `${customer.customer_mapping} - ${customer.name}` : customer.name}
      </Option>
    ))}
  </Select>
</Form.Item>

            <Form.Item 
              label="Select Sub Customer"
              name="sub_customer_id"
            >
              <Select 
                placeholder="Select sub customer"
                showSearch
                allowClear
                filterOption={(input: string, option: any) => {
                  if (option && option.children && typeof option.children === 'string') {
                    return option.children.toLowerCase().includes(input.toLowerCase());
                  }
                  return false;
                }}
                onChange={(value) => value && handleCustomerSelect(value, 'sub_customer')}
                onDropdownVisibleChange={(open) => {
                  if (open) {
                    console.log('🔽 Sub-customer dropdown opened, available sub-customers:', subCustomers);
                  }
                }}
              >
                {subCustomers.map(subCustomer => {
                  console.log('🏢 Rendering sub-customer option:', subCustomer);
                  return (
                    <Option key={subCustomer.id} value={subCustomer.id}>
                      {subCustomer.code ? `${subCustomer.code} - ${subCustomer.name}` : subCustomer.name }
                    </Option>
                  );
                })}
              </Select>
            </Form.Item>
          </div>

          {/* Customer Details */}
          <div className="grid grid-cols-2 gap-4">
            <Form.Item
              label="Customer Name"
              name="customer_name"
              rules={[{ message: 'Please input customer name!' }]}
            >
              <Input placeholder="Customer name (auto-filled)" />
            </Form.Item>

            <Form.Item
              label="Sub Customer Name"
              name="sub_customer_name"
            >
              <Input placeholder="Sub customer name (auto-filled)" />
            </Form.Item>

            <Form.Item
              label="Customer Phone"
              name="customer_phone_number"
            >
              <Input placeholder="Customer phone (auto-filled if available)" />
            </Form.Item>

            <Form.Item
              label="Sub Customer Phone"
              name="sub_customer_phone_number"
            >
              <Input placeholder="Sub customer phone (may not be available)" />
            </Form.Item>

            <Form.Item
              label="Customer Owner"
              name="customer_owner"
            >
              <Input placeholder="Customer owner (auto-filled if available)" />
            </Form.Item>

            <Form.Item
              label="Sub Customer Owner"
              name="sub_customer_owner"
            >
              <Input placeholder="Sub customer owner (may not be available)" />
            </Form.Item>
          </div>

          <Form.Item
            label="Customer Address"
            name="customer_address"
            rules={[{ message: 'Please input customer address!' }]}
          >
            <TextArea rows={3} placeholder="Customer address (auto-filled)" />
          </Form.Item>

          <Form.Item
            label="Sub Customer Address"
            name="sub_customer_address"
          >
            <TextArea rows={3} placeholder="Sub customer address (auto-filled)" />
          </Form.Item>

          <Form.Item
            label="Remark"
            name="remark"
          >
            <TextArea rows={3} placeholder="Additional remarks" />
          </Form.Item>

          <div className="flex justify-end space-x-2">
            <Button onClick={() => setStopModalVisible(false)}>
              Cancel
            </Button>
            <Button type="primary" htmlType="submit">
              {editingStopIndex !== null ? 'Update Stop' : 'Add Stop'}
            </Button>
          </div>
        </Form>
      </Modal>

      {/* Success Modal */}
      <SuccessModal
        visible={successModalVisible}
        onOk={handleSuccessModalOk}
        userName={updatedPjpName}
        title="Permanent Journey Plan Updated Successfully!"
        message="has been updated successfully."
      />
    </div>
  );
}