'use client';

import { useState, useEffect } from 'react';
import { Table, Button, Input, Select, Space, Modal, message } from 'antd';
import { SearchOutlined, LeftOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter } from "next/navigation";

const { Option } = Select;

interface PriceList {
  id: number;
  name: string;
  description: string;
  created_at: string;
  created_by: number;
  updated_at: string;
  updated_by: number;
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
  created_at: string;
  created_by: number | null;
  updated_at: string;
  updated_by: number | null;
  price_list: PriceList;
}

interface ApiResponse {
  code: number;
  data: {
    item_prices: ItemPrice[];
  };
  message: string;
  status: string;
}

export default function ItemPricesPage() {
  const router = useRouter()
  const [itemPrices, setItemPrices] = useState<ItemPrice[]>([]);
  const [filteredItemPrices, setFilteredItemPrices] = useState<ItemPrice[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [itemPriceToDelete, setItemPriceToDelete] = useState<ItemPrice | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const handleEditItemPrice = (itemPriceId: number) => {
    console.log('Edit item price clicked, navigating to:', `/dashboard/price-list/item-prices/edit-item-price/${itemPriceId}`);
    router.push(`/dashboard/item-price/edit-item-price/${itemPriceId}`);
  };

  const handleDeleteItemPrice = (itemPrice: ItemPrice) => {
    console.log('Delete button clicked for item price:', itemPrice);
    setItemPriceToDelete(itemPrice);
    setDeleteModalVisible(true);
  };

  const confirmDelete = async () => {
    if (!itemPriceToDelete) return;
    
    console.log('Delete confirmed for item price ID:', itemPriceToDelete.id);
    setDeleteLoading(true);
    
    try {
      const response = await apiClient.delete(`/api/v1/item-prices/${itemPriceToDelete.id}`);
      console.log('Delete response:', response.data);
      
      if (response.data.status === 'success') {
        message.success(`Item price for "${itemPriceToDelete.item_name}" deleted successfully`);
        
        // Refresh the item prices list
        fetchItemPrices();
        
        // Close modal
        setDeleteModalVisible(false);
        setItemPriceToDelete(null);
      } else {
        message.error(response.data.message || 'Failed to delete item price');
      }
    } catch (error: any) {
      console.error('Error deleting item price:', error);
      if (error.response?.data?.message) {
        message.error(`Delete failed: ${error.response.data.message}`);
      } else if (error.response?.data?.error) {
        message.error(`Delete failed: ${error.response.data.error}`);
      } else {
        message.error('Failed to delete item price');
      }
    } finally {
      setDeleteLoading(false);
    }
  };

  const cancelDelete = () => {
    console.log('Delete cancelled');
    setDeleteModalVisible(false);
    setItemPriceToDelete(null);
  };

  const fetchItemPrices = async () => {
    try {
      setLoading(true);
      const response = await apiClient.get<ApiResponse>('/api/v1/item-prices')
      console.log('Fetch item prices response:', response.data);
      
      if (response.data.data.item_prices && response.data.data.item_prices.length > 0) {
        setItemPrices(response.data.data.item_prices);
        setFilteredItemPrices(response.data.data.item_prices);
      } else {
        setItemPrices([]);
        setFilteredItemPrices([]);
      }
    } catch (error) {
      console.error('Error fetching item prices:', error);
      message.error('Failed to fetch item prices');
      setItemPrices([]);
      setFilteredItemPrices([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItemPrices();
  }, []);

  useEffect(() => {
    let filtered = itemPrices.filter(itemPrice =>
      (itemPrice.item_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (itemPrice.item_code || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (itemPrice.price_list.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (itemPrice.uom || '').toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Apply status filter
    if (statusFilter && statusFilter !== 'Status') {
      if (statusFilter === 'Active') {
        filtered = filtered.filter(itemPrice => itemPrice.is_active === true);
      } else if (statusFilter === 'Inactive') {
        filtered = filtered.filter(itemPrice => itemPrice.is_active === false);
      }
    }

    setFilteredItemPrices(filtered);
  }, [searchTerm, itemPrices, statusFilter]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
    }).format(amount);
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
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>{item_name}</span>
      ),
    },
    {
      title: 'UoM',
      dataIndex: 'uom',
      key: 'uom',
      width: '8%',
      render: (uom: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>{uom}</span>
      ),
    },
    {
      title: 'Price List',
      dataIndex: 'price_list',
      key: 'price_list',
      width: '15%',
      render: (price_list: PriceList) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {price_list.name}
        </span>
      ),
    },
    {
      title: 'Rate',
      dataIndex: 'price_list_rate',
      key: 'price_list_rate',
      width: '12%',
      render: (price_list_rate: number) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
          {formatCurrency(price_list_rate)}
        </span>
      ),
    },
    {
      title: 'Valid From',
      dataIndex: 'valid_from',
      key: 'valid_from',
      width: '10%',
      render: (valid_from: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {new Date(valid_from).toLocaleDateString('id-ID')}
        </span>
      ),
    },
    {
      title: 'Valid Until',
      dataIndex: 'valid_upto',
      key: 'valid_upto',
      width: '10%',
      render: (valid_upto: string | null) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {valid_upto ? new Date(valid_upto).toLocaleDateString('id-ID') : '-'}
        </span>
      ),
    },
    {
      title: 'Status',
      key: 'status',
      width: '8%',
      render: (_: any, record: ItemPrice) => (
        <span 
          style={{ 
            color: record.is_active ? '#16a34a' : '#dc2626', 
            fontSize: '14px',
            fontWeight: '500'
          }}
        >
          {record.is_active ? 'Active' : 'Inactive'}
        </span>
      ),
    },
    {
      title: 'Action',
      key: 'action',
      width: '10%',
      render: (_: any, record: ItemPrice) => (
        <Space size="middle">
          <Button 
            type="text"
            icon={<EditOutlined style={{ fontSize: '16px' }} />}
            onClick={() => {
              console.log('Edit clicked for item price:', record.id);
              handleEditItemPrice(record.id);
            }}
            style={{ 
              color: '#1890ff', 
              fontSize: '16px',
              padding: '8px 12px',
              height: '32px',
              minWidth: '32px'
            }}
            className="hover:bg-blue-50 flex items-center justify-center"
            title="Edit Item Price"
          />
          <Button 
            type="text"
            icon={<DeleteOutlined style={{ fontSize: '16px' }} />}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              console.log('Delete clicked for item price:', record.id);
              handleDeleteItemPrice(record);
            }}
            style={{ 
              color: '#ff4d4f', 
              fontSize: '16px',
              padding: '8px 12px',
              height: '32px',
              minWidth: '32px'
            }}
            className="hover:bg-red-50 flex items-center justify-center"
            title="Delete Item Price"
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
              onClick={() => router.push('/dashboard/item-price/add-item-price')}
            >
              Add Item Price
            </Button>
          </div>

          {/* Card with Filters and Table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            {/* Search and Filters */}
            <div className="flex gap-4 mb-6">
              <Input
                placeholder="Search Item Name, Code, Price List, or UoM"
                prefix={<SearchOutlined className="text-gray-400" />}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                style={{ 
                  borderRadius: '6px',
                  height: '36px',
                  fontSize: '14px',
                  width: '400px'
                }}
              />
              
              <Select
                value={statusFilter || 'Status'}
                onChange={setStatusFilter}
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
              dataSource={filteredItemPrices}
              loading={loading}
              rowKey="id"
              size="middle"
              scroll={{ x: 1200 }}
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
            <span>Delete Item Price</span>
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
            Are you sure you want to delete this item price?
          </p>
          {itemPriceToDelete && (
            <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600 font-medium">Item Code:</span>
                  <span className="text-gray-900 font-semibold">{itemPriceToDelete.item_code}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 font-medium">Item Name:</span>
                  <span className="text-gray-900 font-semibold">{itemPriceToDelete.item_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 font-medium">UoM:</span>
                  <span className="text-gray-900">{itemPriceToDelete.uom}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 font-medium">Price List:</span>
                  <span className="text-gray-900">{itemPriceToDelete.price_list.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 font-medium">Rate:</span>
                  <span className="text-gray-900 font-semibold text-green-600">
                    {formatCurrency(itemPriceToDelete.price_list_rate)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 font-medium">Valid From:</span>
                  <span className="text-gray-900">
                    {new Date(itemPriceToDelete.valid_from).toLocaleDateString('id-ID')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 font-medium">Valid Until:</span>
                  <span className="text-gray-900">
                    {itemPriceToDelete.valid_upto 
                      ? new Date(itemPriceToDelete.valid_upto).toLocaleDateString('id-ID')
                      : '-'
                    }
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