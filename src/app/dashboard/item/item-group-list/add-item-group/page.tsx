'use client';

import { useState } from 'react';
import { Form, Button, Input, Space, message } from 'antd';
import { LeftOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import SuccessModal from '@/app/components/dialog-box/dialog-box';
import { useRouter } from "next/navigation";

const { TextArea } = Input;

interface CreateGroupData {
  name: string;
  description: string;
}

export default function AddItemGroupPage() {
  const router = useRouter();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [createdGroupName, setCreatedGroupName] = useState('');

  const handleSubmit = async (values: any) => {
    setLoading(true);
    try {
      const groupData: CreateGroupData = {
        name: values.name,
        description: values.description || values.name,
      };

      console.log('Sending data:', groupData);
      
      const response = await apiClient.post('/api/v1/item-groups', groupData);
      
      console.log('Response:', response.data);
      
      if (response.data.status === 'success') {
        setCreatedGroupName(values.name);
        setSuccessModalVisible(true);
        form.resetFields();
      } else {
        message.error(response.data.message || 'Failed to create group');
      }
    } catch (error: any) {
      console.error("Error creating group:", error);
      
      if (error.response?.data) {
        const errorData = error.response.data;
        if (errorData.error) {
          message.error(`Failed to create group: ${errorData.error}`);
        } else if (errorData.message) {
          message.error(`Error: ${errorData.message}`);
        } else {
          message.error('Failed to create group');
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
              <h1 className="text-2xl font-semibold text-gray-800 mb-2">Add a New Item Group</h1>
            </div>

            <div className="flex justify-center">
              <div className="w-full ">
                <Form
                  form={form}
                  layout="vertical"
                  onFinish={handleSubmit}
                >
                  <div className="">
                    <h3 className="text-lg font-medium text-gray-800 mb-4 border-b pb-2">Group Information</h3>
                    
                    <div className='grid grid-cols-2 gap-4'>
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
                  </div>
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
                        Create Group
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
        userName={createdGroupName}
        title="Group Created Successfully!"
        message="has been added to your item groups."
      />
    </div>
  );
}