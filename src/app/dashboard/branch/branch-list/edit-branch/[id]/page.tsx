'use client';

import { useState, useEffect } from 'react';
import { Form, Button, Input, Space, message, Spin, Select } from 'antd';
import { LeftOutlined, FileTextOutlined } from '@ant-design/icons';
import { useRouter, useParams } from 'next/navigation';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import SuccessModal from '@/app/components/dialog-box/dialog-box';

const { TextArea } = Input;
const { Option } = Select;

interface UpdateBranchData {
  code: string;
  name: string;
  address: string;
  distributor_id: number;
  distributor_code: string;
}

interface Branch {
  id: number;
  code: string;
  name: string;
  address: string;
  distributor_id: number;
  distributor_code: string;
  created_at: string;
  created_by: number;
  updated_at: string;
  updated_by: number;
  deleted_at: string | null;
  deleted_by: number | null;
}

interface Distributor {
  id: number;
  name: string;
  code: string;
}

interface ApiResponse {
  code: number;
  data: Branch;
  message: string;
  status: string;
}

export default function EditBranchPage() {
  const router = useRouter();
  const params = useParams();
  const branchId = params.id;
  
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(true);
  const [distributorLoading, setDistributorLoading] = useState(false);
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [updatedBranchName, setUpdatedBranchName] = useState('');
  const [branchData, setBranchData] = useState<Branch | null>(null);
  const [distributor, setDistributor] = useState<Distributor[]>([]);

  useEffect(() => {
    fetchDistributor();
  }, []);

  // Perbaikan function name dan logic
  const handleDistributorSelect = (distributorId: number) => {
    const selectedDistributor = distributor.find(dist => dist.id === distributorId);
    if (selectedDistributor) {
      form.setFieldsValue({
        distributor_id: selectedDistributor.id,
        distributor_code: selectedDistributor.code
      });
    }
  };

  // Perbaikan function name dan API handling
  const fetchDistributor = async () => {
    setDistributorLoading(true);
    try {
      const response = await apiClient.get('/api/v1/distributors');

      console.log('Full API response:', response.data);

      // Perbaikan: data ada di response.data.data.data (nested)
      if (response.data.status === 'success') {
        const distributorData = response.data.data.data || [];
        console.log('Distributor data:', distributorData);
        setDistributor(distributorData);
      } else {
        message.error(response.data.message || 'Failed to fetch distributors');
      }
    } catch (error: any) {
      console.error('Error fetching distributors:', error);
      message.error('Failed to fetch distributors');
    } finally {
      setDistributorLoading(false);
    }
  };

  // Fetch branch data by ID
  useEffect(() => {
    const fetchBranchData = async () => {
      try {
        setFetchLoading(true);
        const response = await apiClient.get<ApiResponse>(`/api/v1/branches/${branchId}`);
        
        if (response.data.status === 'success') {
          const branch = response.data.data;
          setBranchData(branch);
          
          // Pre-fill form with existing data
          form.setFieldsValue({
            code: branch.code,
            name: branch.name,
            address: branch.address,
            distributor_id: branch.distributor_id,
            distributor_code: branch.distributor_code,
          });
        } else {
          message.error('Failed to fetch branch data');
          router.push('/dashboard/branch/branch-list');
        }
      } catch (error: any) {
        console.error('Error fetching branch data:', error);
        message.error('Failed to fetch branch data');
        router.push('/dashboard/branch/branch-list');
      } finally {
        setFetchLoading(false);
      }
    };

    if (branchId) {
      fetchBranchData();
    }
  }, [branchId, form, router]);

  const handleSubmit = async (values: any) => {
    setLoading(true);
    try {
      // Include distributor_id dalam data yang dikirim
      const branchData: UpdateBranchData = {
        code: values.code,
        name: values.name,
        address: values.address,
        distributor_id: values.distributor_id,
        distributor_code: values.distributor_code,
      };

      console.log('Updating branch with data:', branchData);
      
      const response = await apiClient.put(`/api/v1/branches/${branchId}`, branchData);
      
      console.log('Response:', response.data);
      
      if (response.data.status === 'success') {
        setUpdatedBranchName(values.name);
        setSuccessModalVisible(true);
      } else {
        message.error(response.data.message || 'Failed to update branch');
      }
    } catch (error: any) {
      console.error("Error updating branch:", error);
      
      // Display backend error message
      if (error.response?.data) {
        const errorData = error.response.data;
        if (errorData.error) {
          message.error(`Update failed: ${errorData.error}`);
        } else if (errorData.message) {
          message.error(`Error: ${errorData.message}`);
        } else {
          message.error('Failed to update branch');
        }
      } else {
        message.error('Network error or server unavailable');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    router.push('/dashboard/branch/branch-list');
  };

  const handleSuccessModalOk = () => {
    setSuccessModalVisible(false);
    router.push('/dashboard/branch/branch-list');
  };

  // Show loading spinner while fetching data
  if (fetchLoading) {
    return (
      <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
        <Sidebar />
        
        <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
          <Navbar />
          
          <main className="flex-1 overflow-y-auto p-6 pt-23 flex items-center justify-center">
            <div className="text-center">
              <Spin size="large" />
              <p className="mt-4 text-gray-600">Loading branch data...</p>
            </div>
          </main>
        </div>
      </div>
    );
  }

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
            <div className="text-center mb-8">
              <h1 className="text-2xl font-semibold text-gray-800 mb-2">Edit Branch</h1>
              <p className="text-gray-600">
                Update information for {branchData?.name} ({branchData?.code})
              </p>
            </div>

            {/* Form Container */}
            <Form
              form={form}
              layout="vertical"
              onFinish={handleSubmit}
            >
              <div className="grid grid-cols-2 gap-8">
                {/* Kolom Kiri - Basic Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium text-gray-800 mb-4 border-b pb-2">
                    <FileTextOutlined className="mr-2" />
                    Branch Information
                  </h3>
                  
                  {/* Branch Code */}
                  <Form.Item
                    label="Branch Code"
                    name="code"
                    rules={[
                      { required: true, message: 'Please input branch code!' },
                      { min: 3, message: 'Branch code must be at least 3 characters!' },
                      { max: 20, message: 'Branch code cannot exceed 20 characters!' },
                      { pattern: /^[A-Z0-9]+$/, message: 'Branch code must contain only uppercase letters and numbers!' }
                    ]}
                  >
                    <Input 
                      placeholder="e.g. BRC001"
                      style={{ 
                        borderRadius: '6px',
                        height: '40px',
                        fontSize: '14px'
                      }}
                      onChange={(e) => {
                        // Auto uppercase
                        e.target.value = e.target.value.toUpperCase();
                      }}
                    />
                  </Form.Item>

                  {/* Branch Name */}
                  <Form.Item
                    label="Branch Name"
                    name="name"
                    rules={[
                      { required: true, message: 'Please input branch name!' },
                      { min: 3, message: 'Branch name must be at least 3 characters!' },
                      { max: 100, message: 'Branch name cannot exceed 100 characters!' }
                    ]}
                  >
                    <Input 
                      placeholder="e.g. Jakarta Pusat"
                      style={{ 
                        borderRadius: '6px',
                        height: '40px',
                        fontSize: '14px'
                      }}
                    />
                  </Form.Item>

                  {/* Distributor Selection */}
                  <Form.Item
                    label="Distributor"
                    name="distributor_id"
                    rules={[
                      { required: true, message: 'Please select distributor!' }
                    ]}
                  >
                    <Select 
                      placeholder="Select distributor"
                      style={{ 
                        height: '40px'
                      }}
                      showSearch
                      loading={distributorLoading}
                      filterOption={(input: string, option: any) => {
                        if (option && option.children && typeof option.children === 'string') {
                          return option.children.toLowerCase().includes(input.toLowerCase());
                        }
                        return false;
                      }}
                      onChange={handleDistributorSelect}
                      onDropdownVisibleChange={(open) => {
                        if (open) {
                          console.log('🔽 Distributor dropdown opened, available distributors:', distributor);
                        }
                      }}
                    >
                      {distributor.map(dist => {
                        console.log('👤 Rendering distributor option:', dist);
                        return (
                          <Option key={dist.id} value={dist.id}>
                            {dist.code} - {dist.name}
                          </Option>
                        );
                      })}
                    </Select>
                  </Form.Item>

                  {/* Distributor Code */}
                  <Form.Item
                    label="Distributor Code"
                    name="distributor_code"
                    rules={[
                      { required: true, message: 'Distributor code is required!' },
                      { min: 2, message: 'Distributor code must be at least 2 characters!' },
                      { max: 20, message: 'Distributor code cannot exceed 20 characters!' }
                    ]}
                  >
                    <Input 
                      placeholder="e.g. DIST001"
                      style={{ 
                        borderRadius: '6px',
                        height: '40px',
                        fontSize: '14px'
                      }}
                      onChange={(e) => {
                        e.target.value = e.target.value.toUpperCase();
                      }}
                    />
                  </Form.Item>
                </div>

                {/* Kolom Kanan - Address Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium text-gray-800 mb-4 border-b pb-2">
                    Address Information
                  </h3>
                  
                  {/* Address */}
                  <Form.Item
                    label="Branch Address"
                    name="address"
                    rules={[
                      { required: true, message: 'Please input branch address!' },
                      { min: 10, message: 'Address must be at least 10 characters!' },
                      { max: 500, message: 'Address cannot exceed 500 characters!' }
                    ]}
                  >
                    <TextArea 
                      placeholder="e.g. Jl. Sudirman No. 123, Jakarta Pusat, DKI Jakarta 10310"
                      rows={6}
                      showCount
                      maxLength={500}
                      style={{ 
                        borderRadius: '6px',
                        fontSize: '14px'
                      }}
                    />
                  </Form.Item>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex justify-end mt-8 pt-6 border-t">
                <Space>
                  <Button 
                    onClick={handleBack}
                    size="large"
                    style={{ 
                      borderRadius: '6px',
                      paddingLeft: '32px',
                      paddingRight: '32px'
                    }}
                  >
                    Cancel
                  </Button>
                  <Button 
                    type="primary" 
                    htmlType="submit"
                    loading={loading}
                    size="large"
                    style={{ 
                      backgroundColor: '#1890ff',
                      borderRadius: '6px',
                      paddingLeft: '32px',
                      paddingRight: '32px'
                    }}
                  >
                    Update Branch
                  </Button>
                </Space>
              </div>
            </Form>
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
        userName={updatedBranchName}
        title="Branch Updated Successfully!"
        message="has been updated successfully."
      />
    </div>
  );
}