'use client';

import { useState, useEffect } from 'react';
import { Form, Button, Input, Select, Space, message, DatePicker, Table, Tag, Modal, Popconfirm, InputNumber, Spin } from 'antd';
import { LeftOutlined, CalendarOutlined, EditOutlined, DeleteOutlined, PlusOutlined, ProductOutlined, CheckOutlined, SaveOutlined } from '@ant-design/icons';
import { useRouter, useParams } from 'next/navigation';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import SuccessModal from '@/app/components/dialog-box/dialog-box';
import dayjs from 'dayjs';

const { Option } = Select;
const { TextArea } = Input;

interface StockEntryItem {
  tempId?: string;
  item_id: string;
  uom_name: string;
  qty: string;
  rate: string;
  amount: string;
  remarks: string;
}

interface UpdateStockEntryData {
  entry_type: string;
  entry_date: string;
  from_warehouse_id?: number;
  to_warehouse_id?: number;
  customer_id?: number;
  remarks: string;
  items: Omit<StockEntryItem, 'tempId' | 'uom_name'>[];
}

interface StockEntryData {
  id: number;
  entry_no: string;
  entry_type: string;
  status: string;
  from_warehouse_id: number | null;
  from_warehouse_name: string;
  to_warehouse_id: number | null;
  to_warehouse_name: string;
  customer_id: number | null;
  customer_name: string;
  entry_date: string;
  remarks: string;
  items: Array<{
    id: number;
    item_id: number;
    item_name: string;
    qty: number;
    uom_id: number;
    uom_name: string;
    conversion_factor: number;
    base_qty: number;
    rate: number;
    amount: number;
  }>;
}

interface Warehouse {
  id: number;
  warehouse_code: string;
  warehouse_name: string;
  customer_id: number;
  address: string;
  warehouse_type: string;
  active: boolean;
  customer: {
    id: number;
    code: string;
    name: string;
  };
}

interface Customer {
  id: number;
  code: string;
  name: string;
  address: string;
  phone: string;
  email: string;
}

interface Item {
  id: number;
  item_code: string;
  item_name: string;
  short_name: string;
  stock_uom: string;
  weight_per_unit: number;
  disabled: boolean;
  item_category: string;
  item_group: {
    id: number;
    name: string;
    description: string;
  };
  item_brand: {
    id: number;
    name: string;
    description: string;
  };
  uom_conversions: Array<{
    id: number;
    uom_from: { id: number; name: string };
    uom_to: { id: number; name: string };
    conversion_factor: number;
    is_default: boolean;
  }>;
}

export default function EditStockEntryPage() {
  const router = useRouter();
  const params = useParams();
  const stockEntryId = params?.id as string;
  
  const [form] = Form.useForm();
  const [itemForm] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [updatedStockEntryNo, setUpdatedStockEntryNo] = useState('');
  const [itemModalVisible, setItemModalVisible] = useState(false);
  const [editingItemIndex, setEditingItemIndex] = useState<number | null>(null);
  const [stockEntryItems, setStockEntryItems] = useState<StockEntryItem[]>([]);
  const [originalStockEntryData, setOriginalStockEntryData] = useState<StockEntryData | null>(null);

  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [warehousesLoading, setWarehousesLoading] = useState(false);
  const [customersLoading, setCustomersLoading] = useState(false);
  const [itemsLoading, setItemsLoading] = useState(false);

  // Fetch existing stock entry data
  const fetchStockEntryData = async () => {
    if (!stockEntryId) {
      message.error('Stock Entry ID not found');
      router.push('/dashboard/inventory/stock-entry-list');
      return;
    }

    try {
      const response = await apiClient.get(`/api/v1/stock-entries/${stockEntryId}`);
      
      if (response.data.code === 200 || response.data.status === 'success') {
        const stockEntryData = response.data.data;
        setOriginalStockEntryData(stockEntryData);
        
        form.setFieldsValue({
          entry_type: stockEntryData.entry_type,
          entry_date: stockEntryData.entry_date && stockEntryData.entry_date !== '0001-01-01' 
            ? dayjs(stockEntryData.entry_date) 
            : dayjs(),
          from_warehouse_id: stockEntryData.from_warehouse_id,
          to_warehouse_id: stockEntryData.to_warehouse_id,
          customer_id: stockEntryData.customer_id,
          remarks: stockEntryData.remarks || '',
        });

        const itemsWithTempId = stockEntryData.items?.map((item: any, index: number) => ({
          tempId: `existing_${index}_${Date.now()}`,
          item_id: item.item_id.toString(),
          uom_name: item.uom_name || 'PCS',
          qty: (item.qty || 0).toString(),
          rate: (item.rate || 0).toString(),
          amount: (item.amount || 0).toString(),
          remarks: ''
        })) || [];
        
        setStockEntryItems(itemsWithTempId);
        
      } else {
        message.error('Failed to fetch stock entry data');
        router.push('/dashboard/inventory/stock-entry-list');
      }
    } catch (error) {
      console.error('Error fetching stock entry data:', error);
      message.error('Failed to fetch stock entry data');
      router.push('/dashboard/inventory/stock-entry-list');
    } finally {
      setPageLoading(false);
    }
  };

  const fetchWarehouses = async () => {
    setWarehousesLoading(true);
    try {
      const response = await apiClient.get('/api/v1/warehouses');
      if (response.data.code === 200) {
        setWarehouses(response.data.data);
      } else {
        message.error('Failed to fetch warehouses');
      }
    } catch (error) {
      console.error('Error fetching warehouses:', error);
      message.error('Failed to fetch warehouses');
    } finally {
      setWarehousesLoading(false);
    }
  };

  const fetchCustomers = async () => {
    setCustomersLoading(true);
    try {
      const response = await apiClient.get('/api/v1/customers');
      if (response.data.code === 200) {
        setCustomers(response.data.data);
      } else {
        message.error('Failed to fetch customers');
      }
    } catch (error) {
      console.error('Error fetching customers:', error);
      message.error('Failed to fetch customers');
    } finally {
      setCustomersLoading(false);
    }
  };

  const fetchItems = async () => {
    setItemsLoading(true);
    try {
      const response = await apiClient.get('/api/v1/items');
      if (response.data.code === 200) {
        setItems(response.data.data);
      } else {
        message.error('Failed to fetch items');
      }
    } catch (error) {
      console.error('Error fetching items:', error);
      message.error('Failed to fetch items');
    } finally {
      setItemsLoading(false);
    }
  };

  useEffect(() => {
    Promise.all([
      fetchStockEntryData(),
      fetchWarehouses(),
      fetchCustomers(),
      fetchItems()
    ]);
  }, [stockEntryId]);

  const handleItemSelect = (itemId: number) => {
    const selectedItem = items.find(item => item.id === itemId);
    if (selectedItem) {
      itemForm.setFieldsValue({
        uom_name: selectedItem.stock_uom
      });
    }
  };

  const calculateAmount = (qty: string, rate: string) => {
    const qtyVal = parseFloat(qty) || 0;
    const rateVal = parseFloat(rate) || 0;
    const amount = qtyVal * rateVal;
    
    return {
      amount: amount.toString()
    };
  };

  const handleUpdate = async (values: any) => {
    if (stockEntryItems.length === 0) {
      message.error('Please add at least one item');
      return;
    }

    setLoading(true);
    try {
      const entryDate = values.entry_date ? values.entry_date.format('YYYY-MM-DD') : "";

      const mappedItems = stockEntryItems.map(item => {
        const { tempId, uom_name, ...itemData } = item;
        return {
          item_id: itemData.item_id,
          qty: itemData.qty,
          rate: itemData.rate,
          amount: itemData.amount,
          remarks: itemData.remarks
        };
      });

      const stockEntryData: UpdateStockEntryData = {
        entry_type: values.entry_type,
        entry_date: entryDate,
        remarks: values.remarks || "",
        items: mappedItems
      };

      if (values.entry_type === 'SellIn' && values.customer_id) {
        stockEntryData.customer_id = parseInt(values.customer_id);
      }
      
      if (values.from_warehouse_id) {
        stockEntryData.from_warehouse_id = parseInt(values.from_warehouse_id);
      }
      
      if (values.to_warehouse_id) {
        stockEntryData.to_warehouse_id = parseInt(values.to_warehouse_id);
      }

      console.log('Updating Stock Entry with data:', JSON.stringify(stockEntryData, null, 2));
      
      const response = await apiClient.put(`/api/v1/stock-entries/${stockEntryId}`, stockEntryData);
      
      console.log('Success Response:', response.data);
      
      if (response.data.status === 'success' || response.status === 200 || response.status === 204) {
        const entryNo = response.data.data?.entry_no || originalStockEntryData?.entry_no || 'Stock Entry';
        setUpdatedStockEntryNo(entryNo);
        setSuccessModalVisible(true);
        message.success('Stock Entry updated successfully!');
        fetchStockEntryData();
      } else {
        message.error(response.data.message || 'Failed to update stock entry');
      }
    } catch (error: any) {
      console.error("Error updating Stock Entry:", error);
      
      if (error.response?.data) {
        console.error('Error Data:', error.response.data);
        const errorData = error.response.data;
        
        let errorMessage = 'Failed to update stock entry';
        
        if (errorData.error) {
          errorMessage = `Update failed: ${errorData.error}`;
        } else if (errorData.message) {
          errorMessage = `Error: ${errorData.message}`;
        } else if (errorData.errors) {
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

  const handleSubmit = async () => {
    if (!stockEntryId) {
      message.error('Stock Entry ID not found');
      return;
    }

    setSubmitLoading(true);
    try {
      console.log('Submitting Stock Entry with ID:', stockEntryId);
      
      const response = await apiClient.post(`/api/v1/stock-entries/${stockEntryId}/submit`);
      
      console.log('Submit Response:', response.data);
      
      if (response.data.status === 'success' || response.status === 200) {
        message.success('Stock Entry submitted successfully!');
        fetchStockEntryData();
      } else {
        message.error(response.data.message || 'Failed to submit stock entry');
      }
    } catch (error: any) {
      console.error("Error submitting Stock Entry:", error);
      
      if (error.response?.data) {
        console.error('Error Data:', error.response.data);
        const errorData = error.response.data;
        
        let errorMessage = 'Failed to submit stock entry';
        
        if (errorData.error) {
          errorMessage = `Submit failed: ${errorData.error}`;
        } else if (errorData.message) {
          errorMessage = `Error: ${errorData.message}`;
        }
        
        message.error(errorMessage);
      } else {
        message.error('Network error or server unavailable');
      }
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleAddItem = () => {
    setEditingItemIndex(null);
    itemForm.resetFields();
    setItemModalVisible(true);
  };

  const handleEditItem = (index: number) => {
    const item = stockEntryItems[index];
    setEditingItemIndex(index);
    itemForm.setFieldsValue({
      item_id: parseInt(item.item_id),
      uom_name: item.uom_name,
      qty: parseFloat(item.qty),
      rate: parseFloat(item.rate),
      amount: item.amount,
      remarks: item.remarks
    });
    setItemModalVisible(true);
  };

  const handleItemSubmit = (values: any) => {
    const calculations = calculateAmount(
      values.qty, 
      values.rate
    );

    const newItem: StockEntryItem = {
      tempId: editingItemIndex !== null ? stockEntryItems[editingItemIndex].tempId : Date.now().toString(),
      item_id: values.item_id.toString(),
      uom_name: values.uom_name,
      qty: values.qty.toString(),
      rate: values.rate.toString(),
      amount: calculations.amount,
      remarks: values.remarks || '',
    };

    if (editingItemIndex !== null) {
      const updatedItems = [...stockEntryItems];
      updatedItems[editingItemIndex] = newItem;
      setStockEntryItems(updatedItems);
      message.success('Item updated successfully');
    } else {
      setStockEntryItems([...stockEntryItems, newItem]);
      message.success('Item added successfully');
    }

    setItemModalVisible(false);
    itemForm.resetFields();
  };

  const handleDeleteItem = (index: number) => {
    const updatedItems = stockEntryItems.filter((_, i) => i !== index);
    setStockEntryItems(updatedItems);
    message.success('Item deleted successfully');
  };

  const handleBack = () => {
    router.push('/dashboard/inventory/stock-entry-list');
  };

  const handleSuccessModalOk = () => {
    setSuccessModalVisible(false);
    router.push('/dashboard/inventory/stock-entry-list');
  };

  const getItemName = (itemId: string) => {
    const item = items.find(item => item.id.toString() === itemId);
    if (item) {
      return `${item.item_code} - ${item.item_name}`;
    }
    
    if (originalStockEntryData?.items) {
      const originalItem = originalStockEntryData.items.find(d => d.item_id.toString() === itemId);
      if (originalItem) {
        return originalItem.item_name;
      }
    }
    
    return itemId;
  };

  const isStatusSubmitted = originalStockEntryData?.status === 'submitted';
  const isStatusDraft = originalStockEntryData?.status === 'draft';

  if (pageLoading) {
    return (
      <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
          <Navbar />
          <main className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <Spin size="large" />
              <p className="mt-4 text-gray-600">Loading stock entry data...</p>
            </div>
          </main>
        </div>
      </div>
    );
  }

  const columns = [
    {
      title: 'NO',
      dataIndex: 'index',
      key: 'index',
      width: 60,
      render: (_: any, __: any, index: number) => index + 1,
    },
    {
      title: 'ITEM',
      dataIndex: 'item_id',
      key: 'item_id',
      width: 250,
      render: (itemId: string) => (
        <div>
          <div className="font-medium">{getItemName(itemId)}</div>
          <div className="text-xs text-gray-500">ID: {itemId}</div>
        </div>
      ),
    },
    {
      title: 'UOM',
      dataIndex: 'uom_name',
      key: 'uom_name',
      width: 80,
      render: (uom: string) => (
        <Tag color="blue">{uom}</Tag>
      ),
    },
    {
      title: 'QTY',
      dataIndex: 'qty',
      key: 'qty',
      width: 100,
      render: (qty: string) => parseFloat(qty).toLocaleString(),
    },
    {
      title: 'RATE',
      dataIndex: 'rate',
      key: 'rate',
      width: 120,
      render: (rate: string) => `Rp ${parseFloat(rate).toLocaleString()}`,
    },
    {
      title: 'AMOUNT',
      dataIndex: 'amount',
      key: 'amount',
      width: 150,
      render: (amount: string) => `Rp ${parseFloat(amount).toLocaleString()}`,
    },
    {
      title: 'REMARKS',
      dataIndex: 'remarks',
      key: 'remarks',
      width: 150,
      render: (remarks: string) => remarks || '-',
    },
    {
      title: 'ACTION',
      key: 'action',
      width: 120,
      render: (_: any, __: any, index: number) => (
        <Space>
          <Button 
            type="primary" 
            size="small" 
            icon={<EditOutlined />}
            onClick={() => handleEditItem(index)}
            disabled={isStatusSubmitted}
          >
            Edit
          </Button>
          <Popconfirm
            title="Are you sure to delete this item?"
            onConfirm={() => handleDeleteItem(index)}
            okText="Yes"
            cancelText="No"
            disabled={isStatusSubmitted}
          >
            <Button 
              danger 
              size="small" 
              icon={<DeleteOutlined />}
              disabled={isStatusSubmitted}
            >
              Delete
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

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
              <h1 className="text-2xl font-semibold text-gray-800 mb-2">Edit Stock Entry</h1>
              <p className="text-gray-600">Update the information for stock entry #{originalStockEntryData?.entry_no}</p>
              {originalStockEntryData?.status && (
                <div className="mt-2">
                  <Tag 
                    color={originalStockEntryData.status === 'draft' ? 'orange' : originalStockEntryData.status === 'submitted' ? 'green' : 'blue'}
                    className="text-sm px-3 py-1"
                  >
                    Status: {originalStockEntryData.status.toUpperCase()}
                  </Tag>
                </div>
              )}
            </div>

            <Form
              form={form}
              layout="vertical"
              onFinish={handleUpdate}
              disabled={isStatusSubmitted}
            >
              <div className="grid grid-cols-2 gap-8 mb-8">
                <div className="space-y-4">
                  <h3 className="text-lg font-medium text-gray-800 mb-4 border-b pb-2">
                    <CalendarOutlined className="mr-2" />
                    Stock Entry Information
                  </h3>
                  
                  <Form.Item
                    label="Entry Type"
                    name="entry_type"
                    rules={[{ required: true, message: 'Please select entry type!' }]}
                  >
                    <Select
                      placeholder="Select entry type"
                      style={{ height: '40px' }}
                    >
                      <Option value="SellIn">Sell In</Option>
                      <Option value="Transfer">Transfer</Option>
                      <Option value="Adjustment">Adjustment</Option>
                      <Option value="Return">Return</Option>
                    </Select>
                  </Form.Item>

                  <Form.Item
                    label="Entry Date"
                    name="entry_date"
                    rules={[{ required: true, message: 'Please select entry date!' }]}
                  >
                    <DatePicker
                      format="YYYY-MM-DD"
                      placeholder="Select entry date"
                      style={{ width: '100%', height: '40px' }}
                    />
                  </Form.Item>

                  <Form.Item
                    label="From Warehouse"
                    name="from_warehouse_id"
                  >
                    <Select
                      placeholder="Select from warehouse (optional)"
                      loading={warehousesLoading}
                      style={{ height: '40px' }}
                      allowClear
                      showSearch
                      filterOption={(input, option) =>
                        (option?.children as unknown as string)?.toLowerCase().includes(input.toLowerCase())
                      }
                    >
                      {warehouses.map(warehouse => (
                        <Option key={warehouse.id} value={warehouse.id}>
                          {warehouse.warehouse_code} - {warehouse.warehouse_name}
                        </Option>
                      ))}
                    </Select>
                  </Form.Item>

                  <Form.Item
                    label="To Warehouse"
                    name="to_warehouse_id"
                  >
                    <Select
                      placeholder="Select to warehouse (optional)"
                      loading={warehousesLoading}
                      style={{ height: '40px' }}
                      allowClear
                      showSearch
                      filterOption={(input, option) =>
                        (option?.children as unknown as string)?.toLowerCase().includes(input.toLowerCase())
                      }
                    >
                      {warehouses.map(warehouse => (
                        <Option key={warehouse.id} value={warehouse.id}>
                          {warehouse.warehouse_code} - {warehouse.warehouse_name}
                        </Option>
                      ))}
                    </Select>
                  </Form.Item>
                </div>

                <div className="space-y-4">
                  <h3 className="text-lg font-medium text-gray-800 mb-4 border-b pb-2">
                    Additional Information
                  </h3>
                  
                  {originalStockEntryData && (
                    <div className="p-3 bg-gray-50 rounded-lg border">
                      <h4 className="text-sm font-medium text-gray-700 mb-2">Current Entry Info:</h4>
                      <div className="space-y-1 text-sm text-gray-600">
                        <p><span className="font-medium">Entry No:</span> {originalStockEntryData.entry_no}</p>
                        <p><span className="font-medium">Type:</span> {originalStockEntryData.entry_type}</p>
                        {originalStockEntryData.from_warehouse_name && (
                          <p><span className="font-medium">From:</span> {originalStockEntryData.from_warehouse_name}</p>
                        )}
                        {originalStockEntryData.to_warehouse_name && (
                          <p><span className="font-medium">To:</span> {originalStockEntryData.to_warehouse_name}</p>
                        )}
                        {originalStockEntryData.customer_name && (
                          <p><span className="font-medium">Customer:</span> {originalStockEntryData.customer_name}</p>
                        )}
                      </div>
                    </div>
                  )}

                  <Form.Item label="Remarks" name="remarks">
                    <TextArea 
                      rows={3}
                      placeholder="e.g. Stock entry untuk customer baru"
                      style={{ borderRadius: '6px', fontSize: '14px' }}
                    />
                  </Form.Item>

                  <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
                    <h4 className="text-sm font-medium text-blue-800 mb-2">Stock Entry Summary</h4>
                    <div className="space-y-1 text-sm text-blue-700">
                      <p>Total Items: {stockEntryItems.length}</p>
                      <p>Total Amount: Rp {stockEntryItems.reduce((sum, item) => sum + parseFloat(item.amount || '0'), 0).toLocaleString()}</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mb-8">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-medium text-gray-800 border-b pb-2">
                    <ProductOutlined className="mr-2" />
                    Item Details
                  </h3>
                  <Button 
                    type="primary" 
                    icon={<PlusOutlined />}
                    onClick={handleAddItem}
                    disabled={isStatusSubmitted}
                  >
                    Add Item
                  </Button>
                </div>
                
                <div className="bg-gray-50 rounded-lg p-4">
                  <Table
                    columns={columns}
                    dataSource={stockEntryItems}
                    rowKey="tempId"
                    pagination={false}
                    scroll={{ x: 1400 }}
                    size="small"
                    className="bg-white rounded-lg"
                  />
                  
                  {stockEntryItems.length === 0 && (
                    <div className="text-center py-8 text-gray-500 bg-white rounded-lg">
                      <ProductOutlined className="text-4xl mb-2" />
                      <p>No items added yet</p>
                      <p className="text-sm mt-2">Click "Add Item" to add your first item</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex justify-end pt-6 border-t">
                <Space>
                  <Button 
                    onClick={handleBack}
                    size="large"
                    style={{ borderRadius: '6px', paddingLeft: '32px', paddingRight: '32px' }}
                  >
                    Cancel
                  </Button>
                  
                  <Button 
                    type="primary" 
                    htmlType="submit"
                    loading={loading}
                    disabled={isStatusSubmitted}
                    size="large"
                    icon={<SaveOutlined />}
                    style={{ 
                      backgroundColor: isStatusSubmitted ? '#d9d9d9' : '#1890ff',
                      borderColor: isStatusSubmitted ? '#d9d9d9' : '#1890ff',
                      borderRadius: '6px',
                      paddingLeft: '32px',
                      paddingRight: '32px'
                    }}
                  >
                    Update Stock Entry
                  </Button>

                  <Button 
                    type="primary" 
                    loading={submitLoading}
                    disabled={isStatusSubmitted}
                    size="large"
                    icon={<CheckOutlined />}
                    onClick={handleSubmit}
                    style={{ 
                      backgroundColor: isStatusSubmitted ? '#d9d9d9' : '#52c41a',
                      borderColor: isStatusSubmitted ? '#d9d9d9' : '#52c41a',
                      borderRadius: '6px',
                      paddingLeft: '32px',
                      paddingRight: '32px'
                    }}
                  >
                    Submit Stock Entry
                  </Button>
                </Space>
              </div>

              <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-medium text-gray-700">Current Status: 
                      <Tag 
                        color={isStatusDraft ? 'orange' : isStatusSubmitted ? 'green' : 'blue'}
                        className="ml-2"
                      >
                        {originalStockEntryData?.status?.toUpperCase() || 'UNKNOWN'}
                      </Tag>
                    </h4>
                    <p className="text-xs text-gray-500 mt-1">
                      {isStatusDraft && 'This stock entry is in draft status. You can update and submit it.'}
                      {isStatusSubmitted && 'This stock entry has been submitted. No further changes allowed.'}
                    </p>
                  </div>
                </div>
              </div>
            </Form>
          </div>

          <div className="mt-8 text-center text-sm text-gray-500">
            Copyright © 2025 Rama Putra Djaya. All Rights Reserved
          </div>
        </main>
      </div>

      <Modal
        title={editingItemIndex !== null ? "Edit Item" : "Add Item"}
        open={itemModalVisible}
        onCancel={() => setItemModalVisible(false)}
        footer={null}
        width={700}
      >
        <Form
          form={itemForm}
          layout="vertical"
          onFinish={handleItemSubmit}
          onValuesChange={(changedValues, allValues) => {
            if (changedValues.qty || changedValues.rate) {
              const calculations = calculateAmount(
                allValues.qty || '0',
                allValues.rate || '0'
              );
              
              itemForm.setFieldsValue({
                amount: calculations.amount
              });
            }
          }}
        >
          <div className="grid grid-cols-2 gap-4">
            <Form.Item
              label="Item"
              name="item_id"
              rules={[{ required: true, message: 'Please select item!' }]}
              className="col-span-2"
            >
              <Select
                placeholder="Select item"
                loading={itemsLoading}
                showSearch
                onChange={handleItemSelect}
                filterOption={(input, option) =>
                  (option?.children as unknown as string)?.toLowerCase().includes(input.toLowerCase())
                }
              >
                {items.map(item => (
                  <Option key={item.id} value={item.id}>
                    {item.item_code} - {item.item_name}
                  </Option>
                ))}
              </Select>
            </Form.Item>

            <Form.Item
              label="UOM"
              name="uom_name"
              rules={[{ required: true, message: 'Please input UOM!' }]}
            >
              <Input placeholder="Will auto-populate from item" />
            </Form.Item>

            <Form.Item
              label="Quantity"
              name="qty"
              rules={[{ required: true, message: 'Please input quantity!' }]}
            >
              <InputNumber 
                placeholder="e.g. 100"
                style={{ width: '100%' }}
                min={0}
              />
            </Form.Item>

            <Form.Item
              label="Rate"
              name="rate"
              rules={[{ required: true, message: 'Please input rate!' }]}
            >
              <InputNumber 
                placeholder="e.g. 25000"
                style={{ width: '100%' }}
                min={0}
              />
            </Form.Item>

            <Form.Item
              label="Amount (Auto-calculated)"
              name="amount"
            >
              <Input placeholder="Auto-calculated" disabled />
            </Form.Item>
          </div>

          <Form.Item
            label="Remarks"
            name="remarks"
          >
            <TextArea rows={2} placeholder="Additional remarks" />
          </Form.Item>

          <div className="flex justify-end space-x-2">
            <Button onClick={() => setItemModalVisible(false)}>
              Cancel
            </Button>
            <Button type="primary" htmlType="submit">
              {editingItemIndex !== null ? 'Update Item' : 'Add Item'}
            </Button>
          </div>
        </Form>
      </Modal>

      <SuccessModal
        visible={successModalVisible}
        onOk={handleSuccessModalOk}
        userName={updatedStockEntryNo}
        title="Stock Entry Updated Successfully!"
        message="has been updated successfully."
      />
    </div>
  );
}