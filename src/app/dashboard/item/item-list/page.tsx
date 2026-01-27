'use client';

import { useState, useEffect } from 'react';
import { Table, Button, Input, Select, Space, Tag, Modal, message } from 'antd';
import { SearchOutlined, LeftOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter } from "next/navigation";

const { Option } = Select;

interface ItemGroup {
  id: number;
  name: string;
  description: string;
  created_at: string;
  updated_at: string;
}

interface ItemBrand {
  id: number;
  name: string;
  description: string;
  created_at: string;
  updated_at: string;
}

interface Item {
  id: number;
  item_code: string;
  item_name: string;
  short_name: string;
  stock_uom: string;
  weight_per_unit: number;
  disabled: boolean;
  item_category: string;
  item_group: ItemGroup;
  item_brand: ItemBrand;
  created_at: string;
  updated_at: string;
}

interface ApiResponse {
  message: string;
  status: string;
  data: Item[];
}

export default function ItemListPage() {
  const router = useRouter()
  const [items, setItems] = useState<Item[]>([]);
  const [filteredItems, setFilteredItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [groupFilter, setGroupFilter] = useState<string>('');
  const [brandFilter, setBrandFilter] = useState<string>('');
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<Item | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Get unique categories for filter options
  const uniqueCategories = items.reduce((acc: string[], item) => {
    if (item.item_category && !acc.includes(item.item_category)) {
      acc.push(item.item_category);
    }
    return acc;
  }, []).sort();

  // Get unique groups for filter options
  const uniqueGroups = items.reduce((acc: string[], item) => {
    if (item.item_group?.name && !acc.includes(item.item_group.name)) {
      acc.push(item.item_group.name);
    }
    return acc;
  }, []).sort();

  // Get unique brands for filter options
  const uniqueBrands = items.reduce((acc: string[], item) => {
    if (item.item_brand?.name && !acc.includes(item.item_brand.name)) {
      acc.push(item.item_brand.name);
    }
    return acc;
  }, []).sort();

  const handleEditItem = (itemId: number) => {
    console.log('Edit item clicked, navigating to:', `/dashboard/items/item-list/edit-item/${itemId}`);
    router.push(`/dashboard/item/item-list/edit-item-list/${itemId}`);
  };

  const handleDeleteItem = (item: Item) => {
    console.log('Delete button clicked for item:', item);
    setItemToDelete(item);
    setDeleteModalVisible(true);
  };

  const confirmDelete = async () => {
    if (!itemToDelete) return;
    
    console.log('Delete confirmed for item ID:', itemToDelete.id);
    setDeleteLoading(true);
    
    try {
      const response = await apiClient.delete(`/api/v1/items/${itemToDelete.id}`);
      console.log('Delete response:', response.data);
      
      if (response.data.status === 'success') {
        message.success(`Item "${itemToDelete.item_name}" deleted successfully`);
        
        // Refresh the items list
        fetchItems();
        
        // Close modal
        setDeleteModalVisible(false);
        setItemToDelete(null);
      } else {
        message.error(response.data.message || 'Failed to delete item');
      }
    } catch (error: any) {
      console.error('Error deleting item:', error);
      if (error.response?.data?.message) {
        message.error(`Delete failed: ${error.response.data.message}`);
      } else if (error.response?.data?.error) {
        message.error(`Delete failed: ${error.response.data.error}`);
      } else {
        message.error('Failed to delete item');
      }
    } finally {
      setDeleteLoading(false);
    }
  };

  const cancelDelete = () => {
    console.log('Delete cancelled');
    setDeleteModalVisible(false);
    setItemToDelete(null);
  };

  const handleBack = () => {
    router.push('/dashboard/item/item-list');
  };

  const fetchItems = async () => {
    try {
      setLoading(true);
      const response = await apiClient.get<ApiResponse>('/api/v1/items')
      if (response.data.data && response.data.data.length > 0) {
        setItems(response.data.data);
        setFilteredItems(response.data.data);
      } else {
        setItems([]);
        setFilteredItems([]);
      }
    } catch (error) {
      console.error('Error fetching items:', error);
      message.error('Failed to fetch items');
      setItems([]);
      setFilteredItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchItems();
  }, []);

  useEffect(() => {
    let filtered = items.filter(item =>
      (item.item_code || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.item_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.short_name || '').toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Apply category filter
    if (categoryFilter && categoryFilter !== 'All Categories') {
      filtered = filtered.filter(item => 
        item.item_category === categoryFilter
      );
    }

    // Apply group filter
    if (groupFilter && groupFilter !== 'All Groups') {
      filtered = filtered.filter(item => 
        item.item_group?.name === groupFilter
      );
    }

    // Apply brand filter
    if (brandFilter && brandFilter !== 'All Brands') {
      filtered = filtered.filter(item => 
        item.item_brand?.name === brandFilter
      );
    }

    setFilteredItems(filtered);
  }, [searchTerm, items, categoryFilter, groupFilter, brandFilter]);

  const columns = [
    {
      title: 'Item Code',
      dataIndex: 'item_code',
      key: 'item_code',
      width: '15%',
      render: (item_code: string) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '600' }}>
          {item_code}
        </span>
      ),
    },
    {
      title: 'Item Name',
      dataIndex: 'item_name',
      key: 'item_name',
      width: '25%',
      render: (item_name: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>{item_name}</span>
      ),
    },
    {
      title: 'Category',
      dataIndex: 'item_category',
      key: 'item_category',
      width: '12%',
      render: (item_category: string) => (
        <Tag color="blue" style={{ fontSize: '12px' }}>
          {item_category}
        </Tag>
      ),
    },
    {
      title: 'Group',
      dataIndex: ['item_group', 'name'],
      key: 'item_group',
      width: '15%',
      render: (group_name: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {group_name || '-'}
        </span>
      ),
    },
    {
      title: 'Brand',
      dataIndex: ['item_brand', 'name'],
      key: 'item_brand',
      width: '15%',
      render: (brand_name: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {brand_name || '-'}
        </span>
      ),
    },
    {
      title: 'UOM',
      dataIndex: 'stock_uom',
      key: 'stock_uom',
      width: '8%',
      render: (stock_uom: string) => (
        <Tag color="green" style={{ fontSize: '12px' }}>
          {stock_uom}
        </Tag>
      ),
    },
    {
      title: 'Action',
      key: 'action',
      width: '10%',
      render: (_: any, record: Item) => (
        <Space size="middle">
          <Button 
            type="text"
            icon={<EditOutlined style={{ fontSize: '16px' }} />}
            onClick={() => {
              console.log('Edit clicked for item:', record.id);
              handleEditItem(record.id);
            }}
            style={{ 
              color: '#1890ff', 
              fontSize: '16px',
              padding: '8px 12px',
              height: '32px',
              minWidth: '32px'
            }}
            className="hover:bg-blue-50 flex items-center justify-center"
            title="Edit Item"
          />
          <Button 
            type="text"
            icon={<DeleteOutlined style={{ fontSize: '16px' }} />}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              console.log('Delete clicked for item:', record.id);
              handleDeleteItem(record);
            }}
            style={{ 
              color: '#ff4d4f', 
              fontSize: '16px',
              padding: '8px 12px',
              height: '32px',
              minWidth: '32px'
            }}
            className="hover:bg-red-50 flex items-center justify-center"
            title="Delete Item"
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
              onClick={handleBack}
              icon={<LeftOutlined />}
              className="flex items-center text-gray-600 hover:text-gray-800"
              style={{ fontSize: '14px' }}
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
              onClick={() => router.push('/dashboard/item/item-list/add-item-list')}
            >
              Add Item
            </Button>
          </div>

          {/* Card with Filters and Table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            {/* Search and Filters */}
            <div className="flex gap-4 mb-6 flex-wrap">
              <Input
                placeholder="Search by item code or name"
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
                value={categoryFilter || 'All Categories'}
                onChange={setCategoryFilter}
                style={{ 
                  width: 150, 
                  height: '36px'
                }}
                className="text-gray-500"
                placeholder="Filter by Category"
              >
                <Option value="All Categories">All Categories</Option>
                {uniqueCategories.map(category => (
                  <Option key={category} value={category}>{category}</Option>
                ))}
              </Select>

              <Select
                value={groupFilter || 'All Groups'}
                onChange={setGroupFilter}
                style={{ 
                  width: 150, 
                  height: '36px'
                }}
                className="text-gray-500"
                placeholder="Filter by Group"
              >
                <Option value="All Groups">All Groups</Option>
                {uniqueGroups.map(group => (
                  <Option key={group} value={group}>{group}</Option>
                ))}
              </Select>

              <Select
                value={brandFilter || 'All Brands'}
                onChange={setBrandFilter}
                style={{ 
                  width: 150, 
                  height: '36px'
                }}
                className="text-gray-500"
                placeholder="Filter by Brand"
              >
                <Option value="All Brands">All Brands</Option>
                {uniqueBrands.map(brand => (
                  <Option key={brand} value={brand}>{brand}</Option>
                ))}
              </Select>
            </div>

            {/* Table */}
            <Table
              columns={columns}
              dataSource={filteredItems}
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
            <span>Delete Item</span>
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
        width={480}
      >
        <div className="py-4">
          <p className="text-gray-700 mb-4">
            Are you sure you want to delete this item?
          </p>
          {itemToDelete && (
            <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600 font-medium">Item Code:</span>
                  <span className="text-gray-900 font-semibold">{itemToDelete.item_code}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 font-medium">Item Name:</span>
                  <span className="text-gray-900 font-semibold">{itemToDelete.item_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 font-medium">Category:</span>
                  <span className="text-gray-900">{itemToDelete.item_category}</span>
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