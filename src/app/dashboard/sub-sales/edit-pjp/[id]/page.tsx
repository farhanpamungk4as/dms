'use client';

import { useState, useEffect } from 'react';
import { Form, Button, Input, Select, Space, message, DatePicker, Table, Tag, Modal, Popconfirm } from 'antd';
import { LeftOutlined, UserOutlined, EnvironmentOutlined, CalendarOutlined, EditOutlined, DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import { useParams, useRouter } from 'next/navigation';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import SuccessModal from '@/app/components/dialog-box/dialog-box';
import dayjs from 'dayjs';

const { Option } = Select;
const { TextArea } = Input;

interface PJPStop {
  pjp_stop_type: string;
  id: number;
  permanent_journey_plan_id: number;
  customer_id: number;
  sub_customer_id?: number | null;
  customer_name: string;
  sub_customer_name: string;
  customer_phone_number: string;
  sub_customer_phone_number: string;
  customer_owner: string;
  sub_customer_owner: string;
  customer_address: string;
  sub_customer_address: string;
  last_visit: string;
  check_in_time: string;
  check_out_time: string;
  no_order_reason: string;
  remark: string;
  no_order: string;
  display_evidence: string;
}

interface PermanentJourneyPlan {
  id: number;
  pjp_name: string;
  branch: string;
  salesman_id: string | number; // Can be either string or number from API
  salesman_name: string;
  posting_date: string;
  pjp_type: string;
  pjp_stops: PJPStop[];
}

interface PJPResponse {
  code: number;
  data: PermanentJourneyPlan;
  message: string;
  status: string;
}

interface UpdatePJPData {
  pjp_name: string;
  branch: string;
  salesman_id: number; // Changed from string to number
  salesman_name: string;
  posting_date: string;
  pjp_type: string;
}

export default function EditPermanentJourneyPlanPage() {
  const params = useParams();
  const router = useRouter();
  const pjpId = params?.id as string;
  
  const [form] = Form.useForm();
  const [stopForm] = Form.useForm();
  const [pjp, setPjp] = useState<PermanentJourneyPlan | null>(null);
  const [loading, setLoading] = useState(false);
  const [pjpLoading, setPjpLoading] = useState(true);
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [updatedPjpName, setUpdatedPjpName] = useState('');
  const [stopModalVisible, setStopModalVisible] = useState(false);
  const [editingStop, setEditingStop] = useState<PJPStop | null>(null);
  const [stopLoading, setStopLoading] = useState(false);

  // Debug state
  useEffect(() => {
    console.log("🔍 Current PJP state:", pjp);
    console.log("🔍 PJP loading state:", pjpLoading);
  }, [pjp, pjpLoading]);

  // Fetch PJP data
  useEffect(() => {
    const fetchPJP = async () => {
      if (!pjpId) return;

      console.log(`Fetching PJP with ID: ${pjpId}`);
      
      try {
        const response = await apiClient.get<PJPResponse>(`/api/v1/permanent-journey-plans/${pjpId}`);
        console.log('PJP Response:', response.data);
        
        const pjpData = response.data.data;
        if (pjpData) {
          setPjp(pjpData);
          
          // Set form values
          form.setFieldsValue({
            pjp_name: pjpData.pjp_name,
            branch: pjpData.branch,
            salesman_id: pjpData.salesman_id.toString(), // Ensure it's string for form display
            salesman_name: pjpData.salesman_name,
            posting_date: pjpData.posting_date ? dayjs(pjpData.posting_date) : null,
            pjp_type: pjpData.pjp_type,
          });
        }
      } catch (error) {
        console.error("Error fetching PJP:", error);
        message.error('Failed to load permanent journey plan data');
      } finally {
        setPjpLoading(false);
      }
    };

    fetchPJP();
  }, [pjpId, form]);

  const handleSubmit = async (values: any) => {
  setLoading(true);
  try {
    // Fix: Use ISO 8601 format with timezone as backend expects
    const postingDate = values.posting_date ? 
      values.posting_date.toISOString() : // Full ISO: 2024-08-14T12:00:01.000Z
      "";
    
    // Alternative formats if toISOString() doesn't work:
    // values.posting_date.format('YYYY-MM-DDTHH:mm:ssZ') // With offset: 2024-08-14T12:00:01+07:00
    // values.posting_date.utc().format('YYYY-MM-DDTHH:mm:ss') + 'Z' // UTC: 2024-08-14T05:00:01Z

    // IMPORTANT: Check what format backend expects for salesman_id
    // Option 1: If backend expects numeric ID
    let salesmanId: number;
    if (typeof values.salesman_id === 'string') {
      // Extract number from "SLS00001" -> 1
      const match = values.salesman_id.match(/\d+/);
      if (match) {
        // Remove leading zeros: "00001" -> "1" -> 1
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
    
    // Option 2: If backend expects string format, comment above and use:
    // const salesmanId = values.salesman_id; // Keep as "SLS00001"

    // OPTION 1: Complete payload with all fields (RECOMMENDED to prevent data loss)
    const completePayload = {
      // Include ID (might be required by some backends)
      id: parseInt(pjpId),
      
      // Basic PJP Information
      pjp_name: values.pjp_name || pjp?.pjp_name,
      branch: values.branch || pjp?.branch || "",
      salesman_id: salesmanId, // Already converted to number
      salesman_name: values.salesman_name || pjp?.salesman_name,
      posting_date: postingDate,
      pjp_type: values.pjp_type || pjp?.pjp_type,
      
      // CRITICAL: Include pjp_stops to prevent loss
      pjp_stops: pjp?.pjp_stops?.map(stop => ({
        // Include all stop fields
        pjp_stop_type: stop.pjp_stop_type,
        id: stop.id,
        permanent_journey_plan_id: stop.permanent_journey_plan_id,
        customer_id: stop.customer_id,
        sub_customer_id: stop.sub_customer_id,
        customer_name: stop.customer_name,
        sub_customer_name: stop.sub_customer_name || "",
        customer_phone_number: stop.customer_phone_number || "",
        sub_customer_phone_number: stop.sub_customer_phone_number || "",
        customer_owner: stop.customer_owner || "",
        sub_customer_owner: stop.sub_customer_owner || "",
        customer_address: stop.customer_address,
        sub_customer_address: stop.sub_customer_address || "",
        last_visit: stop.last_visit,
        check_in_time: stop.check_in_time || "",
        check_out_time: stop.check_out_time || "",
        no_order_reason: stop.no_order_reason || "",
        remark: stop.remark || "",
        no_order: stop.no_order || "",
        display_evidence: stop.display_evidence || ""
      })) || []
    };
    
    // OPTION 2: Minimal payload (use if backend doesn't accept pjp_stops)
    const minimalPayload = {
      pjp_name: values.pjp_name,
      branch: values.branch || "",
      salesman_id: salesmanId,
      salesman_name: values.salesman_name,
      posting_date: postingDate,
      pjp_type: values.pjp_type,
    };
    
    // OPTION 3: Without ID field (use if backend rejects ID in payload)
    const noIdPayload = {
      pjp_name: values.pjp_name || pjp?.pjp_name,
      branch: values.branch || pjp?.branch || "",
      salesman_id: salesmanId,
      salesman_name: values.salesman_name || pjp?.salesman_name,
      posting_date: postingDate,
      pjp_type: values.pjp_type || pjp?.pjp_type,
      pjp_stops: pjp?.pjp_stops || []
    };
    
    // Choose which payload to use based on your backend requirements
    // Change this to use different payload options
    const pjpData = completePayload; // <-- CHANGE THIS LINE to switch payload type

    // Debug: Log complete data structure
    console.log('🔍 Current PJP data:', {
      id: pjp?.id,
      stops_count: pjp?.pjp_stops?.length || 0,
      first_stop: pjp?.pjp_stops?.[0]
    });
    
    console.log('🚀 Sending complete PJP data:', JSON.stringify(pjpData, null, 2));
    console.log('📊 Payload details:');
    console.log('   - Total fields:', Object.keys(pjpData).length);
    console.log('   - PJP stops included:', pjpData.pjp_stops.length);
    console.log('   - Payload size:', JSON.stringify(pjpData).length, 'bytes');
    
    const response = await apiClient.put(`/api/v1/permanent-journey-plans/${pjpId}`, pjpData);
    
    console.log('✅ Success Response:', response.data);
    
    if (response.data.status === 'success' || response.status === 200) {
      setUpdatedPjpName(values.pjp_name);
      setSuccessModalVisible(true);
      message.success('Permanent Journey Plan updated successfully!');
      
      // Refresh data after successful update
      const updatedPjpResponse = await apiClient.get<PJPResponse>(`/api/v1/permanent-journey-plans/${pjpId}`);
      setPjp(updatedPjpResponse.data.data);
    } else {
      message.error(response.data.message || 'Failed to update permanent journey plan');
    }
  } catch (error: any) {
    console.error("❌ Error updating PJP:", error);
    
    // Log detailed error information
    if (error.response) {
      console.error('📊 Error Status:', error.response.status);
      console.error('📋 Error Data:', error.response.data);
      console.error('📝 Error Headers:', error.response.headers);
      
      const errorData = error.response.data;
      
      // Try to extract meaningful error messages
      let errorMessage = 'Failed to update permanent journey plan';
      
      if (typeof errorData === 'string') {
        errorMessage = errorData;
      } else if (errorData?.error) {
        errorMessage = `Update failed: ${errorData.error}`;
      } else if (errorData?.message) {
        errorMessage = `Error: ${errorData.message}`;
      } else if (errorData?.errors) {
        // Handle validation errors
        if (Array.isArray(errorData.errors)) {
          errorMessage = `Validation errors: ${errorData.errors.join(', ')}`;
        } else if (typeof errorData.errors === 'object') {
          const errorList = Object.entries(errorData.errors).map(([field, msg]) => `${field}: ${msg}`);
          errorMessage = `Validation errors: ${errorList.join(', ')}`;
        } else {
          errorMessage = `Validation errors: ${JSON.stringify(errorData.errors)}`;
        }
      }
      
      message.error(errorMessage);
      
    } else if (error.request) {
      console.error('📡 Request Error:', error.request);
      message.error('Network error: No response from server');
    } else {
      console.error('⚙️ Setup Error:', error.message);
      message.error('Request setup error');
    }
  } finally {
    setLoading(false);
  }
};

  const handleEditStop = (stop: PJPStop) => {
    setEditingStop(stop);
    stopForm.setFieldsValue({
      pjp_stop_type: stop.pjp_stop_type,
      customer_name: stop.customer_name,
      sub_customer_name: stop.sub_customer_name,
      customer_phone_number: stop.customer_phone_number,
      sub_customer_phone_number: stop.sub_customer_phone_number,
      customer_owner: stop.customer_owner,
      sub_customer_owner: stop.sub_customer_owner,
      customer_address: stop.customer_address,
      sub_customer_address: stop.sub_customer_address,
      remark: stop.remark,
    });
    setStopModalVisible(true);
  };

  const handleStopSubmit = async (values: any) => {
    if (!editingStop) return;

    setStopLoading(true);
    try {
      const stopData = {
        ...values,
        customer_id: editingStop.customer_id,
        sub_customer_id: editingStop.sub_customer_id,
      };

      console.log('Updating stop with data:', stopData);
      
      // API endpoint untuk update stop - sesuaikan dengan API Anda
      const response = await apiClient.put(`/api/v1/pjp-stops/${editingStop.id}`, stopData);
      
      if (response.data.status === 'success') {
        message.success('Customer stop updated successfully');
        setStopModalVisible(false);
        // Refresh data
        const pjpResponse = await apiClient.get<PJPResponse>(`/api/v1/permanent-journey-plans/${pjpId}`);
        setPjp(pjpResponse.data.data);
      } else {
        message.error('Failed to update customer stop');
      }
    } catch (error: any) {
      console.error("Error updating stop:", error);
      message.error('Failed to update customer stop');
    } finally {
      setStopLoading(false);
    }
  };

  const handleDeleteStop = async (stopId: number) => {
    try {
      // API endpoint untuk delete stop - sesuaikan dengan API Anda
      const response = await apiClient.delete(`/api/v1/pjp-stops/${stopId}`);
      
      if (response.data.status === 'success') {
        message.success('Customer stop deleted successfully');
        // Refresh data
        const pjpResponse = await apiClient.get<PJPResponse>(`/api/v1/permanent-journey-plans/${pjpId}`);
        setPjp(pjpResponse.data.data);
      } else {
        message.error('Failed to delete customer stop');
      }
    } catch (error: any) {
      console.error("Error deleting stop:", error);
      message.error('Failed to delete customer stop');
    }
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
      title: 'LAST VISIT',
      dataIndex: 'last_visit',
      key: 'last_visit',
      width: 150,
      render: (date: string) => date ? dayjs(date).format('DD/MM/YYYY HH:mm') : '-',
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
      render: (_: any, record: PJPStop) => (
        <Space>
          <Button 
            type="primary" 
            size="small" 
            icon={<EditOutlined />}
            onClick={() => handleEditStop(record)}
          >
            Edit
          </Button>
          <Popconfirm
            title="Are you sure to delete this stop?"
            onConfirm={() => handleDeleteStop(record.id)}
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

  if (pjpLoading) {
    return (
      <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
          <Navbar />
          <main className="flex-1 overflow-y-auto p-6 pt-23">
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                <p className="mt-4 text-gray-600">Loading permanent journey plan data...</p>
              </div>
            </div>
          </main>
        </div>
      </div>
    );
  }

  if (!pjp) {
    return (
      <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
          <Navbar />
          <main className="flex-1 overflow-y-auto p-6 pt-23">
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <h3 className="text-lg font-medium text-gray-800 mb-2">Permanent Journey Plan not found</h3>
                <p className="text-gray-600 mb-4">PJP ID: {pjpId}</p>
                <Button onClick={handleBack}>Back to PJP List</Button>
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
              <h1 className="text-2xl font-semibold text-gray-800 mb-2">Edit Permanent Journey Plan</h1>
              <p className="text-gray-600">Update information for {pjp?.pjp_name || 'Loading...'}</p>
              <div className="mt-2 text-sm text-gray-500">
                PJP ID: {pjp?.id || 'Loading...'}
              </div>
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
                  
                  {/* PJP Name - DISABLED */}
                  <Form.Item
                    label="PJP Name"
                    name="pjp_name"
                  >
                    <Input 
                      disabled
                      style={{ 
                        borderRadius: '6px',
                        height: '40px',
                        fontSize: '14px',
                        backgroundColor: '#f5f5f5'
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
                  
                  {/* Salesman ID - DISABLED */}
                  <Form.Item
                    label="Salesman ID"
                    name="salesman_id"
                  >
                    <Input 
                      disabled
                      style={{ 
                        borderRadius: '6px',
                        height: '40px',
                        fontSize: '14px',
                        backgroundColor: '#f5f5f5'
                      }}
                    />
                  </Form.Item>
                  
                  <div className="text-xs text-gray-500 -mt-3 mb-3">
                    Note: ID will be converted to numeric format for server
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
                      <p>Total Stops: {pjp.pjp_stops?.length || 0}</p>
                      <p>Customer Stops: {pjp.pjp_stops?.filter(stop => stop.pjp_stop_type === 'Customer').length || 0}</p>
                      <p>Sub-Customer Stops: {pjp.pjp_stops?.filter(stop => stop.pjp_stop_type === 'Sub-Customer').length || 0}</p>
                    </div>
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
                    onClick={() => {
                      // Navigate to add stop page or open add modal
                      message.info('Add stop functionality to be implemented');
                    }}
                  >
                    Add Stop
                  </Button>
                </div>
                
                <div className="bg-gray-50 rounded-lg p-4">
                  <Table
                    columns={columns}
                    dataSource={pjp.pjp_stops || []}
                    rowKey="id"
                    pagination={false}
                    scroll={{ x: 1400 }}
                    size="small"
                    className="bg-white rounded-lg"
                  />
                  
                  {(!pjp.pjp_stops || pjp.pjp_stops.length === 0) && (
                    <div className="text-center py-8 text-gray-500">
                      <EnvironmentOutlined className="text-4xl mb-2" />
                      <p>No customer stops found for this journey plan</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Debug Section - Remove in production */}
              <div className="mb-8 p-4 bg-gray-100 rounded-lg">
                <h4 className="text-sm font-medium text-gray-700 mb-2">🔧 Debug Information</h4>
                <div className="space-y-2 text-xs text-gray-600">
                  <p><strong>PJP ID:</strong> {pjpId}</p>
                  <p><strong>Current PJP Name:</strong> {pjp?.pjp_name}</p>
                  <p><strong>Current Salesman ID:</strong> {pjp?.salesman_id}</p>
                  <Space>
                    <Button 
                      size="small" 
                      onClick={() => {
                        const currentValues = form.getFieldsValue();
                        console.log('🔍 Current Form Values:', currentValues);
                        console.log('🔍 Current PJP State:', pjp);
                        message.info('Check console for current form data');
                      }}
                    >
                      Log Form Data
                    </Button>
                  </Space>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex justify-between pt-6 border-t">
                <Button 
                  danger
                  onClick={() => {
                    if (window.confirm('Are you sure you want to delete this permanent journey plan?')) {
                      message.info('Delete functionality to be implemented');
                    }
                  }}
                  style={{ 
                    borderRadius: '6px',
                    paddingLeft: '24px',
                    paddingRight: '24px'
                  }}
                >
                  Delete PJP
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

      {/* Edit Stop Modal */}
      <Modal
        title="Edit Customer Stop"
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
            <Button type="primary" htmlType="submit" loading={stopLoading}>
              Update Stop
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