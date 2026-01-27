'use client';

import { useState, useEffect } from 'react';
import { Table, Button, Input, Select, Space } from 'antd';
import { SearchOutlined, LeftOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter } from "next/navigation";

const { Option } = Select;

interface StockEntry {
  id: number;
  entry_no: string;
  entry_type: string;
  status: string;
  from_warehouse_id: number;
  to_warehouse_id: number;
  entry_date: string;
  remarks: string;
  items: any[];
}

interface ApiResponse {
  code: number;
  data: StockEntry[];
  message: string;
  status: string;
}

export default function StockEntriesPage() {
  const router = useRouter()
  const [stockEntries, setStockEntries] = useState<StockEntry[]>([]);
  const [filteredStockEntries, setFilteredStockEntries] = useState<StockEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [entryTypeFilter, setEntryTypeFilter] = useState<string>('');
  const [warehouseFilter, setWarehouseFilter] = useState<string>('');
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [stockEntryToDelete, setStockEntryToDelete] = useState<StockEntry | null>(null);

  const handleEditStockEntry = (stockEntryId: number) => {
    console.log('Edit stock entry clicked, navigating to:', `/dashboard/inventory/stock-entry-list/edit-stock-entry/${stockEntryId}`);
    router.push(`/dashboard/inventory/stock-entry-list/edit-stock-entry/${stockEntryId}`);
  };

  const handleDeleteStockEntry = (stockEntry: StockEntry) => {
    console.log('Delete button clicked for stock entry:', stockEntry);
    setStockEntryToDelete(stockEntry);
    setDeleteModalVisible(true);
  };

  useEffect(() => {
    const fetchStockEntries = async () => {
      try {
        // Build query parameters
        const params = new URLSearchParams();
        if (statusFilter && statusFilter !== 'Status') {
          params.append('status', statusFilter);
        }
        if (entryTypeFilter && entryTypeFilter !== 'Entry Type') {
          params.append('entry_type', entryTypeFilter);
        }
        if (warehouseFilter && warehouseFilter !== 'Warehouse') {
          params.append('warehouse_id', warehouseFilter);
        }

        const queryString = params.toString();
        const url = queryString ? `/api/v1/stock-entries?${queryString}` : '/api/v1/stock-entries';
        
        const response = await apiClient.get<ApiResponse>(url);
        if (response.data.data.length > 0) {
          setStockEntries(response.data.data);
          setFilteredStockEntries(response.data.data);
        } else {
          setStockEntries([]);
          setFilteredStockEntries([]);
        }
      } catch (error) {
        console.error('Error fetching stock entries:', error);
        setStockEntries([]);
        setFilteredStockEntries([]);
      } finally {
        setLoading(false);
      }
    };

    fetchStockEntries();
  }, [statusFilter, entryTypeFilter, warehouseFilter]);

  useEffect(() => {
    // Apply search filter on client side
    let filtered = stockEntries.filter(stockEntry =>
      (stockEntry.entry_no || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (stockEntry.remarks || '').toLowerCase().includes(searchTerm.toLowerCase())
    );

    setFilteredStockEntries(filtered);
  }, [searchTerm, stockEntries]);

  const columns = [
    {
      title: 'Entry No',
      dataIndex: 'entry_no',
      key: 'entry_no',
      width: '15%',
      render: (entry_no: string) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>{entry_no}</span>
      ),
    },
    {
      title: 'Entry Type',
      dataIndex: 'entry_type',
      key: 'entry_type',
      width: '12%',
      render: (entry_type: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {entry_type}
        </span>
      ),
    },
    {
      title: 'Status',
      key: 'status',
      width: '10%',
      render: (_: any, record: StockEntry) => (
        <span 
          style={{ 
            color: record.status === 'draft' ? '#f59e0b' : record.status === 'completed' ? '#16a34a' : '#dc2626', 
            fontSize: '14px',
            fontWeight: '500'
          }}
        >
          {record.status.charAt(0).toUpperCase() + record.status.slice(1)}
        </span>
      ),
    },
    {
      title: 'From Warehouse',
      dataIndex: 'from_warehouse_id',
      key: 'from_warehouse_id',
      width: '12%',
      render: (from_warehouse_id: number) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          Warehouse {from_warehouse_id}
        </span>
      ),
    },
    {
      title: 'To Warehouse',
      dataIndex: 'to_warehouse_id',
      key: 'to_warehouse_id',
      width: '12%',
      render: (to_warehouse_id: number) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          Warehouse {to_warehouse_id}
        </span>
      ),
    },
    {
      title: 'Entry Date',
      dataIndex: 'entry_date',
      key: 'entry_date',
      width: '12%',
      render: (entry_date: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {new Date(entry_date).toLocaleDateString('id-ID')}
        </span>
      ),
    },
    {
      title: 'Remarks',
      dataIndex: 'remarks',
      key: 'remarks',
      width: '20%',
      render: (remarks: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {remarks || '-'}
        </span>
      ),
    },
    {
      title: 'Action',
      key: 'action',
      width: '12%',
      render: (_: any, record: StockEntry) => (
        <Space size="middle">
          <Button 
            type="text"
            icon={<EditOutlined style={{ fontSize: '16px' }} />}
            onClick={() => {
              console.log('Edit clicked for stock entry:', record.id);
              handleEditStockEntry(record.id);
            }}
            style={{ 
              color: '#1890ff', 
              fontSize: '16px',
              padding: '8px 12px',
              height: '32px',
              minWidth: '32px'
            }}
            className="hover:bg-blue-50 flex items-center justify-center"
            title="Edit Stock Entry"
          />
          <Button 
            type="text"
            icon={<DeleteOutlined style={{ fontSize: '16px' }} />}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              console.log('Delete clicked for stock entry:', record.id);
              handleDeleteStockEntry(record);
            }}
            style={{ 
              color: '#ff4d4f', 
              fontSize: '16px',
              padding: '8px 12px',
              height: '32px',
              minWidth: '32px'
            }}
            className="hover:bg-red-50 flex items-center justify-center"
            title="Delete Stock Entry"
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
              onClick={() => router.push('/dashboard/inventory/stock-entry-list/add-stock-entry')}
            >
              Add Stock Entry
            </Button>
          </div>

          {/* Card with Filters and Table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            {/* Search and Filters */}
            <div className="flex gap-4 mb-6 flex-wrap">
              <Input
                placeholder="Search by Entry No or Remarks"
                prefix={<SearchOutlined className="text-gray-400" />}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ 
                  borderRadius: '6px',
                  height: '36px',
                  fontSize: '14px',
                  width: '250px'
                }}
              />
              
              <Select
                value={statusFilter || 'Status'}
                onChange={setStatusFilter}
                style={{ 
                  width: 120,
                  height: '36px'
                }}
                className="text-gray-500"
              >
                <Option value="Status">Status</Option>
                <Option value="draft">Draft</Option>
                <Option value="completed">Completed</Option>
                <Option value="cancelled">Cancelled</Option>
              </Select>

              <Select
                value={entryTypeFilter || 'Entry Type'}
                onChange={setEntryTypeFilter}
                style={{ 
                  width: 140,
                  height: '36px'
                }}
                className="text-gray-500"
              >
                <Option value="Entry Type">Entry Type</Option>
                <Option value="Receipt">Receipt</Option>
                <Option value="Issue">Issue</Option>
                <Option value="Transfer">Transfer</Option>
              </Select>

              <Select
                value={warehouseFilter || 'Warehouse'}
                onChange={setWarehouseFilter}
                style={{ 
                  width: 140,
                  height: '36px'
                }}
                className="text-gray-500"
              >
                <Option value="Warehouse">Warehouse</Option>
                <Option value="1">Warehouse 1</Option>
                <Option value="2">Warehouse 2</Option>
                <Option value="3">Warehouse 3</Option>
              </Select>
            </div>

            {/* Table */}
            <Table
              columns={columns}
              dataSource={filteredStockEntries}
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
    </div>
  );
}