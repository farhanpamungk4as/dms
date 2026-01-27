'use client';

import { useState, useEffect } from 'react';
import { Form, Input, Button, Select, Switch, TimePicker, Card, message } from 'antd';
import { LeftOutlined, SaveOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter, useParams } from "next/navigation";
import dayjs from 'dayjs';

const { Option } = Select;

interface Customer {
  id: number;
  code: string;
  name: string;
}

interface User {
  id: number;
  code: string;
  sales_code: string;
  employee_code: string;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  phone: string;
  location: string;
  role: string;
}

interface PJPMaster {
  id: number;
  salesman_id: number;
  customer_id: number;
  day_of_week: number;
  week_cycle: string;
  sequence: number;
  preferred_time: string;
  active: boolean;
}

interface PJPMasterPayload {
  salesman_id: number;
  customer_id: number;
  day_of_week: number;
  week_cycle: string;
  sequence: number;
  preferred_time: string;
  active: boolean;
}

interface ApiResponse<T> {
  code: number;
  status: string;
  message: string;
  data: T;
}

export default function EditPJPMasterPage() {
  const router = useRouter();
  const params = useParams();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [customerLoading, setCustomerLoading] = useState(false);
  const [customerSearched, setCustomerSearched] = useState(false);

  const dayOfWeekOptions = [
    { value: 1, label: 'Monday' },
    { value: 2, label: 'Tuesday' },
    { value: 3, label: 'Wednesday' },
    { value: 4, label: 'Thursday' },
    { value: 5, label: 'Friday' },
    { value: 6, label: 'Saturday' },
    { value: 7, label: 'Sunday' }
  ];

  const weekCycleOptions = [
    { value: 'ganjil', label: 'Ganjil' },
    { value: 'genap', label: 'Genap' }
  ];

  useEffect(() => {
    const fetchData = async () => {
      try {
        setInitialLoading(true);
        
        // Fetch customers, users, and current PJP Master data
        const [usersRes, pjpMasterRes] = await Promise.all([
          apiClient.get<ApiResponse<User[]>>('/api/v1/users'),
          apiClient.get<ApiResponse<PJPMaster>>(`/api/v1/pjp-masters/${params.id}`)
        ]);

        if (usersRes.data.data) {
          setUsers(usersRes.data.data);
        }

        if (pjpMasterRes.data.data) {
          const pjpData = pjpMasterRes.data.data;
          form.setFieldsValue({
            salesman_id: pjpData.salesman_id,
            customer_id: pjpData.customer_id,
            day_of_week: pjpData.day_of_week,
            week_cycle: pjpData.week_cycle,
            sequence: pjpData.sequence,
            preferred_time: pjpData.preferred_time ? dayjs(pjpData.preferred_time, 'HH:mm:ss') : null,
            active: pjpData.active
          });
        }

      } catch (error) {
        console.error('Error fetching data:', error);
        message.error('Failed to load data');
      } finally {
        setInitialLoading(false);
      }
    };

    if (params.id) {
      fetchData();
    }
  }, [params.id, form]);

  const handleSubmit = async (values: any) => {
    try {
      setLoading(true);

      const payload: PJPMasterPayload = {
        salesman_id: values.salesman_id,
        customer_id: values.customer_id,
        day_of_week: values.day_of_week,
        week_cycle: values.week_cycle,
        sequence: values.sequence,
        preferred_time: values.preferred_time ? values.preferred_time.format('HH:mm:ss') : '00:00:00',
        active: values.active || false
      };

      await apiClient.put(`/api/v1/pjp-masters/${params.id}`, payload);
      
      message.success('PJP Master updated successfully!');
      router.push('/dashboard/pjp-masters'); // Adjust path as needed
      
    } catch (error: any) {
      console.error('Error updating PJP Master:', error);
      message.error(error.response?.data?.message || 'Failed to update PJP Master');
    } finally {
      setLoading(false);
    }
  };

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
                onClick={() => router.push('/dashboard/pjp-masters')}
              >
                Back
              </Button>
              <h1 className="text-2xl font-semibold text-gray-800">Edit PJP Master</h1>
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
                {/* Salesman */}
                <Form.Item
                  label={<span className="text-gray-700 font-medium">Salesman</span>}
                  name="salesman_id"
                  rules={[{ required: true, message: 'Please select a salesman!' }]}
                >
                  <Select
                    placeholder="Select Salesman"
                    style={{ height: '40px' }}
                    showSearch
                    optionFilterProp="children"
                    filterOption={(input, option) =>
                      (option?.children as unknown as string)?.toLowerCase().includes(input.toLowerCase())
                    }
                  >
                    {users.map(user => (
                      <Option key={user.id} value={user.id}>
                        {user.full_name} - {user.sales_code}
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
                    filterOption={false} // Disable client-side filtering since we're doing server-side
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

                {/* Day of Week */}
                <Form.Item
                  label={<span className="text-gray-700 font-medium">Day of Week</span>}
                  name="day_of_week"
                  rules={[{ required: true, message: 'Please select day of week!' }]}
                >
                  <Select
                    placeholder="Select Day"
                    style={{ height: '40px' }}
                  >
                    {dayOfWeekOptions.map(day => (
                      <Option key={day.value} value={day.value}>
                        {day.label}
                      </Option>
                    ))}
                  </Select>
                </Form.Item>

                {/* Week Cycle */}
                <Form.Item
                  label={<span className="text-gray-700 font-medium">Week Cycle</span>}
                  name="week_cycle"
                  rules={[{ required: true, message: 'Please select week cycle!' }]}
                >
                  <Select
                    placeholder="Select Week Cycle"
                    style={{ height: '40px' }}
                  >
                    {weekCycleOptions.map(cycle => (
                      <Option key={cycle.value} value={cycle.value}>
                        {cycle.label}
                      </Option>
                    ))}
                  </Select>
                </Form.Item>

                {/* Sequence */}
                <Form.Item
                  label={<span className="text-gray-700 font-medium">Sequence</span>}
                  name="sequence"
                  rules={[
                    { required: true, message: 'Please enter sequence!' },
                    { type: 'number', min: 1, message: 'Sequence must be at least 1!' }
                  ]}
                >
                  <Input
                    type="number"
                    placeholder="Enter sequence number"
                    style={{ height: '40px' }}
                    min={1}
                  />
                </Form.Item>

                {/* Preferred Time */}
                <Form.Item
                  label={<span className="text-gray-700 font-medium">Preferred Time</span>}
                  name="preferred_time"
                  rules={[{ required: true, message: 'Please select preferred time!' }]}
                >
                  <TimePicker
                    style={{ width: '100%', height: '40px' }}
                    format="HH:mm"
                    placeholder="Select time"
                  />
                </Form.Item>
              </div>

              {/* Active Status */}
              <Form.Item
                label={<span className="text-gray-700 font-medium">Status</span>}
                name="active"
                valuePropName="checked"
              >
                <Switch 
                  checkedChildren="Active" 
                  unCheckedChildren="Inactive"
                />
              </Form.Item>

              {/* Submit Button */}
              <div className="flex justify-end space-x-4 pt-6 border-t border-gray-200">
                <Button
                  type="default"
                  onClick={() => router.push('/dashboard/pjp-masters')}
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
                    minWidth: '120px'
                  }}
                  className="hover:bg-orange-600"
                >
                  Update PJP Master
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