'use client';

import { useState, useEffect } from 'react';
import { Table, Button, Input, Select, Space, message, Tag } from 'antd';
import { SearchOutlined, LeftOutlined, EditOutlined, DeleteOutlined, EyeOutlined, PlusOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter } from "next/navigation";

const { Option } = Select;

interface SubSalesOrder {
  id: number;
  code: string;
  posting_date: string;
  division: string;
  customer_id: number;
  branch: string;
  territory: string;
  discount_percentage: number;
  discount_amount: number;
  status: string;
  created_at: string;
  updated_at: string;
  sub_customer: {
    code: string;
    name: string;
  }
   salesman: {
    id: number;
    code: string;
    name: string;
  }
}

interface ApiResponse {
  code: number;
  data: SubSalesOrder[];
  message: string;
  status: string;
}

export default function SubSalesOrdersPage() {
  const router = useRouter()
  const [subSalesOrders, setSubSalesOrders] = useState<SubSalesOrder[]>([]);
  const [filteredSubSalesOrders, setFilteredSubSalesOrders] = useState<SubSalesOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [branchFilter, setBranchFilter] = useState<string>('');
  const [customers, setCustomer] = useState<{id: number; name:string;}[]>([])

  const handleViewDetails = (orderId: number) => {
    console.log('View sub sales order details:', orderId);
    router.push(`/dashboard/sub-sales-orders/${orderId}`);
  };

  const handleEditOrder = (orderId: number) => {
    console.log('Edit sub sales order:', orderId);
    router.push(`/dashboard/sales/sub-sales-order/edit-sub-sales-order/${orderId}`);
  };

  const handleDeleteOrder = (orderId: number) => {
    console.log('Delete sub sales order:', orderId);
    message.info('Delete sub sales order functionality to be implemented');
  };

  useEffect(() => {
    const fetchSubSalesOrders = async () => {
      try {
        console.log('Fetching sub sales orders from: /api/v1/sub-sales-orders');
        const response = await apiClient.get<ApiResponse>('/api/v1/sub-sales-orders');
        console.log('Sub sales orders response:', response.data);
        
        if (response.data.data) {
          setSubSalesOrders(response.data.data);
          setFilteredSubSalesOrders(response.data.data);
          console.log('Sub sales orders loaded:', response.data.data.length);
        } else {
          setSubSalesOrders([]);
          setFilteredSubSalesOrders([]);
        }
        
      } catch (error) {
        console.error('Error fetching sub sales orders:', error);
        message.error('Failed to fetch sub sales orders');
        setSubSalesOrders([]);
        setFilteredSubSalesOrders([]);
      } finally {
        setLoading(false);
      }
    };

    fetchSubSalesOrders();
  }, []);

  

  useEffect(() => {
    // Apply filters on client side
    let filtered = subSalesOrders.filter(order => {
      const matchesSearch = 
        (order.code || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (order.division || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (order.branch || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (order.territory || '').toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus = !statusFilter || statusFilter === 'All Status' || order.status === statusFilter;
      const matchesBranch = !branchFilter || branchFilter === 'All Branches' || order.branch === branchFilter;

      return matchesSearch && matchesStatus && matchesBranch;
    });

    setFilteredSubSalesOrders(filtered);
  }, [searchTerm, statusFilter, branchFilter, subSalesOrders]);

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'draft': return '#f59e0b';
      case 'confirmed': return '#3b82f6';
      case 'delivered': return '#16a34a';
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

  const columns = [
    {
      title: 'Order Code',
      dataIndex: 'code',
      key: 'code',
      width: '20%',
      render: (code: string, record: SubSalesOrder) => {
        return (
          <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
            {code}
          </span>
        )
      },
    },
    {
      title: 'Sub Customer',
      dataIndex:'customer_id',
      key: 'customer_id',
      width: '20%',
      render: (customer_id: number, record: SubSalesOrder) => {
        return (
          <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
            {record.sub_customer.name ? `${record.sub_customer.name} - ${record.sub_customer.code}` : " no sub customer found"} 
          </span>
        )
      }},
      {
      title: 'Salesman',
      dataIndex: 'salesman',
      key: 'salesman',
      width: '15%',
      render: (salesman: string, record: SubSalesOrder) => (
          <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
            {record.salesman.name} ({record.salesman.code})
          </span>
      ),
    },
    {
      title: 'Date',
      dataIndex: 'posting_date',
      key: 'posting_date',
      width: '12%',
      render: (date: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {new Date(date).toLocaleDateString('id-ID')}
        </span>
      ),
    },
    {
      title: 'Branch',
      dataIndex: 'branch',
      key: 'branch',
      width: '12%',
      render: (branch: string) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>
          {branch}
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
      title: 'Created',
      dataIndex: 'created_at',
      key: 'created_at',
      width: '12%',
      render: (created_at: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>
          {new Date(created_at).toLocaleDateString('id-ID')}
        </span>
      ),
    },
    {
      title: 'Action',
      key: 'action',
      width: '15%',
      render: (_: any, record: SubSalesOrder) => (
        <Space size="middle">
          <Button 
            type="text"
            icon={<EyeOutlined style={{ fontSize: '16px' }} />}
            onClick={() => {
              console.log('View details for sub sales order:', record.id);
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
              console.log('Edit sub sales order:', record.id);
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
          />
          <Button 
            type="text"
            icon={<DeleteOutlined style={{ fontSize: '16px' }} />}
            onClick={() => {
              console.log('Delete sub sales order:', record.id);
              handleDeleteOrder(record.id);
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
          />
        </Space>
      ),
    },
  ];

  // Get unique branches for filter
  const uniqueBranches = [...new Set(subSalesOrders.map(order => order.branch))];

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
                onClick={() => router.push('/dashboard/sales/sub-sales-order/add-sub-sales-order')}
              >
                Create Sub Sales Order
              </Button>
            </div>
          </div>

          {/* Title */}
          <div className="mb-6">
            <h1 className="text-2xl font-semibold text-gray-800 mb-2">Sub Sales Orders</h1>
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
                <Option value="confirmed">Confirmed</Option>
                <Option value="delivered">Delivered</Option>
                <Option value="cancelled">Cancelled</Option>
              </Select>

              <Select
                value={branchFilter || 'All Branches'}
                onChange={setBranchFilter}
                style={{ 
                  width: 160,
                  height: '36px'
                }}
                className="text-gray-500"
              >
                <Option value="All Branches">All Branches</Option>
                {uniqueBranches.map(branch => (
                  <Option key={branch} value={branch}>{branch}</Option>
                ))}
              </Select>

              <Button 
                onClick={() => {
                  setSearchTerm('');
                  setStatusFilter('');
                  setBranchFilter('');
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
                <div className="text-blue-800 text-sm font-medium">Total Orders</div>
                <div className="text-blue-900 text-2xl font-bold">{subSalesOrders.length}</div>
              </div>
              <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
                <div className="text-yellow-800 text-sm font-medium">Draft</div>
                <div className="text-yellow-900 text-2xl font-bold">
                  {filteredSubSalesOrders.filter(order => order.status === 'draft').length}
                </div>
              </div>
              <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                <div className="text-green-800 text-sm font-medium">Confirmed</div>
                <div className="text-green-900 text-2xl font-bold">
                  {filteredSubSalesOrders.filter(order => order.status === 'confirmed').length}
                </div>
              </div>
              <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                <div className="text-red-800 text-sm font-medium">Cancelled</div>
                <div className="text-red-900 text-2xl font-bold">
                  {filteredSubSalesOrders.filter(order => order.status === 'cancelled').length}
                </div>
              </div>
            </div>

            {/* Table */}
            <Table
              columns={columns}
              dataSource={filteredSubSalesOrders}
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