'use client';

import { useState, useEffect } from 'react';
import { Form, Button, Input, Space, message, Select, InputNumber, Switch } from 'antd';
import { LeftOutlined, FileTextOutlined, TagOutlined } from '@ant-design/icons';
import { useRouter } from 'next/navigation';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import SuccessModal from '@/app/components/dialog-box/dialog-box';

const { TextArea } = Input;
const { Option } = Select;

interface ItemGroup {
  id: number;
  name: string;
  description: string;
  created_at: string;
  updated_at: string;
}

interface ItemBrand {
  id: number;
  name: string;
  description: string;
  created_at: string;
  updated_at: string;
}

interface CreateItemData {
  item_code: string;
  item_name: string;
  short_name: string;
  stock_uom: string;
  weight_per_unit: number;
  disabled: boolean;
  item_category: string;
  item_group_id: number;
  item_brand_id: number;
  weight_per_crt: number;
}

export default function AddItemPage() {
  const router = useRouter();
  
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [createdItemName, setCreatedItemName] = useState('');
  
  // Dropdown options
  const [itemGroups, setItemGroups] = useState<ItemGroup[]>([]);
  const [itemBrands, setItemBrands] = useState<ItemBrand[]>([]);
  const [groupsLoading, setGroupsLoading] = useState(true);
  const [brandsLoading, setBrandsLoading] = useState(true);

  // Fetch item groups
  useEffect(() => {
    const fetchItemGroups = async () => {
      try {
        const response = await apiClient.get('/api/v1/item-groups');
        if (response.data.data) {
          setItemGroups(response.data.data);
        }
      } catch (error) {
        console.error('Error fetching item groups:', error);
      } finally {
        setGroupsLoading(false);
      }
    };

    fetchItemGroups();
  }, []);

  // Fetch item brands
  useEffect(() => {
    const fetchItemBrands = async () => {
      try {
        const response = await apiClient.get('/api/v1/item-brands');
        if (response.data.data) {
          setItemBrands(response.data.data);
        }
      } catch (error) {
        console.error('Error fetching item brands:', error);
      } finally {
        setBrandsLoading(false);
      }
    };

    fetchItemBrands();
  }, []);

  const handleSubmit = async (values: any) => {
    setLoading(true);
    try {
      // Prepare data
      const itemData: CreateItemData = {
        item_code: values.item_code,
        item_name: values.item_name,
        short_name: values.short_name,
        stock_uom: values.stock_uom,
        weight_per_unit: values.weight_per_unit,
        disabled: values.disabled || false,
        item_category: values.item_category,
        item_group_id: values.item_group_id,
        item_brand_id: values.item_brand_id,
        weight_per_crt: values.weight_per_crt

      };

      console.log('Creating item with data:', itemData);
      
      const response = await apiClient.post('/api/v1/items', itemData);
      
      console.log('Response:', response.data);
      
      if (response.data.status === 'success') {
        setCreatedItemName(values.item_name);
        setSuccessModalVisible(true);
        form.resetFields();
      } else {
        message.error(response.data.message || 'Failed to create item');
      }
    } catch (error: any) {
      console.error("Error creating item:", error);
      
      // Display backend error message
      if (error.response?.data) {
        const errorData = error.response.data;
        if (errorData.error) {
          message.error(`Creation failed: ${errorData.error}`);
        } else if (errorData.message) {
          message.error(`Error: ${errorData.message}`);
        } else {
          message.error('Failed to create item');
        }
      } else {
        message.error('Network error or server unavailable');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    router.push('/dashboard/item/item-list');
  };

  const handleSuccessModalOk = () => {
    setSuccessModalVisible(false);
    window.location.reload()
  };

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
              <h1 className="text-2xl font-semibold text-gray-800 mb-2">Add New Item</h1>
              <p className="text-gray-600">Create a new item for your inventory</p>
            </div>

            {/* Form Container */}
            <Form
              form={form}
              layout="vertical"
              onFinish={handleSubmit}
              initialValues={{
                disabled: false,
                weight_per_unit: 0
              }}
            >
              <div className="grid grid-cols-2 gap-8">
                {/* Kolom Kiri - Basic Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium text-gray-800 mb-4 border-b pb-2">
                    <FileTextOutlined className="mr-2" />
                    Basic Information
                  </h3>
                  
                  {/* Item Code */}
                  <Form.Item
                    label="Item Code"
                    name="item_code"
                    rules={[
                      { required: true, message: 'Please input item code!' },
                      { min: 3, message: 'Item code must be at least 3 characters!' },
                      { max: 50, message: 'Item code cannot exceed 50 characters!' }
                    ]}
                  >
                    <Input 
                      placeholder="e.g. ITM001"
                      style={{ 
                        borderRadius: '6px',
                        height: '40px',
                        fontSize: '14px'
                      }}
                    />
                  </Form.Item>

                  {/* Item Name */}
                  <Form.Item
                    label="Item Name"
                    name="item_name"
                    rules={[
                      { required: true, message: 'Please input item name!' },
                      { min: 3, message: 'Item name must be at least 3 characters!' },
                      { max: 200, message: 'Item name cannot exceed 200 characters!' }
                    ]}
                  >
                    <Input 
                      placeholder="e.g. Product Name"
                      style={{ 
                        borderRadius: '6px',
                        height: '40px',
                        fontSize: '14px'
                      }}
                    />
                  </Form.Item>

                  {/* Short Name */}
                  <Form.Item
                    label="Short Name"
                    name="short_name"
                    rules={[
                      { required: true, message: 'Please input short name!' },
                      { min: 2, message: 'Short name must be at least 2 characters!' },
                      { max: 50, message: 'Short name cannot exceed 50 characters!' }
                    ]}
                  >
                    <Input 
                      placeholder="e.g. Prod Name"
                      style={{ 
                        borderRadius: '6px',
                        height: '40px',
                        fontSize: '14px'
                      }}
                    />
                  </Form.Item>

                  {/* Stock UOM */}
                  <Form.Item
                    label="Stock UOM"
                    name="stock_uom"
                    rules={[
                      { required: true, message: 'Please input stock UOM!' }
                    ]}
                  >
                    <Select 
                      placeholder="Select UOM"
                      style={{ 
                        height: '40px'
                      }}
                    >
                      <Option value="Pcs">Pcs</Option>
                      <Option value="Krt">Krt</Option>
                      <Option value="Pac">Pac</Option>
                    </Select>
                  </Form.Item>

                  {/* Weight Per Unit */}
                  <Form.Item
                    label="Weight Per Unit (g)"
                    name="weight_per_unit"
                    rules={[
                      { required: true, message: 'Please input weight per unit!' }
                    ]}
                  >
                    <InputNumber 
                      placeholder="0.00"
                      min={0}
                      step={0.01}
                      precision={2}
                      style={{ 
                        borderRadius: '6px',
                        height: '40px',
                        fontSize: '14px',
                        width: '100%'
                      }}
                    />
                  </Form.Item>

                  <Form.Item
                    label="Weight Per Crt (Kg)"
                    name="weight_per_crt"
                    rules={[
                      { required: true, message: 'Please input weight per crt!' }
                    ]}
                  >
                    <InputNumber 
                      placeholder="0.00"
                      min={0}
                      step={0.01}
                      precision={2}
                      style={{ 
                        borderRadius: '6px',
                        height: '40px',
                        fontSize: '14px',
                        width: '100%'
                      }}
                    />
                  </Form.Item>


                </div>

                {/* Kolom Kanan - Classification & Status */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium text-gray-800 mb-4 border-b pb-2">
                    <TagOutlined className="mr-2" />
                    Classification & Status
                  </h3>
                  
                  {/* Item Category */}
                  <Form.Item
                    label="Item Category"
                    name="item_category"
                    rules={[
                      { required: true, message: 'Please input item category!' }
                    ]}
                  >
                   <Select 
                      placeholder="Select Category"
                      style={{ 
                        height: '40px'
                      }}
                    >
                      <Option value="Frozen">Frozen</Option>
                      <Option value="Dry">Dry</Option>
                    </Select>
                  </Form.Item>

                  {/* Item Group */}
                  <Form.Item
                    label="Item Group"
                    name="item_group_id"
                    rules={[
                      { required: true, message: 'Please select item group!' }
                    ]}
                  >
                    <Select 
                      placeholder="Select Item Group"
                      style={{ 
                        height: '40px'
                      }}
                      loading={groupsLoading}
                    >
                      {itemGroups.map(group => (
                        <Option key={group.id} value={group.id}>
                          {group.name}
                        </Option>
                      ))}
                    </Select>
                  </Form.Item>

                  {/* Item Brand */}
                  <Form.Item
                    label="Item Brand"
                    name="item_brand_id"
                    rules={[
                      { required: true, message: 'Please select item brand!' }
                    ]}
                  >
                    <Select 
                      placeholder="Select Item Brand"
                      style={{ 
                        height: '40px'
                      }}
                      loading={brandsLoading}
                    >
                      {itemBrands.map(brand => (
                        <Option key={brand.id} value={brand.id}>
                          {brand.name}
                        </Option>
                      ))}
                    </Select>
                  </Form.Item>

                  {/* Disabled Status */}
                  <Form.Item
                    label="Status"
                    name="disabled"
                    valuePropName="checked"
                  >
                    <div className="flex items-center space-x-2">
                      <Switch 
                        checkedChildren="Disabled" 
                        unCheckedChildren="Active"
                      />
                      <span className="text-sm text-gray-600">
                        {form.getFieldValue('disabled') ? 'Item will be disabled' : 'Item will be active'}
                      </span>
                    </div>
                  </Form.Item>

                  {/* Examples Box */}
                  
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
                    Create Item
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
        userName={createdItemName}
        title="Item Created Successfully!"
        message="has been created successfully."
      />
    </div>
  );
}