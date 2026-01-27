'use client';

import { useState } from 'react';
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

interface PJPStop {
  tempId?: string; // For local state management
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

interface CreatePJPData {
  pjp_name: string;
  branch: string;
  salesman_id: number; // Changed from string to number
  salesman_name: string;
  posting_date: string;
  pjp_type: string;
  pjp_stops: Omit<PJPStop, 'tempId'>[];
}

export default function AddPermanentJourneyPlanPage() {
  const router = useRouter();
  
  const [form] = Form.useForm();
  const [stopForm] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [createdPjpName, setCreatedPjpName] = useState('');
  const [stopModalVisible, setStopModalVisible] = useState(false);
  const [editingStopIndex, setEditingStopIndex] = useState<number | null>(null);
  const [pjpStops, setPjpStops] = useState<PJPStop[]>([]);

  const handleSubmit = async (values: any) => {
    if (pjpStops.length === 0) {
      message.error('Please add at least one customer stop');
      return;
    }

    setLoading(true);
    try {
      // Fix: Handle datetime conversion more carefully
      let postingDate = "";
      if (values.posting_date) {
        if (dayjs.isDayjs(values.posting_date)) {
          // If it's a dayjs object, convert to ISO string
          postingDate = values.posting_date.toISOString();
        } else if (typeof values.posting_date === 'string') {
          // If it's a string, parse it first then convert
          postingDate = dayjs(values.posting_date).toISOString();
        } else {
          // If it's a Date object, convert directly
          postingDate = new Date(values.posting_date).toISOString();
        }
      }

      // Convert salesman_id from string to number
      let salesmanId: number;
      if (typeof values.salesman_id === 'string') {
        // Try to extract number from string like "SLS00001" -> 1
        const match = values.salesman_id.match(/\d+/);
        if (match) {
          salesmanId = parseInt(match[0], 10);
        } else {
          // If no number found, try direct conversion
          salesmanId = parseInt(values.salesman_id, 10);
          if (isNaN(salesmanId)) {
            message.error('Invalid salesman ID format');
            return;
          }
        }
      } else {
        salesmanId = values.salesman_id;
      }

      const pjpData: CreatePJPData = {
        pjp_name: values.pjp_name,
        branch: values.branch || "",
        salesman_id: salesmanId,
        salesman_name: values.salesman_name,
        posting_date: postingDate,
        pjp_type: values.pjp_type,
        pjp_stops: pjpStops.map(stop => {
          const { tempId, ...stopData } = stop;
          return stopData;
        })
      };

      console.log('🚀 Creating PJP with corrected data:', JSON.stringify(pjpData, null, 2));
      console.log('📅 Original date value:', values.posting_date);
      console.log('📅 Converted date format:', postingDate);
      console.log('🔢 Salesman ID converted from', values.salesman_id, 'to', salesmanId);
      
      const response = await apiClient.post('/api/v1/permanent-journey-plans', pjpData);
      
      console.log('✅ Success Response:', response.data);
      
      if (response.data.status === 'success' || response.status === 201 || response.status === 200) {
        setCreatedPjpName(values.pjp_name);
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
        
        // Handle specific datetime parsing errors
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
    setStopModalVisible(true);
  };

  const handleEditStop = (index: number) => {
    const stop = pjpStops[index];
    setEditingStopIndex(index);
    stopForm.setFieldsValue(stop);
    setStopModalVisible(true);
  };

  const handleStopSubmit = (values: any) => {
    const newStop: PJPStop = {
      tempId: editingStopIndex !== null ? pjpStops[editingStopIndex].tempId : Date.now().toString(),
      pjp_stop_type: values.pjp_stop_type,
      customer_name: values.customer_name,
      sub_customer_name: values.sub_customer_name || '',
      customer_phone_number: values.customer_phone_number || '',
      sub_customer_phone_number: values.sub_customer_phone_number || '',
      customer_owner: values.customer_owner || '',
      sub_customer_owner: values.sub_customer_owner || '',
      customer_address: values.customer_address,
      sub_customer_address: values.sub_customer_address || '',
      remark: values.remark || '',
    };

    if (editingStopIndex !== null) {
      // Edit existing stop
      const updatedStops = [...pjpStops];
      updatedStops[editingStopIndex] = newStop;
      setPjpStops(updatedStops);
      message.success('Customer stop updated successfully');
    } else {
      // Add new stop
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
    router.push('/dashboard/permanent-journey-plans');
  };

  const handleSuccessModalOk = () => {
    setSuccessModalVisible(false);
    router.push('/dashboard/permanent-journey-plans');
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
                    name="branch"
                  >
                    <Input 
                      placeholder="e.g. Jakarta Branch"
                      style={{ 
                        borderRadius: '6px',
                        height: '40px',
                        fontSize: '14px'
                      }}
                    />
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
                      showTime
                      format="YYYY-MM-DD HH:mm:ss"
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
                    <Input 
                      placeholder="e.g. SLS00001 or 1"
                      style={{ 
                        borderRadius: '6px',
                        height: '40px',
                        fontSize: '14px'
                      }}
                    />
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
                      <strong>Tips:</strong> Make sure to add customer stops after filling the basic information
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
        width={700}
      >
        <Form
          form={stopForm}
          layout="vertical"
          onFinish={handleStopSubmit}
        >
          <div className="grid grid-cols-2 gap-4">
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

            <Form.Item
              label="Customer Name"
              name="customer_name"
              rules={[{ required: true, message: 'Please input customer name!' }]}
            >
              <Input placeholder="Customer name" />
            </Form.Item>

            <Form.Item
              label="Sub Customer Name"
              name="sub_customer_name"
            >
              <Input placeholder="Sub customer name" />
            </Form.Item>

            <Form.Item
              label="Customer Phone"
              name="customer_phone_number"
            >
              <Input placeholder="Customer phone number" />
            </Form.Item>

            <Form.Item
              label="Sub Customer Phone"
              name="sub_customer_phone_number"
            >
              <Input placeholder="Sub customer phone number" />
            </Form.Item>

            <Form.Item
              label="Customer Owner"
              name="customer_owner"
            >
              <Input placeholder="Customer owner" />
            </Form.Item>

            <Form.Item
              label="Sub Customer Owner"
              name="sub_customer_owner"
            >
              <Input placeholder="Sub customer owner" />
            </Form.Item>
          </div>

          <Form.Item
            label="Customer Address"
            name="customer_address"
            rules={[{ required: true, message: 'Please input customer address!' }]}
          >
            <TextArea rows={3} placeholder="Customer address" />
          </Form.Item>

          <Form.Item
            label="Sub Customer Address"
            name="sub_customer_address"
          >
            <TextArea rows={3} placeholder="Sub customer address" />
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