'use client';

import { useState, useEffect } from 'react';
import { Table, Button, Input, Select, Space, message, Tag } from 'antd';
import { SearchOutlined, LeftOutlined, EditOutlined, DeleteOutlined, EyeOutlined, ArrowUpOutlined, ArrowDownOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter } from "next/navigation";

const { Option } = Select;

interface StockMovement {
  id: number;
  item_id: number;
  item_code: string;
  item_name: string;
  warehouse_id: number;
  warehouse_code: string;
  warehouse_name: string;
  movement_type: string;
  quantity: number;
  uom: string;
  reference: string;
  ref_type: string;
  movement_date: string;
  notes: string;
  created_at: string;
  created_by: number;
}

interface Pagination {
  limit: number;
  offset: number;
  total: number;
}

interface ApiResponse {
  code: number;
  data: StockMovement[];
  pagination: Pagination;
  message: string;
  status: string;
}

export default function StockMovementsPage() {
  const router = useRouter()
  const [stockMovements, setStockMovements] = useState<StockMovement[]>([]);
  const [filteredStockMovements, setFilteredStockMovements] = useState<StockMovement[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [warehouseFilter, setWarehouseFilter] = useState<string>('');
  const [movementTypeFilter, setMovementTypeFilter] = useState<string>('');
  const [pagination, setPagination] = useState<Pagination>({ limit: 50, offset: 0, total: 0 });

  const handleViewDetails = (movementId: number) => {
    console.log('View stock movement details:', movementId);
    message.info('Stock movement details functionality to be implemented');
  };

  const handleEditMovement = (movementId: number) => {
    console.log('Edit stock movement:', movementId);
    message.info('Edit stock movement functionality to be implemented');
    router.push(`/dashboard/inventory/stock-movements-list/edit-movements-list/${movementId}`);
  };

  useEffect(() => {
    const fetchStockMovements = async () => {
      try {
        // Build query parameters
        const params = new URLSearchParams();
        params.append('limit', '50');
        params.append('offset', '0');
        
        if (warehouseFilter && warehouseFilter !== 'Warehouse') {
          params.append('warehouse_id', warehouseFilter);
        }
        if (movementTypeFilter && movementTypeFilter !== 'Movement Type') {
          params.append('movement_type', movementTypeFilter);
        }

        const queryString = params.toString();
        const url = `/api/v1/stock-movements?${queryString}`;
        
        console.log('Fetching stock movements from:', url);
        const response = await apiClient.get<ApiResponse>(url);
        console.log('Stock movements response:', response.data);
        
        if (response.data.data) {
          setStockMovements(response.data.data);
          setFilteredStockMovements(response.data.data);
          setPagination(response.data.pagination);
          console.log('Stock movements loaded:', response.data.data.length);
        } else {
          setStockMovements([]);
          setFilteredStockMovements([]);
          setPagination({ limit: 50, offset: 0, total: 0 });
        }
      } catch (error) {
        console.error('Error fetching stock movements:', error);
        message.error('Failed to fetch stock movements');
        setStockMovements([]);
        setFilteredStockMovements([]);
      } finally {
        setLoading(false);
      }
    };

    fetchStockMovements();
  }, [warehouseFilter, movementTypeFilter]);

  useEffect(() => {
    // Apply search filter on client side
    let filtered = stockMovements.filter(movement =>
      (movement.item_code || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (movement.item_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (movement.warehouse_code || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (movement.warehouse_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (movement.reference || '').toLowerCase().includes(searchTerm.toLowerCase())
    );

    setFilteredStockMovements(filtered);
  }, [searchTerm, stockMovements]);

  const getMovementTypeIcon = (type: string) => {
    if (type === 'IN') {
      return <ArrowUpOutlined style={{ color: '#16a34a' }} />;
    } else if (type === 'OUT') {
      return <ArrowDownOutlined style={{ color: '#dc2626' }} />;
    }
    return null;
  };

  const getMovementTypeColor = (type: string) => {
    if (type === 'IN') return '#16a34a';
    if (type === 'OUT') return '#dc2626';
    return '#6b7280';
  };

  const columns = [
    {
      title: 'Movement Date',
      dataIndex: 'movement_date',
      key: 'movement_date',
      width: '12%',
      render: (movement_date: string) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
          {new Date(movement_date).toLocaleDateString('id-ID')}
        </span>
      ),
    },
    {
      title: 'Item Code',
      dataIndex: 'item_code',
      key: 'item_code',
      width: '12%',
      render: (item_code: string) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>{item_code}</span>
      ),
    },
    {
      title: 'Item Name',
      dataIndex: 'item_name',
      key: 'item_name',
      width: '25%',
      render: (item_name: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {item_name}
        </span>
      ),
    },
    {
      title: 'Warehouse',
      key: 'warehouse',
      width: '15%',
      render: (_: any, record: StockMovement) => (
        <div>
          <div style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
            {record.warehouse_code}
          </div>
          <div style={{ color: '#6b7280', fontSize: '12px' }}>
            {record.warehouse_name}
          </div>
        </div>
      ),
    },
    {
      title: 'Movement Type',
      dataIndex: 'movement_type',
      key: 'movement_type',
      width: '12%',
      render: (movement_type: string) => (
        <Tag 
          icon={getMovementTypeIcon(movement_type)}
          color={movement_type === 'IN' ? 'green' : 'red'}
          style={{ 
            fontSize: '12px',
            fontWeight: '500',
            padding: '4px 8px'
          }}
        >
          {movement_type}
        </Tag>
      ),
    },
    {
      title: 'Quantity',
      dataIndex: 'quantity',
      key: 'quantity',
      width: '10%',
      render: (quantity: number, record: StockMovement) => (
        <span style={{ 
          color: getMovementTypeColor(record.movement_type), 
          fontSize: '14px',
          fontWeight: '500'
        }}>
          {record.movement_type === 'OUT' ? '' : '+'}{quantity.toLocaleString()}
        </span>
      ),
    },
    {
      title: 'UOM',
      dataIndex: 'uom',
      key: 'uom',
      width: '8%',
      render: (uom: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {uom}
        </span>
      ),
    },
    {
      title: 'Reference',
      key: 'reference',
      width: '12%',
      render: (_: any, record: StockMovement) => (
        <div>
          <div style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
            {record.reference}
          </div>
          <div style={{ color: '#6b7280', fontSize: '12px' }}>
            Type: {record.ref_type}
          </div>
        </div>
      ),
    },
    {
      title: 'Notes',
      dataIndex: 'notes',
      key: 'notes',
      width: '15%',
      render: (notes: string) => (
        <span style={{ color: '#6b7280', fontSize: '14px' }}>
          {notes || '-'}
        </span>
      ),
    },
    {
      title: 'Action',
      key: 'action',
      width: '12%',
      render: (_: any, record: StockMovement) => (
        <Space size="middle">
          <Button 
            type="text"
            icon={<EyeOutlined style={{ fontSize: '16px' }} />}
            onClick={() => {
              console.log('View details for stock movement:', record.id);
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
            
            <div className="flex gap-2">
            </div>
          </div>

          {/* Title */}
          <div className="mb-6">
            <h1 className="text-2xl font-semibold text-gray-800 mb-2">Stock Movements</h1>
          </div>

          {/* Card with Filters and Table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            {/* Search and Filters */}
            <div className="flex gap-4 mb-6 flex-wrap">
              <Input
                placeholder="Search by Item Code, Name, Warehouse, or Reference"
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
                value={warehouseFilter || 'Warehouse'}
                onChange={setWarehouseFilter}
                style={{ 
                  width: 180,
                  height: '36px'
                }}
                className="text-gray-500"
              >
                <Option value="Warehouse">All Warehouses</Option>
                <Option value="1">Warehouse 1</Option>
                <Option value="2">Warehouse 2</Option>
                <Option value="3">Warehouse 3</Option>
              </Select>

              <Select
                value={movementTypeFilter || 'Movement Type'}
                onChange={setMovementTypeFilter}
                style={{ 
                  width: 150,
                  height: '36px'
                }}
                className="text-gray-500"
              >
                <Option value="Movement Type">All Types</Option>
                <Option value="IN">Stock In</Option>
                <Option value="OUT">Stock Out</Option>
              </Select>

              <Button 
                onClick={() => {
                  setSearchTerm('');
                  setWarehouseFilter('');
                  setMovementTypeFilter('');
                }}
                style={{ 
                  height: '36px',
                  borderRadius: '6px'
                }}
              >
                Clear Filters
              </Button>
            </div>

            {/* Summary Cards */}
            <div className="grid grid-cols-4 gap-4 mb-6">
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                <div className="text-blue-800 text-sm font-medium">Total Movements</div>
                <div className="text-blue-900 text-2xl font-bold">{pagination.total}</div>
              </div>
              <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                <div className="text-green-800 text-sm font-medium">Stock In</div>
                <div className="text-green-900 text-2xl font-bold">
                  {filteredStockMovements.filter(m => m.movement_type === 'IN').length}
                </div>
              </div>
              <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                <div className="text-red-800 text-sm font-medium">Stock Out</div>
                <div className="text-red-900 text-2xl font-bold">
                  {filteredStockMovements.filter(m => m.movement_type === 'OUT').length}
                </div>
              </div>
              <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                <div className="text-purple-800 text-sm font-medium">Today's Movements</div>
                <div className="text-purple-900 text-2xl font-bold">
                  {filteredStockMovements.filter(m => 
                    new Date(m.movement_date).toDateString() === new Date().toDateString()
                  ).length}
                </div>
              </div>
            </div>

            {/* Table */}
            <Table
              columns={columns}
              dataSource={filteredStockMovements}
              loading={loading}
              rowKey="id"
              size="middle"
              pagination={{
                showSizeChanger: true,
                showQuickJumper: false,
                showTotal: (total, range) => 
                  `Showing ${range[0]} - ${range[1]} of ${total}`,
                pageSizeOptions: ['10', '25', '50', '100'],
                defaultPageSize: 25,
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
              scroll={{ x: 1400 }}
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