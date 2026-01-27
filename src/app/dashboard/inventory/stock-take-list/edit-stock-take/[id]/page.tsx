'use client';

import { useState, useEffect } from 'react';
import { Form, Button, Input, Select, Space, message, DatePicker, Table, Tag, Modal, Popconfirm, InputNumber, Spin } from 'antd';
import { LeftOutlined, PauseOutlined, CalendarOutlined, EditOutlined, DeleteOutlined, PlusOutlined, ProductOutlined, CheckOutlined, SaveOutlined } from '@ant-design/icons';
import { useRouter, useParams } from 'next/navigation';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import SuccessModal from '@/app/components/dialog-box/dialog-box';
import dayjs from 'dayjs';

const { Option } = Select;
const { TextArea } = Input;

interface StockTakeDetail {
  tempId?: string; // For local state management
  product_id: number;
  uom: string;
  physical_count: string;
  physical_rate: string;
  physical_amount: string;
  system_count: string;
  system_rate: string;
  system_amount: string;
  variance_count: string;
  variance_amount: string;
  remarks: string;
}

interface UpdateStockTakeData {
  posting_date: string;
  warehouse_id: number;
  warehouse_code: string;
  warehouse_name: string;
  reference_no: string;
  remarks: string;
  counted_by: string;
  counted_date: string;
  stock_takes_details: Omit<StockTakeDetail, 'tempId' | 'uom'>[];
}

interface StockTakeData {
  id: number;
  posting_date: string;
  warehouse_id: number;
  reference_no: string;
  status: string;
  warehouse: {
    id: number;
    warehouse_code: string;
    warehouse_name: string;
    customer_id: number;
    address: string;
    warehouse_type: string;
    active: boolean;
  };
  stock_takes_details: Array<{
    id: number;
    stock_take_id: number;
    product_id: number;
    rate: number | null;
    physical_count: number;
    physical_rate: number | null;
    physical_amount: number | null;
    system_count: number;
    system_rate: number | null;
    system_amount: number | null;
    variance_count: number;
    variance_amount: number;
    product: {
      id: number;
      item_code: string;
      item_name: string;
      short_name: string;
      stock_uom: string;
      weight_per_unit: number;
      weight_uom: string;
      disabled: boolean;
      item_category: string;
    };
  }>;
  total_items: number;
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

export default function EditStockTakePage() {
  const router = useRouter();
  const params = useParams();
  const stockTakeId = params?.id as string;
  
  const [form] = Form.useForm();
  const [detailForm] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [updatedStockTakeRef, setUpdatedStockTakeRef] = useState('');
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [editingDetailIndex, setEditingDetailIndex] = useState<number | null>(null);
  const [stockTakeDetails, setStockTakeDetails] = useState<StockTakeDetail[]>([]);
  const [originalStockTakeData, setOriginalStockTakeData] = useState<StockTakeData | null>(null);

  // New state for API data
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [warehousesLoading, setWarehousesLoading] = useState(false);
  const [itemsLoading, setItemsLoading] = useState(false);

  // Fetch existing stock take data
  const fetchStockTakeData = async () => {
    if (!stockTakeId) {
      message.error('Stock Take ID not found');
      router.push('/dashboard/inventory/stock-take-list');
      return;
    }

    try {
      const response = await apiClient.get(`/api/v1/stock-takes/${stockTakeId}?with_details=true`);
      
      if (response.data.code === 200 || response.data.status === 'success') {
        const stockTakeData = response.data.data;
        setOriginalStockTakeData(stockTakeData);
        
        // Populate form fields
        form.setFieldsValue({
          reference_no: stockTakeData.reference_no,
          posting_date: stockTakeData.posting_date ? dayjs(stockTakeData.posting_date) : null,
          warehouse_id: stockTakeData.warehouse_id,
          warehouse_code: stockTakeData.warehouse?.warehouse_code || '',
          warehouse_name: stockTakeData.warehouse?.warehouse_name || '',
          // Set default values for fields not in API response
          counted_date: dayjs(),
          counted_by: '',
          remarks: '',
        });

        // Populate stock take details with tempId for local state management
        const detailsWithTempId = stockTakeData.stock_takes_details?.map((detail: any, index: number) => ({
          tempId: `existing_${index}_${Date.now()}`,
          product_id: detail.product_id.toString(),
          uom: detail.product?.stock_uom || 'PCS',
          physical_count: (detail.physical_count || 0).toString(),
          physical_rate: (detail.physical_rate || 0).toString(),
          physical_amount: (detail.physical_amount || 0).toString(),
          system_count: (detail.system_count || 0).toString(),
          system_rate: (detail.system_rate || 0).toString(),
          system_amount: (detail.system_amount || 0).toString(),
          variance_count: (detail.variance_count || 0).toString(),
          variance_amount: (detail.variance_amount || 0).toString(),
          remarks: ''
        })) || [];
        
        setStockTakeDetails(detailsWithTempId);
        
      } else {
        message.error('Failed to fetch stock take data');
        router.push('/dashboard/inventory/stock-take-list');
      }
    } catch (error) {
      console.error('Error fetching stock take data:', error);
      message.error('Failed to fetch stock take data');
      router.push('/dashboard/inventory/stock-take-list');
    } finally {
      setPageLoading(false);
    }
  };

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
    Promise.all([
      fetchStockTakeData(),
      fetchWarehouses(),
      fetchItems()
    ]);
  }, [stockTakeId]);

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
  const calculateVariance = (physicalCount: string, physicalRate: string, systemCount: string, systemRate: string) => {
    const pCount = parseFloat(physicalCount) || 0;
    const pRate = parseFloat(physicalRate) || 0;
    const sCount = parseFloat(systemCount) || 0;
    const sRate = parseFloat(systemRate) || 0;
    
    const varianceCount = pCount - sCount;
    const physicalAmount = pCount * pRate;
    const systemAmount = sCount * sRate;
    const varianceAmount = physicalAmount - systemAmount;
    
    return {
      variance_count: varianceCount.toString(),
      variance_amount: varianceAmount.toString(),
      physical_amount: physicalAmount.toString(),
      system_amount: systemAmount.toString()
    };
  };

  const handleUpdate = async (values: any) => {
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

      // Map stock take details to API format (removing uom and tempId)
      const mappedDetails = stockTakeDetails.map(detail => {
        const { tempId, uom, ...detailData } = detail;
        return {
          product_id: Number(detailData.product_id),
          physical_count: detailData.physical_count,
          physical_rate: detailData.physical_rate,
          physical_amount: detailData.physical_amount,
          system_count: detailData.system_count,
          system_rate: detailData.system_rate,
          system_amount: detailData.system_amount,
          variance_count: detailData.variance_count,
          variance_amount: detailData.variance_amount,
          remarks: detailData.remarks
        };
      });

      const stockTakeData: UpdateStockTakeData = {
        posting_date: postingDate,
        warehouse_id: parseInt(values.warehouse_id),
        warehouse_code: values.warehouse_code,
        warehouse_name: values.warehouse_name,
        reference_no: values.reference_no,
        remarks: values.remarks || "",
        counted_by: values.counted_by,
        counted_date: countedDate,
        stock_takes_details: mappedDetails
      };

      console.log('Updating Stock Take with data:', JSON.stringify(stockTakeData, null, 2));
      
      // Use PUT method for update with query parameter
      const response = await apiClient.put(`/api/v1/stock-takes/${stockTakeId}?with_details=true`, stockTakeData);
      
      console.log('Success Response:', response.data);
      
      if (response.data.status === 'success' || response.status === 200 || response.status === 204) {
        setUpdatedStockTakeRef(values.reference_no);
        setSuccessModalVisible(true);
        message.success('Stock Take updated successfully!');
        // Refresh data to get updated status
        fetchStockTakeData();
      } else {
        message.error(response.data.message || 'Failed to update stock take');
      }
    } catch (error: any) {
      console.error("Error updating Stock Take:", error);
      
      if (error.response?.data) {
        console.error('Error Data:', error.response.data);
        const errorData = error.response.data;
        
        let errorMessage = 'Failed to update stock take';
        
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

  // New function to handle submit stock take
  const handleSubmit = async () => {
    if (!stockTakeId) {
      message.error('Stock Take ID not found');
      return;
    }

    setSubmitLoading(true);
    try {
      console.log('Submitting Stock Take with ID:', stockTakeId);
      
      const response = await apiClient.post(`/api/v1/stock-takes/${stockTakeId}/submit`);
      
      console.log('Submit Response:', response.data);
      
      if (response.data.status === 'success' || response.status === 200) {
        message.success('Stock Take submitted successfully!');
        // Refresh data to get updated status
        fetchStockTakeData();
      } else {
        message.error(response.data.message || 'Failed to submit stock take');
      }
    } catch (error: any) {
      console.error("Error submitting Stock Take:", error);
      
      if (error.response?.data) {
        console.error('Error Data:', error.response.data);
        const errorData = error.response.data;
        
        let errorMessage = 'Failed to submit stock take';
        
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

  const handleAddDetail = () => {
    setEditingDetailIndex(null);
    detailForm.resetFields();
    setDetailModalVisible(true);
  };

  const handleEditDetail = (index: number) => {
    const detail = stockTakeDetails[index];
    setEditingDetailIndex(index);
    detailForm.setFieldsValue({
      product_id: detail.product_id, // Convert back to number for Select
      uom: detail.uom,
      physical_count: parseFloat(detail.physical_count),
      physical_rate: parseFloat(detail.physical_rate),
      system_count: parseFloat(detail.system_count),
      system_rate: parseFloat(detail.system_rate),
      physical_amount: detail.physical_amount,
      system_amount: detail.system_amount,
      variance_count: detail.variance_count,
      variance_amount: detail.variance_amount,
      remarks: detail.remarks
    });
    setDetailModalVisible(true);
  };

  const handleDetailSubmit = (values: any) => {
    // Calculate variance and amounts
    const calculations = calculateVariance(
      values.physical_count, 
      values.physical_rate, 
      values.system_count, 
      values.system_rate
    );

    const newDetail: StockTakeDetail = {
      tempId: editingDetailIndex !== null ? stockTakeDetails[editingDetailIndex].tempId : Date.now().toString(),
      product_id: values.product_id.toString(), // Convert to string as per API format
      uom: values.uom,
      physical_count: values.physical_count.toString(),
      physical_rate: values.physical_rate.toString(),
      physical_amount: calculations.physical_amount,
      system_count: values.system_count.toString(),
      system_rate: values.system_rate.toString(),
      system_amount: calculations.system_amount,
      variance_count: calculations.variance_count,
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
    window.location.reload()
  };

  // Get product name for display in table
  const getProductName = (productId: string) => {
    const item = items.find(item => item.id.toString() === productId);
    if (item) {
      return `${item.item_code} - ${item.item_name}`;
    }
    
    // If not found in items array, check original data
    if (originalStockTakeData?.stock_takes_details) {
      const originalDetail = originalStockTakeData.stock_takes_details.find(d => d.product_id.toString() === productId);
      if (originalDetail?.product) {
        return `${originalDetail.product.item_code} - ${originalDetail.product.item_name}`;
      }
    }
    
    return productId;
  };

  // Check status for conditional rendering
  const isStatusSubmitted = originalStockTakeData?.status === 'submitted';
  const isStatusDraft = originalStockTakeData?.status === 'draft';

  // Show loading spinner while fetching data
  if (pageLoading) {
    return (
      <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
          <Navbar />
          <main className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <Spin size="large" />
              <p className="mt-4 text-gray-600">Loading stock take data...</p>
            </div>
          </main>
        </div>
      </div>
    );
  }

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
      title: 'PHYSICAL COUNT',
      dataIndex: 'physical_count',
      key: 'physical_count',
      width: 100,
      render: (count: string) => parseFloat(count).toLocaleString(),
    },
    {
      title: 'PHYSICAL RATE',
      dataIndex: 'physical_rate',
      key: 'physical_rate',
      width: 100,
      render: (rate: string) => `Rp ${parseFloat(rate).toLocaleString()}`,
    },
    {
      title: 'PHYSICAL AMOUNT',
      dataIndex: 'physical_amount',
      key: 'physical_amount',
      width: 120,
      render: (amount: string) => `Rp ${parseFloat(amount).toLocaleString()}`,
    },
    {
      title: 'SYSTEM COUNT',
      dataIndex: 'system_count',
      key: 'system_count',
      width: 100,
      render: (count: string) => parseFloat(count).toLocaleString(),
    },
    {
      title: 'VARIANCE COUNT',
      dataIndex: 'variance_count',
      key: 'variance_count',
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
            disabled={isStatusSubmitted}
          >
            Edit
          </Button>
          <Popconfirm
            title="Are you sure to delete this detail?"
            onConfirm={() => handleDeleteDetail(index)}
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
              <h1 className="text-2xl font-semibold text-gray-800 mb-2">Edit Stock Take</h1>
              <p className="text-gray-600">Update the information for stock take #{originalStockTakeData?.reference_no}</p>
              {originalStockTakeData?.status && (
                <div className="mt-2">
                  <Tag 
                    color={originalStockTakeData.status === 'draft' ? 'orange' : originalStockTakeData.status === 'submitted' ? 'green' : 'blue'}
                    className="text-sm px-3 py-1"
                  >
                    Status: {originalStockTakeData.status.toUpperCase()}
                  </Tag>
                </div>
              )}
            </div>

            {/* Form Container */}
            <Form
              form={form}
              layout="vertical"
              onFinish={handleUpdate}
              disabled={isStatusSubmitted}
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

                  {/* Display current warehouse info if available */}
                  {originalStockTakeData?.warehouse && (
                    <div className="p-3 bg-gray-50 rounded-lg border">
                      <h4 className="text-sm font-medium text-gray-700 mb-2">Current Warehouse:</h4>
                      <div className="space-y-1 text-sm text-gray-600">
                        <p><span className="font-medium">Code:</span> {originalStockTakeData.warehouse.warehouse_code}</p>
                        <p><span className="font-medium">Name:</span> {originalStockTakeData.warehouse.warehouse_name}</p>
                        <p><span className="font-medium">Type:</span> {originalStockTakeData.warehouse.warehouse_type}</p>
                        <p><span className="font-medium">Address:</span> {originalStockTakeData.warehouse.address}</p>
                      </div>
                    </div>
                  )}

                  {/* Display selected warehouse info */}
                  <Form.Item shouldUpdate={(prevValues, curValues) => prevValues.warehouse_id !== curValues.warehouse_id}>
                    {({ getFieldValue }) => {
                      const warehouseId = getFieldValue('warehouse_id');
                      const selectedWarehouse = warehouses.find(wh => wh.id === warehouseId);
                      
                      if (selectedWarehouse && selectedWarehouse.id !== originalStockTakeData?.warehouse_id) {
                        return (
                          <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                            <h4 className="text-sm font-medium text-blue-700 mb-2">New Selected Warehouse:</h4>
                            <div className="space-y-1 text-sm text-blue-600">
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
                    disabled={isStatusSubmitted}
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

              {/* Conditional Submit Buttons based on status */}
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
                  
                  {/* Update button - enabled for draft, disabled for submitted */}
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
                    Update Stock Take
                  </Button>

                  {/* Submit button - enabled for draft, disabled for submitted */}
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
                    Submit Stock Take
                  </Button>
                </Space>
              </div>

              {/* Status Information */}
              <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-medium text-gray-700">Current Status: 
                      <Tag 
                        color={isStatusDraft ? 'orange' : isStatusSubmitted ? 'green' : 'blue'}
                        className="ml-2"
                      >
                        {originalStockTakeData?.status?.toUpperCase() || 'UNKNOWN'}
                      </Tag>
                    </h4>
                    <p className="text-xs text-gray-500 mt-1">
                      {isStatusDraft && 'This stock take is in draft status. You can update and submit it.'}
                      {isStatusSubmitted && 'This stock take has been submitted. No further changes allowed.'}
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
            if (changedValues.physical_count || changedValues.physical_rate || changedValues.system_count || changedValues.system_rate) {
              const calculations = calculateVariance(
                allValues.physical_count || '0',
                allValues.physical_rate || '0',
                allValues.system_count || '0',
                allValues.system_rate || '0'
              );
              
              detailForm.setFieldsValue({
                physical_amount: calculations.physical_amount,
                system_amount: calculations.system_amount,
                variance_count: calculations.variance_count,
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
              label="Physical Count"
              name="physical_count"
              rules={[{ required: true, message: 'Please input physical count!' }]}
            >
              <InputNumber 
                placeholder="e.g. 100"
                style={{ width: '100%' }}
                min={0}
              />
            </Form.Item>

            <Form.Item
              label="Physical Rate"
              name="physical_rate"
              rules={[{ required: true, message: 'Please input physical rate!' }]}
            >
              <InputNumber 
                placeholder="e.g. 2500"
                style={{ width: '100%' }}
                min={0}
              />
            </Form.Item>

            <Form.Item
              label="System Count"
              name="system_count"
              rules={[{ required: true, message: 'Please input system count!' }]}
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
              label="Physical Amount (Auto-calculated)"
              name="physical_amount"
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
              label="Variance Count (Auto-calculated)"
              name="variance_count"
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
        userName={updatedStockTakeRef}
        title="Stock Take Updated Successfully!"
        message="has been updated successfully."
      />
    </div>
  );
}