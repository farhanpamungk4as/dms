'use client';

import { useState, useEffect } from 'react';
import { Form, Button, Input, Select, Space, message, DatePicker, Table, Tag, Modal, Popconfirm, InputNumber } from 'antd';
import { LeftOutlined, PauseOutlined, CalendarOutlined, EditOutlined, DeleteOutlined, PlusOutlined, ProductOutlined } from '@ant-design/icons';
import { useRouter } from 'next/navigation';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import SuccessModal from '@/app/components/dialog-box/dialog-box';
import dayjs from 'dayjs';

const { Option } = Select;
const { TextArea } = Input;

interface StockTakeDetail {
  tempId?: string; // For local state management
  product_id: string;
  uom: string;
  qty: string;
  rate: string;
  amount: string;
  system_qty: string;
  system_rate: string;
  system_amount: string;
  variance_qty: string;
  variance_amount: string;
  remarks: string;
}

interface CreateStockTakeData {
  posting_date: string;
  warehouse_id: number;
  warehouse_code: string;
  warehouse_name: string;
  reference_no: string;
  remarks: string;
  counted_by: string;
  counted_date: string;
  stock_takes_details: Omit<StockTakeDetail, 'tempId'>[];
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

export default function AddStockTakePage() {
  const router = useRouter();
  
  const [form] = Form.useForm();
  const [detailForm] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [createdStockTakeRef, setCreatedStockTakeRef] = useState('');
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [editingDetailIndex, setEditingDetailIndex] = useState<number | null>(null);
  const [stockTakeDetails, setStockTakeDetails] = useState<StockTakeDetail[]>([]);

  // New state for API data
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [warehousesLoading, setWarehousesLoading] = useState(false);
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
    fetchWarehouses();
    fetchItems();
  }, []);

  // Handle warehouse selection
  const handleWarehouseSelect = (warehouseId: number) => {
    const selectedWarehouse = warehouses.find(wh => wh.id === warehouseId);
    if (selectedWarehouse) {
      form.setFieldsValue({
        warehouse_code: selectedWarehouse.warehouse_code,
        warehouse_name: selectedWarehouse.warehouse_name
      });
    }
  };

  // Handle product selection in detail modal
  const handleProductSelect = (productId: number) => {
    const selectedItem = items.find(item => item.id === productId);
    if (selectedItem) {
      detailForm.setFieldsValue({
        uom: selectedItem.stock_uom
      });
    }
  };

  // Calculate variance when quantities or rates change
  const calculateVariance = (countedQty: string, countedRate: string, systemQty: string, systemRate: string) => {
    const cQty = parseFloat(countedQty) || 0;
    const cRate = parseFloat(countedRate) || 0;
    const sQty = parseFloat(systemQty) || 0;
    const sRate = parseFloat(systemRate) || 0;
    
    const varianceQty = cQty - sQty;
    const countedAmount = cQty * cRate;
    const systemAmount = sQty * sRate;
    const varianceAmount = countedAmount - systemAmount;
    
    return {
      variance_qty: varianceQty.toString(),
      variance_amount: varianceAmount.toString(),
      amount: countedAmount.toString(),
      system_amount: systemAmount.toString()
    };
  };

  const handleSubmit = async (values: any) => {
    if (stockTakeDetails.length === 0) {
      message.error('Please add at least one product detail');
      return;
    }

    setLoading(true);
    try {
      const postingDate = values.posting_date ? 
        values.posting_date.format('YYYY-MM-DD') : "";
      
      const countedDate = values.counted_date ? 
        values.counted_date.format('YYYY-MM-DD') : "";

      const stockTakeData: CreateStockTakeData = {
        posting_date: postingDate,
        warehouse_id: parseInt(values.warehouse_id),
        warehouse_code: values.warehouse_code,
        warehouse_name: values.warehouse_name,
        reference_no: values.reference_no,
        remarks: values.remarks || "",
        counted_by: values.counted_by,
        counted_date: countedDate,
        stock_takes_details: stockTakeDetails.map(detail => {
          const { tempId, ...detailData } = detail;
          return detailData;
        })
      };

      console.log('Creating Stock Take with data:', JSON.stringify(stockTakeData, null, 2));
      
      const response = await apiClient.post('/api/v1/stock-takes', stockTakeData);
      
      console.log('Success Response:', response.data);
      
      if (response.data.status === 'success' || response.status === 201 || response.status === 200) {
        setCreatedStockTakeRef(values.reference_no);
        setSuccessModalVisible(true);
        message.success('Stock Take created successfully!');
      } else {
        message.error(response.data.message || 'Failed to create stock take');
      }
    } catch (error: any) {
      console.error("Error creating Stock Take:", error);
      
      if (error.response?.data) {
        console.error('Error Data:', error.response.data);
        const errorData = error.response.data;
        
        let errorMessage = 'Failed to create stock take';
        
        if (errorData.error) {
          errorMessage = `Creation failed: ${errorData.error}`;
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

  const handleAddDetail = () => {
    setEditingDetailIndex(null);
    detailForm.resetFields();
    setDetailModalVisible(true);
  };

  const handleEditDetail = (index: number) => {
    const detail = stockTakeDetails[index];
    setEditingDetailIndex(index);
    detailForm.setFieldsValue(detail);
    setDetailModalVisible(true);
  };

  const handleDetailSubmit = (values: any) => {
    // Calculate variance and amounts
    const calculations = calculateVariance(
      values.qty, 
      values.rate, 
      values.system_qty, 
      values.system_rate
    );

    const newDetail: StockTakeDetail = {
      tempId: editingDetailIndex !== null ? stockTakeDetails[editingDetailIndex].tempId : Date.now().toString(),
      product_id: values.product_id.toString(), // Convert to string as per API format
      uom: values.uom,
      qty: values.qty.toString(),
      rate: values.rate.toString(),
      amount: calculations.amount,
      system_qty: values.system_qty.toString(),
      system_rate: values.system_rate.toString(),
      system_amount: calculations.system_amount,
      variance_qty: calculations.variance_qty,
      variance_amount: calculations.variance_amount,
      remarks: values.remarks || '',
    };

    if (editingDetailIndex !== null) {
      // Edit existing detail
      const updatedDetails = [...stockTakeDetails];
      updatedDetails[editingDetailIndex] = newDetail;
      setStockTakeDetails(updatedDetails);
      message.success('Product detail updated successfully');
    } else {
      // Add new detail
      setStockTakeDetails([...stockTakeDetails, newDetail]);
      message.success('Product detail added successfully');
    }

    setDetailModalVisible(false);
    detailForm.resetFields();
  };

  const handleDeleteDetail = (index: number) => {
    const updatedDetails = stockTakeDetails.filter((_, i) => i !== index);
    setStockTakeDetails(updatedDetails);
    message.success('Product detail deleted successfully');
  };

  const handleBack = () => {
    router.push('/dashboard/inventory/stock-take-list');
  };

  const handleSuccessModalOk = () => {
    setSuccessModalVisible(false);
    router.push('/dashboard/inventory/stock-take-list');
  };

  // Get product name for display in table
  const getProductName = (productId: string) => {
    const item = items.find(item => item.id.toString() === productId);
    return item ? `${item.item_code} - ${item.item_name}` : productId;
  };

  // Table columns for Stock Take Details
  const columns = [
    {
      title: 'NO',
      dataIndex: 'index',
      key: 'index',
      width: 60,
      render: (_: any, __: any, index: number) => index + 1,
    },
    {
      title: 'PRODUCT',
      dataIndex: 'product_id',
      key: 'product_id',
      width: 200,
      render: (productId: string) => (
        <div>
          <div className="font-medium">{getProductName(productId)}</div>
          <div className="text-xs text-gray-500">ID: {productId}</div>
        </div>
      ),
    },
    {
      title: 'UOM',
      dataIndex: 'uom',
      key: 'uom',
      width: 80,
      render: (uom: string) => (
        <Tag color="blue">{uom}</Tag>
      ),
    },
    {
      title: 'COUNTED QTY',
      dataIndex: 'qty',
      key: 'qty',
      width: 100,
      render: (qty: string) => parseFloat(qty).toLocaleString(),
    },
    {
      title: 'RATE',
      dataIndex: 'rate',
      key: 'rate',
      width: 100,
      render: (rate: string) => `Rp ${parseFloat(rate).toLocaleString()}`,
    },
    {
      title: 'AMOUNT',
      dataIndex: 'amount',
      key: 'amount',
      width: 120,
      render: (amount: string) => `Rp ${parseFloat(amount).toLocaleString()}`,
    },
    {
      title: 'SYSTEM QTY',
      dataIndex: 'system_qty',
      key: 'system_qty',
      width: 100,
      render: (qty: string) => parseFloat(qty).toLocaleString(),
    },
    {
      title: 'VARIANCE QTY',
      dataIndex: 'variance_qty',
      key: 'variance_qty',
      width: 110,
      render: (variance: string) => {
        const val = parseFloat(variance);
        return (
          <span style={{ color: val >= 0 ? 'green' : 'red' }}>
            {val > 0 ? '+' : ''}{val.toLocaleString()}
          </span>
        );
      },
    },
    {
      title: 'VARIANCE AMOUNT',
      dataIndex: 'variance_amount',
      key: 'variance_amount',
      width: 140,
      render: (variance: string) => {
        const val = parseFloat(variance);
        return (
          <span style={{ color: val >= 0 ? 'green' : 'red' }}>
            {val > 0 ? '+' : ''}Rp {val.toLocaleString()}
          </span>
        );
      },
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
            onClick={() => handleEditDetail(index)}
          >
            Edit
          </Button>
          <Popconfirm
            title="Are you sure to delete this detail?"
            onConfirm={() => handleDeleteDetail(index)}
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
              <h1 className="text-2xl font-semibold text-gray-800 mb-2">Create Stock Take</h1>
              <p className="text-gray-600">Fill in the information to create a new stock take</p>
            </div>

            {/* Form Container */}
            <Form
              form={form}
              layout="vertical"
              onFinish={handleSubmit}
            >
              <div className="grid grid-cols-2 gap-8 mb-8">
                {/* Left Column - Basic Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium text-gray-800 mb-4 border-b pb-2">
                    <CalendarOutlined className="mr-2" />
                    Stock Take Information
                  </h3>
                  
                  {/* Reference No */}
                  <Form.Item
                    label="Reference Number"
                    name="reference_no"
                    rules={[
                      { required: true, message: 'Please input reference number!' }
                    ]}
                  >
                    <Input 
                      placeholder="e.g. ST-2025-0001"
                      style={{ 
                        borderRadius: '6px',
                        height: '40px',
                        fontSize: '14px'
                      }}
                    />
                  </Form.Item>

                  {/* Posting Date */}
                  <Form.Item
                    label="Posting Date"
                    name="posting_date"
                    rules={[
                      { required: true, message: 'Please select posting date!' }
                    ]}
                  >
                    <DatePicker
                      format="YYYY-MM-DD"
                      placeholder="Select posting date"
                      style={{ 
                        width: '100%',
                        height: '40px'
                      }}
                    />
                  </Form.Item>

                  {/* Counted Date */}
                  <Form.Item
                    label="Counted Date"
                    name="counted_date"
                    rules={[
                      { required: true, message: 'Please select counted date!' }
                    ]}
                  >
                    <DatePicker
                      format="YYYY-MM-DD"
                      placeholder="Select counted date"
                      style={{ 
                        width: '100%',
                        height: '40px'
                      }}
                    />
                  </Form.Item>

                  {/* Counted By */}
                  <Form.Item
                    label="Counted By"
                    name="counted_by"
                    rules={[
                      { required: true, message: 'Please input who counted!' }
                    ]}
                  >
                    <Input 
                      placeholder="e.g. Sales John"
                      style={{ 
                        borderRadius: '6px',
                        height: '40px',
                        fontSize: '14px'
                      }}
                    />
                  </Form.Item>
                </div>

                {/* Right Column - Warehouse Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-medium text-gray-800 mb-4 border-b pb-2">
                    Warehouse Information
                  </h3>
                  
                  {/* Warehouse Selection */}
                  <Form.Item
                    label="Warehouse"
                    name="warehouse_id"
                    rules={[
                      { required: true, message: 'Please select warehouse!' }
                    ]}
                  >
                    <Select
                      placeholder="Select warehouse"
                      loading={warehousesLoading}
                      style={{ height: '40px' }}
                      onChange={handleWarehouseSelect}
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

                  {/* Hidden fields for warehouse code and name - auto populated */}
                  <Form.Item name="warehouse_code" style={{ display: 'none' }}>
                    <Input />
                  </Form.Item>
                  <Form.Item name="warehouse_name" style={{ display: 'none' }}>
                    <Input />
                  </Form.Item>

                  {/* Display selected warehouse info */}
                  <Form.Item shouldUpdate={(prevValues, curValues) => prevValues.warehouse_id !== curValues.warehouse_id}>
                    {({ getFieldValue }) => {
                      const warehouseId = getFieldValue('warehouse_id');
                      const selectedWarehouse = warehouses.find(wh => wh.id === warehouseId);
                      
                      if (selectedWarehouse) {
                        return (
                          <div className="p-3 bg-gray-50 rounded-lg border">
                            <h4 className="text-sm font-medium text-gray-700 mb-2">Selected Warehouse:</h4>
                            <div className="space-y-1 text-sm text-gray-600">
                              <p><span className="font-medium">Code:</span> {selectedWarehouse.warehouse_code}</p>
                              <p><span className="font-medium">Name:</span> {selectedWarehouse.warehouse_name}</p>
                              <p><span className="font-medium">Type:</span> {selectedWarehouse.warehouse_type}</p>
                              <p><span className="font-medium">Address:</span> {selectedWarehouse.address}</p>
                              {selectedWarehouse.customer && (
                                <p><span className="font-medium">Customer:</span> {selectedWarehouse.customer.name}</p>
                              )}
                            </div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  </Form.Item>

                  {/* Remarks */}
                  <Form.Item
                    label="Remarks"
                    name="remarks"
                  >
                    <TextArea 
                      rows={3}
                      placeholder="e.g. Stock take pagi hari"
                      style={{ 
                        borderRadius: '6px',
                        fontSize: '14px'
                      }}
                    />
                  </Form.Item>

                  {/* Info Box */}
                  <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
                    <h4 className="text-sm font-medium text-blue-800 mb-2">Stock Take Summary</h4>
                    <div className="space-y-1 text-sm text-blue-700">
                      <p>Total Products: {stockTakeDetails.length}</p>
                      <p>Total Variance: Rp {stockTakeDetails.reduce((sum, detail) => sum + parseFloat(detail.variance_amount || '0'), 0).toLocaleString()}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Product Details Section */}
              <div className="mb-8">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-medium text-gray-800 border-b pb-2">
                    <ProductOutlined className="mr-2" />
                    Product Details
                  </h3>
                  <Button 
                    type="primary" 
                    icon={<PlusOutlined />}
                    onClick={handleAddDetail}
                  >
                    Add Product
                  </Button>
                </div>
                
                <div className="bg-gray-50 rounded-lg p-4">
                  <Table
                    columns={columns}
                    dataSource={stockTakeDetails}
                    rowKey="tempId"
                    pagination={false}
                    scroll={{ x: 1800 }}
                    size="small"
                    className="bg-white rounded-lg"
                  />
                  
                  {stockTakeDetails.length === 0 && (
                    <div className="text-center py-8 text-gray-500 bg-white rounded-lg">
                      <ProductOutlined className="text-4xl mb-2" />
                      <p>No product details added yet</p>
                      <p className="text-sm mt-2">Click "Add Product" to add your first product detail</p>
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
                    style={{ 
                      backgroundColor: '#1890ff',
                      borderRadius: '6px',
                      paddingLeft: '32px',
                      paddingRight: '32px'
                    }}
                  >
                    Create Stock Take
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

      {/* Add/Edit Detail Modal */}
      <Modal
        title={editingDetailIndex !== null ? "Edit Product Detail" : "Add Product Detail"}
        open={detailModalVisible}
        onCancel={() => setDetailModalVisible(false)}
        footer={null}
        width={800}
      >
        <Form
          form={detailForm}
          layout="vertical"
          onFinish={handleDetailSubmit}
          onValuesChange={(changedValues, allValues) => {
            // Auto-calculate variance when values change
            if (changedValues.qty || changedValues.rate || changedValues.system_qty || changedValues.system_rate) {
              const calculations = calculateVariance(
                allValues.qty || '0',
                allValues.rate || '0',
                allValues.system_qty || '0',
                allValues.system_rate || '0'
              );
              
              detailForm.setFieldsValue({
                amount: calculations.amount,
                system_amount: calculations.system_amount,
                variance_qty: calculations.variance_qty,
                variance_amount: calculations.variance_amount
              });
            }
          }}
        >
          <div className="grid grid-cols-2 gap-4">
            {/* Product Selection */}
            <Form.Item
              label="Product"
              name="product_id"
              rules={[{ required: true, message: 'Please select product!' }]}
            >
              <Select
                placeholder="Select product"
                loading={itemsLoading}
                showSearch
                onChange={handleProductSelect}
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
              name="uom"
              rules={[{ required: true, message: 'Please input UOM!' }]}
            >
              <Input placeholder="Will auto-populate from product" />
            </Form.Item>

            <Form.Item
              label="Counted Quantity"
              name="qty"
              rules={[{ required: true, message: 'Please input counted quantity!' }]}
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
                placeholder="e.g. 2500"
                style={{ width: '100%' }}
                min={0}
              />
            </Form.Item>

            <Form.Item
              label="System Quantity"
              name="system_qty"
              rules={[{ required: true, message: 'Please input system quantity!' }]}
            >
              <InputNumber 
                placeholder="e.g. 95"
                style={{ width: '100%' }}
                min={0}
              />
            </Form.Item>

            <Form.Item
              label="System Rate"
              name="system_rate"
              rules={[{ required: true, message: 'Please input system rate!' }]}
            >
              <InputNumber 
                placeholder="e.g. 2500"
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

            <Form.Item
              label="System Amount (Auto-calculated)"
              name="system_amount"
            >
              <Input placeholder="Auto-calculated" disabled />
            </Form.Item>

            <Form.Item
              label="Variance Qty (Auto-calculated)"
              name="variance_qty"
            >
              <Input placeholder="Auto-calculated" disabled />
            </Form.Item>

            <Form.Item
              label="Variance Amount (Auto-calculated)"
              name="variance_amount"
            >
              <Input placeholder="Auto-calculated" disabled />
            </Form.Item>
          </div>

          <Form.Item
            label="Remarks"
            name="remarks"
          >
            <TextArea rows={3} placeholder="Additional remarks" />
          </Form.Item>

          <div className="flex justify-end space-x-2">
            <Button onClick={() => setDetailModalVisible(false)}>
              Cancel
            </Button>
            <Button type="primary" htmlType="submit">
              {editingDetailIndex !== null ? 'Update Detail' : 'Add Detail'}
            </Button>
          </div>
        </Form>
      </Modal>

      {/* Success Modal */}
      <SuccessModal
        visible={successModalVisible}
        onOk={handleSuccessModalOk}
        userName={createdStockTakeRef}
        title="Stock Take Created Successfully!"
        message="has been created successfully."
      />
    </div>
  );
}