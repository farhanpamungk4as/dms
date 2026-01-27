'use client';

import { useState, useEffect } from 'react';
import { Form, Input, Button, Select, Switch, Card, message, InputNumber, Spin } from 'antd';
import { LeftOutlined, SaveOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter, useParams } from "next/navigation";

const { Option } = Select;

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

interface NamingSeries {
  id: number;
  module: string;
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

export default function EditNamingSeriesPage() {
  const router = useRouter();
  const params = useParams();
  const id = params?.id as string;
  
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [modules, setModules] = useState<Module[]>([]);
  const [namingSeries, setNamingSeries] = useState<NamingSeries | null>(null);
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

  // Fetch initial data (modules and naming series detail)
  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        setInitialLoading(true);
        
        // Fetch modules
        const modulesRes = await apiClient.get<ApiResponse<Module[]>>('/api/v1/modules');
        
        // Fetch naming series detail
        const namingSeriesRes = await apiClient.get<ApiResponse<NamingSeries>>(`/api/v1/naming-series/${id}`);

        if (modulesRes.data.data) {
          const activeModules = modulesRes.data.data.filter(module => module.is_active);
          setModules(activeModules);
        }

        if (namingSeriesRes.data.data) {
          const data = namingSeriesRes.data.data;
          setNamingSeries(data);

          // Find module ID from module name
          const moduleId = modulesRes.data.data.find(m => m.name === data.module)?.id;

          // Set form values
          form.setFieldsValue({
            module: moduleId,
            display_name: data.display_name,
            prefix: data.prefix,
            sep: data.sep,
            digits: data.digits,
            current_counter: data.current_counter,
            date_format: data.date_format,
            reset_period: data.reset_period,
            last_reset_date: data.last_reset_date,
            format_pattern: data.format_pattern,
            use_branch: data.use_branch,
            is_active: data.is_active
          });

          // Update preview
          updatePreviewPattern(data.prefix, data.sep, data.digits, data.date_format);
        }

      } catch (error: any) {
        console.error('Error fetching initial data:', error);
        message.error(error.response?.data?.message || 'Failed to load data');
        router.push('/dashboard/naming-series');
      } finally {
        setInitialLoading(false);
      }
    };

    if (id) {
      fetchInitialData();
    }
  }, [id, form, router]);

  const updatePreviewPattern = (prefix: string, sep: string, digits: number, dateFormat: string) => {
    let pattern = prefix || '';
    
    if (dateFormat) {
      pattern += sep + dateFormat;
    }
    
    pattern += sep + '0'.repeat(digits || 4);
    
    setPreviewPattern(pattern);
  };

  const handleFormChange = () => {
    const prefix = form.getFieldValue('prefix') || '';
    const sep = form.getFieldValue('sep') || '';
    const digits = form.getFieldValue('digits') || 4;
    const dateFormat = form.getFieldValue('date_format') || '';
    
    updatePreviewPattern(prefix, sep, digits, dateFormat);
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

      await apiClient.put(`/api/v1/naming-series/${id}`, payload);
      
      message.success('Naming Series updated successfully!');
      router.push('/dashboard/naming-series');
      
    } catch (error: any) {
      console.error('Error updating Naming Series:', error);
      message.error(error.response?.data?.message || 'Failed to update Naming Series');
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
              <div className="ml-4 text-lg text-gray-600">Loading naming series...</div>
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
              <div>
                <h1 className="text-2xl font-semibold text-gray-800">Edit Naming Series</h1>
                {namingSeries && (
                  <p className="text-sm text-gray-500 mt-1">
                    ID: {namingSeries.id} | Created: {new Date(namingSeries.created_at).toLocaleDateString()}
                  </p>
                )}
              </div>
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
                  extra="⚠️ Be careful when changing this value"
                >
                  <InputNumber
                    placeholder="Current counter value"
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
                    backgroundColor: '#10B981', 
                    borderColor: '#10B981',
                    height: '40px',
                    minWidth: '140px'
                  }}
                  className="hover:bg-green-600"
                >
                  Update Naming Series
                </Button>
              </div>
            </Form>
          </Card>

          {/* Warning Card */}
          <Card className="bg-amber-50 border border-amber-200 rounded-xl mt-6">
            <div className="text-sm text-amber-800">
              <h3 className="font-semibold mb-2">⚠️ Important Notes:</h3>
              <ul className="list-disc list-inside space-y-1">
                <li>Changing the <strong>Current Counter</strong> may cause duplicate or skipped numbers</li>
                <li>Modifying the <strong>Prefix</strong> or <strong>Format</strong> will affect all future documents</li>
                <li>Existing documents will keep their original naming series</li>
                <li>Consider the impact on your document tracking before making changes</li>
              </ul>
            </div>
          </Card>

          {/* Info Card */}
          <Card className="bg-blue-50 border border-blue-200 rounded-xl mt-6">
            <div className="text-sm text-blue-800">
              <h3 className="font-semibold mb-2">ℹ️ Naming Series Guide:</h3>
              <ul className="list-disc list-inside space-y-1">
                <li><strong>Prefix:</strong> Short code to identify the document type (e.g., DN, INV, PO)</li>
                <li><strong>Separator:</strong> Character to separate parts of the series</li>
                <li><strong>Digits:</strong> Number of digits for the counter (e.g., 4 = 0001, 0002)</li>
                <li><strong>Date Format:</strong> Optional date component (e.g., YYYYMM for year-month)</li>
                <li><strong>Reset Period:</strong> When the counter resets (yearly, monthly, daily, or never)</li>
                <li><strong>Example:</strong> DN-202510-0001 (Prefix: DN, Date: 202510, Counter: 0001)</li>
              </ul>
            </div>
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