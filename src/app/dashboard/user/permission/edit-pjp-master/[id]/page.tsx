'use client';

import { useState, useEffect } from 'react';
import { Form, Input, Button, Card, message, Select, Spin } from 'antd';
import { LeftOutlined, SaveOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter, useParams } from "next/navigation";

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

interface Permission {
  id: number;
  name: string;
  description: string;
  resource: string;
  action: string;
  created_at: string;
  updated_at: string;
}

interface PermissionPayload {
  name: string;
  description: string;
  resource: string;
  action: string;
}

interface ApiResponse<T> {
  code: number;
  status: string;
  message: string;
  data: T;
}

export default function EditPermissionPage() {
  const router = useRouter();
  const params = useParams();
  const permissionId = params.id as string;
  
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [modules, setModules] = useState<Module[]>([]);
  const [loadingModules, setLoadingModules] = useState(false);
  const [loadingPermission, setLoadingPermission] = useState(false);
  const [permissionData, setPermissionData] = useState<Permission | null>(null);

  // Fetch permission data and modules on component mount
  useEffect(() => {
    if (permissionId) {
      fetchPermissionData();
      fetchModules();
    }
  }, [permissionId]);

  const fetchPermissionData = async () => {
    try {
      setLoadingPermission(true);
      const response = await apiClient.get<ApiResponse<Permission>>(`/api/v1/permissions/${permissionId}`);
      
      if (response.data.code === 200) {
        const data = response.data.data;
        setPermissionData(data);
        
        // Set form values
        form.setFieldsValue({
          resource: data.resource,
          action: data.action,
          name: data.name,
          description: data.description
        });
      }
    } catch (error: any) {
      console.error('Error fetching permission:', error);
      message.error('Failed to load permission data');
      router.push('/dashboard/user/permission');
    } finally {
      setLoadingPermission(false);
    }
  };

  const fetchModules = async () => {
    try {
      setLoadingModules(true);
      const response = await apiClient.get<ApiResponse<Module[]>>('/api/v1/modules');
      
      if (response.data.code === 200) {
        setModules(response.data.data);
      }
    } catch (error: any) {
      console.error('Error fetching modules:', error);
      message.error('Failed to load modules');
    } finally {
      setLoadingModules(false);
    }
  };

  // Function to generate permission name automatically
  const generatePermissionName = (resource: string, action: string) => {
    if (resource && action) {
      return `${resource.toLowerCase()}.${action.toLowerCase()}`;
    }
    return '';
  };

  // Watch for changes in resource and action fields
  const handleFieldsChange = () => {
    const resource = form.getFieldValue('resource');
    const action = form.getFieldValue('action');
    const generatedName = generatePermissionName(resource, action);
    
    if (generatedName) {
      form.setFieldsValue({ name: generatedName });
    }
  };

  const handleSubmit = async (values: any) => {
    try {
      setLoading(true);

      const payload: PermissionPayload = {
        name: generatePermissionName(values.resource, values.action),
        description: values.description,
        resource: values.resource,
        action: values.action
      };

      await apiClient.put(`/api/v1/permissions/${permissionId}`, payload);
      
      message.success('Permission updated successfully!');
      router.push('/dashboard/permissions');
      
    } catch (error: any) {
      console.error('Error updating permission:', error);
      message.error(error.response?.data?.message || 'Failed to update permission');
    } finally {
      setLoading(false);
    }
  };

  // Show loading spinner while fetching initial data
  if (loadingPermission) {
    return (
      <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
        <Sidebar />
        
        <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
          <Navbar />
          
          <main className="flex-1 overflow-y-auto p-6 pt-23 flex items-center justify-center">
            <Spin size="large" tip="Loading permission data..." />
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
                onClick={() => router.push('/dashboard/permissions')}
              >
                Back
              </Button>
              <h1 className="text-2xl font-semibold text-gray-800">Edit Permission</h1>
            </div>
          </div>

          {/* Form Card */}
          <Card className="bg-white rounded-xl shadow-sm border border-gray-200">
            <Form
              form={form}
              layout="vertical"
              onFinish={handleSubmit}
              onFieldsChange={handleFieldsChange}
              className="space-y-6"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Resource */}
                <Form.Item
                  label={<span className="text-gray-700 font-medium">Resource</span>}
                  name="resource"
                  rules={[
                    { required: true, message: 'Please select resource!' }
                  ]}
                >
                  <Select
                    placeholder="Select a resource module"
                    style={{ height: '40px' }}
                    loading={loadingModules}
                    showSearch
                    optionFilterProp="children"
                    filterOption={(input, option) =>
                      (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
                    }
                    options={modules.map(module => ({
                      value: module.name,
                      label: module.display_name
                    }))}
                  />
                </Form.Item>

                {/* Action */}
                <Form.Item
                  label={<span className="text-gray-700 font-medium">Action</span>}
                  name="action"
                  rules={[
                    { required: true, message: 'Please enter action!' },
                    { min: 2, message: 'Action must be at least 2 characters!' }
                  ]}
                >
                  <Input
                    placeholder="e.g., create, read, update, delete"
                    style={{ height: '40px' }}
                  />
                </Form.Item>
              </div>

              {/* Generated Permission Name (Read-only display) */}
              <Form.Item
                label={<span className="text-gray-700 font-medium">Permission Name (Auto-generated)</span>}
                name="name"
              >
                <Input
                  placeholder="Will be generated automatically from resource and action"
                  style={{ height: '40px', backgroundColor: '#f5f5f5' }}
                  readOnly
                />
              </Form.Item>

              {/* Description */}
              <Form.Item
                label={<span className="text-gray-700 font-medium">Description</span>}
                name="description"
                rules={[
                  { required: true, message: 'Please enter description!' },
                  { min: 5, message: 'Description must be at least 5 characters!' }
                ]}
              >
                <Input.TextArea
                  placeholder="Enter permission description"
                  style={{ minHeight: '80px' }}
                  rows={3}
                />
              </Form.Item>

              {/* Submit Button */}
              <div className="flex justify-end space-x-4 pt-6 border-t border-gray-200">
                <Button
                  type="default"
                  onClick={() => router.push('/dashboard/permissions')}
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
                  Update Permission
                </Button>
              </div>
            </Form>
          </Card>

          {/* Permission Info */}
          {permissionData && (
            <Card className="mt-4 bg-blue-50 border border-blue-200">
              <div className="text-sm text-gray-600">
                <p><strong>Created:</strong> {new Date(permissionData.created_at).toLocaleString()}</p>
                <p><strong>Last Updated:</strong> {new Date(permissionData.updated_at).toLocaleString()}</p>
              </div>
            </Card>
          )}

          {/* Footer */}
          <div className="mt-8 text-center text-sm text-gray-500">
            Copyright © 2025 Rama Putra Djaya. All Rights Reserved
          </div>
        </main>
      </div>
    </div>
  );
}