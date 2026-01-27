'use client';

import { useState, useEffect } from 'react';
import { Table, Button, Input, Select, Space, Modal, message } from 'antd';
import { SearchOutlined, LeftOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter } from "next/navigation";

const { Option } = Select;

interface Customer {
  id: number;
  code: string;
  name: string;
}

interface Warehouse {
  id: number;
  warehouse_code: string;
  warehouse_name: string;
  customer_id: number;
  address: string;
  warehouse_type: string;
  active: boolean;
  created_at: string;
  created_by: number;
  updated_at: string;
  updated_by: number;
  customer: Customer;
}

interface Pagination {
  limit: number;
  page: number;
  total: number;
  total_pages: number;
}

interface ApiResponse {
  code: number;
  data: Warehouse[];
  message: string;
  status: string;
  pagination: Pagination;
}

export default function WarehouseListPage() {
  const router = useRouter()
  const [warehouses, setWarehouses] = useState<Warehouse[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [warehouseToDelete, setWarehouseToDelete] = useState<Warehouse | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [totalRecords, setTotalRecords] = useState(0);

  // Debounce search to avoid too many API calls
  const [searchDebounced, setSearchDebounced] = useState('');
  
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setSearchDebounced(searchTerm);
      setCurrentPage(1); // Reset to first page when searching
    }, 500);
    return () => clearTimeout(timeoutId);
  }, [searchTerm]);

  const handleEditWarehouse = (warehouseId: number) => {
    console.log('Edit warehouse clicked, navigating to:', `/dashboard/inventory/warehouse-list/edit-warehouse/${warehouseId}`);
    router.push(`/dashboard/inventory/warehouse-list/edit-warehouse/${warehouseId}`);
  };

  const handleDeleteWarehouse = (warehouse: Warehouse) => {
    console.log('Delete button clicked for warehouse:', warehouse);
    setWarehouseToDelete(warehouse);
    setDeleteModalVisible(true);
  };

  const confirmDelete = async () => {
    if (!warehouseToDelete) return;
    
    console.log('Delete confirmed for warehouse ID:', warehouseToDelete.id);
    setDeleteLoading(true);
    
    try {
      const response = await apiClient.delete(`/api/v1/warehouses/${warehouseToDelete.id}`);
      console.log('Delete response:', response.data);
      
      if (response.data.status === 'success') {
        message.success(`Warehouse "${warehouseToDelete.warehouse_name}" deleted successfully`);
        
        // Refresh the warehouses list
        fetchWarehouses(currentPage, pageSize, searchDebounced, typeFilter, statusFilter);
        
        // Close modal
        setDeleteModalVisible(false);
        setWarehouseToDelete(null);
      } else {
        message.error(response.data.message || 'Failed to delete warehouse');
      }
    } catch (error: any) {
      console.error('Error deleting warehouse:', error);
      if (error.response?.data?.message) {
        message.error(`Delete failed: ${error.response.data.message}`);
      } else if (error.response?.data?.error) {
        message.error(`Delete failed: ${error.response.data.error}`);
      } else {
        message.error('Failed to delete warehouse');
      }
    } finally {
      setDeleteLoading(false);
    }
  };

  const cancelDelete = () => {
    console.log('Delete cancelled');
    setDeleteModalVisible(false);
    setWarehouseToDelete(null);
  };

  const fetchWarehouses = async (page: number, limit: number, search?: string, type?: string, status?: string) => {
    try {
      setLoading(true);
      
      // Build query parameters
      const params = new URLSearchParams();
      params.append('page', page.toString());
      params.append('limit', limit.toString());
      
      // Add search parameter for warehouse code and name
      if (search && search.trim()) {
        params.append('search', search.trim());
      }
      
      // Add type filter
      if (type && type !== 'Type' && type !== '') {
        params.append('warehouse_type', type);
      }
      
      // Add status filter
      if (status && status !== 'Status' && status !== '') {
        if (status === 'Active') {
          params.append('active', 'true');
        } else if (status === 'Inactive') {
          params.append('active', 'false');
        }
      }

      const queryString = params.toString();
      const url = `/api/v1/warehouses${queryString ? `?${queryString}` : ''}`;
      
      console.log('Fetching warehouses with URL:', url);
      
      const response = await apiClient.get<ApiResponse>(url);
      
      if (response.data && response.data.data) {
        setWarehouses(response.data.data);
        setTotalRecords(response.data.pagination?.total || 0);
      } else {
        setWarehouses([]);
        setTotalRecords(0);
      }
    } catch (error) {
      console.error('Error fetching warehouses:', error);
      message.error('Failed to fetch warehouses');
      setWarehouses([]);
      setTotalRecords(0);
    } finally {
      setLoading(false);
    }
  };

  // Initial load
  useEffect(() => {
    fetchWarehouses(currentPage, pageSize, searchDebounced, typeFilter, statusFilter);
  }, [currentPage, pageSize, searchDebounced, typeFilter, statusFilter]);

  // Handle pagination change
  const handleTableChange = (pagination: any) => {
    const { current, pageSize: newPageSize } = pagination;
    setCurrentPage(current);
    if (newPageSize !== pageSize) {
      setPageSize(newPageSize);
      setCurrentPage(1); // Reset to first page when page size changes
    }
  };

  // Handle filter changes
  const handleTypeFilterChange = (value: string) => {
    setTypeFilter(value);
    setCurrentPage(1); // Reset to first page when filter changes
  };

  const handleStatusFilterChange = (value: string) => {
    setStatusFilter(value);
    setCurrentPage(1); // Reset to first page when filter changes
  };

  const columns = [
    {
      title: 'Warehouse Code',
      dataIndex: 'warehouse_code',
      key: 'warehouse_code',
      width: '15%',
      render: (code: string) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>{code}</span>
      ),
    },
    {
      title: 'Warehouse Name',
      dataIndex: 'warehouse_name',
      key: 'warehouse_name',
      width: '20%',
      render: (name: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>{name}</span>
      ),
    },
    {
      title: 'Customer',
      dataIndex: 'customer',
      key: 'customer',
      width: '18%',
      render: (customer: Customer) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {customer?.name || 'N/A'}
        </span>
      ),
    },
    {
      title: 'Address',
      dataIndex: 'address',
      key: 'address',
      width: '25%',
      render: (address: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {address || '-'}
        </span>
      ),
    },
    {
      title: 'Type',
      dataIndex: 'warehouse_type',
      key: 'warehouse_type',
      width: '12%',
      render: (type: string) => (
        <span style={{ 
          color: '#374151', 
          fontSize: '14px',
          backgroundColor: type === 'customer' ? '#e3f2fd' : '#f3e5f5',
          padding: '2px 8px',
          borderRadius: '4px',
          textTransform: 'capitalize'
        }}>
          {type || 'Unknown'}
        </span>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'active',
      key: 'active',
      width: '10%',
      render: (active: boolean) => (
        <span style={{ 
          color: active ? '#22c55e' : '#ef4444', 
          fontSize: '14px',
          fontWeight: '500'
        }}>
          {active ? 'Active' : 'Inactive'}
        </span>
      ),
    },
    {
      title: 'Action',
      key: 'action',
      width: '15%',
      render: (_: any, record: Warehouse) => (
        <Space size="middle">
          <Button 
            type="text"
            icon={<EditOutlined style={{ fontSize: '16px' }} />}
            onClick={() => {
              console.log('Edit clicked for warehouse:', record.id);
              handleEditWarehouse(record.id);
            }}
            style={{ 
              color: '#1890ff', 
              fontSize: '16px',
              padding: '8px 12px',
              height: '32px',
              minWidth: '32px'
            }}
            className="hover:bg-blue-50 flex items-center justify-center"
            title="Edit Warehouse"
          />
          <Button 
            type="text"
            icon={<DeleteOutlined style={{ fontSize: '16px' }} />}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              console.log('Delete clicked for warehouse:', record.id);
              handleDeleteWarehouse(record);
            }}
            style={{ 
              color: '#ff4d4f', 
              fontSize: '16px',
              padding: '8px 12px',
              height: '32px',
              minWidth: '32px'
            }}
            className="hover:bg-red-50 flex items-center justify-center"
            title="Delete Warehouse"
          />
        </Space>
      ),
    },
  ];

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
            
            <Button 
              type="primary"
              style={{ 
                backgroundColor: '#F97316', 
                borderColor: '#F97316',
                fontSize: '14px',
                fontWeight: '500',
                height: '36px',
                borderRadius: '6px'
              }}
              className="hover:bg-orange-600"
              onClick={() => router.push('/dashboard/inventory/warehouse-list/add-warehouse')}
            >
              Add Warehouse
            </Button>
          </div>

          {/* Card with Filters and Table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            {/* Search and Filters */}
            <div className="flex gap-4 mb-6">
              <Input
                placeholder="Search warehouse code or name"
                prefix={<SearchOutlined className="text-gray-400" />}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ 
                  borderRadius: '6px',
                  height: '36px',
                  fontSize: '14px',
                  width: '350px'
                }}
                allowClear
              />
              
              <Select
                value={typeFilter || 'Type'}
                onChange={handleTypeFilterChange}
                style={{ 
                  width: 140, 
                  height: '36px'
                }}
                className="text-gray-500"
              >
                <Option value="Type">Type</Option>
                <Option value="customer">Customer</Option>
                <Option value="internal">Internal</Option>
                <Option value="external">External</Option>
              </Select>
              
              <Select
                value={statusFilter || 'Status'}
                onChange={handleStatusFilterChange}
                style={{ 
                  width: 140,
                  height: '36px'
                }}
                className="text-gray-500"
              >
                <Option value="Status">Status</Option>
                <Option value="Active">Active</Option>
                <Option value="Inactive">Inactive</Option>
              </Select>
            </div>

            {/* Table */}
            <Table
              columns={columns}
              dataSource={warehouses}
              loading={loading}
              rowKey="id"
              size="middle"
              onChange={handleTableChange}
              pagination={{
                current: currentPage,
                pageSize: pageSize,
                total: totalRecords,
                showSizeChanger: true,
                showQuickJumper: false,
                showTotal: (total, range) => 
                  `Showing ${range[0]} - ${range[1]} of ${total}`,
                pageSizeOptions: ['10', '25', '50', '100'],
                className: "custom-pagination",
                itemRender: (current, type, originalElement) => {
                  if (type === 'page') {
                    return (
                      <Button
                        size="small"
                        type={current === currentPage ? "primary" : "default"}
                        className={current === currentPage ? 
                          "bg-orange-500 border-orange-500 text-white text-sm w-8 h-8" :
                          "bg-transparent border-gray-300 text-gray-500 text-sm w-8 h-8"
                        }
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
            />
          </div>

          {/* Footer */}
          <div className="mt-8 text-center text-sm text-gray-500">
            Copyright © 2025 Rama Putra Djaya. All Rights Reserved
          </div>
        </main>
      </div>

      {/* Delete Confirmation Modal */}
      <Modal
        title={
          <div className="flex items-center">
            <DeleteOutlined style={{ color: '#ff4d4f', marginRight: '8px' }} />
            <span>Delete Warehouse</span>
          </div>
        }
        open={deleteModalVisible}
        onOk={confirmDelete}
        onCancel={cancelDelete}
        okText="Delete"
        cancelText="Cancel"
        okType="danger"
        confirmLoading={deleteLoading}
        centered
        width={520}
      >
        <div className="py-4">
          <p className="text-gray-700 mb-4">
            Are you sure you want to delete this warehouse?
          </p>
          {warehouseToDelete && (
            <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600 font-medium">Warehouse Code:</span>
                  <span className="text-gray-900 font-semibold">{warehouseToDelete.warehouse_code}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 font-medium">Warehouse Name:</span>
                  <span className="text-gray-900 font-semibold">{warehouseToDelete.warehouse_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 font-medium">Customer:</span>
                  <span className="text-gray-900">{warehouseToDelete.customer?.name || 'N/A'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 font-medium">Address:</span>
                  <span className="text-gray-900 text-right ml-4">{warehouseToDelete.address || '-'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 font-medium">Type:</span>
                  <span className="text-gray-900 capitalize">{warehouseToDelete.warehouse_type}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 font-medium">Status:</span>
                  <span className={`font-semibold ${warehouseToDelete.active ? 'text-green-600' : 'text-red-600'}`}>
                    {warehouseToDelete.active ? 'Active' : 'Inactive'}
                  </span>
                </div>
              </div>
            </div>
          )}
          <p className="text-red-600 font-medium mt-4">
            ⚠️ This action cannot be undone.
          </p>
        </div>
      </Modal>
    </div>
  );
}