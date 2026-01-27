'use client';

import { useState, useEffect } from 'react';
import { Form, Button, Input, Select, Space, message, Table, Tag, Modal, Popconfirm, InputNumber, Switch, Upload, Row, Col } from 'antd';
import { LeftOutlined, InboxOutlined, EnvironmentOutlined, UserOutlined, EditOutlined, DeleteOutlined, PlusOutlined, UploadOutlined, ShopOutlined, FileTextOutlined, CheckOutlined, ExclamationCircleOutlined } from '@ant-design/icons';
import { useRouter, useParams } from 'next/navigation';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import SuccessModal from '@/app/components/dialog-box/dialog-box';
import type { UploadFile, UploadProps } from 'antd/es/upload/interface';
import AddEditItemModal from '@/app/components/modals/AddEditItemModal'; 
import { data } from 'framer-motion/client';
import { Button as ShadcnButton } from "@/components/ui/button";

const { Option } = Select;
const { TextArea } = Input;

interface Branch {
  id: number;
  name: string;
  code?: string;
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

interface User {
  id: number;
  code: string;
  sales_code: string;
  employee_code: string;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  phone: string;
  location: string;
  territory: string;
  role_id: number;
  role: string;
  user_type: string;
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
  price_list: {
    id: number;
    name: string;
    description: string;
  };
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

interface OrderDetail {
  uom_id: number | undefined;
  id?: number;
  item_id: number;
  qty_lvl_3?: number;
  conv_lvl_3?: number;
  uom_lvl_3?: string;
  qty_lvl_2?: number;
  conv_lvl_2?: number;
  uom_lvl_2?: string;
  qty_lvl_1: number;
  conv_lvl_1?: number;
  uom_lvl_1: string;
  qty: number;
  stock_uom: number;
  price_list_rate: number;
  price_after_discount?: number;
  amount?: number;
  discount_percentage?: number;
  discount_amount?: number;
  is_free_item: boolean;
}

interface CustomerRegistration {
  id?: number;
  registration_customer_id?: number;
  customer_registration_id?: string;
  name: string;
  owner_name: string;
  phone: string;
  customer_address: string;
  city: string;
  province: string;
  district: string;
  sub_district: string;
  zip_code: string;
  customer_main_channel: string;
  is_pkp: boolean;
  branch_id: number;
  categories_id: number;
  latitude: string;
  longitude: string;
  user_id: number;
  sales_frequency: string;
  nik: string;
  npwp: string;
  npwp_name: string;
  npwp_address: string;
  ktp_customer?: string;
  store_image?: string;
  order_details: OrderDetail[];
  status?: string;
  registered_customer_id?: string;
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

export default function EditCustomerRegistrationPage() {
  const router = useRouter();
  const params = useParams();
  const registrationId = params?.id as string;
  
  const [form] = Form.useForm();
  const [itemForm] = Form.useForm();
  const [registration, setRegistration] = useState<CustomerRegistration>({
    name: '',
    owner_name: '',
    phone: '',
    customer_address: '',
    city: '',
    province: '',
    district: '',
    sub_district: '',
    zip_code: '',
    customer_main_channel: 'General Trade',
    is_pkp: false,
    branch_id: 0,
    categories_id: 0,
    latitude: '',
    longitude: '',
    user_id: 0,
    sales_frequency: 'Genap',
    nik: '',
    npwp: '',
    npwp_name: '',
    npwp_address: '',
    order_details: []
  });
  
  const [loading, setLoading] = useState(false);
  const [approveLoading, setApproveLoading] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);
  const [registrationLoading, setRegistrationLoading] = useState(true);
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [updatedRegistrationId, setUpdatedRegistrationId] = useState('');
  const [itemModalVisible, setItemModalVisible] = useState(false);
  const [editingItem, setEditingItem] = useState<OrderDetail | null>(null);
  const [itemLoading, setItemLoading] = useState(false);
  const [uoms, setUoms] = useState<UOM[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [errorModalVisible, setErrorModalVisible] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [errorDetails, setErrorDetails] = useState('');

  // Data states for dropdowns
  const [branches, setBranches] = useState<Branch[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [itemPrices, setItemPrices] = useState<ItemPrice[]>([]);

  // File states
  const [ktpFileList, setKtpFileList] = useState<UploadFile[]>([]);
  const [storeFileList, setStoreFileList] = useState<UploadFile[]>([]);

  // Check if registration is approved
  const isApproved = registration.status?.toLowerCase() === 'approved';
  const isDraft = registration.status?.toLowerCase() === 'pending' || !registration.status;
  const [retrybutton , setRetrybutton] = useState(true)
  

  useEffect(() => {
    if (registrationId) {
      Promise.all([
        fetchAllData(),
        fetchCustomerRegistration()
      ]).finally(() => {
        setDataLoading(false);
        setRegistrationLoading(false);
      });
    }
  }, [registrationId]);

  const fetchCustomerRegistration = async () => {
    setRegistrationLoading(true);
    try {
      const response = await apiClient.get(`/api/v1/customer-registrations/${registrationId}`);
      
      if (response.data.status === 'success' && response.data.data) {
        const registrationData = response.data.data;
        console.log('Fetched registration data:', registrationData);
        if (registrationData.status == "submitted") {
           if (!registrationData.registration_customer_id) {
          setRetrybutton(false) 
        } else {
          setRetrybutton(true)
        }
        }
        
        setRegistration(registrationData);

        const TOP_name = await apiClient.get('/api/v1/terms-of-payment')

        const tryfindtopname = TOP_name.data?.data?.find((TOP: { id: any; }) => TOP.id === registrationData.terms_of_payment_id)
        
        // Populate form with existing data
        form.setFieldsValue({
          name: registrationData.name,
          owner_name: registrationData.owner_name,
          phone: registrationData.phone,
          customer_address: registrationData.customer_address,
          city: registrationData.city,
          province: registrationData.province,
          district: registrationData.district,
          sub_district: registrationData.sub_district,
          zip_code: registrationData.zip_code,
          customer_main_channel: registrationData.customer_main_channel,
          is_pkp: registrationData.is_pkp,
          branch_id: registrationData.branch_id,
          categories_id: registrationData.categories_id,
          latitude: registrationData.latitude,
          longitude: registrationData.longitude,
          user_id: registrationData.user_id,
          sales_frequency: registrationData.sales_frequency,
          nik: registrationData.nik,
          npwp: registrationData.npwp,
          npwp_name: registrationData.npwp_name,
          npwp_address: registrationData.npwp_address,
          terms_of_payment_id: tryfindtopname ? tryfindtopname.name : "TERMS OF PAYMENT",
          registration_customer_id: registrationData.registration_customer_id,
          registered_customer_id: registrationData.registered_customer_id

        });

        // Handle existing images if they exist
        if (registrationData.ktp_customer) {
          setKtpFileList([{
            uid: '-1',
            name: 'ktp_customer.jpg',
            status: 'done',
            url: `data:image/jpeg;base64,${registrationData.ktp_customer}`
          }]);
        }

        if (registrationData.store_image) {
          setStoreFileList([{
            uid: '-1',
            name: 'store_image.jpg',
            status: 'done',
            url: `data:image/jpeg;base64,${registrationData.store_image}`
          }]);
        }

      } else {
        message.error('Failed to fetch customer registration data');
        router.push('/dashboard/customer-registration');
      }
    } catch (error: any) {
      console.error('Error fetching customer registration:', error);
      message.error('Failed to load customer registration data');
      router.push('/dashboard/customer-registration');
    } finally {
      setRegistrationLoading(false);
    }
  };

  const handleretry = async () => {
    try{
      setLoading(true)
      const response = await apiClient.post(`/api/v1/customer-registrations/${registrationId}/retry-integration`, {})
      console.log("Sukses:", response.data);
    } catch (error) {
      console.error("Error:", error);
      message.error('Retry failed. Please try again.');

    } finally {
      setLoading(false)
  }
}

  const fetchAllData = async () => {
    setDataLoading(true);
    try {
      // Fetch branches
      try {
        const branchesResponse = await apiClient.get('/api/v1/branches');
        if (branchesResponse.data.data) {
          setBranches(branchesResponse.data.data);
        }
      } catch (error) {
        console.error('Branches fetch failed:', error);
        setBranches([]);
      }

      try {
        const uomsResponse = await apiClient.get('/api/v1/uoms');
        console.log('UOMs response:', uomsResponse);
        if (uomsResponse.data.data && uomsResponse.data.data.length > 0) {
          setUoms(uomsResponse.data.data);
          console.log('UOMs set successfully:', uomsResponse.data.data.length);
        } else {
          setUoms([]);
        }
      } catch (uomError) {
        console.error('UOMs fetch failed:', uomError);
        setUoms([]);
        message.error('Failed to fetch UOMs');
      }

      try {
        const itemsResponse = await apiClient.get('/api/v1/items');
        console.log('Items response:', itemsResponse);
        if (itemsResponse.data.data && itemsResponse.data.data.length > 0) {
          setItems(itemsResponse.data.data);
          console.log('Items set successfully:', itemsResponse.data.data.length);
        } else {
          setItems([]);
        }
      } catch (itemError) {
        console.error('Items fetch failed:', itemError);
        setItems([]);
        message.error('Failed to fetch items');
      }

      // Fetch customer categories
      try {
        const categoriesResponse = await apiClient.get('/api/v1/customer-categories');
        if (categoriesResponse.data.data) {
          setCategories(categoriesResponse.data.data);
        }
      } catch (error) {
        console.error('Categories fetch failed:', error);
        setCategories([]);
      }

      // Fetch users
      try {
        const usersResponse = await apiClient.get('/api/v1/users');
        if (usersResponse.data.data) {
          setUsers(usersResponse.data.data);
        }
      } catch (error) {
        console.error('Users fetch failed:', error);
        setUsers([]);
      }

      // Fetch item prices
      try {
        const itemPricesResponse = await apiClient.get('/api/v1/item-prices');
        if (itemPricesResponse.data.data?.item_prices) {
          setItemPrices(itemPricesResponse.data.data.item_prices);
        }
      } catch (error) {
        console.error('Item prices fetch failed:', error);
        setItemPrices([]);
      }

    } catch (error) {
      console.error('Error in fetchAllData:', error);
      message.error('Failed to fetch dropdown data');
    } finally {
      setDataLoading(false);
    }
  };

  const convertFileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const base64String = reader.result as string;
        const base64 = base64String.split(',')[1];
        resolve(base64);
      };
      reader.onerror = error => reject(error);
    });
  };

  const handleSubmit = async (values: any) => {
    if (registration.order_details.length === 0) {
      message.error('Please add at least one order item');
      return;
    }

    setLoading(true);
    try {
      let ktpBase64 = registration.ktp_customer || '';
      let storeBase64 = registration.store_image || '';

      // Only convert to base64 if new files are uploaded
      if (ktpFileList.length > 0 && ktpFileList[0].originFileObj) {
        ktpBase64 = await convertFileToBase64(ktpFileList[0].originFileObj);
      }

      if (storeFileList.length > 0 && storeFileList[0].originFileObj) {
        storeBase64 = await convertFileToBase64(storeFileList[0].originFileObj);
      }

      const customerRegistrationData: CustomerRegistration = {
        id: registration.id,
        name: values.name,
        owner_name: values.owner_name,
        phone: values.phone,
        customer_address: values.customer_address,
        city: values.city,
        province: values.province,
        district: values.district,
        sub_district: values.sub_district,
        zip_code: values.zip_code,
        customer_main_channel: values.customer_main_channel,
        is_pkp: values.is_pkp,
        branch_id: values.branch_id,
        categories_id: values.categories_id,
        latitude: values.latitude,
        longitude: values.longitude,
        user_id: values.user_id,
        sales_frequency: values.sales_frequency,
        nik: values.nik,
        npwp: values.npwp,
        npwp_name: values.npwp_name,
        npwp_address: values.npwp_address,
        order_details: registration.order_details
      };

      if (ktpBase64) {
        customerRegistrationData.ktp_customer = ktpBase64;
      }
      if (storeBase64) {
        customerRegistrationData.store_image = storeBase64;
      }
      
      console.log('Updating Customer Registration data:', JSON.stringify(customerRegistrationData, null, 2));
      
      const response = await apiClient.put(`/api/v1/customer-registrations/${registrationId}`, customerRegistrationData);
      
      if (response.data.status === 'success' || response.status === 200 || response.status === 201) {
        setUpdatedRegistrationId(registration.customer_registration_id || 'Registration Updated');
        setSuccessModalVisible(true);
        message.success('Customer Registration updated successfully!');
      } else {
        message.error(response.data.message || 'Failed to update customer registration');
      }
    } catch (error: any) {
      console.error("Error updating Customer Registration:", error);
      
      if (error.response?.data) {
        const errorData = error.response.data;
        let errorMessage = 'Failed to update customer registration';
        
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

  const handleApprove = async () => {
    setApproveLoading(true);
    try {
      const response = await apiClient.put(`/api/v1/customer-registrations/${registrationId}/approve`);
      
      if (response.data.status === 'success' || response.status === 200 || response.status === 201) {
        message.success('Customer Registration approved successfully!');
        // Refresh the registration data to update the status
        await fetchCustomerRegistration();
      } else {
        const errorResponse = response.data;
        message.error(response.data.message || 'Failed to approve customer registration');
        setErrorMessage(errorResponse.message || 'Failed to import data');
        setErrorDetails(errorResponse.error || '');
        setErrorModalVisible(true);
      }
    } catch (error: any) {
      console.error("Error approving Customer Registration:", error);
      
      if (error.response?.data) {
        const errorData = error.response.data;
        const errorResponse = error.response.data;
        
        setErrorMessage(errorResponse.message || 'Failed to import data');
        setErrorDetails(errorResponse.error || '');
        setErrorModalVisible(true);
        
        message.error(errorMessage);
      } else {
        message.error('Network error or server unavailable');
      }
    } finally {
      setApproveLoading(false);
    }
  };

  const handleAddItem = () => {
    setEditingItem(null);
    itemForm.resetFields();
    itemForm.setFieldsValue({
      discount_percentage: 0,
      is_free_item: false,
      conv_lvl_1: 1,
      stock_uom: 1,
    });
    setItemModalVisible(true);
  };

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
      conv_lvl_1: orderDetail.conv_lvl_1 || 1,
      uom_lvl_1: orderDetail.uom_lvl_1,
      qty: orderDetail.qty,
      uom_id: orderDetail.uom_id,
      price_list_rate: orderDetail.price_list_rate,
      price_after_discount: orderDetail.price_after_discount || 0,
      amount: orderDetail.amount || 0,
      discount_percentage: orderDetail.discount_percentage,
      discount_amount: orderDetail.discount_amount,
      is_free_item: orderDetail.is_free_item,
    };
  };

  const editingItemForModal = editingItem ? convertOrderDetailToSalesOrderItem(editingItem) : null;

  const convertSalesOrderItemToOrderDetail = (salesItem: SalesOrderItem): OrderDetail => {
    return {
      id: salesItem.id,
      item_id: salesItem.item_id,
      qty_lvl_3: salesItem.qty_lvl_3,
      conv_lvl_3: salesItem.conv_lvl_3,
      uom_lvl_3: salesItem.uom_lvl_3,
      qty_lvl_2: salesItem.qty_lvl_2,
      conv_lvl_2: salesItem.conv_lvl_2,
      uom_lvl_2: salesItem.uom_lvl_2,
      qty_lvl_1: salesItem.qty_lvl_1,
      conv_lvl_1: salesItem.conv_lvl_1,
      uom_lvl_1: salesItem.uom_lvl_1,
      qty: salesItem.qty,
      uom_id: salesItem.uom_id,
      stock_uom: 1,
      price_list_rate: salesItem.price_list_rate,
      price_after_discount: salesItem.price_after_discount,
      amount: salesItem.amount,
      discount_percentage: salesItem.discount_percentage,
      discount_amount: salesItem.discount_amount,
      is_free_item: salesItem.is_free_item,
    };
  };

  const handleItemSubmit = async (salesItem: SalesOrderItem) => {
    const orderDetail = convertSalesOrderItemToOrderDetail(salesItem);
    
    if (editingItem) {
      const updatedItems = registration.order_details.map(item => 
        item.id === editingItem.id ? { ...item, ...orderDetail } : item
      );
      setRegistration({
        ...registration,
        order_details: updatedItems
      });
    } else {
      const newItem: OrderDetail = {
        id: Date.now(),
        ...orderDetail
      };
      setRegistration({
        ...registration,
        order_details: [...registration.order_details, newItem]
      });
    }
    
    setItemModalVisible(false);
  };

  const handleDeleteItem = async (itemId: number) => {
    try {
      const updatedItems = registration.order_details.filter(item => item.id !== itemId);
      
      setRegistration({
        ...registration,
        order_details: updatedItems
      });

      message.success('Item deleted successfully');
    } catch (error: any) {
      console.error("Error deleting item:", error);
      message.error('Failed to delete item');
    }
  };

  const handleBack = () => {
    router.push('/dashboard/customer-registration');
  };

  const handleSuccessModalOk = () => {
    setSuccessModalVisible(false);
    router.push('/dashboard/customer-registration');
  };

  const getCategoryName = (categoryId: number) => {
    const category = categories.find(c => c.id === categoryId);
    return category ? `${category.channel} - ${category.segment}` : `Category ${categoryId}`;
  };

  const getUserName = (userId: number) => {
    const user = users.find(u => u.id === userId);
    return user ? `${user.code} - ${user.full_name}` : `User ${userId}`;
  };

  const getBranchName = (branchId: number) => {
    const branch = branches.find(b => b.id === branchId);
    return branch ? `${branch.code} - ${branch.name}` : `Branch ${branchId}`;
  };

  const getItemName = (itemId: number) => {
    const item = itemPrices.find(i => i.item_id === itemId);
    return item ? `${item.item_code} - ${item.item_name}` : `Item ${itemId}`;
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const channelOptions = ['General Trade', 'Modern Trade', 'E-Commerce'];
  const salesFrequencyOptions = ['Genap', 'Ganjil'];

  const ktpUploadProps: UploadProps = {
    fileList: ktpFileList,
    beforeUpload: () => false,
    onChange: (info) => setKtpFileList(info.fileList.slice(-1)),
    accept: 'image/*',
    maxCount: 1,
    disabled: isApproved,
  };

  const storeUploadProps: UploadProps = {
    fileList: storeFileList,
    beforeUpload: () => false,
    onChange: (info) => setStoreFileList(info.fileList.slice(-1)),
    accept: 'image/*',
    maxCount: 1,
    disabled: isApproved,
  };

  const itemColumns = [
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
            disabled={isApproved}
            onClick={() => {
              setEditingItem(record);
              itemForm.setFieldsValue(record);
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

  if (dataLoading || registrationLoading) {
    return (
      <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
          <Navbar />
          <main className="flex-1 overflow-y-auto p-6 pt-23">
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
                <p className="mt-4 text-gray-600">Loading customer registration data...</p>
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
            
            {/* Show registration status if available */}
            {registration.status && (
              <Tag 
                color={registration.status === 'approved' ? 'green' : 
                       registration.status === 'rejected' ? 'red' : 'orange'}
                className="text-sm font-medium"
              >
                {registration.status.toUpperCase()}
              </Tag>
            )}
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
            <div className="text-center mb-8">
              <h1 className="text-2xl font-semibold text-gray-800 mb-2">
                {isApproved ? 'View Customer Registration' : 'Edit Customer Registration'}
              </h1>
              <p className="text-gray-600">
                {isApproved 
                  ? 'Customer registration details (Read-only - Already Approved)' 
                  : 'Update customer registration details'
                }
              </p>
              {registration.customer_registration_id && (
                <p className="text-sm text-blue-600 mt-2">
                  Registration ID: {registration.customer_registration_id}
                </p>
              )}
            </div>

            <div className="flex">
  <ShadcnButton 
  className="ml-auto bg-orange-500 text-white hover:bg-orange-600" 
  disabled={retrybutton}
  onClick={handleretry}>
  Retry
</ShadcnButton>
</div>

            <Form
              form={form}
              layout="vertical"
              onFinish={handleSubmit}
            >
              {/* Customer Information Section */}
              <div className="mb-8">
                <h3 className="text-lg font-medium text-gray-800 mb-4 border-b pb-2">
                  <UserOutlined className="mr-2" />
                  Customer Information
                </h3>
                <Row gutter={16}>
                  <Col span={12}>
                    <Form.Item
                      label="Store Name"
                      name="name"
                      rules={[{  message: 'Please input store name!' }]}
                    >
                      <Input 
                        placeholder="Enter store name"
                        style={{ height: '40px' }}
                        disabled={isApproved}
                      />
                    </Form.Item>
                  </Col>
                  <Col span={12}>
                    <Form.Item
                      label="Owner Name"
                      name="owner_name"
                      rules={[{  message: 'Please input owner name!' }]}
                    >
                      <Input 
                        placeholder="Enter owner name"
                        style={{ height: '40px' }}
                        disabled={isApproved}
                      />
                    </Form.Item>
                  </Col>
                </Row>

                <Row gutter={16}>
                  <Col span={12}>
                    <Form.Item
                      label="Phone"
                      name="phone"
                      rules={[{  message: 'Please input phone number!' }]}
                    >
                      <Input 
                        placeholder="Enter phone number"
                        style={{ height: '40px' }}
                        disabled={isApproved}
                      />
                    </Form.Item>
                  </Col>
                  <Col span={12}>
                    <Form.Item
                      label="Main Channel"
                      name="customer_main_channel"
                      rules={[{  message: 'Please select main channel!' }]}
                    >
                      <Select
                        placeholder="Select main channel"
                        style={{ height: '40px' }}
                        disabled={isApproved}
                      >
                        {channelOptions.map(channel => (
                          <Option key={channel} value={channel}>
                            {channel}
                          </Option>
                        ))}
                      </Select>
                    </Form.Item>
                  </Col>
                </Row>

                <Form.Item
                  label="Customer Address"
                  name="customer_address"
                  rules={[{  message: 'Please input customer address!' }]}
                >
                  <TextArea 
                    placeholder="Enter customer address"
                    rows={3}
                    disabled={isApproved}
                  />
                </Form.Item>

                <Row gutter={16}>
                  <Col span={12}>
                    <Form.Item
                      label="City"
                      name="city"
                      rules={[{  message: 'Please input city!' }]}
                    >
                      <Input 
                        placeholder="Enter city"
                        style={{ height: '40px' }}
                        disabled={isApproved}
                      />
                    </Form.Item>
                  </Col>
                  <Col span={12}>
                    <Form.Item
                      label="Province"
                      name="province"
                      rules={[{  message: 'Please input province!' }]}
                    >
                      <Input 
                        placeholder="Enter province"
                        style={{ height: '40px' }}
                        disabled={isApproved}
                      />
                    </Form.Item>
                  </Col>
                </Row>

                <Row gutter={16}>
                  <Col span={12}>
                    <Form.Item
                      label="District"
                      name="district"
                      rules={[{  message: 'Please input district!' }]}
                    >
                      <Input 
                        placeholder="Enter district"
                        style={{ height: '40px' }}
                        disabled={isApproved}
                      />
                    </Form.Item>
                  </Col>
                  <Col span={12}>
                    <Form.Item
                      label="Sub District"
                      name="sub_district"
                      rules={[{  message: 'Please input sub district!' }]}
                    >
                      <Input 
                        placeholder="Enter sub district"
                        style={{ height: '40px' }}
                        disabled={isApproved}
                      />
                    </Form.Item>
                  </Col>
                </Row>

                <Row gutter={16}>
                  <Col span={12}>
                    <Form.Item
                      label="ZIP Code"
                      name="zip_code"
                      rules={[{  message: 'Please input ZIP code!' }]}
                    >
                      <Input 
                        placeholder="Enter ZIP code"
                        style={{ height: '40px' }}
                        disabled={isApproved}
                      />
                    </Form.Item>
                  </Col>
                  <Col span={12}>
                    <Form.Item
                      label="Is PKP"
                      name="is_pkp"
                      valuePropName="checked"
                    >
                      <Switch 
                        checkedChildren="YES" 
                        unCheckedChildren="NO"
                        disabled={isApproved}
                      />
                    </Form.Item>
                  </Col>
                </Row>
              </div>

              {/* Business Information Section */}
              <div className="mb-8">
                <h3 className="text-lg font-medium text-gray-800 mb-4 border-b pb-2">
                  <ShopOutlined className="mr-2" />
                  Business Information
                </h3>
                <Row gutter={16}>
                  <Col span={8}>
                    <Form.Item
                      label="Branch"
                      name="branch_id"
                      // rules={[{  message: 'Please select branch!' }]}
                    >
                      <Select
                        placeholder="Select branch"
                        style={{ height: '40px' }}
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
                  <Col span={8}>
                    <Form.Item
                      label="Customer Category"
                      name="categories_id"
                      // rules={[{  message: 'Please select category!' }]}
                    >
                      <Select
                        placeholder="Select category"
                        style={{ height: '40px' }}
                        showSearch
                        disabled={isApproved}
                        filterOption={(input, option) => 
                          (option?.children as unknown as string)?.toLowerCase().includes(input.toLowerCase())
                        }
                      >
                        {categories.map(category => (
                          <Option key={category.id} value={category.id}>
                            {category.channel} - {category.segment}
                            {category.sub_channel && category.sub_channel.trim() && (
                              <span className="text-xs text-gray-500 ml-2">
                                ({category.sub_channel})
                              </span>
                            )}
                          </Option>
                        ))}
                      </Select>
                    </Form.Item>
                  </Col>
                  <Col span={8}>
                    <Form.Item
                      label="User (Sales Rep)"
                      name="user_id"
                      // rules={[{  message: 'Please select user!' }]}
                    >
                      <Select
                        placeholder="Select user"
                        style={{ height: '40px' }}
                        showSearch
                        disabled={isApproved}
                        filterOption={(input, option) => 
                          (option?.children as unknown as string)?.toLowerCase().includes(input.toLowerCase())
                        }
                      >
                        {users.map(user => (
                          <Option key={user.id} value={user.id}>
                            {user.code ? `${user.code} - ${user.full_name}` : user.full_name}
                          </Option>
                        ))}
                      </Select>
                    </Form.Item>
                  </Col>
                </Row>

                <Row gutter={16}>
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
                    <Col span={12}>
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
                  
                </Row>
              </div>

              {/* Location Information Section */}
              <div className="mb-8">
                <h3 className="text-lg font-medium text-gray-800 mb-4 border-b pb-2">
                  <EnvironmentOutlined className="mr-2" />
                  Location Information
                </h3>
                <Row gutter={16}>
                  <Col span={12}>
                    <Form.Item
                      label="Latitude"
                      name="latitude"
                      rules={[{  message: 'Please input latitude!' }]}
                    >
                      <Input 
                        placeholder="Enter latitude (e.g. -6.2088)"
                        style={{ height: '40px' }}
                        disabled={isApproved}
                      />
                    </Form.Item>
                  </Col>
                  <Col span={12}>
                    <Form.Item
                      label="Longitude"
                      name="longitude"
                      rules={[{  message: 'Please input longitude!' }]}
                    >
                      <Input 
                        placeholder="Enter longitude (e.g. 106.8456)"
                        style={{ height: '40px' }}
                        disabled={isApproved}
                      />
                    </Form.Item>
                  </Col>
                </Row>
              </div>

              {/* Legal Information Section */}
              <div className="mb-8">
                <h3 className="text-lg font-medium text-gray-800 mb-4 border-b pb-2">
                  <FileTextOutlined className="mr-2" />
                  Legal Information
                </h3>
                <Row gutter={16}>
                  <Col span={12}>
                    <Form.Item
                      label="NIK"
                      name="nik"
                      rules={[{  message: 'Please input NIK!' }]}
                    >
                      <Input 
                        placeholder="Enter NIK (16 digits)"
                        style={{ height: '40px' }}
                        maxLength={16}
                        disabled={isApproved}
                      />
                    </Form.Item>
                  </Col>
                  <Col span={12}>
                    <Form.Item
                      label="NPWP"
                      name="npwp"
                      rules={[{  message: 'Please input NPWP!' }]}
                    >
                      <Input 
                        placeholder="Enter NPWP (e.g. 12.345.678.9-123.000)"
                        style={{ height: '40px' }}
                        disabled={isApproved}
                      />
                    </Form.Item>
                  </Col>
                </Row>

                

                <Row gutter={16}>
                  <Col span={12}>
                    <Form.Item
                      label="NPWP Name"
                      name="npwp_name"
                      rules={[{  message: 'Please input NPWP name!' }]}
                    >
                      <Input 
                        placeholder="Enter NPWP name"
                        style={{ height: '40px' }}
                        disabled={isApproved}
                      />
                    </Form.Item>
                  </Col>
                  <Col span={12}>
                    <Form.Item
                      label="NPWP Address"
                      name="npwp_address"
                      rules={[{  message: 'Please input NPWP address!' }]}
                    >
                      <Input 
                        placeholder="Enter NPWP address"
                        style={{ height: '40px' }}
                        disabled={isApproved}
                      />
                    </Form.Item>
                  </Col>
                </Row>

                {/* File Upload Section */}
                <Row gutter={16}>
                  <Col span={12}>
                    <Form.Item
                      label="KTP Customer Image"
                      help={isApproved 
                        ? "File uploads are disabled for approved registrations"
                        : "Upload customer's ID card image (current file will be replaced if new one is uploaded)"
                      }
                    >
                      <Upload {...ktpUploadProps}>
                        <Button icon={<UploadOutlined />} disabled={isApproved}>
                          {ktpFileList.length > 0 ? 'Replace KTP Image' : 'Select KTP Image'}
                        </Button>
                      </Upload>
                    </Form.Item>
                  </Col>
                  <Col span={12}>
                    <Form.Item
                      label="Store Image"
                      help={isApproved 
                        ? "File uploads are disabled for approved registrations"
                        : "Upload store front image (current file will be replaced if new one is uploaded)"
                      }
                    >
                      <Upload {...storeUploadProps}>
                        <Button icon={<UploadOutlined />} disabled={isApproved}>
                          {storeFileList.length > 0 ? 'Replace Store Image' : 'Select Store Image'}
                        </Button>
                      </Upload>
                    </Form.Item>
                  </Col>
                </Row>

                <Form.Item
              label="Registration Customer Id"
              name="registration_customer_id"
              rules={[
              ]}
            >
              <Input 
                placeholder="Auto-filled"
                style={{ 
                  height: '40px'
                }}
                readOnly
                addonBefore={<UploadOutlined />}
              />
            </Form.Item>

            <Form.Item
              label="Registered Customer Id"
              name="registered_customer_id"
              rules={[
              ]}
            >
              <Input 
                placeholder="Auto-filled"
                style={{ 
                  height: '40px'
                }}
                readOnly
                addonBefore={<UploadOutlined />}
              />
            </Form.Item>
                
              </div>

              {/* Order Details Section */}
              <div className="mb-8">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-medium text-gray-800 border-b pb-2">
                    <InboxOutlined className="mr-2" />
                    Order Details
                  </h3>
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
                
                <div className="bg-gray-50 rounded-lg p-4">
                  <Table
                    columns={itemColumns}
                    dataSource={registration.order_details}
                    rowKey="id"
                    pagination={false}
                    scroll={{ x: 1200 }}
                    size="small"
                    className="bg-white rounded-lg"
                  />
                  
                  {registration.order_details.length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      <InboxOutlined className="text-4xl mb-2" />
                      <p>No items added yet. {!isApproved && 'Click "Add Item" to get started.'}</p>
                    </div>
                  )}

                  {registration.order_details.length > 0 && (
                    <div className="mt-4 bg-blue-50 p-4 rounded-lg border border-blue-200">
                      <div className="flex justify-between items-center">
                        <span className="text-blue-800 font-medium">Total Items:</span>
                        <span className="text-blue-900 font-bold">{registration.order_details.length}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-blue-800 font-medium">Total Quantity:</span>
                        <span className="text-blue-900 font-bold">
                          {registration.order_details.reduce((sum, item) => sum + item.qty, 0).toLocaleString()}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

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
                    {isApproved ? 'Back' : 'Cancel'}
                  </Button>
                  
                  {isDraft && (
                    <>
                      <Popconfirm
                        title="Approve Customer Registration"
                        description="Are you sure you want to approve this customer registration? This action cannot be undone."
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
                            borderRadius: '6px',
                            paddingLeft: '32px',
                            paddingRight: '32px'
                          }}
                        >
                          Approve
                        </Button>
                      </Popconfirm>
                      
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
                        Update Registration
                      </Button>
                    </>
                  )}
                </Space>
              </div>
            </Form>
          </div>

          <div className="mt-8 text-center text-sm text-gray-500">
            Copyright © 2025 Rama Putra Djaya. All Rights Reserved
          </div>
        </main>
      </div>

      {/* Item Modal */}
      <AddEditItemModal
        visible={itemModalVisible}
        onCancel={() => setItemModalVisible(false)}
        onSubmit={handleItemSubmit}
        editingItem={editingItemForModal}
        items={items}
        uoms={uoms}
        loading={loading}
      />

      <SuccessModal
        visible={successModalVisible}
        onOk={handleSuccessModalOk}
        userName={updatedRegistrationId}
        title="Customer Registration Updated Successfully!"
        message="has been updated successfully."
      />

      <Modal
        title={
          <div className="flex items-center">
            <ExclamationCircleOutlined className="text-red-500 mr-2" />
            <span>Error</span>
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