'use client';

import { useState, useEffect } from 'react';
import { Table, Button, Input, Select, Space, message, Tag, DatePicker, Modal, Checkbox } from 'antd';
import { SearchOutlined, LeftOutlined, EditOutlined, DeleteOutlined, EyeOutlined, PlusOutlined, CalendarOutlined, SendOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter } from "next/navigation";
import dayjs from 'dayjs';
import quarterOfYear from 'dayjs/plugin/quarterOfYear';
import relativeTime from 'dayjs/plugin/relativeTime';
import type { SortOrder } from 'antd/es/table/interface'; 
import utc from "dayjs/plugin/utc";

dayjs.extend(quarterOfYear);
dayjs.extend(relativeTime);
dayjs.extend(utc);

const { Option } = Select;
const { RangePicker } = DatePicker;

interface SalesOrder {
  id: number;
  code: string;
  posting_date: string;
  customer_id: number;
  division: string;
  branch: string;
  territory: string;
  salesman_id: number;
  price_list_id: number;
  discount_percentage: number;
  discount_amount: number;
  status: string;
  external_id: string;
  created_at: string;
  created_by: number;
  updated_at: string;
  updated_by: number;
  deleted_at: string | null;
  deleted_by: number | null;
  grand_total: number;
  customer_details: {
    customer_code: string;
    customer_name: string;
  }
  salesman: {
    id: number;
    code: string;
    name: string;
  }
}

interface ApiResponse {
  code: number;
  data: SalesOrder[];
  message: string;
  status: string;
  pagination: {
    accessible_branches: null;
    branch_filter_applied: boolean;
    limit: number;
    page: number;
    total_items: number;
    total_pages: number;
  };
}

interface DeleteResponse {
  code: number;
  message: string;
  status: string;
}

interface BulkSubmitResponse {
  code: number;
  message: string;
  status: string;
  data?: {
    successful_submissions?: number[];
    failed_submissions?: number[];
    total_processed?: number;
    total_successful?: number;
    total_failed?: number;
  };
}

interface Branch {
  id: number
  code: string
  name: string
}

export default function SalesOrdersPage() {
  const router = useRouter()
  const [salesOrders, setSalesOrders] = useState<SalesOrder[]>([]);
  const [filteredSalesOrders, setFilteredSalesOrders] = useState<SalesOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [bulkSubmitLoading, setBulkSubmitLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [branchFilter, setBranchFilter] = useState<string>('');
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs | null, dayjs.Dayjs | null]>([null, null]);
  const [branches, setBranches] = useState<Branch []> ([])
  const [customers, setCustomers] = useState<{id: number; name: string; code: string;}[]>([])
  
  // Selection states for bulk operations
  const [selectedOrderIds, setSelectedOrderIds] = useState<number[]>([]);
  const [selectAll, setSelectAll] = useState(false);
  
  // PJP style delete modal states
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [deleteModalVisibles, setDeleteModalVisibles] = useState(false);
  const [orderToDelete, setOrderToDelete] = useState<SalesOrder | null>(null);
  
  // Bulk submit modal states
  const [bulkSubmitModalVisible, setBulkSubmitModalVisible] = useState(false);
  
  // Fixed pagination states - starting from page 1 (not 0)
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);
  const [totalItems, setTotalItems] = useState<number>(0);

  const [sortField, setSortField] = useState<string>('');
const [sortOrder, setSortOrder] = useState<SortOrder>(null);

  // Fixed pagination handler
  const handlePaginationChange = (page: number, size: number) => {
    console.log('Pagination changed - Page:', page, 'Size:', size);
    setCurrentPage(page);
    setPageSize(size);
    // Call fetchSalesOrders with proper parameters
    fetchSalesOrders(undefined, undefined, page, size);
  };

  const handleViewDetails = (orderId: number) => {
    console.log('View sales order details:', orderId);
    router.push(`/dashboard/sales-orders/${orderId}`);
  };

  const handleEditOrder = (orderId: number) => {
    console.log('Edit sales order:', orderId);
    router.push(`/dashboard/sales/sales-order/edit-sales-order/${orderId}`);
  };

  // PJP style delete handler
  const handleDeleteOrder = (order: SalesOrder) => {
  console.log("Delete button clicked for sales order:", order);

  if (order.status === "submitted") {
    setDeleteModalVisibles(true);
  }

  // kalau masih bisa delete, munculkan modal konfirmasi delete
  setOrderToDelete(order);
  setDeleteModalVisible(true);
};

  const rupiahFormatter = new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  });

  // Function to format relative time for Created At column
const formatCreatedAt = (createdAt: string) => {
  // HACK: Backend kirim waktu Jakarta tapi pakai format Z (seharusnya +07:00)
  // Jadi kita parse sebagai lokal, bukan UTC
  const createdTime = dayjs(createdAt.replace('Z', '')); // Buang Z, parse sebagai lokal
  
  const now = dayjs();
  
  console.log(createdAt, "createdddd");
  console.log(now.format(), "iniii nowww");
  
  const diffInMinutes = now.diff(createdTime, "minute");
  console.log(diffInMinutes, "iniiiiiafsaf");

  if (diffInMinutes < 1) {
    return "now";
  } else if (diffInMinutes < 60) {
    return `${diffInMinutes} minute${diffInMinutes > 1 ? "s" : ""} ago`;
  } else if (diffInMinutes < 1440) {
    const hours = Math.floor(diffInMinutes / 60);
    return `${hours} hour${hours > 1 ? "s" : ""} ago`;
  } else {
    return createdTime.format("DD/MM/YYYY HH:mm");
  }
};

// Handle table sorting
const handleTableChange = (pagination: any, filters: any, sorter: any) => {
  console.log('Table change:', { pagination, filters, sorter });
  
  if (sorter && sorter.field) {
    setSortField(sorter.field);
    setSortOrder(sorter.order || null);
  } else {
    setSortField('');
    setSortOrder(null);
  }
};

  // PJP style confirm delete
  const confirmDelete = async () => {
    if (!orderToDelete) return;
    
    console.log('Delete confirmed for sales order ID:', orderToDelete.id);
    
    try {
      setDeleteLoading(true);
      
      const response = await apiClient.delete<DeleteResponse>(`/api/v1/sales-orders/${orderToDelete.id}`);
      console.log('Delete response:', response.data);
      
      if (response.data.status === 'success') {
        message.success('Sales order deleted successfully');
        // Refresh the list after successful deletion
        await fetchSalesOrders();
      } else {
        message.error(response.data.message || 'Failed to delete sales order');
      }
    } catch (error: any) {
      console.error('Error deleting sales order:', error);
      if (error.response?.status === 404) {
        message.error('Sales order not found');
      } else if (error.response?.data?.message) {
        message.error(`Delete failed: ${error.response.data.message}`);
      } else {
        message.error('Failed to delete sales order. Please try again.');
      }
    } finally {
      setDeleteLoading(false);
      setDeleteModalVisible(false);
      setOrderToDelete(null);
    }
  };

  // PJP style cancel delete
  const cancelDelete = () => {
    console.log('Delete cancelled');
    setDeleteModalVisible(false);
    setOrderToDelete(null);
  };

  const cancelDeletes = () => {
    console.log('Delete cancelled');
    setDeleteModalVisibles(false);
     setDeleteModalVisible(false);
    setOrderToDelete(null);
  };

  // Handle bulk submit
  const handleBulkSubmit = () => {
    if (selectedOrderIds.length === 0) {
      message.warning('Please select at least one sales order to submit');
      return;
    }

    // Filter only draft orders
    const draftOrderIds = selectedOrderIds.filter(id => {
      const order = salesOrders.find(o => o.id === id);
      return order && order.status.toLowerCase() === 'draft';
    });

    if (draftOrderIds.length === 0) {
      message.warning('Please select at least one draft sales order to submit');
      return;
    }

    if (draftOrderIds.length !== selectedOrderIds.length) {
      message.info(`Only ${draftOrderIds.length} out of ${selectedOrderIds.length} selected orders are in draft status`);
    }

    setBulkSubmitModalVisible(true);
  };

  // Confirm bulk submit
  const confirmBulkSubmit = async () => {
    const draftOrderIds = selectedOrderIds.filter(id => {
      const order = salesOrders.find(o => o.id === id);
      return order && order.status.toLowerCase() === 'draft';
    });

    if (draftOrderIds.length === 0) return;

    try {
      setBulkSubmitLoading(true);
      
      const payload = {
        sales_order_ids: draftOrderIds
      };

      console.log('Bulk submit payload:', payload);
      
      const response = await apiClient.post<BulkSubmitResponse>('/api/v1/sales-orders/bulk-submit', payload);
      console.log('Bulk submit response:', response.data);
      
      if (response.data.status === 'success') {
        const totalSuccess = response.data.data?.total_successful || draftOrderIds.length;
        const totalFailed = response.data.data?.total_failed || 0;
        
        if (totalFailed === 0) {
          message.success(`${totalSuccess} sales orders submitted successfully`);
        } else {
          message.warning(`${totalSuccess} sales orders submitted successfully, ${totalFailed} failed`);
        }
        
        // Clear selections and refresh data
        setSelectedOrderIds([]);
        setSelectAll(false);
        await fetchSalesOrders();
      } else {
        message.error(response.data.message || 'Failed to submit sales orders');
      }
    } catch (error: any) {
      console.error('Error bulk submitting sales orders:', error);
      if (error.response?.data?.message) {
        message.error(`Bulk submit failed: ${error.response.data.message}`);
      } else {
        message.error('Failed to submit sales orders. Please try again.');
      }
    } finally {
      setBulkSubmitLoading(false);
      setBulkSubmitModalVisible(false);
    }
  };

  // Cancel bulk submit
  const cancelBulkSubmit = () => {
    setBulkSubmitModalVisible(false);
  };

  // Fixed fetchSalesOrders function with proper parameter handling
  const fetchSalesOrders = async (
    fromDate?: string, 
    toDate?: string, 
    page: number = currentPage, 
    limit: number = pageSize,
    branch?: string,
    status?: string
  ) => {
    try {
      setLoading(true);
      let url = '/api/v1/sales-orders';
      const params = new URLSearchParams();

      // Add pagination parameters
      params.append('page', page.toString());
      params.append('limit', limit.toString());
      
      // Add date filters if provided
      if (fromDate && toDate) {
        params.append('from_date', fromDate);
        params.append('to_date', toDate);
      }

      if (branch && branch !== 'All Branches') {
        params.append('branch', branch)
      }

      if (status && status !== 'All Status') {
        params.append('status', status)
      }
      
      // Construct final URL
      if (params.toString()) {
        url += `?${params.toString()}`;
      }
      
      console.log('Fetching sales orders from:', url);
      console.log('Request params:', { page, limit, fromDate, toDate });
      
      const response = await apiClient.get<ApiResponse>(url);
      console.log('Sales orders response:', response.data);

      if (response.data.data) {
        setSalesOrders(response.data.data);
        setFilteredSalesOrders(response.data.data);
        
        // Set total items from pagination object
        if (response.data.pagination) {
          setTotalItems(response.data.pagination.total_items);
          console.log('Pagination info:', response.data.pagination);
        } else {
          // Fallback: if no pagination provided, use data length
          setTotalItems(response.data.data.length);
        }
        
        console.log('Sales orders loaded:', response.data.data.length);
        console.log('Total items:', response.data.pagination?.total_items || response.data.data.length);
      } else {
        setSalesOrders([]);
        setFilteredSalesOrders([]);
        setTotalItems(0);
      }
    } catch (error) {
      console.error('Error fetching sales orders:', error);
      message.error('Failed to fetch sales orders');
      setSalesOrders([]);
      setFilteredSalesOrders([]);
      setTotalItems(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
  // Reset ke page 1 dan fetch data baru ketika branch filter berubah
  if (branchFilter !== '') {
    setLoading(true);
    
    // Ambil date range jika ada
    const fromDateStr = dateRange[0] ? dateRange[0].format('YYYY-MM-DD') : undefined;
    const toDateStr = dateRange[1] ? dateRange[1].format('YYYY-MM-DD') : undefined;
    
    fetchSalesOrders(fromDateStr, toDateStr, undefined, undefined, branchFilter,statusFilter);
  }
}, [branchFilter]); // Dependency hanya branchFilter

useEffect(() => {
  if (statusFilter !== '') {
    setLoading(true);

    const fromDateStr = dateRange[0] ? dateRange[0].format('YYYYY-MM-DD') : undefined;
    const toDateStr = dateRange[1] ? dateRange[1].format('YYYY-MM-DD') : undefined;

    fetchSalesOrders(fromDateStr, toDateStr, undefined, undefined, branchFilter, statusFilter);
  }
}, [statusFilter])

  // Fixed initial load
  useEffect(() => {
    const loadInitialData = async () => {
      try {
        // Load sales orders with initial pagination
        await fetchSalesOrders(undefined, undefined, 1, 10);
        
        // Load branches
        const responses = await apiClient.get('/api/v1/branches');
        if (responses.data.data) {
          setBranches(responses.data.data);
        }
      } catch (error) {
        console.error('Error loading initial data:', error);
      }
    };

    loadInitialData();
  }, []); // Remove currentPage and pageSize from dependencies

  // Handle date range change - reset to page 1
  const handleDateRangeChange = (dates: [dayjs.Dayjs | null, dayjs.Dayjs | null] | null) => {
    if (dates) {
      setDateRange(dates);
      const [fromDate, toDate] = dates;
      
      if (fromDate && toDate) {
        const fromDateStr = fromDate.format('YYYY-MM-DD');
        const toDateStr = toDate.format('YYYY-MM-DD');
        
        // Reset to page 1 when date filter changes
        setCurrentPage(1);
        setLoading(true);
        fetchSalesOrders(fromDateStr, toDateStr, 1, pageSize);
      }
    } else {
      setDateRange([null, null]);
      // Reset to page 1 when clearing date filter
      setCurrentPage(1);
      setLoading(true);
      fetchSalesOrders(undefined, undefined, 1, pageSize);
    }
  };

  // Apply client-side filters (excluding date filter since it's handled server-side)
  useEffect(() => {
    let filtered = salesOrders.filter(order => {
      const matchesSearch = 
        (order.code || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (order.division || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (order.branch || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (order.territory || '').toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus = !statusFilter || statusFilter === 'All Status' || order.status === statusFilter;



      return matchesSearch && matchesStatus
    });

    if (sortField && sortOrder) {
    filtered.sort((a: any, b: any) => {
      let aValue = a[sortField];
      let bValue = b[sortField];

      // Handle date sorting
      if (sortField === 'created_at' || sortField === 'posting_date') {
        aValue = new Date(aValue).getTime();
        bValue = new Date(bValue).getTime();
      }
      
      // Handle string sorting
      if (typeof aValue === 'string') {
        aValue = aValue.toLowerCase();
        bValue = bValue.toLowerCase();
      }

      if (sortOrder === 'ascend') {
        return aValue > bValue ? 1 : -1;
      } else {
        return aValue < bValue ? 1 : -1;
      }
    });
  }

    setFilteredSalesOrders(filtered);
    
    // Clear selections when data changes
    setSelectedOrderIds([]);
    setSelectAll(false);}
  , [searchTerm, statusFilter, salesOrders, sortField, sortOrder]);

  // Handle row selection
  const handleSelectOrder = (orderId: number, checked: boolean) => {
    if (checked) {
      setSelectedOrderIds(prev => [...prev, orderId]);
    } else {
      setSelectedOrderIds(prev => prev.filter(id => id !== orderId));
    }
  };

  // Handle select all
  const handleSelectAll = (checked: boolean) => {
    setSelectAll(checked);
    if (checked) {
      const allIds = filteredSalesOrders.map(order => order.id);
      setSelectedOrderIds(allIds);
    } else {
      setSelectedOrderIds([]);
    }
  };

  // Update select all checkbox state when individual selections change
  useEffect(() => { 
    if (filteredSalesOrders.length === 0) {
      setSelectAll(false);
    } else {
      const allSelected = filteredSalesOrders.every(order => 
        selectedOrderIds.includes(order.id)
      );
      setSelectAll(allSelected);
    }
  }, [selectedOrderIds, filteredSalesOrders]);

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'draft': return '#f59e0b';
      case 'submitted': return '#00000026';
      case 'cancelled': return '#dc2626';
      default: return '#6b7280';
    }
  };

  const getStatusText = (status: string) => {
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount);
  };

  // Clear all filters - reset to page 1
  const clearAllFilters = () => {
    setSearchTerm('');
    setStatusFilter('');
    setBranchFilter('');
    setDateRange([null, null]);
    setSortField('');      // ← TAMBAHKAN INI
    setSortOrder(null); 
    setSelectedOrderIds([]);
    setSelectAll(false);
    setCurrentPage(1); // Reset to page 1
    setLoading(true);
    fetchSalesOrders(undefined, undefined, 1, pageSize);
  };

  // Quick date filter presets - reset to page 1
  const applyQuickDateFilter = (type: 'today' | 'week' | 'month' | 'quarter' | 'year') => {
    const today = dayjs();
    let fromDate: dayjs.Dayjs;
    let toDate: dayjs.Dayjs = today;

    switch (type) {
      case 'today':
        fromDate = today;
        break;
      case 'week':
        fromDate = today.startOf('week');
        break;
      case 'month':
        fromDate = today.startOf('month');
        break;
      case 'quarter':
        fromDate = today.startOf('quarter');
        break;
      case 'year':
        fromDate = today.startOf('year');
        break;
      default:
        return;
    }

    setDateRange([fromDate, toDate]);
    setCurrentPage(1); // Reset to page 1
    setLoading(true);
    fetchSalesOrders(fromDate.format('YYYY-MM-DD'), toDate.format('YYYY-MM-DD'), 1, pageSize);
  };

  // Get count of selected draft orders
  const getSelectedDraftCount = () => {
    return selectedOrderIds.filter(id => {
      const order = salesOrders.find(o => o.id === id);
      return order && order.status.toLowerCase() === 'draft';
    }).length;
  };

  const columns = [
    {
      title: (
        <Checkbox
          checked={selectAll}
          onChange={(e) => handleSelectAll(e.target.checked)}
          disabled={filteredSalesOrders.length === 0}
        />
      ),
      dataIndex: 'select',
      key: 'select',
      width: '5%',
      render: (_: any, record: SalesOrder) => (
        <Checkbox
          checked={selectedOrderIds.includes(record.id)}
          onChange={(e) => handleSelectOrder(record.id, e.target.checked)}
        />
      ),
    },
    {
      title: 'Order Code',
      dataIndex: 'code',
      key: 'code',
      width: '15%',
      render: (code: string) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>{code}</span>
      ),
    },
    {
      title: 'Customer',
      dataIndex: 'customer_id',
      key: 'customer_id',
      width: '15%',
      render: (customer_id: number, record: SalesOrder) => (
          <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
            {record.customer_details.customer_name} ({record.customer_details.customer_code})
          </span>
      ),
    },
    {
      title: 'Salesman',
      dataIndex: 'salesman',
      key: 'salesman',
      width: '15%',
      render: (salesman: string, record: SalesOrder) => (
          <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
            {record.salesman.name} ({record.salesman.code})
          </span>
      ),
    },
    {
      title: 'Date',
      dataIndex: 'posting_date',
      key: 'posting_date',
      width: '10%',
      render: (date: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {new Date(date).toLocaleDateString('id-ID')}
        </span>
      ),
    },
    {
      title: 'Branch',
      dataIndex: 'branch_id',
      key: 'branch_id',
      width: '10%',
      render: (branch_id: number) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
          {branches.find(b => b.id === branch_id)?.name || 'Unknown'}
        </span>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: '10%',
      render: (status: string) => (
        <Tag 
          color={getStatusColor(status)}
          style={{ 
            fontSize: '12px',
            fontWeight: '500',
            borderRadius: '4px'
          }}
        >
          {getStatusText(status)}
        </Tag>
      ),
    },
    {
      title: 'External Id',
      dataIndex: 'external_id',
      key: 'external_id',
      width: '10%',
      render: (external_id: number) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {external_id ? external_id : `None` } 
        </span>
      ),
    },
    {
      title: 'Grand Total',
      dataIndex: 'grand_total',
      key: 'grand_total',
      width: '10%',
      render: (external_id: number) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {rupiahFormatter.format(external_id)} 
        </span>
      ),
    },
    {
  title: 'Created At',
  dataIndex: 'created_at',
  key: 'created_at',
  width: '10%',
  sorter: true,
  sortOrder: sortField === 'created_at' ? sortOrder : null,
  render: (created_at: string) => (
    <span style={{ color: '#6b7280', fontSize: '13px' }}>
      {formatCreatedAt(created_at)}
    </span>
  ),
},
    {
      title: 'Action',
      key: 'action',
      width: '10%',
      render: (_: any, record: SalesOrder) => (
        <Space size="middle">
          <Button 
            type="text"
            onClick={() => {
              console.log('View details for sales order:', record.id);
              handleViewDetails(record.id);
            }}
            style={{ 
              color: '#1890ff', 
              fontSize: '16px',
              padding: '8px 12px',
              height: '32px',
              minWidth: '32px'
            }}
            className="hover:bg-blue-50 flex items-center justify-center"
            title="View Details"
          />
          <Button 
            type="text"
            icon={<EditOutlined style={{ fontSize: '16px' }} />}
            onClick={() => {
              console.log('Edit sales order:', record.id);
              handleEditOrder(record.id);
            }}
            style={{ 
              color: '#16a34a', 
              fontSize: '16px',
              padding: '8px 12px',
              height: '32px',
              minWidth: '32px'
            }}
            className="hover:bg-green-50 flex items-center justify-center"
            title="Edit Order"
            disabled={deleteLoading || bulkSubmitLoading}
          />
          <Button 
            type="text"
            icon={<DeleteOutlined style={{ fontSize: '16px' }} />}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              console.log('Delete clicked for sales order:', record.id);
              handleDeleteOrder(record);
            }}
            style={{ 
              color: '#dc2626', 
              fontSize: '16px',
              padding: '8px 12px',
              height: '32px',
              minWidth: '32px'
            }}
            className="hover:bg-red-50 flex items-center justify-center"
            title="Delete Order"
            disabled={deleteLoading || bulkSubmitLoading}
          />
        </Space>
      ),
    },
  ];

  // Get unique branches for filter
  const uniqueBranches = [...new Set(salesOrders.map(order => order.branch))];

  return (
    <div style={{backgroundColor: '#F5EFE6'}} className="flex h-screen">
      <Sidebar />
      
      <div className="flex-1 flex flex-col overflow-hidden" style={{ marginLeft: '284px' }}>
        <Navbar />
        
        {/* Main content dengan padding top untuk menghindari navbar */}
        <main className="flex-1 overflow-y-auto p-6 pt-23">
          {/* Header Section */}
          <div className="flex items-center justify-between mb-6">
            <Button 
              type="text" 
              icon={<LeftOutlined />}
              className="flex items-center text-gray-600 hover:text-gray-800"
              style={{ fontSize: '14px' }}
              onClick={() => router.push('/dashboard')}
            >
              Back
            </Button>
            
            <div className="flex gap-2">
              {/* Bulk Submit Button */}
              {selectedOrderIds.length > 0 && (
                <Button 
                  type="default"
                  icon={<SendOutlined />}
                  loading={bulkSubmitLoading}
                  disabled={getSelectedDraftCount() === 0}
                  onClick={handleBulkSubmit}
                  style={{ 
                    backgroundColor: '#8b5cf6', 
                    borderColor: '#8b5cf6',
                    color: 'white',
                    fontSize: '14px',
                    fontWeight: '500',
                    height: '36px',
                    borderRadius: '6px'
                  }}
                  className="hover:bg-purple-700"
                >
                  Submit Selected ({getSelectedDraftCount()})
                </Button>
              )}
              
              <Button 
                type="primary"
                icon={<PlusOutlined />}
                style={{ 
                  backgroundColor: '#F97316', 
                  borderColor: '#F97316',
                  fontSize: '14px',
                  fontWeight: '500',
                  height: '36px',
                  borderRadius: '6px'
                }}
                className="hover:bg-orange-600"
                onClick={() => router.push('/dashboard/sales/sales-order/add-sales-order')}
              >
                Create Sales Order
              </Button>
            </div>
          </div>

          {/* Title */}
          <div className="mb-6">
            <h1 className="text-2xl font-semibold text-gray-800 mb-2">Sales Orders</h1>
            {selectedOrderIds.length > 0 && (
              <p className="text-sm text-gray-600">
                {selectedOrderIds.length} orders selected ({getSelectedDraftCount()} draft orders can be submitted)
              </p>
            )}
          </div>

          {/* Card with Filters and Table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            {/* Search and Filters */}
            <div className="flex gap-4 mb-6 flex-wrap">
              <Input
                placeholder="Search by Order Code, Division, Branch, or Territory"
                prefix={<SearchOutlined className="text-gray-400" />}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ 
                  borderRadius: '6px',
                  height: '36px',
                  fontSize: '14px',
                  width: '350px'
                }}
              />
              
              <Select
                value={statusFilter || 'All Status'}
                onChange={setStatusFilter}
                style={{ 
                  width: 140,
                  height: '36px'
                }}
                className="text-gray-500"
              >
                <Option value="All Status">All Status</Option>
                <Option value="draft">Draft</Option>
                <Option value="submitted">Submitted</Option>
              </Select>

              <Select
                value={branchFilter || 'All Branches'}
                onChange={(value) => {
    console.log('Branch filter changed:', value);
    setBranchFilter(value);
  }}
                style={{ 
                  width: 160,
                  height: '36px'
                }}
                className="text-gray-500"
              >
                <Option value="All Branches">All Branches</Option>
                {branches.map(branch => (
                  <Option key={branch.id} value={branch.name}>{branch.name}</Option>
                ))}
              </Select>

              <RangePicker
                value={dateRange}
                onChange={handleDateRangeChange}
                format="DD/MM/YYYY"
                placeholder={['Start Date', 'End Date']}
                style={{ 
                  height: '36px',
                  borderRadius: '6px',
                  width: '250px'
                }}
                suffixIcon={<CalendarOutlined className="text-gray-400" />}
              />

              <Button 
                onClick={clearAllFilters}
                style={{ 
                  height: '36px',
                  borderRadius: '6px'
                }}
              >
                Clear Filters
              </Button>
            </div>

            {/* Quick Date Filter Buttons */}
            <div className="flex gap-2 mb-6">
              <span className="text-sm text-gray-600 flex items-center mr-2">Quick Filter:</span>
              <Button 
                size="small" 
                type="text" 
                onClick={() => applyQuickDateFilter('today')}
                className="text-blue-600 hover:bg-blue-50"
              >
                Today
              </Button>
              <Button 
                size="small" 
                type="text" 
                onClick={() => applyQuickDateFilter('week')}
                className="text-blue-600 hover:bg-blue-50"
              >
                This Week
              </Button>
              <Button 
                size="small" 
                type="text" 
                onClick={() => applyQuickDateFilter('month')}
                className="text-blue-600 hover:bg-blue-50"
              >
                This Month
              </Button>
              <Button 
                size="small" 
                type="text" 
                onClick={() => applyQuickDateFilter('quarter')}
                className="text-blue-600 hover:bg-blue-50"
              >
                This Quarter
              </Button>
              <Button 
                size="small" 
                type="text" 
                onClick={() => applyQuickDateFilter('year')}
                className="text-blue-600 hover:bg-blue-50"
              >
                This Year
              </Button>
            </div>

            {/* Date Filter Info */}
            {dateRange[0] && dateRange[1] && (
              <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="text-sm text-blue-800">
                  <CalendarOutlined className="mr-2" />
                  Showing data from {dateRange[0].format('DD/MM/YYYY')} to {dateRange[1].format('DD/MM/YYYY')}
                </div>
              </div>
            )}

            {/* Summary Cards */}
            <div className="grid grid-cols-4 gap-4 mb-6">
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                <div className="text-blue-800 text-sm font-medium">Total Orders</div>
                <div className="text-blue-900 text-2xl font-bold">{totalItems}</div>
              </div>
              <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
                <div className="text-yellow-800 text-sm font-medium">Draft</div>
                <div className="text-yellow-900 text-2xl font-bold">
                  {filteredSalesOrders.filter(order => order.status === 'draft').length}
                </div>
              </div>
              <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                <div className="text-green-800 text-sm font-medium">Submitted</div>
                <div className="text-green-900 text-2xl font-bold">
                  {filteredSalesOrders.filter(order => order.status === 'submitted').length}
                </div>
              </div>
              <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                <div className="text-red-800 text-sm font-medium">Cancelled</div>
                <div className="text-red-900 text-2xl font-bold">
                  {filteredSalesOrders.filter(order => order.status === 'cancelled').length}
                </div>
              </div>
            </div>

            {/* Table */}
            <Table
              columns={columns}
              dataSource={filteredSalesOrders}
              loading={loading}
              onChange={handleTableChange} 
              rowKey="id"
              size="middle"
              pagination={{
                current: currentPage,
                pageSize: pageSize,
                total: totalItems,
                showSizeChanger: true,
                showQuickJumper: true,
                showTotal: (total, range) => 
                  `Showing ${range[0]} - ${range[1]} of ${total} items`,
                pageSizeOptions: ['10', '25', '50', '100'],
                onChange: handlePaginationChange,
                onShowSizeChange: handlePaginationChange,
                className: "custom-pagination",
                itemRender: (current, type, originalElement) => {
                  if (type === 'page') {
                    return (
                      <Button
                        size="small"
                        type={current === currentPage ? "primary" : "default"}
                        className={`text-sm w-8 h-8 ${current === currentPage ? 'bg-blue-500 text-white' : 'bg-transparent border-gray-300 text-gray-500'}`}
                      >
                        {current}
                      </Button>
                    );
                  }
                  if (type === 'prev' || type === 'next') {
                    return (
                      <Button
                        size="small"
                        type="default"
                        className="bg-transparent border-gray-300 text-gray-500 text-sm w-8 h-8"
                        disabled={
                          (type === 'prev' && currentPage === 1) ||
                          (type === 'next' && currentPage * pageSize >= totalItems)
                        }
                      >
                        {type === 'prev' ? '<' : '>'}
                      </Button>
                    );
                  }
                  return originalElement;
                },
              }}
              className="ant-table-custom"
              style={{
                fontSize: '14px'
              }}
              scroll={{ x: 1200 }}
            />
          </div>

          {/* Footer */}
          <div className="mt-8 text-center text-sm text-gray-500">
            Copyright © 2025 Rama Putra Djaya. All Rights Reserved
          </div>
        </main>
      </div>

      {/* Delete Confirmation Modal - PJP Style */}
      <Modal
        title="Delete Sales Order"
        open={deleteModalVisible}
        onOk={confirmDelete}
        onCancel={cancelDelete}
        okText="Delete"
        cancelText="Cancel"
        okType="danger"
        centered
        confirmLoading={deleteLoading}
      >
        <p>
          Are you sure you want to delete sales order "<strong>{orderToDelete?.code}</strong>"? 
        </p>
        <div style={{ marginTop: '12px', padding: '12px', backgroundColor: '#f5f5f5', borderRadius: '6px' }}>
          <p style={{ margin: 0, fontWeight: 'bold' }}>Order Code: {orderToDelete?.code}</p>
          <p style={{ margin: 0 }}>Customer: {orderToDelete?.customer_details.customer_name}</p>
          <p style={{ margin: 0 }}>Status: {orderToDelete?.status}</p>
        </div>
        <p className="mt-2 text-red-600">
          <strong>Warning:</strong> This action cannot be undone.
        </p>
      </Modal>

      <Modal
        title="Cannot Delete Sales Order"
        open={deleteModalVisibles}
        cancelText="Cancel"
        onCancel={cancelDeletes}
        centered
        confirmLoading={deleteLoading}
        footer={null} 
      >
        <p>
          cannot delete because this order has been submitted "<strong>{orderToDelete?.code}</strong>"? 
        </p>
        <div style={{ marginTop: '12px', padding: '12px', backgroundColor: '#f5f5f5', borderRadius: '6px' }}>
          <p style={{ margin: 0, fontWeight: 'bold' }}>Order Code: {orderToDelete?.code}</p>
          <p style={{ margin: 0 }}>Customer: {orderToDelete?.customer_details.customer_name}</p>
          <p style={{ margin: 0 }}>Status: {orderToDelete?.status}</p>
        </div>

      </Modal>

      {/* Bulk Submit Confirmation Modal */}
      <Modal
        title="Submit Sales Orders"
        open={bulkSubmitModalVisible}
        onOk={confirmBulkSubmit}
        onCancel={cancelBulkSubmit}
        okText="Submit Orders"
        cancelText="Cancel"
        centered
        confirmLoading={bulkSubmitLoading}
        okButtonProps={{
          style: {
            backgroundColor: '#8b5cf6',
            borderColor: '#8b5cf6'
          }
        }}
      >
        <p>
          Are you sure you want to submit the selected sales orders from <strong>Draft</strong> to <strong>Submitted</strong> status?
        </p>
        
        <div style={{ marginTop: '16px', padding: '16px', backgroundColor: '#f8f9fa', borderRadius: '8px' }}>
          <p style={{ margin: '0 0 8px 0', fontWeight: 'bold', color: '#495057' }}>
            Summary:
          </p>
          <p style={{ margin: '0 0 4px 0' }}>
            • Total Selected: <strong>{selectedOrderIds.length}</strong> orders
          </p>
          <p style={{ margin: '0 0 4px 0' }}>
            • Draft Orders (will be submitted): <strong>{getSelectedDraftCount()}</strong> orders
          </p>
          {selectedOrderIds.length > getSelectedDraftCount() && (
            <p style={{ margin: '0 0 4px 0', color: '#6c757d' }}>
              • Non-draft Orders (will be skipped): <strong>{selectedOrderIds.length - getSelectedDraftCount()}</strong> orders
            </p>
          )}
        </div>

        {getSelectedDraftCount() === 0 && (
          <div style={{ marginTop: '12px', padding: '12px', backgroundColor: '#fff3cd', border: '1px solid #ffeaa7', borderRadius: '6px' }}>
            <p style={{ margin: 0, color: '#856404' }}>
              <strong>Note:</strong> No draft orders selected. Only draft orders can be submitted.
            </p>
          </div>
        )}

        <p style={{ marginTop: '12px', color: '#6c757d', fontSize: '14px' }}>
          This action will change the status of selected draft orders to "Submitted".
        </p>
      </Modal>
    </div>
  );
}