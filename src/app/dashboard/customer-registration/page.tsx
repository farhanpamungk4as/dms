'use client';

import { useState, useEffect } from 'react';
import { Table, Button, Input, Select, Space, Tag } from 'antd';
import { SearchOutlined, LeftOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import Sidebar from '@/app/components/sidebar/sidebar';
import Navbar from '@/app/components/navbar/navbar';
import apiClient from '@/lib/config/interceptor';
import { useRouter } from "next/navigation";

const { Option } = Select;

interface OrderDetail {
  id: number;
  customer_registration_id: number;
  item_id: number;
  qty_lvl_3: number;
  conv_lvl_3: number;
  uom_lvl_3: string;
  qty_lvl_2: number;
  conv_lvl_2: number;
  uom_lvl_2: string;
  qty_lvl_1: number;
  conv_lvl_1: number;
  uom_lvl_1: string;
  qty: number;
  stock_uom: number;
  price_list_rate: number;
  price_after_discount: number;
  amount: number;
  discount_percentage: number;
  discount_amount: number;
  is_free_item: boolean;
  item_code: string;
  item_name: string;
  stock_uom_name: string;
  created_at: string;
  created_by: number;
  updated_at: string;
  updated_by: number;
  deleted_at: string | null;
  deleted_by: number | null;
}

interface CustomerRegistration {
  id: number;
  name: string;
  owner_name: string;
  phone: string;
  customer_address: string;
  customer_main_channel: string;
  disabled: boolean;
  is_frozen: boolean;
  branch_id: number;
  categories_id: number;
  latitude: string;
  longitude: string;
  terms_of_payment_id: number;
  is_blocked: boolean;
  nik: string;
  npwp: string;
  npwp_name: string;
  npwp_address: string;
  image_store: string | null;
  image_ktp: string | null;
  image_npwp: string | null;
  country: string | null;
  province: string | null;
  city: string | null;
  district: string | null;
  sub_district: string | null;
  zip_code: string | null;
  ktp_customer: string | null;
  store_image: string | null;
  registration_customer_id: string;
  registered_customer_id: string | null;
  customer_id: string | null;
  registration_date: string | null;
  status: string;
  order_details: OrderDetail[];
  created_at: string;
  created_by: number;
  updated_at: string;
  updated_by: number;
  deleted_at: string | null;
  deleted_by: number | null;
}

interface ApiResponse {
  code: number;
  data: CustomerRegistration[];
  message: string;
  status: string;
}

export default function CustomerRegistrationsPage() {
  const router = useRouter()
  const [customerRegistrations, setCustomerRegistrations] = useState<CustomerRegistration[]>([]);
  const [filteredRegistrations, setFilteredRegistrations] = useState<CustomerRegistration[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [channelFilter, setChannelFilter] = useState<string>('');
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [registrationToDelete, setRegistrationToDelete] = useState<CustomerRegistration | null>(null);

  const handleEditRegistration = (registrationId: number) => {
    console.log('Edit registration clicked, navigating to:', `/dashboard/customer-registration/edit-customer-registration/${registrationId}`);
    router.push(`/dashboard/customer-registration/edit-customer-registration/${registrationId}`);
  };

  const handleDeleteRegistration = (registration: CustomerRegistration) => {
    console.log('Delete button clicked for registration:', registration);
    setRegistrationToDelete(registration);
    setDeleteModalVisible(true);
  };

  useEffect(() => {
    const fetchCustomerRegistrations = async () => {
      try {
        const response = await apiClient.get<ApiResponse>('/api/v1/customer-registrations')
        if (response.data.data.length > 0) {
          setCustomerRegistrations(response.data.data);
          setFilteredRegistrations(response.data.data);
        }
      } catch (error) {
        console.error('Error fetching customer registrations:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchCustomerRegistrations();
  }, []);

  useEffect(() => {
    let filtered = customerRegistrations.filter(registration =>
      (registration.name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (registration.owner_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (registration.phone || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (registration.registration_customer_id || '').toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Apply status filter
    if (statusFilter && statusFilter !== 'Status') {
      filtered = filtered.filter(registration => 
        registration.status.toLowerCase() === statusFilter.toLowerCase()
      );
    }

    // Apply channel filter
    if (channelFilter && channelFilter !== 'Channel') {
      filtered = filtered.filter(registration => 
        registration.customer_main_channel.toLowerCase() === channelFilter.toLowerCase()
      );
    }

    // Apply active/inactive filter based on deleted_at
    if (statusFilter === 'Active') {
      filtered = filtered.filter(registration => registration.deleted_at === null);
    } else if (statusFilter === 'Inactive') {
      filtered = filtered.filter(registration => registration.deleted_at !== null);
    }

    setFilteredRegistrations(filtered);
  }, [searchTerm, customerRegistrations, statusFilter, channelFilter]);

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'pending':
        return '#faad14';
      case 'approved':
        return '#52c41a';
      case 'rejected':
        return '#f5222d';
      default:
        return '#d9d9d9';
    }
  };

  const columns = [
    {
      title: 'Registration ID',
      dataIndex: 'registration_customer_id',
      key: 'registration_customer_id',
      width: '15%',
      render: (id: string) => (
        <span style={{ color: '#374151', fontSize: '12px', fontWeight: '500' }}>{id}</span>
      ),
    },
    {
      title: 'Store Name',
      dataIndex: 'name',
      key: 'name',
      width: '20%',
      render: (name: string) => (
        <span style={{ color: '#374151', fontSize: '14px', fontWeight: '500' }}>{name}</span>
      ),
    },
    {
      title: 'Owner Name',
      dataIndex: 'owner_name',
      key: 'owner_name',
      width: '15%',
      render: (owner_name: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>{owner_name}</span>
      ),
    },
    {
      title: 'Phone',
      dataIndex: 'phone',
      key: 'phone',
      width: '12%',
      render: (phone: string) => (
        <span style={{ color: '#374151', fontSize: '14px' }}>{phone}</span>
      ),
    },
    {
      title: 'Channel',
      dataIndex: 'customer_main_channel',
      key: 'customer_main_channel',
      width: '10%',
      render: (channel: string) => (
        <Tag color="blue" style={{ fontSize: '12px', textTransform: 'capitalize' }}>
          {channel}
        </Tag>
      ),
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: '8%',
      render: (status: string) => (
        <Tag 
          color={getStatusColor(status)} 
          style={{ fontSize: '12px', textTransform: 'capitalize' }}
        >
          {status}
        </Tag>
      ),
    },
    {
      title: 'Created Date',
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
      width: '8%',
      render: (_: any, record: CustomerRegistration) => (
        <Space size="middle">
          <Button 
            type="text"
            icon={<EditOutlined style={{ fontSize: '16px' }} />}
            onClick={() => {
              console.log('Edit clicked for registration:', record.id);
              handleEditRegistration(record.id);
            }}
            style={{ 
              color: '#1890ff', 
              fontSize: '16px',
              padding: '8px 12px',
              height: '32px',
              minWidth: '32px'
            }}
            className="hover:bg-blue-50 flex items-center justify-center"
            title="Edit Registration"
          />
          <Button 
            type="text"
            icon={<DeleteOutlined style={{ fontSize: '16px' }} />}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              console.log('Delete clicked for registration:', record.id);
              handleDeleteRegistration(record);
            }}
            style={{ 
              color: '#ff4d4f', 
              fontSize: '16px',
              padding: '8px 12px',
              height: '32px',
              minWidth: '32px'
            }}
            className="hover:bg-red-50 flex items-center justify-center"
            title="Delete Registration"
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
              onClick={() => router.push('/dashboard/customer-registration/add-customer-registration')}
            >
              Add Customer Registration
            </Button>
          </div>

          {/* Card with Filters and Table */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            {/* Search and Filters */}
            <div className="flex gap-4 mb-6">
              <Input
                placeholder="Search by store name, owner, phone, or registration ID"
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
                <Option value="pending">Pending</Option>
                <Option value="approved">Approved</Option>
                <Option value="rejected">Rejected</Option>
                <Option value="Active">Active</Option>
                <Option value="Inactive">Inactive</Option>
              </Select>

              <Select
                value={channelFilter || 'Channel'}
                onChange={setChannelFilter}
                style={{ 
                  width: 140,
                  height: '36px'
                }}
                className="text-gray-500"
              >
                <Option value="Channel">Channel</Option>
                <Option value="retail">Retail</Option>
                <Option value="wholesale">Wholesale</Option>
                <Option value="distributor">Distributor</Option>
              </Select>
            </div>

            {/* Table */}
            <Table
              columns={columns}
              dataSource={filteredRegistrations}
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
    </div>
  );
}