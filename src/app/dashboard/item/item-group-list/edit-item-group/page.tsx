'use client';

import { useState, useEffect } from 'react';
import { Form, Button, Input, Space, message, Spin } from 'antd';
import { LeftOutlined, LoadingOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import SuccessModal from '@/app/components/dialog-box/dialog-box';
import { useRouter, useParams } from "next/navigation";

const { TextArea } = Input;

interface ItemGroup {
  id: number;
  name: string;
  description: string;
  created_at: string;
  updated_at: string;
}

interface UpdateGroupData {
  name: string;
  description: string;
}

export default function EditItemGroupPage() {
  const router = useRouter();
  const params = useParams();
  const groupId = params.id as string;
  
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(true);
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [updatedGroupName, setUpdatedGroupName] = useState('');
  const [originalGroup, setOriginalGroup] = useState<ItemGroup | null>(null);

  useEffect(() => {
    fetchGroupDetails();
  }, [groupId]);

  const fetchGroupDetails = async () => {
    try {
      setFetchLoading(true);
      const response = await apiClient.get(`/api/v1/item-groups/${groupId}`);
      
      if (response.data.status === 'success') {
        const group = response.data.data;
        setOriginalGroup(group);
        
        // Set form values with fetched data
        form.setFieldsValue({
          name: group.name,
          description: group.description
        });
      } else {
        message.error('Failed to fetch group details');
        router.push('/dashboard/item-groups');
      }
    } catch (error) {
      console.error('Error fetching group details:', error);
      message.error('Failed to load group details');
      router.push('/dashboard/item-groups');
    } finally {
      setFetchLoading(false);
    }
  };

  const handleSubmit = async (values: any) => {
    setLoading(true);
    try {
      const groupData: UpdateGroupData = {
        name: values.name,
        description: values.description || values.name,
      };

      console.log('Updating data:', groupData);
      
      const response = await apiClient.put(`/api/v1/item-groups/${groupId}`, groupData);
      
      console.log('Response:', response.data);
      
      if (response.data.status === 'success') {
        setUpdatedGroupName(values.name);
        setSuccessModalVisible(true);
      } else {
        message.error(response.data.message || 'Failed to update group');
      }
    } catch (error: any) {
      console.error("Error updating group:", error);
      
      if (error.response?.data) {
        const errorData = error.response.data;
        if (errorData.error) {
          message.error(`Failed to update group: ${errorData.error}`);
        } else if (errorData.message) {
          message.error(`Error: ${errorData.message}`);
        } else {
          message.error('Failed to update group');
        }
      } else {
        message.error('Network error or server unavailable');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    window.history.back();
  };

  const handleSuccessModalOk = () => {
    setSuccessModalVisible(false);
    router.push('/dashboard/item/item-group-list');
  };

  if (fetchLoading) {
    return (
      <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
          <Navbar />
          <main className="flex-1 flex items-center justify-center">
            <Spin 
              indicator={<LoadingOutlined style={{ fontSize: 48 }} spin />}
              tip="Loading group details..."
            />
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
              <h1 className="text-2xl font-semibold text-gray-800 mb-2">Edit Group</h1>
              <p className="text-gray-500">Editing: {originalGroup?.name}</p>
            </div>

            <div className="flex justify-center">
              <div className="w-full max-w-2xl">
                <Form
                  form={form}
                  layout="vertical"
                  onFinish={handleSubmit}
                >
                  <div className="space-y-4">
                    <h3 className="text-lg font-medium text-gray-800 mb-4 border-b pb-2">Group Information</h3>
                    
                    {/* Group Name */}
                    <Form.Item
                      label="Group Name"
                      name="name"
                      rules={[
                        { required: true, message: 'Please input group name!' },
                        { min: 2, message: 'Group name must be at least 2 characters!' },
                        { max: 100, message: 'Group name cannot exceed 100 characters!' }
                      ]}
                    >
                      <Input 
                        placeholder="Enter group name (e.g., Mabela, Furniture)"
                        style={{ 
                          borderRadius: '6px',
                          height: '40px',
                          fontSize: '14px'
                        }}
                      />
                    </Form.Item>

                    {/* Group Description */}
                    <Form.Item
                      label="Description (Optional)"
                      name="description"
                      rules={[
                        { max: 500, message: 'Description cannot exceed 500 characters!' }
                      ]}
                    >
                      <TextArea 
                        placeholder="Enter group description (e.g., Kayu, Metal)"
                        rows={4}
                        style={{ 
                          borderRadius: '6px',
                          fontSize: '14px'
                        }}
                        showCount
                        maxLength={500}
                      />
                    </Form.Item>

                    {/* Created/Updated Info */}
                    {originalGroup && (
                      <div className="mt-6 pt-4 border-t text-sm text-gray-500">
                        <p>Created: {new Date(originalGroup.created_at).toLocaleString()}</p>
                        <p>Last Updated: {new Date(originalGroup.updated_at).toLocaleString()}</p>
                      </div>
                    )}
                  </div>

                  {/* Submit Button */}
                  <div className="flex justify-end mt-8">
                    <Space>
                      <Button 
                        onClick={handleBack}
                        style={{ 
                          borderRadius: '6px',
                          height: '40px',
                          paddingLeft: '24px',
                          paddingRight: '24px'
                        }}
                      >
                        Cancel
                      </Button>
                      <Button 
                        type="primary" 
                        htmlType="submit"
                        loading={loading}
                        style={{ 
                          backgroundColor: '#1890ff',
                          borderRadius: '6px',
                          height: '40px',
                          paddingLeft: '24px',
                          paddingRight: '24px'
                        }}
                      >
                        Update Group
                      </Button>
                    </Space>
                  </div>
                </Form>
              </div>
            </div>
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
        userName={updatedGroupName}
        title="Group Updated Successfully!"
        message="has been updated successfully."
      />
    </div>
  );
}