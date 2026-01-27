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
  Popconfirm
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
  FileTextOutlined
} from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter } from "next/navigation";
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

interface Branches {
  code: string;
  name: string;
  id: number;
}

interface customer {
  code: string;
  name: string;
  id: number;
}
interface Category {
  id: number;
  segment: string;
  channel: string;
  sub_channel?: string;
  price_list_id: number;
  price_list?: {
    id: number;
    name: string;
    description: string;
  };
}

export default function CreateSubCustomerPage() {
  const router = useRouter();
  const [form] = Form.useForm();
  const [itemModalVisible, setItemModalVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [itemPrices, setItemPrices] = useState<ItemPrice[]>([]);
  const [orderDetails, setOrderDetails] = useState<OrderDetail[]>([]);
  const [ktpImage, setKtpImage] = useState<string>('');
  const [storeImage, setStoreImage] = useState<string>('');
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [createdRegistrationId, setCreatedRegistrationId] = useState('');
  const [editingItem, setEditingItem] = useState<OrderDetail | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [uoms, setUoms] = useState<UOM[]>([]);
  const [branches, setBranches] = useState<Branches []> ([])
  const [customers, setCustomers] = useState< customer[]> ([])
  const [categories, setCategories] = useState<Category[]>([]);

  // Fetch item prices on component mount
  useEffect(() => {
    const fetchItemPrices = async () => {
      try {
        const response = await apiClient.get<ItemPricesResponse>('/api/v1/item-prices');
        if (response.data.data.item_prices) {
          setItemPrices(response.data.data.item_prices);
        }
        const responses = await apiClient.get('/api/v1/branches');
        if (responses.data.data) {
          setBranches(responses.data.data)
        } 

        const categoriesResponse = await apiClient.get('/api/v1/customer-categories');
        if (categoriesResponse.data.data) {
          setCategories(categoriesResponse.data.data);
        }

      } catch (error) {
        console.error('Error fetching item prices:', error);
        message.error('Failed to load item prices');
      }
    };

    const fecthcustomer = async () => {
      try {
        const response = await apiClient.get('/api/v1/customers')
        if (response.data.data) {
          setCustomers(response.data.data)
        }
      } catch (error) {
        console.error("errro" , error)
      }
    }


    const fetchItems = async () => {
      try {
        const itemsResponse = await apiClient.get('/api/v1/items');
        if (itemsResponse.data.data) {
          setItems(itemsResponse.data.data);
        }
      } catch (error) {
        console.error('Items fetch failed:', error);
        setItems([]);
      }
    };

    const fetchUoms = async () => {
      try {
        const uomsResponse = await apiClient.get('/api/v1/uoms');
        if (uomsResponse.data.data) {
          setUoms(uomsResponse.data.data);
        }
      } catch (error) {
        console.error('UOMs fetch failed:', error);
        setUoms([]);
      }
    };

    fetchItemPrices();
    fetchItems();
    fetchUoms();
    fecthcustomer();
  }, []);
  

  // Convert file to base64
  const convertToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const result = reader.result as string;
        resolve(result.split(',')[1]); // Remove data:image/jpeg;base64, prefix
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
      return false; // Prevent default upload behavior
    } catch (error) {
      message.error('Failed to upload KTP image');
      return false;
    }
  };

  // Handle store image upload
  const handleStoreUpload = async (file: File) => {
    try {
      const base64 = await convertToBase64(file);
      setStoreImage(base64);
      message.success('Store image uploaded successfully');
      return false; // Prevent default upload behavior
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
      stock_uom: 1, // Default value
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
      // Update existing item
      const updatedItems = orderDetails.map(item => 
        item.id === editingItem.id ? { ...item, ...orderDetail } : item
      );
      setOrderDetails(updatedItems);
    } else {
      // Add new item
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
          {record.qty_lvl_1 && (
            <div className="text-xs text-gray-500">
              L1: {record.qty_lvl_1} {record.uom_lvl_1}
            </div>
          )}
          {record.qty_lvl_2 && (
            <div className="text-xs text-gray-500">
              L2: {record.qty_lvl_2} {record.uom_lvl_2}
            </div>
          )}
          {record.qty_lvl_3 && (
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

  // Handle form submission
  const handleSubmit = async (values: any) => {
    try {
      setLoading(true);

      // Validate that at least one order detail is added
      if (orderDetails.length === 0) {
        message.error('Please add at least one order detail');
        return;
      }

      // Prepare the payload
      const payload: FormData = {
        ...values,
        ktp_customer: ktpImage,
        store_image: storeImage,
        order_details: orderDetails.map(({ key, item_name, item_code, ...detail }) => detail),
      };

      // Submit to API
      const response = await apiClient.post('/api/v1/sub-customer-registrations', payload);

      if (response.data.code === 200 || response.data.code === 201) {
        setCreatedRegistrationId(response.data.data?.registration_id || 'New Sub Customer Registration');
        setSuccessModalVisible(true);
      } else {
        message.error('Failed to create sub customer registration');
      }
    } catch (error: any) {
      console.error('Error creating sub customer registration:', error);
      message.error(error.response?.data?.message || 'Failed to create sub customer registration');
    } finally {
      setLoading(false);
    }
  };

  // Handle success modal OK
  const handleSuccessModalOk = () => {
    setSuccessModalVisible(false);
    router.push('/dashboard/sub-customer/sub-customer-list');
  };

  // Convert editing item for modal
  const editingItemForModal = editingItem ? convertOrderDetailToSalesOrderItem(editingItem) : null;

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
              className="flex items-center text-gray-600 hover:text-gray-800"
              style={{ fontSize: '14px' }}
              onClick={() => router.back()}
            >
              Back
            </Button>
            
            <div className="text-xl font-semibold text-gray-800">
              Create Sub Customer Registration
            </div>
          </div>

          <Form
            form={form}
            layout="vertical"
            onFinish={handleSubmit}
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
                    rules={[{  message: 'Please enter store name' }]}
                  >
                    <Input placeholder="Enter store name" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item
                    name="owner_name"
                    label="Owner Name"
                    rules={[{  message: 'Please enter owner name' }]}
                  >
                    <Input placeholder="Enter owner name" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item
                    name="phone"
                    label="Phone"
                    rules={[{  message: 'Please enter phone number' }]}
                  >
                    <Input placeholder="Enter phone number" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item
                    name="customer_main_channel"
                    label="Main Channel"
                    rules={[{  message: 'Please select main channel' }]}
                  >
                    <Select placeholder="Select main channel">
                      <Option value="Modern Trade">Modern Trade</Option>
                      <Option value="General Trade">General Trade</Option>
                    </Select>
                  </Form.Item>
                </Col>
                <Col xs={24}>
                  <Form.Item
                    name="customer_address"
                    label="Address"
                    rules={[{  message: 'Please enter address' }]}
                  >
                    <TextArea rows={3} placeholder="Enter customer address" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={8}>
                  <Form.Item
                    name="main_customer_id"
                    label="Main Customer ID"
                    rules={[{  message: 'Please enter main customer ID' }]}
                  >
                    <Select
                    placeholder="select customer"
                    style= {{height : '40px'}}
                    showSearch
                    filterOption={(input, option) => 
                          (option?.children as unknown as string)?.toLowerCase().includes(input.toLowerCase())
                        }
                    >
                      {customers.map(cust => (
                        <Option key={cust.id} value={cust.id}>
                          {cust.code ? `${cust.code} - ${cust.name}` : cust.name}
                        </Option>
                      ))}

                    </Select>

                  </Form.Item>
                </Col>
                <Col xs={24} md={8}>
                  <Form.Item
                    name="branch_id"
                    label="Branch ID"
                    rules={[{  message: 'Please enter branch ID' }]}
                  >
                    <Select
                    placeholder="select branch"
                    style= {{height : '40px'}}
                    showSearch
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
                    rules={[{  message: 'Please enter category ID' }]}
                    
                  >
                    <Select
                    placeholder="select categories"
                    style= {{height : '40px'}}
                    showSearch
                    filterOption={(input, option) => 
                          (option?.children as unknown as string)?.toLowerCase().includes(input.toLowerCase())
                        }
                    >
                      {categories.map(cat => (
                        <Option key={cat.id} value={cat.id}>
                          {cat.segment ? `${cat.segment} - ${cat.channel}` : cat.channel}
                        </Option>
                      ))}

                    </Select>
                    

                  </Form.Item>
                </Col>

                <Col xs={24} md={12}>
                  <Form.Item
                    name="latitude"
                    label="Latitude"
                    rules={[{  message: 'Please enter latitude' }]}
                  >
                    <Input placeholder="Enter latitude (e.g., -6.2297)" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item
                    name="longitude"
                    label="Longitude"
                    rules={[{  message: 'Please enter longitude' }]}
                  >
                    <Input placeholder="Enter longitude (e.g., 106.8070)" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item
                      label="Terms of Payment"
                      name="terms_of_payment_id"
                      rules={[{  message: 'Please input sub district!' }]}
                    >
                      <Select placeholder="Terms of Payment">
                        <Option value={1}>COD</Option>
                      </Select>
                    </Form.Item>
                </Col>

                  <Col span={12}>
                    <Form.Item
                      label="Sales Frequency"
                      name="sales_frequency"
                      rules={[{  message: 'Please input sub district!' }]}
                    >
                      <Select placeholder="sales frequency">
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
                    rules={[{  message: 'Please enter NIK' }]}
                  >
                    <Input placeholder="Enter NIK" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item
                    name="npwp"
                    label="NPWP"
                    rules={[{  message: 'Please enter NPWP' }]}
                  >
                    <Input placeholder="Enter NPWP" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item
                    name="npwp_name"
                    label="NPWP Name"
                    rules={[{  message: 'Please enter NPWP name' }]}
                  >
                    <Input placeholder="Enter NPWP name" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item
                    name="npwp_address"
                    label="NPWP Address"
                    rules={[{  message: 'Please enter NPWP address' }]}
                  >
                    <Input placeholder="Enter NPWP address" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item
                    label="KTP Image"
                    rules={[{  message: 'Please upload KTP image' }]}
                  >
                    <Upload
                      beforeUpload={handleKtpUpload}
                      maxCount={1}
                      accept="image/*"
                    >
                      <Button icon={<UploadOutlined />}>Upload KTP</Button>
                    </Upload>
                    {ktpImage && <div className="text-green-600 mt-1">✓ KTP uploaded</div>}
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item
                    label="Store Image"
                    rules={[{  message: 'Please upload store image' }]}
                  >
                    <Upload
                      beforeUpload={handleStoreUpload}
                      maxCount={1}
                      accept="image/*"
                    >
                      <Button icon={<UploadOutlined />}>Upload Store Image</Button>
                    </Upload>
                    {storeImage && <div className="text-green-600 mt-1">✓ Store image uploaded</div>}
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
                <Button 
                  type="primary" 
                  icon={<PlusOutlined />}
                  onClick={handleAddItem}
                >
                  Add Item
                </Button>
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
                    <p>No items added yet. Click "Add Item" to get started.</p>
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

            {/* Submit Button */}
            <div className="flex justify-end space-x-4">
              <Button 
                size="large" 
                onClick={() => router.back()}
              >
                Cancel
              </Button>
              <Button
                type="primary"
                size="large"
                htmlType="submit"
                loading={loading}
                icon={<SaveOutlined />}
                style={{ backgroundColor: '#F97316', borderColor: '#F97316' }}
              >
                Create Sub Customer Registration
              </Button>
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
        userName={createdRegistrationId}
        title="Sub Customer Registration Created Successfully!"
        message="has been created successfully."
      />
    </div>
  );
}