'use client';

import { useState, useEffect } from 'react';
import { Form, Button, Input, Select, Space, message, DatePicker, InputNumber } from 'antd';
import { LeftOutlined, ShoppingOutlined, DollarOutlined } from '@ant-design/icons';
import { useParams, useRouter } from 'next/navigation';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import SuccessModal from '@/app/components/dialog-box/dialog-box';
import dayjs from 'dayjs';

const { Option } = Select;

interface PriceList {
  id: number;
  name: string;
  description: string;
  created_at: string;
  created_by: number;
  updated_at: string;
  updated_by: number;
}

interface Item {
  id: number;
  item_code: string;
  item_name: string;
  uom: string;
}

interface ItemPrice {
  id: number;
  item_id: number;
  item_code: string;
  item_name: string;
  uom: string;
  price_list_id: number;
  price_list_rate: number;
  valid_from: string;
  valid_upto: string | null;
  is_active: boolean;
  created_at: string;
  created_by: number | null;
  updated_at: string;
  updated_by: number | null;
  price_list: PriceList;
}

interface ApiResponse {
  code: number;
  data: ItemPrice;
  message: string;
  status: string;
}

interface ItemsApiResponse {
  code: number;
  data: Item[];
  message: string;
  status: string;
}

interface PriceListsApiResponse {
  code: number;
  data: PriceList[];
  message: string;
  status: string;
}

export default function EditItemPricePage() {
  const params = useParams();
  const router = useRouter();
  const itemPriceId = params?.id as string;
  
  const [form] = Form.useForm();
  const [itemPrice, setItemPrice] = useState<ItemPrice | null>(null);
  const [loading, setLoading] = useState(false);
  const [itemPriceLoading, setItemPriceLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(true);
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [updatedItemName, setUpdatedItemName] = useState('');

  // Data states for dropdowns
  const [items, setItems] = useState<Item[]>([]);
  const [priceLists, setPriceLists] = useState<PriceList[]>([]);

  // UoM options - you can expand this list based on your business needs
  const uomOptions = [
    'Pcs','Krt'
  ];

  // Fetch dropdown data from APIs
  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    setDataLoading(true);
    console.log('Starting fetchAllData...');
    
    try {
      console.log('1. Fetching items...');
      try {
        const itemsResponse = await apiClient.get<ItemsApiResponse>('/api/v1/items');
        console.log('Items response:', itemsResponse);
        if (itemsResponse.data.data && itemsResponse.data.data.length > 0) {
          setItems(itemsResponse.data.data);
          console.log('Items set successfully:', itemsResponse.data.data.length);
        }
      } catch (itemError) {
        console.error('Items fetch failed:', itemError);
      }

      console.log('2. Fetching price lists...');
      try {
        const priceListsResponse = await apiClient.get<PriceListsApiResponse>('/api/v1/price-lists');
        console.log('Price lists response:', priceListsResponse);
        if (priceListsResponse.data.data && priceListsResponse.data.data.length > 0) {
          setPriceLists(priceListsResponse.data.data);
          console.log('Price lists set successfully:', priceListsResponse.data.data.length);
        }
      } catch (priceListError) {
        console.error('Price lists fetch failed:', priceListError);
      }

    } catch (error) {
      console.error('Error in fetchAllData:', error);
      message.error('Failed to fetch dropdown data');
    } finally {
      setDataLoading(false);
      console.log('fetchAllData completed');
    }
  };

  // Handle item selection and auto-fill
  const handleItemSelect = (itemId: number) => {
    console.log('Item selected with ID:', itemId);
    console.log('Looking for item in items array:', items);
    
    const selectedItem = items.find(item => item.id === itemId);
    console.log('Found item:', selectedItem);
    
    if (selectedItem) {
      console.log('Setting item fields:', {
        item_code: selectedItem.item_code,
        item_name: selectedItem.item_name,
        uom: selectedItem.uom
      });
      form.setFieldsValue({
        uom: selectedItem.uom
      });
      console.log('Form values after setting:', form.getFieldsValue());
    } else {
      console.log('Item not found with ID:', itemId);
    }
  };

  // Fetch Item Price data
  useEffect(() => {
    const fetchItemPrice = async () => {
      if (!itemPriceId) return;

      console.log(`Fetching Item Price with ID: ${itemPriceId}`);
      
      try {
        const response = await apiClient.get<ApiResponse>(`/api/v1/item-prices/${itemPriceId}`);
        console.log('Item Price Response:', response.data);
        
        const itemPriceData = response.data.data;
        if (itemPriceData) {
          setItemPrice(itemPriceData);
          
          // Set form values
          form.setFieldsValue({
            item_id: itemPriceData.item_id,
            uom: itemPriceData.uom,
            price_list_id: itemPriceData.price_list_id,
            price_list_rate: itemPriceData.price_list_rate,
            valid_from: itemPriceData.valid_from ? dayjs(itemPriceData.valid_from) : null,
            valid_upto: itemPriceData.valid_upto ? dayjs(itemPriceData.valid_upto) : null,
          });
        }
      } catch (error) {
        console.error("Error fetching Item Price:", error);
        message.error('Failed to load item price data');
      } finally {
        setItemPriceLoading(false);
      }
    };

    fetchItemPrice();
  }, [itemPriceId, form]);

  const handleSubmit = async (values: any) => {
    setLoading(true);
    try {
      const validFromDate = values.valid_from
        ? values.valid_from.format("YYYY-MM-DD")
        : "";

      const validUptoDate = values.valid_upto
        ? values.valid_upto.format("YYYY-MM-DD")
        : null;

      const itemPriceData = {
        item_id: values.item_id,
        uom: values.uom,
        price_list_id: values.price_list_id,
        price_list_rate: values.price_list_rate,
        valid_from: validFromDate,
        valid_upto: validUptoDate
      };
      
      console.log('Sending Item Price data:', JSON.stringify(itemPriceData, null, 2));
      
      const response = await apiClient.put(`/api/v1/item-prices/${itemPriceId}`, itemPriceData);
      
      console.log('Success Response:', response.data);
      
      if (response.data.status === 'success' || response.status === 200) {
        // Get the item name for success modal
        const selectedItem = items.find(item => item.id === values.item_id);
        setUpdatedItemName(selectedItem?.item_name || 'Item Price');
        setSuccessModalVisible(true);
        message.success('Item Price updated successfully!');
        
        // Refresh the data
        const updatedItemPriceResponse = await apiClient.get<ApiResponse>(`/api/v1/item-prices/${itemPriceId}`);
        setItemPrice(updatedItemPriceResponse.data.data);
      } else {
        message.error(response.data.message || 'Failed to update item price');
      }
    } catch (error: any) {
      console.error("Error updating Item Price:", error);
      
      if (error.response?.data) {
        const errorData = error.response.data;
        let errorMessage = 'Failed to update item price';
        
        if (typeof errorData === 'string') {
          errorMessage = errorData;
        } else if (errorData?.error) {
          errorMessage = `Update failed: ${errorData.error}`;
        } else if (errorData?.message) {
          errorMessage = `Error: ${errorData.message}`;
        } else if (errorData?.errors) {
          if (Array.isArray(errorData.errors)) {
            errorMessage = `Validation errors: ${errorData.errors.join(', ')}`;
          } else if (typeof errorData.errors === 'object') {
            const errorList = Object.entries(errorData.errors).map(([field, msg]) => `${field}: ${msg}`);
            errorMessage = `Validation errors: ${errorList.join(', ')}`;
          }
        }
        
        message.error(errorMessage);
      } else {
        message.error('Network error or server unavailable');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    router.push('/dashboard/item-price');
  };

  const handleSuccessModalOk = () => {
    setSuccessModalVisible(false);
    window.location.reload()
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  if (itemPriceLoading || dataLoading) {
    return (
      <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
          <Navbar />
          <main className="flex-1 overflow-y-auto p-6 pt-23">
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                <p className="mt-4 text-gray-600">Loading data...</p>
              </div>
            </div>
          </main>
        </div>
      </div>
    );
  }

  if (!itemPrice) {
    return (
      <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
          <Navbar />
          <main className="flex-1 overflow-y-auto p-6 pt-23">
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <h3 className="text-lg font-medium text-gray-800 mb-2">Item Price not found</h3>
                <p className="text-gray-600 mb-4">Item Price ID: {itemPriceId}</p>
                <Button onClick={handleBack}>Back to Item Prices</Button>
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
      
      <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
        <Navbar />
        
        <main className="flex-1 overflow-y-auto p-6 pt-23">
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

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
            <div className="text-center mb-8">
              <h1 className="text-2xl font-semibold text-gray-800 mb-2">Edit Item Price</h1>
              <p className="text-gray-600">Update pricing information for {itemPrice?.item_name || 'Loading...'}</p>
              <div className="mt-2 text-sm text-gray-500">
                Item Code: {itemPrice?.item_code || 'Loading...'}
              </div>
            </div>

            <Form
              form={form}
              layout="vertical"
              onFinish={handleSubmit}
            >
              <div className="grid grid-cols-2 gap-8 mb-8">
                <div className="space-y-4">
                  <h3 className="text-lg font-medium text-gray-800 mb-4 border-b pb-2">
                    <ShoppingOutlined className="mr-2" />
                    Item Information
                  </h3>
                  
                  <Form.Item
                    label="Item"
                    name="item_id"
                    rules={[
                      { required: true, message: 'Please select an item!' }
                    ]}
                  >
                    <Select 
                      placeholder="Select item"
                      style={{ 
                        height: '40px'
                      }}
                      showSearch
                      filterOption={(input: string, option: any) => {
                        if (option && option.children && typeof option.children === 'string') {
                          return option.children.toLowerCase().includes(input.toLowerCase());
                        }
                        return false;
                      }}
                      onChange={handleItemSelect}
                    >
                      {items.map(item => (
                        <Option key={item.id} value={item.id}>
                          {item.item_code ? `${item.item_code} - ${item.item_name}` : item.item_name}
                        </Option>
                      ))}
                    </Select>
                  </Form.Item>

                  <Form.Item
                    label="Unit of Measure (UoM)"
                    name="uom"
                    rules={[
                      { required: true, message: 'Please select UoM!' }
                    ]}
                  >
                    <Select
                      placeholder="Select UoM"
                      style={{ 
                        height: '40px'
                      }}
                    >
                      {uomOptions.map(uom => (
                        <Option key={uom} value={uom}>
                          {uom}
                        </Option>
                      ))}
                    </Select>
                  </Form.Item>

                  <Form.Item
                    label="Valid From"
                    name="valid_from"
                    rules={[
                      { required: true, message: 'Please select valid from date!' }
                    ]}
                  >
                    <DatePicker
                      format="YYYY-MM-DD"
                      placeholder="Select start date"
                      style={{ 
                        width: '100%',
                        height: '40px'
                      }}
                    />
                  </Form.Item>

                  <Form.Item
                    label="Valid Until"
                    name="valid_upto"
                  >
                    <DatePicker
                      format="YYYY-MM-DD"
                      placeholder="Select end date (optional)"
                      style={{ 
                        width: '100%',
                        height: '40px'
                      }}
                    />
                  </Form.Item>
                </div>

                <div className="space-y-4">
                  <h3 className="text-lg font-medium text-gray-800 mb-4 border-b pb-2">
                    <DollarOutlined className="mr-2" />
                    Pricing Information
                  </h3>
                  
                  <Form.Item
                    label="Price List"
                    name="price_list_id"
                    rules={[
                      { required: true, message: 'Please select price list!' }
                    ]}
                  >
                    <Select 
                      placeholder="Select price list"
                      style={{ 
                        height: '40px'
                      }}
                      showSearch
                      filterOption={(input: string, option: any) => {
                        if (option && option.children && typeof option.children === 'string') {
                          return option.children.toLowerCase().includes(input.toLowerCase());
                        }
                        return false;
                      }}
                    >
                      {priceLists.map(priceList => (
                        <Option key={priceList.id} value={priceList.id}>
                          {priceList.name} - {priceList.description}
                        </Option>
                      ))}
                    </Select>
                  </Form.Item>

                  <Form.Item
                    label="Price List Rate"
                    name="price_list_rate"
                    rules={[
                      { required: true, message: 'Please input price list rate!' },
                      { type: 'number', min: 0, message: 'Price must be greater than or equal to 0!' }
                    ]}
                  >
                    <InputNumber
                      placeholder="Enter price amount"
                      style={{ 
                        width: '100%',
                        height: '40px'
                      }}
                      min={0}
                      step={100}
                      formatter={value => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                      // parser={value => value!.replace(/\$\s?|(,*)/g, '')}
                    />
                  </Form.Item>


                  <div className="p-3 bg-gray-50 rounded-lg border border-gray-200 text-xs">
                    <p className="font-medium text-gray-700 mb-1">Debug Info:</p>
                    <p>Items loaded: {items.length}</p>
                    <p>Price Lists loaded: {priceLists.length}</p>
                    <p>Item Price ID: {itemPrice.id}</p>
                  </div>
                </div>
              </div>

              <div className="flex justify-between pt-6 border-t">
                <Button 
                  danger
                  onClick={() => {
                    if (window.confirm('Are you sure you want to delete this item price?')) {
                      message.info('Delete functionality to be implemented');
                    }
                  }}
                  style={{ 
                    borderRadius: '6px',
                    paddingLeft: '24px',
                    paddingRight: '24px'
                  }}
                >
                  Delete Item Price
                </Button>
                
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
                    Update Item Price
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

      <SuccessModal
        visible={successModalVisible}
        onOk={handleSuccessModalOk}
        userName={updatedItemName}
        title="Item Price Updated Successfully!"
        message="has been updated successfully."
      />
    </div>
  );
}