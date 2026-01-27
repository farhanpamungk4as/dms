'use client';

import { useState, useEffect } from 'react';
import { Table, Button, Input, Select, Space, Tag, DatePicker, Modal, message } from 'antd';
import { SearchOutlined, LeftOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter } from "next/navigation";
import dayjs from 'dayjs';

const { Option } = Select;
const { RangePicker } = DatePicker;

interface Warehouse {
  id: number;
  warehouse_code: string;
  warehouse_name: string;
  customer_id: number;
  address: string;
  warehouse_type: string;
  active: boolean;
}

interface StockTake {
  id: number;
  posting_date: string;
  warehouse_id: number;
  reference_no: string;
  status: string;
  created_at: string;
  created_by: number;
  updated_at: string;
  updated_by: number;
  warehouse: Warehouse;
}

interface ApiResponse {
  code: number;
  data: StockTake[];
  status: string;
  message: string;
}

export default function StockTakeListPage() {
  const router = useRouter()
  const [stockTakes, setStockTakes] = useState<StockTake[]>([]);
  const [filteredStockTakes, setFilteredStockTakes] = useState<StockTake[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [warehouseFilter, setWarehouseFilter] = useState<string>('');
  const [dateRange, setDateRange] = useState<[dayjs.Dayjs | null, dayjs.Dayjs | null] | null>(null);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [stockTakeToDelete, setStockTakeToDelete] = useState<StockTake | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Get unique statuses for filter options
  const uniqueStatuses = stockTakes.reduce((acc: string[], stockTake) => {
    if (stockTake.status && !acc.includes(stockTake.status)) {
      acc.push(stockTake.status);
    }
    return acc;
  }, []).sort();

  // Get unique warehouses for filter options
  const uniqueWarehouses = stockTakes.reduce((acc: string[], stockTake) => {
    if (stockTake.warehouse?.warehouse_name && !acc.includes(stockTake.warehouse.warehouse_name)) {
      acc.push(stockTake.warehouse.warehouse_name);
    }
    return acc;
  }, []).sort();

  const handleEditStockTake = (stockTakeId: number) => {
    console.log('Edit stock take clicked, navigating to:', `/dashboard/inventory/stock-take-list/edit-stock-take/${stockTakeId}`);
    router.push(`/dashboard/inventory/stock-take-list/edit-stock-take/${stockTakeId}`);
  };

  const handleDeleteStockTake = (stockTake: StockTake) => {
    console.log('Delete button clicked for stock take:', stockTake);
    setStockTakeToDelete(stockTake);
    setDeleteModalVisible(true);
  };

  const confirmDelete = async () => {
    if (!stockTakeToDelete) return;
    
    console.log('Delete confirmed for stock take ID:', stockTakeToDelete.id);
    setDeleteLoading(true);
    
    try {
      const response = await apiClient.delete(`/api/v1/stock-takes/${stockTakeToDelete.id}`);
      console.log('Delete response:', response.data);
      
      if (response.data.status === 'success') {
        message.success(`Stock take "${stockTakeToDelete.reference_no}" deleted successfully`);
        
        // Refresh the stock takes list
        fetchStockTakes();
        
        // Close modal
        setDeleteModalVisible(false);
        setStockTakeToDelete(null);
      } else {
        message.error(response.data.message || 'Failed to delete stock take');
      }
    } catch (error: any) {
      console.error('Error deleting stock take:', error);
      if (error.response?.data?.message) {
        message.error(`Delete failed: ${error.response.data.message}`);
      } else if (error.response?.data?.error) {
        message.error(`Delete failed: ${error.response.data.error}`);
      } else {
        message.error('Failed to delete stock take');
      }
    } finally {
      setDeleteLoading(false);
    }
  };

  const cancelDelete = () => {
    console.log('Delete cancelled');
    setDeleteModalVisible(false);
    setStockTakeToDelete(null);
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'draft':
        return 'orange';
      case 'completed':
        return 'green';
      case 'cancelled':
        return 'red';
      case 'in_progress':
        return 'blue';
      default:
        return 'default';
    }
  };

  const fetchStockTakes = async () => {
    try {
      setLoading(true);
      const response = await apiClient.get<ApiResponse>('/api/v1/stock-takes')
      console.log('Fetch stock takes response:', response.data);
      
      if (response.data.data && response.data.data.length > 0) {
        setStockTakes(response.data.data);
        setFilteredStockTakes(response.data.data);
      } else {
        setStockTakes([]);
        setFilteredStockTakes([]);
      }
    } catch (error) {
      console.error('Error fetching stock takes:', error);
      message.error('Failed to fetch stock takes');
      setStockTakes([]);
      setFilteredStockTakes([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStockTakes();
  }, []);

  useEffect(() => {
    let filtered = stockTakes.filter(stockTake =>
      (stockTake.reference_no || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (stockTake.warehouse?.warehouse_code || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (stockTake.warehouse?.warehouse_name || '').toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Apply status filter
    if (statusFilter && statusFilter !== 'All Status') {
      filtered = filtered.filter(stockTake => 
        stockTake.status === statusFilter
      );
    }

    // Apply warehouse filter
    if (warehouseFilter && warehouseFilter !== 'All Warehouses') {
      filtered = filtered.filter(stockTake => 
        stockTake.warehouse?.warehouse_name === warehouseFilter
      );
    }

    // Apply date range filter
    if (dateRange && dateRange[0] && dateRange[1]) {
      filtered = filtered.filter(stockTake => {
        const stockTakeDate = dayjs(stockTake.posting_date);
        return stockTakeDate.isAfter(dateRange[0]?.subtract(1, 'day')) && 
               stockTakeDate.isBefore(dateRange[1]?.add(1, 'day'));
      });
    }

    setFilteredStockTakes(filtered);
  }, [searchTerm, stockTakes, statusFilter, warehouseFilter, dateRange]);

  const columns = [
    {
      title: 'Reference No',
      dataIndex: 'reference_no',
      key: 'reference_no',
      width: '18%',
      render: (reference_no: string) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '600' }}>
          {reference_no}
        </span>
      ),
    },
    {
      title: 'Posting Date',
      dataIndex: 'posting_date',
      key: 'posting_date',
      width: '15%',
      render: (posting_date: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {posting_date ? dayjs(posting_date).format('DD/MM/YYYY') : '-'}
        </span>
      ),
    },
    {
      title: 'Warehouse Code',
      dataIndex: ['warehouse', 'warehouse_code'],
      key: 'warehouse_code',
      width: '15%',
      render: (warehouse_code: string) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
          {warehouse_code || '-'}
        </span>
      ),
    },
    {
      title: 'Warehouse Name',
      dataIndex: ['warehouse', 'warehouse_name'],
      key: 'warehouse_name',
      width: '22%',
      render: (warehouse_name: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {warehouse_name || '-'}
        </span>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: '12%',
      render: (status: string) => (
        <Tag color={getStatusColor(status)} style={{ fontSize: '12px', textTransform: 'capitalize' }}>
          {status}
        </Tag>
      ),
    },
    {
      title: 'Action',
      key: 'action',
      width: '18%',
      render: (_: any, record: StockTake) => (
        <Space size="middle">
          <Button 
            type="text"
            icon={<EditOutlined style={{ fontSize: '16px' }} />}
            onClick={() => {
              console.log('Edit clicked for stock take:', record.id);
              handleEditStockTake(record.id);
            }}
            style={{ 
              color: '#1890ff', 
              fontSize: '16px',
              padding: '8px 12px',
              height: '32px',
              minWidth: '32px'
            }}
            className="hover:bg-blue-50 flex items-center justify-center"
            title="Edit Stock Take"
          />
          <Button 
            type="text"
            icon={<DeleteOutlined style={{ fontSize: '16px' }} />}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              console.log('Delete clicked for stock take:', record.id);
              handleDeleteStockTake(record);
            }}
            style={{ 
              color: '#ff4d4f', 
              fontSize: '16px',
              padding: '8px 12px',
              height: '32px',
              minWidth: '32px'
            }}
            className="hover:bg-red-50 flex items-center justify-center"
            title="Delete Stock Take"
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
              onClick={() => router.push('/dashboard/inventory/stock-take-list/add-stock-take')}
            >
              Add Stock Take
            </Button>
          </div>

          {/* Card with Filters and Table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            {/* Search and Filters */}
            <div className="flex gap-4 mb-6 flex-wrap">
              <Input
                placeholder="Search by reference no or warehouse"
                prefix={<SearchOutlined className="text-gray-400" />}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ 
                  borderRadius: '6px',
                  height: '36px',
                  fontSize: '14px',
                  width: '300px'
                }}
              />
              
              <Select
                value={statusFilter || 'All Status'}
                onChange={setStatusFilter}
                style={{ 
                  width: 150, 
                  height: '36px'
                }}
                className="text-gray-500"
                placeholder="Filter by Status"
              >
                <Option value="All Status">All Status</Option>
                {uniqueStatuses.map(status => (
                  <Option key={status} value={status} style={{ textTransform: 'capitalize' }}>
                    {status}
                  </Option>
                ))}
              </Select>

              <Select
                value={warehouseFilter || 'All Warehouses'}
                onChange={setWarehouseFilter}
                style={{ 
                  width: 180, 
                  height: '36px'
                }}
                className="text-gray-500"
                placeholder="Filter by Warehouse"
              >
                <Option value="All Warehouses">All Warehouses</Option>
                {uniqueWarehouses.map(warehouse => (
                  <Option key={warehouse} value={warehouse}>{warehouse}</Option>
                ))}
              </Select>

              <RangePicker
                value={dateRange}
                onChange={setDateRange}
                style={{ 
                  height: '36px'
                }}
                className="text-gray-500"
                placeholder={['Start Date', 'End Date']}
                format="DD/MM/YYYY"
                allowClear
              />
            </div>

            {/* Table */}
            <Table
              columns={columns}
              dataSource={filteredStockTakes}
              loading={loading}
              rowKey="id"
              size="middle"
              pagination={{
                showSizeChanger: true,
                showQuickJumper: false,
                showTotal: (total, range) => 
                  `Showing ${range[0]} - ${range[1]} of ${total}`,
                pageSizeOptions: ['10', '25', '50'],
                defaultPageSize: 10,
                className: "custom-pagination",
                itemRender: (current, type, originalElement) => {
                  if (type === 'page') {
                    return (
                      <Button
                        size="small"
                        type="default"
                        className="bg-transparent border-gray-300 text-gray-500 text-sm w-8 h-8"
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
            <span>Delete Stock Take</span>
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
            Are you sure you want to delete this stock take?
          </p>
          {stockTakeToDelete && (
            <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600 font-medium">Reference No:</span>
                  <span className="text-gray-900 font-semibold">{stockTakeToDelete.reference_no}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 font-medium">Posting Date:</span>
                  <span className="text-gray-900">
                    {dayjs(stockTakeToDelete.posting_date).format('DD/MM/YYYY')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 font-medium">Warehouse:</span>
                  <span className="text-gray-900">
                    {stockTakeToDelete.warehouse?.warehouse_name} ({stockTakeToDelete.warehouse?.warehouse_code})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 font-medium">Status:</span>
                  <Tag color={getStatusColor(stockTakeToDelete.status)} style={{ textTransform: 'capitalize' }}>
                    {stockTakeToDelete.status}
                  </Tag>
                </div>
              </div>
            </div>
          )}
          <p className="text-red-600 font-medium mt-4">
            ⚠️ This action cannot be undone. All related stock take items will also be deleted.
          </p>
        </div>
      </Modal>
    </div>
  );
}