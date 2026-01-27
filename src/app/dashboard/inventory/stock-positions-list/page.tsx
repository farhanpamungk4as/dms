'use client';

import { useState, useEffect } from 'react';
import { Table, Button, Input, Select, Space, message } from 'antd';
import { SearchOutlined, LeftOutlined, EditOutlined, DeleteOutlined, EyeOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter } from "next/navigation";

const { Option } = Select;

interface StockPosition {
  id: number;
  item_id: number;
  item_code: string;
  item_name: string;
  warehouse_id: number;
  warehouse_code: string;
  warehouse_name: string;
  stock: number;
  reserved_qty: number;
  available_qty: number;
  uom: string;
  last_updated: string;
  customer_code: string;
  customer_name: string;
}

interface Pagination {
  limit: number;
  offset: number;
  total: number;
}

interface ApiResponse {
  code: number;
  data: StockPosition[];
  pagination: Pagination;
  message: string;
  status: string;
}

export default function StockPositionsPage() {
  const router = useRouter()
  const [stockPositions, setStockPositions] = useState<StockPosition[]>([]);
  const [filteredStockPositions, setFilteredStockPositions] = useState<StockPosition[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [warehouseFilter, setWarehouseFilter] = useState<string>('');
  const [stockLevelFilter, setStockLevelFilter] = useState<string>('');
  const [pagination, setPagination] = useState<Pagination>({ limit: 50, offset: 0, total: 0 });

  const handleViewDetails = (positionId: number) => {
    console.log('View stock position details:', positionId);
    message.info('Stock position details functionality to be implemented');
  };

  const handleAdjustStock = (positionId: number) => {
    console.log('Adjust stock for position:', positionId);
    router.push(`/dashboard/stock-positions/adjust/${positionId}`);
  };

  useEffect(() => {
    const fetchStockPositions = async () => {
      try {
        // Build query parameters
        const params = new URLSearchParams();
        params.append('limit', '50');
        params.append('offset', '0');
        
        if (warehouseFilter && warehouseFilter !== 'Warehouse') {
          params.append('warehouse_id', warehouseFilter);
        }
        if (stockLevelFilter && stockLevelFilter !== 'Stock Level') {
          if (stockLevelFilter === 'In Stock') {
            params.append('min_stock', '1');
          } else if (stockLevelFilter === 'Out of Stock') {
            params.append('max_stock', '0');
          } else if (stockLevelFilter === 'Low Stock') {
            params.append('max_stock', '10');
          }
        }

        const queryString = params.toString();
        const url = `/api/v1/stock-positions?${queryString}`;
        
        console.log('Fetching stock positions from:', url);
        const response = await apiClient.get<ApiResponse>(url);
        console.log('Stock positions response:', response.data);
        
        if (response.data.data) {
          setStockPositions(response.data.data);
          setFilteredStockPositions(response.data.data);
          setPagination(response.data.pagination);
          console.log('Stock positions loaded:', response.data.data.length);
        } else {
          setStockPositions([]);
          setFilteredStockPositions([]);
          setPagination({ limit: 50, offset: 0, total: 0 });
        }
      } catch (error) {
        console.error('Error fetching stock positions:', error);
        message.error('Failed to fetch stock positions');
        setStockPositions([]);
        setFilteredStockPositions([]);
      } finally {
        setLoading(false);
      }
    };

    fetchStockPositions();
  }, [warehouseFilter, stockLevelFilter]);

  useEffect(() => {
    // Apply search filter on client side
    let filtered = stockPositions.filter(position =>
      (position.item_code || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (position.item_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (position.warehouse_code || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (position.warehouse_name || '').toLowerCase().includes(searchTerm.toLowerCase())
    );

    setFilteredStockPositions(filtered);
  }, [searchTerm, stockPositions]);

  const getStockLevelColor = (stock: number, available: number) => {
    if (stock <= 0) return '#dc2626'; // Red for out of stock
    if (stock <= 10) return '#f59e0b'; // Yellow for low stock
    return '#16a34a'; // Green for good stock
  };

  const getStockLevelText = (stock: number) => {
    if (stock <= 0) return 'Out of Stock';
    if (stock <= 10) return 'Low Stock';
    return 'In Stock';
  };

  const columns = [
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
      render: (_: any, record: StockPosition) => (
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
      title: 'Customer',
      key: 'customer_code',
      width: '15%',
      render: (_: any, record: StockPosition) => (
        <div>
          <div style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
            {record.customer_code}
          </div>
          <div style={{ color: '#6b7280', fontSize: '12px' }}>
            {record.customer_name}
          </div>
        </div>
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
      title: 'Stock',
      dataIndex: 'stock',
      key: 'stock',
      width: '10%',
      render: (stock: number) => (
        <span style={{ 
          color: getStockLevelColor(stock, stock), 
          fontSize: '14px',
          fontWeight: '500'
        }}>
          {stock.toLocaleString()}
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
      title: 'Stock Level',
      key: 'stock_level',
      width: '10%',
      render: (_: any, record: StockPosition) => (
        <span 
          style={{ 
            color: getStockLevelColor(record.stock, record.available_qty), 
            fontSize: '14px',
            fontWeight: '500'
          }}
        >
          {getStockLevelText(record.stock)}
        </span>
      ),
    },
    {
      title: 'Last Updated',
      dataIndex: 'last_updated',
      key: 'last_updated',
      width: '12%',
      render: (last_updated: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {new Date(last_updated).toLocaleDateString('id-ID')}
        </span>
      ),
    },
    {
      title: 'Action',
      key: 'action',
      width: '15%',
      render: (_: any, record: StockPosition) => (
        <Space size="middle">
          <Button 
            type="text"
            icon={<EyeOutlined style={{ fontSize: '16px' }} />}
            onClick={() => {
              console.log('View details for stock position:', record.id);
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
              console.log('Adjust stock for position:', record.id);
              handleAdjustStock(record.id);
            }}
            style={{ 
              color: '#16a34a', 
              fontSize: '16px',
              padding: '8px 12px',
              height: '32px',
              minWidth: '32px'
            }}
            className="hover:bg-green-50 flex items-center justify-center"
            title="Adjust Stock"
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
            <h1 className="text-2xl font-semibold text-gray-800 mb-2">Stock Positions</h1>
          </div>

          {/* Card with Filters and Table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            {/* Search and Filters */}
            <div className="flex gap-4 mb-6 flex-wrap">
              <Input
                placeholder="Search by Item Code, Name, or Warehouse"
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
                value={stockLevelFilter || 'Stock Level'}
                onChange={setStockLevelFilter}
                style={{ 
                  width: 140,
                  height: '36px'
                }}
                className="text-gray-500"
              >
                <Option value="Stock Level">All Stock</Option>
                <Option value="In Stock">In Stock</Option>
                <Option value="Low Stock">Low Stock (≤10)</Option>
                <Option value="Out of Stock">Out of Stock</Option>
              </Select>

              <Button 
                onClick={() => {
                  setSearchTerm('');
                  setWarehouseFilter('');
                  setStockLevelFilter('');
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
                <div className="text-blue-800 text-sm font-medium">Total Items</div>
                <div className="text-blue-900 text-2xl font-bold">{pagination.total}</div>
              </div>
              <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                <div className="text-green-800 text-sm font-medium">In Stock</div>
                <div className="text-green-900 text-2xl font-bold">
                  {filteredStockPositions.filter(p => p.stock > 10).length}
                </div>
              </div>
              <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
                <div className="text-yellow-800 text-sm font-medium">Low Stock</div>
                <div className="text-yellow-900 text-2xl font-bold">
                  {filteredStockPositions.filter(p => p.stock > 0 && p.stock <= 10).length}
                </div>
              </div>
              <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                <div className="text-red-800 text-sm font-medium">Out of Stock</div>
                <div className="text-red-900 text-2xl font-bold">
                  {filteredStockPositions.filter(p => p.stock <= 0).length}
                </div>
              </div>
            </div>

            {/* Table */}
            <Table
              columns={columns}
              dataSource={filteredStockPositions}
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
              scroll={{ x: 1200 }}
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