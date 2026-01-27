'use client';

import { useState, useEffect } from 'react';
import { Form, Input, Button, Select, Switch, Card, message, InputNumber } from 'antd';
import { LeftOutlined, SaveOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter } from "next/navigation";

const { Option } = Select;
const { TextArea } = Input;

interface Module {
  id: number;
  name: string;
  display_name: string;
  description: string;
  category: string;
  is_active: boolean;
  sort_order: number;
  icon: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

interface NamingSeriesPayload {
  module: number;
  display_name: string;
  prefix: string;
  sep: string;
  digits: number;
  current_counter: number;
  date_format: string;
  reset_period: string;
  last_reset_date: string;
  format_pattern: string;
  use_branch: boolean;
  is_active: boolean;
}

interface ApiResponse<T> {
  code: number;
  status: string;
  message: string;
  data: T;
}

export default function AddNamingSeriesPage() {
  const router = useRouter();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [modules, setModules] = useState<Module[]>([]);
  const [previewPattern, setPreviewPattern] = useState<string>('');

  const resetPeriodOptions = [
    { value: 'yearly', label: 'Yearly' },
    { value: 'monthly', label: 'Monthly' },
    { value: 'daily', label: 'Daily' },
    { value: 'never', label: 'Never' }
  ];

  const separatorOptions = [
    { value: '-', label: 'Dash (-)' },
    { value: '/', label: 'Slash (/)' },
    { value: '.', label: 'Dot (.)' },
    { value: '_', label: 'Underscore (_)' },
    { value: '', label: 'No Separator' }
  ];

  const dateFormatOptions = [
    { value: '', label: 'No Date' },
    { value: 'YYYY', label: 'YYYY (2025)' },
    { value: 'YYYYMM', label: 'YYYYMM (202510)' },
    { value: 'YYYYMMDD', label: 'YYYYMMDD (20251002)' },
    { value: 'YYMM', label: 'YYMM (2510)' },
    { value: 'YY', label: 'YY (25)' }
  ];

  // Initial load - fetch modules
  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        setInitialLoading(true);
        
        const modulesRes = await apiClient.get<ApiResponse<Module[]>>('/api/v1/modules');

        if (modulesRes.data.data) {
          // Filter only active modules
          const activeModules = modulesRes.data.data.filter(module => module.is_active);
          setModules(activeModules);
        }

        // Set default values
        form.setFieldsValue({
          is_active: true,
          current_counter: 0,
          digits: 4,
          sep: '-',
          date_format: '',
          reset_period: 'yearly',
          use_branch: false,
          last_reset_date: '',
          format_pattern: ''
        });

      } catch (error) {
        console.error('Error fetching initial data:', error);
        message.error('Failed to load modules');
      } finally {
        setInitialLoading(false);
      }
    };

    fetchInitialData();
  }, [form]);

  // Update preview pattern whenever relevant fields change
  useEffect(() => {
    const updatePreview = () => {
      const prefix = form.getFieldValue('prefix') || '';
      const sep = form.getFieldValue('sep') || '';
      const digits = form.getFieldValue('digits') || 4;
      const dateFormat = form.getFieldValue('dateFormat') || '';
      
      let pattern = prefix;
      
      if (dateFormat) {
        pattern += sep + dateFormat;
      }
      
      pattern += sep + '0'.repeat(digits);
      
      setPreviewPattern(pattern);
    };

    // Listen to form changes
    const formValues = form.getFieldsValue();
    updatePreview();
  }, [form]);

  const handleFormChange = () => {
    const prefix = form.getFieldValue('prefix') || '';
    const sep = form.getFieldValue('sep') || '';
    const digits = form.getFieldValue('digits') || 4;
    const dateFormat = form.getFieldValue('date_format') || '';
    
    let pattern = prefix;
    
    if (dateFormat) {
      pattern += sep + dateFormat;
    }
    
    pattern += sep + '0'.repeat(digits);
    
    setPreviewPattern(pattern);
  };

  const handleSubmit = async (values: any) => {
    try {
      setLoading(true);

      const payload: NamingSeriesPayload = {
        module: values.module,
        display_name: values.display_name,
        prefix: values.prefix,
        sep: values.sep || '',
        digits: values.digits,
        current_counter: values.current_counter || 0,
        date_format: values.date_format || '',
        reset_period: values.reset_period,
        last_reset_date: values.last_reset_date || '',
        format_pattern: values.format_pattern || '',
        use_branch: values.use_branch || false,
        is_active: values.is_active || true
      };

      await apiClient.post('/api/v1/naming-series', payload);
      
      message.success('Naming Series created successfully!');
      router.push('/dashboard/naming-series');
      
    } catch (error: any) {
      console.error('Error creating Naming Series:', error);
      message.error(error.response?.data?.message || 'Failed to create Naming Series');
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
                onClick={() => router.push('/dashboard/naming-series')}
              >
                Back
              </Button>
              <h1 className="text-2xl font-semibold text-gray-800">Add Naming Series</h1>
            </div>
          </div>

          {/* Form Card */}
          <Card className="bg-white rounded-xl shadow-sm border border-gray-200">
            <Form
              form={form}
              layout="vertical"
              onFinish={handleSubmit}
              onValuesChange={handleFormChange}
              className="space-y-6"
            >
              {/* Preview Section */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
                <div className="text-sm text-blue-600 font-medium mb-2">Format Preview:</div>
                <div className="text-xl font-bold text-blue-800 font-mono">
                  {previewPattern || 'PREFIX-0000'}
                </div>
                <div className="text-xs text-blue-500 mt-1">
                  This is how your naming series will look
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Module */}
                <Form.Item
                  label={<span className="text-gray-700 font-medium">Module</span>}
                  name="module"
                  rules={[{ required: true, message: 'Please select a module!' }]}
                >
                  <Select
                    placeholder="Select Module"
                    style={{ height: '40px' }}
                    showSearch
                    optionFilterProp="children"
                    filterOption={(input, option) =>
                      (option?.children as unknown as string)?.toLowerCase().includes(input.toLowerCase())
                    }
                  >
                    {modules.map(module => (
                      <Option key={module.id} value={module.id}>
                        {module.display_name}
                      </Option>
                    ))}
                  </Select>
                </Form.Item>

                {/* Display Name */}
                <Form.Item
                  label={<span className="text-gray-700 font-medium">Display Name</span>}
                  name="display_name"
                  rules={[
                    { required: true, message: 'Please enter display name!' },
                    { min: 3, message: 'Display name must be at least 3 characters!' }
                  ]}
                >
                  <Input
                    placeholder="e.g., Delivery Note"
                    style={{ height: '40px' }}
                  />
                </Form.Item>

                {/* Prefix */}
                <Form.Item
                  label={<span className="text-gray-700 font-medium">Prefix</span>}
                  name="prefix"
                  rules={[
                    { required: true, message: 'Please enter prefix!' },
                    { max: 10, message: 'Prefix must not exceed 10 characters!' }
                  ]}
                >
                  <Input
                    placeholder="e.g., DN, INV, PO"
                    style={{ height: '40px' }}
                    onChange={handleFormChange}
                  />
                </Form.Item>

                {/* Separator */}
                <Form.Item
                  label={<span className="text-gray-700 font-medium">Separator</span>}
                  name="sep"
                  rules={[{ required: true, message: 'Please select separator!' }]}
                >
                  <Select
                    placeholder="Select Separator"
                    style={{ height: '40px' }}
                    onChange={handleFormChange}
                  >
                    {separatorOptions.map(sep => (
                      <Option key={sep.value} value={sep.value}>
                        {sep.label}
                      </Option>
                    ))}
                  </Select>
                </Form.Item>

                {/* Digits */}
                <Form.Item
                  label={<span className="text-gray-700 font-medium">Number of Digits</span>}
                  name="digits"
                  rules={[
                    { required: true, message: 'Please enter number of digits!' },
                    { type: 'number', min: 1, max: 10, message: 'Digits must be between 1 and 10!' }
                  ]}
                >
                  <InputNumber
                    placeholder="e.g., 4"
                    style={{ width: '100%', height: '40px' }}
                    min={1}
                    max={10}
                    onChange={handleFormChange}
                  />
                </Form.Item>

                {/* Current Counter */}
                <Form.Item
                  label={<span className="text-gray-700 font-medium">Current Counter</span>}
                  name="current_counter"
                  rules={[
                    { required: true, message: 'Please enter current counter!' },
                    { type: 'number', min: 0, message: 'Counter must be at least 0!' }
                  ]}
                >
                  <InputNumber
                    placeholder="Starting number (usually 0)"
                    style={{ width: '100%', height: '40px' }}
                    min={0}
                  />
                </Form.Item>

                {/* Date Format */}
                <Form.Item
                  label={<span className="text-gray-700 font-medium">Date Format</span>}
                  name="date_format"
                >
                  <Select
                    placeholder="Select Date Format (optional)"
                    style={{ height: '40px' }}
                    onChange={handleFormChange}
                  >
                    {dateFormatOptions.map(format => (
                      <Option key={format.value} value={format.value}>
                        {format.label}
                      </Option>
                    ))}
                  </Select>
                </Form.Item>

                {/* Reset Period */}
                <Form.Item
                  label={<span className="text-gray-700 font-medium">Reset Period</span>}
                  name="reset_period"
                  rules={[{ required: true, message: 'Please select reset period!' }]}
                >
                  <Select
                    placeholder="Select Reset Period"
                    style={{ height: '40px' }}
                  >
                    {resetPeriodOptions.map(period => (
                      <Option key={period.value} value={period.value}>
                        {period.label}
                      </Option>
                    ))}
                  </Select>
                </Form.Item>
              </div>

              {/* Format Pattern (Optional) */}
              <Form.Item
                label={<span className="text-gray-700 font-medium">Custom Format Pattern (Optional)</span>}
                name="format_pattern"
                help="Leave empty to use automatic pattern generation"
              >
                <Input
                  placeholder="e.g., {PREFIX}{SEP}{DATE}{SEP}{COUNTER}"
                  style={{ height: '40px' }}
                />
              </Form.Item>

              {/* Switches Row */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Use Branch */}
                <Form.Item
                  label={<span className="text-gray-700 font-medium">Use Branch Code</span>}
                  name="use_branch"
                  valuePropName="checked"
                  help="Include branch code in the naming series"
                >
                  <Switch 
                    checkedChildren="Yes" 
                    unCheckedChildren="No"
                  />
                </Form.Item>

                {/* Active Status */}
                <Form.Item
                  label={<span className="text-gray-700 font-medium">Status</span>}
                  name="is_active"
                  valuePropName="checked"
                >
                  <Switch 
                    checkedChildren="Active" 
                    unCheckedChildren="Inactive"
                  />
                </Form.Item>
              </div>

              {/* Submit Button */}
              <div className="flex justify-end space-x-4 pt-6 border-t border-gray-200">
                <Button
                  type="default"
                  onClick={() => router.push('/dashboard/naming-series')}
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
                    backgroundColor: '#3B82F6', 
                    borderColor: '#3B82F6',
                    height: '40px',
                    minWidth: '140px'
                  }}
                  className="hover:bg-blue-600"
                >
                  Create Naming Series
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