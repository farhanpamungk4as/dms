'use client';

import { useState, useEffect } from 'react';
import { Form, Button, Input, Select, Space, message, DatePicker, Table, Tag, Modal, Popconfirm } from 'antd';
import { LeftOutlined, UserOutlined, EnvironmentOutlined, CalendarOutlined, EditOutlined, DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import { useRouter } from 'next/navigation';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import SuccessModal from '@/app/components/dialog-box/dialog-box';
import dayjs from 'dayjs';

const { Option } = Select;
const { TextArea } = Input;

interface Customer {
  id: number;
  code: string;
  name: string;
  phone_number?: string;
  owner?: string;
  address: string;
  // Add other fields that might exist
  territory?: string;
  channel?: string;
  sub_channel?: string;
}

interface SubCustomer {
  id: number;
  code: string;
  name: string;
  main_customer_id: number; // API uses main_customer_id instead of customer_id
  address: string;
  territory?: string;
  channel?: string;
  sub_channel?: string;
  last_sub_channel?: string;
  latitude?: string;
  longitude?: string;
  terms_of_payment?: string;
  nik?: string;
  // Note: phone_number and owner might not exist in API response
  phone_number?: string;
  owner?: string;
}

interface User {
  id: number;
  code: string;
  full_name: string;
  // Add other fields that might exist
  username?: string;
  email?: string;
  first_name?: string;
  last_name?: string;
  employee_code?: string;
  sales_code?: string;
}

interface PJPStop {
  tempId?: string;
  pjp_stop_type: string;
  customer_id?: number;
  sub_customer_id?: number | null;
  customer_name: string;
  sub_customer_name?: string;
  customer_phone_number?: string;
  sub_customer_phone_number?: string;
  customer_owner?: string;
  sub_customer_owner?: string;
  customer_address: string;
  sub_customer_address?: string;
  remark?: string;
}

interface CreatePJPData {
  code: string;
  branch_id: number;
  salesman_id: number;
  salesman_name: string;
  posting_date: string;
  pjp_type: string;
  pjp_stops: Omit<PJPStop, 'tempId'>[];
  last_visit: string | null;
  check_in_time: string;
  check_out_time: string;

}

interface Branches {
  code: string;
  name: string;
  id: number;
}

export default function AddPermanentJourneyPlanPage() {
  const router = useRouter();
  
  const [form] = Form.useForm();
  const [stopForm] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [createdPjpName, setCreatedPjpName] = useState('');
  const [stopModalVisible, setStopModalVisible] = useState(false);
  const [editingStopIndex, setEditingStopIndex] = useState<number | null>(null);
  const [pjpStops, setPjpStops] = useState<PJPStop[]>([]);
  const [isdisable, setIsdisable] = useState(false)

  // Data states
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [subCustomers, setSubCustomers] = useState<SubCustomer[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [branches, setBranches] = useState<Branches[]>([])
  const [customerLoading, setCustomerLoading] = useState(false);
  const [customerSearched, setCustomerSearched] = useState(false);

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
  

  // Simplified fetch using exact same pattern as subcustomer list
  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    setDataLoading(true);
    console.log('Starting fetchAllData...');
    
    try {
      // Fetch each API separately to debug which one fails
      console.log('1. Fetching users...');
      try {
        const usersResponse = await apiClient.get('/api/v1/users');
        console.log('Users response:', usersResponse);
        if (usersResponse.data.data && usersResponse.data.data.length > 0) {
          setUsers(usersResponse.data.data);
          console.log('Users set successfully:', usersResponse.data.data.length);
        }
      } catch (userError) {
        console.error('Users fetch failed:', userError);
      }

      try {
        const BranchResponse = await apiClient.get('/api/v1/branches');
        if (BranchResponse.data.data && BranchResponse.data.status == "success") {
          setBranches(BranchResponse.data.data)
        }
      } catch (error) {
        console.log(`errrorrrr`,error)
      }

      try {
        const subCustomersResponse = await apiClient.get('/api/v1/sub-customers');
        console.log('Sub-customers response:', subCustomersResponse);
        console.log('Sub-customers response.data:', subCustomersResponse.data);
        console.log('Sub-customers response.data.data:', subCustomersResponse.data.data);
        console.log('Sub-customers data length:', subCustomersResponse.data.data?.length);
        
        if (subCustomersResponse.data.data && subCustomersResponse.data.data.length > 0) {
          console.log('Setting sub-customers:', subCustomersResponse.data.data);
          setSubCustomers(subCustomersResponse.data.data);
          console.log('Sub-customers set successfully:', subCustomersResponse.data.data.length);
        } else {
          console.log('Sub-customers data empty or null');
        }
      } catch (subCustomerError) {
        console.error('Sub-customers fetch failed:', subCustomerError);
      }

    } catch (error) {
      console.error('Error in fetchAllData:', error);
      message.error('Failed to fetch data');
    } finally {
      setDataLoading(false);
      console.log('fetchAllData completed');
    }
  };


  // Debug state changes with detailed logging
  useEffect(() => {
    console.log('🔍 STATE CHANGE - Customers updated:', customers.length, customers);
    if (customers.length > 0) {
      console.log('🔍 First customer sample:', customers[0]);
    }
  }, [customers]);

  useEffect(() => {
    console.log('🔍 STATE CHANGE - Sub Customers updated:', subCustomers.length, subCustomers);
    if (subCustomers.length > 0) {
      console.log('🔍 First sub-customer sample:', subCustomers[0]);
    }
  }, [subCustomers]);

  useEffect(() => {
    console.log('🔍 STATE CHANGE - Users updated:', users.length, users);
    if (users.length > 0) {
      console.log('🔍 First user sample:', users[0]);
    }
  }, [users]);

  // Additional debugging for render cycles
  console.log('🖥️ RENDER CYCLE - Current state values:');
  console.log('🖥️ Users length:', users.length);
  console.log('🖥️ Customers length:', customers.length);
  console.log('🖥️ Sub-customers length:', subCustomers.length);
  console.log('🖥️ Data loading:', dataLoading);
  const handleSalesmanSelect = (salesmanId: number) => {
    const selectedUser = users.find(user => user.id === salesmanId);
    if (selectedUser) {
      form.setFieldsValue({
        salesman_name: selectedUser.full_name
      });
    }
  };

  useEffect(() => {
    const handleDisable = () => {
    if (stopForm.getFieldValue('pjp_stop_type') == "Customer") {
      setIsdisable(true)
    }
  }

  handleDisable()
  
  })
  

  const handleBranchesSelect = (branchId: number) => {
    const selectedBranch = branches.find(branch => branch.id == branchId )
    if (selectedBranch) {
      form.setFieldsValue({
        branches: selectedBranch.name
      })
    }
  }

  // Handle customer selection and auto-fill
  const handleCustomerSelect = (customerId: number, type: 'customer' | 'sub_customer') => {
    if (type === 'customer') {
      const selectedCustomer = customers.find(customer => customer.id === customerId);
      if (selectedCustomer) {
        stopForm.setFieldsValue({
          customer_name: selectedCustomer.name,
          customer_phone_number: selectedCustomer.phone_number,
          customer_owner: selectedCustomer.owner,
          customer_address: selectedCustomer.address,
          customer_id: selectedCustomer.id
        });
      }
    } else {
      const selectedSubCustomer = subCustomers.find(subCustomer => subCustomer.id === customerId);
      if (selectedSubCustomer) {
        stopForm.setFieldsValue({
          sub_customer_name: selectedSubCustomer.name,
          sub_customer_phone_number: selectedSubCustomer.phone_number,
          sub_customer_owner: selectedSubCustomer.owner,
          sub_customer_address: selectedSubCustomer.address,
          sub_customer_id: selectedSubCustomer.id
        });
      }
    }
  };

  const parseLastVisitToISO = (lastVisit: string): string => {
    if (!lastVisit) return "";
    
    try {
      if (lastVisit.includes('T') && (lastVisit.includes('Z') || lastVisit.includes('+'))) {
        return lastVisit;
      }
      
      let parsedDate;
      
      if (lastVisit.match(/^\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/)) {
        const [datePart, timePart] = lastVisit.split(' ');
        const [day, month, year] = datePart.split('/');
        const [hour, minute] = timePart.split(':');
        parsedDate = new Date(parseInt(year), parseInt(month) - 1, parseInt(day), parseInt(hour), parseInt(minute));
      }
      else if (lastVisit.match(/^\d{4}-\d{2}-\d{2}$/)) {
        parsedDate = new Date(lastVisit + 'T00:00:00');
      }
      else if (lastVisit.match(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/)) {
        parsedDate = new Date(lastVisit.replace(' ', 'T'));
      }
      else {
        parsedDate = new Date(lastVisit);
      }
      
      if (isNaN(parsedDate.getTime())) {
        console.warn(`Invalid last_visit date: ${lastVisit}, using current time`);
        return new Date().toISOString();
      }
      
      return parsedDate.toISOString();
    } catch (error) {
      console.error(`Error parsing last_visit "${lastVisit}":`, error);
      return new Date().toISOString();
    }
  };

  const handleSubmit = async (values: any) => {
    if (pjpStops.length === 0) {
      message.error('Please add at least one customer stop');
      return;
    }

    setLoading(true);
    try {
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

      const pjpData: CreatePJPData = {
        code: values.code,
        branch_id: values.branch_id || "",
        salesman_id: values.salesman_id,
        salesman_name: values.salesman_name,
        posting_date: formattedDate,
        last_visit: values.last_visit
  ? new Date(values.last_visit).toISOString().split("T")[0]
  : null,
        check_in_time: values.check_in_time === "" ? null : values.check_in_time,
        check_out_time: values.check_out_time === "" ? null : values.check_out_time,
        pjp_type: values.pjp_type,
        pjp_stops: pjpStops.map(stop => {
          const { tempId, ...stopData } = stop;
          return stopData;
        })
      };

      console.log('🚀 Creating PJP with data:', JSON.stringify(pjpData, null, 2));
      
      const response = await apiClient.post('/api/v1/permanent-journey-plans', pjpData);
      
      console.log('✅ Success Response:', response.data);
      
      if (response.data.status === 'success' || response.status === 201 || response.status === 200) {
        setCreatedPjpName(values.code);
        setSuccessModalVisible(true);
        message.success('Permanent Journey Plan created successfully!');
      } else {
        message.error(response.data.message || 'Failed to create permanent journey plan');
      }
    } catch (error: any) {
      console.error("❌ Error creating PJP:", error);
      
      if (error.response?.data) {
        console.error('📋 Error Data:', error.response.data);
        const errorData = error.response.data;
        
        if (errorData?.error && errorData.error.includes('parsing time')) {
          message.error('Invalid date format. Please select a valid date and time.');
          return;
        }
        
        let errorMessage = 'Failed to create permanent journey plan';
        
        if (errorData.error) {
          errorMessage = `Creation failed: ${errorData.error}`;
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
  stopForm.setFieldsValue(stop)
  // Tambahkan ini untuk clear customer lists
  setCustomers([]);
  // setSubCustomers([]);
  setCustomerSearched(false);

  setStopModalVisible(true);
};

  const handleStopSubmit = (values: any) => {
    console.log('📝 Form values received:', values);
    
    const newStop: PJPStop = {
      tempId: editingStopIndex !== null ? pjpStops[editingStopIndex].tempId : Date.now().toString(),
      pjp_stop_type: values.pjp_stop_type,
      customer_id: values.customer_id || undefined,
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

    console.log('📋 Processed stop data:', newStop);

    if (editingStopIndex !== null) {
      const updatedStops = [...pjpStops];
      updatedStops[editingStopIndex] = newStop;
      setPjpStops(updatedStops);
      message.success('Customer stop updated successfully');
    } else {
      setPjpStops([...pjpStops, newStop]);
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

  if (dataLoading) {
    return (
      <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
          <Navbar />
          <main className="flex-1 overflow-y-auto p-6 pt-23">
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500 mx-auto mb-4"></div>
                <p className="text-lg text-gray-600">Loading data...</p>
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
              style={{ fontSize: '14px' }}
            >
              Back
            </Button>
          </div>

          {/* Main Card */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
            <div className="text-center mb-8">
              <h1 className="text-2xl font-semibold text-gray-800 mb-2">Create Permanent Journey Plan</h1>
              <p className="text-gray-600">Fill in the information to create a new permanent journey plan</p>
            </div>

            {/* Form Container */}
            <Form
              form={form}
              layout="vertical"
              onFinish={handleSubmit}
              onValuesChange={() => {
    setIsdisable(stopForm.getFieldValue("pjp_stop_type") === "Customer");
  }}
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
  name="code"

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
                    label="Salesman"
                    name="salesman_id"
                    rules={[
                      { required: true, message: 'Please select salesman!' }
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
                      {users.map(user => {
                        console.log('👤 Rendering user option:', user);
                        return (
                          <Option key={user.id} value={user.id}>
                            {user.code ? `${user.sales_code} - ${user.full_name}` : user.full_name}
                          </Option>
                        );
                      })}
                    </Select>
                  </Form.Item>

                  {/* Salesman Name (Auto-filled) */}
                  <Form.Item
                    label="Salesman Name"
                    name="salesman_name"
                  >
                    <Input 
                      placeholder="Auto-filled when selecting salesman"
                      style={{ 
                        borderRadius: '6px',
                        height: '40px',
                        fontSize: '14px'
                      }}
                      disabled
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

                  {/* Debug Info */}
                  {/* <div className="p-3 bg-gray-50 rounded-lg border border-gray-200 text-xs">
                    <p className="font-medium text-gray-700 mb-1">Debug Info:</p>
                    <p>Users loaded: {users.length}</p>
                    <p>Customers loaded: {customers.length}</p>
                    <p>Sub-customers loaded: {subCustomers.length}</p>
                    <p>Data loading: {dataLoading ? 'Yes' : 'No'}</p>
                    {users.length > 0 && <p>First user: {users[0]?.code} - {users[0]?.full_name}</p>}
                    {customers.length > 0 && <p>First customer: {customers[0]?.code} - {customers[0]?.name}</p>}
                    {subCustomers.length > 0 && <p>First sub-customer: {subCustomers[0]?.code} - {subCustomers[0]?.name}</p>}
                  </div> */}

                  {/* API Info Note */}
                  {/* <div className="p-3 bg-blue-50 rounded-lg border border-blue-200 text-xs">
                    <p className="font-medium text-blue-700 mb-1">📝 Field Availability Note:</p>
                    <p className="text-blue-600">• Some fields like phone_number and owner may not be available in API response</p>
                    <p className="text-blue-600">• Auto-fill will use "N/A" for missing fields</p>
                    <p className="text-blue-600">• You can manually edit these fields after selection</p>
                  </div> */}

                  {/* Enhanced Manual Test Section */}
                  {/* <div className="p-3 bg-red-50 rounded-lg border border-red-200 text-xs">
                    <p className="font-medium text-red-700 mb-2">Debug & Manual Test:</p>
                    <div className="flex gap-2 flex-wrap mb-2">
                      <Button 
                        size="small" 
                        onClick={async () => {
                          try {
                            console.log('Manual test: Fetching users...');
                            const res = await apiClient.get('/api/v1/users');
                            console.log('Manual users response:', res);
                            console.log('Setting users manually:', res.data.data);
                            setUsers(res.data.data || []);
                            message.success(`Users loaded: ${res.data.data?.length || 0} items`);
                          } catch (err) {
                            console.error('Manual users error:', err);
                            message.error(`Users API Error: ${message}`);
                          }
                        }}
                      >
                        Load Users Manually
                      </Button>
                      <Button 
                        size="small" 
                        onClick={async () => {
                          try {
                            console.log('Manual test: Fetching customers...');
                            const res = await apiClient.get('/api/v1/customers');
                            console.log('Manual customers response:', res);
                            console.log('Setting customers manually:', res.data.data);
                            setCustomers(res.data.data || []);
                            message.success(`Customers loaded: ${res.data.data?.length || 0} items`);
                          } catch (err) {
                            console.error('Manual customers error:', err);
                            message.error(`Customers API Error: ${message}`);
                          }
                        }}
                      >
                        Load Customers Manually
                      </Button>
                      <Button 
                        size="small" 
                        onClick={async () => {
                          try {
                            console.log('Manual test: Fetching sub-customers...');
                            const res = await apiClient.get('/api/v1/sub-customers');
                            console.log('Manual sub-customers response:', res);
                            console.log('Setting sub-customers manually:', res.data.data);
                            setSubCustomers(res.data.data || []);
                            message.success(`Sub-customers loaded: ${res.data.data?.length || 0} items`);
                          } catch (err) {
                            console.error('Manual sub-customers error:', err);
                            message.error(`Sub-customers API Error: ${message}`);
                          }
                        }}
                      >
                        Load Sub-customers Manually
                      </Button>
                    </div>
                    <div className="text-xs text-red-600">
                      Click buttons above to manually load data if automatic loading fails
                    </div>
                  </div> */}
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
                    Create Journey Plan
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

      {/* Add/Edit Stop Modal */}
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
        {customer.code ? `${customer.code} - ${customer.name}` : customer.name}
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
                disabled={isdisable}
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
        userName={createdPjpName}
        title="Permanent Journey Plan Created Successfully!"
        message="has been created successfully."
      />
    </div>
  );
}