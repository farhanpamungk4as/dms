'use client';

import { useState, useEffect } from 'react';
import { Form, Input, Button, Select, Switch, Card, message, InputNumber, Spin } from 'antd';
import { LeftOutlined, SaveOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter, useParams } from "next/navigation";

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

export default function EditModulePage() {
  const router = useRouter();
  const params = useParams();
  const moduleId = params?.id;
  
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [moduleData, setModuleData] = useState<Module | null>(null);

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
    const fetchModuleData = async () => {
      if (!moduleId) {
        message.error('Module ID not found');
        router.push('/dashboard/modules');
        return;
      }

      try {
        setInitialLoading(true);
        
        const response = await apiClient.get<ApiResponse<Module>>(`/api/v1/modules/${moduleId}`);
        
        if (response.data.data) {
          const data = response.data.data;
          setModuleData(data);
          
          // Set form values with existing data
          form.setFieldsValue({
            name: data.name,
            display_name: data.display_name,
            description: data.description,
            category: data.category,
            is_active: data.is_active,
            sort_order: data.sort_order,
            icon: data.icon
          });
        } else {
          message.error('Module not found');
          router.push('/dashboard/modules');
        }
      } catch (error: any) {
        console.error('Error fetching module:', error);
        message.error(error.response?.data?.message || 'Failed to load module data');
        router.push('/dashboard/modules');
      } finally {
        setInitialLoading(false);
      }
    };

    fetchModuleData();
  }, [moduleId, form, router]);

  const handleSubmit = async (values: any) => {
    if (!moduleId) {
      message.error('Module ID not found');
      return;
    }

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

      await apiClient.put(`/api/v1/modules/${moduleId}`, payload);
      
      message.success('Module updated successfully!');
      router.push('/dashboard/modules');
      
    } catch (error: any) {
      console.error('Error updating Module:', error);
      message.error(error.response?.data?.message || 'Failed to update Module');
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

  if (initialLoading) {
    return (
      <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
          <Navbar />
          <main className="flex-1 overflow-y-auto p-6 pt-23">
            <div className="flex items-center justify-center h-64">
              <Spin size="large" tip="Loading module data..." />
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
                onClick={() => router.push('/dashboard/module')}
              >
                Back
              </Button>
              <div>
                <h1 className="text-2xl font-semibold text-gray-800">Edit Module</h1>
                {moduleData && (
                  <p className="text-sm text-gray-500 mt-1">
                    Editing: {moduleData.display_name}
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
                    backgroundColor: '#10B981', 
                    borderColor: '#10B981',
                    height: '40px',
                    minWidth: '120px'
                  }}
                  className="hover:bg-green-600"
                >
                  Update Module
                </Button>
              </div>
            </Form>
          </Card>

          {/* Module Info Card */}
          {moduleData && (
            <div className="mt-6 bg-gray-50 border border-gray-200 rounded-lg p-4">
              <h3 className="text-gray-800 font-medium mb-3">📋 Module Information:</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div>
                  <span className="text-gray-500">Created By:</span>
                  <p className="text-gray-800 font-medium">{moduleData.created_by}</p>
                </div>
                <div>
                  <span className="text-gray-500">Created At:</span>
                  <p className="text-gray-800 font-medium">
                    {new Date(moduleData.created_at).toLocaleDateString('id-ID')}
                  </p>
                </div>
                <div>
                  <span className="text-gray-500">Last Updated:</span>
                  <p className="text-gray-800 font-medium">
                    {new Date(moduleData.updated_at).toLocaleDateString('id-ID')}
                  </p>
                </div>
                <div>
                  <span className="text-gray-500">Module ID:</span>
                  <p className="text-gray-800 font-medium">#{moduleData.id}</p>
                </div>
              </div>
            </div>
          )}

          {/* Info Box */}
          <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h3 className="text-blue-800 font-medium mb-2">📝 Guidelines:</h3>
            <ul className="text-blue-700 text-sm space-y-1">
              <li>• <strong>Display Name</strong>: User-friendly name shown in the UI (e.g., "Expense Claims")</li>
              <li>• <strong>Module Name</strong>: Technical identifier, auto-generated from Display Name (e.g., "expense_claim")</li>
              <li>• <strong>Category</strong>: Helps organize modules by department or function</li>
              <li>• <strong>Sort Order</strong>: Determines the display order in lists (lower = higher priority)</li>
              <li>• <strong>Icon</strong>: Visual identifier for the module in the UI</li>
            </ul>
          </div>

          {/* Footer */}
          <div className="mt-8 text-center text-sm text-gray-500">
            Copyright © 2025 Rama Putra Djaya. All Rights Reserved
          </div>
        </main>
      </div>
    </div>
  );
}