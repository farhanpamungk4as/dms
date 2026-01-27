'use client';

import { useState, useEffect } from 'react';
import { Form, Button, Input, Select, Space, message, Switch } from 'antd';
import { LeftOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import SuccessModal from '@/app/components/dialog-box/dialog-box';
import { useRouter } from 'next/navigation';

const { Option } = Select;
const { TextArea } = Input;

interface CreateMasterSettingData {
  initial: string;
  setting_key: string;
  setting_value: string;
  setting_type: string;
  description: string;
  is_encrypted: boolean;
  is_active: boolean;
}

export default function CreateMasterSettingPage() {
  const router = useRouter();
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [createdSettingName, setCreatedSettingName] = useState('');

  const handleSubmit = async (values: any) => {
    setLoading(true);
    try {
      const settingData: CreateMasterSettingData = {
        initial: values.initial,
        setting_key: values.setting_key,
        setting_value: values.setting_value,
        setting_type: values.setting_type,
        description: values.description,
        is_encrypted: values.is_encrypted || false,
        is_active: values.is_active !== undefined ? values.is_active : true,
      };

      console.log('Sending data:', settingData);
      
      const response = await apiClient.post('/api/v1/master-settings', settingData);
      
      console.log('Response:', response.data);
      
      if (response.data.status === 'success') {
        setCreatedSettingName(values.setting_key);
        setSuccessModalVisible(true);
        form.resetFields();
      } else {
        message.error(response.data.message || 'Failed to create master setting');
      }
    } catch (error: any) {
      console.error("Error creating master setting:", error);
      
      if (error.response?.data) {
        const errorData = error.response.data;
        if (errorData.error) {
          message.error(`Creation failed: ${errorData.error}`);
        } else if (errorData.message) {
          message.error(`Error: ${errorData.message}`);
        } else {
          message.error('Failed to create master setting');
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
    router.push('/dashboard/master-settings');
  };

  const settingTypes = [
    'string',
    'boolean',
    'integer',
    'decimal',
    'json',
    'text',
    'email',
    'url',
    'password'
  ];

  return (
    <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
      <Sidebar />
      
      {/* Container utama dengan margin left untuk sidebar */}
      <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
        <Navbar />
        
        {/* Main content dengan padding top untuk menghindari navbar */}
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
            <div className="text-left mb-8">
              <h1 className="text-2xl font-semibold text-gray-800 mb-2">Add Master Setting</h1>
            </div>

            <div className="flex gap-8">
              <div className="flex-1">
                <Form
                  form={form}
                  layout="vertical"
                  onFinish={handleSubmit}
                  initialValues={{
                    is_active: true,
                    is_encrypted: false,
                    setting_type: 'string'
                  }}
                >
                  <h3 className="text-lg font-medium text-gray-800 mb-4 border-b pb-2">Setting Information</h3>
                  
                  {/* First Row */}
                  <div className="flex gap-8 mb-4">
                    <div className="w-1/2">
                      <Form.Item
                        label="Initial"
                        name="initial"
                        rules={[
                          { required: true, message: 'Please input initial' },
                          { max: 10, message: 'Initial must be 10 characters or less' }
                        ]}
                      >
                        <Input 
                          placeholder="e.g., CRM"
                          style={{ 
                            borderRadius: '6px',
                            height: '40px',
                            fontSize: '14px'
                          }}
                        />
                      </Form.Item>
                    </div>

                    <div className="w-1/2">
                      <Form.Item
                        label="Setting Key"
                        name="setting_key"
                        rules={[
                          { required: true, message: 'Please input setting key' },
                          { pattern: /^[a-z0-9_]+$/, message: 'Only lowercase letters, numbers, and underscores allowed' }
                        ]}
                      >
                        <Input 
                          placeholder="e.g., crm_enabled"
                          style={{ 
                            borderRadius: '6px',
                            height: '40px',
                            fontSize: '14px'
                          }}
                        />
                      </Form.Item>
                    </div>
                  </div>

                  {/* Second Row */}
                  <div className="flex gap-8 mb-4">
                    <div className="w-1/2">
                      <Form.Item
                        label="Setting Value"
                        name="setting_value"
                        rules={[
                          { required: true, message: 'Please input setting value' }
                        ]}
                      >
                        <Input 
                          placeholder="e.g., true"
                          style={{ 
                            borderRadius: '6px',
                            height: '40px',
                            fontSize: '14px'
                          }}
                        />
                      </Form.Item>
                    </div>

                    <div className="w-1/2">
                      <Form.Item
                        label="Setting Type"
                        name="setting_type"
                        rules={[
                          { required: true, message: 'Please select setting type' }
                        ]}
                      >
                        <Select
                          placeholder="Select setting type"
                          style={{ 
                            height: '40px'
                          }}
                        >
                          {settingTypes.map(type => (
                            <Option key={type} value={type}>{type}</Option>
                          ))}
                        </Select>
                      </Form.Item>
                    </div>
                  </div>

                  {/* Third Row - Description */}
                  <div className="mb-4">
                    <Form.Item
                      label="Description"
                      name="description"
                      rules={[
                        { required: true, message: 'Please input description' }
                      ]}
                    >
                      <TextArea 
                        placeholder="e.g., Enable/disable CRM integration"
                        rows={3}
                        style={{ 
                          borderRadius: '6px',
                          fontSize: '14px'
                        }}
                      />
                    </Form.Item>
                  </div>

                  {/* Fourth Row - Switches */}
                  <div className="flex gap-8 mb-6">
                    <div className="w-1/2">
                      <Form.Item
                        label="Is Encrypted"
                        name="is_encrypted"
                        valuePropName="checked"
                      >
                        <div className="flex items-center gap-2">
                          <Switch />
                          <span className="text-sm text-gray-600">
                            Enable encryption for this setting value
                          </span>
                        </div>
                      </Form.Item>
                    </div>

                    <div className="w-1/2">
                      <Form.Item
                        label="Is Active"
                        name="is_active"
                        valuePropName="checked"
                      >
                        <div className="flex items-center gap-2">
                          <Switch defaultChecked />
                          <span className="text-sm text-gray-600">
                            Setting is active and can be used
                          </span>
                        </div>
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
                          backgroundColor: '#F97316',
                          borderColor: '#F97316',
                          borderRadius: '6px',
                          height: '40px',
                          paddingLeft: '24px',
                          paddingRight: '24px'
                        }}
                        className="hover:bg-orange-600"
                      >
                        Create Master Setting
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
        userName={createdSettingName}
        title="Master Setting Created Successfully!"
        message="has been created successfully."
      />
    </div>
  );
}