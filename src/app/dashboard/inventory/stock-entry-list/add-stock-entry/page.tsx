'use client';

import { useState, useEffect } from 'react';
import { Form, Button, Input, Select, Space, message, DatePicker, Table, Tag, Modal, Popconfirm, InputNumber } from 'antd';
import { LeftOutlined, CalendarOutlined, EditOutlined, DeleteOutlined, PlusOutlined, ProductOutlined, SaveOutlined } from '@ant-design/icons';
import { useRouter } from 'next/navigation';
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

interface CreateStockEntryData {
  entry_type: string;
  entry_date: string;
  from_warehouse_id?: number;
  to_warehouse_id?: number;
  customer_id?: number;
  remarks: string;
  items: Omit<StockEntryItem, 'tempId' | 'uom_name'>[];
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

export default function AddStockEntryPage() {
  const router = useRouter();
  
  const [form] = Form.useForm();
  const [itemForm] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [createdStockEntryNo, setCreatedStockEntryNo] = useState('');
  const [itemModalVisible, setItemModalVisible] = useState(false);
  const [editingItemIndex, setEditingItemIndex] = useState<number | null>(null);
  const [stockEntryItems, setStockEntryItems] = useState<StockEntryItem[]>([]);

  // State for API data
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [warehousesLoading, setWarehousesLoading] = useState(false);
  const [customersLoading, setCustomersLoading] = useState(false);
  const [itemsLoading, setItemsLoading] = useState(false);

  // Fetch warehouses data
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

  // Fetch customers data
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

  // Fetch items data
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
    // Set default values
    form.setFieldsValue({
      entry_date: dayjs(),
      entry_type: 'SellIn', // Default entry type
    });

    // Fetch initial data
    Promise.all([
      fetchWarehouses(),
      fetchCustomers(),
      fetchItems()
    ]);
  }, []);

  // Handle item selection in item modal
  const handleItemSelect = (itemId: number) => {
    const selectedItem = items.find(item => item.id === itemId);
    if (selectedItem) {
      itemForm.setFieldsValue({
        uom_name: selectedItem.stock_uom
      });
    }
  };

  // Calculate amount when qty or rate changes
  const calculateAmount = (qty: string, rate: string) => {
    const qtyVal = parseFloat(qty) || 0;
    const rateVal = parseFloat(rate) || 0;
    const amount = qtyVal * rateVal;
    
    return {
      amount: amount
    };
  };

  const handleCreate = async (values: any) => {
    if (stockEntryItems.length === 0) {
      message.error('Please add at least one item');
      return;
    }

    setLoading(true);
    try {
      const entryDate = values.entry_date ? values.entry_date.format('YYYY-MM-DD') : "";

      // Map stock entry items to API format (removing uom_name and tempId)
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

      const stockEntryData: CreateStockEntryData = {
        entry_type: values.entry_type,
        entry_date: entryDate,
        remarks: values.remarks || "",
        items: mappedItems
      };

      // Add conditional fields based on entry type
      if (values.entry_type === 'SellIn' && values.customer_id) {
        stockEntryData.customer_id = parseInt(values.customer_id);
      }
      
      if (values.from_warehouse_id) {
        stockEntryData.from_warehouse_id = parseInt(values.from_warehouse_id);
      }
      
      if (values.to_warehouse_id) {
        stockEntryData.to_warehouse_id = parseInt(values.to_warehouse_id);
      }

      console.log('Creating Stock Entry with data:', JSON.stringify(stockEntryData, null, 2));
      
      // Use POST method for create
      const response = await apiClient.post('/api/v1/stock-entries', stockEntryData);
      
      console.log('Success Response:', response.data);
      
      if (response.data.status === 'success' || response.status === 200 || response.status === 201) {
        const entryNo = response.data.data?.entry_no || 'Stock Entry';
        setCreatedStockEntryNo(entryNo);
        setSuccessModalVisible(true);
        message.success('Stock Entry created successfully!');
      } else {
        message.error(response.data.message || 'Failed to create stock entry');
      }
    } catch (error: any) {
      console.error("Error creating Stock Entry:", error);
      
      if (error.response?.data) {
        console.error('Error Data:', error.response.data);
        const errorData = error.response.data;
        
        let errorMessage = 'Failed to create stock entry';
        
        if (errorData.error) {
          errorMessage = `Create failed: ${errorData.error}`;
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
      item_id: values.item_id,
      uom_name: values.uom_name,
      qty: values.qty,
      rate: values.rate,
      amount: calculations.amount as any,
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
    return itemId;
  };

  // Table columns for Stock Entry Items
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
          >
            Edit
          </Button>
          <Popconfirm
            title="Are you sure to delete this item?"
            onConfirm={() => handleDeleteItem(index)}
            okText="Yes"
            cancelText="No"
          >
            <Button 
              danger 
              size="small" 
              icon={<DeleteOutlined />}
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
              <h1 className="text-2xl font-semibold text-gray-800 mb-2">Add New Stock Entry</h1>
              <p className="text-gray-600">Create a new stock entry with item details</p>
            </div>

            {/* Form Container */}
            <Form
              form={form}
              layout="vertical"
              onFinish={handleCreate}
            >
              <div className="grid grid-cols-2 gap-8 mb-8">
                {/* Left Column - Basic Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium text-gray-800 mb-4 border-b pb-2">
                    <CalendarOutlined className="mr-2" />
                    Stock Entry Information
                  </h3>
                  
                  {/* Entry Type */}
                  <Form.Item
                    label="Entry Type"
                    name="entry_type"
                    rules={[
                      { required: true, message: 'Please select entry type!' }
                    ]}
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

                  {/* Entry Date */}
                  <Form.Item
                    label="Entry Date"
                    name="entry_date"
                    rules={[
                      { required: true, message: 'Please select entry date!' }
                    ]}
                  >
                    <DatePicker
                      format="YYYY-MM-DD"
                      placeholder="Select entry date"
                      style={{ 
                        width: '100%',
                        height: '40px'
                      }}
                    />
                  </Form.Item>

                  {/* From Warehouse */}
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
                          {warehouse.warehouse_code ? `${warehouse.warehouse_code} - ${warehouse.warehouse_name}` : warehouse.warehouse_name}
                        </Option>
                      ))}
                    </Select>
                  </Form.Item>

                  {/* To Warehouse */}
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
                          {warehouse.warehouse_code ? `${warehouse.warehouse_code} - ${warehouse.warehouse_name}` : warehouse.warehouse_name}
                        </Option>
                      ))}
                    </Select>
                  </Form.Item>
                </div>

                {/* Right Column - Additional Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium text-gray-800 mb-4 border-b pb-2">
                    Additional Information
                  </h3>

                  {/* Remarks */}
                  <Form.Item
                    label="Remarks"
                    name="remarks"
                  >
                    <TextArea 
                      rows={6}
                      placeholder="e.g. Stock entry untuk customer baru"
                      style={{ 
                        borderRadius: '6px',
                        fontSize: '14px'
                      }}
                    />
                  </Form.Item>

                  {/* Info Box */}
                  <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
                    <h4 className="text-sm font-medium text-blue-800 mb-2">Stock Entry Summary</h4>
                    <div className="space-y-1 text-sm text-blue-700">
                      <p>Total Items: {stockEntryItems.length}</p>
                      <p>Total Amount: Rp {stockEntryItems.reduce((sum, item) => sum + parseFloat(item.amount || '0'), 0).toLocaleString()}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Items Section */}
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

              {/* Submit Buttons */}
              <div className="flex justify-end pt-6 border-t">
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
                    icon={<SaveOutlined />}
                    style={{ 
                      backgroundColor: '#1890ff',
                      borderColor: '#1890ff',
                      borderRadius: '6px',
                      paddingLeft: '32px',
                      paddingRight: '32px'
                    }}
                  >
                    Create Stock Entry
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

      {/* Add/Edit Item Modal */}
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
            // Auto-calculate amount when values change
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
            {/* Item Selection */}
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

      {/* Success Modal */}
      <SuccessModal
        visible={successModalVisible}
        onOk={handleSuccessModalOk}
        userName={createdStockEntryNo}
        title="Stock Entry Created Successfully!"
        message="has been created successfully."
      />
    </div>
  );
}