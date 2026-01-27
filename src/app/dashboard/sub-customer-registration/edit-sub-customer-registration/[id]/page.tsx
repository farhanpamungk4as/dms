'use client';

import { useState, useEffect } from 'react';
import { 
  Form, 
  Input, 
  Button, 
  Card, 
  Row, 
  Col, 
  Select, 
  InputNumber, 
  Upload, 
  Space, 
  Divider,
  Table,
  message,
  Modal,
  Tag,
  Popconfirm,
  Spin
} from 'antd';
import { 
  LeftOutlined, 
  UploadOutlined, 
  PlusOutlined, 
  DeleteOutlined,
  SaveOutlined,
  EditOutlined,
  InboxOutlined,
  UserOutlined,
  ShopOutlined,
  EnvironmentOutlined,
  FileTextOutlined,
  LoadingOutlined,
  CheckOutlined,         
  ExclamationCircleOutlined
} from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter, useParams } from "next/navigation";
import SuccessModal from '@/app/components/dialog-box/dialog-box';
import AddEditItemModal from '@/app/components/modals/AddEditItemModal';

const { Option } = Select;
const { TextArea } = Input;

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
  price_list: {
    id: number;
    name: string;
    description: string;
  };
}

interface ItemPricesResponse {
  code: number;
  status: string;
  message: string;
  data: {
    item_prices: ItemPrice[];
  };
}

interface SalesOrderItem {
  id?: number;
  item_id: number;
  qty_lvl_3?: number;
  conv_lvl_3?: number;
  uom_lvl_3?: string;
  qty_lvl_2?: number;
  conv_lvl_2?: number;
  uom_lvl_2?: string;
  qty_lvl_1: number;
  conv_lvl_1: number;
  uom_lvl_1: string;
  qty: number;
  uom_id?: number;
  price_list_rate: number;
  price_after_discount: number;
  amount: number;
  discount_percentage?: number;
  discount_amount?: number;
  is_free_item: boolean;
}

interface OrderDetail {
  key?: string;
  id?: number;
  item_id: number;
  item_name?: string;
  item_code?: string;
  qty_lvl_3: number;
  conv_lvl_3: number;
  uom_lvl_3: string;
  qty_lvl_2: number;
  conv_lvl_2: number;
  uom_lvl_2: string;
  qty_lvl_1: number;
  conv_lvl_1: number;
  uom_lvl_1: string;
  qty: number;
  uom_id?: number;
  stock_uom: number;
  price_list_rate: number;
  price_after_discount: number;
  amount: number;
  discount_percentage: number;
  discount_amount: number;
  is_free_item: boolean;
}

interface Item {
  id: number;
  item_code: string;
  item_name: string;
  short_name?: string;
  stock_uom?: string;
  weight_per_unit?: number;
  disabled?: boolean;
  item_category?: string;
  item_group?: {
    id: number;
    name: string;
    description: string;
  };
  item_brand?: {
    id: number;
    name: string;
    description: string;
  };
  uom_conversions?: UOMConversion[];
}

interface UOMConversion {
  id: number;
  item_id: number;
  uom_from_id: number;
  uom_to_id: number;
  level: number;
  conversion_factor: number;
  is_default: boolean;
  uom_from: {
    id: number;
    name: string;
  };
  uom_to: {
    id: number;
    name: string;
  };
}

interface UOM {
  id: number;
  name: string;
  description?: string;
  category?: string;
  disabled?: boolean;
  created_at?: string;
  updated_at?: string;
}

interface FormData {
  name: string;
  owner_name: string;
  phone: string;
  customer_address: string;
  main_customer_id: number;
  customer_main_channel: string;
  branch_id: number;
  categories_id: number;
  latitude: string;
  longitude: string;
  terms_of_payment_id: number;
  nik: string;
  npwp: string;
  npwp_name: string;
  npwp_address: string;
  ktp_customer: string;
  store_image: string;
  order_details: OrderDetail[];
}

interface SubCustomerRegistrationDetail {
  id: number;
  registration_id: string;
  name: string;
  owner_name: string;
  phone: string;
  customer_address: string;
  main_customer_id: number;
  customer_main_channel: string;
  branch_id: number;
  categories_id: number;
  latitude: string;
  longitude: string;
  terms_of_payment_id: number;
  nik: string;
  npwp: string;
  npwp_name: string;
  npwp_address: string;
  ktp_customer: string;
  store_image: string;
  status: string;
  created_at: string;
  updated_at: string;
  order_details: OrderDetail[];
  sales_frequency?: string;
}

interface Branches {
  code: string;
  name: string;
  id: number;
}

export default function EditSubCustomerPage() {
  const router = useRouter();
  const params = useParams();
  const registrationId = params.id as string;
  
  const [form] = Form.useForm();
  const [itemModalVisible, setItemModalVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);
  const [itemPrices, setItemPrices] = useState<ItemPrice[]>([]);
  const [orderDetails, setOrderDetails] = useState<OrderDetail[]>([]);
  const [ktpImage, setKtpImage] = useState<string>('');
  const [storeImage, setStoreImage] = useState<string>('');
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [updatedRegistrationId, setUpdatedRegistrationId] = useState('');
  const [editingItem, setEditingItem] = useState<OrderDetail | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [uoms, setUoms] = useState<UOM[]>([]);
  const [currentData, setCurrentData] = useState<SubCustomerRegistrationDetail | null>(null);
  const [branches, setBranches] = useState<Branches[]>([])
  const [approveLoading, setApproveLoading] = useState(false);
  const [errorModalVisible, setErrorModalVisible] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [errorDetails, setErrorDetails] = useState('');
  
  const isApproved = currentData?.status?.toLowerCase() === 'approved';
  const isPending = currentData?.status?.toLowerCase() === 'pending' || !currentData?.status;

  // Fetch initial data when component mounts
  useEffect(() => {
    const fetchData = async () => {
      try {
        setPageLoading(true);
        
        // Fetch sub customer registration detail
        const registrationResponse = await apiClient.get(`/api/v1/sub-customer-registrations/${registrationId}`);
        if (registrationResponse.data.code === 200 && registrationResponse.data.data) {
          const data = registrationResponse.data.data;
          setCurrentData(data);
          
          const TOP_name = await apiClient.get('/api/v1/terms-of-payment')
          const tryfindname = TOP_name.data?.data?.find((TOP: any) => TOP.id === data.terms_of_payment_id)
          
          // Set form values
          form.setFieldsValue({
            name: data.name,
            owner_name: data.owner_name,
            phone: data.phone,
            customer_address: data.customer_address,
            main_customer_id: data.main_customer_id,
            customer_main_channel: data.customer_main_channel,
            branch_id: data.branch_id,
            categories_id: data.categories_id,
            latitude: data.latitude,
            longitude: data.longitude,
            terms_of_payment_id: data.terms_of_payment_id || 1, // Default to 1 (COD) if null
            nik: data.nik || '',
            npwp: data.npwp || '',
            npwp_name: data.npwp_name || '',
            npwp_address: data.npwp_address || '',
            sales_frequency: data.sales_frequency,
          });

          // Set images
          setKtpImage(data.ktp_customer || '');
          setStoreImage(data.store_image || '');

          // Set order details
          if (data.order_details && data.order_details.length > 0) {
            const formattedOrderDetails = data.order_details.map((detail: any, index: number) => ({
              ...detail,
              key: detail.id?.toString() || `temp-${index}`,
              id: detail.id || Date.now() + index,
            }));
            console.log('Setting order details:', formattedOrderDetails);
            setOrderDetails(formattedOrderDetails);
          } else {
            console.log('No order details found in data');
            setOrderDetails([]);
          }
        }

        // Fetch item prices
        const itemPricesResponse = await apiClient.get<ItemPricesResponse>('/api/v1/item-prices');
        if (itemPricesResponse.data.data.item_prices) {
          setItemPrices(itemPricesResponse.data.data.item_prices);
        }

        // Fetch items
        const itemsResponse = await apiClient.get('/api/v1/items');
        if (itemsResponse.data.data) {
          setItems(itemsResponse.data.data);
        }

        // Fetch UOMs
        const uomsResponse = await apiClient.get('/api/v1/uoms');
        if (uomsResponse.data.data) {
          setUoms(uomsResponse.data.data);
        }

        // Fetch branches
        const branchesResponse = await apiClient.get('/api/v1/branches');
        if (branchesResponse.data.data) {
          setBranches(branchesResponse.data.data)
        }

      } catch (error: any) {
        console.error('Error fetching data:', error);
        message.error(error.response?.data?.message || 'Failed to load registration data');
        router.push('/dashboard/sub-customer/sub-customer-list');
      } finally {
        setPageLoading(false);
      }
    };

    if (registrationId) {
      fetchData();
    }
  }, [registrationId, form, router]);

  // Convert file to base64
  const convertToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const result = reader.result as string;
        resolve(result.split(',')[1]);
      };
      reader.onerror = error => reject(error);
    });
  };

  // Handle KTP image upload
  const handleKtpUpload = async (file: File) => {
    try {
      const base64 = await convertToBase64(file);
      setKtpImage(base64);
      message.success('KTP image uploaded successfully');
      return false;
    } catch (error) {
      message.error('Failed to upload KTP image');
      return false;
    }
  };

  // Handle approve sub customer registration
  const handleApprove = async () => {
    setApproveLoading(true);
    try {
      const response = await apiClient.put(`/api/v1/sub-customer-registrations/${registrationId}/approve`);
      
      if (response.data.code === 200 || response.data.status === 'success') {
        message.success('Sub Customer Registration approved successfully!');
        
        // Refresh data to update status
        const registrationResponse = await apiClient.get(`/api/v1/sub-customer-registrations/${registrationId}`);
        if (registrationResponse.data.code === 200 && registrationResponse.data.data) {
          setCurrentData(registrationResponse.data.data);
        }
      } else {
        const errorResponse = response.data;
        message.error(errorResponse.message || 'Failed to approve sub customer registration');
        setErrorMessage(errorResponse.message || 'Failed to approve');
        setErrorDetails(errorResponse.error || '');
        setErrorModalVisible(true);
      }
    } catch (error: any) {
      console.error("Error approving Sub Customer Registration:", error);
      
      if (error.response?.data) {
        const errorData = error.response.data;
        setErrorMessage(errorData.message || 'Failed to approve sub customer registration');
        setErrorDetails(errorData.error || '');
        setErrorModalVisible(true);
      } else {
        message.error('Network error or server unavailable');
      }
    } finally {
      setApproveLoading(false);
    }
  };

  // Handle store image upload
  const handleStoreUpload = async (file: File) => {
    try {
      const base64 = await convertToBase64(file);
      setStoreImage(base64);
      message.success('Store image uploaded successfully');
      return false;
    } catch (error) {
      message.error('Failed to upload store image');
      return false;
    }
  };

  // Convert SalesOrderItem to OrderDetail
  const convertSalesOrderItemToOrderDetail = (salesItem: SalesOrderItem): OrderDetail => {
    return {
      id: salesItem.id || Date.now(),
      item_id: salesItem.item_id,
      qty_lvl_3: salesItem.qty_lvl_3 || 0,
      conv_lvl_3: salesItem.conv_lvl_3 || 1,
      uom_lvl_3: salesItem.uom_lvl_3 || 'Pcs',
      qty_lvl_2: salesItem.qty_lvl_2 || 0,
      conv_lvl_2: salesItem.conv_lvl_2 || 1,
      uom_lvl_2: salesItem.uom_lvl_2 || 'Box',
      qty_lvl_1: salesItem.qty_lvl_1,
      conv_lvl_1: salesItem.conv_lvl_1,
      uom_lvl_1: salesItem.uom_lvl_1,
      qty: salesItem.qty,
      uom_id: salesItem.uom_id,
      stock_uom: 1,
      price_list_rate: salesItem.price_list_rate,
      price_after_discount: salesItem.price_after_discount,
      amount: salesItem.amount,
      discount_percentage: salesItem.discount_percentage || 0,
      discount_amount: salesItem.discount_amount || 0,
      is_free_item: salesItem.is_free_item,
    };
  };

  // Convert OrderDetail to SalesOrderItem
  const convertOrderDetailToSalesOrderItem = (orderDetail: OrderDetail): SalesOrderItem => {
    return {
      id: orderDetail.id,
      item_id: orderDetail.item_id,
      qty_lvl_3: orderDetail.qty_lvl_3,
      conv_lvl_3: orderDetail.conv_lvl_3,
      uom_lvl_3: orderDetail.uom_lvl_3,
      qty_lvl_2: orderDetail.qty_lvl_2,
      conv_lvl_2: orderDetail.conv_lvl_2,
      uom_lvl_2: orderDetail.uom_lvl_2,
      qty_lvl_1: orderDetail.qty_lvl_1,
      conv_lvl_1: orderDetail.conv_lvl_1,
      uom_lvl_1: orderDetail.uom_lvl_1,
      qty: orderDetail.qty,
      uom_id: orderDetail.uom_id,
      price_list_rate: orderDetail.price_list_rate,
      price_after_discount: orderDetail.price_after_discount,
      amount: orderDetail.amount,
      discount_percentage: orderDetail.discount_percentage,
      discount_amount: orderDetail.discount_amount,
      is_free_item: orderDetail.is_free_item,
    };
  };

  // Handle add item
  const handleAddItem = () => {
    setEditingItem(null);
    setItemModalVisible(true);
  };

  // Handle item submit from modal
  const handleItemSubmit = async (salesItem: SalesOrderItem) => {
    const orderDetail = convertSalesOrderItemToOrderDetail(salesItem);
    
    if (editingItem) {
      const updatedItems = orderDetails.map(item => 
        item.id === editingItem.id ? { ...item, ...orderDetail } : item
      );
      setOrderDetails(updatedItems);
    } else {
      const newItem: OrderDetail = {
        ...orderDetail,
        id: Date.now(),
      };
      setOrderDetails([...orderDetails, newItem]);
    }
    
    setItemModalVisible(false);
  };

  // Handle delete item
  const handleDeleteItem = async (itemId: number) => {
    try {
      const updatedItems = orderDetails.filter(item => item.id !== itemId);
      setOrderDetails(updatedItems);
      message.success('Item deleted successfully');
    } catch (error: any) {
      console.error("Error deleting item:", error);
      message.error('Failed to delete item');
    }
  };

  // Get item name from item prices
  const getItemName = (itemId: number) => {
    const item = itemPrices.find(i => i.item_id === itemId);
    return item ? `${item.item_code} - ${item.item_name}` : `Item ${itemId}`;
  };

  // Format currency
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  // Order details table columns
  const orderDetailColumns = [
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
      width: 200,
      render: (itemId: number) => getItemName(itemId),
    },
    {
      title: 'QUANTITY',
      key: 'quantity',
      width: 120,
      render: (_: any, record: OrderDetail) => (
        <div>
          <div className="font-medium">{record.qty.toLocaleString()}</div>
          {record.qty_lvl_1 > 0 && (
            <div className="text-xs text-gray-500">
              L1: {record.qty_lvl_1} {record.uom_lvl_1}
            </div>
          )}
          {record.qty_lvl_2 > 0 && (
            <div className="text-xs text-gray-500">
              L2: {record.qty_lvl_2} {record.uom_lvl_2}
            </div>
          )}
          {record.qty_lvl_3 > 0 && (
            <div className="text-xs text-gray-500">
              L3: {record.qty_lvl_3} {record.uom_lvl_3}
            </div>
          )}
        </div>
      ),
    },
    {
      title: 'PRICE LIST RATE',
      dataIndex: 'price_list_rate',
      key: 'price_list_rate',
      width: 120,
      render: (rate: number) => formatCurrency(rate),
    },
    {
      title: 'DISCOUNT',
      dataIndex: 'discount_percentage',
      key: 'discount_percentage',
      width: 100,
      render: (discount: number) => discount ? `${discount}%` : '-',
    },
    {
      title: 'AMOUNT',
      dataIndex: 'amount',
      key: 'amount',
      width: 120,
      render: (amount: number) => amount ? formatCurrency(amount) : '-',
    },
    {
      title: 'FREE ITEM',
      dataIndex: 'is_free_item',
      key: 'is_free_item',
      width: 100,
      render: (isFree: boolean) => (
        <Tag color={isFree ? 'green' : 'default'}>
          {isFree ? 'YES' : 'NO'}
        </Tag>
      ),
    },
    {
      title: 'ACTION',
      key: 'action',
      width: 120,
      render: (_: any, record: OrderDetail) => (
        <Space>
          <Button 
            type="primary" 
            size="small" 
            icon={<EditOutlined />}
            disabled={isApproved}
            onClick={() => {
              setEditingItem(record);
              setItemModalVisible(true);
            }}
          >
            Edit
          </Button>
          <Popconfirm
            title="Are you sure to delete this item?"
            onConfirm={() => handleDeleteItem(record.id!)}
            okText="Yes"
            cancelText="No"
            disabled={isApproved}
          >
            <Button 
              danger 
              size="small" 
              icon={<DeleteOutlined />}
              disabled={isApproved}
            >
              Delete
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  // Handle form submission
  const handleSubmit = async (values: any) => {
    console.log('=== FORM SUBMIT TRIGGERED ===');
    console.log('Form values:', values);
    console.log('Order details:', orderDetails);
    console.log('Order details length:', orderDetails.length);
    console.log('Is Approved:', isApproved);
    console.log('Is Pending:', isPending);

    if (isApproved) {
      message.warning('Cannot update approved registration');
      return;
    }

    try {
      setLoading(true);

      // Validate order details (optional)
      if (orderDetails.length === 0) {
        message.warning('No order details added. Proceeding with update...');
        console.warn('⚠️ WARNING: Submitting without order details');
      }

      // Images are optional for update
      if (!ktpImage) {
        console.warn('⚠️ No KTP image');
      }

      if (!storeImage) {
        console.warn('⚠️ No store image');
      }

      // Prepare the payload
      const payload = {
        name: values.name,
        owner_name: values.owner_name,
        phone: values.phone,
        customer_address: values.customer_address,
        main_customer_id: values.main_customer_id || null,
        customer_main_channel: values.customer_main_channel,
        branch_id: values.branch_id,
        categories_id: values.categories_id || null,
        latitude: values.latitude,
        longitude: values.longitude,
        terms_of_payment_id: values.terms_of_payment_id || 1,
        nik: values.nik || '',
        npwp: values.npwp || '',
        npwp_name: values.npwp_name || '',
        npwp_address: values.npwp_address || '',
        sales_frequency: values.sales_frequency,
        ktp_customer: ktpImage,
        store_image: storeImage,
        order_details: orderDetails.map(({ key, item_name, item_code, ...detail }) => detail),
      };

      console.log('=== SENDING UPDATE REQUEST ===');
      console.log('URL:', `/api/v1/sub-customer-registrations/${registrationId}`);
      console.log('Payload:', payload);

      // Submit to API
      const response = await apiClient.put(`/api/v1/sub-customer-registrations/${registrationId}`, payload);

      console.log('=== UPDATE RESPONSE ===');
      console.log('Response:', response.data);

      if (response.data.code === 200 || response.data.code === 201) {
        setUpdatedRegistrationId(currentData?.registration_id || 'Sub Customer Registration');
        setSuccessModalVisible(true);
        message.success('Sub customer registration updated successfully');
      } else {
        message.error(response.data.message || 'Failed to update sub customer registration');
      }
    } catch (error: any) {
      console.error('=== UPDATE ERROR ===');
      console.error('Error:', error);
      console.error('Error response:', error.response?.data);
      message.error(error.response?.data?.message || 'Failed to update sub customer registration');
    } finally {
      setLoading(false);
    }
  };

  // Handle success modal OK
  const handleSuccessModalOk = () => {
    setSuccessModalVisible(false);
    router.push('/dashboard/sub-customer-registration');
  };

  // Convert editing item for modal
  const editingItemForModal = editingItem ? convertOrderDetailToSalesOrderItem(editingItem) : null;

  // Show loading spinner while fetching data
  if (pageLoading) {
    return (
      <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
        <Sidebar />
        
        <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
          <Navbar />
          
          <main className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <Spin size="large" indicator={<LoadingOutlined style={{ fontSize: 48 }} spin />} />
              <div className="mt-4 text-lg text-gray-600">Loading registration data...</div>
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
            <Form
            form={form}
            layout="vertical"
            onFinish={handleSubmit}
            onFinishFailed={(errorInfo) => {
              console.log('=== FORM VALIDATION FAILED ===');
              console.log('Error Info:', errorInfo);
              console.log('Error fields:', errorInfo.errorFields);
              console.log('Values:', errorInfo.values);
              
              // Show all errors
              errorInfo.errorFields.forEach((field) => {
                console.log(`Field: ${field.name}, Errors:`, field.errors);
              });
              
              message.error(`Please fill in all required fields. Found ${errorInfo.errorFields.length} errors.`);
              
              // Scroll to first error field
              const firstErrorField = errorInfo.errorFields[0];
              if (firstErrorField) {
                form.scrollToField(firstErrorField.name);
              }
            }}
            onValuesChange={(changedValues, allValues) => {
              console.log('Form values changed:', changedValues);
              console.log('All values:', allValues);
            }}
            className="space-y-6"
          >
            {/* Customer Information Card */}
            <Card title={
              <span>
                <UserOutlined className="mr-2" />
                Customer Information
              </span>
            } className="shadow-sm">
              <Row gutter={[16, 16]}>
                <Col xs={24} md={12}>
                  <Form.Item
                    name="name"
                    label="Store Name"
                    rules={[{ message: 'Please enter store name' }]}
                  >
                    <Input placeholder="Enter store name" disabled={isApproved} />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item
                    name="owner_name"
                    label="Owner Name"
                    rules={[{ message: 'Please enter owner name' }]}
                  >
                    <Input placeholder="Enter owner name" disabled={isApproved} />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item
                    name="phone"
                    label="Phone"
                    rules={[{ message: 'Please enter phone number' }]}
                  >
                    <Input placeholder="Enter phone number" disabled={isApproved} />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item
                    name="customer_main_channel"
                    label="Main Channel"
                    rules={[{ message: 'Please select main channel' }]}
                  >
                    <Select placeholder="Select main channel" disabled={isApproved}>
                      <Option value="Modern Trade">Modern Trade</Option>
                      <Option value="General Trade">General Trade</Option>
                      <Option value="Retail">Retail</Option>
                      <Option value="Online">Online</Option>
                    </Select>
                  </Form.Item>
                </Col>
                <Col xs={24}>
                  <Form.Item
                    name="customer_address"
                    label="Address"
                    rules={[{ message: 'Please enter address' }]}
                  >
                    <TextArea rows={3} placeholder="Enter customer address" disabled={isApproved} />
                  </Form.Item>
                </Col>
                <Col xs={24} md={8}>
                  <Form.Item
                    name="main_customer_id"
                    label="Main Customer ID"
                  >
                    <InputNumber style={{ width: '100%' }} placeholder="Enter main customer ID" disabled={isApproved} />
                  </Form.Item>
                </Col>
                <Col xs={24} md={8}>
                  <Form.Item
                    name="branch_id"
                    label="Branch"
                  >
                    <Select
                      placeholder="Select Branch"
                      style={{height: "40px"}}
                      showSearch
                      disabled={isApproved}
                      filterOption={(input, option) => 
                        (option?.children as unknown as string)?.toLowerCase().includes(input.toLowerCase())
                      }
                    >
                      {branches.map(branch => (
                        <Option key={branch.id} value={branch.id}>
                          {branch.code ? `${branch.code} - ${branch.name}` : branch.name}
                        </Option>
                      ))}
                    </Select>
                  </Form.Item>
                </Col>
                <Col xs={24} md={8}>
                  <Form.Item
                    name="categories_id"
                    label="Category ID"
                  >
                    <InputNumber style={{ width: '100%' }} placeholder="Enter category ID" disabled={isApproved} />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item
                    name="latitude"
                    label="Latitude"
                    rules={[{ message: 'Please enter latitude' }]}
                  >
                    <Input placeholder="Enter latitude (e.g., -6.2297)" disabled={isApproved} />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item
                    name="longitude"
                    label="Longitude"
                    rules={[{ message: 'Please enter longitude' }]}
                  >
                    <Input placeholder="Enter longitude (e.g., 106.8070)" disabled={isApproved} />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item
                    name="terms_of_payment_id"
                    label="Terms of Payment"

                  >
                    <Select placeholder="Select terms of payment" disabled={isApproved}>
                      <Option value={1}>COD</Option>
                    </Select>
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item
                    label="Sales Frequency"
                    name="sales_frequency"
                    rules={[{ message: 'Please select sales frequency' }]}
                  >
                    <Select placeholder="Select sales frequency" disabled={isApproved}>
                      <Option value="Ganjil">Ganjil</Option>
                      <Option value="Genap">Genap</Option>
                      <Option value="Ganjil dan Genap">Ganjil dan Genap</Option>
                    </Select>
                  </Form.Item>
                </Col>
              </Row>
            </Card>

            {/* Identity Information Card */}
            <Card title={
              <span>
                <FileTextOutlined className="mr-2" />
                Identity Information
              </span>
            } className="shadow-sm">
              <Row gutter={[16, 16]}>
                <Col xs={24} md={12}>
                  <Form.Item
                    name="nik"
                    label="NIK"
                    rules={[{ required: false, message: 'Please enter NIK' }]}
                  >
                    <Input placeholder="Enter NIK (optional)" disabled={isApproved} />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item
                    name="npwp"
                    label="NPWP"
                  >
                    <Input placeholder="Enter NPWP (optional)" disabled={isApproved} />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item
                    name="npwp_name"
                    label="NPWP Name"
                  >
                    <Input placeholder="Enter NPWP name" disabled={isApproved} />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item
                    name="npwp_address"
                    label="NPWP Address"
                  >
                    <Input placeholder="Enter NPWP address" disabled={isApproved} />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item
                    label="KTP Image"
                    rules={[{ required: false, message: 'Please upload KTP image' }]}
                  >
                    <Upload
                      beforeUpload={handleKtpUpload}
                      maxCount={1}
                      accept="image/*"
                      disabled={isApproved}
                    >
                      <Button icon={<UploadOutlined />} disabled={isApproved}>
                        {ktpImage ? 'Change KTP Image' : 'Upload KTP'}
                      </Button>
                    </Upload>
                    {ktpImage && <div className="text-green-600 mt-1">✓ KTP image available</div>}
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item
                    label="Store Image"
                    rules={[{ required: false, message: 'Please upload store image' }]}
                  >
                    <Upload
                      beforeUpload={handleStoreUpload}
                      maxCount={1}
                      accept="image/*"
                      disabled={isApproved}
                    >
                      <Button icon={<UploadOutlined />} disabled={isApproved}>
                        {storeImage ? 'Change Store Image' : 'Upload Store Image'}
                      </Button>
                    </Upload>
                    {storeImage && <div className="text-green-600 mt-1">✓ Store image available</div>}
                  </Form.Item>
                </Col>
              </Row>
            </Card>

            {/* Order Details Card */}
            <Card title={
              <div className="flex justify-between items-center">
                <span>
                  <InboxOutlined className="mr-2" />
                  Order Details
                </span>
                {!isApproved && (
                  <Button 
                    type="primary" 
                    icon={<PlusOutlined />}
                    onClick={handleAddItem}
                  >
                    Add Item
                  </Button>
                )}
              </div>
            } className="shadow-sm">
              <div className="bg-gray-50 rounded-lg p-4">
                <Table
                  columns={orderDetailColumns}
                  dataSource={orderDetails}
                  rowKey="id"
                  pagination={false}
                  scroll={{ x: 1200 }}
                  size="small"
                  className="bg-white rounded-lg"
                />
                
                {orderDetails.length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    <InboxOutlined className="text-4xl mb-2" />
                    <p>No items added yet. {!isApproved && 'Click "Add Item" to get started.'}</p>
                  </div>
                )}

                {orderDetails.length > 0 && (
                  <div className="mt-4 bg-blue-50 p-4 rounded-lg border border-blue-200">
                    <div className="flex justify-between items-center">
                      <span className="text-blue-800 font-medium">Total Items:</span>
                      <span className="text-blue-900 font-bold">{orderDetails.length}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-blue-800 font-medium">Total Quantity:</span>
                      <span className="text-blue-900 font-bold">
                        {orderDetails.reduce((sum, item) => sum + item.qty, 0).toLocaleString()}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </Card>

            {/* Submit Buttons */}
            <div className="flex justify-end space-x-4">
              <Button 
                size="large" 
                onClick={() => router.back()}
              >
                {isApproved ? 'Back' : 'Cancel'}
              </Button>
              
              {isPending && (
                <>
                  <Popconfirm
                    title="Approve Sub Customer Registration"
                    description="Are you sure you want to approve this sub customer registration? This action cannot be undone."
                    onConfirm={handleApprove}
                    okText="Yes, Approve"
                    cancelText="Cancel"
                    okType="primary"
                  >
                    <Button 
                      type="default"
                      icon={<CheckOutlined />}
                      loading={approveLoading}
                      size="large"
                      style={{ 
                        backgroundColor: '#52c41a',
                        borderColor: '#52c41a',
                        color: 'white',
                      }}
                    >
                      Approve
                    </Button>
                  </Popconfirm>
                  
                  <Button
                    type="primary"
                    size="large"
                    htmlType="submit"
                    loading={loading}
                    icon={<SaveOutlined />}
                    style={{ backgroundColor: '#F97316', borderColor: '#F97316' }}
                    onClick={(e) => {
                      console.log('=== BUTTON CLICKED ===');
                      console.log('Event:', e);
                      console.log('Form values:', form.getFieldsValue());
                      console.log('Order details:', orderDetails);
                      console.log('isPending:', isPending);
                      console.log('isApproved:', isApproved);
                      
                      // Manual trigger form submit
                      form.submit();
                    }}
                  >
                    Update Sub Customer Registration
                  </Button>
                </>
              )}
              
              {isApproved && (
                <div className="bg-green-50 border border-green-200 rounded-lg px-4 py-2">
                  <span className="text-green-700 font-medium">
                    <CheckOutlined className="mr-2" />
                    This registration has been approved and cannot be modified
                  </span>
                </div>
              )}
            </div>
          </Form>

          {/* Footer */}
          <div className="mt-8 text-center text-sm text-gray-500">
            Copyright © 2025 Rama Putra Djaya. All Rights Reserved
          </div>
        </main>
      </div>

      {/* Add Edit Item Modal */}
      <AddEditItemModal
        visible={itemModalVisible}
        onCancel={() => setItemModalVisible(false)}
        onSubmit={handleItemSubmit}
        editingItem={editingItemForModal}
        items={items}
        uoms={uoms}
        loading={loading}
      />
      
      {/* Success Modal */}
      <SuccessModal
        visible={successModalVisible}
        onOk={handleSuccessModalOk}
        userName={updatedRegistrationId}
        title="Sub Customer Registration Updated Successfully!"
        message="has been updated successfully."
      />
      
      {/* Error Modal */}
      <Modal
        title={
          <div className="flex items-center">
            <ExclamationCircleOutlined className="text-red-500 mr-2" />
            <span>Approval Error</span>
          </div>
        }
        open={errorModalVisible}
        onOk={() => setErrorModalVisible(false)}
        onCancel={() => setErrorModalVisible(false)}
        footer={[
          <Button key="ok" type="primary" danger onClick={() => setErrorModalVisible(false)}>
            Close
          </Button>
        ]}
        centered
      >
        <div className="py-4">
          <p className="text-gray-800 mb-3">{errorMessage}</p>
          {errorDetails && (
            <div className="bg-red-50 border border-red-200 rounded p-3">
              <p className="text-sm text-red-700 font-medium mb-1">Technical Details:</p>
              <p className="text-sm text-red-600">{errorDetails}</p>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}