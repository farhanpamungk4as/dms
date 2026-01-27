'use client';

import { useState, useEffect } from 'react';
import { Form, Input, Button, Select, Switch, Card, message, InputNumber } from 'antd';
import { LeftOutlined, SaveOutlined, AppstoreAddOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter } from "next/navigation";

const { Option } = Select;
const { TextArea } = Input;

interface ModulePayload {
  name: string;
  display_name: string;
  description: string;
  category: string;
  is_active: boolean;
  sort_order: number;
  icon: string;
}

interface ApiResponse<T> {
  code: number;
  status: string;
  message: string;
  data: T;
}

export default function AddModulePage() {
  const router = useRouter();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);

  const categoryOptions = [
    { value: 'hr', label: 'HR' },
    { value: 'finance', label: 'Finance' },
    { value: 'sales', label: 'Sales' },
    { value: 'operations', label: 'Operations' },
    { value: 'inventory', label: 'Inventory' },
    { value: 'crm', label: 'CRM' },
    { value: 'marketing', label: 'Marketing' },
    { value: 'purchasing', label: 'Purchasing' },
  ];

  const iconOptions = [
    { value: 'receipt', label: 'Receipt' },
    { value: 'dollar', label: 'Dollar' },
    { value: 'user', label: 'User' },
    { value: 'team', label: 'Team' },
    { value: 'shop', label: 'Shop' },
    { value: 'shopping-cart', label: 'Shopping Cart' },
    { value: 'file-text', label: 'File Text' },
    { value: 'database', label: 'Database' },
    { value: 'calendar', label: 'Calendar' },
    { value: 'setting', label: 'Setting' },
    { value: 'dashboard', label: 'Dashboard' },
    { value: 'chart', label: 'Chart' },
    { value: 'folder', label: 'Folder' },
    { value: 'book', label: 'Book' },
    { value: 'bell', label: 'Bell' },
  ];

  useEffect(() => {
    // Set default values
    form.setFieldsValue({
      is_active: true,
      sort_order: 100,
      icon: 'receipt'
    });
  }, [form]);

  const handleSubmit = async (values: any) => {
    try {
      setLoading(true);

      const payload: ModulePayload = {
        name: values.name.trim(),
        display_name: values.display_name.trim(),
        description: values.description?.trim() || '',
        category: values.category,
        is_active: values.is_active || false,
        sort_order: values.sort_order || 100,
        icon: values.icon || 'receipt'
      };

      await apiClient.post('/api/v1/modules', payload);
      
      message.success('Module created successfully!');
      router.push('/dashboard/modules');
      
    } catch (error: any) {
      console.error('Error creating Module:', error);
      message.error(error.response?.data?.message || 'Failed to create Module');
    } finally {
      setLoading(false);
    }
  };

  // Generate module name from display name
  const handleDisplayNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const displayName = e.target.value;
    const moduleName = displayName
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '') // Remove special characters
      .replace(/\s+/g, '_'); // Replace spaces with underscores
    
    form.setFieldsValue({ name: moduleName });
  };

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
                onClick={() => router.push('/dashboard/module')}
              >
                Back
              </Button>
              <h1 className="text-2xl font-semibold text-gray-800">Add New Module</h1>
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
                    placeholder="e.g. Expense Claims"
                    style={{ height: '40px' }}
                    onChange={handleDisplayNameChange}
                  />
                </Form.Item>

                {/* Module Name (auto-generated) */}
                <Form.Item
                  label={<span className="text-gray-700 font-medium">Module Name (Technical)</span>}
                  name="name"
                  rules={[
                    { required: true, message: 'Please enter module name!' },
                    { pattern: /^[a-z0-9_]+$/, message: 'Only lowercase letters, numbers, and underscores allowed!' }
                  ]}
                  tooltip="This is auto-generated from Display Name. Only lowercase, numbers, and underscores."
                >
                  <Input
                    placeholder="e.g. expense_claim"
                    style={{ height: '40px' }}
                  />
                </Form.Item>

                {/* Category */}
                <Form.Item
                  label={<span className="text-gray-700 font-medium">Category</span>}
                  name="category"
                  rules={[{ required: true, message: 'Please select category!' }]}
                >
                  <Select
                    placeholder="Select Category"
                    style={{ height: '40px' }}
                    showSearch
                    optionFilterProp="children"
                  >
                    {categoryOptions.map(category => (
                      <Option key={category.value} value={category.value}>
                        {category.label}
                      </Option>
                    ))}
                  </Select>
                </Form.Item>

                {/* Icon */}
                <Form.Item
                  label={<span className="text-gray-700 font-medium">Icon</span>}
                  name="icon"
                  rules={[{ required: true, message: 'Please select icon!' }]}
                >
                  <Select
                    placeholder="Select Icon"
                    style={{ height: '40px' }}
                    showSearch
                    optionFilterProp="children"
                  >
                    {iconOptions.map(icon => (
                      <Option key={icon.value} value={icon.value}>
                        {icon.label}
                      </Option>
                    ))}
                  </Select>
                </Form.Item>

                {/* Sort Order */}
                <Form.Item
                  label={<span className="text-gray-700 font-medium">Sort Order</span>}
                  name="sort_order"
                  rules={[
                    { required: true, message: 'Please enter sort order!' },
                    { type: 'number', min: 1, message: 'Sort order must be at least 1!' }
                  ]}
                  tooltip="Lower numbers appear first in the list"
                >
                  <InputNumber
                    placeholder="Enter sort order"
                    style={{ width: '100%', height: '40px' }}
                    min={1}
                    max={999}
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
                    style={{ marginTop: '8px' }}
                  />
                </Form.Item>
              </div>

              {/* Description - Full Width */}
              <Form.Item
                label={<span className="text-gray-700 font-medium">Description</span>}
                name="description"
                rules={[
                  { required: true, message: 'Please enter description!' },
                  { min: 10, message: 'Description must be at least 10 characters!' }
                ]}
              >
                <TextArea
                  placeholder="Enter module description (e.g. Employee expense claim management)"
                  rows={4}
                  style={{ fontSize: '14px' }}
                />
              </Form.Item>

              {/* Submit Button */}
              <div className="flex justify-end space-x-4 pt-6 border-t border-gray-200">
                <Button
                  type="default"
                  onClick={() => router.push('/dashboard/modules')}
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
                    minWidth: '120px'
                  }}
                  className="hover:bg-blue-600"
                >
                  Create Module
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