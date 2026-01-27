'use client';

import { useState, useEffect } from 'react';
import { Form, Input, Button, Select, Switch, DatePicker, Card, message } from 'antd';
import { LeftOutlined, SaveOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter } from "next/navigation";
import dayjs from 'dayjs';

const { Option } = Select;

interface User {
  id: number;
  code: string;
  username: string;
  full_name: string;
  email: string;
  phone: string;
  location: string;
  role: string;
}

interface ShiftSchedulePayload {
  user_id: number;
  shift_id: number;
  schedule_date: string;
  is_active: boolean;
}

interface ApiResponse<T> {
  code: number;
  status: string;
  message: string;
  data: T;
}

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

export default function AddShiftSchedulePage() {
  const router = useRouter();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [users, setUsers] = useState<User[]>([]);
  const [shifts, setShifts] = useState<Shift[]>([]);

  // Initial load - fetch users and shifts
  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        setInitialLoading(true);
        
        // Fetch users and shifts simultaneously
        const [usersRes, shiftsRes] = await Promise.all([
          apiClient.get<ApiResponse<User[]>>('/api/v1/users'),
          apiClient.get<ApiResponse<Shift[]>>('/api/v1/shifts')
        ]);

        if (usersRes.data.data) {
          setUsers(usersRes.data.data);
        }

        if (shiftsRes.data.data) {
          setShifts(shiftsRes.data.data);
        }

        // Set default values
        form.setFieldsValue({
          is_active: true, // Default to active
          schedule_date: dayjs() // Default to today
        });

      } catch (error) {
        console.error('Error fetching initial data:', error);
        message.error('Failed to load initial data');
      } finally {
        setInitialLoading(false);
      }
    };

    fetchInitialData();
  }, [form]);

  const handleSubmit = async (values: any) => {
    try {
      setLoading(true);

      const payload: ShiftSchedulePayload = {
        user_id: values.user_id,
        shift_id: values.shift_id,
        schedule_date: values.schedule_date ? values.schedule_date.format('YYYY-MM-DD') : dayjs().format('YYYY-MM-DD'),
        is_active: values.is_active || false
      };

      await apiClient.post('/api/v1/attendance/shift-schedules', payload);
      
      message.success('Shift Schedule created successfully!');
      router.push('/dashboard/attendance/shift-schedules');
      
    } catch (error: any) {
      console.error('Error creating Shift Schedule:', error);
      message.error(error.response?.data?.message || 'Failed to create Shift Schedule');
    } finally {
      setLoading(false);
    }
  };

  // Helper function to format shift display
  const formatShiftDisplay = (shift: Shift) => {
    return `${shift.code} (${shift.start_time.substring(0, 5)} - ${shift.end_time.substring(0, 5)})`;
  };

  if (initialLoading) {
    return (
      <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
          <Navbar />
          <main className="flex-1 overflow-y-auto p-6 pt-23">
            <div className="flex items-center justify-center h-64">
              <div className="text-lg text-gray-600">Loading...</div>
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
                onClick={() => router.push('/dashboard/shift-attendance/shift-schedule')}
              >
                Back
              </Button>
              <h1 className="text-2xl font-semibold text-gray-800">Add Shift Schedule</h1>
            </div>
          </div>

          {/* Form Card */}
          <Card className="bg-white rounded-xl shadow-sm border border-gray-200">
            <Form
              form={form}
              layout="vertical"
              onFinish={handleSubmit}
              className="space-y-6"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* User */}
                <Form.Item
                  label={<span className="text-gray-700 font-medium">User</span>}
                  name="user_id"
                  rules={[{ required: true, message: 'Please select a user!' }]}
                >
                  <Select
                    placeholder="Select User"
                    style={{ height: '40px' }}
                    showSearch
                    optionFilterProp="children"
                    filterOption={(input, option) =>
                      (option?.children as unknown as string)?.toLowerCase().includes(input.toLowerCase())
                    }
                  >
                    {users.map(user => (
                      <Option key={user.id} value={user.id}>
                        {user.full_name} - {user.code}
                      </Option>
                    ))}
                  </Select>
                </Form.Item>

                {/* Shift */}
                <Form.Item
                  label={<span className="text-gray-700 font-medium">Shift</span>}
                  name="shift_id"
                  rules={[{ required: true, message: 'Please select a shift!' }]}
                >
                  <Select
                    placeholder="Select Shift"
                    style={{ height: '40px' }}
                  >
                    {shifts.map(shift => (
                      <Option key={shift.id} value={shift.id}>
                        {formatShiftDisplay(shift)}
                      </Option>
                    ))}
                  </Select>
                </Form.Item>

                {/* Schedule Date */}
                <Form.Item
                  label={<span className="text-gray-700 font-medium">Schedule Date</span>}
                  name="schedule_date"
                  rules={[{ required: true, message: 'Please select schedule date!' }]}
                >
                  <DatePicker
                    style={{ width: '100%', height: '40px' }}
                    format="DD/MM/YYYY"
                    placeholder="Select date"
                    disabledDate={(current) => {
                      // Optionally disable past dates
                      // return current && current < dayjs().startOf('day');
                      return false; // Allow all dates for now
                    }}
                  />
                </Form.Item>

                {/* Active Status */}
                <Form.Item
                  label={<span className="text-gray-700 font-medium">Status</span>}
                  name="is_active"
                  valuePropName="checked"
                >
                  <div className="flex items-center">
                    <Switch 
                      checkedChildren="Active" 
                      unCheckedChildren="Inactive"
                    />
                    <span className="ml-3 text-sm text-gray-500">
                      Set whether this schedule is active
                    </span>
                  </div>
                </Form.Item>
              </div>

              {/* Submit Button */}
              <div className="flex justify-end space-x-4 pt-6 border-t border-gray-200">
                <Button
                  type="default"
                  onClick={() => router.push('/dashboard/shift-attendance/shift-schedule')}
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
                    backgroundColor: '#F97316', 
                    borderColor: '#F97316',
                    height: '40px',
                    minWidth: '140px'
                  }}
                  className="hover:bg-orange-600"
                >
                  Create Schedule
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