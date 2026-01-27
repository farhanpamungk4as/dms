'use client';

import { useState, useEffect } from 'react';
import { Form, Button, Input, Space, message, Spin, DatePicker, Select } from 'antd';
import { LeftOutlined, FileTextOutlined, ClockCircleOutlined } from '@ant-design/icons';
import { useParams, useRouter } from 'next/navigation';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import SuccessModal from '@/app/components/dialog-box/dialog-box';
import dayjs from 'dayjs';

const { TextArea } = Input;
const { Option } = Select;

interface PermanentJourneyPlan {
  id: number;
  code: string;
  branch: string;
  salesman_id: number;
  posting_date: string;
  pjp_type: string;
}

interface PermanentJourneyPlanStop {
  id: number;
  permanent_journey_plan_id: number;
  pjp_stop_type: string;
  customer_id: number;
  sub_customer_id: number | null;
  customer_name: string;
  sub_customer_name: string;
  address: string;
  territory: string;
  area: string;
}

interface Call {
  id: number;
  permanent_journey_plan_id: number;
  permanent_journey_plan_stop_id: number;
  last_visit: string;
  check_in_time: string;
  check_out_time: string;
  no_order_reason: string;
  remark: string;
  no_order: string;
  created_at: string;
  created_by: number;
  updated_at: string;
  updated_by: number;
  permanent_journey_plan: PermanentJourneyPlan;
  permanent_journey_plan_stop: PermanentJourneyPlanStop;
}

interface CallResponse {
  code: number;
  status: string;
  message: string;
  data: Call;
}

interface UpdateCallData {
  last_visit: string;
  check_out_time: string;
  no_order_reason: string;
  remark: string;
  no_order: string;
}

export default function EditPJPCallPage() {
  const params = useParams();
  const router = useRouter();
  const callId = params?.id as string;
  
  const [form] = Form.useForm();
  const [call, setCall] = useState<Call | null>(null);
  const [loading, setLoading] = useState(false);
  const [callLoading, setCallLoading] = useState(true);
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [updatedCallInfo, setUpdatedCallInfo] = useState('');

  // Debug state call setiap kali berubah
  useEffect(() => {
    console.log("🔍 Current call state:", call);
    console.log("🔍 Call loading state:", callLoading);
  }, [call, callLoading]);

  // Fetch call data
  useEffect(() => {
    const fetchCall = async () => {
      if (!callId) return;

      console.log(`Fetching call with ID: ${callId}`)
      
      try {
        const response = await apiClient.get<CallResponse>(`/api/v1/pjp-calls/${callId}`);
        console.log(`Response:`, response.data);
        
        const callData = response.data.data;
        if (callData) {
          console.log(`Call data:`, callData);
          setCall(callData);

          // Set form values
          form.setFieldsValue({
            last_visit: callData.last_visit ? dayjs(callData.last_visit) : null,
            check_out_time: callData.check_out_time ? dayjs(callData.check_out_time) : null,
            no_order_reason: callData.no_order_reason,
            remark: callData.remark,
            no_order: callData.no_order,
          });
        }
      } catch (error) {
        console.error("Error fetching call:", error);
        message.error('Failed to load call data');
      } finally {
        setCallLoading(false);
      }
    };

    fetchCall();
  }, [callId, form]);

  const handleSubmit = async (values: any) => {
    setLoading(true);
    try {
      // Prepare data
      const callData: UpdateCallData = {
        last_visit: values.last_visit ? values.last_visit.toISOString() : '',
        check_out_time: values.check_out_time ? values.check_out_time.toISOString() : '',
        no_order_reason: values.no_order_reason || '',
        remark: values.remark || '',
        no_order: values.no_order || '',
      };

      console.log('Updating call with data:', callData);
      
      const response = await apiClient.put(`/api/v1/pjp-calls/${callId}`, callData);
      
      console.log('Response:', response.data);
      
      if (response.data.status === 'success') {
        setUpdatedCallInfo(call?.permanent_journey_plan_stop?.customer_name || 'Call');
        setSuccessModalVisible(true);
      } else {
        message.error(response.data.message || 'Failed to update call');
      }
    } catch (error: any) {
      console.error("Error updating call:", error);
      
      // Display backend error message
      if (error.response?.data) {
        const errorData = error.response.data;
        if (errorData.error) {
          message.error(`Update failed: ${errorData.error}`);
        } else if (errorData.message) {
          message.error(`Error: ${errorData.message}`);
        } else {
          message.error('Failed to update call');
        }
      } else {
        message.error('Network error or server unavailable');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    try {
      setLoading(true);
      const response = await apiClient.delete(`/api/v1/pjp-calls/${callId}`);
      
      if (response.data.status === 'success') {
        message.success('Call deleted successfully');
        router.push('/dashboard/pjp-calls');
      } else {
        message.error(response.data.message || 'Failed to delete call');
      }
    } catch (error: any) {
      console.error("Error deleting call:", error);
      
      if (error.response?.data) {
        const errorData = error.response.data;
        if (errorData.error) {
          message.error(`Delete failed: ${errorData.error}`);
        } else if (errorData.message) {
          message.error(`Error: ${errorData.message}`);
        } else {
          message.error('Failed to delete call');
        }
      } else {
        message.error('Network error or server unavailable');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    router.push('/dashboard/pjp-calls');
  };

  const handleSuccessModalOk = () => {
    setSuccessModalVisible(false);
    router.push('/dashboard/pjp-calls');
  };

  const getCallStatus = (call: Call) => {
    if (call.check_in_time && call.check_out_time) {
      return { status: 'Completed', color: 'text-green-600' };
    } else if (call.check_in_time && !call.check_out_time) {
      return { status: 'In Progress', color: 'text-blue-600' };
    } else {
      return { status: 'Pending', color: 'text-yellow-600' };
    }
  };

  if (callLoading) {
    return (
      <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
          <Navbar />
          <main className="flex-1 overflow-y-auto p-6 pt-23">
            <div className="flex items-center justify-center h-full">
              <Spin size="large" tip="Loading call data..." />
            </div>
          </main>
        </div>
      </div>
    );
  }

  if (!call) {
    return (
      <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
          <Navbar />
          <main className="flex-1 overflow-y-auto p-6 pt-23">
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <h3 className="text-lg font-medium text-gray-800 mb-2">Call not found</h3>
                <p className="text-gray-600 mb-4">Call ID: {callId}</p>
                <p className="text-sm text-gray-500 mb-4">Please check the console for debugging information</p>
                <Button onClick={handleBack}>Back to PJP Calls</Button>
              </div>
            </div>
          </main>
        </div>
      </div>
    );
  }

  const callStatus = getCallStatus(call);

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
              <h1 className="text-2xl font-semibold text-gray-800 mb-2">Edit PJP Call</h1>
              <p className="text-gray-600">Update call information for {call?.permanent_journey_plan_stop?.customer_name || 'Customer'}</p>
              <div className="mt-2 text-sm text-gray-500">
                PJP Code: {call?.permanent_journey_plan?.code} | Call ID: {call?.id}
              </div>
            </div>

            {/* Form Container */}
            <Form
              form={form}
              layout="vertical"
              onFinish={handleSubmit}
            >
              <div className="grid grid-cols-2 gap-8">
                {/* Kolom Kiri - Call Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium text-gray-800 mb-4 border-b pb-2">
                    <ClockCircleOutlined className="mr-2" />
                    Call Information
                  </h3>
                  
                  {/* Last Visit */}
                  <Form.Item
                    label="Last Visit Date"
                    name="last_visit"
                    rules={[
                      { required: true, message: 'Please select last visit date!' }
                    ]}
                  >
                    <DatePicker 
                      showTime
                      format="YYYY-MM-DD HH:mm:ss"
                      placeholder="Select last visit date and time"
                      style={{ 
                        borderRadius: '6px',
                        height: '40px',
                        width: '100%',
                        fontSize: '14px'
                      }}
                    />
                  </Form.Item>

                  {/* Check Out Time */}
                  <Form.Item
                    label="Check Out Time"
                    name="check_out_time"
                    rules={[
                      { required: true, message: 'Please select check out time!' }
                    ]}
                  >
                    <DatePicker 
                      showTime
                      format="YYYY-MM-DD HH:mm:ss"
                      placeholder="Select check out time"
                      style={{ 
                        borderRadius: '6px',
                        height: '40px',
                        width: '100%',
                        fontSize: '14px'
                      }}
                    />
                  </Form.Item>

                  {/* No Order */}
                  <Form.Item
                    label="No Order"
                    name="no_order"
                  >
                    <Select
                      placeholder="Select if no order"
                      allowClear
                      style={{ 
                        borderRadius: '6px',
                        height: '40px',
                        fontSize: '14px'
                      }}
                    >
                      <Option value="Yes">Yes</Option>
                      <Option value="No">No</Option>
                    </Select>
                  </Form.Item>
                </div>

                {/* Kolom Kanan - Additional Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium text-gray-800 mb-4 border-b pb-2">
                    <FileTextOutlined className="mr-2" />
                    Additional Information
                  </h3>

                  {/* No Order Reason */}
                  <Form.Item
                    label="No Order Reason"
                    name="no_order_reason"
                    rules={[
                      { max: 255, message: 'No order reason cannot exceed 255 characters!' }
                    ]}
                  >
                    <Input 
                      placeholder="e.g. Customer placed order, Stock unavailable"
                      style={{ 
                        borderRadius: '6px',
                        height: '40px',
                        fontSize: '14px'
                      }}
                    />
                  </Form.Item>

                  {/* Remark */}
                  <Form.Item
                    label="Remark"
                    name="remark"
                    rules={[
                      { max: 500, message: 'Remark cannot exceed 500 characters!' }
                    ]}
                  >
                    <TextArea 
                      placeholder="e.g. Successful visit, Customer interested in new products"
                      rows={4}
                      showCount
                      maxLength={500}
                      style={{ 
                        borderRadius: '6px',
                        fontSize: '14px'
                      }}
                    />
                  </Form.Item>

                  {/* Call Info */}
                  {call && (
                    <div className="p-4 bg-gray-50 rounded-lg">
                      <h4 className="text-sm font-medium text-gray-700 mb-2">Call Information</h4>
                      <div className="space-y-1 text-xs text-gray-600">
                        <p>Customer: {call.permanent_journey_plan_stop?.customer_name}</p>
                        <p>Address: {call.permanent_journey_plan_stop?.address || '-'}</p>
                        <p>Territory: {call.permanent_journey_plan_stop?.territory || '-'}</p>
                        <p>PJP Type: {call.permanent_journey_plan?.pjp_type}</p>
                        <p>Check In: {call.check_in_time ? new Date(call.check_in_time).toLocaleString('id-ID') : 'Not checked in'}</p>
                        <p>Status: <span className={`font-medium ${callStatus.color}`}>
                          {callStatus.status}
                        </span></p>
                        <p>Created: {new Date(call.created_at).toLocaleDateString('id-ID', { 
                          year: 'numeric', 
                          month: 'long', 
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}</p>
                        <p>Created by User ID: {call.created_by}</p>
                        {call.updated_at && (
                          <>
                            <p>Last Updated: {new Date(call.updated_at).toLocaleDateString('id-ID', { 
                              year: 'numeric', 
                              month: 'long', 
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}</p>
                            <p>Updated by User ID: {call.updated_by}</p>
                          </>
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
                    if (window.confirm('Are you sure you want to delete this call? This action cannot be undone.')) {
                      handleDelete();
                    }
                  }}
                  loading={loading}
                  style={{ 
                    borderRadius: '6px',
                    paddingLeft: '24px',
                    paddingRight: '24px'
                  }}
                >
                  Delete Call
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
                    Update Call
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
        userName={updatedCallInfo}
        title="Call Updated Successfully!"
        message="has been updated successfully."
      />
    </div>
  );
}