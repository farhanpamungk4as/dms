'use client';

import { useState, useEffect } from 'react';
import { Form, Button, Input, Select, Space, message, DatePicker, Table, Tag, Modal, Popconfirm, InputNumber, Switch, Card, Row, Col } from 'antd';
import { LeftOutlined, InboxOutlined, EnvironmentOutlined, CalendarOutlined, EditOutlined, DeleteOutlined, PlusOutlined, UserOutlined, DollarOutlined, SaveOutlined } from '@ant-design/icons';
import { useRouter } from 'next/navigation';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import SuccessModal from '@/app/components/dialog-box/dialog-box';
import dayjs from 'dayjs';
import { ExclamationCircleOutlined } from '@ant-design/icons';

const { Option } = Select;
const { TextArea } = Input;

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

interface ItemPrice {
  id: number;
  item_id: number;
  item_code: string;
  item_name: string;
  uom: string;
  price_list_id: number;
  price_list_rate: number;
  valid_from: string;
  valid_upto?: string;
  is_active: boolean;
  price_list: {
    id: number;
    name: string;
    description: string;
  };
}

interface Warehouse {
  id: number;
  warehouse_code: string;
  warehouse_name: string;
  customer_id: number;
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

export default function AddSalesOrderPage() {
  const router = useRouter();
  
  const [form] = Form.useForm();
  const [itemForm] = Form.useForm();
  const [orderItems, setOrderItems] = useState<SalesOrderItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [dataLoading, setDataLoading] = useState(true);
  const [successModalVisible, setSuccessModalVisible] = useState(false);
  const [createdOrderCode, setCreatedOrderCode] = useState('');
  const [itemModalVisible, setItemModalVisible] = useState(false);
  const [editingItem, setEditingItem] = useState<SalesOrderItem | null>(null);
  const [itemLoading, setItemLoading] = useState(false);

  // Data states for dropdowns
  const [subCustomers, setSubCustomers] = useState<SubCustomer[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [priceLists, setPriceLists] = useState<PriceList[]>([]);
  const [branches, setBranches] = useState<Branches[]>([]);
  const [distributor, setDistributor] = useState<Branches[]>([]);
  const [uoms, setUoms] = useState<UOM[]>([]);
  const [distributorLoading, setDistributorLoading] = useState(false);
  const [warehouse, setWarehouse] = useState<Warehouse[]>([]);
  const [customerLoading, setCustomerLoading] = useState(false);
  const [customerSearched, setCustomerSearched] = useState(false);

  const [errorModalVisible, setErrorModalVisible] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [errorDetails, setErrorDetails] = useState('');

  // Item modal specific states
  const [selectedItemDetail, setSelectedItemDetail] = useState<Item | null>(null);
  const [uomLevels, setUomLevels] = useState<{
    level1?: UOMConversion;
    level2?: UOMConversion;
    level3?: UOMConversion;
  }>({});
  const [itemPrices, setItemPrices] = useState<ItemPrice[]>([]);
  const [uomPrices, setUomPrices] = useState<{[uom: string]: number}>({});
  const [fetchingItemDetail, setFetchingItemDetail] = useState(false);
  const [primaryInputLevel, setPrimaryInputLevel] = useState<number>(1);

  // AUTO-CALCULATION FUNCTIONS
  const calculateTotals = () => {
    if (!orderItems || orderItems.length === 0) {
      form.setFieldsValue({
        total_amount: 0,
        ppn_amount: 0,
        grand_total: 0,
        discount_amount: 0
      });
      return;
    }

    // Calculate total amount from all items
    const totalAmount = orderItems.reduce((sum, item) => sum + item.amount, 0);
    
    // Get current form values
    const discountPercentage = form.getFieldValue('discount_percentage') || 0;
    const ppnTemplate = form.getFieldValue('ppn_template') || 0;
    
    // Calculate discount amount
    const discountAmount = (totalAmount * discountPercentage) / 100;
    const amountAfterDiscount = totalAmount - discountAmount;
    
    // Calculate PPN amount
    const ppnAmount = (amountAfterDiscount * ppnTemplate) / 100;
    
    // Calculate grand total
    const grandTotal = amountAfterDiscount + ppnAmount;
    
    // Update form values
    form.setFieldsValue({
      total_before_discount: Math.round(totalAmount),
      total_amount: Math.round(amountAfterDiscount),
      discount_amount: Math.round(discountAmount),
      ppn_amount: Math.round(ppnAmount),
      grand_total: Math.round(grandTotal)
    });
  };

  const handlePPNTemplateChange = (value: number | null) => {
    // Trigger recalculation when PPN template changes
    setTimeout(() => {
      calculateTotals();
    }, 100);
  };

  // Fetch dropdown data from APIs
  useEffect(() => {
    fetchAllData();
    fetchDistributor();
    
    // Set default values for new sales order
    form.setFieldsValue({
      posting_date: dayjs(),
      discount_percentage: 0,
      discount_amount: 0,
      ppn_template: 0,
      ppn_amount: 0,
      total_amount: 0,
      grand_total: 0
    });
  }, []);

  // Auto-calculate totals when items change
  useEffect(() => {
    calculateTotals();
  }, [orderItems]);

  const fetchCustomers = async (searchValue: string) => {
    if (!searchValue || searchValue.trim().length < 2) {
      setSubCustomers([]);
      setCustomerSearched(false);
      return;
    }
    try {
      setCustomerLoading(true);
      
      const params = new URLSearchParams();
      params.append('name', searchValue.trim());
      
      const customersRes = await apiClient.get<{ 
        status: string;
        data: SubCustomer[];
        message: string;
      }>(
        `/api/v1/customers?${params.toString()}`
      );

      if (customersRes.data.data) {
        setSubCustomers(customersRes.data.data);
        setCustomerSearched(true);
      }

    } catch (error) {
      console.error('Error fetching customers:', error);
      message.error('Failed to load customers');
    } finally {
      setCustomerLoading(false);
    }
  };

  const debounce = (func: Function, delay: number) => {
    let timeoutId: NodeJS.Timeout;
    return (...args: any[]) => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => func.apply(null, args), delay);
    };
  };

  const debouncedFetchCustomers = debounce(fetchCustomers, 500);

  const handleCustomerSearch = (value: string) => {
    debouncedFetchCustomers(value);
  };

  const handleCustomerSelect = (customerId: number) => {
    const selectedCustomer = subCustomers.find(customer => customer.id === customerId);
    const selectforwarehouse = warehouse.find(warh => warh.customer_id === customerId);
    
    if (selectforwarehouse && selectforwarehouse.customer_id) {
      form.setFieldsValue({
        warehouse_id: selectforwarehouse.warehouse_name
      });
    } else if (!selectforwarehouse?.customer_id) {
      form.setFieldsValue({
        warehouse_id: "no warehouse for that customer"
      });
    }
    
    if (selectedCustomer && selectedCustomer.branch_id) {
      const relatedBranch = branches.find(branch => branch.id === selectedCustomer.branch_id);
      
      if (relatedBranch) {
        form.setFieldsValue({
          branch_id: relatedBranch.id
        });
        
        // Auto-fill distributor if branch has one
        if (relatedBranch.distributor_id) {
          const relatedDistributor = distributor.find(dist => dist.id === relatedBranch.distributor_id);
          
          if (relatedDistributor) {
            form.setFieldsValue({
              distributor_id: relatedDistributor.id,
              distributor_name: relatedDistributor.name
            });
          }
        }
      }
    }
  };

  const handleBranchesSelect = (branchId: number) => {
    const selectedBranch = branches.find(branch => branch.id === branchId);
    
    if (selectedBranch) {
      form.setFieldsValue({
        branch_id: selectedBranch.id
      });

      if (selectedBranch.distributor_id) {
        const relatedDistributor = distributor.find(dist => dist.id === selectedBranch.distributor_id);
        
        if (relatedDistributor) {
          form.setFieldsValue({
            distributor_id: relatedDistributor.id,
            distributor_name: relatedDistributor.name
          });
        }
      }
    }
  };

  const fetchDistributor = async () => {
    try {
      const response = await apiClient.get('/api/v1/warehouses');
      if (response.data.data) {
        setWarehouse(response.data.data);
      }
    } catch (error) {
      console.error("Error fetching warehouses:", error);
    }
  };

  const handleDiscountPercentageChange = (value: number | null) => {
    setTimeout(() => {
      calculateTotals();
    }, 100);
  };

  const fetchItemPrices = async (itemId: number) => {
    try {
      const response = await apiClient.get('/api/v1/item-prices');
      
      if (response.data.status === 'success' && response.data.data.item_prices) {
        const itemPricesData = response.data.data.item_prices.filter(
          (price: ItemPrice) => price.item_id === itemId && price.is_active
        );
        
        setItemPrices(itemPricesData);
        
        const uomPriceMap: {[uom: string]: number} = {};
        itemPricesData.forEach((price: ItemPrice) => {
          uomPriceMap[price.uom] = price.price_list_rate;
        });
        
        setUomPrices(uomPriceMap);
        return uomPriceMap;
      }
    } catch (error) {
      console.error('Error fetching item prices:', error);
      message.error('Failed to fetch item prices');
      setItemPrices([]);
      setUomPrices({});
      return {};
    }
  };

  const fetchItemDetail = async (itemId: number) => {
    setFetchingItemDetail(true);
    try {
      const [itemDetailResponse, uomPriceMap] = await Promise.all([
        apiClient.get(`/api/v1/items/${itemId}`),
        fetchItemPrices(itemId)
      ]);
      
      if (itemDetailResponse.data.status === 'success' && itemDetailResponse.data.data) {
        const itemDetail = itemDetailResponse.data.data;
        setSelectedItemDetail(itemDetail);
        
        const levels: any = {};
        
        if (itemDetail.uom_conversions && itemDetail.uom_conversions.length > 0) {
          itemDetail.uom_conversions.forEach((conversion: UOMConversion) => {
            levels[`level${conversion.level}`] = conversion;
          });
        }
        
        setUomLevels(levels);
        
        if (!uomPriceMap) return;

        if (levels.level1) {
          const uomName = levels.level1.uom_from.name;
          const priceForUom = uomPriceMap[uomName] || 0;
          
          itemForm.setFieldsValue({
            conv_lvl_1: levels.level1.conversion_factor,
            uom_lvl_1: uomName,
          });
        }
        
        if (levels.level2) {
          const uomName = levels.level2.uom_from.name;
          
          itemForm.setFieldsValue({
            conv_lvl_2: levels.level2.conversion_factor,
            uom_lvl_2: uomName,
          });
        }
        
        if (levels.level3) {
          const uomName = levels.level3.uom_from.name;
          
          itemForm.setFieldsValue({
            conv_lvl_3: levels.level3.conversion_factor,
            uom_lvl_3: uomName,
          });
        }
        
        // Set default price list rate
        let defaultPrice = 0;
        if (levels.level1 && uomPriceMap[levels.level1.uom_from.name]) {
          defaultPrice = uomPriceMap[levels.level1.uom_from.name];
        } else if (levels.level2 && uomPriceMap[levels.level2.uom_from.name]) {
          defaultPrice = uomPriceMap[levels.level2.uom_from.name];
        } else if (levels.level3 && uomPriceMap[levels.level3.uom_from.name]) {
          defaultPrice = uomPriceMap[levels.level3.uom_from.name];
        }
        
        if (defaultPrice > 0) {
          itemForm.setFieldsValue({
            price_list_rate: defaultPrice
          });
        }
        
        setPrimaryInputLevel(1);
      }
    } catch (error) {
      console.error('Error fetching item detail:', error);
      message.error('Failed to fetch item details');
      setUomLevels({});
    } finally {
      setFetchingItemDetail(false);
    }
  };

  const handleItemSelect = (itemId: number) => {
    const currentValues = itemForm.getFieldsValue();
    itemForm.setFieldsValue({
      item_id: itemId,
      price_list_rate: currentValues.price_list_rate || 0,
      discount_percentage: currentValues.discount_percentage || 0,
      discount_amount: currentValues.discount_amount || 0,
      is_free_item: currentValues.is_free_item || false,
      qty_lvl_1: undefined,
      conv_lvl_1: undefined,
      uom_lvl_1: undefined,
      qty_lvl_2: undefined,
      conv_lvl_2: undefined,
      uom_lvl_2: undefined,
      qty_lvl_3: undefined,
      conv_lvl_3: undefined,
      uom_lvl_3: undefined,
      qty: undefined,
      uom_id: undefined,
      price_after_discount: undefined,
      amount: undefined
    });
    
    setUomLevels({});
    fetchItemDetail(itemId);
  };

  const calculateUOMQuantities = (inputQty: number, inputLevel: number) => {
    const quantities: any = {};
    
    quantities[`qty_lvl_${inputLevel}`] = inputQty;
    
    if (inputLevel === 1 && uomLevels.level2) {
      quantities.qty_lvl_2 = inputQty / uomLevels.level2.conversion_factor;
      
      if (uomLevels.level3) {
        quantities.qty_lvl_3 = quantities.qty_lvl_2 / uomLevels.level3.conversion_factor;
      }
    } else if (inputLevel === 2 && uomLevels.level2) {
      quantities.qty_lvl_1 = inputQty * uomLevels.level2.conversion_factor;
      
      if (uomLevels.level3) {
        quantities.qty_lvl_3 = inputQty / uomLevels.level3.conversion_factor;
      }
    } else if (inputLevel === 3 && uomLevels.level3) {
      quantities.qty_lvl_2 = inputQty * uomLevels.level3.conversion_factor;
      
      if (uomLevels.level2) {
        quantities.qty_lvl_1 = quantities.qty_lvl_2 * uomLevels.level2.conversion_factor;
      }
    }
    
    quantities.qty = quantities.qty_lvl_1 || inputQty;
    
    return quantities;
  };

  const handleQuantityChange = (value: number | null, level: number) => {
    if (value && value > 0) {
      const quantities = calculateUOMQuantities(value, level);

      Object.keys(quantities).forEach(key => {
        if (quantities[key] !== undefined) {
          itemForm.setFieldsValue({
            [key]: Math.round(quantities[key] * 100) / 100
          });
        }
      });
    }
  };

  const fetchAllData = async () => {
    setDataLoading(true);

    try {
      // Fetch distributors
      try {
        setDistributorLoading(true);
        const response = await apiClient.get('/api/v1/distributors');

        if (response.data.status === 'success') {
          const distributorData = response.data.data.data || [];
          setDistributor(distributorData);
        } else {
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
      try {
        const BranchResponse = await apiClient.get('/api/v1/branches');
        
        if (BranchResponse.data.data && BranchResponse.data.status === "success") {
          setBranches(BranchResponse.data.data);
        } else {
          setBranches([]);
        }
      } catch (error) {
        console.error('Error fetching branches:', error);
        setBranches([]);
        message.error('Failed to fetch branches');
      }
    
      // Fetch items
      try {
        const itemsResponse = await apiClient.get('/api/v1/items');
        if (itemsResponse.data.data && itemsResponse.data.data.length > 0) {
          setItems(itemsResponse.data.data);
        } else {
          setItems([]);
        }
      } catch (itemError) {
        console.error('Items fetch failed:', itemError);
        setItems([]);
        message.error('Failed to fetch items');
      }

      // Fetch users
      try {
        const usersResponse = await apiClient.get('/api/v1/users');
        if (usersResponse.data.data && usersResponse.data.data.length > 0) {
          setUsers(usersResponse.data.data);
        } else {
          setUsers([]);
        }
      } catch (userError) {
        console.error('Users fetch failed:', userError);
        setUsers([]);
        message.error('Failed to fetch users');
      }

      // Fetch price lists
      try {
        const priceListsResponse = await apiClient.get('/api/v1/price-lists');
        if (priceListsResponse.data.data && priceListsResponse.data.data.length > 0) {
          setPriceLists(priceListsResponse.data.data);
        } else {
          setPriceLists([]);
        }
      } catch (priceListError) {
        console.error('Price lists fetch failed:', priceListError);
        setPriceLists([]);
        message.error('Failed to fetch price lists');
      }

      // Fetch UOMs
      try {
        const uomsResponse = await apiClient.get('/api/v1/uoms');
        if (uomsResponse.data.data && uomsResponse.data.data.length > 0) {
          setUoms(uomsResponse.data.data);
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

  const handleCreate = async (values: any) => {
  setLoading(true);
  
  // Ensure totals are calculated before submission
  calculateTotals();
  
  // Wait a moment for form to update
  await new Promise(resolve => setTimeout(resolve, 200));
  
  // Get fresh form values after calculation
  const freshValues = form.getFieldsValue();
  
  try {
    const postingDate = freshValues.posting_date ? 
      freshValues.posting_date.format('YYYY-MM-DD') : 
      "";

    // Build sales order data
    const salesOrderData: any = {
      posting_date: postingDate,
      customer_id: freshValues.customer_id,
      division: freshValues.division,
      branch_id: freshValues.branch_id,
      distributor_id: freshValues.distributor_id,
      // ADD MISSING CALCULATED TOTALS - MAIN FIX HERE
      total_amount: freshValues.total_amount || 0,
      ppn_template: freshValues.ppn_template || 0,
      ppn_amount: freshValues.ppn_amount || 0,
      grand_total: freshValues.grand_total || 0,
      customer_po_number: freshValues.customer_po_number,
      sfa_reference_number: freshValues.sfa_reference_number,
      // ALWAYS SEND DISCOUNT FIELDS (even if 0)
      discount_percentage: freshValues.discount_percentage || 0,
      discount_amount: freshValues.discount_amount || 0,
      items: orderItems.map(item => {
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

        // Add optional Level 2 fields
        if (item.qty_lvl_2 !== undefined && item.qty_lvl_2 !== null) {
          itemData.qty_lvl_2 = item.qty_lvl_2;
        }
        if (item.conv_lvl_2 !== undefined && item.conv_lvl_2 !== null) {
          itemData.conv_lvl_2 = item.conv_lvl_2;
        }
        if (item.uom_lvl_2) {
          itemData.uom_lvl_2 = item.uom_lvl_2;
        }

        // Add optional Level 3 fields
        if (item.qty_lvl_3 !== undefined && item.qty_lvl_3 !== null) {
          itemData.qty_lvl_3 = item.qty_lvl_3;
        }
        if (item.conv_lvl_3 !== undefined && item.conv_lvl_3 !== null) {
          itemData.conv_lvl_3 = item.conv_lvl_3;
        }
        if (item.uom_lvl_3) {
          itemData.uom_lvl_3 = item.uom_lvl_3;
        }

        // Add optional fields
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
      })
    };

    // Add optional main fields
    if (freshValues.salesman_id) {
      salesOrderData.salesman_id = freshValues.salesman_id;
    }
    if (freshValues.price_list_id) {
      salesOrderData.price_list_id = freshValues.price_list_id;
    }
    
    console.log('Creating Sales Order with data:', JSON.stringify(salesOrderData, null, 2));
    
    const response = await apiClient.post('/api/v1/sales-orders', salesOrderData);
    
    console.log('Success Response:', response.data);
    
    if (response.data.status === 'success' || response.status === 200 || response.status === 201) {
      setCreatedOrderCode(response.data.data?.code || 'New Sales Order');
      setSuccessModalVisible(true);
      message.success('Sales Order created successfully!');
    } else {
      message.error(response.data.message || 'Failed to create sales order');
      setErrorMessage(response.data.message || 'Failed to create sales order');
      setErrorDetails(response.data.error || '');
      setErrorModalVisible(true);
    }
  } catch (error: any) {
    console.error("Error creating Sales Order:", error);
    
    if (error.response?.data) {
      const errorData = error.response.data;
      setErrorMessage(errorData.message || 'Failed to create sales order');
      setErrorDetails(errorData.error || '');
      setErrorModalVisible(true);
      
      message.error(errorMessage);
    } else {
      message.error('Network error or server unavailable');
    }
  } finally {
    setLoading(false);
  }
};

  const handleEditItem = (item: SalesOrderItem) => {
    setEditingItem(item);
    itemForm.setFieldsValue({
      item_id: item.item_id,
      qty_lvl_1: item.qty_lvl_1,
      conv_lvl_1: item.conv_lvl_1,
      uom_lvl_1: item.uom_lvl_1,
      qty_lvl_2: item.qty_lvl_2,
      conv_lvl_2: item.conv_lvl_2,
      uom_lvl_2: item.uom_lvl_2,
      qty_lvl_3: item.qty_lvl_3,
      conv_lvl_3: item.conv_lvl_3,
      uom_lvl_3: item.uom_lvl_3,
      qty: item.qty,
      uom_id: item.uom_id,
      price_list_rate: item.price_list_rate,
      price_after_discount: item.price_after_discount,
      amount: item.amount,
      discount_percentage: item.discount_percentage || 0,
      discount_amount: item.discount_amount || 0,
      is_free_item: item.is_free_item,
    });
    
    fetchItemDetail(item.item_id);
    setItemModalVisible(true);
  };

  const handleAddItem = () => {
    setEditingItem(null);
    itemForm.resetFields();
    itemForm.setFieldsValue({
      discount_percentage: 0,
      discount_amount: 0,
      is_free_item: false,
    });
    setSelectedItemDetail(null);
    setUomLevels({});
    setPrimaryInputLevel(1);
    setItemModalVisible(true);
  };

  const calculateItemAmount = () => {
    const qty = itemForm.getFieldValue('qty') || 0;
    const priceListRate = itemForm.getFieldValue('price_list_rate') || 0;
    const discountPercentage = itemForm.getFieldValue('discount_percentage') || 0;

    const discountMultiplier = discountPercentage / 100;
    // IMPORTANT: discount_amount should be per unit, not total
    const discountAmount = priceListRate * discountMultiplier;
    const priceAfterDiscount = priceListRate - discountAmount;
    // IMPORTANT: amount should be raw amount (price_list_rate * qty) without discount
    const amount = qty * priceListRate;
    const amount2 = qty * priceListRate;

    const roundedDiscountAmount = Math.round(discountAmount * 100) / 100;
    const roundedPriceAfterDiscount = Math.round(priceAfterDiscount * 100) / 100;
    const roundedAmount = Math.round(amount * 100) / 100;
    const roundedAmount2 = Math.round(amount2 * 100) / 100;

    itemForm.setFieldsValue({
      discount_amount: roundedDiscountAmount,
      price_after_discount: roundedPriceAfterDiscount,
      amount: roundedAmount2
    });
    
  };

  const handleItemSubmit = async (values: any) => {
    setItemLoading(true);
    try {
      const itemData: SalesOrderItem = {
        item_id: values.item_id,
        qty_lvl_1: values.qty_lvl_1,
        conv_lvl_1: values.conv_lvl_1,
        uom_lvl_1: values.uom_lvl_1,
        qty: values.qty,
        price_list_rate: values.price_list_rate,
        price_after_discount: values.price_after_discount,
        amount: values.amount,
        is_free_item: values.is_free_item
      };

      // Add optional Level 2 fields
      if (values.qty_lvl_2 !== undefined && values.qty_lvl_2 !== null) {
        itemData.qty_lvl_2 = values.qty_lvl_2;
      }
      if (values.conv_lvl_2 !== undefined && values.conv_lvl_2 !== null) {
        itemData.conv_lvl_2 = values.conv_lvl_2;
      }
      if (values.uom_lvl_2) {
        itemData.uom_lvl_2 = values.uom_lvl_2;
      }

      // Add optional Level 3 fields
      if (values.qty_lvl_3 !== undefined && values.qty_lvl_3 !== null) {
        itemData.qty_lvl_3 = values.qty_lvl_3;
      }
      if (values.conv_lvl_3 !== undefined && values.conv_lvl_3 !== null) {
        itemData.conv_lvl_3 = values.conv_lvl_3;
      }
      if (values.uom_lvl_3) {
        itemData.uom_lvl_3 = values.uom_lvl_3;
      }

      // Add optional fields
      if (values.uom_id !== undefined && values.uom_id !== null) {
        itemData.uom_id = values.uom_id;
      }
      if (values.discount_percentage !== undefined && values.discount_percentage !== null && values.discount_percentage > 0) {
        itemData.discount_percentage = values.discount_percentage;
      }
      if (values.discount_amount !== undefined && values.discount_amount !== null && values.discount_amount > 0) {
        itemData.discount_amount = values.discount_amount;
      }
      
      if (editingItem) {
        // Update existing item
        const updatedItems = orderItems.map(item => 
          item.id === editingItem.id ? { ...item, ...itemData } : item
        );
        setOrderItems(updatedItems);
        message.success('Item updated successfully');
      } else {
        // Add new item
        const newItem: SalesOrderItem = {
          id: Date.now(), // Temporary ID for frontend
          ...itemData
        };
        setOrderItems([...orderItems, newItem]);
        message.success('Item added successfully');
      }

      setItemModalVisible(false);
      setEditingItem(null);
      itemForm.resetFields();
      setSelectedItemDetail(null);
      setUomLevels({});
      
    } catch (error: any) {
      console.error("Error processing item:", error);
      message.error(editingItem ? 'Failed to update item' : 'Failed to add item');
    } finally {
      setItemLoading(false);
    }
  };

  const handleDeleteItem = async (itemId: number) => {
    try {
      const updatedItems = orderItems.filter(item => item.id !== itemId);
      setOrderItems(updatedItems);
      
      setTimeout(() => {
        calculateTotals();
      }, 100);

      message.success('Item deleted successfully');
    } catch (error: any) {
      console.error("Error deleting item:", error);
      message.error('Failed to delete item');
    }
  };

  const handleBack = () => {
    router.push('/dashboard/sales/sales-order');
  };

  const calculateSmartUOMQuantities = (inputQty: number, inputLevel: number | string) => {
    const quantities: any = {
      qty_lvl_1: 0,
      qty_lvl_2: 0,  
      qty_lvl_3: 0,
      qty: 0
    };

    if (inputLevel === 'final') {
      // USER INPUT DI FINAL QTY - DISTRIBUSI DENGAN REMAINDER LOGIC
      let remainingQty = inputQty;
      
      // CASE 1: Ada level 3, level 2, dan level 1 (3 levels)
      if (uomLevels.level3 && uomLevels.level2 && uomLevels.level1) {
        const level2PerKarton = uomLevels.level3.conversion_factor;
        const pcsPerLevel2 = uomLevels.level2.conversion_factor;
        const pcsPerKarton = level2PerKarton * pcsPerLevel2;
        
        const kartonUtuh = Math.floor(remainingQty / pcsPerKarton);
        quantities.qty_lvl_3 = kartonUtuh;
        remainingQty = remainingQty - (kartonUtuh * pcsPerKarton);
        
        const level2Utuh = Math.floor(remainingQty / pcsPerLevel2);
        quantities.qty_lvl_2 = level2Utuh;
        
        const sisaPcs = remainingQty - (level2Utuh * pcsPerLevel2);
        quantities.qty_lvl_1 = sisaPcs;
      }
      // CASE 2: Ada level 3 dan level 1, tapi TIDAK ada level 2
      else if (uomLevels.level3 && uomLevels.level1 && !uomLevels.level2) {
        const pcsPerKarton = uomLevels.level3.conversion_factor;
        
        const kartonUtuh = Math.floor(remainingQty / pcsPerKarton);
        quantities.qty_lvl_3 = kartonUtuh;
        
        const sisaPcs = remainingQty - (kartonUtuh * pcsPerKarton);
        quantities.qty_lvl_1 = sisaPcs;
        quantities.qty_lvl_2 = 0;
      }
      // CASE 3: Ada level 2 dan level 1 saja
      else if (uomLevels.level2 && uomLevels.level1 && !uomLevels.level3) {
        const pcsPerLevel2 = uomLevels.level2.conversion_factor;
        
        const level2Utuh = Math.floor(remainingQty / pcsPerLevel2);
        quantities.qty_lvl_2 = level2Utuh;
        
        const sisaPcs = remainingQty - (level2Utuh * pcsPerLevel2);
        quantities.qty_lvl_1 = sisaPcs;
        quantities.qty_lvl_3 = 0;
      }
      // CASE 4: Hanya level 1 saja
      else if (uomLevels.level1) {
        quantities.qty_lvl_1 = remainingQty;
        quantities.qty_lvl_2 = 0;
        quantities.qty_lvl_3 = 0;
      }
      else {
        quantities.qty_lvl_1 = remainingQty;
      }
      
      quantities.qty = inputQty;
      
    } else if (inputLevel === 1 && uomLevels.level1) {
      quantities.qty_lvl_1 = inputQty;
      quantities.qty = inputQty;
      
      if (uomLevels.level2) {
        quantities.qty_lvl_2 = inputQty / uomLevels.level2.conversion_factor;
        
        if (uomLevels.level3) {
          quantities.qty_lvl_3 = quantities.qty_lvl_2 / uomLevels.level3.conversion_factor;
        }
      }
      else if (uomLevels.level3) {
        quantities.qty_lvl_3 = inputQty / uomLevels.level3.conversion_factor;
        quantities.qty_lvl_2 = 0;
      }
      
    } else if (inputLevel === 2 && uomLevels.level2) {
      quantities.qty_lvl_2 = inputQty;
      quantities.qty_lvl_1 = inputQty * uomLevels.level2.conversion_factor;
      quantities.qty = quantities.qty_lvl_1;
      
      if (uomLevels.level3) {
        quantities.qty_lvl_3 = inputQty / uomLevels.level3.conversion_factor;
      }
      
    } else if (inputLevel === 3 && uomLevels.level3) {
      quantities.qty_lvl_3 = inputQty;
      
      if (uomLevels.level2) {
        quantities.qty_lvl_2 = inputQty * uomLevels.level3.conversion_factor;
        quantities.qty_lvl_1 = quantities.qty_lvl_2 * uomLevels.level2.conversion_factor;
      }
      else if (uomLevels.level1) {
        quantities.qty_lvl_1 = inputQty * uomLevels.level3.conversion_factor;
        quantities.qty_lvl_2 = 0;
      }
      
      quantities.qty = quantities.qty_lvl_1;
    }
    
    // Round results
    Object.keys(quantities).forEach(key => {
      if (quantities[key] !== undefined && quantities[key] !== null) {
        if ((key === 'qty' || key === 'qty_lvl_1' || key === 'qty_lvl_3') && inputLevel === 'final') {
          quantities[key] = Math.round(quantities[key]);
        } else {
          quantities[key] = Math.round(quantities[key] * 100) / 100;
        }
      }
    });
    
    return quantities;
  };

  const handleFinalQuantityChange = (value: number | null) => {
    if (!value || value <= 0) {
      itemForm.setFieldsValue({
        qty_lvl_1: 0,
        qty_lvl_2: 0,
        qty_lvl_3: 0
      });
      return;
    }
    
    try {
      const quantities = calculateSmartUOMQuantities(value, 'final');
      
      if (quantities.qty_lvl_1 !== undefined) {
        itemForm.setFieldsValue({ qty_lvl_1: quantities.qty_lvl_1 });
      }
      if (quantities.qty_lvl_2 !== undefined) {
        itemForm.setFieldsValue({ qty_lvl_2: quantities.qty_lvl_2 });
      }
      if (quantities.qty_lvl_3 !== undefined) {
        itemForm.setFieldsValue({ qty_lvl_3: quantities.qty_lvl_3 });
      }
      
      setTimeout(() => {
        const priceListRate = itemForm.getFieldValue('price_list_rate');
        if (priceListRate && priceListRate > 0) {
          calculateItemAmount();
        }
      }, 100);
      
    } catch (error) {
      console.error('Error in handleFinalQuantityChange:', error);
    }
  };

  const handleSuccessModalOk = () => {
    setSuccessModalVisible(false);
    router.push('/dashboard/sales/sales-order');
  };

  const getItemName = (itemId: number) => {
    const item = items.find(i => i.id === itemId);
    return item ? `${item.item_code} - ${item.item_name}` : `Item ${itemId}`;
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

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

  if (dataLoading) {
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
              <h1 className="text-2xl font-semibold text-gray-800 mb-2">Create New Sales Order</h1>
              <p className="text-gray-600">Fill in the information below to create a new sales order</p>
            </div>

            <Form
              form={form}
              layout="vertical"
              onFinish={handleCreate}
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
                    label={<span className="text-gray-700 font-medium">Customer</span>}
                    name="customer_id"
                    rules={[{ required: true, message: 'Please select a customer!' }]}
                  >
                    <Select
                      placeholder="Type to search customer (minimum 2 characters)"
                      style={{ height: '40px' }}
                      showSearch
                      loading={customerLoading}
                      onSearch={handleCustomerSearch}
                      onChange={handleCustomerSelect}
                      filterOption={false}
                      notFoundContent={
                        customerLoading ? 
                          'Loading...' : 
                          customerSearched ? 
                            'No customers found' : 
                            'Type to search customers'
                      }
                    >
                      {subCustomers.map(customer => (
                        <Option key={customer.id} value={customer.id}>
                          {customer.name} - {customer.code}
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
                    >
                      {branches.map(branch => (
                        <Option key={branch.id} value={branch.id}>
                          {branch.code ? `${branch.code} - ${branch.name}` : branch.name}
                        </Option>
                      ))}
                    </Select>
                  </Form.Item>

                  <Form.Item
                    label="Distributor"
                    name="distributor_name"
                    // rules={[
                    //   // { required: true, message: 'Distributor will be auto-filled when you select a branch!' }
                    // ]}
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
                    label="Warehouse"
                    name="warehouse_id"
                  >
                    <Input 
                      placeholder="Auto-filled from selected Customer"
                      style={{ 
                        height: '40px'
                      }}
                      disabled
                      addonBefore={<EnvironmentOutlined />}
                    />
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
                          {user.sales_code ? `${user.sales_code} - ${user.full_name}` : user.full_name}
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
                    label="SFA Reference Number"
                    name="sfa_reference_number"
                    help="Optional field"
                  >
                   <Input 
                      placeholder="Type SFA Reference Number"
                      style={{ 
                        height: '40px'
                      }}
                    />

                  </Form.Item>

                  <Form.Item
                    label="Customer PO Number"
                    name="customer_po_number"
                    help="Optional field"
                  >
                    <Input 
                      placeholder="Type Customer PO Number"
                      style={{ 
                        height: '40px'
                      }}
                    />
                  </Form.Item>

                  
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
                  >
                    Add Item
                  </Button>
                </div>
                
                <div className="bg-gray-50 rounded-lg p-4">
                  <Table
                    columns={itemColumns}
                    dataSource={orderItems}
                    rowKey="id"
                    pagination={false}
                    scroll={{ x: 1200 }}
                    size="small"
                    className="bg-white rounded-lg"
                  />
                  


                  

                <Row gutter={24} style={{ marginTop: '24px' }}>
  {/* Kiri */}
  <Col span={12}>
    <Form.Item
      label="Total Before Discount"
      name="total_before_discount"
      help="Auto-calculated total before"
    >
      <InputNumber
        min={30}
        placeholder="Auto calculated"
        style={{ width: '100%', height: '40px' }}
        formatter={(value) =>
          `Rp ${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
        }
        disabled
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

    <Form.Item
      label="PPN Template (%)"
      name="ppn_template"
      help="Tax percentage applied to the order"
    >
      <InputNumber
        min={0}
        max={100}
        step={0.1}
        placeholder="Enter PPN percentage"
        style={{ width: '100%', height: '40px' }}
        formatter={(value) => `${value}%`}
        onChange={handlePPNTemplateChange}
      />
    </Form.Item>
  </Col>

  {/* Kanan */}
  <Col span={12}>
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
      label="Total Amount"
      name="total_amount"
      help="Auto-calculated total before tax"
    >
      <InputNumber
        min={0}
        placeholder="Auto calculated"
        style={{ width: '100%', height: '40px' }}
        formatter={(value) =>
          `Rp ${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
        }
        disabled
      />
    </Form.Item>

    <Form.Item
      label="PPN Amount"
      name="ppn_amount"
      help="Auto-calculated based on PPN template"
    >
      <InputNumber
        min={0}
        placeholder="Auto calculated"
        style={{ width: '100%', height: '40px' }}
        formatter={(value) =>
          `Rp ${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
        }
        disabled
      />
    </Form.Item>
  </Col>
</Row>

{/* Grand Total full width */}
<Form.Item
  label={<span style={{ fontWeight: 'bold' }}>Grand Total</span>}
  name="grand_total"
  help="Final total after discount and tax"
>
  <InputNumber
    min={0}
    placeholder="Auto calculated"
    style={{ width: '100%', height: '40px',fontWeight: 'bold' }}
    
    formatter={(value) =>
      `Rp ${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
    }
    disabled
  />
</Form.Item>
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
                    Create Sales Order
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

      {/* Item Modal - Same as Edit Page */}
      <Modal
        title={editingItem ? "Edit Item" : "Add New Item"}
        open={itemModalVisible}
        onCancel={() => setItemModalVisible(false)}
        footer={null}
        width={900}
      >
        <Form
          form={itemForm}
          layout="vertical"
          onFinish={handleItemSubmit}
        >
          <div className="grid grid-cols-1 gap-4 mb-6">
            <Form.Item
              label="Select Item"
              name="item_id"
              rules={[{ required: true, message: 'Please select item!' }]}
            >
              <Select 
                placeholder="Select item"
                showSearch
                loading={fetchingItemDetail}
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
                    {item.item_code} - {item.item_name}
                    {item.stock_uom && (
                      <span className="text-xs text-gray-500 ml-2">
                        (Stock UOM: {item.stock_uom})
                      </span>
                    )}
                  </Option>
                ))}
              </Select>
            </Form.Item>
          </div>

          {selectedItemDetail && (
            <Card className="mb-6" size="small">
              <h4 className="text-sm font-medium text-gray-700 mb-2">Selected Item Details:</h4>
              <div className="text-xs text-gray-600 grid grid-cols-2 gap-4">
                <div>
                  <div><strong>Code:</strong> {selectedItemDetail.item_code}</div>
                  <div><strong>Name:</strong> {selectedItemDetail.item_name}</div>
                  {selectedItemDetail.stock_uom && (
                    <div><strong>Stock UOM:</strong> {selectedItemDetail.stock_uom}</div>
                  )}
                </div>
                <div>
                  {selectedItemDetail.item_category && (
                    <div><strong>Category:</strong> {selectedItemDetail.item_category}</div>
                  )}
                  {selectedItemDetail.item_group && (
                    <div><strong>Group:</strong> {selectedItemDetail.item_group.name}</div>
                  )}
                  {selectedItemDetail.item_brand && (
                    <div><strong>Brand:</strong> {selectedItemDetail.item_brand.name}</div>
                  )}
                </div>
              </div>
            </Card>
          )}

          {selectedItemDetail && Object.keys(uomLevels).length > 0 && (
            <div className="mb-6">
              <h4 className="text-md font-medium text-gray-700 mb-3">UOM Levels & Smart Quantity Distribution</h4>
              <div className="bg-blue-50 p-3 rounded-lg mb-4 border border-blue-200">
                <p className="text-sm text-blue-800 mb-2"><strong>Smart Distribution:</strong></p>
                <ul className="text-xs text-blue-700 space-y-1">
                  <li>• Input quantity at any level or final quantity</li>
                  <li>• System automatically distributes with remainder logic</li>
                  <li>• Example: 100 pcs → 8 cartons (96 pcs) + 4 pcs remainder</li>
                </ul>
              </div>

              <Card size="small" className="bg-purple-50 border-purple-200 mb-4">
                <div className="flex justify-between items-center mb-2">
                  <h5 className="text-sm font-medium text-purple-700">Final Quantity (Manual Input)</h5>
                  <div className="text-xs text-purple-600 bg-purple-100 px-2 py-1 rounded">
                    Input Manual
                  </div>
                </div>
                <Form.Item
                  label="Final Quantity (Total Units)"
                  name="qty"
                  rules={[{ required: true, message: 'Final quantity is required!' }]}
                  help="Input total quantity - system will auto distribute to UOM levels"
                >
                  <InputNumber 
                    min={0}
                    step={0.1}
                    placeholder="Enter total quantity (e.g., 100)"
                    style={{ width: '100%' }}
                    onChange={handleFinalQuantityChange}
                  />
                </Form.Item>
                <div className="text-xs text-purple-600 mt-2">
                  <strong>Example:</strong> Input 100 pcs → Auto distribute: 8 cartons + 4 pcs (if 1 carton = 12 pcs)
                </div>
              </Card>

              {/* UOM Level 3 */}
              {uomLevels.level3 && (
                <Card className="mb-4" size="small">
                  <div className="flex justify-between items-center mb-2">
                    <h5 className="text-sm font-medium text-green-700">Level 3 - {uomLevels.level3.uom_from.name} (Largest Unit)</h5>
                    {uomPrices[uomLevels.level3.uom_from.name] && (
                      <div className="text-sm text-green-600 font-semibold bg-green-50 px-2 py-1 rounded">
                        Price: {formatCurrency(uomPrices[uomLevels.level3.uom_from.name])}
                      </div>
                    )}
                  </div>
                  <div className="grid grid-cols-4 gap-4">
                    <Form.Item
                      label="Quantity Level 3"
                      name="qty_lvl_3"
                    >
                      <InputNumber 
                        min={0}
                        step={0.1}
                        placeholder="Enter quantity"
                        style={{ width: '100%' }}
                        onChange={(value) => handleQuantityChange(value, 3)}
                      />
                    </Form.Item>

                    <Form.Item
                      label="UOM Level 3"
                      name="uom_lvl_3"
                    >
                      <Input 
                        value={uomLevels.level3.uom_from.name}
                        disabled
                        style={{ width: '100%' }}
                      />
                    </Form.Item>

                    <Form.Item
                      label="Conversion Level 3"
                      name="conv_lvl_3"
                    >
                      <InputNumber 
                        value={uomLevels.level3.conversion_factor}
                        disabled
                        style={{ width: '100%' }}
                      />
                    </Form.Item>

                    {uomPrices[uomLevels.level3.uom_from.name] && (
                      <div className="flex items-end">
                        <Button 
                          type="dashed" 
                          size="small"
                          onClick={() => {
                            itemForm.setFieldsValue({
                              price_list_rate: uomPrices[uomLevels.level3?.uom_from?.name ?? ""]
                            });
                            calculateItemAmount();
                          }}
                          className="w-full"
                        >
                          Use This Price
                        </Button>
                      </div>
                    )}
                  </div>
                </Card>
              )}

              {/* UOM Level 2 */}
              {uomLevels.level2 && (
                <Card className="mb-4" size="small">
                  <div className="flex justify-between items-center mb-2">
                    <h5 className="text-sm font-medium text-blue-700">Level 2 - {uomLevels.level2.uom_from.name} (Medium Unit)</h5>
                    {uomPrices[uomLevels.level2.uom_from.name] && (
                      <div className="text-sm text-blue-600 font-semibold bg-blue-50 px-2 py-1 rounded">
                        Price: {formatCurrency(uomPrices[uomLevels.level2.uom_from.name])}
                      </div>
                    )}
                  </div>
                  <div className="grid grid-cols-4 gap-4">
                    <Form.Item
                      label="Quantity Level 2"
                      name="qty_lvl_2"
                    >
                      <InputNumber 
                        min={0}
                        step={0.1}
                        placeholder="Enter quantity"
                        style={{ width: '100%' }}
                        onChange={(value) => handleQuantityChange(value, 2)}
                      />
                    </Form.Item>

                    <Form.Item
                      label="UOM Level 2"
                      name="uom_lvl_2"
                    >
                      <Input 
                        value={uomLevels.level2.uom_from.name}
                        disabled
                        style={{ width: '100%' }}
                      />
                    </Form.Item>

                    <Form.Item
                      label="Conversion Level 2"
                      name="conv_lvl_2"
                    >
                      <InputNumber 
                        value={uomLevels.level2.conversion_factor}
                        disabled
                        style={{ width: '100%' }}
                      />
                    </Form.Item>

                    {uomPrices[uomLevels.level2.uom_from.name] && (
                      <div className="flex items-end">
                        <Button 
                          type="dashed" 
                          size="small"
                          onClick={() => {
                            itemForm.setFieldsValue({
                              price_list_rate: uomPrices[uomLevels.level2?.uom_from?.name ?? ""]
                            });
                            calculateItemAmount();
                          }}
                          className="w-full"
                        >
                          Use This Price
                        </Button>
                      </div>
                    )}
                  </div>
                </Card>
              )}

              {/* UOM Level 1 */}
              {uomLevels.level1 && (
                <Card className="mb-4" size="small">
                  <div className="flex justify-between items-center mb-2">
                    <h5 className="text-sm font-medium text-orange-700">Level 1 - {uomLevels.level1.uom_from.name} (Smallest Unit)</h5>
                    {uomPrices[uomLevels.level1.uom_from.name] && (
                      <div className="text-sm text-orange-600 font-semibold bg-orange-50 px-2 py-1 rounded">
                        Price: {formatCurrency(uomPrices[uomLevels.level1.uom_from.name])}
                      </div>
                    )}
                  </div>
                  <div className="grid grid-cols-4 gap-4">
                    <Form.Item
                      label="Quantity Level 1"
                      name="qty_lvl_1"
                      rules={[{ required: true, message: 'Quantity Level 1 is required!' }]}
                    >
                      <InputNumber 
                        min={0}
                        step={0.1}
                        placeholder="Enter quantity"
                        style={{ width: '100%' }}
                        onChange={(value) => handleQuantityChange(value, 1)}
                      />
                    </Form.Item>

                    <Form.Item
                      label="UOM Level 1"
                      name="uom_lvl_1"
                      rules={[{ required: true, message: 'UOM Level 1 is required!' }]}
                    >
                      <Input 
                        value={uomLevels.level1.uom_from.name}
                        disabled
                        style={{ width: '100%' }}
                      />
                    </Form.Item>

                    <Form.Item
                      label="Conversion Level 1"
                      name="conv_lvl_1"
                      rules={[{ required: true, message: 'Conversion Level 1 is required!' }]}
                    >
                      <InputNumber 
                        value={uomLevels.level1.conversion_factor}
                        disabled
                        style={{ width: '100%' }}
                      />
                    </Form.Item>

                    {uomPrices[uomLevels.level1.uom_from.name] && (
                      <div className="flex items-end">
                        <Button 
                          type="dashed" 
                          size="small"
                          onClick={() => {
                            itemForm.setFieldsValue({
                              price_list_rate: uomPrices[uomLevels.level1?.uom_from?.name ?? ""]
                            });
                            calculateItemAmount();
                          }}
                          className="w-full"
                        >
                          Use This Price
                        </Button>
                      </div>
                    )}
                  </div>
                </Card>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4 mb-6">
            <Form.Item
              label="Price List Rate"
              name="price_list_rate"
              rules={[{ required: true, message: 'Please input price list rate!' }]}
            >
              <InputNumber 
                min={0}
                placeholder="Enter price list rate"
                style={{ width: '100%' }}
                formatter={(value) => `Rp ${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                onChange={calculateItemAmount}
              />
            </Form.Item>

            <Form.Item
              label="UOM ID"
              name="uom_id"
              help="Optional field"
            >
              <Select 
                placeholder="Select UOM (optional)"
                showSearch
                allowClear
                filterOption={(input: string, option: any) => {
                  if (option && option.children && typeof option.children === 'string') {
                    return option.children.toLowerCase().includes(input.toLowerCase());
                  }
                  return false;
                }}
              >
                {uoms.map(uom => (
                  <Option key={uom.id} value={uom.id}>
                    {uom.name}
                    {uom.description && (
                      <span className="text-xs text-gray-500 ml-2">
                        - {uom.description}
                      </span>
                    )}
                  </Option>
                ))}
              </Select>
            </Form.Item>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-6">
            <Form.Item
              label="Item Discount Percentage (%)"
              name="discount_percentage"
              help="Discount for this specific item"
            >
              <InputNumber 
                min={0}
                max={100}
                step={0.1}
                placeholder="Enter item discount percentage"
                style={{ width: '100%' }}
                formatter={(value) => `${value}%`}
                onChange={calculateItemAmount}
              />
            </Form.Item>

            <Form.Item
              label="Item Discount Amount"
              name="discount_amount"
              help="Discount amount for this specific item"
            >
              <InputNumber 
                min={0}
                placeholder="Enter item discount amount"
                style={{ width: '100%' }}
                formatter={(value) => `Rp ${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
              />
            </Form.Item>
          </div>

          <div className="grid grid-cols-2 gap-4 mb-6">
            <Form.Item
              label="Price After Discount"
              name="price_after_discount"
              rules={[{ required: true, message: 'Price after discount is required!' }]}
            >
              <InputNumber 
                min={0}
                placeholder="Auto-calculated"
                style={{ width: '100%' }}
                formatter={(value) => `Rp ${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                disabled
              />
            </Form.Item>

            <Form.Item
              label="Total Amount"
              name="amount"
              rules={[{ required: true, message: 'Amount is required!' }]}
            >
              <InputNumber 
                min={0}
                placeholder="Auto-calculated"
                style={{ width: '100%' }}
                formatter={(value) => `Rp ${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                disabled
              />
            </Form.Item>
          </div>

          <div className="mb-6">
            <Form.Item
              label="Is Free Item"
              name="is_free_item"
              valuePropName="checked"
            >
              <Switch 
                checkedChildren="YES" 
                unCheckedChildren="NO"
              />
            </Form.Item>
          </div>

          <div className="flex justify-end space-x-2">
            <Button onClick={() => setItemModalVisible(false)}>
              Cancel
            </Button>
            <Button 
              type="primary" 
              htmlType="submit" 
              loading={itemLoading}
              disabled={!selectedItemDetail || Object.keys(uomLevels).length === 0}
            >
              {editingItem ? 'Update Item' : 'Add Item'}
            </Button>
          </div>
        </Form>
      </Modal>

      <SuccessModal
        visible={successModalVisible}
        onOk={handleSuccessModalOk}
        userName={createdOrderCode}
        title="Sales Order Created Successfully!"
        message="has been created successfully."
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