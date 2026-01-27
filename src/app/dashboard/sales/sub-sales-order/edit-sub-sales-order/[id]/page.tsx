'use client';

import { useState, useEffect } from 'react';
import { Form, Button, Input, Select, Space, message, DatePicker, Table, Tag, Popconfirm, InputNumber, Card } from 'antd';
import { LeftOutlined, InboxOutlined, EnvironmentOutlined, CalendarOutlined, EditOutlined, DeleteOutlined, PlusOutlined, UserOutlined, SaveOutlined, CheckOutlined } from '@ant-design/icons';
import { useParams, useRouter } from 'next/navigation';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import SuccessModal from '@/app/components/dialog-box/dialog-box';
import AddEditItemModal from '@/app/components/modals/AddEditItemModal'; // Import komponen baru
import dayjs from 'dayjs';

const { Option } = Select;

interface SubCustomer {
  id: number;
  name: string;
  code: string;
  address?: string;
  branch_id: number;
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

interface PriceList {
  id: number;
  name: string;
  description?: string;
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

interface SalesOrder {
  id: number;
  name: string;
  code: string;
  posting_date: string;
  sub_customer_id: number;
  division: string;
  branch_id: number;
  distributor_id?: number;
  distributor_name?: string;
  salesman_id?: number;
  price_list_id?: number;
  discount_percentage: number;
  discount_amount: number;
  status: string;
  items: SalesOrderItem[];
  salesman: {
    id: number,
    code: string,
    name: string
  };
  sub_customer: {
    id: number,
    code: string,
    name: string
  }
}

interface SalesOrderResponse {
  code: number;
  data: SalesOrder;
  message: string;
  status: string;
}

interface Branches {
  code: string;
  name: string;
  id: number;
  distributor_id: number;
  distributor_code?: string;
  distributor?: {
    id: number;
    code: string;
    name: string;
    address?: string;
  };
}

export default function EditSalesOrderPage() {
  const params = useParams();
  const router = useRouter();
  const salesOrderId = params?.id as string;
  
  const [form] = Form.useForm();
  const [salesOrder, setSalesOrder] = useState<SalesOrder | null>(null);
  const [loading, setLoading] = useState(false);
  const [confirmLoading, setConfirmLoading] = useState(false);
  const [salesOrderLoading, setSalesOrderLoading] = useState(true);
  const [dataLoading, setDataLoading] = useState(true);
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [updatedOrderCode, setUpdatedOrderCode] = useState('');
  const [itemModalVisible, setItemModalVisible] = useState(false);
  const [editingItem, setEditingItem] = useState<SalesOrderItem | null>(null);

  // Data states for dropdowns
  const [subCustomers, setSubCustomers] = useState<SubCustomer[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [priceLists, setPriceLists] = useState<PriceList[]>([]);
  const [branches, setBranches] = useState<Branches[]>([]);
  const [distributor, setDistributor] = useState<Branches[]>([]);
  const [uoms, setUoms] = useState<UOM[]>([]);
  const [distributorLoading, setDistributorLoading] = useState(false);

  // Fetch dropdown data from APIs
  useEffect(() => {
    fetchAllData();
  }, []);

  // Calculate discount amount when discount percentage changes
  useEffect(() => {
    const discountPercentage = form.getFieldValue('discount_percentage') || 0;
    if (discountPercentage > 0 && salesOrder?.items && salesOrder.items.length > 0) {
      const totalAmount = salesOrder.items.reduce((sum, item) => sum + item.amount, 0);
      const discountAmount = (totalAmount * discountPercentage) / 100;
      form.setFieldsValue({
        discount_amount: Math.round(discountAmount)
      });
    }
  }, [salesOrder?.items, form]);

  const handleCustomerSelect = (customerId: number) => {
    const selectedCustomer = subCustomers.find(customer => customer.id === customerId);
    console.log('Customer selected:', selectedCustomer);
    
    if (selectedCustomer && selectedCustomer.branch_id) {
      // Auto-fill branch berdasarkan customer.branch_id
      const relatedBranch = branches.find(branch => branch.id === selectedCustomer.branch_id);
      console.log('Related branch found:', relatedBranch);
      
      if (relatedBranch) {
        // Set branch field
        form.setFieldsValue({
          branch_id: relatedBranch.id
        });
      }
    }
  };

  const handleDiscountPercentageChange = (value: number | null) => {
    const discountPercentage = value || 0;
    if (discountPercentage > 0 && salesOrder?.items && salesOrder.items.length > 0) {
      const totalAmount = salesOrder.items.reduce((sum, item) => sum + item.amount, 0);
      const discountAmount = (totalAmount * discountPercentage) / 100;
      form.setFieldsValue({
        discount_amount: Math.round(discountAmount)
      });
    } else {
      form.setFieldsValue({
        discount_amount: 0
      });
    }
  };

  const handleBranchesSelect = (branchId: number) => {
    const selectedBranch = branches.find(branch => branch.id === branchId);
    console.log('Branch selected:', selectedBranch);
    
    if (selectedBranch) {
      form.setFieldsValue({
        branch_id: selectedBranch.id
      });

      // Auto-fill distributor berdasarkan branch.distributor_id
      if (selectedBranch.distributor_id) {
        const relatedDistributor = distributor.find(dist => dist.id === selectedBranch.distributor_id);
        console.log('Related distributor found:', relatedDistributor);
        
        if (relatedDistributor) {
          form.setFieldsValue({
            distributor_id: relatedDistributor.id,
            distributor_name: relatedDistributor.name
          });
        }
      }
    }
  };

  const fetchAllData = async () => {
    setDataLoading(true);
    console.log('Starting fetchAllData...');

    try {
      // Fetch distributors first
      console.log('1. Fetching distributors...');
      try {
        setDistributorLoading(true);
        const response = await apiClient.get('/api/v1/distributors');
        console.log('Distributors API response:', response.data);

        if (response.data.status === 'success') {
          const distributorData = response.data.data.data || [];
          console.log('Distributor data extracted:', distributorData);
          setDistributor(distributorData);
        } else {
          console.error('Failed to fetch distributors:', response.data.message);
          message.error(response.data.message || 'Failed to fetch distributors');
          setDistributor([]);
        }
      } catch (error: any) {
        console.error('Error fetching distributors:', error);
        message.error('Failed to fetch distributors');
        setDistributor([]);
      } finally {
        setDistributorLoading(false);
      }

      // Fetch branches
      console.log('2. Fetching branches...');
      try {
        const BranchResponse = await apiClient.get('/api/v1/branches');
        console.log('Branches API response:', BranchResponse.data);
        
        if (BranchResponse.data.data && BranchResponse.data.status === "success") {
          setBranches(BranchResponse.data.data);
          console.log('Branches set successfully:', BranchResponse.data.data.length);
        } else {
          setBranches([]);
          console.log('No branches data found');
        }
      } catch (error) {
        console.error('Error fetching branches:', error);
        setBranches([]);
        message.error('Failed to fetch branches');
      }
    
      // Fetch sub customers
      console.log('3. Fetching sub customers...');
      try {
        const subCustomersResponse = await apiClient.get('/api/v1/sub-customers');
        console.log('Sub customers response:', subCustomersResponse.data);
        
        if (subCustomersResponse.data.data) {
          setSubCustomers(subCustomersResponse.data.data);
          console.log('Sub customers set successfully. Length:', subCustomersResponse.data.data.length);
        } else {
          console.log('No sub customers data found in response');
          setSubCustomers([]);
        }
      } catch (error) {
        console.error('Sub customers fetch failed:', error);
        setSubCustomers([]);
        message.error('Failed to fetch customers');
      }

      // Fetch items
      console.log('4. Fetching items...');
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

      // Fetch users
      console.log('5. Fetching users...');
      try {
        const usersResponse = await apiClient.get('/api/v1/users');
        console.log('Users response:', usersResponse);
        if (usersResponse.data.data && usersResponse.data.data.length > 0) {
          setUsers(usersResponse.data.data);
          console.log('Users set successfully:', usersResponse.data.data.length);
        } else {
          setUsers([]);
        }
      } catch (userError) {
        console.error('Users fetch failed:', userError);
        setUsers([]);
        message.error('Failed to fetch users');
      }

      // Fetch price lists
      console.log('6. Fetching price lists...');
      try {
        const priceListsResponse = await apiClient.get('/api/v1/price-lists');
        console.log('Price lists response:', priceListsResponse);
        if (priceListsResponse.data.data && priceListsResponse.data.data.length > 0) {
          setPriceLists(priceListsResponse.data.data);
          console.log('Price lists set successfully:', priceListsResponse.data.data.length);
        } else {
          setPriceLists([]);
        }
      } catch (priceListError) {
        console.error('Price lists fetch failed:', priceListError);
        setPriceLists([]);
        message.error('Failed to fetch price lists');
      }

      // Fetch UOMs
      console.log('7. Fetching UOMs...');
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

    } catch (error) {
      console.error('Error in fetchAllData:', error);
      message.error('Failed to fetch dropdown data');
    } finally {
      setDataLoading(false);
    }
  };

  // Fetch Sales Order data
  useEffect(() => {
    const fetchSalesOrder = async () => {
      if (!salesOrderId) return;

      console.log(`Fetching Sales Order with ID: ${salesOrderId}`);
      
      try {
        const response = await apiClient.get<SalesOrderResponse>(`/api/v1/sub-sales-orders/${salesOrderId}`);
        console.log('Sales Order Response:', response.data);
        
        const salesOrderData = response.data.data;
        if (salesOrderData) {
          setSalesOrder(salesOrderData);
          
          // Set form values
          form.setFieldsValue({
            code: salesOrderData.code,
            posting_date: salesOrderData.posting_date ? dayjs(salesOrderData.posting_date) : null,
            sub_customer_id: salesOrderData.sub_customer.id,
            division: salesOrderData.division,
            branch_id: salesOrderData.branch_id,
            distributor_id: salesOrderData.distributor_id,
            salesman_id: salesOrderData.salesman.id,
            price_list_id: salesOrderData.price_list_id,
            discount_percentage: salesOrderData.discount_percentage,
            discount_amount: salesOrderData.discount_amount,
            status: salesOrderData.status,
          });
        }
      } catch (error) {
        console.error("Error fetching Sales Order:", error);
        message.error('Failed to load sales order data');
      } finally {
        setSalesOrderLoading(false);
      }
    };

    fetchSalesOrder();
  }, [salesOrderId, form]);

  const handleUpdate = async (values: any) => {
    setLoading(true);
    try {
      const postingDate = values.posting_date ? 
        values.posting_date.format('YYYY-MM-DD') : 
        "";

      // Build sales order data dengan conditional fields
      const salesOrderData: any = {
        posting_date: postingDate,
        sub_customer_id: values.sub_customer_id,
        salesman_id: values.salesman_id,
        division: values.division,
        branch_id: values.branch_id,
        distributor_id: values.distributor_id,
        items: salesOrder?.items?.map(item => {
          const itemData: any = {
            item_id: item.item_id,
            qty_lvl_1: item.qty_lvl_1,
            conv_lvl_1: item.conv_lvl_1,
            uom_lvl_1: item.uom_lvl_1,
            qty: item.qty,
            price_list_rate: item.price_list_rate,
            price_after_discount: item.price_after_discount,
            amount: item.amount,
            is_free_item: item.is_free_item
          };

          // Add Level 2 fields if they exist
          if (item.qty_lvl_2 !== undefined && item.qty_lvl_2 !== null) {
            itemData.qty_lvl_2 = item.qty_lvl_2;
          }
          if (item.conv_lvl_2 !== undefined && item.conv_lvl_2 !== null) {
            itemData.conv_lvl_2 = item.conv_lvl_2;
          }
          if (item.uom_lvl_2) {
            itemData.uom_lvl_2 = item.uom_lvl_2;
          }

          // Add Level 3 fields if they exist
          if (item.qty_lvl_3 !== undefined && item.qty_lvl_3 !== null) {
            itemData.qty_lvl_3 = item.qty_lvl_3;
          }
          if (item.conv_lvl_3 !== undefined && item.conv_lvl_3 !== null) {
            itemData.conv_lvl_3 = item.conv_lvl_3;
          }
          if (item.uom_lvl_3) {
            itemData.uom_lvl_3 = item.uom_lvl_3;
          }

          // Add optional fields only if they have values
          if (item.uom_id !== undefined && item.uom_id !== null) {
            itemData.uom_id = item.uom_id;
          }
          if (item.discount_percentage !== undefined && item.discount_percentage !== null && item.discount_percentage > 0) {
            itemData.discount_percentage = item.discount_percentage;
          }
          if (item.discount_amount !== undefined && item.discount_amount !== null && item.discount_amount > 0) {
            itemData.discount_amount = item.discount_amount;
          }

          return itemData;
        }) || []
      };

      // Add optional main fields only if they have values
      if (values.salesman_id) {
        salesOrderData.salesman_id = values.salesman_id;
      }
      if (values.price_list_id) {
        salesOrderData.price_list_id = values.price_list_id;
      }
      if (values.discount_percentage !== undefined && values.discount_percentage !== null && values.discount_percentage > 0) {
        salesOrderData.discount_percentage = values.discount_percentage;
      }
      if (values.discount_amount !== undefined && values.discount_amount !== null && values.discount_amount > 0) {
        salesOrderData.discount_amount = values.discount_amount;
      }
      
      console.log('Sending Sales Order data:', JSON.stringify(salesOrderData, null, 2));
      
      const response = await apiClient.put(`/api/v1/sub-sales-orders/${salesOrderId}`, salesOrderData);
      
      console.log('Success Response:', response.data);
      
      if (response.data.status === 'success' || response.status === 200) {
        setUpdatedOrderCode(values.code || salesOrder?.code || 'Sales Order');
        setSuccessModalVisible(true);
        message.success('Sales Order updated successfully!');
        
        const updatedSalesOrderResponse = await apiClient.get<SalesOrderResponse>(`/api/v1/sub-sales-orders/${salesOrderId}`);
        setSalesOrder(updatedSalesOrderResponse.data.data);
      } else {
        message.error(response.data.message || 'Failed to update sales order');
      }
    } catch (error: any) {
      console.error("Error updating Sales Order:", error);
      
      if (error.response?.data) {
        const errorData = error.response.data;
        let errorMessage = 'Failed to update sales order';
        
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

  // New function to handle confirm sales order
  const handleConfirm = async () => {
    if (!salesOrderId) {
      message.error('Sales Order ID not found');
      return;
    }

    setConfirmLoading(true);
    try {
      console.log('Confirming Sales Order with ID:', salesOrderId);
      
      const response = await apiClient.post(`/api/v1/sub-sales-orders/${salesOrderId}/submit`);
      
      console.log('Confirm Response:', response.data);
      
      if (response.data.status === 'success' || response.status === 200) {
        message.success('Sales Order confirmed successfully!');
        // Refresh data to get updated status
        const updatedSalesOrderResponse = await apiClient.get<SalesOrderResponse>(`/api/v1/sub-sales-orders/${salesOrderId}`);
        setSalesOrder(updatedSalesOrderResponse.data.data);
      } else {
        message.error(response.data.message || 'Failed to confirm sales order');
      }
    } catch (error: any) {
      console.error("Error confirming Sales Order:", error);
      
      if (error.response?.data) {
        console.error('Error Data:', error.response.data);
        const errorData = error.response.data;
        
        let errorMessage = 'Failed to confirm sales order';
        
        if (errorData.error) {
          errorMessage = `Confirm failed: ${errorData.error}`;
        } else if (errorData.message) {
          errorMessage = `Error: ${errorData.message}`;
        }
        
        message.error(errorMessage);
      } else {
        message.error('Network error or server unavailable');
      }
    } finally {
      setConfirmLoading(false);
    }
  };

  const handleEditItem = (item: SalesOrderItem) => {
    setEditingItem(item);
    setItemModalVisible(true);
  };

  const handleAddItem = () => {
    setEditingItem(null);
    setItemModalVisible(true);
  };

  // Handler untuk menerima data item dari modal
  const handleItemSubmit = (itemData: SalesOrderItem) => {
    if (editingItem) {
      // Update existing item
      const updatedItems = salesOrder?.items.map(item => 
        item.id === editingItem.id ? { ...item, ...itemData } : item
      ) || [];

      if (salesOrder) {
        setSalesOrder({
          ...salesOrder,
          items: updatedItems
        });
      }
    } else {
      // Add new item
      const newItem: SalesOrderItem = {
        id: Date.now(), 
        ...itemData
      };

      if (salesOrder) {
        setSalesOrder({
          ...salesOrder,
          items: [...(salesOrder.items || []), newItem]
        });
      }
    }

    setItemModalVisible(false);
    setEditingItem(null);
  };

  const handleDeleteItem = async (itemId: number) => {
    try {
      const updatedItems = salesOrder?.items.filter(item => item.id !== itemId) || [];
      
      if (salesOrder) {
        setSalesOrder({
          ...salesOrder,
          items: updatedItems
        });
      }

      message.success('Item deleted successfully');
    } catch (error: any) {
      console.error("Error deleting item:", error);
      message.error('Failed to delete item');
    }
  };

  const handleBack = () => {
    router.push('/dashboard/sales/sub-sales-order');
  };

  const handleSuccessModalOk = () => {
    setSuccessModalVisible(false);
    router.push('/dashboard/sales/sub-sales-order');
  };

  const getSubCustomerName = (customerId: number) => {
    const customer = subCustomers.find(c => c.id === customerId);
    return customer ? `${customer.code} - ${customer.name}` : `Customer ${customerId}`;
  };

  const getItemName = (itemId: number) => {
    const item = items.find(i => i.id === itemId);
    return item ? `${item.item_code} - ${item.item_name}` : `Item ${itemId}`;
  };

  const getUserName = (userId: number) => {
    const user = users.find(u => u.id === userId);
    return user ? `${user.code} - ${user.full_name}` : `User ${userId}`;
  };

  const getPriceListName = (priceListId: number) => {
    const priceList = priceLists.find(p => p.id === priceListId);
    return priceList ? priceList.name : `Price List ${priceListId}`;
  };

  const getUOMName = (uomId: number) => {
    const uom = uoms.find(u => u.id === uomId);
    return uom ? uom.name : `UOM ${uomId}`;
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  
  const isStatusDraft = salesOrder?.status === 'draft';
  const isStatusConfirmed = salesOrder?.status === 'submitted';
  const isStatusDelivered = salesOrder?.status === 'delivered';
  const isStatusCancelled = salesOrder?.status === 'cancelled';
  const isEditable = isStatusDraft; 
  
  const statusOptions = [
    'draft',
    'submitted',
    'delivered',
    'cancelled'
  ];

  const divisionOptions = [
    'FMCG',
    'PHARMA',
    'COSMETICS',
    'AUTOMOTIVE'
  ];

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
      title: 'UOM LEVELS',
      key: 'uom_levels',
      width: 200,
      render: (_: any, record: SalesOrderItem) => (
        <div className="text-xs">
          <div><strong>L1:</strong> {record.qty_lvl_1} {record.uom_lvl_1} (x{record.conv_lvl_1})</div>
          {record.qty_lvl_2 && (
            <div><strong>L2:</strong> {record.qty_lvl_2} {record.uom_lvl_2} (x{record.conv_lvl_2})</div>
          )}
          {record.qty_lvl_3 && (
            <div><strong>L3:</strong> {record.qty_lvl_3} {record.uom_lvl_3} (x{record.conv_lvl_3})</div>
          )}
        </div>
      ),
    },
    {
      title: 'FINAL QTY',
      dataIndex: 'qty',
      key: 'qty',
      width: 100,
      render: (qty: number) => qty.toLocaleString(),
    },
    {
      title: 'PRICE LIST RATE',
      dataIndex: 'price_list_rate',
      key: 'price_list_rate',
      width: 120,
      render: (rate: number) => formatCurrency(rate),
    },
    {
      title: 'PRICE AFTER DISCOUNT',
      dataIndex: 'price_after_discount',
      key: 'price_after_discount',
      width: 120,
      render: (price: number) => formatCurrency(price),
    },
    {
      title: 'AMOUNT',
      dataIndex: 'amount',
      key: 'amount',
      width: 120,
      render: (amount: number) => formatCurrency(amount),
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
      render: (_: any, record: SalesOrderItem) => (
        <Space>
          <Button 
            type="primary" 
            size="small" 
            icon={<EditOutlined />}
            onClick={() => handleEditItem(record)}
            disabled={!isEditable}
          >
            Edit
          </Button>
          <Popconfirm
            title="Are you sure to delete this item?"
            onConfirm={() => handleDeleteItem(record.id!)}
            okText="Yes"
            cancelText="No"
            disabled={!isEditable}
          >
            <Button 
              danger 
              size="small" 
              icon={<DeleteOutlined />}
              disabled={!isEditable}
            >
              Delete
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  if (salesOrderLoading || dataLoading) {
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

  if (!salesOrder) {
    return (
      <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
          <Navbar />
          <main className="flex-1 overflow-y-auto p-6 pt-23">
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <h3 className="text-lg font-medium text-gray-800 mb-2">Sales Order not found</h3>
                <p className="text-gray-600 mb-4">Sales Order ID: {salesOrderId}</p>
                <Button onClick={handleBack}>Back to Sales Orders</Button>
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
              <h1 className="text-2xl font-semibold text-gray-800 mb-2">Edit Sub Sales Order</h1>
              <p className="text-gray-600">Update information for {salesOrder?.code || 'Loading...'}</p>
              <div className="mt-2">
                <div className="text-sm text-gray-500 mb-2">
                  Sales Order ID: {salesOrder?.id || 'Loading...'}
                </div>
                <Tag 
                  color={
                    isStatusDraft ? 'orange' : 
                    isStatusConfirmed ? 'blue' : 
                    isStatusDelivered ? 'green' : 
                    'red'
                  }
                  className="text-sm px-3 py-1"
                >
                  Status: {salesOrder?.status?.toUpperCase()}
                </Tag>
              </div>
            </div>

            <Form
              form={form}
              layout="vertical"
              onFinish={handleUpdate}
              disabled={!isEditable}
            >
              <div className="grid grid-cols-2 gap-8 mb-8">
                <div className="space-y-4">
                  <h3 className="text-lg font-medium text-gray-800 mb-4 border-b pb-2">
                    <CalendarOutlined className="mr-2" />
                    Order Information
                  </h3>

                  <Form.Item
                    label="Posting Date"
                    name="posting_date"
                    rules={[
                      { required: true, message: 'Please select posting date!' }
                    ]}
                  >
                    <DatePicker
                      format="YYYY-MM-DD"
                      placeholder="Select date"
                      style={{ 
                        width: '100%',
                        height: '40px'
                      }}
                    />
                  </Form.Item>

                  <Form.Item
                    label="Sub Customer"
                    name="sub_customer_id"
                    rules={[
                      { required: true, message: 'Please select customer!' }
                    ]}
                  >
                    <Select 
                      placeholder="Select customer"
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
                      onChange={handleCustomerSelect}
                      onDropdownVisibleChange={(open) => {
                        if (open) {
                          console.log('Customer dropdown opened, available customers:', subCustomers);
                        }
                      }}
                    >
                      {subCustomers.map(customer => (
                        <Option key={customer.id} value={customer.id}>
                          {customer.code ? `${customer.code} - ${customer.name}` : customer.name}

                        </Option>
                      ))}
                    </Select>
                  </Form.Item>

                  <Form.Item
                    label="Branch"
                    name="branch_id"
                    rules={[
                      { required: true, message: 'Please select branch!' }
                    ]}
                  >
                    <Select 
                      placeholder="Select branch (auto-filled from customer)"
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
                      onChange={handleBranchesSelect}
                      onDropdownVisibleChange={(open) => {
                        if (open) {
                          console.log('Branch dropdown opened, available branches:', branches);
                        }
                      }}
                    >
                      {branches.map(branch => {
                        console.log('Rendering branch option:', branch);
                        return (
                  <Option key={branch.id} value={branch.id}>
                            {branch.code ? `${branch.code} - ${branch.name}` : branch.name}
                          </Option>
                        );
                      })}
                    </Select>
                  </Form.Item>

                  <Form.Item
                    label="Distributor"
                    name="distributor_name"
                    rules={[
                      { required: true, message: 'Distributor will be auto-filled when you select a branch!' }
                    ]}
                  >
                    <Input 
                      placeholder="Auto-filled from selected branch"
                      style={{ 
                        height: '40px'
                      }}
                      disabled
                      addonBefore={<EnvironmentOutlined />}
                    />
                  </Form.Item>

                  <Form.Item
                    name="distributor_id"
                    hidden
                  >
                    <Input />
                  </Form.Item>
                </div>

                <div className="space-y-4">
                  <h3 className="text-lg font-medium text-gray-800 mb-4 border-b pb-2">
                    <UserOutlined className="mr-2" />
                    Sales & Pricing Information
                  </h3>
                  
                  <Form.Item
                    label="Salesman"
                    name="salesman_id"
                    help="Optional field"
                  >
                    <Select 
                      placeholder="Select salesman (optional)"
                      style={{ 
                        height: '40px'
                      }}
                      showSearch
                      allowClear
                      filterOption={(input: string, option: any) => {
                        if (option && option.children && typeof option.children === 'string') {
                          return option.children.toLowerCase().includes(input.toLowerCase());
                        }
                        return false;
                      }}
                    >
                      {users.map(user => (
                        <Option key={user.id} value={user.id}>
                          {user.code ? `${user.code} - ${user.full_name}` : user.full_name}
                        </Option>
                      ))}
                    </Select>
                  </Form.Item>

                  <Form.Item
                    label="Price List"
                    name="price_list_id"
                    help="Optional field"
                  >
                    <Select 
                      placeholder="Select price list (optional)"
                      style={{ 
                        height: '40px'
                      }}
                      showSearch
                      allowClear
                      filterOption={(input: string, option: any) => {
                        if (option && option.children && typeof option.children === 'string') {
                          return option.children.toLowerCase().includes(input.toLowerCase());
                        }
                        return false;
                      }}
                    >
                      {priceLists.map(priceList => (
                        <Option key={priceList.id} value={priceList.id}>
                          {priceList.name}
                        </Option>
                      ))}
                    </Select>
                  </Form.Item>

                  <Form.Item
                    label="Total Discount Percentage (%)"
                    name="discount_percentage"
                    help="Discount for all items in the order"
                  >
                    <InputNumber 
                      min={0}
                      max={100}
                      step={0.1}
                      placeholder="Enter total discount percentage"
                      style={{ width: '100%', height: '40px' }}
                      formatter={(value) => `${value}%`}
                      onChange={handleDiscountPercentageChange}
                    />
                  </Form.Item>

                  <Form.Item
                    label="Total Discount Amount"
                    name="discount_amount"
                    help="Auto-calculated based on discount percentage"
                  >
                    <InputNumber 
                      min={0}
                      placeholder="Auto calculated"
                      style={{ width: '100%', height: '40px' }}
                      formatter={(value) => `Rp ${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                      disabled
                    />
                  </Form.Item>

                  {/* Status Information Box */}
                  <div className="mt-6 p-4 bg-gray-50 rounded-lg border">
                    <h4 className="text-sm font-medium text-gray-700 mb-2">Current Status Information:</h4>
                    <div className="space-y-1 text-sm text-gray-600">
                      <p><span className="font-medium">Status:</span> 
                        <Tag 
                          color={
                            isStatusDraft ? 'orange' : 
                            isStatusConfirmed ? 'blue' : 
                            isStatusDelivered ? 'green' : 
                            'red'
                          }
                          className="ml-2"
                        >
                          {salesOrder?.status?.toUpperCase()}
                        </Tag>
                      </p>
                      <p className="text-xs mt-1">
                        {isStatusDraft && 'This sales order is in draft status. You can edit and confirm it.'}
                        {isStatusConfirmed && 'This sales order has been confirmed. No further changes allowed.'}
                        {isStatusDelivered && 'This sales order has been delivered. Read-only mode.'}
                        {isStatusCancelled && 'This sales order has been cancelled. Read-only mode.'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mb-8">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-medium text-gray-800 border-b pb-2">
                    <InboxOutlined className="mr-2" />
                    Sales Order Items
                  </h3>
                  <Button 
                    type="primary" 
                    icon={<PlusOutlined />}
                    onClick={handleAddItem}
                    disabled={!isEditable}
                  >
                    Add Item
                  </Button>
                </div>
                
                <div className="bg-gray-50 rounded-lg p-4">
                  <Table
                    columns={itemColumns}
                    dataSource={salesOrder.items || []}
                    rowKey="id"
                    pagination={false}
                    scroll={{ x: 1200 }}
                    size="small"
                    className="bg-white rounded-lg"
                  />
                  
                  {(!salesOrder.items || salesOrder.items.length === 0) && (
                    <div className="text-center py-8 text-gray-500">
                      <InboxOutlined className="text-4xl mb-2" />
                      <p>No items found for this sales order</p>
                    </div>
                  )}

                  {/* Total Summary */}
                  {salesOrder.items && salesOrder.items.length > 0 && (
                    <div className="mt-4 bg-blue-50 p-4 rounded-lg border border-blue-200">
                      <div className="flex justify-between items-center">
                        <span className="text-blue-800 font-medium">Total Items:</span>
                        <span className="text-blue-900 font-bold">{salesOrder.items.length}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-blue-800 font-medium">Total Quantity:</span>
                        <span className="text-blue-900 font-bold">
                          {salesOrder.items.reduce((sum, item) => sum + item.qty, 0).toLocaleString()}
                        </span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-blue-800 font-medium">Total Amount:</span>
                        <span className="text-blue-900 font-bold">
                          {formatCurrency(salesOrder.items.reduce((sum, item) => sum + item.amount, 0))}
                        </span>
                      </div>
                      <div className="text-xs text-blue-600 mt-2">
                        * Final amounts will be calculated on the server
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Conditional buttons based on status */}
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
                    Back
                  </Button>
                  
                  {/* Update button - enabled for draft, disabled for others */}
                  <Button 
                    type="primary" 
                    htmlType="submit"
                    loading={loading}
                    disabled={!isEditable}
                    size="large"
                    icon={<SaveOutlined />}
                    style={{ 
                      backgroundColor: !isEditable ? '#d9d9d9' : '#1890ff',
                      borderColor: !isEditable ? '#d9d9d9' : '#1890ff',
                      borderRadius: '6px',
                      paddingLeft: '32px',
                      paddingRight: '32px'
                    }}
                  >
                    Update Sales Order
                  </Button>

                  {/* Confirm button - enabled for draft, disabled for others */}
                  <Button 
                    type="primary" 
                    loading={confirmLoading}
                    disabled={!isEditable}
                    size="large"
                    icon={<CheckOutlined />}
                    onClick={handleConfirm}
                    style={{ 
                      backgroundColor: !isEditable ? '#d9d9d9' : '#52c41a',
                      borderColor: !isEditable ? '#d9d9d9' : '#52c41a',
                      borderRadius: '6px',
                      paddingLeft: '32px',
                      paddingRight: '32px'
                    }}
                  >
                    Confirm Sales Order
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

      {/* Modal Add/Edit Item - sekarang menggunakan komponen terpisah */}
      <AddEditItemModal
        visible={itemModalVisible}
        onCancel={() => setItemModalVisible(false)}
        onSubmit={handleItemSubmit}
        editingItem={editingItem}
        items={items}
        uoms={uoms}
        loading={loading}
      />

      <SuccessModal
        visible={successModalVisible}
        onOk={handleSuccessModalOk}
        userName={updatedOrderCode}
        title="Sales Order Updated Successfully!"
        message="has been updated successfully."
      />
    </div>
  );
}