'use client';

import { useState, useEffect } from 'react';
import { Form, Input, Button, TimePicker, Card, message, Row, Col, Spin } from 'antd';
import { LeftOutlined, SaveOutlined, ClockCircleOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter, useParams } from "next/navigation";
import dayjs from 'dayjs';

interface Shift {
  id: number;
  code: string;
  start_time: string;
  end_time: string;
  grace_in: string;
  grace_out: string;
  break_start: string;
  break_end: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

interface ShiftPayload {
  code: string;
  start_time: string;
  end_time: string;
  grace_in?: string;
  grace_out?: string;
  break_start?: string;
  break_end?: string;
}

interface ApiResponse<T> {
  code: number;
  status: string;
  message: string;
  data: T;
}

export default function EditShiftPage() {
  const router = useRouter();
  const params = useParams();
  const shiftId = params.id as string;
  
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [shiftData, setShiftData] = useState<Shift | null>(null);

  // Fetch shift data by ID
  useEffect(() => {
    const fetchShiftData = async () => {
      if (!shiftId) {
        message.error('Shift ID is required');
        router.push('/dashboard/shifts');
        return;
      }

      try {
        setInitialLoading(true);
        
        const response = await apiClient.get<ApiResponse<Shift>>(`/api/v1/shifts/${shiftId}`);
        
        if (response.data.data) {
          const shift = response.data.data;
          setShiftData(shift);
          
          // Pre-populate form with existing data
          form.setFieldsValue({
            code: shift.code,
            start_time: shift.start_time ? dayjs(shift.start_time, 'HH:mm:ss') : null,
            end_time: shift.end_time ? dayjs(shift.end_time, 'HH:mm:ss') : null,
            grace_in: shift.grace_in ? dayjs(shift.grace_in, 'HH:mm:ss') : null,
            grace_out: shift.grace_out ? dayjs(shift.grace_out, 'HH:mm:ss') : null,
            break_start: shift.break_start ? dayjs(shift.break_start, 'HH:mm:ss') : null,
            break_end: shift.break_end ? dayjs(shift.break_end, 'HH:mm:ss') : null,
          });
        } else {
          message.error('Shift not found');
          router.push('/dashboard/shifts');
        }
      } catch (error: any) {
        console.error('Error fetching shift data:', error);
        if (error.response?.status === 404) {
          message.error('Shift not found');
        } else {
          message.error('Failed to load shift data');
        }
        router.push('/dashboard/shifts');
      } finally {
        setInitialLoading(false);
      }
    };

    fetchShiftData();
  }, [shiftId, form, router]);

  const validateTimeRange = (values: any) => {
    const startTime = values.start_time;
    const endTime = values.end_time;
    const graceIn = values.grace_in;
    const graceOut = values.grace_out;
    const breakStart = values.break_start;
    const breakEnd = values.break_end;

    console.log('Validating times:', { startTime, endTime, graceIn, graceOut, breakStart, breakEnd });

    // Basic validation - start_time and end_time are required
    if (!startTime || !endTime) {
      message.error('Start time and end time are required');
      return false;
    }

    if (startTime.isSame(endTime)) {
      message.error('Start time and end time must be different');
      return false;
    }

    // Grace in validation: grace_in should be >= start_time (can clock in late up to this time)
    if (graceIn && startTime) {
      if (graceIn.isBefore(startTime)) {
        message.error('Grace in time should be same or after start time');
        return false;
      }
    }

    // Grace out validation: grace_out should be <= end_time (can clock out early from this time)
    if (graceOut && endTime) {
      if (graceOut.isAfter(endTime)) {
        message.error('Grace out time should be same or before end time');
        return false;
      }
    }

    // Break time validation - both must be present or both absent
    if ((breakStart && !breakEnd) || (!breakStart && breakEnd)) {
      message.error('Both break start and end times must be provided, or leave both empty');
      return false;
    }

    // If both break times are provided
    if (breakStart && breakEnd) {
      if (breakStart.isAfter(breakEnd) || breakStart.isSame(breakEnd)) {
        message.error('Break start time must be before break end time');
        return false;
      }
    }

    console.log('Time validation passed');
    return true;
  };

  const handleSubmit = async (values: any) => {
    console.log('Form submitted with values:', values);
    
    try {
      // Validate time ranges first
      if (!validateTimeRange(values)) {
        console.log('Time validation failed');
        return;
      }

      setLoading(true);

      const payload: ShiftPayload = {
        code: values.code.trim(),
        start_time: values.start_time.format('HH:mm:ss'),
        end_time: values.end_time.format('HH:mm:ss'),
      };

      // Add optional fields only if they have values
      if (values.grace_in) {
        payload.grace_in = values.grace_in.format('HH:mm:ss');
      }

      if (values.grace_out) {
        payload.grace_out = values.grace_out.format('HH:mm:ss');
      }

      if (values.break_start) {
        payload.break_start = values.break_start.format('HH:mm:ss');
      }

      if (values.break_end) {
        payload.break_end = values.break_end.format('HH:mm:ss');
      }

      console.log('Sending payload:', payload);

      const response = await apiClient.put(`/api/v1/shifts/${shiftId}`, payload);
      
      console.log('API Response:', response.data);
      message.success('Shift updated successfully!');
      router.push('/dashboard/shift-attendance/shift-master');
      
    } catch (error: any) {
      console.error('Error updating Shift:', error);
      console.error('Error response:', error.response?.data);
      
      // More detailed error handling
      if (error.response?.data?.message) {
        message.error(error.response.data.message);
      } else if (error.response?.data?.errors) {
        // Handle validation errors
        const errors = error.response.data.errors;
        Object.keys(errors).forEach(key => {
          message.error(`${key}: ${errors[key].join(', ')}`);
        });
      } else if (error.message) {
        message.error(error.message);
      } else {
        message.error('Failed to update shift. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return (
      <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
          <Navbar />
          <main className="flex-1 overflow-y-auto p-6 pt-23">
            <div className="flex items-center justify-center h-64">
              <Spin size="large" />
              <span className="ml-3 text-lg text-gray-600">Loading shift data...</span>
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
        
        {/* Main content */}
        <main className="flex-1 overflow-y-auto p-6 pt-23">
          {/* Header Section */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <Button 
                type="text" 
                icon={<LeftOutlined />}
                className="flex items-center text-gray-600 hover:text-gray-800"
                style={{ fontSize: '14px' }}
                onClick={() => router.push('/dashboard/shift-attendance/shift-master')}
              >
                Back
              </Button>
              <h1 className="text-2xl font-semibold text-gray-800">
                Edit Shift - {shiftData?.code}
              </h1>
            </div>
            {shiftData && (
              <div className="text-sm text-gray-500">
                Last updated: {new Date(shiftData.updated_at).toLocaleDateString()}
              </div>
            )}
          </div>

          {/* Form Card */}
          <Card className="bg-white rounded-xl shadow-sm border border-gray-200">
            <Form
              form={form}
              layout="vertical"
              onFinish={handleSubmit}
              onFinishFailed={(errorInfo) => {
                console.log('Form validation failed:', errorInfo);
                message.error('Please check all required fields');
              }}
              className="space-y-6"
            >
              {/* Shift Code */}
              <Row gutter={24}>
                <Col span={12}>
                  <Form.Item
                    label={<span className="text-gray-700 font-medium">Shift Code</span>}
                    name="code"
                    rules={[
                      { required: true, message: 'Please enter shift code!' },
                      { min: 2, message: 'Shift code must be at least 2 characters!' },
                      { max: 20, message: 'Shift code must not exceed 20 characters!' },
                      { 
                        pattern: /^[A-Za-z0-9_-]+$/, 
                        message: 'Shift code can only contain letters, numbers, underscore, and dash!' 
                      }
                    ]}
                  >
                    <Input
                      placeholder="e.g., MORNING1, NIGHT_SHIFT"
                      style={{ height: '40px' }}
                      maxLength={20}
                    />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <div className="text-sm text-gray-500 mt-8">
                    Shift ID: {shiftId}
                  </div>
                </Col>
              </Row>

              {/* Work Hours Section */}
              <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                <h3 className="text-lg font-medium text-gray-800 mb-4 flex items-center gap-2">
                  <ClockCircleOutlined className="text-blue-600" />
                  Work Hours
                </h3>
                <Row gutter={24}>
                  <Col span={12}>
                    <Form.Item
                      label={<span className="text-gray-700 font-medium">Start Time</span>}
                      name="start_time"
                      rules={[{ required: true, message: 'Please select start time!' }]}
                    >
                      <TimePicker
                        style={{ width: '100%', height: '40px' }}
                        format="HH:mm"
                        placeholder="Select start time"
                      />
                    </Form.Item>
                  </Col>
                  <Col span={12}>
                    <Form.Item
                      label={<span className="text-gray-700 font-medium">End Time</span>}
                      name="end_time"
                      rules={[{ required: true, message: 'Please select end time!' }]}
                    >
                      <TimePicker
                        style={{ width: '100%', height: '40px' }}
                        format="HH:mm"
                        placeholder="Select end time"
                      />
                    </Form.Item>
                  </Col>
                </Row>
              </div>

              {/* Grace Period Section */}
              <div className="border border-gray-200 rounded-lg p-4 bg-green-50">
                <h3 className="text-lg font-medium text-gray-800 mb-4 flex items-center gap-2">
                  <ClockCircleOutlined className="text-green-600" />
                  Grace Period (Optional)
                </h3>
                <Row gutter={24}>
                  <Col span={12}>
                    <Form.Item
                      label={<span className="text-gray-700 font-medium">Grace In Time</span>}
                      name="grace_in"
                      help="Latest time employees can clock in without being marked late (e.g., 08:15 for 08:00 start)"
                    >
                      <TimePicker
                        style={{ width: '100%', height: '40px' }}
                        format="HH:mm"
                        placeholder="Select grace in time"
                        allowClear
                      />
                    </Form.Item>
                  </Col>
                  <Col span={12}>
                    <Form.Item
                      label={<span className="text-gray-700 font-medium">Grace Out Time</span>}
                      name="grace_out"
                      help="Earliest time employees can clock out without penalty (e.g., 16:45 for 17:00 end)"
                    >
                      <TimePicker
                        style={{ width: '100%', height: '40px' }}
                        format="HH:mm"
                        placeholder="Select grace out time"
                        allowClear
                      />
                    </Form.Item>
                  </Col>
                </Row>
              </div>

              {/* Break Time Section */}
              <div className="border border-gray-200 rounded-lg p-4 bg-orange-50">
                <h3 className="text-lg font-medium text-gray-800 mb-4 flex items-center gap-2">
                  <ClockCircleOutlined className="text-orange-600" />
                  Break Time (Optional)
                </h3>
                <Row gutter={24}>
                  <Col span={12}>
                    <Form.Item
                      label={<span className="text-gray-700 font-medium">Break Start Time</span>}
                      name="break_start"
                      help="When the break period begins"
                    >
                      <TimePicker
                        style={{ width: '100%', height: '40px' }}
                        format="HH:mm"
                        placeholder="Select break start time"
                        allowClear
                      />
                    </Form.Item>
                  </Col>
                  <Col span={12}>
                    <Form.Item
                      label={<span className="text-gray-700 font-medium">Break End Time</span>}
                      name="break_end"
                      help="When the break period ends"
                    >
                      <TimePicker
                        style={{ width: '100%', height: '40px' }}
                        format="HH:mm"
                        placeholder="Select break end time"
                        allowClear
                      />
                    </Form.Item>
                  </Col>
                </Row>
              </div>

              {/* Submit Button */}
              <div className="flex justify-end space-x-4 pt-6 border-t border-gray-200">
                <Button
                  type="default"
                  onClick={() => router.push('/dashboard/shift-attendance/shift-master')}
                  style={{ height: '40px', minWidth: '100px' }}
                >
                  Cancel
                </Button>
                <Button
                  type="primary"
                  htmlType="submit"
                  loading={loading}
                  icon={<SaveOutlined />}
                  style={{ 
                    backgroundColor: '#10B981', 
                    borderColor: '#10B981',
                    height: '40px',
                    minWidth: '120px'
                  }}
                  className="hover:bg-green-600"
                >
                  Update Shift
                </Button>
              </div>
            </Form>
          </Card>

          {/* Footer */}
          <div className="mt-8 text-center text-sm text-gray-500">
            Copyright © 2025 Rama Putra Djaya. All Rights Reserved
          </div>
        </main>
      </div>
    </div>
  );
}