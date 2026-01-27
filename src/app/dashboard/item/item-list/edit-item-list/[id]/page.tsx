'use client';

import { useState, useEffect } from 'react';
import { Form, Button, Input, Space, message, Select, InputNumber, Switch, Spin } from 'antd';
import { LeftOutlined, FileTextOutlined, TagOutlined } from '@ant-design/icons';
import { useParams, useRouter } from 'next/navigation';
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

interface Item {
  id: number;
  item_code: string;
  item_name: string;
  short_name: string;
  stock_uom: string;
  weight_per_unit: number;
  weight_per_crt: number;
  disabled: boolean;
  item_category: string;
  item_group: ItemGroup;
  item_brand: ItemBrand;
  created_at: string;
  updated_at: string;
}

interface ItemResponse {
  message: string;
  status: string;
  data: Item;
}

interface UpdateItemData {
  item_code: string;
  item_name: string;
  short_name: string;
  stock_uom: string;
  weight_per_unit: number;
  weight_per_crt: number;
  disabled: boolean;
  item_category: string;
  item_group_id: number;
  item_brand_id: number;
}

export default function EditItemPage() {
  const params = useParams();
  const router = useRouter();
  const itemId = params?.id as string;
  
  const [form] = Form.useForm();
  const [item, setItem] = useState<Item | null>(null);
  const [loading, setLoading] = useState(false);
  const [itemLoading, setItemLoading] = useState(true);
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [updatedItemName, setUpdatedItemName] = useState('');
  
  // Dropdown options
  const [itemGroups, setItemGroups] = useState<ItemGroup[]>([]);
  const [itemBrands, setItemBrands] = useState<ItemBrand[]>([]);
  const [groupsLoading, setGroupsLoading] = useState(true);
  const [brandsLoading, setBrandsLoading] = useState(true);

  // State untuk track disabled status
  const [isDisabled, setIsDisabled] = useState(false);

  // Debug state item setiap kali berubah
  useEffect(() => {
    console.log("🔍 Current item state:", item);
    console.log("🔍 Item loading state:", itemLoading);
  }, [item, itemLoading]);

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
        message.error('Failed to fetch item groups');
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
        message.error('Failed to fetch item brands');
      } finally {
        setBrandsLoading(false);
      }
    };

    fetchItemBrands();
  }, []);

  // Fetch item data
  useEffect(() => {
    const fetchItem = async () => {
      if (!itemId) return;

      console.log(`📥 Fetching item with ID: ${itemId}`)
      
      try {
        const response = await apiClient.get<ItemResponse>(`/api/v1/items/${itemId}`);
        console.log(`✅ Response:`, response.data);
        
        const itemData = response.data.data;
        if (itemData) {
          console.log(`📦 Item data:`, itemData);
          setItem(itemData);
          setIsDisabled(itemData.disabled);

          // Set form values dengan data yang di-fetch
          form.setFieldsValue({
            item_code: itemData.item_code,
            item_name: itemData.item_name,
            short_name: itemData.short_name,
            stock_uom: itemData.stock_uom,
            weight_per_unit: itemData.weight_per_unit,
            weight_per_crt: itemData.weight_per_crt,
            disabled: itemData.disabled,
            item_category: itemData.item_category,
            item_group_id: itemData.item_group?.id,
            item_brand_id: itemData.item_brand?.id,
          });

          console.log('✅ Form values set successfully');
        }
      } catch (error: any) {
        console.error("❌ Error fetching item:", error);
        if (error.response?.status === 404) {
          message.error('Item not found');
        } else {
          message.error('Failed to load item data');
        }
      } finally {
        setItemLoading(false);
      }
    };

    fetchItem();
  }, [itemId, form]);

  const handleSubmit = async (values: any) => {
    setLoading(true);
    
    console.log('📝 Form values received:', values);
    console.log('📝 Current isDisabled state:', isDisabled);
    
    try {
      // Prepare data - gunakan state isDisabled yang sudah di-track
      const itemData: UpdateItemData = {
        item_code: values.item_code,
        item_name: values.item_name,
        short_name: values.short_name,
        stock_uom: values.stock_uom,
        weight_per_unit: Number(values.weight_per_unit),
        weight_per_crt: Number(values.weight_per_crt),
        disabled: isDisabled, // Gunakan state, bukan values.disabled
        item_category: values.item_category,
        item_group_id: Number(values.item_group_id),
        item_brand_id: Number(values.item_brand_id),
      };

      console.log('📤 Sending update with data:', itemData);
      
      const response = await apiClient.put(`/api/v1/items/${itemId}`, itemData);
      
      console.log('✅ Response:', response.data);
      
      if (response.data.status === 'success') {
        setUpdatedItemName(values.item_name);
        setSuccessModalVisible(true);
      } else {
        message.error(response.data.message || 'Failed to update item');
      }
    } catch (error: any) {
      console.error("❌ Error updating item:", error);
      
      // Display backend error message
      if (error.response?.data) {
        const errorData = error.response.data;
        if (errorData.error) {
          message.error(`Update failed: ${errorData.error}`);
        } else if (errorData.message) {
          message.error(`Error: ${errorData.message}`);
        } else {
          message.error('Failed to update item');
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

  // Handle switch change
  const handleDisabledChange = (checked: boolean) => {
    console.log('🔄 Switch changed to:', checked);
    setIsDisabled(checked);
    form.setFieldValue('disabled', checked);
  };

  // Loading state
  if (itemLoading || groupsLoading || brandsLoading) {
    return (
      <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
          <Navbar />
          <main className="flex-1 overflow-y-auto p-6 pt-23">
            <div className="flex items-center justify-center h-full">
              <Spin size="large" tip="Loading item data..." />
            </div>
          </main>
        </div>
      </div>
    );
  }

  // Item not found
  if (!item) {
    return (
      <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
          <Navbar />
          <main className="flex-1 overflow-y-auto p-6 pt-23">
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <h3 className="text-lg font-medium text-gray-800 mb-2">Item not found</h3>
                <p className="text-gray-600 mb-4">Item ID: {itemId}</p>
                <Button type="primary" onClick={handleBack}>Back to Item List</Button>
              </div>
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
              <h1 className="text-2xl font-semibold text-gray-800 mb-2">Edit Item</h1>
              <p className="text-gray-600">Update information for {item?.item_name}</p>
              <div className="mt-2 text-sm text-gray-500">
                Item Code: {item?.item_code} | Item ID: {item?.id}
              </div>
            </div>

            {/* Form Container */}
            <Form
              form={form}
              layout="vertical"
              onFinish={handleSubmit}
              onValuesChange={(changedValues, allValues) => {
                console.log('📋 Form values changed:', changedValues);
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

                  {/* Weight Per Crt */}
                  <Form.Item
                    label="Weight Per Crt (Kg)"
                    name="weight_per_crt"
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
                        checked={isDisabled}
                        onChange={handleDisabledChange}
                        checkedChildren="Disabled" 
                        unCheckedChildren="Active"
                      />
                      <span className="text-sm text-gray-600">
                        {isDisabled ? 'Item is disabled' : 'Item is active'}
                      </span>
                    </div>
                  </Form.Item>

                  {/* Item Info Box */}
                  {item.created_at && (
                    <div className="p-4 bg-gray-50 rounded-lg mt-6 border border-gray-200">
                      <h4 className="text-sm font-medium text-gray-700 mb-3">Item Information</h4>
                      <div className="space-y-2 text-xs text-gray-600">
                        <div className="flex justify-between">
                          <span>Created:</span>
                          <span className="font-medium text-gray-800">
                            {new Date(item.created_at).toLocaleDateString('id-ID', { 
                              year: 'numeric', 
                              month: 'short', 
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </span>
                        </div>
                        {item.updated_at && (
                          <div className="flex justify-between">
                            <span>Last Updated:</span>
                            <span className="font-medium text-gray-800">
                              {new Date(item.updated_at).toLocaleDateString('id-ID', { 
                                year: 'numeric', 
                                month: 'short', 
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </span>
                          </div>
                        )}
                        <div className="flex justify-between pt-2 border-t border-gray-200">
                          <span>Current Status:</span>
                          <span className={`font-medium ${!isDisabled ? 'text-green-600' : 'text-red-600'}`}>
                            {!isDisabled ? 'Active' : 'Disabled'}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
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
                    Update Item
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
        userName={updatedItemName}
        title="Item Updated Successfully!"
        message="has been updated successfully."
      />
    </div>
  );
}